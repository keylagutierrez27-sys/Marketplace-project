"""Real CLI/PG integration, only inside a disposable Linux network namespace.

No repository SQL or environment credentials are read. Optional artifact fetching
is restricted to one public npm tarball verified by pinned SHA-512.
"""
import argparse
import base64
import hashlib
import io
import json
import mmap
import os
from pathlib import Path
import secrets
import ssl
import shutil
import subprocess
import tarfile
import tempfile
import time
import urllib.request
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent
IMAGE = 'postgres@sha256:97fb53376be3e4fb1a8a61421daa69dcc3bf2fa39bda3259f5245f9a455af1a9'
CLI_URL = 'https://registry.npmjs.org/@supabase/cli-linux-x64/-/cli-linux-x64-3.4.0.tgz'
CLI_INTEGRITY = 'NFfuyWBEn7Dugfk2nRSA+EwiaXM5YaKJ9OGXagOD/1hxFhh2ottUjXAHJ6ISdTYEJ7PFTrSgkq1RmUEmNX8ZeQ=='
IDENTITY_SQL = """select current_user::text as current_user, session_user::text as session_user,
 current_setting('server_version') as version,
 (select ssl from pg_catalog.pg_stat_ssl where pid=pg_backend_pid()) as tls,
 (select version like 'TLS%' from pg_catalog.pg_stat_ssl where pid=pg_backend_pid()) as tls_protocol;"""
MIGRATION_VERSION = '20000101000000'
MIGRATION = 'CREATE TABLE public.explicit_channel_lab_marker (id integer PRIMARY KEY);\n'


class Stopped(Exception):
    pass


def require(value, category):
    if not value:
        raise Stopped(category)


def safe_category(text):
    lower = text.lower()
    if any(p in lower for p in ['expired', 'cert_has_expired']):
        return 'tls_expired'
    if any(p in lower for p in ['altname', 'hostname', 'does not match', 'ip address mismatch']):
        return 'tls_hostname'
    if any(p in lower for p in ['certificate', 'issuer', 'trusted ca', 'self-signed', 'unable_to_verify']):
        return 'tls_ca_or_certificate'
    if any(p in lower for p in ['28p01', 'password authentication failed', 'invalid database password']):
        return 'password_rejected'
    return 'unclassified'


def contains_secret(secret, *texts):
    variants = [secret, quote(secret, safe='')]
    return any(variant in text for variant in variants for text in texts)


def connection_url(host='localhost'):
    require(host in ('localhost', '127.0.0.1'), 'nonlocal_destination_rejected')
    # TLS/CA deliberately absent here: cases verify the PGSSL environment itself.
    return f'postgresql://postgres@{host}:6543/postgres?passfile=&connect_timeout=3'


def cli_arguments(mode, host='localhost'):
    require(mode in ('query', 'push'), 'invalid_lab_operation')
    common = ['--db-url', connection_url(host), '--workdir', '/lab/work']
    return ['db', mode, *common, *(['--read-only', '--output-format', 'json'] if mode == 'query' else ['--skip-vault', '--yes'])]


def check_marker(work):
    files = list((work / 'supabase/migrations').iterdir())
    require(len(files) == 1 and files[0].name == MIGRATION_VERSION + '_lab_only.sql' and
            files[0].read_text() == MIGRATION, 'lab_migration_scope_mismatch')


def fetch_cli(destination):
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with opener.open(CLI_URL, timeout=60) as response:
        raw = response.read(200_000_001)
    require(len(raw) <= 200_000_000, 'artifact_too_large')
    require(base64.b64encode(hashlib.sha512(raw).digest()).decode() == CLI_INTEGRITY, 'artifact_integrity_mismatch')
    with tarfile.open(fileobj=io.BytesIO(raw), mode='r:gz') as archive:
        members = [m for m in archive.getmembers() if m.isfile() and m.name == 'package/bin/supabase']
        require(len(members) == 1 and members[0].size < 250_000_000, 'artifact_layout_invalid')
        with archive.extractfile(members[0]) as source:
            destination.write_bytes(source.read())
    destination.chmod(0o700)


