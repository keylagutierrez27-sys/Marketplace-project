"""WSL fixture controller for Windows tests. Synthetic password on stdin only."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import integration_local as fixture


def main(certdir, variant):
    root = Path(tempfile.mkdtemp(prefix='um-explicit-windows-pg-'))
    report = {}
    lab = fixture.Lab(root, report)
    bridge = None
    thread = None
    children = set()
    lock = threading.Lock()
    try:
        fixture.require(re.fullmatch(r'unimarket-explicit-windows-[a-f0-9]{32}', certdir.name), 'certificate_scope_invalid')
        password = json.loads(sys.stdin.readline())['syntheticPassword']
        fixture.require(re.fullmatch(r'windows-synthetic-[a-f0-9]{40}', password), 'synthetic_password_required')
        lab.secret = password
        for name in ['valid.pem','expired.pem']:
            shutil.copyfile(certdir / name, root / name)
        shutil.copyfile(certdir / (variant + '-key.pem'), root / 'server-key.pem')
        lab.start(variant)
        lab.server_certificate(variant)

        class Handler(socketserver.BaseRequestHandler):
            def handle(self):
                client = self.request
                process = subprocess.Popen(['nsenter','--target',str(lab.pid),'--net','python3','-I',
                                            str(fixture.ROOT / 'integration_proxy.py'),'--forward-stdio'],
                                           stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,
                                           env=lab.env,bufsize=0)
                with lock: children.add(process)
                def incoming():
                    try:
                        while True:
                            data = client.recv(65536)
                            if not data: break
                            process.stdin.write(data)
                    except (OSError,ValueError): pass
                    finally:
                        try: process.stdin.close()
                        except OSError: pass
                pump = threading.Thread(target=incoming,daemon=True)
                pump.start()
                try:
                    while True:
                        data = os.read(process.stdout.fileno(),65536)
                        if not data: break
                        client.sendall(data)
                except OSError: pass
                finally:
                    client.close()
                    process.terminate()
                    try: process.wait(timeout=3)
                    except subprocess.TimeoutExpired: process.kill(); process.wait(timeout=3)
                    with lock: children.discard(process)

        class Bridge(socketserver.ThreadingTCPServer):
            daemon_threads = True
            allow_reuse_address = True
        bridge = Bridge(('127.0.0.1',0),Handler)
        thread = threading.Thread(target=bridge.serve_forever,daemon=True)
        thread.start()
        print(json.dumps({'ready':True,'port':bridge.server_address[1],'pgNamespaceNoEgress':True,'certificateActiveVerified':True}),flush=True)
        for line in sys.stdin:
            command = json.loads(line)
            if command == {'op':'stats'}:
                print(json.dumps(lab.statistics()),flush=True)
            elif command == {'op':'verify'}:
                history = lab.sql("select to_regclass('supabase_migrations.schema_migrations') is not null;") == 't'
                result = {'marker':lab.sql("select to_regclass('public.explicit_channel_lab_marker') is not null;") == 't',
                          'migrationCount':int(lab.sql('select count(*) from supabase_migrations.schema_migrations;')) if history else 0}
                print(json.dumps(result),flush=True)
            elif command == {'op':'stop'}:
                break
            else:
                raise fixture.Stopped('unsupported_lab_command')
    except Exception:
        print(json.dumps({'category':'local_fixture_failed'}),flush=True)
    finally:
        if bridge: bridge.shutdown(); bridge.server_close()
        with lock: pending = list(children)
        for child in pending:
            child.terminate()
            try: child.wait(timeout=3)
            except subprocess.TimeoutExpired: child.kill(); child.wait(timeout=3)
        try:
            lab.cleanup()
            cleaned = True
        except Exception:
            cleaned = False
        fixture.require(root.parent == Path(tempfile.gettempdir()) and root.name.startswith('um-explicit-windows-pg-'), 'cleanup_scope_invalid')
        shutil.rmtree(root)
        print(json.dumps({'fixtureRemoved':cleaned,'fixtureFilesRemoved':not root.exists()}),flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--certificate-dir',required=True,type=Path)
    parser.add_argument('--variant',choices=['valid','expired'],required=True)
    args = parser.parse_args()
    main(args.certificate_dir,args.variant)
