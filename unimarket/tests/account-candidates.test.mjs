import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const a='10000000-0000-4000-8000-000000000001',b='10000000-0000-4000-8000-000000000002',p='20000000-0000-4000-8000-000000000001';
async function fixture(t){const db=new PGlite();t.after(()=>db.close());await db.exec(`
 create role anon nologin;create role authenticated nologin;create role service_role nologin;
 create schema auth;create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema public,auth to anon,authenticated;
 create schema unimarket_private;
 create table public.unimarket_demo_members(user_id uuid primary key,enabled boolean);
 create table public.unimarket_products(id uuid primary key,owner_id uuid,image_paths text[] not null default '{}');
 create function unimarket_private.is_demo_member() returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.unimarket_demo_members m join auth.users u on u.id=m.user_id where m.user_id=auth.uid() and m.enabled and u.email_confirmed_at is not null)$$;
 create function unimarket_private.can_delete_product_image(text) returns boolean language sql as $$select false$$;
 `);await db.query('insert into auth.users values ($1,now()),($2,now())',[a,b]);await db.query('insert into public.unimarket_demo_members values ($1,true),($2,true)',[a,b]);
 async function role(id,fn,name='authenticated'){await db.exec(`set role ${name}`);try{await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id??'']);return await fn();}finally{await db.exec('reset role');}}
 return{db,role};}
test('Cuenta: RPC propias, datos privados, RLS y reejecución exacta en PGlite en memoria',async t=>{
 const{db,role}=await fixture(t),sql=await readFile(new URL('../supabase/candidates/20261205000200_account_profile_receiver.sql',import.meta.url),'utf8');await db.exec(sql);
 await role(a,()=>db.query('select public.unimarket_save_profile($1,$2,$3)',[' Synthetic A ','Synthetic',' Synthetic bio ']));
 const publicRow=(await role(null,()=>db.query('select public.unimarket_public_profile($1) value',[a]),'anon')).rows[0].value;
 assert.deepEqual(Object.keys(publicRow).sort(),['description','email_verified','name','school','user_id']);assert.equal(publicRow.name,'Synthetic A');
 await assert.rejects(role(null,()=>db.query("select public.unimarket_save_profile('x','x','x')"),'anon'));
 await assert.rejects(role(null,()=>db.query('select public.unimarket_own_receiver()'),'anon'));
 await role(a,()=>db.query("select public.unimarket_save_receiver('Yape','Synthetic A','Synthetic destination')"));
 assert.equal((await role(b,()=>db.query('select public.unimarket_own_receiver() value'))).rows[0].value,null);
 assert.equal((await role(a,()=>db.query('select public.unimarket_own_receiver() value'))).rows[0].value.holder,'Synthetic A');
 await assert.rejects(role(a,()=>db.query('select * from unimarket_private.receivers')));
 await db.query('update public.unimarket_demo_members set enabled=false where user_id=$1',[a]);
 await assert.rejects(role(a,()=>db.query("select public.unimarket_save_receiver('Yape','x','x')")));
 assert.equal((await role(null,()=>db.query('select public.unimarket_public_profile($1) value',[a]),'anon')).rows[0].value,null);
 await db.exec(sql);assert.equal((await db.query('select count(*)::int n from unimarket_private.receivers')).rows[0].n,1);
 const metadata=(await db.query("select relrowsecurity from pg_class where oid in ('unimarket_private.profiles'::regclass,'unimarket_private.receivers'::regclass)")).rows;assert.ok(metadata.every(x=>x.relrowsecurity));
 await db.exec("create or replace function public.unimarket_own_receiver() returns jsonb language sql as $$select '{}'::jsonb$$");await assert.rejects(db.exec(sql),/rpc_definition_collision/);await db.exec('rollback');
});
test('Imágenes: solo RPC faltantes, propietario habilitado, retiro exacto sin borrar objetos y colisiones',async t=>{
 const {db,role}=await fixture(t),sql=await readFile(new URL('../supabase/candidates/20261205000100_missing_owner_image_rpcs.sql',import.meta.url),'utf8');
 const path=`${p}/30000000-0000-4000-8000-000000000001.jpg`;await db.query('insert into public.unimarket_products values ($1,$2,$3)',[p,a,[path]]);await db.exec(sql);
 assert.equal((await role(a,()=>db.query('select public.unimarket_owner_product_images($1) path',[p]))).rows[0].path,path);
 assert.equal((await role(b,()=>db.query('select public.unimarket_owner_product_images($1) path',[p]))).rows.length,0);
 await assert.rejects(role(b,()=>db.query('select public.unimarket_detach_product_image($1,$2)',[p,path])));
 await assert.rejects(role(null,()=>db.query('select public.unimarket_owner_product_images($1)',[p]),'anon'));
 await assert.rejects(role(a,()=>db.query('select public.unimarket_detach_product_image($1,$2)',[p,`${b}/30000000-0000-4000-8000-000000000001.jpg`])));
 await db.query('update public.unimarket_demo_members set enabled=false where user_id=$1',[a]);await assert.rejects(role(a,()=>db.query('select public.unimarket_detach_product_image($1,$2)',[p,path])));
 await db.query('update public.unimarket_demo_members set enabled=true where user_id=$1',[a]);await role(a,()=>db.query('select public.unimarket_detach_product_image($1,$2)',[p,path]));
 assert.equal((await db.query('select cardinality(image_paths) n from public.unimarket_products')).rows[0].n,0);await db.exec(sql);
 assert.doesNotMatch(sql,/delete\s+from\s+storage\.objects/i);assert.doesNotMatch(sql,/create\s+policy|alter\s+table/i);
 await db.exec("create or replace function public.unimarket_owner_product_images(p_product_id uuid) returns setof text language sql as $$select 'bad'::text$$");await assert.rejects(db.exec(sql),/rpc_definition_collision/);await db.exec('rollback');
});

