"""Offline-first F03 experiment. Python stdlib; Linux/WSL local Docker socket only."""
import argparse
import http.client
import ipaddress
import json
import os
from pathlib import Path
import re
import shutil
import select
import socket
import socketserver
import subprocess
import sys
import tempfile
import threading
import time
import uuid

ROOT = Path(__file__).resolve().parent
TAGS = {'postgres': 'postgres:17.12', 'postgrest': 'postgrest/postgrest:v12.2.3'}
VERSIONS = {'postgres': '17.12', 'postgrest': '12.2.3'}
PRODUCT = '20000000-0000-4000-8000-000000000001'
BODY = {'title': 'T034 P_A', 'description': 'Synthetic lab only', 'category': 'Lab',
        'price_amount': '1.23', 'condition_description': 'Lab'}
PUBLIC_FIELDS = {'id', 'title', 'description', 'category', 'price_amount', 'condition_description', 'created_at'}
INSERT = "insert into public.unimarket_public_products(title,description,category,price_amount,condition_description) values('T034 P_A','Synthetic lab only','Lab',1.23,'Lab')"
STATEMENTS = {'POST': INSERT,
              'PATCH': f"update public.unimarket_public_products set title='Denied' where id='{PRODUCT}'::uuid",
              'DELETE': f"delete from public.unimarket_public_products where id='{PRODUCT}'::uuid"}
COUNT_SQL = """select json_build_object(
 'members',(select count(*) from public.unimarket_demo_members),
 'products',(select count(*) from public.unimarket_products),
 'requests',(select count(*) from public.unimarket_purchase_requests),
 'fingerprint',md5(
 coalesce((select jsonb_agg(to_jsonb(t) order by user_id)::text from public.unimarket_demo_members t),'[]')||
 coalesce((select jsonb_agg(to_jsonb(t) order by id)::text from public.unimarket_products t),'[]')||
 coalesce((select jsonb_agg(to_jsonb(t) order by id)::text from public.unimarket_purchase_requests t),'[]')))"""
ACL_SQL = """select json_build_object(
 'anon_select',has_table_privilege('anon','public.unimarket_public_products','SELECT'),
 'anon_no_write',not(has_table_privilege('anon','public.unimarket_public_products','INSERT')
 or has_table_privilege('anon','public.unimarket_public_products','UPDATE')
 or has_table_privilege('anon','public.unimarket_public_products','DELETE')
 or has_any_column_privilege('anon','public.unimarket_public_products','INSERT')
 or has_any_column_privilege('anon','public.unimarket_public_products','UPDATE')),
 'anon_no_base',not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='public' and c.relname in('unimarket_demo_members','unimarket_products','unimarket_purchase_requests')
 and (has_table_privilege('anon',c.oid,'SELECT') or has_any_column_privilege('anon',c.oid,'SELECT')
 or has_table_privilege('anon',c.oid,'INSERT') or has_any_column_privilege('anon',c.oid,'INSERT')
 or has_table_privilege('anon',c.oid,'UPDATE') or has_any_column_privilege('anon',c.oid,'UPDATE')
 or has_table_privilege('anon',c.oid,'DELETE'))),
 'anon_restricted',(select not rolsuper and not rolbypassrls from pg_roles where rolname='anon'),
 'reader_restricted',(select not rolsuper and not rolbypassrls and not rolcanlogin from pg_roles where rolname='unimarket_public_reader'),
 'reader_not_table_owner',not exists(select 1 from pg_class c join pg_roles r on r.oid=c.relowner
 where c.relname in('unimarket_products','unimarket_demo_members','unimarket_purchase_requests') and r.rolname='unimarket_public_reader'))"""


class LabError(Exception):
    def __init__(self, category, diagnostic=None):
        super().__init__(category)
        self.diagnostic = diagnostic


STAGES = {'local_preflight', 'pin', 'version_postgres', 'version_postgrest', 'network_create',
          'postgres_start', 'postgres_ready', 'schema_setup', 'acl_check', 'postgrest_start',
          'postgrest_binding', 'postgrest_ready', 'initial_snapshot', 'initial_public_read',
          'trigger_setup', 'observer_control', 'postgrest_restart', 'lab_cleanup'} | {
              variant + '_' + method for variant in ['without_trigger', 'with_trigger'] for method in STATEMENTS}
