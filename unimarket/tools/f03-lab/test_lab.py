"""Pure local checks with doubles. No Docker, SQL engine or HTTP connections."""
import contextlib
import io
import json
from pathlib import Path
import tempfile
import unittest
from types import SimpleNamespace
from unittest.mock import patch
import lab


def image_lock():
    return {'protocol': 'f03-local-v1', **{
        k: {'tag': lab.TAGS[k], 'version': lab.VERSIONS[k],
            'digest': lab.TAGS[k].split(':')[0] + '@sha256:' + 'a' * 64}
        for k in lab.TAGS}}


def internal_metadata(run, name, address='172.30.0.3'):
    container = {'State': {'Running': True, 'ExitCode': 0},
                 'Config': {'Labels': {'unimarket.f03': run}},
                 'NetworkSettings': {'Ports': {'3000/tcp': None},
                                     'Networks': {name: {'NetworkID': 'synthetic-network-id', 'IPAddress': address}}}}
    network = {'Id': 'synthetic-network-id', 'Name': name, 'Internal': True, 'Driver': 'bridge',
               'Labels': {'unimarket.f03': run}, 'IPAM': {'Config': [{'Subnet': '172.30.0.0/24', 'Gateway': '172.30.0.1'}]}}
    return container, network


class LocalChecks(unittest.TestCase):
    def test_psql_connection_failures_are_sanitized_without_inventing_sqlstate(self):
        cases = [('psql: error: connection to server on socket private failed: No such file or directory', 'sql_connection_unavailable'),
                 ('psql: error: connection refused secret-path', 'sql_connection_unavailable'),
                 ('server closed the connection unexpectedly private', 'sql_connection_lost'),
                 ('FATAL: database system is starting up private', 'sql_server_starting'),
                 ('FATAL: password authentication failed for user private', 'sql_authentication'),
                 ('FATAL: database private does not exist', 'sql_database_missing'),
                 ('FATAL: role private does not exist', 'sql_role_missing'),
                 ('unrecognized-private-output', 'psql_connection_exit')]
        for stderr, category in cases:
            with self.subTest(category=category):
                safe = lab.sanitized_failure('schema_setup', 'sql_schema', 2, stderr=stderr)
                self.assertEqual(safe['category'], category)
                self.assertIsNone(safe['sqlstate'])
                self.assertNotIn('private', json.dumps(safe))

    def test_sqlstate_formats_only_extract_code_not_sql_messages(self):
        cases = [('ERROR:  42601: private statement', '42601', 'sql_access_or_definition'),
                 ('FATAL: 57P03: private details', '57P03', 'sql_server_starting'),
                 ('SQLSTATE=08006 private details', '08006', 'sql_connection'),
                 ('SQL state: 23505 private details', '23505', 'sql_constraint')]
        for text, state, category in cases:
            safe = lab.sanitized_failure('schema_setup', 'sql_schema', 3, stderr=text)
            self.assertEqual(safe['sqlstate'], state)
            self.assertEqual(safe['category'], category)
            self.assertNotIn('private', json.dumps(safe))

    def test_psql_arguments_never_prompt_and_do_not_inherit_a_remote_endpoint(self):
        docker = unittest.mock.Mock()
        experiment = lab.Experiment(docker, image_lock())
        experiment.psql('synthetic SQL not executed', operation='sql_schema')
        args = docker.call.call_args.args
        self.assertIn('-w', args)
        self.assertEqual(args[args.index('-h') + 1], '/var/run/postgresql')
        self.assertEqual(args[args.index('-p') + 1], '5432')
        self.assertIn('PGCONNECT_TIMEOUT=5', args)
        self.assertIn('VERBOSITY=sqlstate', args)

    def test_postgrest_version_explicit_binary_for_image_without_entrypoint(self):
        docker = lab.Docker.__new__(lab.Docker)
        image = image_lock()['postgrest']['digest']
        with patch.object(docker, 'call', return_value=SimpleNamespace(returncode=0, stdout='PostgREST 12.2.3', stderr='')) as call:
            docker.version(image, 'postgrest')
        call.assert_called_once_with('run', '--rm', '--pull=never', '--network', 'none', image, '/bin/postgrest', '--version')
        self.assertEqual(docker.stage, 'version_postgrest')

    def test_postgres_version_keeps_its_explicit_binary(self):
        docker = lab.Docker.__new__(lab.Docker)
        image = image_lock()['postgres']['digest']
        with patch.object(docker, 'call', return_value=SimpleNamespace(returncode=0, stdout='postgres (PostgreSQL) 17.12', stderr='')) as call:
            docker.version(image, 'postgres')
        call.assert_called_once_with('run', '--rm', '--pull=never', '--network', 'none', image, 'postgres', '--version')

    def test_explicit_postgrest_binary_still_requires_pinned_version(self):
        docker = lab.Docker.__new__(lab.Docker)
        with patch.object(docker, 'call', return_value=SimpleNamespace(returncode=0, stdout='PostgREST 12.2.4', stderr='')):
            with self.assertRaises(lab.LabError) as error:
                docker.version(image_lock()['postgrest']['digest'], 'postgrest')
        self.assertEqual(error.exception.diagnostic['category'], 'version_mismatch')

    def test_digest_lock_rejects_tags_versions_and_missing_digest(self):
        self.assertEqual(lab.validate_lock(image_lock())['postgres']['version'], '17.12')
        for key, value in [('digest', 'postgres:latest'), ('version', '17'), ('tag', 'postgres:latest')]:
            data = image_lock()
            data['postgres'][key] = value
            with self.assertRaises(lab.LabError):
                lab.validate_lock(data)

    def test_six_cases_and_trigger_has_no_data_write_or_elevated_mode(self):
        self.assertEqual(set(lab.STATEMENTS), {'POST', 'PATCH', 'DELETE'})
        trigger = (lab.ROOT / 'trigger.sql').read_text()
        self.assertIn('security invoker', trigger)
        self.assertIn("search_path=''", trigger)
        self.assertIn("errcode='42501'", trigger)
        self.assertIn("raise log 'F03_LAB_TRIGGER_ENTERED'", trigger)
        self.assertNotIn('security definer', trigger)
        self.assertNotIn('insert into', trigger)
        schema = (lab.ROOT / 'schema.sql').read_text()
        self.assertIn('join public.unimarket_demo_members', schema)
        self.assertIn('grant select on public.unimarket_public_products to anon', schema)
        self.assertNotRegex(schema, r'(?is)grant\s+(insert|update|delete|all)\b[^;]*\bto\s+anon')

    def test_sql_probe_records_state_and_always_rolls_back_without_grants(self):
        experiment = lab.Experiment(None, image_lock())
        captured = []
        def psql(text, strict, operation):
            self.assertEqual(operation, 'sql_probe')
            captured.append(text)
            return SimpleNamespace(returncode=0, stdout='F03_SQLSTATE 42501\n', stderr='not printed')
        experiment.psql = psql
        for method in lab.STATEMENTS:
            self.assertEqual(experiment.sql_probe(method), '42501')
        self.assertTrue(all('set local role anon;' in s and s.endswith('rollback;\n') for s in captured))
        self.assertTrue(all('grant ' not in s for s in captured))

    def test_http500_is_observed_not_accepted_as_a_fix(self):
        experiment = lab.Experiment(None, image_lock())
        snapshot = {'members': 4, 'products': 4, 'requests': 3, 'fingerprint': 'synthetic-hash'}
        experiment.snapshot = lambda: dict(snapshot)
        experiment.privileges = lambda: {'anon_no_write': True}
        experiment.marks = lambda: 0
        experiment.marker_delta = lambda before: 0
        experiment.request = lambda method, body: (500, {'code': '55000', 'message': 'private-response-not-saved'})
        experiment.sql_probe = lambda method: '55000'
        experiment.read_check = lambda: {'http': 200, 'count': 2}
        experiment.case('without_trigger', 'POST')
        row = experiment.report['cases'][0]
        self.assertEqual(row['http'], 500)
        self.assertEqual(row['sqlstate'], '55000')
        self.assertFalse(row['triggerEnteredHttp'])
        self.assertNotIn('private-response-not-saved', json.dumps(experiment.report))

    def test_http_changes_stop_before_sql_probe(self):
        experiment = lab.Experiment(None, image_lock())
        snapshots = iter([{'members': 4, 'products': 4, 'requests': 3, 'fingerprint': 'a'},
                          {'members': 4, 'products': 5, 'requests': 3, 'fingerprint': 'b'}])
        experiment.snapshot = lambda: next(snapshots)
        experiment.privileges = lambda: {}
        experiment.marks = lambda: 0
        experiment.marker_delta = lambda before: 0
        experiment.request = lambda method, body: (500, {'code': '55000'})
        experiment.sql_probe = lambda method: self.fail('must stop')
        with self.assertRaisesRegex(lab.LabError, 'unexpected_http_effect_or_success'):
            experiment.case('without_trigger', 'POST')

    def test_failure_before_recording_row_preserves_whether_http_was_received(self):
        experiment = lab.Experiment(None, image_lock())
        calls = 0
        def snapshot():
            nonlocal calls
            calls += 1
            if calls == 2:
                raise lab.LabError('docker_local_command_failed')
            return {'members': 4, 'products': 4, 'requests': 3, 'fingerprint': 'a'}
        experiment.snapshot = snapshot
        experiment.privileges = lambda: {}
        experiment.marks = lambda: 0
        experiment.marker_delta = lambda before: 0
        experiment.request = lambda method, body: (500, {'code': '55000'})
        with self.assertRaises(lab.LabError):
            experiment.case('without_trigger', 'POST')
        self.assertEqual(experiment.report['cases'], [])
        self.assertEqual(experiment.report['activeCase']['step'], 'after_http_snapshot')
        self.assertEqual(experiment.report['activeCase']['httpStatus'], 500)

    def test_only_loopback_http_and_fixed_schema_headers_no_authorization(self):
        calls = []
        class Connection:
            def __init__(self, host, port, timeout):
                calls.append((host, port))
            def request(self, method, route, **kwargs):
                calls.append((method, route, kwargs))
            def getresponse(self):
                return SimpleNamespace(status=403, read=lambda limit: b'{"code":"42501"}')
            def close(self):
                pass
        experiment = lab.Experiment(None, image_lock())
        experiment.port = 3300
        with patch.object(lab.http.client, 'HTTPConnection', Connection):
            status, body = experiment.request('POST', lab.BODY)
        self.assertEqual(calls[0], ('127.0.0.1', 3300))
        self.assertEqual(calls[1][1], '/unimarket_public_products')
        self.assertNotIn('Authorization', calls[1][2]['headers'])
        self.assertEqual(status, 403)

    def test_pin_inspects_existing_images_without_pull_and_exclusively_writes_lock(self):
        class DockerDouble:
            def call(self, *args):
                self_test.assertEqual(args[:2], ('image', 'inspect'))
                repo = args[2].split(':')[0]
                return SimpleNamespace(stdout=json.dumps([{'RepoDigests': [repo + '@sha256:' + 'a' * 64]}]))
            def version(self, digest, key):
                self_test.assertIn('@sha256:', digest)
        self_test = self
        with tempfile.TemporaryDirectory() as directory, patch.object(lab, 'ROOT', Path(directory)):
            with contextlib.redirect_stdout(io.StringIO()):
                lab.pin(DockerDouble())
            lab.validate_lock(json.loads((Path(directory) / 'images.lock.json').read_text()))
            with self.assertRaisesRegex(lab.LabError, 'lock_already_exists'):
                lab.pin(DockerDouble())

    def test_check_never_instantiates_docker(self):
        with patch.object(lab.sys, 'argv', ['lab.py', 'check']), patch.object(lab, 'Docker', side_effect=AssertionError('Docker forbidden')):
            output = io.StringIO()
            with contextlib.redirect_stdout(output):
                self.assertEqual(lab.main(), 0)
            result = json.loads(output.getvalue())
            self.assertEqual(result['category'], 'prepared_not_run')
            self.assertFalse(result['remoteExecuted'])

    def test_command_labels_never_include_environment_arguments(self):
        args = ('run', '-d', '-e', 'POSTGRES_DB=f03_lab', '-e', 'POSTGRES_PASSWORD=synthetic-private', 'image')
        self.assertEqual(lab.command_name(args), 'container_start_postgres')
        self.assertEqual(lab.command_name(('exec', '-i', 'private-name', 'psql')), 'sql_statement')

    def test_nonzero_sql_diagnostic_keeps_only_stage_operation_exit_and_state(self):
        docker = lab.Docker.__new__(lab.Docker)
        docker.prefix = ['docker']; docker.env = {}; docker.stage = 'schema_setup'
        result = SimpleNamespace(returncode=3, stdout='private data', stderr='ERROR: 42501\nsynthetic-private password path')
        with patch.object(lab.subprocess, 'run', return_value=result):
            with self.assertRaises(lab.LabError) as caught:
                docker.call('exec', 'private-name', 'psql', operation='sql_schema', input='private SQL')
        safe = caught.exception.diagnostic
        self.assertEqual(safe, {'stage': 'schema_setup', 'operation': 'sql_schema', 'exitCode': 3,
                                'category': 'sql_access_or_definition', 'sqlstate': '42501'})
        self.assertNotIn('private', json.dumps(safe))

    def test_common_failures_are_classified_in_memory_and_unknown_text_is_removed(self):
        for text, expected in [('No such image: private', 'image_missing'),
                               ('exec format error private', 'architecture_mismatch'),
                               ('permission denied docker.sock private', 'docker_socket_permissions'),
                               ('Cannot connect to the Docker daemon private', 'docker_daemon_unavailable'),
                               ('address already in use private', 'port_conflict'),
                               ('synthetic-private', 'nonzero_exit')]:
            safe = lab.sanitized_failure('postgres_start', 'container_start_postgres', 125, stderr=text)
            self.assertEqual(safe['category'], expected)
            self.assertNotIn('private', json.dumps(safe))
        timeout = lab.subprocess.TimeoutExpired('private-command', 90, output='private')
        safe = lab.sanitized_failure('version_postgres', 'version_postgres', None, exception=timeout)
        self.assertEqual(safe['category'], 'timeout')
        self.assertNotIn('private', json.dumps(safe))

    def test_schema_failure_has_exact_stage_and_confirmed_versions_without_starting_api(self):
        calls = []
        class DockerDouble:
            stage = 'local_preflight'
            def version(self, image, key):
                pass
            def call(self, *args, **kwargs):
                calls.append(args)
                if kwargs.get('operation') == 'sql_schema':
                    raise lab.LabError('docker_local_command_failed',
                        lab.sanitized_failure(self.stage, 'sql_schema', 3, stderr='ERROR: 42501'))
                return SimpleNamespace(returncode=0, stdout='', stderr='')
        experiment = lab.Experiment(DockerDouble(), image_lock())
        with self.assertRaises(lab.LabError) as caught:
            experiment.start()
        self.assertEqual(caught.exception.diagnostic['stage'], 'schema_setup')
        self.assertEqual(experiment.report['verifiedVersions'], lab.VERSIONS)
        self.assertFalse(any('PGRST_DB_ANON_ROLE=anon' in args for args in calls))
        ready = next(args for args in calls if 'pg_isready' in args)
        self.assertEqual(ready[ready.index('-h') + 1], '127.0.0.1')
        self.assertEqual(ready[ready.index('-p') + 1], '5432')

    def test_preflight_only_verifies_versions_without_experiment(self):
        with tempfile.TemporaryDirectory() as directory, patch.object(lab, 'ROOT', Path(directory)):
            (Path(directory) / 'images.lock.json').write_text(json.dumps(image_lock()))
            with patch.object(lab.sys, 'argv', ['lab.py', 'preflight']), patch.object(lab, 'Docker') as docker, patch.object(lab, 'Experiment', side_effect=AssertionError('experiment forbidden')):
                with contextlib.redirect_stdout(io.StringIO()) as output:
                    self.assertEqual(lab.main(), 0)
                self.assertEqual(docker.return_value.version.call_count, 2)
                self.assertEqual(json.loads(output.getvalue())['category'], 'local_images_verified')

    def test_cleanup_error_does_not_replace_primary_diagnostic(self):
        class ExperimentDouble:
            stage = 'schema_setup'
            run = 'synthetic-report'
            report = {'cases': []}
            def __init__(self, docker, lock):
                self.report = {'cases': []}
            def execute(self):
                raise lab.LabError('docker_local_command_failed',
                    lab.sanitized_failure('schema_setup', 'sql_schema', 3, stderr='ERROR: 42501'))
            def close(self):
                raise lab.LabError('docker_local_command_failed',
                    lab.sanitized_failure('lab_cleanup', 'network_remove', 1))
        with tempfile.TemporaryDirectory() as directory, patch.object(lab, 'ROOT', Path(directory)):
            (Path(directory) / 'images.lock.json').write_text(json.dumps(image_lock()))
            with patch.object(lab.sys, 'argv', ['lab.py', 'run']), patch.object(lab, 'Docker'), patch.object(lab, 'Experiment', ExperimentDouble):
                with contextlib.redirect_stdout(io.StringIO()) as output:
                    self.assertEqual(lab.main(), 2)
                result = json.loads(output.getvalue())
                self.assertEqual(result['diagnostic']['stage'], 'schema_setup')
                self.assertEqual(result['cleanupDiagnostic']['stage'], 'lab_cleanup')
                self.assertFalse(result['labResourcesRemoved'])