def generate_certificates(directory, run):
    def openssl(*args):
        run(['openssl', *args], category='certificate_generation_failed')
    ca = directory / 'ca.pem'
    cakey = directory / 'ca-key.pem'
    openssl('req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', str(cakey), '-out', str(ca),
            '-subj', '/CN=UniMarket synthetic integration CA', '-days', '2', '-sha256')
    openssl('req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', str(directory / 'other-key.pem'),
            '-out', str(directory / 'other-ca.pem'), '-subj', '/CN=Unrelated synthetic CA', '-days', '2', '-sha256')
    extension = directory / 'extensions.cnf'
    extension.write_text('basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\n'
                         'extendedKeyUsage=serverAuth\nsubjectAltName=DNS:localhost\n')
    openssl('req', '-new', '-newkey', 'rsa:2048', '-nodes', '-keyout', str(directory / 'server-key.pem'),
            '-out', str(directory / 'server.csr'), '-subj', '/CN=localhost')
    openssl('x509', '-req', '-in', str(directory / 'server.csr'), '-CA', str(ca), '-CAkey', str(cakey),
            '-CAcreateserial', '-out', str(directory / 'valid.pem'), '-days', '1', '-sha256', '-extfile', str(extension))
    # Explicit expired validity, not a clock change or malformed negative lifetime.
    (directory / 'index').write_text('')
    (directory / 'serial').write_text('10\n')
    config = directory / 'ca.cnf'
    config.write_text(f'[ca]\ndefault_ca=lab\n[lab]\ndatabase={directory}/index\nserial={directory}/serial\n'
                      f'new_certs_dir={directory}\ncertificate={ca}\nprivate_key={cakey}\n'
                      'default_md=sha256\npolicy=policy\n[policy]\ncommonName=supplied\n')
    openssl('ca', '-batch', '-config', str(config), '-in', str(directory / 'server.csr'),
            '-out', str(directory / 'expired.pem'), '-startdate', '20000101000000Z', '-enddate', '20010101000000Z',
            '-extfile', str(extension), '-notext')


