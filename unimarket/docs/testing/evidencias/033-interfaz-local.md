# T033 — navegación, estilo y accesibilidad local

2026-11-26. Depende de T032 completa. Se reutilizó Vite ya activo en loopback
5173, sin iniciarlo/pararlo ni consultar configuración privada. test:ui:running
abre un navegador de prueba separado; todas las llamadas Auth/API se interceptan
y el resto del tráfico externo se aborta. No acredita integración remota.

Se conservan granate/dorado, tarjetas redondeadas, fondos claros y tres destinos
reales: catálogo, crear y solicitudes. Se añadió salto a contenido por teclado y
foco al primer campo inválido. Labels, aria-describedby/invalid, foco CSS visible,
estado textual y navegación actual identificada sin depender solo del color.

Comandos: tsc web --noEmit correcto; PLAYWRIGHT_CHANNEL=msedge seguido de
npm run test:ui:running: salida 0, 9/9 pruebas, incluyendo T033 y regresión UI.
T033 recorre teclado/Enter, salto/foco en main, errores asociados y navegación
a 1280×800/390×844 sin desbordamiento horizontal. Las capturas sintéticas
test-results/t033-1280.png y t033-390.png se inspeccionaron: muestran navegación
y error seguro textual de solicitudes, sin credenciales. No es certificación WCAG
ni cumplimiento remoto de ESC-09/T039. No se incorpora contenido del prototipo.
T033 completa en alcance local. Sin SQL, secretos ni servicios externos.
