# Laboratorio de política TLS

Pruebas independientes del diseño de conexión de UniMarket. No implementan el
helper, protocolo PostgreSQL ni Supabase CLI. No necesitan Docker, instalaciones,
credenciales o conexión a Supabase.

Requisitos existentes: Node.js, PowerShell 7/.NET para generar certificados y
Python para la inspección estática. Desde la raíz:

```powershell
node --test --test-reporter=spec tools/tls-policy-lab/policy.test.mjs
python tools/tls-policy-lab/inspect_cli_static.py
```

## Qué se ejecuta

El primer comando genera dos CA sintéticas y certificados de servidor válidos y
caducados mediante .NET, sin modificar el almacén de certificados. Guarda solo
material sintético en un directorio temporal exclusivo, eliminado al terminar
normalmente por el hook de cierre. Una terminación forzada del proceso podría
dejar ese material sintético temporal; no contiene credenciales de UniMarket.
El generador recibe únicamente variables operativas permitidas del sistema, no
credenciales del entorno. No lee archivos `.env`.

Cada servidor escucha en `127.0.0.1` y un puerto efímero. El cliente conecta a esa
IP, usando SNI/hostname sintético `tls-lab.invalid` o `wrong.invalid`; no resuelve
esos nombres por DNS. No envía SQL, peticiones HTTP, contraseñas ni datos de
aplicación. Se cierran sockets y servidores al finalizar cada caso.

| Caso | Resultado requerido |
| --- | --- |
| CA confiable + nombre correcto | TLS aceptado y autorizado. |
| CA incorrecta | Rechazo de cadena; un intento/conexión observado. |
| Certificado vencido | Rechazo por caducidad; un intento/conexión observado. |
| Hostname incorrecto | Rechazo por nombre; un intento/conexión observado. |
| Endpoint que responde texto plano | TLS rechazado, sin reconectar sin TLS. |
| Control CA-only + hostname incorrecto | TLS aceptado: muestra la diferencia entre políticas. |
| Control CA-only + CA incorrecta | TLS rechazado. |

Los casos rechazados no reintentan con otra CA, nombre, endpoint o configuración
menos estricta; verifican un intento y una conexión en el servidor. Este resultado
solo describe **este harness**, cuyo código no tiene fallback. No garantiza la
política de reintentos del driver PostgreSQL o de la CLI. La ausencia de datos de
aplicación no es prueba del canal de contraseña: no hay contraseña en estas pruebas.

## Inspección estática separada

`inspect_cli_static.py` lee exclusivamente el manifiesto de versión y el binario
instalado en rutas fijas, comprueba versión 3.4.0/hash y busca fragmentos conocidos.
No importa ni ejecuta código del binario, no invoca la CLI y no lee configuración
de usuario, credenciales ni variables de conexión. Emite booleanos de patrones,
versión y hash; se detiene si cambia el artefacto esperado.

Los patrones encontrados no equivalen a pruebas de comportamiento de la CLI.
No se extraen/evalúan sus funciones para fingir ejecución del cliente. Su salida
mantiene `commonPolicyDemonstrated=false` y `safePasswordChannelDemonstrated=false`.
El hash fijado protege esta inspección concreta; una actualización requiere
revisar los patrones, no aceptar automáticamente otro binario.

Resultados y límites: [evidencia](../../docs/testing/evidencias/034-tls-policy-local.md).
F03 failed, corrida blocked y T034 pendiente; no se altera ninguno de esos estados.