class Lab:
    def __init__(self, root, report):
        self.root = root
        self.report = report
        self.secret = 'synthetic-only-' + secrets.token_hex(20)
        self.pg = 'um-explicit-tls-' + secrets.token_hex(6)
        self.proxy = None
        self.created = False
        self.clients = []
        self.stage = 'preflight'
        self.env = {'PATH': os.defpath, 'LANG': 'C.UTF-8'}
        self.docker_config = root / 'docker-config'
        self.docker_config.mkdir()
        self.prefix = ['docker', '--host=unix:///var/run/docker.sock', '--config', str(self.docker_config)]

    def run(self, args, *, data=None, environment=None, category='local_command_failed', strict=True, timeout=40):
        require(not contains_secret(self.secret, *args), 'secret_in_arguments')
        try:
            result = subprocess.run(args, input=data, text=True, capture_output=True, timeout=timeout,
                                    env=environment or self.env)
        except (OSError, subprocess.TimeoutExpired):
            raise Stopped(category) from None
        require(not contains_secret(self.secret, result.stdout, result.stderr), 'secret_in_output')
        if strict:
            require(result.returncode == 0, category)
        return result

    def docker(self, *args, **kwargs):
        return self.run([*self.prefix, *args], **kwargs)

    def sql(self, sql):
        return self.docker('exec', '-i', self.pg, 'psql', '-X', '-A', '-t', '-q', '-v', 'ON_ERROR_STOP=1',
                           '-h', '/var/run/postgresql', '-U', 'postgres', '-d', 'postgres', data=sql,
                           category='local_setup_or_snapshot_failed').stdout.strip()

    def snapshot(self):
        return self.sql("""select json_build_object(
          'marker',to_regclass('public.explicit_channel_lab_marker') is not null,
          'tables',(select count(*) from pg_tables where schemaname not in ('pg_catalog','information_schema')),
          'history',to_regclass('supabase_migrations.schema_migrations') is not null);""")

    def statistics(self):
        return json.loads((self.root / 'proxy-stats.json').read_text())

    def server_certificate(self, variant):
        self.docker('cp', str(self.root / (variant + '.pem')), self.pg + ':/tls/server.pem')
        self.docker('exec', self.pg, 'chown', 'postgres:postgres', '/tls/server.pem')
        self.sql('select pg_reload_conf();')
        expected = hashlib.sha256(ssl.PEM_cert_to_DER_cert((self.root / (variant + '.pem')).read_text())).hexdigest()
        for _ in range(30):
            result = self.run(['nsenter', '--target', str(self.pid), '--net', 'python3', '-I',
                               str(ROOT / 'integration_proxy.py'), '--probe-certificate'],
                              category='certificate_probe_failed')
            if json.loads(result.stdout)['sha256'] == expected:
                return
            time.sleep(0.1)
        raise Stopped('server_certificate_not_active_' + variant)

    def start(self, certificate='valid'):
        self.stage = 'postgres_start'
        hba = 'local all all trust\nhostssl all postgres 127.0.0.1/32 scram-sha-256\nhost all all 0.0.0.0/0 reject\n'
        (self.root / 'pg_hba.conf').write_text(hba)
        # Copy synthetic TLS files before PostgreSQL starts. Never restart tmpfs PGDATA.
        bootstrap = ('cp /seed/server.pem /tls/server.pem; cp /seed/server.key /tls/server.key; '
                     'cp /seed/pg_hba.conf /tls/pg_hba.conf; chown -R postgres:postgres /tls; '
                     'chmod 600 /tls/server.key; exec docker-entrypoint.sh postgres '
                     '-c listen_addresses=127.0.0.1 -c ssl=on -c ssl_cert_file=/tls/server.pem '
                     '-c ssl_key_file=/tls/server.key -c hba_file=/tls/pg_hba.conf '
                     '-c log_statement=none -c log_min_error_statement=panic -c logging_collector=off')
        self.created = True
        self.docker('run', '-d', '--pull=never', '--name', self.pg, '--network', 'none',
                    '--label', 'unimarket.explicit-tls-lab=' + self.pg, '--log-driver', 'none',
                    '--tmpfs', '/var/lib/postgresql/data:rw,noexec,nosuid', '--tmpfs', '/tls:rw,noexec,nosuid',
                    '--mount', f'type=bind,src={self.root}/{certificate}.pem,dst=/seed/server.pem,readonly',
                    '--mount', f'type=bind,src={self.root}/server-key.pem,dst=/seed/server.key,readonly',
                    '--mount', f'type=bind,src={self.root}/pg_hba.conf,dst=/seed/pg_hba.conf,readonly',
                    '-e', 'POSTGRES_HOST_AUTH_METHOD=trust', '--entrypoint', 'sh', IMAGE, '-ec', bootstrap)
        for _ in range(80):
            ready = self.docker('exec', self.pg, 'pg_isready', '-h', '127.0.0.1', '-U', 'postgres', strict=False)
            if ready.returncode == 0:
                break
            time.sleep(0.25)
        else:
            raise Stopped('postgres_not_ready')
        version = self.sql('show server_version;')
        require(version.startswith('17.12'), 'postgres_version_mismatch')
        self.report['postgresVersion'] = '17.12'
        # Password only over captured stdin during isolated local bootstrap, never argv.
        self.sql("ALTER ROLE postgres PASSWORD '" + self.secret + "';\n")
        require(self.sql('show ssl;') == 'on', 'postgres_tls_not_enabled')
        state = json.loads(self.docker('inspect', self.pg).stdout)[0]
        require(state['HostConfig']['NetworkMode'] == 'none' and not state['HostConfig'].get('PortBindings'), 'network_isolation_failed')
        pid = state['State']['Pid']
        self.pid = pid
        stats = self.root / 'proxy-stats.json'
        self.proxy = subprocess.Popen(['nsenter', '--target', str(pid), '--net', 'python3', '-I',
                                     str(ROOT / 'integration_proxy.py'), str(stats)],
                                    env=self.env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(50):
            if stats.exists():
                break
            require(self.proxy.poll() is None, 'proxy_start_failed')
            time.sleep(0.1)
        require(stats.exists(), 'proxy_not_ready')
        self.report['network'] = 'none_shared_loopback_namespace_no_published_ports'

    def cli(self, mode, *, host='localhost', ca='ca.pem', password=None):
        self.stage = 'cli_' + mode
        check_marker(self.root / 'work')
        environment = {**self.env, 'PGPASSWORD': self.secret if password is None else password,
                       'PGSSLMODE': 'verify-full', 'PGSSLROOTCERT': '/lab/ca.pem',
                       'SUPABASE_TELEMETRY_DISABLED': '1'}
        args = cli_arguments(mode, host)
        client = self.pg + '-cli-' + str(len(self.clients))
        self.clients.append(client)
        command = ['run', '-i', '--rm', '--name', client, '--label', 'unimarket.explicit-tls-lab=' + self.pg,
                   '--pull=never', '--network', 'container:' + self.pg,
                   '--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
                   '--log-driver', 'none', '--tmpfs', '/tmp:rw,noexec,nosuid', '--tmpfs', '/root:rw,noexec,nosuid',
                   '--mount', f'type=bind,src={self.root}/supabase,dst=/lab/supabase,readonly',
                   '--mount', f'type=bind,src={self.root}/work,dst=/lab/work',
                   '--mount', f'type=bind,src={self.root}/{ca},dst=/lab/ca.pem,readonly',
                   '--workdir', '/lab/work', '--entrypoint', '/lab/supabase']
        for name in ['PGPASSWORD', 'PGSSLMODE', 'PGSSLROOTCERT', 'SUPABASE_TELEMETRY_DISABLED']:
            command += ['-e', name]  # Values exist only in the Docker client's environment.
        command += ['-e', 'HOME=/tmp/home', '-e', 'TMPDIR=/tmp', IMAGE, *args]
        try:
            return self.docker(*command, data=IDENTITY_SQL if mode == 'query' else '',
                               environment=environment, strict=False, timeout=60)
        finally:
            environment.clear()

    def verify_no_secret_files(self):
        for path in (self.root / 'work').rglob('*'):
            if path.is_file():
                require(not contains_secret(self.secret, path.read_bytes().decode('utf8', errors='ignore')), 'secret_in_cli_files')

    def cleanup(self):
        # Inspect ownership before removing only this run's explicitly named containers.
        failures = []
        for name in self.clients:
            try:
                self.remove_owned(name)
            except Exception:
                failures.append('client_cleanup_unconfirmed')
        if self.proxy:
            self.proxy.terminate()
            try:
                self.proxy.wait(timeout=5)
            except subprocess.TimeoutExpired:
                self.proxy.kill()
                self.proxy.wait(timeout=5)
        if self.created:
            try:
                self.remove_owned(self.pg)
            except Exception:
                failures.append('postgres_cleanup_unconfirmed')
        require(not failures, failures[0] if failures else 'lab_cleanup_unconfirmed')

    def remove_owned(self, name):
        listed = self.docker('ps', '-a', '--filter', 'name=^/' + name + '$', '--format', '{{.Names}}')
        if not listed.stdout.strip():
            return
        require(listed.stdout.strip() == name, 'cleanup_scope_mismatch')
        owner = self.docker('inspect', '--format', '{{ index .Config.Labels "unimarket.explicit-tls-lab" }}', name)
        require(owner.stdout.strip() == self.pg, 'cleanup_ownership_mismatch')
        self.docker('rm', '-f', '-v', name, category='lab_cleanup_failed')
        absent = self.docker('ps', '-a', '--filter', 'name=^/' + name + '$', '--format', '{{.Names}}')
        require(not absent.stdout.strip(), 'lab_cleanup_unconfirmed')


def run_lab(args):
    report = {'status': 'stopped', 'category': None, 'cases': [], 'cliExecuted': False,
              'supabaseContacted': False, 'labResourcesRemoved': False, 'temporaryFilesRemoved': False,
              'F03': 'failed', 'runState': 'blocked', 'T034': 'pending'}
    root = Path(tempfile.mkdtemp(prefix='um-explicit-cli-tls-'))
    lab = Lab(root, report)
    try:
        require(os.name == 'posix' and Path('/var/run/docker.sock').is_socket(), 'linux_local_docker_required')
        for tool in ['docker', 'openssl', 'nsenter', 'python3']:
            require(shutil.which(tool), 'local_tool_missing_' + tool)
        if args.fetch_cli:
            lab.stage = 'public_npm_artifact'
            fetch_cli(root / 'supabase')
            report['artifactSource'] = 'public_npm_sha512_verified'
        else:
            require(args.cli and Path(args.cli).is_file(), 'linux_cli_artifact_required')
            shutil.copyfile(args.cli, root / 'supabase')
            (root / 'supabase').chmod(0o700)
        require((root / 'supabase').read_bytes()[:4] == b'\x7fELF', 'linux_cli_artifact_required')
        report['cliBinarySha256'] = hashlib.sha256((root / 'supabase').read_bytes()).hexdigest()
        lab.docker('image', 'inspect', IMAGE, category='pinned_postgres_image_missing')
        generate_certificates(root, lab.run)
        work = root / 'work'
        migrations = work / 'supabase/migrations'
        migrations.mkdir(parents=True)
        (migrations / (MIGRATION_VERSION + '_lab_only.sql')).write_text(MIGRATION)
        (work / 'supabase/config.toml').write_text('project_id="explicit_tls_lab"\n[db]\nport=5432\nshadow_port=54320\nmajor_version=17\n[db.seed]\nenabled=false\n')
        lab.start()
        version_name = lab.pg + '-version'
        lab.clients.append(version_name)
        version = lab.docker('run', '--rm', '--name', version_name, '--label', 'unimarket.explicit-tls-lab=' + lab.pg,
                             '--pull=never', '--network', 'none', '--read-only',
                             '--entrypoint', '/lab/supabase', '--mount', f'type=bind,src={root}/supabase,dst=/lab/supabase,readonly',
                             '-e', 'SUPABASE_TELEMETRY_DISABLED=1', IMAGE, '--version', category='cli_runtime_unavailable')
        require(version.stdout.strip() == '3.4.0', 'cli_version_mismatch')
        report['cliExecuted'] = True
        report['cliVersion'] = '3.4.0'
        for variant, overrides in [('valid', {}), ('wrong_password', {'password': 'synthetic-wrong-password'}),
                                   ('wrong_ca', {'ca': 'other-ca.pem'}),
                                   ('wrong_hostname', {'host': '127.0.0.1'}), ('expired', {})]:
            if variant == 'expired':
                # Fresh tmpfs instance: don't attribute an unconfirmed certificate
                # reload to the client. Verify the actually served certificate below.
                lab.cleanup()
                lab.clients = []
                lab.proxy = None
                lab.created = False
                lab.start('expired')
            lab.server_certificate('expired' if variant == 'expired' else 'valid')
            for mode in ['query', 'push']:
                before = lab.snapshot()
                counts = lab.statistics()
                result = lab.cli(mode, **overrides)
                time.sleep(0.1)
                after = lab.snapshot()
                delta = {k: lab.statistics()[k] - counts[k] for k in counts}
                category = 'success' if result.returncode == 0 else safe_category(result.stdout + '\n' + result.stderr)
                case = {'case': variant, 'operation': mode, 'exitCode': result.returncode, 'category': category,
                        'sqlTlsRequests': delta['ssl'], 'plaintextOrFallbackRequests': delta['plaintext_or_other'],
                        'snapshotUnchanged': before == after, 'secretAbsentFromArgumentsAndOutput': True}
                report['cases'].append(case)
                lab.verify_no_secret_files()
                require(delta['ssl'] > 0 and delta['plaintext_or_other'] == 0, 'plaintext_or_unobserved_transport')
                if variant == 'valid':
                    require(result.returncode == 0, 'valid_cli_' + mode + '_failed_' + category)
                    if mode == 'query':
                        rows = json.loads(result.stdout)
                        require(isinstance(rows, list) and len(rows) == 1, 'identity_response_format_unexpected')
                        row = rows[0]
                        require(row['current_user'] == row['session_user'] == 'postgres' and row['tls'] is True and
                                row['tls_protocol'] is True and row['version'].startswith('17.12'), 'identity_or_tls_mismatch')
                        case['identity'] = {'current_user': 'postgres', 'session_user': 'postgres', 'tls': True, 'version': '17.12'}
                    else:
                        require(lab.sql("select count(*) from supabase_migrations.schema_migrations where version='20000101000000';") == '1'
                                and json.loads(after)['marker'] is True, 'lab_migration_not_verified')
                        report['positiveLabMigrationVerified'] = True
                else:
                    expected = {'wrong_password': 'password_rejected', 'wrong_ca': 'tls_ca_or_certificate',
                                'expired': 'tls_expired', 'wrong_hostname': 'tls_hostname'}[variant]
                    require(result.returncode != 0 and before == after and category == expected, 'negative_case_not_demonstrated_' + variant)
        require(lab.sql("select count(*) from pg_tables where schemaname not in ('pg_catalog','information_schema') "
                        "and not(schemaname='public' and tablename='explicit_channel_lab_marker') "
                        "and not(schemaname='supabase_migrations' and tablename in('schema_migrations','seed_files'));") == '0',
                'unexpected_lab_objects')
        report['status'] = 'passed_local_cli_integration'
    except Exception as error:
        report['status'] = 'stopped'
        report['category'] = str(error) if isinstance(error, Stopped) else 'local_execution_unclassified'
        report['stage'] = lab.stage
    finally:
        try:
            lab.cleanup()
            report['labResourcesRemoved'] = True
        except Exception:
            report['failureBeforeCleanup'] = report['category']
            report['status'] = 'stopped'
            report['category'] = 'lab_cleanup_unconfirmed'
        # Only a generated, checked directory under the system temporary directory.
        require(root.parent == Path(tempfile.gettempdir()) and root.name.startswith('um-explicit-cli-tls-'), 'temporary_cleanup_scope_invalid')
        shutil.rmtree(root)
        report['temporaryFilesRemoved'] = not root.exists()
    return report


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch-cli', action='store_true', help='Fetch only the fixed, integrity-pinned public npm artifact before isolation.')
    parser.add_argument('--cli', help='Existing Linux CLI 3.4.0 artifact; never a credential or URL.')
    options = parser.parse_args()
    output = run_lab(options)
    print(json.dumps(output, indent=2))
    raise SystemExit(0 if output['status'] == 'passed_local_cli_integration' else 1)