OPERATIONS = {'docker_command', 'image_inspect', 'version_postgres', 'version_postgrest',
              'network_create', 'container_start_postgres', 'container_start_postgrest',
              'postgres_ready', 'sql_statement', 'sql_schema', 'sql_acl', 'sql_snapshot',
              'sql_trigger', 'sql_probe', 'container_logs', 'container_inspect',
              'container_restart', 'container_remove', 'network_inspect', 'network_remove'}


def command_name(args):
    # Return a fixed operation label, NEVER a command line, environment or stdin.
    if args[:2] == ('image', 'inspect'):
        return 'image_inspect'
    if args[:2] == ('network', 'create'):
        return 'network_create'
    if args[:2] == ('network', 'inspect'):
        return 'network_inspect'
    if args[:2] == ('network', 'rm'):
        return 'network_remove'
    if args and args[0] == 'run':
        if '--version' in args:
            return 'version_postgres' if 'postgres' in args else 'version_postgrest'
        return 'container_start_postgres' if 'POSTGRES_DB=f03_lab' in args else 'container_start_postgrest'
    if args and args[0] == 'exec':
        return 'postgres_ready' if 'pg_isready' in args else 'sql_statement'
    return {'logs': 'container_logs', 'inspect': 'container_inspect',
            'restart': 'container_restart', 'rm': 'container_remove'}.get(args[0] if args else '', 'docker_command')


def sanitized_failure(stage, operation, exit_code, stdout='', stderr='', exception=None):
    text = (stderr or '') + '\n' + (stdout or '')  # In memory only; never retained.
    sqlstate = None
    match = re.search(r'(?:\b(?:ERROR|FATAL):\s+|\bSQLSTATE\s*[:=]\s*|\bSQL state:\s*)([0-9A-Z]{5})(?=[\s:]|$)', text)
    if match and match[1][:2] in {'08', '0A', '22', '23', '25', '28', '3D', '3F', '40', '42', '53', '54', '55', '57', '58', 'P0', 'XX'}:
        sqlstate = match[1]
    lower = text.lower()
    category = 'nonzero_exit'
    if isinstance(exception, subprocess.TimeoutExpired):
        category = 'timeout'
    elif isinstance(exception, FileNotFoundError):
        category = 'tool_missing'
    elif isinstance(exception, PermissionError):
        category = 'local_permissions'
    elif exception is not None:
        category = 'local_execution'
    elif sqlstate:
        category = {'08': 'sql_connection', '42': 'sql_access_or_definition', '28': 'sql_authentication', '23': 'sql_constraint',
                    '3F': 'sql_schema', '3D': 'sql_database'}.get(sqlstate[:2], 'sql_error')
        if sqlstate == '57P03':
            category = 'sql_server_starting'
    elif 'no such image' in lower or 'unable to find image' in lower:
        category = 'image_missing'
    elif 'exec format error' in lower or 'no matching manifest' in lower:
        category = 'architecture_mismatch'
    elif 'permission denied' in lower and ('docker.sock' in lower or 'docker daemon socket' in lower):
        category = 'docker_socket_permissions'
    elif 'cannot connect to the docker daemon' in lower or 'is the docker daemon running' in lower:
        category = 'docker_daemon_unavailable'
    elif 'port is already allocated' in lower or 'address already in use' in lower:
        category = 'port_conflict'
    elif 'network' in lower and ('not found' in lower or 'failed to create' in lower):
        category = 'docker_network'
    elif operation.startswith('sql_'):
        # libpq startup/connection errors may not include a SQLSTATE even with
        # psql VERBOSITY=sqlstate. Match fixed patterns in memory, never messages.
        if 'password authentication failed' in lower or 'no password supplied' in lower or 'peer authentication failed' in lower:
            category = 'sql_authentication'
        elif 'database' in lower and 'does not exist' in lower:
            category = 'sql_database_missing'
        elif 'role' in lower and 'does not exist' in lower:
            category = 'sql_role_missing'
        elif 'database system is starting up' in lower or 'database system is not yet accepting connections' in lower:
            category = 'sql_server_starting'
        elif 'server closed the connection unexpectedly' in lower or 'server terminated abnormally' in lower:
            category = 'sql_connection_lost'
        elif 'connection refused' in lower or 'could not connect to server' in lower or ('socket' in lower and 'no such file or directory' in lower):
            category = 'sql_connection_unavailable'
        elif exit_code == 2:
            category = 'psql_connection_exit'
        else:
            category = 'sql_error_unclassified'
    return {'stage': stage if stage in STAGES else 'local_preflight',
            'operation': operation if operation in OPERATIONS else 'docker_command',
            'exitCode': exit_code if isinstance(exit_code, int) else None,
            'category': category, 'sqlstate': sqlstate}


