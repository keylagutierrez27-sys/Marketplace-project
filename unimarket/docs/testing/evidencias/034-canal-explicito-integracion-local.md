# Canal explícito — integración real de CLI y PostgreSQL locales

Registro: 2026-12-02. Alcance autorizado: Supabase CLI **3.4.0 Linux x64** y
PostgreSQL **17.12** temporal local, contraseña y certificados sintéticos.
**T034 pendiente, 50/69; F03 failed y corrida Supabase blocked.**

## Resultado final

**`passed_local_cli_integration`, salida 0; diez casos verificados.**
[Reporte sanitizado](034-canal-explicito-integracion-local.json).

| Condición | `db query --db-url --read-only` | `db push --db-url` | Efectos |
| --- | --- | --- | --- |
| CA/certificado/hostname válidos | Salida 0; `current_user=session_user=postgres`, PostgreSQL 17.12 y TLS activo | Salida 0; tabla mínima de laboratorio e historial de una migración confirmados | Solo el push positivo cambia el esquema local esperado. |
| Contraseña incorrecta | Salida 1, password_rejected | Salida 1, password_rejected | Snapshot sin cambios. |
| CA incorrecta | Salida 1, tls_ca_or_certificate | Salida 1, tls_ca_or_certificate | Snapshot sin cambios. |
| Hostname incorrecto | Salida 1, tls_hostname | Salida 1, tls_hostname | Snapshot sin cambios. |
| Certificado vencido efectivamente servido | Salida 1, tls_expired | Salida 1, tls_expired | Snapshot sin cambios. |

La contraseña se entregó mediante **`PGPASSWORD`**, sin contraseña en URL o argv.
Ambos comandos recibieron el mismo `PGSSLMODE=verify-full` y `PGSSLROOTCERT`.
La URL del laboratorio omitió opciones TLS para comprobar el consumo efectivo de
esas variables, no la precedencia de TLS duplicado entre URL y entorno. La
contraseña incorrecta y los tres errores TLS fueron rechazados por ambos comandos.

El contador del protocolo observó dos solicitudes SSL en la consulta válida y
una en cada otro caso. **Cero inicios sin TLS/fallback observados en los diez**.
El proxy solo permite PG SSLRequest y descarta startup sin TLS; el servidor
también exige SSL y SCRAM para TCP. No se afirma que la CLI nunca reintente bajo
otras opciones o contra otros destinos; esta prueba fija un solo destino.

La migración se generó exclusivamente dentro de un directorio temporal del
laboratorio, con versión `20000101000000` y contenido:

```sql
CREATE TABLE public.explicit_channel_lab_marker (id integer PRIMARY KEY);
```

No se leyó, copió ni ejecutó SQL de `supabase/migrations` o `supabase/candidates`.
No hubo filas de negocio. El historial y la tabla pertenecen a una base efímera.

## Aislamiento, secretos y retirada

- PostgreSQL se inició en Docker local de WSL con **`--network=none`**, datos y
  TLS en tmpfs, sin puertos publicados ni volúmenes persistentes de datos.
- La CLI compartió únicamente ese namespace de red: acceso al loopback del
  laboratorio, sin ruta de red a Supabase o Internet, sin socket Docker montado.
  No se utilizaron tokens ni archivos de credenciales de usuario.
- El acceso externo de preparación se limitó a metadatos públicos de npm y al
  tarball Linux fijado, verificado con SHA-512; no se instaló en el proyecto. SHA-256 del binario:
  `51bbcf2f1ff6be9e192e65e457507e15672b2369fe91083f641a984bd7fa21a4`.
  No es el binario Windows que usa actualmente el helper.
- Certificados, CA y claves de laboratorio se generaron localmente. La
  contraseña aleatoria se pasó al cliente Docker por entorno con `-e PGPASSWORD`
  **sin valor en argv**, y a la CLI por su entorno. Durante bootstrap se configuró
  el password del rol PostgreSQL mediante stdin local capturado; no se guardó en
  SQL, archivos o argumentos. No se solicitó ninguna credencial real.
- Se comprobó en memoria ausencia del secreto generado y su codificación URL en
  argumentos, stdout/stderr y archivos que creó la CLI en su workspace. No se
  conservaron logs completos. Logs Docker desactivados; PostgreSQL no registra
  sentencias ni la sentencia asociada a errores ordinarios.
