# Adaptadores web pendientes

Aquí se ubicarán el cliente HTTP de la API y el adaptador de identidad de Supabase.
T02 no conectó Supabase. La preparación posterior añade configuración pública
tipada y validación de arranque en Vite; todavía no crea un cliente ni autentica.
El cargador de Vite solo expone las dos variables VITE_SUPABASE autorizadas.
El frontend no escribirá directamente en tablas de negocio ni recibirá secretos de servicio.
