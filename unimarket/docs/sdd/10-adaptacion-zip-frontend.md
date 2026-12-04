> Nota posterior: esta es la adaptación previa, conservada como evidencia histórica. El portado de JSX, Tailwind y componentes originales se documenta en `docs/sdd/11-portado-interfaz-original.md` y `docs/testing/evidencias/portado-interfaz-original-2026-12-04.md`. Las capturas de las rutas compartidas son regeneradas por la regresión actual; no son una instantánea inmutable de esta ejecución anterior.

# Adaptación frontend al ZIP — 04/12/2026

Referencia visual y de componentes: `unimarket-unsch.zip`, aportado por la usuaria. Se inspeccionaron sus tipos, App, Navbar, ListingCard, catálogo, detalle, asistente, autenticación, panel, P2P y recursos. El ZIP también contiene backend/seed: no se ejecutaron ni incorporaron. Se conservan la rama `principal`, los cambios locales previos y el commit base `c6c8cc4`.

## Decisión de integración

El frontend vigente usa React/TypeScript/Vite y CSS, sin Tailwind ni lucide. Se adapta el diseño al CSS existente con una capa `apps/web/src/shared/zip-design.css`; no se cambian manifiestos ni se añaden dependencias. Paleta: guinda #6B1222, oscuro #520C19, dorado #E3B03B, crema #F9F6F1, arena #F2ECE3, tinta #2D161A. Se declaran las familias de referencia con fallback de sistema: el ZIP no aporta archivos de fuentes y no se realizan descargas de Google Fonts.

Se copian únicamente las seis imágenes a `apps/web/public/reference-unimarket/`. El campus se usa como recurso decorativo. Las fotos de ofertas de referencia solo se usan en la demo y se rotulan «Imagen ilustrativa · demo»; no se asignan como imágenes de productos reales ni se finge su subida. Los productos de API siguen usando sus rutas/Blob de Storage o el placeholder existente.

No se copian: inicio automático por `/api/auth/demo`, cliente `src/lib/api.ts`, endpoints `/api/listings`, tipos de servidor del ZIP, seed, SQLite, valores predeterminados de estrellas, enlaces ficticios de comprobantes, restricciones de correo institucional, ni guardado ficticio de presets de imagen. La política sigue siendo cualquier correo válido y confirmación de correo mediante el cliente Auth existente.

| Pantallas | Componentes actuales adaptados | Datos y controles conservados | Límite |
|---|---|---|---|
| Inicio y catálogo | CampusHero, CatalogView, Home, Explorer | Búsqueda/filtros vía `api.products` en modo real; filtro local separado para demo; carga/error/vacío/paginación conservados. | No hay catálogo real de tutorías/servicios. Se muestra la brecha, no ofertas sintéticas como reales. |
| Detalles | ProductDetail/StorageImages, OfferDetail | Galería con selección, lectura Storage existente y object URLs; selector de sesión; acceso conserva intención y exige confirmación posterior. | Fotos/reseñas/disponibilidad de tutorías son demo; no se amplía la proyección pública ni se inventan calificaciones. |
| Publicar/editar | ProductForm, OfferEditor, PublishLayout, LocalImagePicker | Detalles → fotos → revisión; validación, volver, borrador por cuenta en la pestaña; JPEG/JFIF, retiro y preview; API/Storage originales. | Borrador no persistente; éxito parcial se informa sin duplicar el registro. Ofertas de servicio/tutoría solo en memoria. |
| Acceso/registro/recuperación | AccessView y PublicAccountFlow con estilos nuevos | Auth público y confirmación, sesión/recuperación existentes; no segundo cliente ni dominio obligatorio UNSCH. | Validación real de proveedor sigue pendiente; pruebas locales interceptadas. |
| Perfil y publicaciones propias | ProfileView/OwnedProducts/OwnPublications, AccountNavigation/Menu | Foto propia seleccionada, enlaces existentes, rutas protegidas y edición autorizada. | Perfil ampliado permanece sintético cuando no existe contrato real. |
| Solicitudes y acuerdos | RequestsView, RequestDetail, ExtendedRequests, Agreements, AgreementDetail | Estados y decisiones existentes; conteos de la lista; acuerdo/pago/entrega separados. | No se cierran T034/RLS ni aceptación remota. |
| Configuración y reporte P2P | PaymentSettings reutilizado en acuerdos; PaymentPanel existente | Datos ficticios, preview, medio acordado y reporte/revisión manual en demo. | No procesa ni verifica dinero; no se inventa QR persistido. Pago/reporte no confirma reserva automáticamente. |
| Notificaciones | Notifications y estilos de panel | Avisos de eventos existentes de la demo y marcado como leído. | No se crean avisos/reputación falsos ni se afirma entrega de correo. |
| Portal SDD | `/sdd`, SddPortal | Guía de fuentes locales, ocho actividades y lista de 16 puntos sin inventar métricas. | No es panel remoto ni declaración de cumplimiento; no ejecuta tareas. |

## Seguridad y alcance

Se añade `/configuracion-pagos` como ruta frontend privada y `/sdd` pública. Se conservan todas las rutas anteriores. El área personal se convierte en sidebar en escritorio y navegación compacta en móvil. El menú de cuenta se cierra al seleccionar destino, al pulsar Escape o fuera; Escape devuelve el foco. Se conservan skip-link, etiquetas, foco de error y controles por teclado. La galería de Storage reutiliza el lector existente: no añade transporte, credenciales ni exposición de rutas privadas.

No se cambian backend, variables, Supabase, SQL/candidatas, RLS, manifiestos de paquetes ni archivos de T034. No se realizan conexiones remotas, migraciones, despliegues, commit ni push. Las pruebas son locales/sintéticas y no acreditan integración real, RLS ni cierre de tareas.

## Verificación

Resultados exactos, inventario de recursos/archivos y capturas: `../testing/evidencias/interfaz-zip-2026-12-04.md` y `.json`. La regresión conserva los recorridos anteriores; se añade un smoke agrupado para escritorio/móvil, menú, P2P y portal, y se amplía el caso de producto para la galería conectada al doble de Storage. No hay una E2E por captura.
