# Evidencia — MVP acotado y migración candidata

Fecha: 25 de noviembre de 2026. Se revisaron requisitos/trazabilidad, alcance,
plan, decisiones, arquitectura, sistema visual y código/configuración actuales.
La preparación se limita al plan, especificación y SQL/vista previa; no implementa
el recorrido comercial ni aplica cambios a Supabase.

## Recorte y estado real

Se priorizan RF-03, RF-06, RF-07, RF-10, RF-22, RF-23 y RF-32, con coberturas
parciales explícitas en [alcance](../../sdd/01-alcance-mvp.md). Los otros 47 RF y
las partes fuera del recorrido se difieren sin eliminarlos ni cambiar sus CA.
El [plan](../../sdd/04-plan-implementacion.md) sustituye 48 horas-persona/tres días
por una estimación de 24 si dos personas siguen disponibles ocho horas por día.
No se afirma disponibilidad confirmada ni fecha de entrega inventada.

El código todavía solo tiene esqueleto/configuración y salud técnica; login,
productos, solicitudes y decisión en UI/API están pendientes. Una prueba SQL
aislada no se registra como RF/CA comercial completado. Aceptar solicitud es
continuar, no acuerdo aceptado ni venta/pago completado.

## Archivos de esta etapa

| Archivo | Cambio |
| --- | --- |
| docs/sdd/01-alcance-mvp.md | Nuevo recorte, siete RF núcleo y 47 diferidos, coberturas parciales. |
| docs/sdd/04-plan-implementacion.md | Secuencia R01-R06, 24 horas-persona propuestas, pruebas y puerta de autorización. |
| docs/sdd/00-trazabilidad.md | Nota de prioridad vigente; matriz/identificadores originales intactos. |
| docs/sdd/02-decisiones-pendientes.md | Distingue autorización de preparar/revisar de la aplicación remota prohibida. |
| docs/architecture/01-diseno-tecnico.md | Referencia al recorte vigente y modelo mínimo. |
| docs/architecture/02-datos-mvp.md | Tablas, campos, RLS/grants, invariantes, permisos y límites. |
| supabase/migrations/20261125000100_product_purchase_requests.sql | Una migración candidata: membresía, productos y solicitudes; RLS, índices, grants por columna y triggers. |
| supabase/migrations/README.md, supabase/README.md | Estado preparado/no aplicado y separación del artefacto histórico T02. |
| scripts/preview-mvp.mjs | Vista previa exclusivamente --dry-run, destino explícito y workspace temporal sin archivos privados. |
| scripts/check-supabase.py | Valida inventario de una SQL candidata, sin afirmar que no existe SQL como en T02. |
| tests/mvp-migration.test.mjs | Ejecución real del SQL en PostgreSQL efímero y pruebas de RLS/privilegios. |
| tests/mvp-dry-run.test.mjs | Guardas de CLI, variables y único comando remoto con --dry-run. |
| package.json, package-lock.json | Scripts de prueba/preview; PGlite 0.6.0 solo como devDependency de pruebas locales. |
| README.md | Referencias al plan vigente, datos y comando de vista previa. |

## Pruebas ejecutadas

`npm run verify`: **correcto, 27 pruebas aprobadas**, tipos y build web/API.
Arquitectura conserva ocho módulos y 32 capas. La instalación de la dependencia
de pruebas se hizo sin scripts de instalación. No se instaló Supabase CLI/Docker.

SQL ejecutado solamente en PGlite, PostgreSQL efímero en memoria, con roles
anon/authenticated y auth.uid simulados. Los usuarios son UUID sintéticos, sin
nombres, correos ni credenciales reales. Se verificaron:

- Producto creado por A con propietario derivado, lectura disponible por B;
  anónimo y usuario no habilitado/deshabilitado sin acceso comercial.
- Campos obligatorios/precio válidos; propietario no sustituible; UPDATE/DELETE
  de producto y escritura de imágenes no concedidos; lista de habilitación no
  modificable por authenticated.
- Autocompra rechazada, comprador/vendedor derivados, solicitud pending sin
  decisión inicial falsificable e idempotencia por comprador/clave.
- A/B leen su solicitud y C no; B/C no deciden; A acepta/rechaza una pendiente.
  No se cambian participantes ni se reescribe una decisión final; no hay DELETE.
- Solicitud histórica sigue visible a participantes habilitados aunque producto
  se oculte; usuario deshabilitado pierde acceso y oferente deshabilitado deja de
  aparecer en catálogo.

Estas pruebas validan SQL y reglas en el motor aislado. No acreditan JWT real,
PostgREST, RLS en Supabase ni integración API/UI. La prueba de guardas del dry-run
usa ejecución CLI simulada; no debe confundirse con el intento real siguiente.

## Resultado del intento de dry-run remoto

Comando ejecutado: `npm run preview:mvp`, repetido fuera del sandbox para descartar
una restricción de generación de procesos.

Resultado: **Dry-run remoto bloqueado: Supabase CLI no está disponible. No se
conectó ni aplicó SQL.** Npm terminó con código 1; el script asigna 2 al bloqueo.

**La vista previa contra el proyecto de desarrollo NO se completó.** No se reporta
como validación remota ni éxito. No se instaló/vinculó CLI ni se conectó a otro
proyecto para suplirlo. Antes de repetir se necesita CLI v3 revisada y credenciales
operativas del proceso para el proyecto dedicado; no se buscaron en archivos.
Una comprobación posterior de presencia, sin mostrar valores, confirmó que
SUPABASE_PROJECT_ID, SUPABASE_ACCESS_TOKEN y SUPABASE_DB_PASSWORD tampoco están
disponibles en el proceso. Instalar solo la CLI no resolvería ese segundo bloqueo;
no se añadieron credenciales operativas a plantillas o código.

El helper copia solo TOML no secreto y SQL candidato a un directorio temporal;
reubica home/cwd de CLI allí para evitar descubrimiento del `.env` real. Única
operación remota prevista: db push --dry-run con --remote explícito y sin --yes,
semillas ni comandos link/reset. Su salida se resume, sin imprimir tokens,
contraseña, referencia real del proyecto ni logs remotos. Dry-run enumera lo que
aplicaría; no ejecuta ni valida el SQL/RLS en el destino.

## Pendientes de seguridad y siguiente puerta

1. Confirmar proyecto dedicado y acceso operativo de CLI sin exponer credenciales
   ni usar producción/otro curso; completar dry-run real sin aplicar SQL.
2. Revisar tablas/nombres existentes y propietario de funciones SECURITY DEFINER,
   search_path, grants mínimos y esquema privado fuera de la API expuesta.
3. Confirmar catálogo solo para usuarios sintéticos habilitados, quién administra
   la lista y cómo se preparan cuentas Auth sin datos personales. Esta tarea no
   creó ni habilitó cuentas remotas.
4. Revisar campos, categoría textual e idempotencia; imágenes/Storage y catálogo
   público continúan diferidos. Retención y políticas DP-01 a DP-10 siguen abiertas.
5. Obtener autorización **antes** de aplicar la migración remota. Luego serán
   necesarias pruebas reales con JWT de cada actor y API/UI, sin bypass de RLS.

No se abrió, leyó, imprimió ni modificó `.env` o `!.env.example`. No se ejecutó el
comprobador Auth que carga `.env`; verify fuerza configuración sintética. No hay
datos personales reales, migraciones remotas aplicadas ni funciones comerciales
declaradas terminadas. Cloudflare DNS/CDN permanece documentado y pendiente de
dominio/despliegue; caché T05 y carga k6 quedan diferidas para este plazo.
