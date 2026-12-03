import hashlib
import json
from pathlib import Path
import re
import unittest
import validate_prerequest_alternative as experiment
from compose_prerequest import render_chain


class CandidateGuards(unittest.TestCase):
    def test_candidate_outside_active_migrations(self):
        self.assertEqual(experiment.CANDIDATE.parent.name, 'candidates')
        self.assertNotIn(experiment.CANDIDATE.name, experiment.PROTECTED)

    def test_protected_sql_hashes(self):
        experiment.protected_hashes()

    def test_no_existing_object_authority_changes(self):
        text = experiment.CANDIDATE.read_text().lower()
        sql = re.sub(r'--[^\n]*', '', text)
        self.assertNotRegex(sql, r'\b(?:create|grant)\s+trigger\b|\balter\s+(?:view|table|role)\b|\bowner\s+to\b')
        self.assertNotRegex(sql, r'\bgrant\s+(?:insert|update|delete|all|create)\b|\bwith\s+grant\s+option\b')

    def test_only_new_schema_resolution_and_invoker_execution(self):
        text = experiment.CANDIDATE.read_text().lower()
        self.assertIn('security invoker set search_path = \'\'', text)
        self.assertNotIn('security definer', text)
        self.assertIn('grant usage on schema unimarket_http_guard to anon, authenticated', text)
        self.assertIn('grant execute on function unimarket_http_guard.require_anonymous_read_only()', text)
        self.assertIn('from public, anon, authenticated, service_role, unimarket_public_reader', text)

    def test_candidate_does_not_activate_or_overwrite_provider_hook(self):
        text = experiment.CANDIDATE.read_text().lower()
        sql = re.sub(r'--[^\n]*', '', text)
        self.assertNotIn('pgrst.', sql)
        self.assertNotIn('db-pre-request', sql)
        self.assertIn('guard namespace collision', text)

    def test_synthetic_jwt_role_without_personal_data(self):
        import base64
        raw = experiment.token().split('.')[1]
        data = json.loads(base64.urlsafe_b64decode(raw + '=' * (-len(raw) % 4)))
        self.assertEqual(set(data), {'role', 'exp'})
        self.assertEqual(data['role'], 'authenticated')

    def test_guard_is_only_anon_three_methods_and_exact_resource_paths(self):
        text = experiment.CANDIDATE.read_text().lower()
        self.assertIn("current_user = 'anon' and method in ('post', 'patch', 'delete')", text)
        self.assertIn("normalized_path in ('/unimarket_public_products', '/rest/v1/unimarket_public_products')", text)
        self.assertNotIn("method not in ('get', 'head', 'options')", text)

    def test_chain_requires_reviewed_nonrecursive_identity(self):
        for schema,function in [(None,None),('',''),('public;drop schema public','x'),('unimarket_http_guard','pre_request_chain')]:
            with self.assertRaises(ValueError): render_chain(schema,function)

    def test_chain_preserves_old_context_and_denials_first(self):
        sql = render_chain('f03_previous_guard','check_request')
        self.assertLess(sql.index('perform "f03_previous_guard"."check_request"()'),
                        sql.index('perform unimarket_http_guard.require_anonymous_read_only()'))
        self.assertNotIn('set search_path',sql.lower())
        self.assertNotIn('security definer',sql.lower())
        self.assertNotIn('exception when',sql.lower())
        self.assertNotIn('alter role',sql.lower())
        self.assertIn('commit;',sql.lower())

    def test_all_supported_api_roles_keep_hook_execution_not_data_writes(self):
        text = experiment.CANDIDATE.read_text().lower()
        self.assertIn('to anon, authenticated, service_role;',text)
        self.assertNotRegex(re.sub(r'--[^\n]*','',text),r'grant\s+(insert|update|delete)')


if __name__ == '__main__':
    unittest.main()
