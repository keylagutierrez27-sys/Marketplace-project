"""Offline T02 check. Reads only the committed TOML and migration filenames."""
from pathlib import Path
import tomllib

root = Path(__file__).resolve().parents[1]
configuration = root / 'supabase' / 'config.toml'
text = configuration.read_text(encoding='utf-8')
config = tomllib.loads(text)

assert 'env(' not in text, 'T02 must not load environment files or references.'
assert config['project_id'] == 'unimarket-local'
assert config['api']['port'] == 54321
assert config['api']['schemas'] == ['public']
assert config['db']['port'] == 54322
assert config['db']['major_version'] == 17
assert config['db']['migrations'] == {'enabled': True, 'schema_paths': []}
assert config['db']['seed'] == {'enabled': False, 'sql_paths': []}
assert config['auth']['enable_signup'] is False
assert config['auth']['site_url'] == 'http://127.0.0.1:5173'
assert config['storage']['enabled'] is True
migrations = sorted(p.name for p in (root / 'supabase' / 'migrations').glob('*.sql'))
assert migrations == ['20261125000100_product_purchase_requests.sql'], 'Revisar el inventario de migraciones candidatas.'
print('Supabase: TOML válido e inventario de una migración candidata; sin conexión remota.')
print('Pendiente: dry-run remoto y aprobación antes de aplicar la migración.')