- No se promete invisibilidad del entorno/memoria frente a un administrador del
  sistema o daemon Docker; el laboratorio usa únicamente material sintético.
- Se retiraron contenedores propios por nombre y etiqueta y se verificó ausencia;
  se detuvo el proxy y se eliminaron certificados, claves, binario y workspaces
  temporales. Comprobación final: **0 contenedores etiquetados, 0 directorios
  temporales del laboratorio, 0 proxies residuales encontrados**.

El observador del certificado usa una conexión local separada sin validación
solo para comparar la huella del certificado sintético realmente servido. No
envía credenciales ni SQL y **no cambia** la política estricta del cliente CLI.

## Incidencias conservadas, sin atribuciones falsas al cliente

La primera ejecución se detuvo: el intento de sustituir el certificado mediante
reload no acreditó que PostgreSQL sirviera el vencido y su consulta fue aceptada.
Además no se confirmó la limpieza automáticamente. Se retiró por etiqueta el
único contenedor residual de ese intento y se verificó su ausencia.

La segunda incorporó comprobación de huella y se detuvo correctamente con
`server_certificate_not_active_expired`; retiró sus recursos. No se interpreta
ninguna de esas consultas aceptadas como un fallo de validación de la CLI.

Para el resultado final se inició **otra instancia tmpfs** con el certificado
vencido desde el arranque y se comparó el certificado efectivamente servido antes
de probar el cliente. Ambos comandos lo rechazaron. No se afirma haber
identificado por qué el reload anterior no cambió el certificado activo.

Las guardas de limpieza se reforzaron para inspeccionar solo la etiqueta de
propiedad, verificar ausencia mediante inventario filtrado y continuar retirando
los demás recursos propios si una comprobación falla. La causa exacta del primer
fallo de limpieza no quedó conservada; no se inventa. Un intento de recuperación
tuvo un error de sintaxis local antes de hacer operaciones; se corrigió la forma
de pasar el script y después se verificó la retirada.

## Comandos y verificación

Ejecutado desde PowerShell:

```powershell
wsl.exe -d Ubuntu -u root --exec python3 -B -m unittest discover -s /mnt/e/UniMarket/tools/explicit-db-channel -p test_integration_local.py
wsl.exe -d Ubuntu -u root --exec python3 -B /mnt/e/UniMarket/tools/explicit-db-channel/integration_local.py --fetch-cli
```

Guardas offline: **10 pruebas, salida 0**. Integración final: **salida 0**, reporte
anterior. El segundo comando sí ejecuta SQL **solo de laboratorio**; no es un
comando de diagnóstico del proyecto ni debe usarse fuera del aislamiento descrito.
No hay descarga de imágenes: PostgreSQL se usa por digest ya disponible con
`--pull=never`. No se ejecutó PostgREST, HTTP, k6 ni F01–F11.

## Lo que sigue pendiente

1. Integración y pruebas del **helper Windows** y su binario fijado: este resultado
   no acredita equivalencia entre plataformas, entrypoints o configuración.
2. El constructor offline de perfil Supabase exige otro host/puerto; el laboratorio
   ejercita directamente CLI contra localhost:6543 mediante un proxy de protocolo,
   con PostgreSQL en 5432. No ejecuta el perfil productivo ni integra el constructor
   o el helper. El namespace cerrado tampoco reproduce DNS/pooler/red de Supabase.
3. CA real, rotación, hostname y usuario efectivos; permisos del migrador y
   funcionamiento real de RLS. `postgres` aquí es administrador del laboratorio.
4. Guardas y transacciones de la candidata real, colisiones/ACL, concurrencia y
   comportamiento del motor de migraciones ante un fallo SQL. Esta prueba no
   aprueba, modifica ni aplica ninguna candidata de UniMarket.
5. Entrada oculta, historial/transcripciones y limpieza de memoria en el lanzador
   real. El secreto sintético no estuvo en argumentos o salida observados, pero
   eso no demuestra todas las rutas de error, logs internos o clientes futuros.
6. Timeout/cancelación se mantienen cubiertos con dobles; no se provocaron con la
   CLI real en esta integración. No se habilitan diagnóstico o aplicación reales.

Diseño aún pendiente de revisión. Helper, migraciones de UniMarket, manifiesto,
checkpoint, lock y estado de tareas permanecen intactos.
