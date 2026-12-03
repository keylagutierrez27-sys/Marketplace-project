import { ensure, isUuid } from './journal.mjs';
const tables = ['unimarket_demo_members', 'unimarket_products', 'unimarket_purchase_requests'];
const literal = id => { ensure(isUuid(id), 'manifest_invalid'); return `'${id}'::uuid`; };
const list = ids => { ensure(ids.length > 0 && new Set(ids).size === ids.length, 'manifest_invalid'); return ids.map(literal).join(','); };
const userIds = m => Object.values(m.users).map(row => row.id);
const memberIds = m => ['A', 'B', 'C', 'D'].map(alias => m.users[alias].id);

export const EMPTY_SQL = `select (select count(*) from public.unimarket_demo_members) as members,
 (select count(*) from public.unimarket_products) as products,
 (select count(*) from public.unimarket_purchase_requests) as requests;`;

export function membershipSql(m) {
  const ids = memberIds(m);
  return `begin; set local lock_timeout='5s';
insert into public.unimarket_demo_members(user_id,enabled) values ${ids.map(id => `(${literal(id)},true)`).join(',')};
select user_id,enabled from public.unimarket_demo_members where user_id in (${list(ids)});
commit;`;
}

export function technicalSql(m) {
  return `begin; set local lock_timeout='5s';
do $t034$ declare affected integer; begin
update public.unimarket_products set is_available=false
 where id=${literal(m.products.P_H.id)} and owner_id=${literal(m.users.A.id)} and is_available=true;
get diagnostics affected=row_count; if affected<>1 then raise exception 'T034 count mismatch'; end if;
update public.unimarket_demo_members set enabled=false where user_id=${literal(m.users.D.id)} and enabled=true;
get diagnostics affected=row_count; if affected<>1 then raise exception 'T034 count mismatch'; end if;
end $t034$;
commit;`;
}

export function inventorySql(m) {
  const ids = list(userIds(m));
  return `select json_build_object(
'members',(select coalesce(json_agg(t),'[]'::json) from (select user_id,enabled from public.unimarket_demo_members where user_id in (${ids})) t),
'products',(select coalesce(json_agg(t),'[]'::json) from (select id,owner_id,title,description,category,price_amount::text,condition_description,is_available,created_at from public.unimarket_products where owner_id in (${ids})) t),
'requests',(select coalesce(json_agg(t),'[]'::json) from (select id,product_id,buyer_id,seller_id,idempotency_key,status,created_at,decided_at from public.unimarket_purchase_requests where buyer_id in (${ids}) or seller_id in (${ids})) t)
) as inventory;`;
}

export function cleanupSql(m) {
  const users = list(userIds(m)), members = list(memberIds(m));
  const products = list(Object.values(m.products).map(row => row.id));
  const requests = list(Object.values(m.requests).map(row => row.id));
  const nProducts = Object.keys(m.products).length, nRequests = Object.keys(m.requests).length;
  ensure(nProducts === 5 && nRequests === 4 && m.members.length === 4, 'count_mismatch');
  // One atomic business transaction, guarded exact sets, no Auth SQL or DDL.
  return `begin; set local lock_timeout='5s';
lock table ${tables.map(t => `public.${t}`).join(',')} in share row exclusive mode;
do $t034$ declare affected integer; begin
if (select count(*) from public.unimarket_demo_members where user_id in (${users}))<>4
 or (select count(*) from public.unimarket_demo_members where user_id in (${members}))<>4
 or (select count(*) from public.unimarket_products where id in (${products}) and owner_id in (${members}))<>${nProducts}
 or (select count(*) from public.unimarket_products where owner_id in (${users}))<>${nProducts}
 or (select count(*) from public.unimarket_purchase_requests where id in (${requests}) and product_id in (${products}) and buyer_id in (${members}) and seller_id in (${members}))<>${nRequests}
 or exists(select 1 from public.unimarket_purchase_requests where (product_id in (${products}) or buyer_id in (${users}) or seller_id in (${users})) and id not in (${requests}))
 then raise exception 'T034 count mismatch'; end if;
delete from public.unimarket_purchase_requests where id in (${requests}) and product_id in (${products}) and buyer_id in (${members}) and seller_id in (${members});
get diagnostics affected=row_count; if affected<>${nRequests} then raise exception 'T034 count mismatch'; end if;
delete from public.unimarket_products where id in (${products}) and owner_id in (${members});
get diagnostics affected=row_count; if affected<>${nProducts} then raise exception 'T034 count mismatch'; end if;
delete from public.unimarket_demo_members where user_id in (${members});
get diagnostics affected=row_count; if affected<>4 then raise exception 'T034 count mismatch'; end if;
end $t034$;
commit;`;
}
