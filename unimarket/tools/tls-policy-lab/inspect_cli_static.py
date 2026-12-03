"""Read installed CLI bytes; never invoke it, import its code, or read config/env."""
import hashlib
import json
import mmap
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EXPECTED = '8a8c5c9f630881ac2dc943236e3aa905d7336bd0e4ed3a978bad08d3def8c7aa'
binary = ROOT / 'node_modules/@supabase/cli-windows-x64/bin/supabase.exe'
version = json.loads((ROOT / 'node_modules/supabase/package.json').read_text())['version']
with binary.open('rb') as source:
    digest = hashlib.file_digest(source, 'sha256').hexdigest()
if version != '3.4.0' or digest != EXPECTED:
    raise SystemExit('static_artifact_mismatch; inspection_stopped')

with binary.open('rb') as source, mmap.mmap(source.fileno(), 0, access=mmap.ACCESS_READ) as data:
    def fragment(start, end):
        begin = data.find(start)
        finish = data.find(end, begin + len(start)) if begin >= 0 else -1
        if begin < 0 or finish < 0:
            raise SystemExit('static_fragment_missing; inspection_stopped')
        return data[begin:finish]

    tls = fragment(b'function Ltt(', b'function KSn(')
    url = fragment(b'NIo=ae(function*', b'jIo=ae(function*')
    password = fragment(b'M_n=ae(function*', b'Eu=ae(function*')
    automatic = fragment(b'function lP(', b'var BDo;')
    resolver_start = data.find(b'E=(C,P,O)=>k(function*', 135440000)
    resolver_end = data.find(b'function Qxn(', resolver_start)
    resolver = data[resolver_start:resolver_end] if resolver_start >= 0 and resolver_end >= 0 else b''
    push = fragment(b'DMn=W("db.push")', b'var ')  # Only the command body, not execution.
    push_options = fragment(b'UMn={includeAll:', b'qMn=vt("push",UMn)')
    target_options = fragment(b'function Qa(', b'var mKe=')
    target_resolution = fragment(b'ka=W("Target.resolve")', b'var Bwe=')
    query = fragment(b'G2n=W("db.query")', b'var W2n;')
    query_options = fragment(b'Y2n={sql:ya("sql")', b'Z2n=vt("query",Y2n)')
    facts = {
        'verify_ca_disables_hostname_check': b'checkServerIdentity:()=>{return}' in tls,
        'verify_full_requires_authorization': b'if(e==="verify-full")return{rejectUnauthorized:!0' in tls,
        'require_with_ca_maps_to_verify_ca': b'e==="require"&&i!==void 0?"verify-ca":e' in tls,
        'strict_modes_have_one_tls_configuration': b'return[Ltt(s,!1,r,i,u)]' in tls,
        'allow_has_plaintext_candidate': b'if(e==="allow")return[!1,Ltt(' in tls,
        'url_parser_reads_sslmode_and_ca': b'f.searchParams.get("sslmode")' in url and b'f.searchParams.get("sslrootcert")' in url,
        'url_parser_consults_pgssl_env': b'PGSSLMODE' in url and b'PGSSLROOTCERT' in url,
        'password_resolver_consults_pgpassword': b'VA(u,"PGPASSWORD")' in password,
        'explicit_sslmode_preserved_by_profile_defaults': b'e.sslmode!==void 0)return e' in automatic,
        'db_url_kind_uses_explicit_parser': b'if(P.kind==="db-url")' in resolver and b'yield*Eu(C,yield*Ure(q))' in resolver,
        'db_push_uses_connection_resolver': b'resolveConnection({target:f' in push,
        'db_push_registers_explicit_db_url': b'...Qa({subject:"database",dbUrl:!0})' in push_options,
        'db_query_registers_same_explicit_db_url': b'...Qa({subject:"database",dbUrl:!0})' in query_options,
        'shared_options_register_db_url_alias': b'dbUrl:p4r()' in target_options,
        'db_url_target_maps_to_explicit_kind': b'case"DbUrl"' in target_resolution and b'kind:"db-url"' in target_resolution,
        'db_query_direct_uses_connection_resolver': b'kind:"direct",connection:yield*A.resolveConnection({target:b' in query,
        'db_query_linked_uses_management_api': b'executeRaw(Je.v1RunAQuery' in query,
    }

print(json.dumps({
    'kind': 'static_byte_inspection_only', 'version': version, 'sha256': digest,
    'facts': facts, 'all_patterns_found': all(facts.values()),
    'cliExecuted': False, 'helperChanged': False,
    'commonPolicyDemonstrated': False, 'safePasswordChannelDemonstrated': False,
}, indent=2))
raise SystemExit(0 if all(facts.values()) else 1)
