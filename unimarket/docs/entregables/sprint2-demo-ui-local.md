# Sprint 2 — demo manual de interfaz, sin Supabase

## Ampliación posterior del recorrido local

La [matriz ampliada de 54 RF/HU/CA](../testing/ui-sprint2-matriz-ampliada.md) y
su [evidencia](../testing/evidencias/ui-sprint2-ampliacion-2026-12-03.md) reemplazan
el recorte de ventanas de la guía anterior para esta demo local. Usa el mismo
comando, sin Supabase:

```powershell
node scripts/demo-ui-local.mjs --serve
```

Abre `http://127.0.0.1:5180/#/inicio` y comprueba la banda de simulación.

1. Explora Productos/Servicios/Tutorías; prueba búsqueda/filtros y una oferta por
   cotizar. El catálogo y sus detalles son públicos.
2. En tutoría selecciona horario, solicita, entra como comprador y comprueba que
   vuelves a la misma sesión. Confirma el envío explícitamente.
3. Entra como vendedor, revisa Recibidas y acepta continuar. Mis acuerdos permite
   redactar condiciones, monto y plazo; cada participante acepta la misma versión.
4. El receptor puede guardar datos de pago sintéticos en Mis acuerdos. Comprador
   registra un pago externo; vendedor observa con motivo o confirma recepción.
   Una aclaración conserva reportes anteriores. No uses dinero ni archivos reales.
5. Vendedor informa cumplimiento; comprador confirma recepción. Solo entonces,
   si también hay acuerdo aceptado y dinero recibido, se habilita valoración.
   Revisa notificaciones propias. Para tutorías, reserva y acceso se habilitan
   solo tras pago confirmado y disponibilidad; no por adjuntar un comprobante.
6. Prueba Mi perfil, Mis publicaciones y publicar servicio/tutoría. Puedes pausar
   una oferta propia y reactivarla, conservar varios horarios y previsualizar
   imágenes sintéticas. No hay Storage real.
7. Registro/verificación/recuperación funcionan solo con @demo.invalid: el código
   aparece en la propia UI de laboratorio, se copia a Verificar cuenta y no se
   envía por correo. No implica matrícula o dominio institucional aprobados.

Las cuentas precargadas y contraseña pública de ejemplo siguen siendo las de
abajo. Recargar borra todos los cambios y cuentas creadas en memoria. Cancelación,
devolución, cambios económicos y administración conservan sus brechas de política
e integración. El recorrido original siguiente se conserva como antecedente.

2026-12-03. Evidencia: [UI local](../testing/evidencias/ui-sprint2-2026-12-03.md).
Pantallas y trazabilidad: [mapa](../testing/ui-sprint2-pantallas.md).
No modifica la demo automatizada anterior ni las mediciones históricas de k6.

1. Abre PowerShell en `E:\UniMarket` y ejecuta:

   ```powershell
   node scripts/demo-ui-local.mjs --check
   node scripts/demo-ui-local.mjs --serve
   ```

2. Abre `http://127.0.0.1:5180`. Comprueba la banda «Demostración local».
   Esta interfaz usa acceso, productos y solicitudes **sintéticos en memoria**.
   No inicia API, Worker, Supabase ni lee .env. No usar dev:web/dev:api para este
   recorrido. Mantén abierta la terminal; Ctrl+C termina esta demo.
3. Explora el catálogo sin iniciar sesión. Abre «Calculadora de estudio» y
   pulsa «Iniciar sesión para solicitar». La pantalla explica el retorno.
4. Despliega «Cuentas sintéticas de esta demo». Entra como
   `comprador@demo.invalid`, contraseña pública de demo `demo-local`.
   No uses credenciales reales. Se vuelve al mismo producto; aún no hay envío.
5. Pulsa «Enviar solicitud», luego «Ver mi solicitud». Muestra estado pendiente,
   referencia y aviso sintético. «Mis solicitudes» muestra enviadas y recibidas.
6. Cierra sesión. Entra como `vendedor@demo.invalid` con la misma contraseña
   pública de demo. Abre «Mis solicitudes» → «Recibidas». Acepta una para
   continuar y rechaza otra. Consulta su detalle/refresca; no se confirma venta,
   pago ni reserva. No recargues la pestaña entre cuentas: borraría el escenario.
7. Pulsa «Publicar». Completa título, descripción, categoría, precio y
   conservación. Prueba `1.231` (rechazado), luego `1.230` (admitido como `1.23`).
   La vista previa no publica. Publica explícitamente y reconsulta lo guardado.
8. Si deseas mostrar denegación, cierra sesión y entra como
   `deshabilitado@demo.invalid` / `demo-local`. No habilita acciones privadas.
9. Reduce la ventana: tarjetas y formularios se apilan. Tab navega y muestra
   foco; el primer enlace salta al contenido. Recargar reinicia datos y sesión.

No se simulan como terminadas ventanas de registro, perfil, servicios/tutorías,
reserva, pagos/comprobantes, acuerdos, reputación o notificaciones. Los 47 RF
posteriores siguen trazados. Supabase/RLS/T034, CI real y despliegue conservan
sus pendientes; el contador de tareas permanece **52/69**.

## Recorrido actualizado: cierre de brechas

[Evidencia y límites](../testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03.md).
El antecedente anterior describe una versión previa: las ventanas ampliadas sí
existen ahora como simulación local; ninguna se declara integrada por ello.

1. Ejecuta el mismo comando local de esta guía y abre /#/inicio. Comprueba la
   banda de simulación. Busca CALCULO: coincide con Cálculo; busca también una
   palabra de descripción. Aplica categoría, limpia solo búsqueda y luego todos
   los filtros; prueba una consulta sin coincidencias.
2. Como visitante, pulsa Publicar: accede con cuenta de demo y vuelve al
   formulario, sin publicación automática. Selecciona imágenes sintéticas PNG/JPEG,
   retira una, completa datos y confirma publicar. Catálogo y detalle muestran la
   foto restante. La regla 5 MiB es técnica de demo, DP-08 sigue pendiente.
3. Para P2P, sigue solicitud → decisión → acuerdo y aceptación de ambos. El
   vendedor configura Yape, Plin o Transferencia en Mis acuerdos, con titular y
   destino explícitamente ficticios. No uses cuentas financieras ni dinero real.
4. Comprador abre el acuerdo: lee medio/instrucciones, adjunta un comprobante
   sintético y registra el reporte. Queda pendiente; no equivale a transferencia.
   Vendedor observa con motivo; comprador aclara y vendedor responde manualmente.
   Historial conserva ambas notas y fechas.
5. Cierra sesión y vuelve al catálogo/detalle: no deben aparecer destino ni
   comprobante privado. Repite navegación a ancho móvil; recargar borra la demo.

RLS, Storage, correo, pagos externos reales y persistencia de estos recorridos
no se verifican aquí. T034 y los 52/69 se conservan.
