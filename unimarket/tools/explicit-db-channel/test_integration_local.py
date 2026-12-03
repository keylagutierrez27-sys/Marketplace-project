import json
from pathlib import Path
import struct
import tempfile
import unittest
from unittest.mock import Mock

import integration_local as lab
from integration_proxy import packet_kind


class OfflineGuards(unittest.TestCase):
    def test_only_local_destinations(self):
        self.assertIn('@localhost:6543/', lab.connection_url())
        with self.assertRaises(lab.Stopped):
            lab.connection_url('remote.invalid')

    def test_arguments_have_no_password_or_real_sql(self):
        for mode in ('query', 'push'):
            args = lab.cli_arguments(mode)
            self.assertNotIn('PGPASSWORD', ' '.join(args))
            self.assertNotIn('password=', ' '.join(args))
            self.assertNotIn(lab.IDENTITY_SQL, args)
            self.assertIn('--db-url', args)
        self.assertIn('--read-only', lab.cli_arguments('query'))
        self.assertIn('--skip-vault', lab.cli_arguments('push'))

    def test_unknown_operation_rejected(self):
        with self.assertRaises(lab.Stopped):
            lab.cli_arguments('link')

    def test_marker_exact_scope(self):
        with tempfile.TemporaryDirectory() as directory:
            work = Path(directory)
            migrations = work / 'supabase/migrations'
            migrations.mkdir(parents=True)
            target = migrations / (lab.MIGRATION_VERSION + '_lab_only.sql')
            target.write_text(lab.MIGRATION)
            lab.check_marker(work)
            (migrations / 'extra.sql').write_text('select 1;')
            with self.assertRaises(lab.Stopped):
                lab.check_marker(work)

    def test_marker_content_changes_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            work = Path(directory)
            migrations = work / 'supabase/migrations'
            migrations.mkdir(parents=True)
            (migrations / (lab.MIGRATION_VERSION + '_lab_only.sql')).write_text('other')
            with self.assertRaises(lab.Stopped):
                lab.check_marker(work)

    def test_only_pg_ssl_request_forwarded(self):
        self.assertEqual(packet_kind(struct.pack('!II', 8, 80877103)), 'ssl')
        for packet in (b'GET /   ', struct.pack('!II', 8, 196608), b'\x16\x03\x01\0\0\0\0\0'):
            self.assertEqual(packet_kind(packet), 'plaintext_or_other')

    def test_secret_variants_detected(self):
        self.assertTrue(lab.contains_secret('synthetic/a@b', 'synthetic%2Fa%40b'))
        self.assertTrue(lab.contains_secret('synthetic/a@b', 'synthetic/a@b'))
        self.assertFalse(lab.contains_secret('synthetic/a@b', 'safe category'))

    def test_sanitized_categories(self):
        for raw, category in [('CERT_HAS_EXPIRED', 'tls_expired'),
                              ('ERR_TLS_CERT_ALTNAME_INVALID', 'tls_hostname'),
                              ('self-signed certificate', 'tls_ca_or_certificate'),
                              ('28P01 password authentication failed', 'password_rejected'),
                              ('private data that must not be echoed', 'unclassified')]:
            self.assertEqual(lab.safe_category(raw), category)

    def test_cleanup_does_not_remove_unowned_container(self):
        with tempfile.TemporaryDirectory() as directory:
            instance = lab.Lab(Path(directory), {})
            instance.docker = Mock(side_effect=[Mock(returncode=0, stdout='candidate\n'),
                                               Mock(returncode=0, stdout='different-run\n')])
            with self.assertRaises(lab.Stopped):
                instance.remove_owned('candidate')
            self.assertEqual(instance.docker.call_count, 2)

    def test_cleanup_verifies_absence(self):
        with tempfile.TemporaryDirectory() as directory:
            instance = lab.Lab(Path(directory), {})
            instance.docker = Mock(side_effect=[Mock(returncode=0, stdout='candidate\n'),
                                               Mock(returncode=0, stdout=instance.pg+'\n'),
                                               Mock(returncode=0), Mock(returncode=0, stdout='')])
            instance.remove_owned('candidate')
            self.assertEqual(instance.docker.call_count, 4)


if __name__ == '__main__':
    unittest.main()
