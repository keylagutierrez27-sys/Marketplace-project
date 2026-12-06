# Investigación local 003

- Decisión: mantener monolito/capas y reutilizar código de 002. La inspección previa encontró múltiples pantallas solo sintéticas; código visual no acredita backend.
- Decisión: autoridad del usuario actual permite cambios no destructivos en Desarrollo confirmado. Variables operativas ausentes en el proceso; no leer .env ni tomar credenciales del navegador.
- Regla RF17/18: conservar dinero recibido si confirmación de reserva encuentra solapamiento; no revertir el hecho financiero ni inventar reserva confirmada.
- Regla RF24–30: misma versión aceptada por ambos; pago/entrega separados; cierre condicionado.
- Regla RF41: una valoración por autor/acuerdo completado, contraparte derivada.
- DP pendientes: sin plazos/penalizaciones/reembolsos automáticos; cambios económicos exigen condiciones nuevas y política.
- Alternativas rechazadas: convertir local-market en base de datos, usar service_role comercial, bucket público general, fake reviews/slots, reusar T034 o sustituir JWT previo de D.
- Logo: conservar fuente PNG RGBA exacta; conversión local a tamaños/ICO, sin generación creativa ni fondos de capturas.

## Revisión estática de consistencia previa a cierre local

- 22 tareas, dependencias inexistentes 0 y ciclos 0, comprobados recorriendo su grafo. 54 filas únicas de RF en traceability.md, sin eliminar HU/CA originales.
- El alcance completo contiene reglas aún abiertas DP-02–09; no se interpretan como autorización para multas/plazos, purga ni cierre automático. Esas acciones específicas quedan bloqueadas, no todo el trabajo local.
- La aceptación de cada tarea persistente requiere Desarrollo real. La preparación local no satisface T321 ni T322. No usar estado de T034 histórico como evidencia del nuevo incremento.
- La versión de migración en historial no prueba su hash; una candidata requiere comparación exacta independiente.
- Gap actual de diseño: ofertas/acuerdos/recibos/reservas/admin aún requieren contratos/campos/SQL detallados, además de implementación. No están listos para una aplicación remota por figurar en el plan.
- Gap de herramienta: hay CLI specify y scripts reales, no comandos de terminal speckit-*; las guías del agente organizan el flujo. No se instalaron herramientas. No se registraron extensiones/hook al inicio.