test('Visibilidad: RPC de dueño, terceros denegados, idempotencia y colisión limpia',async t=>{
 const{db,role}=await fixture(t);await db.exec(`alter table public.unimarket_products add column title text default 'Synthetic';alter table public.unimarket_products add column description text default 'Synthetic';alter table public.unimarket_products add column category text default 'Synthetic';alter table public.unimarket_products add column price_amount numeric default 1.23;alter table public.unimarket_products add column condition_description text default 'Synthetic';alter table public.unimarket_products add column is_available boolean default true;alter table public.unimarket_products add column created_at timestamptz default now();`);
 await db.query('insert into public.unimarket_products(id,owner_id) values($1,$2)',[p,a]);const sql=await readFile(new URL('../supabase/candidates/20261205000300_product_owner_availability.sql',import.meta.url),'utf8');await db.exec(sql);
 await assert.rejects(role(null,()=>db.query('select public.unimarket_product_availability($1,false)',[p]),'anon'));await assert.rejects(role(b,()=>db.query('select public.unimarket_product_availability($1,false)',[p])));
 assert.equal((await role(a,()=>db.query('select public.unimarket_product_availability($1,false) value',[p]))).rows[0].value.is_available,false);
 assert.equal((await db.query('select count(*)::int n from public.unimarket_products')).rows[0].n,1);
 await db.exec(sql);await db.query('update public.unimarket_demo_members set enabled=false where user_id=$1',[a]);await assert.rejects(role(a,()=>db.query('select public.unimarket_product_availability($1,true)',[p])));
 await db.exec("create or replace function public.unimarket_product_availability(p_product_id uuid,p_available boolean) returns jsonb language sql as $$select '{}'::jsonb$$");await assert.rejects(db.exec(sql),/availability_function_collision/);await db.exec('rollback');
});
test('Avatar: bucket privado, dueño/tercero, pública solo foto enlazada y retiro sin borrar objetos',async t=>{
 const {db,role}=await fixture(t);await db.exec(`create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,owner_id text);alter table storage.objects enable row level security;grant usage on schema storage to anon,authenticated;grant select on storage.objects to anon;grant select,insert,delete on storage.objects to authenticated;`);
 await db.exec(await readFile(new URL('../supabase/candidates/20261205000200_account_profile_receiver.sql',import.meta.url),'utf8'));
 await role(a,()=>db.query("select public.unimarket_save_profile('Synthetic A','Synthetic','')"));
 const sql=await readFile(new URL('../supabase/candidates/20261205000400_private_profile_avatars.sql',import.meta.url),'utf8');await db.exec(sql);
 const path=`${a}/30000000-0000-4000-8000-000000000001.jpg`;
 await assert.rejects(role(null,()=>db.query("insert into storage.objects(bucket_id,name,owner_id) values('unimarket-avatars',$1,$2)",[path,a]),'anon'));
 await assert.rejects(role(b,()=>db.query("insert into storage.objects(bucket_id,name,owner_id) values('unimarket-avatars',$1,$2)",[path,b])));
 await role(a,()=>db.query("insert into storage.objects(bucket_id,name,owner_id) values('unimarket-avatars',$1,$2)",[path,a]));
 assert.equal((await role(null,()=>db.query('select count(*)::int n from storage.objects'),'anon')).rows[0].n,0);
 await assert.rejects(role(b,()=>db.query('select public.unimarket_set_profile_avatar($1)',[path])));
 await role(a,()=>db.query('select public.unimarket_set_profile_avatar($1)',[path]));
 assert.equal((await role(null,()=>db.query('select public.unimarket_profile_avatar($1) path',[a]),'anon')).rows[0].path,path);
 assert.equal((await role(null,()=>db.query('select count(*)::int n from storage.objects'),'anon')).rows[0].n,1);
 assert.equal((await role(a,()=>db.query('delete from storage.objects where name=$1 returning id',[path]))).rows.length,0,'no borra foto enlazada');
 await db.query('update public.unimarket_demo_members set enabled=false where user_id=$1',[a]);assert.equal((await role(null,()=>db.query('select count(*)::int n from storage.objects'),'anon')).rows[0].n,0);
 await db.query('update public.unimarket_demo_members set enabled=true where user_id=$1',[a]);await role(a,()=>db.query('select public.unimarket_set_profile_avatar(null)'));
 assert.equal((await role(null,()=>db.query('select count(*)::int n from storage.objects'),'anon')).rows[0].n,0);assert.equal((await db.query('select count(*)::int n from storage.objects')).rows[0].n,1);
 await db.exec(sql);
 // Existing unrelated bucket policies remain unchanged. Effective broad policies still require remote review.
 const policies=await db.query("select polname,pg_get_expr(polqual,polrelid) as using,pg_get_expr(polwithcheck,polrelid) as check from pg_policy where polrelid='storage.objects'::regclass order by polname");
 assert.equal(policies.rows.length,3);
 await db.exec("update storage.buckets set public=true where id='unimarket-avatars'");await assert.rejects(db.exec(sql),/avatar_bucket_conflict/);await db.exec('rollback');
});

