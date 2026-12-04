import {test} from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{PGlite}from'@electric-sql/pglite';
const a='10000000-0000-4000-8000-000000000001',b='10000000-0000-4000-8000-000000000002',p='20000000-0000-4000-8000-000000000001';
test('Candidata edición: PGlite efímero, propietario, campos protegidos, imágenes y reaplicación',async t=>{
 const db=new PGlite();t.after(()=>db.close());
 await db.exec(`create role anon nologin;create role authenticated nologin;create role service_role nologin;create schema auth;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid()returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema public,auth to anon,authenticated;grant execute on function auth.uid()to anon,authenticated;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,owner_id text);alter table storage.objects enable row level security;grant usage on schema storage to anon,authenticated;`);
 const load=async path=>readFile(new URL('../supabase/'+path,import.meta.url),'utf8');await db.exec(await load('migrations/20261125000100_product_purchase_requests.sql'));
 const sql=await load('candidates/20261204000200_product_owner_edit.sql');await assert.rejects(db.exec(sql),/dependency_missing/);await db.exec('rollback');
 await db.exec(await load('candidates/20261204000100_public_registration_storage.sql'));await db.exec(sql);await db.exec(sql);
 for(const id of[a,b])await db.query("insert into auth.users values($1,'synthetic@example.invalid',now())",[id]);
 await db.query("insert into public.unimarket_products(id,owner_id,title,description,category,price_amount,condition_description)values($1,$2,'Antes','Descripción','Libros',1,'Usado')",[p,a]);
 async function as(id,fn,role='authenticated'){await db.exec(`set role ${role}`);try{await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id??'']);return await fn();}finally{await db.exec('reset role');}}
 assert.equal((await as(a,()=>db.query("update public.unimarket_products set title='Después',price_amount=1.230 where id=$1 returning title,price_amount::text price",[p]))).rows[0].price,'1.23');
 assert.equal((await as(b,()=>db.query("update public.unimarket_products set title='Ajeno' where id=$1 returning id",[p]))).rows.length,0);
 for(const [field,value]of[['owner_id',b],['is_available',false],['image_paths',[]],['created_at','2026-01-01T00:00:00Z']])await assert.rejects(as(a,()=>db.query(`update public.unimarket_products set ${field}=$1 where id=$2`,[value,p])));
 await assert.rejects(as(null,()=>db.query("update public.unimarket_products set title='Anon' where id=$1",[p]),'anon'));
 const path=`${p}/30000000-0000-4000-8000-000000000001.jpg`;await as(a,()=>db.query("insert into storage.objects(bucket_id,name,owner_id)values('unimarket-publications',$1,$2)",[path,a]));await as(a,()=>db.query('select public.unimarket_attach_product_image($1,$2)',[p,path]));
 await db.query('update public.unimarket_products set is_available=false where id=$1',[p]);assert.equal((await as(a,()=>db.query('select public.unimarket_owner_product_images($1)',[p]))).rows.length,1);assert.equal((await as(b,()=>db.query('select public.unimarket_owner_product_images($1)',[p]))).rows.length,0);await assert.rejects(as(b,()=>db.query('select public.unimarket_detach_product_image($1,$2)',[p,path])));
 await as(a,()=>db.query('select public.unimarket_detach_product_image($1,$2)',[p,path]));assert.equal((await as(a,()=>db.query('delete from storage.objects where name=$1 returning id',[path]))).rows.length,1);
 await db.query('update public.unimarket_demo_members set enabled=false where user_id=$1',[a]);assert.equal((await as(a,()=>db.query("update public.unimarket_products set title='Disabled' where id=$1 returning id",[p]))).rows.length,0);
 assert.equal((await db.query('select title from public.unimarket_products where id=$1',[p])).rows[0].title,'Después');await db.exec(sql);
 await db.exec('create policy foreign_update on public.unimarket_products for update using(true)');await assert.rejects(db.exec(sql),/policy_review_required/);await db.exec('rollback');
  await db.exec('drop policy foreign_update on public.unimarket_products;drop policy unimarket_product_update_owner on public.unimarket_products;create policy unimarket_product_update_owner on public.unimarket_products for update to authenticated');
  await assert.rejects(db.exec(sql),/policy_collision/);await db.exec('rollback');
});
