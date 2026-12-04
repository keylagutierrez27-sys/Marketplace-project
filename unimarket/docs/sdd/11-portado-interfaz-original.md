# Portado de la interfaz original del ZIP — 2026-12-04

Fuente: `C:/Users/Hp/Downloads/unimarket-unsch.zip`, SHA-256 `3c4e9160220be53d1b7b5299890cb2f0ef6887808344ffd63aa7d6af56093a2f`. Proyecto receptor: `E:/Marketplace-project-publication/unimarket`, rama `principal`, base `c6c8cc4`. Se conserva el trabajo local previo; este diff no se presenta como aislado de él.

Esta revisión sustituye el enfoque visual de SDD10: se portan JSX, composición y clases originales, en lugar de aproximarlos solo con CSS. No se copia el backend Express/SQLite, semillas, transporte `/api/listings`, sesión demo ni restricciones de correo del ZIP.

| Componente original | Portado / conexión actual |
|---|---|
| Navbar | `apps/web/src/ui/ported/Navbar.tsx` + `NavigationBridge.tsx`; rutas y sesión actuales |
| CatalogView / ListingCard | mismos nombres en `ui/ported`; `catalog-port.ts` consume API, Storage o simulador ya existente según el modo |
| ListingDetailView | `ListingDetailFrame.tsx`, `SlotsSelector.tsx`; ProductDetail/OfferDetail conservan lectura, galería e intención |
| PublishWizardView | `features/catalog/PublishLayout.tsx`; ProductForm/OfferEditor mantienen validación, borrador, pasos y envío explícito |
| AuthView | `AuthLayout.tsx`; AccessView/PublicAccountFlow conservan Auth y retorno actuales |
| AccountDashboard | ProfileFrame, OwnPublicationsFrame, RequestsFrame, AgreementsFrame, NotificationsFrame y PaymentSettingsFrame; controladores existentes |
| PaymentRegisterView | PaymentRegisterFrame y PaymentReport; reutiliza PaymentPanel, sin procesamiento de dinero |
| SddPortalView | portado con fuentes y pendientes del repositorio; excluye métricas inventadas y benchmark del ZIP |

## Presentación y recursos

Tailwind 4.3.3 y plugin Vite 4.3.3, Lucide React 0.546.0. Tipografías locales DM Sans 5.3.0, Plus Jakarta Sans 5.3.0 y JetBrains Mono 5.3.0, con licencias OFL. Seis JPEG del ZIP conservan sus bytes en `apps/web/public/reference-unimarket`. No se solicitan fuentes ni imágenes a un CDN. Las fotografías de referencia no sustituyen imágenes reales de productos ni identidades de usuarios.

La capa `ui/ported` solo presenta modelos de vista. No crea un segundo cliente Supabase ni sesión. Los importes existentes conservan exactitud decimal. Se preservan filtros/paginación actuales; ordenación visual limitada a la página y categoría única según contrato se explican en pantalla. Valoraciones, perfiles o imágenes desconocidas se muestran como ausentes, sin cinco estrellas ni personas ficticias.

## Reglas conservadas y límites

- Inicio, catálogos y detalles son públicos. Publicar, solicitar o reservar exige acceso habilitado. El retorno conserva destino, borrador y sesión elegida; nunca envía automáticamente.
- Registro real conserva cualquier correo válido, confirmación, recuperación y sesión existentes. La demo sintética se rotula y mantiene sus propias identidades de prueba.
- Productos y edición usan API actual; las imágenes usan validación JPEG/JFIF/PNG y Storage actual. Vista previa no acredita subida. Los fallos parciales no muestran éxito ni recrean el producto.
- Servicios, tutorías, perfil, acuerdos, notificaciones y P2P sin contrato remoto conservan diseño y explican integración pendiente. La demo local reutiliza su lógica previa, no las semillas del ZIP. No se afirma disponibilidad, reseñas, reserva ni pago reales.
- Reportar un pago no confirma dinero ni reserva. Cierre, aceptación de condiciones y decisiones mantienen sus guardas anteriores.
- Backend, SQL, RLS, variables y T034 no se modifican. No se acredita integración real por estas pruebas.

## Verificación

Resultados y lista completa del árbol revisado: `docs/testing/evidencias/portado-interfaz-original-2026-12-04.md` y `.json`. No se cambian estados de tareas. SDD09/10 y la evidencia de adaptación previa se conservan como historia.