def error_fields(error, stage='local_preflight'):
    result = {'category': str(error) if isinstance(error, LabError) else 'local_execution_failed'}
    if isinstance(error, LabError) and error.diagnostic:
        result['diagnostic'] = error.diagnostic
    else:
        result['diagnostic'] = {'stage': stage if stage in STAGES else 'local_preflight',
                                'operation': None, 'exitCode': None, 'category': 'unclassified', 'sqlstate': None}
    return result


def require(ok, code):
    if not ok:
        raise LabError(code)


def validate_lock(data):
    require(data.get('protocol') == 'f03-local-v1', 'lock_invalid')
    for key, repo in [('postgres', 'postgres'), ('postgrest', 'postgrest/postgrest')]:
        row = data.get(key, {})
        require(row.get('version') == VERSIONS[key] and row.get('tag') == TAGS[key], 'lock_version_mismatch')
        require(re.fullmatch(re.escape(repo) + r'@sha256:[0-9a-f]{64}', row.get('digest', '')), 'lock_digest_invalid')
    return data


def counts(snapshot):
    return {k: snapshot[k] for k in ['members', 'products', 'requests']}


def parse_postgrest_binding(stdout, exit_code=0):
    """Validate inspect metadata without leaking its content or connecting to a port."""
    def stop(category):
        raise LabError('postgrest_binding_invalid', {
            'stage': 'postgrest_binding', 'operation': 'container_inspect',
            'exitCode': exit_code if type(exit_code) is int else None,
            'category': category, 'sqlstate': None})

    try:
        data = json.loads(stdout)
    except (ValueError, TypeError, UnicodeError):
        stop('inspect_json_invalid')
    if not isinstance(data, list) or len(data) != 1 or not isinstance(data[0], dict):
        stop('inspect_shape_invalid')
    container = data[0]
    if 'NetworkSettings' not in container:
        stop('network_settings_missing')
    network = container['NetworkSettings']
    if network is None:
        stop('network_settings_null')
    if not isinstance(network, dict):
        stop('network_settings_invalid')
    if 'Ports' not in network:
        stop('ports_missing')
    ports = network['Ports']
    if ports is None:
        stop('ports_null')
    if not isinstance(ports, dict):
        stop('ports_invalid')
    if not ports:
        stop('ports_empty')
    if '3000/tcp' not in ports:
        stop('port_3000_missing')
    bindings = ports['3000/tcp']
    if bindings is None:
        stop('binding_null')
    if not isinstance(bindings, list):
        stop('binding_format_invalid')
    if not bindings:
        stop('binding_empty')
    if len(bindings) != 1:
        stop('binding_multiple')
    binding = bindings[0]
    if not isinstance(binding, dict):
        stop('binding_format_invalid')
    if binding.get('HostIp') != '127.0.0.1':
        stop('binding_not_loopback')
    host_port = binding.get('HostPort')
    if not isinstance(host_port, str) or not re.fullmatch(r'[0-9]{1,5}', host_port):
        stop('binding_host_port_invalid')
    port = int(host_port)
    if not 1 <= port <= 65535:
        stop('binding_host_port_invalid')
    return port


