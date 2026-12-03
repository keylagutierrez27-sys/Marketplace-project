# T034/F03 — alternativa local mediante db-pre-request

> **Versión histórica amplia**, hash 5278dfee… y resultados de esa versión.
> La candidata del mismo archivo se acotó posteriormente por solicitud expresa;
> su hash actual y la composición que preserva un hook previo están en
> [la revisión acotada](034-f03-prerequest-acotado.md). No usar esta huella histórica
> como identificación del SQL actual ni trasladar sus denegaciones globales al nuevo alcance.

Fecha: 2026-12-02. Solo laboratorio PostgreSQL **17.12** y PostgREST **12.2.3**,
imágenes por los digests existentes, Docker local y red interna, sin pull.
**F03 failed, corrida Supabase blocked y T034 pendiente, 50/69.**

## Resultado y candidata independiente

Alternativa **demostrada localmente**: ejecutar un hook PostgREST db-pre-request
que lanza 42501 antes de planificar escrituras anónimas. La petición canónica
POST/PATCH/DELETE pasa de 500/55000 a **401/42501**, sin cambiar el estado existente.
La coincidencia del mensaje fijo del hook confirma su ejecución; a diferencia
de la candidata de trigger anterior, aquí sí se ejecutó la función como anon.

[Nueva candidata](../../../supabase/candidates/20261202000100_anonymous_data_api_prerequest_guard.sql),
fuera de supabase/migrations, **propuesta y no aprobada para aplicación remota**.
SHA-256 del archivo exacto aplicado exclusivamente al laboratorio:

```text
5278dfee0715dbb5049c62d253ec44911acee6f32e94c2cce4c8b6ecdcd7fb92
```

No reemplaza la candidata anterior ni la migración activa. Instalarla **no activa
el hook**: requiere una configuración separada de PostgREST. No se incluyeron
ALTER ROLE ni comandos de configuración del proyecto remoto en el SQL.

## Qué hace y qué permisos necesita

- Crea un esquema separado `unimarket_http_guard` y una función sin argumentos,
  SECURITY INVOKER y search_path vacío. No lee ni modifica tablas de negocio.
- Propone que anon solo use GET/HEAD/OPTIONS en Data API; rechaza otros métodos
  con 42501. La comprobación por método evita depender de cómo se codifique la URL.
- Concede únicamente USAGE del esquema nuevo y EXECUTE de esa función a anon y
  authenticated. Revoca accesos por defecto de PUBLIC y roles nombrados. No
  concede INSERT/UPDATE/DELETE/TRIGGER ni CREATE del esquema a esos consumidores.
- No altera la vista, sus siete campos, filtros, propietario, ACL, RLS, tablas
  base, membresías o rol lector. No cambia privilegios predeterminados globales.
- El instalador requiere CREATE en la base y USAGE de plpgsql, además de ser
  postgres según el precheck; **no necesita TRIGGER sobre la vista**. Si carece
  de esa autoridad no se propone concedérsela automáticamente.

La política propuesta es **más amplia que una sola vista**: deniega también
POST anónimo a RPC de lectura de Data API. No se presenta como política nueva ya
aprobada. El recorrido actual solo publica consulta anónima de catálogo y exige
cuenta/habilitación para los demás procesos, pero esta decisión de configuración
global debe revisarse expresamente, especialmente si existen RPC anónimos.
Para authenticated, el hook retorna sin aplicar esa restricción; no habilita
escrituras y las ACL/RLS existentes siguen decidiendo. No corrige por sí mismo
los códigos de error de escrituras autenticadas sobre una vista no actualizable.

## Prueba y resultados

[Reporte sanitizado](034-f03-alternativa-prerequest.json).

| Variante | POST anónimo | PATCH anónimo | DELETE anónimo | Datos |
| --- | --- | --- | --- | --- |
| Sin hook | 500 / 55000 | 500 / 55000 | 500 / 55000 | 4 miembros, 4 productos, 3 solicitudes; sin cambios. |
| Con hook | 401 / 42501 | 401 / 42501 | 401 / 42501 | Mismo estado completo y conteos 4/4/3. |

Controles adicionales:

- GET 200: dos productos visibles, siete campos exactos y filtros de disponibilidad
  y propietario habilitado conservados. HEAD 200.
- Lectura anónima de las tres tablas base: 401/42501, sin exponer filas.
- POST con ruta codificada: 401/42501 por el hook. PUT de control: 401/42501.
- Ruta con barra final: 404 del router, sin ejecución del hook; **no se contabiliza
  como 401/403 ni como validación del hook**, y no altera los tres casos canónicos.
- RPC de lectura sintético con JWT authenticated: 200/true; control acotado de
  continuidad, no evidencia de todos los procesos comerciales del proyecto.
