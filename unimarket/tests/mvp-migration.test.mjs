import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const ids = {
  a: '00000000-0000-4000-8000-000000000001',
  b: '00000000-0000-4000-8000-000000000002',
  c: '00000000-0000-4000-8000-000000000003',
  disabled: '00000000-0000-4000-8000-000000000004',
  unlisted: '00000000-0000-4000-8000-000000000005',
};
const migration = new URL('../supabase/migrations/20261125000100_product_purchase_requests.sql', import.meta.url);
const reviewedMigrationHash = 'c1e4de8dd09fffcbe2fcb0a0bed259339ee1773949210f5de1bcaf0058ddf77a';
// T069 identifies this new candidate for future review. SQL tests
// remain opt-in and require a separate execution authorization.

// No database is constructed at module scope. --check parses this file only.
async function createLocalDatabase(context) {
  const candidate = await readFile(migration, 'utf8');
  assert.equal(createHash('sha256').update(candidate).digest('hex'), reviewedMigrationHash,
    'La revisión SQL cambió; revisar y aprobar el nuevo hash antes de ejecutar.');
  // No URL/dataDir: PGlite is ephemeral in memory, not a Supabase connection.
  const db = new PGlite();
  context.after(() => db.close());
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema public, auth to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
  `);
  await db.exec(candidate);
  for (const id of Object.values(ids)) await db.query('insert into auth.users(id) values ($1)', [id]);
  for (const id of [ids.a, ids.b, ids.c]) await db.query('insert into public.unimarket_demo_members values ($1, true)', [id]);
  await db.query('insert into public.unimarket_demo_members values ($1, false)', [ids.disabled]);

  async function asUser(id, operation, role = 'authenticated') {
    assert.ok(['authenticated', 'anon', 'unimarket_test_inherited'].includes(role));
    await db.exec(`set role ${role}`);
    try {
      await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id ?? '']);
      return await operation();
    }
    finally { await db.exec('reset role'); }
  }
  return { db, asUser };
}

test('migración en PostgreSQL efímero: RLS, privilegios e invariantes de productos/solicitudes', async (context) => {
  const { db, asUser } = await createLocalDatabase(context);
  const insertProduct = () => db.query(`
    insert into public.unimarket_products(title, description, category, price_amount, condition_description)
    values ('Producto sintético', 'Descripción de prueba', 'Categoría de prueba', 12.50, 'Estado de prueba')
    returning id, owner_id
  `);
  const product = (await asUser(ids.a, insertProduct)).rows[0];
  assert.equal(product.owner_id, ids.a);
  assert.equal((await asUser(ids.b, () => db.query('select id from public.unimarket_products'))).rows.length, 1);
  await assert.rejects(asUser(null, () => db.query('select * from public.unimarket_products'), 'anon'));
  for (const actor of [ids.disabled, ids.unlisted]) {
    assert.equal((await asUser(actor, () => db.query('select id from public.unimarket_products'))).rows.length, 0);
    await assert.rejects(asUser(actor, insertProduct));
  }
  await assert.rejects(asUser(ids.b, () => db.query(`
    insert into public.unimarket_products(owner_id,title,description,category,price_amount,condition_description)
    values ($1,'Prueba','Prueba','Prueba',1,'Prueba')`, [ids.a])));
  await assert.rejects(asUser(ids.a, () => db.query("insert into public.unimarket_products(title,description,category,price_amount,condition_description) values ('','Prueba','Prueba',1,'Prueba')")));
  await assert.rejects(asUser(ids.a, () => db.query("insert into public.unimarket_products(title,description,category,price_amount,condition_description) values ('Prueba','Prueba','Prueba',-1,'Prueba')")));
  await assert.rejects(asUser(ids.a, () => db.query('update public.unimarket_products set is_available = false')));
  await assert.rejects(asUser(ids.a, () => db.query('delete from public.unimarket_products')));
  await assert.rejects(asUser(ids.a, () => db.query("insert into public.unimarket_products(title,description,category,price_amount,condition_description,image_paths) values ('Prueba','Prueba','Prueba',1,'Prueba',ARRAY['not-authorized'])")));
  await assert.rejects(asUser(ids.b, () => db.query('update public.unimarket_demo_members set enabled = true')));

  const key = '10000000-0000-4000-8000-000000000001';
  const createRequest = () => db.query(`
    insert into public.unimarket_purchase_requests(product_id,idempotency_key)
    values ($1,$2) returning *`, [product.id, key]);
  await assert.rejects(asUser(ids.a, createRequest));
  const request = (await asUser(ids.b, createRequest)).rows[0];
  assert.equal(request.buyer_id, ids.b);
  assert.equal(request.seller_id, ids.a);
  assert.equal(request.status, 'pending');
  assert.equal(request.decided_at, null);
  await assert.rejects(asUser(ids.b, createRequest));
  for (const actor of [ids.a, ids.b]) {
    assert.equal((await asUser(actor, () => db.query('select id from public.unimarket_purchase_requests'))).rows.length, 1);
  }
  assert.equal((await asUser(ids.c, () => db.query('select id from public.unimarket_purchase_requests'))).rows.length, 0);
  for (const actor of [ids.b, ids.c]) {
    const result = await asUser(actor, () => db.query("update public.unimarket_purchase_requests set status='accepted' where id=$1 returning id", [request.id]));
    assert.equal(result.rows.length, 0);
  }
  await assert.rejects(asUser(ids.b, () => db.query(`
    insert into public.unimarket_purchase_requests(product_id,idempotency_key,status)
    values ($1,gen_random_uuid(),'accepted')`, [product.id])));
  await assert.rejects(asUser(ids.a, () => db.query('update public.unimarket_purchase_requests set buyer_id=$1 where id=$2', [ids.c, request.id])));
  const accepted = await asUser(ids.a, () => db.query("update public.unimarket_purchase_requests set status='accepted' where id=$1 returning *", [request.id]));
  assert.equal(accepted.rows[0].status, 'accepted');
  assert.ok(accepted.rows[0].decided_at);
  assert.equal((await asUser(ids.a, () => db.query("update public.unimarket_purchase_requests set status='rejected' where id=$1 returning id", [request.id]))).rows.length, 0);
  await assert.rejects(asUser(ids.b, () => db.query('delete from public.unimarket_purchase_requests')));

  const second = await asUser(ids.c, () => db.query('insert into public.unimarket_purchase_requests(product_id,idempotency_key) values ($1,gen_random_uuid()) returning id', [product.id]));
  const rejected = await asUser(ids.a, () => db.query("update public.unimarket_purchase_requests set status='rejected' where id=$1 returning status", [second.rows[0].id]));
  assert.equal(rejected.rows[0].status, 'rejected');
  await db.query('update public.unimarket_products set is_available=false where id=$1', [product.id]);
  assert.equal((await asUser(ids.b, () => db.query('select id from public.unimarket_products'))).rows.length, 0);
  assert.equal((await asUser(ids.b, () => db.query('select id from public.unimarket_purchase_requests'))).rows.length, 1);
  await assert.rejects(asUser(ids.b, () => db.query('insert into public.unimarket_purchase_requests(product_id,idempotency_key) values ($1,gen_random_uuid())', [product.id])));
  await db.query('update public.unimarket_demo_members set enabled=false where user_id=$1', [ids.b]);
  assert.equal((await asUser(ids.b, () => db.query('select id from public.unimarket_purchase_requests'))).rows.length, 0);
  await db.query('update public.unimarket_products set is_available=true where id=$1', [product.id]);
  await db.query('update public.unimarket_demo_members set enabled=false where user_id=$1', [ids.a]);
  assert.equal((await asUser(ids.c, () => db.query('select id from public.unimarket_products'))).rows.length, 0);
});

const validProduct = Object.freeze({
  title: 'Producto sintético', description: 'Descripción sintética', category: 'Prueba',
  price_amount: '1.23', condition_description: 'Estado sintético',
});
const textLimits = Object.freeze({ title: 160, description: 5000, category: 80, condition_description: 200 });

// Prepared for a FUTURE separately authorized SQL run; not executed by verify.
test('T069: vista pública filtra con RLS de dueño mínimo y no concede tablas base', async context => {
  const { db, asUser } = await createLocalDatabase(context);
  const first = (await asUser(ids.a, () => insertTestProduct(db))).rows[0];
  const second = (await asUser(ids.b, () => insertTestProduct(db))).rows[0];
  const readPublic = () => asUser(null, () => db.query('select * from public.unimarket_public_products order by id'), 'anon');
  let visible = (await readPublic()).rows;
  assert.equal(visible.length, 2);
  for (const row of visible) assert.deepEqual(Object.keys(row).sort(), ['id','title','description','category','price_amount','condition_description','created_at'].sort());
  await db.query('update public.unimarket_products set is_available=false where id=$1', [first.id]);
  await db.query('update public.unimarket_demo_members set enabled=false where user_id=$1', [ids.b]);
  visible = (await readPublic()).rows; assert.equal(visible.length, 0);
  for (const id of [first.id, second.id]) assert.equal((await asUser(null, () => db.query('select id from public.unimarket_public_products where id=$1', [id]), 'anon')).rows.length, 0);
  for (const table of ['unimarket_products','unimarket_demo_members','unimarket_purchase_requests']) await assert.rejects(asUser(null, () => db.query(`select * from public.${table}`), 'anon'), { code: '42501' });
  const role = (await db.query("select rolsuper,rolbypassrls,rolcanlogin,rolinherit from pg_roles where rolname='unimarket_public_reader'")).rows[0];
  assert.deepEqual(role, { rolsuper: false, rolbypassrls: false, rolcanlogin: false, rolinherit: false });
  const view = (await db.query("select pg_get_userbyid(relowner) as owner,reloptions from pg_class where oid='public.unimarket_public_products'::regclass")).rows[0];
  assert.equal(view.owner, 'unimarket_public_reader'); assert.ok(view.reloptions.includes('security_barrier=true')); assert.ok(view.reloptions.includes('security_invoker=false'));
  for (const name of ['anon','authenticated']) {
    assert.equal((await db.query("select pg_has_role($1,'unimarket_public_reader','MEMBER') as member", [name])).rows[0].member, false);
    assert.equal((await db.query("select has_table_privilege($1,'public.unimarket_public_products','SELECT') as allowed", [name])).rows[0].allowed, true);
    for (const privilege of ['INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) assert.equal((await db.query("select has_table_privilege($1,'public.unimarket_public_products',$2) as allowed", [name, privilege])).rows[0].allowed, false);
  }
  for (const table of ['unimarket_products','unimarket_demo_members']) assert.notEqual((await db.query('select pg_get_userbyid(relowner) as owner from pg_class where oid=$1::regclass', [`public.${table}`])).rows[0].owner, view.owner);
  assert.equal((await db.query("select has_schema_privilege('unimarket_public_reader','public','CREATE') as allowed")).rows[0].allowed, false);
});

function insertTestProduct(db, changes = {}) {
  const values = { ...validProduct, ...changes };
  return db.query(`
    insert into public.unimarket_products(title, description, category, price_amount, condition_description)
    values ($1, $2, $3, $4, $5)
    returning id, owner_id, title, description, category, price_amount::text as price_amount, condition_description
  `, [values.title, values.description, values.category, values.price_amount, values.condition_description]);
}

async function productSnapshot(db, asUser) {
  return (await asUser(ids.a, () => db.query(`
    select id, owner_id, title, description, category, price_amount::text as price_amount,
      condition_description, image_paths, is_available, created_at::text as created_at
    from public.unimarket_products order by id
  `))).rows;
}

async function assertInvalidProductDoesNotPersist(db, asUser, changes) {
  const before = await productSnapshot(db, asUser);
  let failure;
  try { await asUser(ids.a, () => insertTestProduct(db, changes)); }
  catch (error) { failure = error; }
  // Read even when INSERT unexpectedly succeeded; don't hide persistence by
  // rolling it back before observing it. Autocommit keeps later cases usable.
  const after = await productSnapshot(db, asUser);
  const validationError = typeof failure?.code === 'string' &&
    (/^(22|23)[0-9A-Z]{3}$/.test(failure.code) || failure.code === 'P0001');
  assert.deepEqual({ rejectedAsInvalidData: Boolean(validationError), unchanged: isDeepStrictEqual(before, after) },
    { rejectedAsInvalidData: true, unchanged: true },
    'Exigir rechazo de datos y cero registros nuevos/modificados; permiso/sintaxis no prueban validación.');
}

test('T013: precios exactos en centavos, sin redondear entradas inválidas', async context => {
  const { db, asUser } = await createLocalDatabase(context);
  for (const price of ['1.23', '1.230']) {
    await context.test(`acepta ${price} como 1.23`, async () => {
      const row = (await asUser(ids.a, () => insertTestProduct(db, { price_amount: price }))).rows[0];
      assert.equal(row.price_amount, '1.23');
      assert.equal(row.owner_id, ids.a);
    });
  }
  for (const [price, expected] of [['0', '0.00'], ['0.000', '0.00'], ['1.23000', '1.23'], ['9999999999.99', '9999999999.99']]) {
    await context.test(`acepta ${price} como ${expected}`, async () => {
      const row = (await asUser(ids.a, () => insertTestProduct(db, { price_amount: price }))).rows[0];
      assert.equal(row.price_amount, expected);
    });
  }
  for (const price of ['1.231', '-1', '-0.01', '-0.001', '0.0001', '1.239', '-0.000000001',
    '10000000000', '9999999999.991', 'NaN', 'Infinity', '-Infinity']) {
    await context.test(`rechaza ${price} sin persistir`, async () => {
      await assertInvalidProductDoesNotPersist(db, asUser, { price_amount: price });
    });
  }
});

test('T013: textos vacíos/espacios, recorte ASCII y límites por puntos Unicode', async context => {
  const { db, asUser } = await createLocalDatabase(context);
  // Positive control: a permissions/setup failure must not look like validation.
  await asUser(ids.a, () => insertTestProduct(db));
  for (const [field, limit] of Object.entries(textLimits)) {
    for (const [label, value] of [['vacío', ''], ['solo U+0020', '   ']]) {
      await context.test(`${field}: rechaza ${label} sin persistir`, async () => {
        await assertInvalidProductDoesNotPersist(db, asUser, { [field]: value });
      });
    }
    await context.test(`${field}: almacena valor recortado U+0020`, async () => {
      const row = (await asUser(ids.a, () => insertTestProduct(db, { [field]: '  Texto  ' }))).rows[0];
      assert.equal(row[field] === 'Texto', true, 'El valor almacenado debe quedar recortado, no solo pasar un CHECK.');
    });
    await context.test(`${field}: admite ${limit} puntos Unicode no BMP`, async () => {
      const value = '📘'.repeat(limit);
      const row = (await asUser(ids.a, () => insertTestProduct(db, { [field]: value }))).rows[0];
      assert.equal(row[field] === value, true, 'Conservar valor válido en el límite Unicode.');
    });
    await context.test(`${field}: recorta antes de medir el límite Unicode`, async () => {
      const value = '📘'.repeat(limit);
      const row = (await asUser(ids.a, () => insertTestProduct(db, { [field]: `  ${value}  ` }))).rows[0];
      assert.equal(row[field] === value, true);
    });
    await context.test(`${field}: rechaza ${limit + 1} puntos Unicode sin persistir`, async () => {
      await assertInvalidProductDoesNotPersist(db, asUser, { [field]: '📘'.repeat(limit + 1) });
    });
  }
  for (const [label, value] of [['tabulaciones', '\tTexto\t'], ['NBSP', '\u00a0Texto\u00a0']]) {
    await context.test(`conserva ${label}; no amplía el conjunto de recorte`, async () => {
      const row = (await asUser(ids.a, () => insertTestProduct(db, { title: value }))).rows[0];
      assert.equal(row.title === value, true);
    });
  }
});

test('T013: permisos efectivos, herencia, RLS y funciones privadas', async context => {
  const { db, asUser } = await createLocalDatabase(context);
  // Synthetic inherited role exists ONLY inside this fresh in-memory instance.
  await db.exec('create role unimarket_test_inherited nologin inherit; grant authenticated to unimarket_test_inherited');
  await context.test('rol heredero normaliza mediante trigger sin EXECUTE ni escritura adicional', async () => {
    const role = 'unimarket_test_inherited';
    const row = (await asUser(ids.a, () => insertTestProduct(db, { title: '  Herencia  ', price_amount: '1.230' }), role)).rows[0];
    assert.equal(row.title, 'Herencia');
    assert.equal(row.price_amount, '1.23');
    assert.equal(row.owner_id, ids.a);
    await assert.rejects(asUser(ids.a, () => db.query('update public.unimarket_products set title=$1 where id=$2', ['Cambio', row.id]), role), { code: '42501' });
    await assert.rejects(asUser(ids.a, () => db.query('delete from public.unimarket_products where id=$1', [row.id]), role), { code: '42501' });
    await assert.rejects(asUser(null, () => insertTestProduct(db), 'anon'), { code: '42501' });
    assert.equal((await asUser(ids.disabled, () => db.query('select id from public.unimarket_products'), role)).rows.length, 0);
  });
  const roles = ['anon', 'authenticated', 'unimarket_test_inherited'];
  const tables = {
    unimarket_demo_members: { columns: ['user_id', 'enabled'], insert: [], update: [] },
    unimarket_products: {
      columns: ['id', 'owner_id', 'title', 'description', 'category', 'price_amount', 'condition_description', 'image_paths', 'is_available', 'created_at'],
      insert: ['title', 'description', 'category', 'price_amount', 'condition_description'], update: [],
    },
    unimarket_purchase_requests: {
      columns: ['id', 'product_id', 'buyer_id', 'seller_id', 'idempotency_key', 'status', 'created_at', 'decided_at'],
      insert: ['product_id', 'idempotency_key'], update: ['status'],
    },
  };
  await context.test('roles comerciales sin superusuario, bypass RLS o LOGIN', async () => {
    const rows = (await db.query(`select rolname, rolsuper, rolbypassrls, rolcanlogin
      from pg_roles where rolname in ('anon','authenticated','unimarket_test_inherited') order by rolname`)).rows;
    assert.equal(rows.length, 3);
    for (const row of rows) assert.deepEqual([row.rolsuper, row.rolbypassrls, row.rolcanlogin], [false, false, false]);
  });
  for (const role of roles) {
    const authenticated = role !== 'anon';
    for (const [table, expected] of Object.entries(tables)) {
      await context.test(`${role}: tabla/columnas efectivas de ${table}`, async () => {
        const relation = `public.${table}`;
        const metadata = (await db.query(`select c.relrowsecurity from pg_class c
          join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname=$1`, [table])).rows;
        assert.equal(metadata.length, 1);
        assert.equal(metadata[0].relrowsecurity, true);
        for (const privilege of ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']) {
          const granted = (await db.query('select has_table_privilege($1,$2,$3) as allowed', [role, relation, privilege])).rows[0].allowed;
          assert.equal(granted, authenticated && privilege === 'SELECT', 'Sin escritura amplia ni privilegios efectivos inesperados.');
        }
        const columns = (await db.query(`select column_name,
          has_column_privilege($1,$2,column_name,'SELECT') as can_select,
          has_column_privilege($1,$2,column_name,'INSERT') as can_insert,
          has_column_privilege($1,$2,column_name,'UPDATE') as can_update,
          has_column_privilege($1,$2,column_name,'REFERENCES') as can_reference,
          has_column_privilege($1,$2,column_name,'SELECT WITH GRANT OPTION') as grant_select,
          has_column_privilege($1,$2,column_name,'INSERT WITH GRANT OPTION') as grant_insert,
          has_column_privilege($1,$2,column_name,'UPDATE WITH GRANT OPTION') as grant_update
          from information_schema.columns where table_schema='public' and table_name=$3
          order by ordinal_position`, [role, relation, table])).rows;
        assert.deepEqual(columns.map(row => row.column_name), expected.columns);
        for (const column of columns) {
          assert.deepEqual([column.can_select, column.can_insert, column.can_update, column.can_reference],
            [authenticated, authenticated && expected.insert.includes(column.column_name), authenticated && expected.update.includes(column.column_name), false]);
          assert.deepEqual([column.grant_select, column.grant_insert, column.grant_update], [false, false, false]);
        }
      });
    }
    await context.test(`${role}: esquema privado sin CREATE`, async () => {
      const row = (await db.query(`select has_schema_privilege($1,'unimarket_private','USAGE') as usage,
        has_schema_privilege($1,'unimarket_private','CREATE') as create_objects,
        has_schema_privilege($1,'public','USAGE') as public_usage,
        has_schema_privilege($1,'public','CREATE') as public_create`, [role])).rows[0];
      assert.deepEqual([row.usage, row.create_objects, row.public_usage, row.public_create], [authenticated, false, true, false]);
    });
  }
  const functions = {
    is_demo_member: { signature: 'is_demo_member()', executable: true, returns: 'boolean', volatility: 's' },
    product_owner_is_enabled: { signature: 'product_owner_is_enabled(uuid)', executable: true, returns: 'boolean', volatility: 's' },
    guard_request_insert: { signature: 'guard_request_insert()', executable: false, returns: 'trigger', volatility: 'v' },
    guard_request_decision: { signature: 'guard_request_decision()', executable: false, returns: 'trigger', volatility: 'v' },
    guard_product_values: { signature: 'guard_product_values()', executable: false, returns: 'trigger', volatility: 'v', securityDefiner: false },
  };
  const creator = (await db.query('select current_user as owner_name')).rows[0].owner_name;
  const metadata = (await db.query(`select p.proname, p.prosecdef, p.proconfig, p.provolatile,
    pg_get_userbyid(p.proowner) as owner_name, p.prorettype::regtype::text as return_type
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='unimarket_private' order by p.proname`)).rows;
  assert.deepEqual(metadata.map(row => row.proname), Object.keys(functions).sort());
  for (const row of metadata) {
    await context.test(`función privada: ${row.proname}`, async () => {
      const expected = functions[row.proname];
      assert.equal(row.prosecdef, expected.securityDefiner ?? true);
      assert.equal(row.owner_name, creator, 'Dueño local debe ser el creador de esta revisión; no acredita dueño remoto.');
      assert.equal(row.return_type, expected.returns);
      assert.equal(row.provolatile, expected.volatility);
      assert.ok(Array.isArray(row.proconfig) && row.proconfig.some(setting => /^search_path=(?:""|''|)$/.test(setting)), 'search_path debe estar vacío.');
      for (const role of roles) {
        const rights = (await db.query(`select has_function_privilege($1,$2,'EXECUTE') as allowed,
          has_function_privilege($1,$2,'EXECUTE WITH GRANT OPTION') as can_delegate`,
          [role, `unimarket_private.${expected.signature}`])).rows[0];
        assert.deepEqual([rights.allowed, rights.can_delegate], [role !== 'anon' && expected.executable, false]);
      }
    });
  }
});