def internal_postgrest_endpoint(container_stdout, network_stdout, run, network_name):
    """No socket access. Trust only our running container on our one internal bridge."""
    def stop(category, exit_code=None):
        raise LabError('postgrest_binding_invalid', {
            'stage': 'postgrest_binding', 'operation': 'container_inspect',
            'exitCode': 0, 'category': category, 'sqlstate': None,
            'containerExitCode': exit_code if type(exit_code) is int else None})
    try:
        containers, networks = json.loads(container_stdout), json.loads(network_stdout)
    except (ValueError, TypeError, UnicodeError):
        stop('inspect_json_invalid')
    if not isinstance(containers, list) or len(containers) != 1 or not isinstance(containers[0], dict):
        stop('inspect_shape_invalid')
    if not isinstance(networks, list) or len(networks) != 1 or not isinstance(networks[0], dict):
        stop('network_inspect_invalid')
    container, network = containers[0], networks[0]
    state = container.get('State')
    if not isinstance(state, dict) or state.get('Running') is not True:
        stop('container_not_running', state.get('ExitCode') if isinstance(state, dict) else None)
    config = container.get('Config')
    if not isinstance(config, dict) or not isinstance(config.get('Labels'), dict) or config['Labels'].get('unimarket.f03') != run:
        stop('container_label_mismatch')
    if network.get('Internal') is not True or network.get('Driver') != 'bridge' or network.get('Name') != network_name:
        stop('network_not_isolated')
    if not isinstance(network.get('Labels'), dict) or network['Labels'].get('unimarket.f03') != run:
        stop('network_label_mismatch')
    settings = container.get('NetworkSettings')
    if not isinstance(settings, dict):
        stop('network_settings_invalid')
    ports = settings.get('Ports')
    if ports is not None and (not isinstance(ports, dict) or any(v for v in ports.values())):
        stop('unexpected_published_port')
    attached = settings.get('Networks')
    if not isinstance(attached, dict) or set(attached) != {network_name} or not isinstance(attached[network_name], dict):
        stop('network_membership_invalid')
    endpoint = attached[network_name]
    if not network.get('Id') or endpoint.get('NetworkID') != network['Id']:
        stop('network_identity_mismatch')
    address = endpoint.get('IPAddress')
    if not isinstance(address, str) or not address:
        stop('container_ip_missing')
    ipam = network.get('IPAM')
    if not isinstance(ipam, dict) or not isinstance(ipam.get('Config'), list):
        stop('network_subnet_invalid')
    try:
        ip = ipaddress.IPv4Address(address)
        subnets = [ipaddress.IPv4Network(v['Subnet']) for v in ipam['Config']
                   if isinstance(v, dict) and isinstance(v.get('Subnet'), str) and ':' not in v['Subnet']]
        rfc1918 = [ipaddress.IPv4Network(x) for x in ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16']]
        valid = any(ip in subnet and ip not in [subnet.network_address, subnet.broadcast_address] for subnet in subnets)
        valid = valid and any(ip in subnet for subnet in rfc1918)
        valid = valid and address not in [v.get('Gateway') for v in ipam['Config'] if isinstance(v, dict)]
    except (ValueError, TypeError):
        stop('container_ip_invalid')
    if not valid:
        stop('container_ip_outside_network')
    return address, 3000


class LoopbackProxy:
    """Loopback listener to one already-validated Docker-internal address only."""
    def __init__(self, address, port):
        self.target = (address, port)
        self.server = self.thread = None

    def start(self):
        target = self.target
        class Handler(socketserver.BaseRequestHandler):
            def handle(self):
                try:
                    self.request.settimeout(15)
                    with socket.create_connection(target, timeout=15) as upstream:
                        peers = [self.request, upstream]
                        while True:
                            readable, _, _ = select.select(peers, [], [], 15)
                            if not readable:
                                return
                            for source in readable:
                                data = source.recv(65536)
                                if not data:
                                    return
                                (upstream if source is self.request else self.request).sendall(data)
                except OSError:
                    return  # Client readiness reports failure, never print server details.
        class Server(socketserver.ThreadingTCPServer):
            daemon_threads = True
            allow_reuse_address = False
            def handle_error(self, request, client_address):
                return  # Do not emit traceback or endpoint details.
        self.server = Server(('127.0.0.1', 0), Handler)
        self.thread = threading.Thread(target=self.server.serve_forever, kwargs={'poll_interval': .1}, daemon=True)
        self.thread.start()
        return self.server.server_address[1]

    def close(self):
        if self.server:
            self.server.shutdown()
            self.server.server_close()
        if self.thread:
            self.thread.join(timeout=2)


class Docker:
    def __init__(self, config):
        require(sys.platform.startswith('linux'), 'use_linux_or_wsl')
        require(Path('/var/run/docker.sock').is_socket(), 'local_docker_socket_missing')
        require(shutil.which('docker') is not None, 'docker_missing')
        # Explicit Unix socket and empty Docker config: never inherit a remote context.
        self.prefix = ['docker', '--host=unix:///var/run/docker.sock', '--config', str(config)]
        self.env = {'PATH': os.defpath, 'DOCKER_CONFIG': str(config)}
        self.stage = 'local_preflight'

    def call(self, *args, input=None, strict=True, operation=None):
        operation = operation or command_name(args)
        try:
            p = subprocess.run(self.prefix + list(args), input=input, text=True,
                               capture_output=True, env=self.env, timeout=90)
        except (OSError, subprocess.TimeoutExpired) as error:
            raise LabError('docker_local_execution_failed', sanitized_failure(
                self.stage, operation, None, exception=error)) from None
        if strict and p.returncode != 0:
            raise LabError('docker_local_command_failed', sanitized_failure(
                self.stage, operation, p.returncode, p.stdout, p.stderr))
        return p

    def version(self, image, key):
        self.stage = 'version_' + key
        args = ['run', '--rm', '--pull=never', '--network', 'none', image]
        args += ['postgres', '--version'] if key == 'postgres' else ['/bin/postgrest', '--version']
        p = self.call(*args)
        match = re.search(r'(?<![0-9.])' + re.escape(VERSIONS[key]) + r'(?![0-9.])', p.stdout + p.stderr)
        if match is None:
            raise LabError('binary_version_mismatch', {'stage': self.stage,
                'operation': self.stage, 'exitCode': p.returncode, 'category': 'version_mismatch', 'sqlstate': None})


def pin(docker):
    require(not (ROOT / 'images.lock.json').exists(), 'lock_already_exists')
    data = {'protocol': 'f03-local-v1'}
    for key, tag in TAGS.items():
        image = json.loads(docker.call('image', 'inspect', tag).stdout)[0]
        repo = tag.rsplit(':', 1)[0]
        digests = [x for x in image.get('RepoDigests', []) if x.startswith(repo + '@sha256:')]
        require(len(digests) == 1, 'local_image_digest_missing')
        docker.version(digests[0], key)
        data[key] = {'tag': tag, 'version': VERSIONS[key], 'digest': digests[0]}
    validate_lock(data)
    with (ROOT / 'images.lock.json').open('x', encoding='utf8') as f:
        json.dump(data, f, indent=2)
    print(json.dumps({'category': 'images_pinned', 'versions': VERSIONS}))


class Experiment:
    def __init__(self, docker, lock):
        self.docker, self.lock = docker, lock
        self.run = 'um-f03-' + uuid.uuid4().hex[:16]
        self.pg, self.api, self.net = [self.run + x for x in ['-pg', '-api', '-net']]
        self.started, self.network = [], False
        self.port = None
        self.proxy = None
        self.report = {'protocol': 'f03-local-results-v1', 'versions': VERSIONS,
                       'verifiedVersions': {},
                       'images': {k: lock[k]['digest'] for k in TAGS},
                       'supabaseEquivalence': False, 'cases': [], 'status': 'preparing'}

    def step(self, stage):
        require(stage in STAGES, 'invalid_stage')
        self.stage = stage
        self.docker.stage = stage

    def psql(self, text, strict=True, operation='sql_statement'):
        return self.docker.call('exec', '-i', '-e', 'PGCONNECT_TIMEOUT=5', self.pg, 'psql', '-X', '-q', '-t', '-A', '-w',
                                '-h', '/var/run/postgresql', '-p', '5432',
                                '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=sqlstate', '-U', 'postgres', '-d', 'f03_lab',
                                input=text, strict=strict, operation=operation)

    def json_sql(self, text, operation):
        return json.loads(self.psql(text + ';', operation=operation).stdout)

    def snapshot(self):
        return self.json_sql(COUNT_SQL, 'sql_snapshot')

    def privileges(self):
        flags = self.json_sql(ACL_SQL, 'sql_acl')
        require(all(v is True for v in flags.values()), 'acl_mismatch')
        return flags

    def marks(self):
        p = self.docker.call('logs', self.pg)
        return (p.stdout + p.stderr).count('F03_LAB_TRIGGER_ENTERED')

    def marker_delta(self, before):
        # Allow local log delivery; no audit INSERT (which would roll back).
        for _ in range(5):
            time.sleep(.1)
            after = self.marks()
        return after - before

    def request(self, method, body=None):
        require(isinstance(self.port, int) and 1 <= self.port <= 65535, 'port_invalid')
        route = '/unimarket_public_products'
        if method in ['PATCH', 'DELETE']:
            route += '?id=eq.' + PRODUCT
        connection = http.client.HTTPConnection('127.0.0.1', self.port, timeout=15)
        try:
            connection.request(method, route, body=json.dumps(body) if body is not None else None,
                               headers={'Content-Type': 'application/json', 'Accept-Profile': 'public',
                                        'Content-Profile': 'public', 'Prefer': 'return=representation'})
            response = connection.getresponse()
            raw = response.read(1024 * 1024)
            try:
                data = json.loads(raw) if raw else None
            except (ValueError, UnicodeError):
                data = None
            return response.status, data
        finally:
            connection.close()

    def read_check(self):
        status, data = self.request('GET')
        require(status == 200 and isinstance(data, list) and len(data) == 2, 'public_read_mismatch')
        require(all(set(row) == PUBLIC_FIELDS for row in data), 'public_projection_mismatch')
        require({r['id'] for r in data} == {PRODUCT, '20000000-0000-4000-8000-000000000003'}, 'public_filter_mismatch')
        return {'http': status, 'count': len(data), 'sevenFields': True, 'filtersMatch': True}

    def sql_probe(self, method, actor='anon'):
        # Rolled back even if an unexpectedly allowed statement succeeds.
        text = ('\\set ON_ERROR_STOP off\n\\set VERBOSITY sqlstate\nbegin;\n'
                + ('set local role anon;\n' if actor == 'anon' else '')
                + STATEMENTS[method] + ';\n\\echo F03_SQLSTATE :SQLSTATE\nrollback;\n')
        p = self.psql(text, strict=False, operation='sql_probe')
        codes = re.findall(r'^F03_SQLSTATE ([A-Z0-9]{5})\s*$', p.stdout, re.M)
        require(p.returncode == 0 and len(codes) == 1, 'sql_probe_invalid')
        return codes[0]

    def bind_postgrest(self):
        self.step('postgrest_binding')
        inspected = self.docker.call('inspect', self.api)
        network = self.docker.call('network', 'inspect', self.net)
        address, port = internal_postgrest_endpoint(inspected.stdout, network.stdout, self.run, self.net)
        if self.proxy:
            self.proxy.close()
        self.proxy = LoopbackProxy(address, port)
        self.port = self.proxy.start()
        self.report['transport'] = {'mode': 'loopback_proxy_internal_bridge', 'dockerPublishedPorts': False}

    def start(self):
        for key in TAGS:
            self.step('version_' + key)
            self.docker.version(self.lock[key]['digest'], key)
            self.report['verifiedVersions'][key] = VERSIONS[key]
        self.step('network_create')
        self.docker.call('network', 'create', '--driver', 'bridge', '--internal', '--label', 'unimarket.f03=' + self.run, self.net)
        self.network = True
        self.started.append(self.pg)
        self.step('postgres_start')
        self.docker.call('run', '-d', '--pull=never', '--name', self.pg, '--network', self.net,
                         '--network-alias', 'pg', '--label', 'unimarket.f03=' + self.run,
                         '--tmpfs', '/var/lib/postgresql/data', '-e', 'POSTGRES_DB=f03_lab',
                         '-e', 'POSTGRES_PASSWORD=f03-lab-only-synthetic', self.lock['postgres']['digest'],
                         '-c', 'log_min_messages=log', '-c', 'logging_collector=off',
                         '-c', 'log_statement=none', '-c', 'log_min_error_statement=panic')
        self.step('postgres_ready')
        for _ in range(40):
            p = self.docker.call('exec', self.pg, 'pg_isready', '-h', '127.0.0.1', '-p', '5432',
                                 '-U', 'postgres', '-d', 'f03_lab', strict=False)
            if p.returncode == 0:
                break
            time.sleep(.5)
        else:
            raise LabError('postgres_not_ready')
        self.step('schema_setup')
        self.psql((ROOT / 'schema.sql').read_text(encoding='utf8'), operation='sql_schema')
        self.step('acl_check')
        self.privileges()
        self.started.append(self.api)
        self.step('postgrest_start')
        self.docker.call('run', '-d', '--pull=never', '--name', self.api, '--network', self.net,
                         '--label', 'unimarket.f03=' + self.run,
                         '-e', 'PGRST_DB_URI=postgres://f03_authenticator:f03-lab-only-synthetic@pg:5432/f03_lab',
                         '-e', 'PGRST_DB_ANON_ROLE=anon', '-e', 'PGRST_DB_SCHEMAS=public',
                         '-e', 'PGRST_DB_EXTRA_SEARCH_PATH=public',
                         '-e', 'PGRST_SERVER_HOST=0.0.0.0', '-e', 'PGRST_SERVER_PORT=3000', self.lock['postgrest']['digest'])
        self.bind_postgrest()
        self.step('postgrest_ready')
        for _ in range(40):
            try:
                self.read_check()
                break
            except (LabError, OSError):
                time.sleep(.5)
        else:
            raise LabError('postgrest_not_ready')

    def case(self, variant, method):
        if self.docker is not None:
            self.step(variant + '_' + method)
        progress = {'variant': variant, 'method': method, 'step': 'acl_check', 'httpStatus': None}
        self.report['activeCase'] = progress
        acl = self.privileges()
        progress['step'] = 'before_snapshot'
        before = self.snapshot()
        progress['step'] = 'before_http_logs'
        marks = self.marks()
        progress['step'] = 'http_inflight'
        status, data = self.request(method, BODY if method == 'POST' else {'title': 'Denied'} if method == 'PATCH' else None)
        progress.update(step='after_http_logs', httpStatus=status)
        http_marks = self.marker_delta(marks)
        progress['step'] = 'after_http_snapshot'
        after_http = self.snapshot()
        code = data.get('code') if isinstance(data, dict) else None
        code = code if isinstance(code, str) and re.fullmatch(r'(?:[A-Z0-9]{5}|PGRST[0-9]{3})', code) else None
        row = {'variant': variant, 'method': method, 'actor': 'anon', 'acl': acl,
               'http': status, 'providerCode': code,
               'httpSqlstate': code if code and re.fullmatch(r'[A-Z0-9]{5}', code) else None,
               'countsBefore': counts(before), 'countsAfterHttp': counts(after_http),
               'httpUnchanged': before == after_http, 'triggerEnteredHttp': http_marks > 0}
        self.report['cases'].append(row)
        require(before == after_http and not 200 <= status < 300, 'unexpected_http_effect_or_success')
        progress['step'] = 'before_sql_logs'
        marks = self.marks()
        progress['step'] = 'sql_probe'
        row['sqlstate'] = self.sql_probe(method)
        progress['step'] = 'after_sql_logs'
        row['triggerEnteredSql'] = self.marker_delta(marks) > 0
        progress['step'] = 'after_sql_snapshot'
        after_sql = self.snapshot()
        row['countsAfterSql'] = counts(after_sql)
        row['sqlUnchanged'] = before == after_sql
        row['publicReadAfter'] = self.read_check()
        self.privileges()
        require(row['sqlUnchanged'] and row['sqlstate'] != '00000', 'unexpected_sql_effect_or_success')
        progress['step'] = 'completed'

    def execute(self):
        self.start()
        self.step('initial_snapshot')
        require(counts(self.snapshot()) == {'members': 4, 'products': 4, 'requests': 3}, 'fixture_counts_mismatch')
        self.step('initial_public_read')
        self.report['publicReadBefore'] = self.read_check()
        for method in STATEMENTS:
            self.case('without_trigger', method)
        self.step('trigger_setup')
        self.psql((ROOT / 'trigger.sql').read_text(encoding='utf8'), operation='sql_trigger')
        self.step('observer_control')
        # Positive observation control: postgres already has authority. No grant to anon.
        before = self.snapshot()
        marks = self.marks()
        state = self.sql_probe('POST', actor='postgres')
        signalled = self.marker_delta(marks) > 0
        self.report['observerControl'] = {'actor': 'postgres', 'sqlstate': state,
                                          'markerSeen': signalled, 'unchanged': before == self.snapshot()}
        require(state == '42501' and signalled and self.report['observerControl']['unchanged'], 'observer_control_failed')
        # Fresh server/schema cache; do not guess that an async reload completed.
        self.step('postgrest_restart')
        self.docker.call('restart', self.api)
        self.bind_postgrest()
        self.step('postgrest_restart')
        for _ in range(40):
            try:
                self.read_check()
                break
            except (LabError, OSError):
                time.sleep(.5)
        else:
            raise LabError('postgrest_restart_not_ready')
        for method in STATEMENTS:
            self.case('with_trigger', method)
        fixed = [r for r in self.report['cases'] if r['variant'] == 'with_trigger']
        baseline = [r for r in self.report['cases'] if r['variant'] == 'without_trigger']
        self.report['baseline500Reproduced'] = any(r['http'] == 500 for r in baseline)
        self.report['solutionDemonstratedInLocalCombination'] = self.report['baseline500Reproduced'] and all(
            r['http'] in [401, 403] and r['httpSqlstate'] == '42501' and r['sqlstate'] == '42501'
            and r['httpUnchanged'] and r['sqlUnchanged'] for r in fixed)
        self.report['status'] = 'completed'

    def close(self):
        # Only containers/networks generated by this invocation and bearing its label.
        self.step('lab_cleanup')
        if self.proxy:
            self.proxy.close()
        for name in reversed(self.started):
            p = self.docker.call('inspect', name, strict=False)
            if p.returncode != 0:
                continue
            labels = json.loads(p.stdout)[0]['Config'].get('Labels') or {}
            require(labels.get('unimarket.f03') == self.run, 'lab_cleanup_label_mismatch')
            self.docker.call('rm', '-f', name)
        if self.network:
            labels = json.loads(self.docker.call('network', 'inspect', self.net).stdout)[0].get('Labels') or {}
            require(labels.get('unimarket.f03') == self.run, 'lab_cleanup_label_mismatch')
            self.docker.call('network', 'rm', self.net)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['check', 'preflight', 'startup-check', 'pin', 'run'])
    args = parser.parse_args()
    experiment = None
    try:
        if args.action == 'check':
            require(all((ROOT / f).is_file() for f in ['schema.sql', 'trigger.sql']), 'lab_files_missing')
            print(json.dumps({'category': 'prepared_not_run', 'versions': VERSIONS,
                              'imagesPinned': (ROOT / 'images.lock.json').is_file(), 'remoteExecuted': False}))
            return 0
        with tempfile.TemporaryDirectory(prefix='f03-empty-docker-config-') as config:
            docker = Docker(config)
            if args.action == 'pin':
                pin(docker)
                return 0
            require((ROOT / 'images.lock.json').is_file(), 'images_not_pinned')
            lock = validate_lock(json.loads((ROOT / 'images.lock.json').read_text(encoding='utf8')))
            if args.action == 'preflight':
                for key in TAGS:
                    docker.version(lock[key]['digest'], key)
                print(json.dumps({'category': 'local_images_verified', 'verifiedVersions': VERSIONS,
                                  'sqlExecuted': False, 'httpExecuted': False, 'supabaseConnected': False}))
                return 0
            experiment = Experiment(docker, lock)
            try:
                if args.action == 'startup-check':
                    experiment.start()
                    experiment.step('initial_snapshot')
                    require(counts(experiment.snapshot()) == {'members': 4, 'products': 4, 'requests': 3}, 'fixture_counts_mismatch')
                    experiment.report['status'] = 'startup_verified'
                    experiment.report['category'] = 'local_startup_verified'
                else:
                    experiment.execute()
            except Exception as error:
                experiment.report['status'] = 'stopped'
                experiment.report.update(error_fields(error, getattr(experiment, 'stage', 'local_preflight')))
            finally:
                try:
                    experiment.close()
                    experiment.report['labResourcesRemoved'] = True
                except Exception as error:
                    experiment.report['labResourcesRemoved'] = False
                    experiment.report['status'] = 'stopped'
                    experiment.report['cleanupDiagnostic'] = error_fields(error, 'lab_cleanup')['diagnostic']
                    experiment.report.setdefault('category', 'local_cleanup_failed')
                output = ROOT / 'results'
                output.mkdir(exist_ok=True)
                with (output / (experiment.run + '.json')).open('x', encoding='utf8') as f:
                    json.dump(experiment.report, f, indent=2)
                print(json.dumps(experiment.report))
            return 0 if experiment.report['status'] in ['completed', 'startup_verified'] else 2
    except Exception as error:
        print(json.dumps({**error_fields(error), 'remoteExecuted': False}))
        return 2


if __name__ == '__main__':
    sys.exit(main())