test('Avisos: evento transaccional, destinatario propio, marca idempotente y sin backfill',async t=>{
 const{db,role}=await fixture(t);await db.exec(`create table public.unimarket_purchase_requests(id uuid primary key,buyer_id uuid,seller_id uuid,status text);`);
 const sql=await readFile(new URL('../supabase/candidates/20261205000500_request_notifications.sql',import.meta.url),'utf8');await db.exec(sql);
 assert.equal((await db.query('select count(*)::int n from unimarket_private.notices')).rows[0].n,0);
 await db.query("insert into public.unimarket_purchase_requests values($1,$2,$3,'pending')",[p,a,b]);
 assert.equal((await role(a,()=>db.query('select public.unimarket_own_notices()'))).rows.length,0);
 const notice=(await role(b,()=>db.query('select public.unimarket_own_notices() value'))).rows[0].value;assert.equal(notice.event,'request_created');
 assert.equal((await role(a,()=>db.query('select public.unimarket_read_notice($1) value',[notice.id]))).rows[0].value,null);
 assert.equal((await role(b,()=>db.query('select public.unimarket_read_notice($1) value',[notice.id]))).rows[0].value.is_read,true);
 await role(b,()=>db.query('select public.unimarket_read_notice($1)',[notice.id]));await assert.rejects(role(null,()=>db.query('select public.unimarket_own_notices()'),'anon'));
 await db.query("update public.unimarket_purchase_requests set status='accepted' where id=$1",[p]);await db.query("update public.unimarket_purchase_requests set status='accepted' where id=$1",[p]);
 assert.equal((await role(a,()=>db.query('select public.unimarket_own_notices() value'))).rows[0].value.event,'request_accepted');
 assert.equal((await db.query('select count(*)::int n from unimarket_private.notices')).rows[0].n,2);await db.exec(sql);
 await assert.rejects(role(a,()=>db.query('select * from unimarket_private.notices')));
 await db.query('update public.unimarket_demo_members set enabled=false where user_id=$1',[b]);await assert.rejects(role(b,()=>db.query('select public.unimarket_own_notices()')));
});
