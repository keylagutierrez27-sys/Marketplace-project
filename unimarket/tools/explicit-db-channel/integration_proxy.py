"""PG SSLRequest counter; no decryption, SQL, credentials or packet logging."""
import json
import select
import socket
import socketserver
import struct
import ssl
import hashlib
import os
import sys
import threading
from pathlib import Path


def packet_kind(data):
    return 'ssl' if data == struct.pack('!II', 8, 80877103) else 'plaintext_or_other'


def main(stats_path):
    counts = {'ssl': 0, 'plaintext_or_other': 0}
    lock = threading.Lock()

    def save():
        target = Path(stats_path)
        temporary = target.with_suffix('.new')
        temporary.write_text(json.dumps(counts), encoding='utf8')
        temporary.replace(target)

    class Handler(socketserver.BaseRequestHandler):
        def handle(self):
            incoming = self.request
            incoming.settimeout(5)
            first = b''
            try:
                while len(first) < 8:
                    piece = incoming.recv(8 - len(first))
                    if not piece:
                        return
                    first += piece
                kind = packet_kind(first)
                with lock:
                    counts[kind] += 1
                    save()
                if kind != 'ssl':
                    return  # Never forward a plaintext startup or fallback.
                with socket.create_connection(('127.0.0.1', 5432), timeout=5) as upstream:
                    upstream.sendall(first)
                    incoming.settimeout(None)
                    upstream.settimeout(None)
                    while True:
                        ready, _, _ = select.select([incoming, upstream], [], [], 30)
                        if not ready:
                            return
                        for source in ready:
                            data = source.recv(65536)
                            if not data:
                                return
                            (upstream if source is incoming else incoming).sendall(data)
            except (OSError, TimeoutError):
                return

    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True

    with Server(('127.0.0.1', 6543), Handler) as server:
        save()
        server.serve_forever(poll_interval=0.1)


if __name__ == '__main__':
    if sys.argv[1:] == ['--forward-stdio']:
        # Host-side bridge reaches only this fixed loopback endpoint in the PG namespace.
        with socket.create_connection(('127.0.0.1', 6543), timeout=5) as upstream:
            upstream.settimeout(None)
            while True:
                ready, _, _ = select.select([0, upstream], [], [], 30)
                if not ready:
                    break
                if 0 in ready:
                    data = os.read(0, 65536)
                    if not data: break
                    upstream.sendall(data)
                if upstream in ready:
                    data = upstream.recv(65536)
                    if not data: break
                    os.write(1, data)
    elif sys.argv[1:] == ['--probe-certificate']:
        # Lab observer only: inspect the served synthetic cert, not authenticate.
        with socket.create_connection(('127.0.0.1', 5432), timeout=3) as connection:
            connection.sendall(struct.pack('!II', 8, 80877103))
            if connection.recv(1) != b'S':
                raise SystemExit(1)
            context = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
            context.check_hostname = False
            context.verify_mode = ssl.CERT_NONE
            with context.wrap_socket(connection, server_hostname='localhost') as secured:
                print(json.dumps({'sha256': hashlib.sha256(secured.getpeercert(binary_form=True)).hexdigest()}))
    else:
        main(sys.argv[1])
