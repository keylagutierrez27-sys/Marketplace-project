# Railway: preparación de prueba de Inicio/productos — 04/12/2026

**Preparado, sin despliegue ni aplicación SQL.** Repositorio `E:/Marketplace-project-publication`, aplicación `unimarket`, rama `principal`, base local y remota comprobada `c8ba556ac2ca0060dd1503796d7e951cee8c8c73`. Se conservan los cambios anteriores; el índice inicial estaba vacío. T034 pendiente e intacto.

## Servicio y variables: procedencia exacta

La usuaria confirmó en el chat **rama principal, Root Directory /unimarket, Dockerfile y sin overrides de build/start**. También confirmó la presencia de las cinco variables. No fue una observación directa del Dashboard: no hay CLI Railway disponible, el host de navegador no está operativo y no se encontró una ventana Railway abierta. No se leyó `.env` ni se pidieron/mostraron valores.

| Configuración | Estado |
|---|---|
| Rama del servicio | `principal`, confirmada por la usuaria |
| Root Directory | `/unimarket`, confirmada por la usuaria |
| Builder | Dockerfile en esa raíz, confirmado por la usuaria |
| Overrides build/start | Ninguno, confirmado por la usuaria |
| `VITE_SUPABASE_URL` | Presente, confirmada por la usuaria; valor no inspeccionado |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Presente, confirmada por la usuaria; valor no inspeccionado |
| `VITE_API_BASE_URL` | Presente, confirmada por la usuaria; valor no inspeccionado |
| `SUPABASE_URL` | Presente, confirmada por la usuaria; valor no inspeccionado |
| `SUPABASE_PUBLISHABLE_KEY` | Presente, confirmada por la usuaria; valor no inspeccionado |

La imagen fija `UNIMARKET_ENV_SOURCE=process`, `NODE_ENV=production` y puerto predeterminado 8080; el proceso respeta `PORT` de Railway. La presencia no demuestra que las URL correspondan al proyecto de desarrollo correcto ni que las claves sean publicables. Eso requiere revisión privada de la operadora y luego un build/smoke autorizado. No configurar `UNIMARKET_UI_DEMO` ni `UNIMARKET_TEST_MODE` en runtime: el arranque de producción los rechaza. No se necesita service_role, DATABASE_URL ni credenciales de migración en el servicio.

## Build y arranque que declara el repositorio

No hay un comando de build externo configurado según la confirmación. Railway debe usar `unimarket/Dockerfile` con contexto `unimarket`:

- Etapa OpenAPI: Python valida el contrato y genera el JSON.
- Dependencias: `npm ci --ignore-scripts --no-audit --no-fund`.
- Compilación: `npm run build --workspace @unimarket/web && ./node_modules/.bin/tsc -p apps/api/tsconfig.json`.
- Runtime: dependencias API de producción y archivos compilados; `CMD ["node", "docker/server.mjs"]`, usuario no privilegiado y escucha `0.0.0.0:$PORT`.

Las tres variables VITE son públicas, se inyectan como ARG declarados y exigen reconstruir si cambian. Ninguna clave secreta debe ser ARG. El healthcheck previsto `/api/v1/health` acredita liveness, no Supabase/RLS. No se construyó la imagen Linux ni se comprobó el despliegue en esta preparación.

