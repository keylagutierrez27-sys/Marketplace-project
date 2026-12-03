"""Local-only byte witness and Docker psql bridge. Never executes repository SQL."""
import argparse
import base64
import hashlib
import json
import os
import re
import subprocess
from urllib.parse import urlparse, parse_qs


def require(value):
    if not value:
        raise ValueError('local_scope_invalid')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--request', required=True)
    options = parser.parse_args()
    request = json.loads(base64.b64decode(options.request))
    name, config, plan = request['container'], request['config'], request['plan']
    require(re.fullmatch(r'um-psql-transaction-[a-f0-9]{12}', name))
    require(re.fullmatch(r'/tmp/um-psql-powershell-[a-zA-Z0-9_-]+/docker-config', config))
    password = os.environ.get('PGPASSWORD', '')
    require(re.fullmatch(r'synthetic-[a-f0-9]{48}(?:-wrong)?', password))
    raw = __import__('sys').stdin.buffer.read(65537)
    require(len(raw) < 65537 and raw.startswith(b'-- SYNTHETIC_POWERSHELL_PSQL_LAB_ONLY'))
    require(hashlib.sha256(raw).hexdigest() == request['expectedHash'])
    require(request['expectedHash'] != '85223947b4ef0d085f093dc9cc86d04b7275f987dca92827764d89678195c0fd')
    env = {'PATH': os.defpath, 'LANG': 'C.UTF-8'}
    prefix = ['docker', '--host=unix:///var/run/docker.sock', '--config', config]
    inspection = subprocess.run([*prefix, 'inspect', name], capture_output=True, env=env, timeout=10)
    require(inspection.returncode == 0)
    obj = json.loads(inspection.stdout)[0]
    require(obj['HostConfig']['NetworkMode'] == 'none' and not obj['HostConfig']['PortBindings'])
    require(obj['Config']['Labels'].get('unimarket.psql-transaction') == 'true')
    require(plan['program'] == '/usr/lib/postgresql/17/bin/psql')
    args = plan['args']
    require(len(args) == 11 and args[:3] == ['--no-psqlrc', '--no-password', '--quiet'])
    require(args[4:] == ['--set=ON_ERROR_STOP=1', '--set=ON_ERROR_ROLLBACK=off', '--set=VERBOSITY=sqlstate',
                         '--set=SHOW_CONTEXT=never', '--set=ECHO=none', '--set=ECHO_HIDDEN=off', '--file=-'])
    require(args[3].startswith('--dbname='))
    url = urlparse(args[3][9:]); query = parse_qs(url.query)
    require(url.hostname in ['localhost', '127.0.0.1'] and url.port == 5432 and url.username == 'postgres' and
            url.password is None and url.path == '/postgres')
    require(set(query) == {'sslmode', 'sslrootcert', 'passfile'} and query['sslmode'] == ['verify-full'] and
            query['sslrootcert'] in [['/lab/ca.pem'], ['/lab/other-ca.pem']] and query['passfile'] == ['/lab/work/pgpass-disabled'])
    expected = {'PGSSLMODE': 'verify-full', 'PGSSLROOTCERT': query['sslrootcert'][0],
                'SUPABASE_TELEMETRY_DISABLED': '1', 'UNIMARKET_TARGET': 'local-lab',
                'PGPASSFILE': '/lab/work/pgpass-disabled', 'PGCLIENTENCODING': 'UTF8', 'PSQL_HISTORY': '/dev/null'}
    require(plan['env'] == expected)
    overrides_absent = all(key not in os.environ for key in ['PGHOST', 'PGSERVICE', 'PGSSLMODE'])
    require(overrides_absent)
    env.update(expected, PGPASSWORD=password)
    command = [*prefix, 'exec', '-i', '--workdir', '/lab/work']
    for key in [*expected, 'PGPASSWORD']:
        command.extend(['--env', key])
    command.extend([name, plan['program'], *args])
    require(password not in '\n'.join(command) and password.encode() not in raw)
    r = subprocess.run(command, input=raw, capture_output=True, env=env, timeout=35)
    require(password.encode() not in r.stdout + r.stderr)
    error = r.stderr.decode('utf8', errors='replace')
    match = re.search(r'\b(?:ERROR|FATAL):\s*([A-Z0-9]{5})(?:\s|$)', error)
    state = match.group(1) if match and match.group(1) in ['42501', '28P01'] else None
    category = 'none' if r.returncode == 0 else 'certificate_expired' if 'expired' in error else \
        'hostname_mismatch' if 'does not match' in error else \
        'certificate_verification_failed' if 'certificate verify failed' in error else \
        'password_rejected' if state == '28P01' or 'password authentication failed' in error else \
        'script_failed' if r.returncode == 3 else 'connection_failed'
    print(json.dumps({'exitCode': r.returncode, 'sqlstate': state, 'category': category,
                      'stdinHashMatches': True, 'onePsqlProcess': True, 'fallbackAttempted': False,
                      'parentOverridesRejected': overrides_absent, 'secretAbsentFromArgumentsAndOutput': True}))
    env.clear()


if __name__ == '__main__':
    try:
        main()
    except Exception:
        print(json.dumps({'status': 'stopped', 'category': 'local_bridge_guard_or_process_failed'}))
        raise SystemExit(1)
