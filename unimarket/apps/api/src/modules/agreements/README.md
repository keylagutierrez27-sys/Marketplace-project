# M04 Acuerdos y operaciones

RF-22 a RF-32. Solicitudes, versiones, aceptaciones y entrega. No confirma recepción bancaria.

T02 solo prepara las cuatro capas. No hay entidades, casos de uso, repositorios
ni rutas comerciales implementados. Los contratos previstos en el SDD todavía
deben concretar sus firmas; public.ts no expone una funcionalidad simulada.

Presentación llama a aplicación; aplicación utiliza dominio y puertos propios.
Infraestructura implementa esos puertos. Dominio no depende de Express/Supabase.
Entre módulos solo se admiten contratos públicos; no se comparten repositorios.