Fuentes oficiales consultadas: [Dockerfiles](https://docs.railway.com/builds/dockerfiles), [raíz de monorepo](https://docs.railway.com/deployments/monorepo), [variables](https://docs.railway.com/variables).

## Verificación ejecutada ahora

`npm run verify`: **salida 0, VERIFY_PASS offline-no-sql**. 12 etapas, **691 Jest / 15 suites**, **27 tests de clientes**, **26 E2E**, **18 tests OpenAPI**, builds web/API correctos. Todas las integraciones de proveedor de esas pruebas están sustituidas/interceptadas; solo HTTP loopback. El build mantiene la advertencia de chunk >500 kB (JS 529.17 kB, gzip 147.73 kB); no se relajaron umbrales. [Evidencia funcional previa](../testing/evidencias/inicio-productos-api-2026-12-04.md).

No se observó una ejecución CI nueva: el workflow raíz se dispara por push a `main` y por pull requests, no por un push directo a `principal`. No se modificó ese workflow ni se afirma gating de Railway por CI. Antes de publicar, revisar cómo está configurado el autodeploy/Wait for CI del servicio; no se cambió desde aquí.

## SQL pendiente de revisión, sin ejecución

No se consultó Supabase para comprobar instalación. En el repositorio no hay evidencia nueva de aplicación de estas dos candidatas; se tratan como **pendientes de confirmación/aprobación**, no como aplicadas. Se incluye el SQL completo al final y se conservan sus hashes.

| Archivo | Efectos propuestos | Si no está aplicado |
|---|---|---|
| `20261204000100_public_registration_storage.sql` | Provisión server-side al confirmar correo, sin confiar en metadata del cliente y sin reactivar deshabilitados; refuerzo de membresía confirmada; bucket privado de publicaciones de 5 MiB/JPEG/PNG; RPC de rutas/adjunto y políticas por dueño/visibilidad. Aborta ante conflictos de bucket/políticas ajenas. | Auth puede responder a un registro, pero no se acredita el recorrido registro → confirmar → habilitar → publicar/comprar. Bucket/RPC/Storage pueden faltar: fotos no se prueban E2E real. |
| `20261204000200_product_owner_edit.sql` | UPDATE solo de cinco columnas para propietario habilitado, USING/WITH CHECK; RPC de lectura propia/retiro de vínculo de fotos. Aborta si falta dependencia, hay privilegios sobre campos protegidos o políticas incompatibles/homónimas distintas. | Edición falla por RLS/permisos o RPC ausentes; no se elude ni se presenta como integrada. |

El catálogo público puede evaluarse separadamente cuando la API, variables y vista base estén operativas; no se verificó eso remotamente. Los archivos SQL están bajo `supabase/candidates`, **no en migraciones activas**. `.dockerignore` y COPY explícitos excluyen SQL del contenedor; el arranque no migra. Publicar el código no aplica estas candidatas. Confirmar también que Railway no tenga un predeploy SQL personalizado antes de autorizar despliegue; no se inspeccionó ni alteró ese ajuste.

Para aplicar en el futuro: revisar los dos archivos/hashes, identidad/autoridad del migrador, colisiones, ACL/herencia/defaults/RLS y exposición Data API; autorizar expresamente cada aplicación en el proyecto dedicado. Primero Auth/Storage si falta, después edición; nunca reaplicar la base histórica ni usar New/Continue/limpieza de T034. Luego revisar metadatos y autorizar pruebas con fixtures independientes. No hacer escrituras como prueba de preparación.

## Conjunto del commit y comandos preparados

El JSON contiguo enumera exactamente los archivos propuestos y sus SHA-256 de trabajo. Se incluyen código, contratos, pruebas, candidata, auditoría y dos capturas nuevas de Inicio. Se excluyen del índice las capturas previas regeneradas de `ui-sprint2-cierre-brechas-2026-12-03`; se conservan en el árbol sin descartarlas. No se incluyen secretos, .env, dependencias, temporales ni artefactos de T034. Se conserva el commit existente.

Mensaje propuesto: `feat: prepare API-backed home and owner product editing for Railway`.

Desde `E:/Marketplace-project-publication`, después de revisar el índice y la configuración anterior:

```powershell
git diff --cached --stat
git diff --cached --check
git commit -m "feat: prepare API-backed home and owner product editing for Railway"
git push origin HEAD:principal
```

Los comandos de commit/push se dejan preparados, no ejecutados. Un push a la rama conectada podría iniciar autodeploy; no se presupone que las migraciones estén aplicadas ni que el despliegue pase. No usar `git add .`, force push ni incluir las capturas no seleccionadas accidentalmente.

## SQL completo: 20261204000100_public_registration_storage.sql

SHA-256: `d85cca4ec12339817f69212c7f0859632a2fda705bb3ac7b8247496cbc8d7aad`. Solo revisión; no ejecutado remotamente.

```sql
-- REVIEW ONLY. Not applied. Independent of the protected T034 candidates/run.
-- Requires approved migrator authority on auth.users, private schema and Storage.
begin;

-- Fail closed: unknown permissive Storage policies must be reviewed, not overwritten.
do $$
begin
  if exists (select 1 from pg_policy where polrelid = 'storage.objects'::regclass
    and polname not in ('unimarket_images_read','unimarket_images_insert','unimarket_images_delete')) then
    raise exception 'storage_policy_review_required';
  end if;
  if exists (select 1 from storage.buckets where id = 'unimarket-publications'
    and (public or file_size_limit is distinct from 5242880::bigint
      or allowed_mime_types is distinct from array['image/jpeg','image/png']::text[])) then
    raise exception 'storage_bucket_configuration_conflict';
  end if;
end;
$$;

-- Confirmation is provider-controlled; never trust raw_user_meta_data/enabled.
-- Existing memberships, including disabled accounts and historical fixtures, are preserved.
create or replace function unimarket_private.provision_confirmed_member()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.email_confirmed_at is not null and new.email is not null then
    insert into public.unimarket_demo_members(user_id, enabled)
      values (new.id, true) on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;
revoke all on function unimarket_private.provision_confirmed_member() from public, anon, authenticated, service_role;
drop trigger if exists unimarket_confirmed_member on auth.users;
create trigger unimarket_confirmed_member after insert or update of email_confirmed_at on auth.users
for each row execute function unimarket_private.provision_confirmed_member();

create or replace function unimarket_private.is_demo_member()
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1 from public.unimarket_demo_members m join auth.users u on u.id = m.user_id
    where m.user_id = auth.uid() and m.enabled and u.email_confirmed_at is not null
  );
$$;
revoke all on function unimarket_private.is_demo_member() from public, anon, authenticated, service_role;
grant execute on function unimarket_private.is_demo_member() to authenticated;
-- No INSERT/UPDATE/DELETE grant or write policy on memberships for API roles.
revoke insert, update, delete, truncate, references, trigger on public.unimarket_demo_members from public, anon, authenticated, service_role;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('unimarket-publications','unimarket-publications',false,5242880,array['image/jpeg','image/png'])
on conflict (id) do nothing;

-- A narrow read facade: only paths linked to visible products. The seven-field view stays unchanged.
create or replace function public.unimarket_product_images(p_product_id uuid)
returns setof text language sql stable security definer set search_path = ''
as $$
  select path from public.unimarket_products p
  join public.unimarket_demo_members m on m.user_id = p.owner_id
  cross join lateral unnest(p.image_paths) path
  where p.id = p_product_id and p.is_available and m.enabled
    and path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$'
    and split_part(path,'/',1)=p.id::text;
$$;
revoke all on function public.unimarket_product_images(uuid) from public, anon, authenticated, service_role;
grant execute on function public.unimarket_product_images(uuid) to anon, authenticated;

-- Controlled predicate for Storage RLS; not a general table read capability.
create or replace function unimarket_private.can_access_product_image(p_name text, p_write boolean)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare parts text[]; product public.unimarket_products%rowtype;
begin
  if p_name !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$' then return false; end if;
  parts := string_to_array(p_name, '/');
  begin
    select * into product from public.unimarket_products where id = parts[1]::uuid;
  exception when invalid_text_representation then return false;
  end;
  if not found then return false; end if;
  if p_write then
    return product.owner_id = auth.uid() and unimarket_private.is_demo_member();
  end if;
  return (product.owner_id = auth.uid() and unimarket_private.is_demo_member()) or
    (product.is_available and p_name = any(product.image_paths) and exists (
      select 1 from public.unimarket_demo_members where user_id = product.owner_id and enabled));
end;
$$;
revoke all on function unimarket_private.can_access_product_image(text,boolean) from public, anon, authenticated, service_role;
grant usage on schema unimarket_private to anon;
grant execute on function unimarket_private.can_access_product_image(text,boolean) to anon, authenticated;

create or replace function unimarket_private.can_delete_product_image(p_name text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
begin
  -- Validate before casting. Policy expressions are not guaranteed to short circuit.
  if not unimarket_private.can_access_product_image(p_name,true) then return false; end if;
  return not exists (select 1 from public.unimarket_products
    where id=split_part(p_name,'/',1)::uuid and p_name=any(image_paths));
end;
$$;
revoke all on function unimarket_private.can_delete_product_image(text) from public, anon, authenticated, service_role;
grant execute on function unimarket_private.can_delete_product_image(text) to authenticated;

create or replace function public.unimarket_attach_product_image(p_product_id uuid, p_path text)
returns void language plpgsql security definer set search_path = ''
as $$
declare product public.unimarket_products%rowtype;
begin
  if not unimarket_private.can_access_product_image(p_path,true) then raise exception 'image_forbidden' using errcode='42501'; end if;
  select * into product from public.unimarket_products where id = p_product_id for update;
  if not found or product.owner_id <> auth.uid() or split_part(p_path,'/',1) <> p_product_id::text then
    raise exception 'image_forbidden' using errcode='42501';
  end if;
  if not exists (select 1 from storage.objects where bucket_id='unimarket-publications' and name=p_path and owner_id=auth.uid()::text) then
    raise exception 'image_missing' using errcode='42501';
  end if;
  if p_path = any(product.image_paths) then return; end if;
  if cardinality(product.image_paths) >= 5 then raise exception 'image_limit' using errcode='23514'; end if;
  update public.unimarket_products set image_paths=array_append(image_paths,p_path) where id=p_product_id;
end;
$$;
revoke all on function public.unimarket_attach_product_image(uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.unimarket_attach_product_image(uuid,text) to authenticated;

-- Only our policies are recreated, transactionally and repeatably. No UPDATE/upsert policy.
drop policy if exists unimarket_images_read on storage.objects;
create policy unimarket_images_read on storage.objects for select to anon, authenticated
using (bucket_id='unimarket-publications' and unimarket_private.can_access_product_image(name,false));
drop policy if exists unimarket_images_insert on storage.objects;
create policy unimarket_images_insert on storage.objects for insert to authenticated
with check (bucket_id='unimarket-publications' and owner_id=auth.uid()::text and unimarket_private.can_access_product_image(name,true));
drop policy if exists unimarket_images_delete on storage.objects;
create policy unimarket_images_delete on storage.objects for delete to authenticated
using (bucket_id='unimarket-publications' and owner_id=auth.uid()::text and unimarket_private.can_access_product_image(name,true)
  and unimarket_private.can_delete_product_image(name));
grant select on storage.objects to anon;
grant select, insert, delete on storage.objects to authenticated;
commit;
```

## SQL completo: 20261204000200_product_owner_edit.sql

SHA-256: `631818db5e3d042267e0e863d2bb01c4e2177cc76361dd4ee28779e3d609e969`. Solo revisión; no ejecutado remotamente.

```sql
-- REVIEW ONLY. Not applied. Requires reviewed public_registration_storage increment.
-- Leaves T034, its hook, view and historical fixtures unchanged.
begin;
do $$
declare field text;
begin
  if to_regprocedure('unimarket_private.can_delete_product_image(text)') is null then
    raise exception 'registration_storage_dependency_missing';
  end if;
  foreach field in array array['id','owner_id','is_available','created_at','image_paths'] loop
    if has_column_privilege('authenticated','public.unimarket_products',field,'UPDATE')
       or has_column_privilege('anon','public.unimarket_products',field,'UPDATE') then
      raise exception 'protected_column_privilege_review_required';
    end if;
  end loop;
  if exists(select 1 from pg_policy where polrelid='public.unimarket_products'::regclass and polcmd in ('w','*') and polname<>'unimarket_product_update_owner') then
    raise exception 'product_update_policy_review_required';
  end if;
  if exists(select 1 from pg_policy where polrelid='public.unimarket_products'::regclass and polname='unimarket_product_update_owner'
    and (polcmd <> 'w' or not polpermissive
      or polroles is distinct from array[(select oid from pg_roles where rolname='authenticated')]
      or pg_get_expr(polqual,polrelid) is distinct from '(unimarket_private.is_demo_member() AND (owner_id = auth.uid()))'
      or pg_get_expr(polwithcheck,polrelid) is distinct from '(unimarket_private.is_demo_member() AND (owner_id = auth.uid()))')) then
    raise exception 'product_update_policy_collision';
  end if;
end;
$$;
grant update(title,description,category,price_amount,condition_description) on public.unimarket_products to authenticated;
do $$
begin
  if not exists(select 1 from pg_policy where polrelid='public.unimarket_products'::regclass and polname='unimarket_product_update_owner') then
    create policy unimarket_product_update_owner on public.unimarket_products for update to authenticated
    using (unimarket_private.is_demo_member() and owner_id=auth.uid())
    with check (unimarket_private.is_demo_member() and owner_id=auth.uid());
  end if;
end;
$$;

create or replace function public.unimarket_owner_product_images(p_product_id uuid)
returns setof text language sql stable security definer set search_path=''
as $$
  select path from public.unimarket_products p cross join lateral unnest(p.image_paths) path
  where p.id=p_product_id and p.owner_id=auth.uid() and unimarket_private.is_demo_member()
    and path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$' and split_part(path,'/',1)=p.id::text;
$$;
revoke all on function public.unimarket_owner_product_images(uuid) from public,anon,authenticated,service_role;
grant execute on function public.unimarket_owner_product_images(uuid) to authenticated;

create or replace function public.unimarket_detach_product_image(p_product_id uuid,p_path text)
returns void language plpgsql security definer set search_path=''
as $$
begin
  if not unimarket_private.is_demo_member() or p_path is null
    or p_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png)$'
    or split_part(p_path,'/',1)<>p_product_id::text then
    raise exception 'image_forbidden' using errcode='42501';
  end if;
  perform 1 from public.unimarket_products where id=p_product_id and owner_id=auth.uid() for update;
  if not found then raise exception 'image_forbidden' using errcode='42501'; end if;
  update public.unimarket_products set image_paths=array_remove(image_paths,p_path) where id=p_product_id and owner_id=auth.uid();
end;
$$;
revoke all on function public.unimarket_detach_product_image(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.unimarket_detach_product_image(uuid,text) to authenticated;
commit;
```

## Inventario exacto propuesto

- `README.md`
- `apps/api/src/modules/catalog/application/product-search.ts`
- `apps/api/src/modules/catalog/application/products.ts`
- `apps/api/src/modules/catalog/application/public-products.ts`
- `apps/api/src/modules/catalog/infrastructure/supabase-products.ts`
- `apps/api/src/modules/catalog/infrastructure/supabase-public-products.ts`
- `apps/api/src/modules/catalog/presentation/product-routes.ts`
- `apps/web/src/app/App.tsx`
- `apps/web/src/app/navigation.ts`
- `apps/web/src/features/catalog/CatalogView.tsx`
- `apps/web/src/features/catalog/OwnedProducts.tsx`
- `apps/web/src/features/catalog/OwnerImages.tsx`
- `apps/web/src/features/catalog/ProductForm.tsx`
- `apps/web/src/infrastructure/api-client.ts`
- `apps/web/src/infrastructure/publication-storage.ts`
- `apps/web/src/shared/styles.css`
- `docs/deployment/railway-prueba-inicio-2026-12-04.json`
- `docs/deployment/railway-prueba-inicio-2026-12-04.md`
- `docs/sdd/00-trazabilidad.md`
- `docs/sdd/08-inicio-productos-api.md`
- `docs/testing/evidencias/inicio-productos-2026-12-04/inicio-1280.png`
- `docs/testing/evidencias/inicio-productos-2026-12-04/inicio-390.png`
- `docs/testing/evidencias/inicio-productos-api-2026-12-04.json`
- `docs/testing/evidencias/inicio-productos-api-2026-12-04.md`
- `docs/testing/evidencias/inventario-modulos-api-2026-12-04.json`
- `docs/testing/evidencias/inventario-modulos-api-2026-12-04.md`
- `jest.config.mjs`
- `scripts/audit-api-modules.mjs`
- `specs/002-first-delivery/contracts/http.md`
- `specs/002-first-delivery/contracts/openapi.yaml`
- `specs/002-first-delivery/data-model.md`
- `specs/002-first-delivery/plan.md`
- `specs/002-first-delivery/spec.md`
- `supabase/candidates/20261204000200_product_owner_edit.sql`
- `tests/e2e/offline/first-delivery-ui.spec.ts`
- `tests/e2e/offline/home-products.spec.ts`
- `tests/e2e/offline/openapi-ui.spec.ts`
- `tests/home-products.test.mjs`
- `tests/openapi-contract.test.mjs`
- `tests/openapi-docs.test.mjs`
- `tests/product-owner-edit-sql.test.mjs`
- `tools/openapi/test_validator.py`
- `tools/openapi/validator.py`

### Cambios conservados fuera del indice

- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/acuerdo-pago.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/acceso.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/catalogo-390.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/catalogo-768.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/catalogo-desktop.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/detalle-publico.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/publicar.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/solicitud-detalle.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/solicitudes-768.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core/solicitudes-recibidas.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/notificaciones.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/p2p-pendiente-1280.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/p2p-pendiente-390.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/p2p-publico-1280.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/p2p-publico-390.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/perfil.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/servicios-1280.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/servicios-390.png`
- `docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/tutorias.png`