class BindingChecks(unittest.TestCase):
    def parse_ports(self, ports):
        return lab.parse_postgrest_binding(json.dumps([{'NetworkSettings': {'Ports': ports}}]))

    def assert_failure(self, payload, category):
        with self.assertRaises(lab.LabError) as caught:
            lab.parse_postgrest_binding(payload)
        self.assertEqual(str(caught.exception), 'postgrest_binding_invalid')
        self.assertEqual(caught.exception.diagnostic, {
            'stage': 'postgrest_binding', 'operation': 'container_inspect',
            'exitCode': 0, 'category': category, 'sqlstate': None})

    def test_missing_null_empty_and_invalid_ports(self):
        self.assert_failure(json.dumps([{'NetworkSettings': {}}]), 'ports_missing')
        for ports, category in [(None, 'ports_null'), ({}, 'ports_empty'), ([], 'ports_invalid'),
                                ('synthetic-private', 'ports_invalid'), (True, 'ports_invalid')]:
            with self.subTest(category=category, value_type=type(ports).__name__):
                self.assert_failure(json.dumps([{'NetworkSettings': {'Ports': ports}}]), category)

    def test_invalid_json_and_inspect_envelope(self):
        self.assert_failure('synthetic-private-not-json', 'inspect_json_invalid')
        for envelope in [None, {}, [], [None], [{}, {}], 'synthetic-private']:
            with self.subTest(envelope_type=type(envelope).__name__):
                self.assert_failure(json.dumps(envelope), 'inspect_shape_invalid')

    def test_missing_null_and_invalid_network_settings(self):
        self.assert_failure('[{}]', 'network_settings_missing')
        self.assert_failure('[{"NetworkSettings":null}]', 'network_settings_null')
        self.assert_failure('[{"NetworkSettings":[]}]', 'network_settings_invalid')

    def test_missing_null_empty_and_invalid_target_binding(self):
        for ports, category in [({'8080/tcp': []}, 'port_3000_missing'),
                                ({'3000/tcp': None}, 'binding_null'),
                                ({'3000/tcp': []}, 'binding_empty'),
                                ({'3000/tcp': {}}, 'binding_format_invalid'),
                                ({'3000/tcp': [None]}, 'binding_format_invalid'),
                                ({'3000/tcp': [{}, {}]}, 'binding_multiple')]:
            with self.subTest(category=category):
                self.assert_failure(json.dumps([{'NetworkSettings': {'Ports': ports}}]), category)

    def test_nonloopback_and_missing_host_ip_rejected(self):
        for host in [None, '', '0.0.0.0', '::1', 'synthetic-private']:
            ports = {'3000/tcp': [{'HostIp': host, 'HostPort': '3300'}]}
            self.assert_failure(json.dumps([{'NetworkSettings': {'Ports': ports}}]), 'binding_not_loopback')

    def test_invalid_and_out_of_range_ports_rejected(self):
        for port in [None, True, 3300, '', '0', '65536', '-1', '3.3', '１２３', 'synthetic-private']:
            ports = {'3000/tcp': [{'HostIp': '127.0.0.1', 'HostPort': port}]}
            with self.subTest(port_type=type(port).__name__):
                self.assert_failure(json.dumps([{'NetworkSettings': {'Ports': ports}}]), 'binding_host_port_invalid')

    def test_valid_loopback_binding_returns_integer_without_connection(self):
        with patch.object(lab.http.client, 'HTTPConnection', side_effect=AssertionError('HTTP forbidden')), patch.object(lab.subprocess, 'run', side_effect=AssertionError('Docker forbidden')):
            for port in ['1', '3300', '65535']:
                self.assertEqual(self.parse_ports({'3000/tcp': [{'HostIp': '127.0.0.1', 'HostPort': port}]}), int(port))

    def test_private_inspect_content_not_in_diagnostic(self):
        payload = [{'Config': {'Env': ['PASSWORD=synthetic-private']},
                    'NetworkSettings': {'Ports': 'synthetic-private'}}]
        with self.assertRaises(lab.LabError) as caught:
            lab.parse_postgrest_binding(json.dumps(payload))
        safe = json.dumps(lab.error_fields(caught.exception))
        self.assertNotIn('synthetic-private', safe)
        self.assertNotIn('PASSWORD', safe)

    def test_start_consumes_validated_binding_and_invalid_binding_never_reaches_get(self):
        for address in ['', '172.30.0.3']:
            recorded = []
            class DockerDouble:
                stage = 'local_preflight'
                def version(self, image, key):
                    pass
                def call(self, *args, **kwargs):
                    recorded.append(args)
                    container, network = internal_metadata(experiment.run, experiment.net, address)
                    output = json.dumps([container]) if args[0] == 'inspect' else json.dumps([network]) if args[:2] == ('network', 'inspect') else ''
                    return SimpleNamespace(returncode=0, stdout=output, stderr='')
            experiment = lab.Experiment(DockerDouble(), image_lock())
            with patch.object(experiment, 'psql'), patch.object(experiment, 'privileges'), patch.object(experiment, 'read_check') as get, patch.object(lab, 'LoopbackProxy') as proxy:
                proxy.return_value.start.return_value = 3300
                if not address:
                    with self.assertRaises(lab.LabError) as caught:
                        experiment.start()
                    self.assertEqual(caught.exception.diagnostic['category'], 'container_ip_missing')
                    self.assertEqual(experiment.stage, 'postgrest_binding')
                    self.assertIsNone(experiment.port)
                    get.assert_not_called()
                    proxy.assert_not_called()
                else:
                    experiment.start()
                    self.assertEqual(experiment.port, 3300)
                    self.assertEqual(experiment.stage, 'postgrest_ready')
                    get.assert_called_once_with()
                    proxy.assert_called_once_with('172.30.0.3', 3000)
                    self.assertTrue(any(args[:2] == ('network', 'create') and '--internal' in args for args in recorded))
                    for args in recorded:
                        if args[0] == 'run':
                            self.assertNotIn('-p', args)
                            self.assertNotIn('--publish', args)


