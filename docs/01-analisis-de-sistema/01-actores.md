# 01 - Actores del Sistema (UniMarket)

En este documento se definen los actores que interactúan con el sistema **UniMarket**, especificando su rol, objetivos y nivel de participación dentro de la plataforma de marketplace universitario.

---


## 1.1 Actores del Sistema

| Actor | Tipo |
| :--- | :--- |
| **Estudiante Comprador** | Busca publicaciones, envía solicitudes, acepta condiciones, paga fuera de UniMarket, reporta el pago, confirma la recepción del producto o servicio, reserva tutorías, valora al proveedor y reporta incidencias. | 
| **Estudiante Proveedor** | Publica productos o servicios (como vendedor o prestador), responde solicitudes, propone y acepta condiciones, registra sus datos de pago como receptor y confirma la recepción del dinero, informa el cumplimiento y valora al comprador. También puede actuar como Tutor: publica y actualiza horarios, confirma reservas tras recibir el pago, registra el lugar o enlace de la sesión y gestiona reprogramaciones. | 
| **Administrador** | Secundario, operativo | Credenciales con permisos elevados (RBAC) + doble factor (2FA). | Supervisar, moderar y mantener el marketplace. | Gestionar usuarios y roles; suspender cuentas fraudulentas o ficticias; moderar publicaciones; ver reportes estadísticos; atender incidencias; auditar logs y exportar reportes en Excel; administrar las salas de estudio reservables. |

> **Nota:** Una misma cuenta puede actuar como Comprador en una operación y como Proveedor en otra; no existen cuentas distintas para comprar y vender. El administrador puede suspender cualquiera de los dos roles.

---

## 1.2 Sistemas y Componentes Externos (`@software` / Infraestructura)

| Componente | Integración con UniMarket |
| :--- | :--- |
| **Autenticación institucional (Supabase Auth)** | Verificación de correo y validación de identidad de sesión; el dominio institucional exacto debe confirmarse | 
| **Supabase PostgreSQL** | Persistencia y transacciones coordinadas de acuerdos, pagos y reservas. |
| **Supabase Storage** |  Fotografías del catálogo con acceso controlado y comprobantes o evidencias privados. |
| **Servicio de correo** |  Verificación, recuperación y avisos con acceso al detalle autenticado |
| **Cloudflare y alojamiento** | DNS y entrega HTTPS; Vercel para frontend y Render para backend, sujetos a configuración 
y presupuesto. | 
| **Meet u otra plataforma** |  El tutor crea o programa la reunión fuera de UniMarket y registra su enlace. Sin integración 
para crear reuniones. |
| **Yape, Plin o banco** |  Uso directo por participantes. No existe comunicación por API desde UniMarket. |