# M03 Servicios y tutorías

RF-14 a RF-21. Horarios, reservas y accesos privados. No confirma reservas sin pago recibido y disponibilidad.

T02 solo prepara las cuatro capas. No hay entidades, casos de uso, repositorios
ni rutas comerciales implementados. Los contratos previstos en el SDD todavía
deben concretar sus firmas; public.ts no expone una funcionalidad simulada.

Presentación llama a aplicación; aplicación utiliza dominio y puertos propios.
Infraestructura implementa esos puertos. Dominio no depende de Express/Supabase.
Entre módulos solo se admiten contratos públicos; no se comparten repositorios.
