# Evidencia — preparación de variables Supabase de desarrollo

Fecha: 24 de noviembre de 2026. Alcance autorizado: preparar carga y validación
de variables tras T02, sin implementar autenticación, permisos comerciales ni
acceso a base de datos. Referencias: [decisión de entorno](../../sdd/02-decisiones-pendientes.md),
[diseño técnico](../../architecture/01-diseno-tecnico.md) y [plan](../../sdd/04-plan-implementacion.md).

## Cambios de esta etapa

| Archivo | Cambio |
| --- | --- |
| `.env.example` | Plantilla raíz con exactamente las cuatro variables autorizadas y valores vacíos. |
| `.gitignore` | Excepción solo para la plantilla raíz; `.env`, variantes y literal `!.env.example` continúan ignorados. |
| `README.md` | Laptop para web/API, Supabase dedicado de desarrollo en la nube; carga, validación, pruebas y pasos manuales. |
| `config/environment.mjs`, `config/environment.d.mts` | Cargador selectivo sin efectos al importar, tipos, precedencia del proceso y validación con errores sin valores. |
| `apps/web/vite.config.ts` | Validación al iniciar Vite y exposición explícita de solo dos variables públicas; carga automática desactivada. |
| `apps/web/src/infrastructure/supabase-configuration.ts`, `apps/web/src/environment.d.ts` | Acceso tipado a configuración pública, sin cliente ni petición remota. |
| `apps/web/src/infrastructure/README.md` | Delimita preparación de configuración frente a integración pendiente. |
| `apps/api/src/composition/server.ts` | Valida configuración backend antes de escuchar, sin crear cliente Supabase. |
| `scripts/verify.mjs`, `package.json` | Verificación con variables sintéticas y modo process; incorpora pruebas de entorno. |
| `tests/environment.test.mjs`, `tests/fixtures/environment.mjs` | Casos de validación, carga sintética, aislamiento web/backend, arranque API, plantilla y Git. |
| `.github/workflows/ci.yml` | Incluye `config/` junto a artefactos compilados; usa la verificación sintética sin credenciales. |
| `supabase/README.md` | Aclara que el artefacto local T02 no representa el entorno remoto decidido. |
| Diseño técnico, decisiones pendientes y plan SDD | Registra alcance de preparación, límites y evidencia sin alterar RF/HU/CA ni las 14 tareas. |

No se modifican dependencias ni lockfile y no se instala ningún paquete.
La evidencia T02 es histórica: su ausencia de carga de archivos describía aquel
esqueleto; esta etapa introduce carga normal futura y un modo de prueba sin archivos.

## Comportamiento preparado

- Frontend: VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY.
- Backend: SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY.
- En ejecución normal se usa el `.env` raíz; valores de proceso tienen precedencia.
  No se cargan variantes por modo ni se modifica `process.env`.
- Con `UNIMARKET_ENV_SOURCE=process` no se lee ningún archivo. `npm run verify`
  fija siempre ese modo y sustituye las cuatro variables por datos sintéticos.
- Faltantes y valores vacíos producen error con nombres; URL inválida o clave
  con prefijo privilegiado se rechazan sin mostrar valores. La validación no
  acredita que URL/clave correspondan a un proyecto real ni al proyecto correcto.
- Vite mantiene `envDir: false` y `envPrefix: []`; solo define las dos propiedades
  públicas autorizadas. La API no se conecta a Supabase al validar.

## Verificaciones

Entorno: Node 24, npm 11 y Python 3.13, dependencias existentes del esqueleto.

| Verificación | Resultado |
| --- | --- |
| `npm run verify` | Arquitectura, TOML local, tipos, pruebas y build web/API correctos usando únicamente configuración sintética. |
| Pruebas técnicas | 14 aprobadas: cuatro del esqueleto y diez de entorno. |
| Cada variable ausente/vacía | Error claro por nombre para ambos destinos, sin valores. |
| Lector y precedencia | Archivo temporal sintético fuera del repositorio y dobles de lector; modo process no invoca lector. |
| Vite real | Resolución con configuración sintética; valida faltantes y no expone backend ni prefijos ajenos. |
| Entrada real de API | Proceso sin variable requerida termina antes de escuchar; error sin contenido de configuración. |
| Plantilla/Git | Exactamente cuatro asignaciones vacías; plantilla raíz no ignorada; ambos archivos privados y variantes ignorados. |
| `git diff --check` | Sin errores de whitespace; advertencias locales de conversión LF/CRLF. |

No se abrió, leyó, imprimió ni modificó el `.env` del repositorio ni el archivo
literal `!.env.example`. No se ejecutó dev/build con la configuración privada:
la verificación fuerza modo process y los lectores de archivo se probaron solo
con contenido sintético. No se imprimen claves reales ni se registra el proyecto
real en evidencias. Los errores de lectura se sanitizan antes de propagarlos.

## Pendientes manuales y límites

El equipo debe verificar privadamente que URL y clave publicable pertenecen al
proyecto Supabase dedicado de desarrollo de UniMarket, sin usar producción ni otro
curso. Debe completar las cuatro variables en su entorno privado, manteniendo
el mismo proyecto en ambos destinos y sin sobrescribir otros valores existentes,
y reiniciar web/API cuando decida probar el arranque configurado. No debe pegar
valores en Git, terminal compartida, capturas o documentación.

No se añade DATABASE_URL; método SQL y revisión previa de migraciones siguen
pendientes. No hay SDK, cliente, sesión real, prueba de conectividad, migraciones,
modificaciones de base ni selección remota ejecutadas. No se acredita cumplimiento
de RF-03/RF-06 o CA-03/CA-06. P1 general permanece pendiente de aprobación.
Cloudflare DNS/CDN continúa documentado, con configuración real pendiente de
dominio y despliegue; CDN y T05 siguen siendo distintos.

Para reproducir sin archivos privados: `npm run verify`. La CI está actualizada,
pero no se acredita ejecución en GitHub. Una integración posterior deberá validar
identidad del proyecto, acceso y permisos por separado, sin aplicar migraciones
antes de su revisión.
