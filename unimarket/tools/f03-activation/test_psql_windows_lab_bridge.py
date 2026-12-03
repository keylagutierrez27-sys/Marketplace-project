"""Offline guard tests: never starts Docker, psql or a connection."""
import base64
import contextlib
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('bridge', Path(__file__).with_name('psql-windows-lab-bridge.py'))
bridge = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bridge)


class BridgeGuards(unittest.TestCase):
    def fixture(self):
        raw = '-- SYNTHETIC_POWERSHELL_PSQL_LAB_ONLY\r\nBEGIN; SELECT 1; COMMIT;\r\n'.encode()
        env = {'PGSSLMODE':'verify-full','PGSSLROOTCERT':'/lab/ca.pem','SUPABASE_TELEMETRY_DISABLED':'1',
               'UNIMARKET_TARGET':'local-lab','PGPASSFILE':'/lab/work/pgpass-disabled','PGCLIENTENCODING':'UTF8','PSQL_HISTORY':'/dev/null'}
        args = ['--no-psqlrc','--no-password','--quiet',
                '--dbname=postgresql://postgres@localhost:5432/postgres?sslmode=verify-full&sslrootcert=/lab/ca.pem&passfile=/lab/work/pgpass-disabled',
                '--set=ON_ERROR_STOP=1','--set=ON_ERROR_ROLLBACK=off','--set=VERBOSITY=sqlstate','--set=SHOW_CONTEXT=never',
                '--set=ECHO=none','--set=ECHO_HIDDEN=off','--file=-']
        request = {'container':'um-psql-transaction-'+'a'*12,'config':'/tmp/um-psql-powershell-abcdef/docker-config',
                   'expectedHash':hashlib.sha256(raw).hexdigest(),'plan':{'program':'/usr/lib/postgresql/17/bin/psql','args':args,'env':env}}
        return request, raw

    def invoke(self, request, raw, stdout=b''):
        encoded = base64.b64encode(json.dumps(request).encode()).decode()
        inspect = [{'HostConfig':{'NetworkMode':'none','PortBindings':{}},'Config':{'Labels':{'unimarket.psql-transaction':'true'}}}]
        responses = [subprocess.CompletedProcess([],0,json.dumps(inspect).encode(),b''),subprocess.CompletedProcess([],0,stdout,b'')]
        def simulated_run(*args,**kwargs):
            if len(responses)==1:
                self.assertEqual(kwargs['env']['PGPASSWORD'],'synthetic-'+'a'*48)
            return responses.pop(0)
        out = io.StringIO()
        with patch.object(sys,'argv',['bridge','--request',encoded]), patch.object(sys,'stdin',type('Input',(),{'buffer':io.BytesIO(raw)})()), \
             patch.dict(os.environ,{'PGPASSWORD':'synthetic-'+'a'*48},clear=True), \
             patch.object(bridge.subprocess,'run',side_effect=simulated_run) as run, contextlib.redirect_stdout(out):
            bridge.main()
        return json.loads(out.getvalue()), run.call_args_list

    def test_exact_stdin_environment_and_single_invocation(self):
        request, raw = self.fixture()
        result, calls = self.invoke(request,raw)
        self.assertTrue(result['stdinHashMatches'])
        self.assertEqual(len(calls),2)  # inspect, exactly one psql process
        self.assertEqual(calls[1].kwargs['input'],raw)
        self.assertEqual(calls[1].kwargs['env'],{})  # cleared after the call
        self.assertNotIn('synthetic-'+'a'*48,' '.join(calls[1].args[0]))

    def test_remote_destination_rejected(self):
        request,raw = self.fixture()
        request['plan']['args'][3]=request['plan']['args'][3].replace('localhost','remote.invalid')
        with self.assertRaises(ValueError):self.invoke(request,raw)

    def test_weaker_tls_rejected(self):
        request,raw = self.fixture()
        request['plan']['args'][3]=request['plan']['args'][3].replace('verify-full','require')
        with self.assertRaises(ValueError):self.invoke(request,raw)

    def test_without_on_error_stop_rejected(self):
        request,raw = self.fixture()
        request['plan']['args'][4]='--set=ON_ERROR_STOP=0'
        with self.assertRaises(ValueError):self.invoke(request,raw)

    def test_altered_input_rejected(self):
        request,raw = self.fixture()
        with self.assertRaises(ValueError):self.invoke(request,raw+b' ')

    def test_secret_output_never_forwarded(self):
        request,raw = self.fixture()
        with self.assertRaises(ValueError):self.invoke(request,raw,('synthetic-'+'a'*48).encode())


if __name__ == '__main__':
    unittest.main()
