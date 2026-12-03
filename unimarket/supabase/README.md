# Supabase local: preparación T02

Este archivo describe el artefacto local histórico de T02, no el entorno inicial
elegido después: frontend/API en la laptop y Auth/PostgreSQL/Storage en un proyecto
Supabase dedicado de desarrollo en la nube. Preparar variables no acredita conexión.
Véanse [README actual](../README.md) y [diseño técnico](../docs/architecture/01-diseno-tecnico.md).

`config.toml` solo describe puertos y servicios locales, PostgreSQL 17 y registro desactivado.
No contiene credenciales ni un identificador de proyecto alojado. `unimarket-local`
identifica únicamente el entorno local; no es un enlace a Supabase remoto.

`npm run check:supabase:config` valida esta configuración sin ejecutar Supabase CLI, leer
archivos de entorno, iniciar Docker ni conectarse a una base de datos.

Antes de iniciar servicios se necesitan Docker y una versión compatible de Supabase
CLI, revisar su configuración y autorizar ese trabajo. No se ejecutan comandos de
link, push, pull o reset remoto. La conexión a Auth/Storage/PostgreSQL y los clientes
SDK pertenecen a las tareas siguientes; no hay adaptadores simulando conexión real.

El recorte posterior de día y medio incorpora una migración candidata en
[migrations/README.md](migrations/README.md), probada solo en PostgreSQL efímero
local. No fue aplicada a Supabase; el intento de dry-run quedó bloqueado por
ausencia de CLI. No se informa base remota migrada ni políticas remotas verificadas.
DP-01 y DP-07/08/09 siguen abiertas; no se fija dominio institucional, retención,
tamaño/tipo de comprobantes, duración de enlaces ni proveedor de correo.