- El hook del esquema nuevo no está expuesto como RPC público: 404 en el control
  autenticado y API local configurada solo con esquema public.
- SQL directo como anon sigue devolviendo **55000**: la vista no se convirtió en
  modificable. Esta alternativa actúa en PostgREST, no cambia el comportamiento
  del rewriter PostgreSQL ni sustituye las ACL/RLS.
- Instalación del archivo exacto como **login postgres ordinario, no superusuario**,
  salida 0. TRIGGER=false antes/después, MEMBER=true/USAGE=false/SET=false
  conservados, sin nuevas concesiones de TRIGGER.
- Metadatos existentes, definición/opciones de vista, propietarios existentes,
  ACL efectivas, RLS/políticas, membresías y datos comparados sin cambios.
- Función nueva propiedad del creador postgres, SECURITY INVOKER, search_path vacío;
  anon sin CREATE sobre el esquema ni DML sobre la vista.

El bootstrap del fixture prepara los roles/propietarios originales y datos
sintéticos **antes de tomar la línea base**. Otorga CREATE de la base al postgres
ordinario para modelar la capacidad de crear esquemas reportada anteriormente;
no es un permiso nuevo propuesto para Supabase. También prepara membresía del
autenticador y una RPC de lectura sintética para el control authenticated. Nada
de eso se modifica durante la instalación o pruebas de la candidata. No se usa
SET ROLE para instalar: la conexión de instalación se autentica como postgres.

Comandos ejecutados:

```powershell
wsl.exe -d Ubuntu -u root --exec python3 -B -m unittest discover -s /mnt/e/UniMarket/tools/f03-lab -p test_prerequest_alternative.py
wsl.exe -d Ubuntu -u root --exec python3 -B /mnt/e/UniMarket/tools/f03-lab/validate_prerequest_alternative.py
```

**Seis pruebas offline pasaron**; ejecución local final
`passed_local_prerequest_alternative`, **salida 0**, recursos retirados.
Inventario local posterior: **0 contenedores y 0 redes etiquetados del laboratorio**.
No Supabase CLI, claves reales, .env, llamadas remotas o datos personales.

Incidencias conservadas: el primer intento no alcanzó los casos porque el URI del
fixture usaba un alias pg que no estaba definido; se corrigió solo el ejecutor para
usar el nombre del contenedor. El segundo comprobó los tres 401, pero una aserción
auxiliar exigía incorrectamente 401 a la ruta inexistente con barra final (404).
Se corrigió el criterio del control auxiliar, manteniendo obligatorios 401/42501
y mensaje del hook en POST/PATCH/DELETE canónicos. La candidata SQL no cambió.
Ambos intentos retiraron sus recursos. No se transformaron esos fallos en casos
F03 remotos aprobados. El campo de versión PostgREST del reporte se completó
después; la verificación del binario ya se ejecutaba antes de cada ensayo.

## Bloqueos antes de considerar Supabase

1. Aprobar la política global de métodos para anon y las concesiones únicamente
   de USAGE/EXECUTE en el esquema nuevo; revisar consumidores y RPC existentes.
2. Identificar autoridad real de creación de esquema/función y de **configuración
   de db-pre-request**. No se infiere de CREATEROLE ni de ser postgres. El control
   de Docker del laboratorio no acredita acceso administrativo a PostgREST alojado.
3. Inspeccionar el hook actual y la configuración efectiva del proveedor antes de
   modificar nada. **No sobrescribir otro pre-request de seguridad**; si existe,
   diseñar y revisar una composición que preserve sus comprobaciones. Esta
   candidata no lo compone automáticamente.
4. Confirmar que el esquema nuevo no se exponga por Data API, versiones reales,
   privilegios heredados/defaults y roles API que deberán ejecutar el hook.
   Solo se concedió ejecución a anon/authenticated; otros roles y mantenimiento
   del proveedor necesitan revisar compatibilidad, sin otorgar DML.
5. Validación/autorización separada del archivo exacto y de la activación; luego,
   solo si se autoriza, comprobar comportamiento en el proyecto de desarrollo.
   El laboratorio no demuestra equivalencia con el gateway/versión de Supabase.

Si no existe control autorizado para configurar db-pre-request, **la alternativa
queda bloqueada**. No se identificó una corrección SQL autónoma sobre la vista
actual usando solo CREATE de esquema/función: reglas, reemplazo de vista o triggers
necesitan autoridad adicional sobre ella. Un filtro en Express/Workers no corrige
las peticiones directas a Data API que prueba F03.

No se aplicó nada remotamente, no se reanudó ni limpió la corrida conservada y no
se marcaron tareas completas. Candidata anterior de hash 4c0a32f… y migración
activa de hash 1d799830… reconfirmadas intactas.