class InternalBindingChecks(unittest.TestCase):
    def setUp(self):
        self.run, self.name = 'synthetic-run', 'synthetic-network'
        self.container, self.network = internal_metadata(self.run, self.name)

    def parse(self):
        return lab.internal_postgrest_endpoint(json.dumps([self.container]), json.dumps([self.network]), self.run, self.name)

    def test_null_unpublished_port_is_expected_for_internal_transport(self):
        self.assertEqual(self.parse(), ('172.30.0.3', 3000))
        self.container['NetworkSettings']['Ports'] = {}
        self.assertEqual(self.parse(), ('172.30.0.3', 3000))

    def test_missing_internal_address_is_specific_and_does_not_connect(self):
        del self.container['NetworkSettings']['Networks'][self.name]['IPAddress']
        with patch.object(lab.socket, 'create_connection', side_effect=AssertionError('network forbidden')):
            with self.assertRaises(lab.LabError) as caught:
                self.parse()
        self.assertEqual(caught.exception.diagnostic['category'], 'container_ip_missing')

    def test_outside_ip_or_noninternal_network_cannot_be_forwarded(self):
        self.container['NetworkSettings']['Networks'][self.name]['IPAddress'] = '8.8.8.8'
        with self.assertRaises(lab.LabError) as caught:
            self.parse()
        self.assertEqual(caught.exception.diagnostic['category'], 'container_ip_outside_network')
        self.network['Internal'] = False
        with self.assertRaises(lab.LabError) as caught:
            self.parse()
        self.assertEqual(caught.exception.diagnostic['category'], 'network_not_isolated')

    def test_stopped_container_has_exit_code_and_no_error_message(self):
        self.container['State'] = {'Running': False, 'ExitCode': 78, 'Error': 'synthetic-private'}
        with self.assertRaises(lab.LabError) as caught:
            self.parse()
        self.assertEqual(caught.exception.diagnostic['category'], 'container_not_running')
        self.assertEqual(caught.exception.diagnostic['containerExitCode'], 78)
        self.assertNotIn('synthetic-private', json.dumps(caught.exception.diagnostic))

    def test_foreign_labels_extra_network_or_published_port_fail_closed(self):
        mutations = [lambda: self.network['Labels'].update({'unimarket.f03': 'foreign'}),
                     lambda: self.container['NetworkSettings']['Networks'].update({'foreign': {}}),
                     lambda: self.container['NetworkSettings']['Ports'].update({'3000/tcp': [{'HostIp': '0.0.0.0', 'HostPort': '3000'}]})]
        for change in mutations:
            self.setUp()
            change()
            with self.assertRaises(lab.LabError):
                self.parse()

    def test_proxy_binds_only_loopback_without_real_socket_or_thread(self):
        with patch.object(lab.socketserver.ThreadingTCPServer, '__init__', return_value=None) as init, patch.object(lab.socketserver.ThreadingTCPServer, 'server_address', ('127.0.0.1', 3300), create=True), patch.object(lab.threading, 'Thread') as thread:
            proxy = lab.LoopbackProxy('172.30.0.3', 3000)
            self.assertEqual(proxy.start(), 3300)
            self.assertEqual(init.call_args.args[0], ('127.0.0.1', 0))
            thread.return_value.start.assert_called_once_with()


if __name__ == '__main__':
    unittest.main()
