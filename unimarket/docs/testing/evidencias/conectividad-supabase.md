# Evidencia — comprobación Auth de Supabase

Fecha: 25 de noviembre de 2026. Alcance: comando de conectividad de solo lectura,
sin migraciones, escrituras ni claves secretas. Estado actual: Auth comprobado;
PostgreSQL y Storage no verificados. El historial de la versión inicial se
conserva debajo, identificado como sustituido por esta corrección.
La decisión vigente mantiene web/API en laptop y servicios Supabase en el proyecto
dedicado de desarrollo; esta tarea no cambia esa topología ni amplía P1.

## Corrección vigente: cargador compartido y resultado real

Causa encontrada: el comprobador reemplazaba la selección del cargador por
UNIMARKET_ENV_SOURCE=process. Por eso ignoraba el `.env` raíz aunque Vite/API
ya disponían de un mecanismo de carga elegido. package.json invocaba el script
correcto y `.env.example` declaraba los nombres esperados; el fallo estaba en
la imposición del modo process.

Se elimina esa imposición y se reutiliza readSupabaseConfiguration con su
comportamiento normal: `.env` raíz por defecto, precedencia de terminal y modo
process opcional. No se modifica el cargador compartido, la plantilla ni las
claves. La ruta sigue anclada al módulo de configuración, no al directorio de
la terminal. No se carga el literal `!.env.example` ni variantes de `.env`.

La ejecución expresamente solicitada utilizó el cargador del proyecto de manera
interna; no se abrió ni inspeccionó el contenido privado mediante herramientas
de lectura, no se modificaron los archivos privados y no se imprimieron valores.
Los mensajes de configuración inválida solo identifican nombres, sin contenido.

**Comando ejecutado:** `npm run check:supabase`.

**Resultado:** conectividad Auth correcta, endpoint accesible y clave publicable
aceptada; código 0. PostgreSQL y Storage no verificados. Una sola consulta GET
de salud, sin migraciones, tablas, sesiones ni operaciones de escritura.

`npm run verify` aprobó 23 pruebas, tipos y build web/API. Dos pruebas nuevas
comprueban carga de un `.env` temporal con valores sintéticos, precedencia de
terminal, variables vacías y selección de la ruta raíz con un lector simulado.
Las pruebas previas y la CI fuerzan modo process donde corresponde; nunca usan
el `.env` real ni conectan Supabase durante la verificación automatizada.

README y diseño técnico reflejan la corrección; el estado de conectividad se
actualiza en decisiones pendientes. No se cambian RF/HU/CA, prioridades, conexión
SQL, dependencias ni Cloudflare DNS/CDN. El éxito Auth no acredita acceso a datos,
RLS, Storage, identidad institucional ni implementación de funciones comerciales.

## Historial: implementación inicial, sustituida por la corrección anterior

Los apartados siguientes describen exclusivamente el estado inicial anterior.
Su limitación a variables de proceso y su conectividad pendiente ya no describen
el comportamiento vigente ni el resultado de la última ejecución.

### Cambios iniciales

- `scripts/check-supabase.mjs`: comprobación real GET /auth/v1/health con apikey,
  timeout, redirecciones desactivadas y mensajes saneados.
- `package.json`: check:supabase ejecuta el comprobador; el chequeo TOML histórico
  se conserva bajo check:supabase:config. Añade pruebas de conectividad.
- `scripts/verify.mjs`: mantiene el chequeo offline; nunca invoca el comando real
  con las variables sintéticas ni las credenciales heredadas en CI.
- `tests/supabase-connectivity.test.mjs`: éxito, variables ausentes/vacías, claves
  no publicables, destinos ajenos, errores HTTP, red, timeout, redirección y JSON
  inválido; CLI sin variables. Todas las respuestas remotas se simulan.
- README, guía Supabase y diseño/decisiones SDD actualizados para distinguir
  configuración offline, prueba de Auth y conexión comercial todavía pendiente.

No se instalan dependencias ni se cambian claves. El comando fuerza modo process
aunque UNIMARKET_ENV_SOURCE indique file: no abre `.env`, sus variantes ni el
archivo literal `!.env.example`. No usa SDK, JWT heredados o DATABASE_URL.

### Ejecución inicial

Comando ejecutado: `npm run check:supabase`.

Resultado observado: **Faltan variables requeridas: SUPABASE_URL,
SUPABASE_PUBLISHABLE_KEY.** Npm terminó con código 1; el script asigna código 2
a errores de configuración. No se envió ninguna petición, porque faltaba
configuración en el proceso. No se leyó el `.env` existente para obtenerla.

Estado: **comprobador implementado; conectividad real pendiente de verificar**.
No se registra éxito ni rechazo remoto de una clave que no llegó a enviarse.

### Pruebas iniciales

Resultado: `npm run verify` terminó correctamente, con **21 pruebas aprobadas**
(14 existentes y siete nuevas), tipos web/API y compilación de ambas aplicaciones.
La revisión de arquitectura conserva ocho módulos y 32 capas. No se realizó una
consulta real durante estas verificaciones.

`npm run verify` utiliza fixtures sintéticos, realiza revisión de arquitectura,
validación TOML offline, tipos, pruebas y compilación. Las siete pruebas nuevas
de conectividad simulan fetch; no acceden a Supabase. Incluyen el rechazo previo
de claves secretas y hosts ajenos, no reenvío ante redirección y ausencia de
valores privados en mensajes. Las pruebas de configuración existentes mantienen
su lector temporal sintético, sin leer los archivos prohibidos del repositorio.

No se imprimen URL, cabecera apikey, cuerpo remoto ni detalles de excepciones que
puedan contener datos privados. El éxito exige HTTP 200 con JSON de salud que
incluya versión; un HTML o JSON inesperado no se informa como éxito.

### Pendientes identificados inicialmente

El equipo debe confirmar privadamente el proyecto dedicado de desarrollo y
proporcionar SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY al entorno del proceso mediante
su mecanismo privado de inyección, sin imprimir ni pegar valores en el historial
compartido. Luego ejecutar `npm run check:supabase` desde esa terminal. No hace
falta abrir o modificar los archivos prohibidos para que el comando opere.

No se admite un dominio personalizado en este comprobador inicial. Un resultado
positivo no prueba PostgreSQL, Storage, permisos RLS, sesiones, matrícula ni
pertenencia al proyecto correcto. Las migraciones siguen sujetas a revisión;
Cloudflare DNS/CDN continúa pendiente de dominio y despliegue.

Fuente técnica: [Supabase, API keys](https://supabase.com/docs/guides/getting-started/api-keys),
que recomienda /auth/v1/health para comprobar una clave publicable.
