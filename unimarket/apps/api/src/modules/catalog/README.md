# M02 Publicaciones y catálogo

RF-07 a RF-13. Ofertas, categorías, imágenes, búsqueda y filtros. Gestión administrativa mediante contrato público de M08.

T02 solo prepara las cuatro capas. No hay entidades, casos de uso, repositorios
ni rutas comerciales implementados. Los contratos previstos en el SDD todavía
deben concretar sus firmas; public.ts no expone una funcionalidad simulada.

Presentación llama a aplicación; aplicación utiliza dominio y puertos propios.
Infraestructura implementa esos puertos. Dominio no depende de Express/Supabase.
Entre módulos solo se admiten contratos públicos; no se comparten repositorios.
