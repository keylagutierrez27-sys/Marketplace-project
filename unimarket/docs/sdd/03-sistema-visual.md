# Sistema visual de referencia de UniMarket

Fecha: 24 de noviembre de 2026. Fuente observada: [prototipo-unimarket.png](../referencias/prototipo-unimarket.png), imagen completa de 1487 × 1058 píxeles. Contexto funcional: [Propuesta v4.1.1](../../UniMarket_Propuesta_v4_1_1.pdf). Esta es una referencia de diseño para UniMarket, no evidencia de pantallas implementadas ni un catálogo real.

## Identidad y paleta observadas

La interfaz utiliza granate oscuro como color principal y dorado como acento. El encabezado, los títulos, textos destacados, iconos y botones inferiores de las tarjetas son granates; el dorado aparece en parte de la marca, la llamada a publicar, el botón de búsqueda, el indicador de navegación activa, precios y estrellas. Fondos blancos y crema cálido dan contraste y separan contenido de la fotografía del campus.

| Rol visual | Observación | Aproximación para conversación de diseño |
| --- | --- | --- |
| Principal | Granate profundo en encabezado y acciones de tarjeta. | Cercano a `#570F14`. |
| Acento | Dorado cálido en acciones principales y señalizadores. | Cercano a `#E9B436`. |
| Fondo | Blanco cálido/crema muy claro en catálogo. | Cercano a `#F8F5F0`. |
| Superficie | Tarjetas y buscador casi blancos. | Cercano a `#FFFCF9`. |
| Resalte de precio | Amarillo pálido detrás del importe y unidad. | Cercano a `#F8D880`. |
| Separadores | Gris beige suave y sombras discretas. | Cercano a `#E6DDD5`. |

Los hexadecimales son aproximaciones descriptivas, no tokens exactos extraídos de un archivo de diseño ni valores aprobados. Hay degradados, transparencias y variaciones por fotografía. La imagen no proporciona una especificación cromática ni permite acreditar contraste accesible.

## Composición y jerarquía

El encabezado horizontal oscuro presenta la marca a la izquierda, separador vertical, navegación central y perfil con avatar/desplegable más acción dorada «Publicar» a la derecha. La marca distingue «Uni» claro de «Market» dorado. El elemento activo «Inicio» usa peso mayor y subrayado dorado; los demás enlaces mantienen texto claro.

La portada contiene una fotografía del campus con superposición granate a la izquierda y dorada hacia la derecha. El titular grande y pesado domina la zona; destaca «UNSCH» en dorado. Debajo hay texto de apoyo claro, buscador ancho con lupa y botón «Buscar», y cuatro accesos con iconos y superficies claras: Libros, Materiales, Tutorías y Diseño.

La sección «Publicaciones recientes» comienza con una marca vertical dorada y título granate grande; «Ver todas» aparece alineado a la derecha. El catálogo ocupa una cuadrícula de cuatro columnas. Márgenes amplios, separaciones regulares y alineación de tarjetas hacen legible la página.

Se observa una tipografía sans serif de aspecto redondeado, con títulos y precios de peso fuerte y metadatos menores. La familia tipográfica y los tamaños exactos no pueden determinarse con certeza a partir del raster. Los nombres de estudiantes se destacan más que la escuela profesional; el precio resalta antes que los datos del oferente.

## Tarjetas y presentación del catálogo

Cada tarjeta tiene esquinas redondeadas, superficie casi blanca, sombra suave y una imagen rectangular superior recortada al ancho. Debajo aparecen título multilínea, precio destacado, unidad cuando corresponde, identidad del oferente con avatar circular, escuela profesional, estrella con valoración y número entre paréntesis. Un separador fino organiza identidad y reputación. La base contiene un botón granate ancho «Ver publicación» con texto claro.

El conjunto muestra productos y servicios en una misma presentación, con unidades como «por hora» y «por diseño» en los ejemplos. Eso orienta la jerarquía para precios y unidades, pero no define tarifas, catálogo de categorías ni reglas comerciales. El significado exacto del número entre paréntesis debe validarse; la imagen por sí sola no acredita que sean ventas o valoraciones verificadas. Las reglas reales de reputación siguen RF-41/RF-42 y RN-13.

Los controles de búsqueda y accesos tienen contornos suaves y esquinas redondeadas, con iconos granates de trazo simple: lupa, libro, lápiz, birrete, paleta, suma y flechas. No se puede identificar con certeza la biblioteca de iconos.

## Navegación observada y límites de inferencia

Se ven Inicio, Productos, Servicios y Tutorías; acceso de perfil, Publicar, búsqueda, atajos de categoría, Ver todas y Ver publicación. Son señales de navegación, no evidencia de rutas, menús desplegados ni interacción funcional. Tutorías es una entrada visible; no implica un servicio backend independiente ni un módulo adicional a los ocho de la propuesta.

La captura solo muestra una vista de escritorio. No muestra formularios, estados vacíos, errores, carga, foco, navegación por teclado ni vista móvil. No permite afirmar comportamiento al pasar el cursor, paginación, menús o persistencia de filtros. La web adaptable, etiquetas claras y teclado siguen siendo exigencias AC-05/ESC-09; sus variantes deberán diseñarse y verificarse después. No se inventan puntos de quiebre ni tamaños obligatorios.

## Contenido ilustrativo y fuentes de autoridad

Los títulos de libros, separatas, tutorías y diseño, los precios S/ 60.00, S/ 15.00, S/ 25.00 y S/ 30.00, nombres, fotografías, escuelas, valoraciones y publicaciones visibles son **datos ilustrativos**. No se convierten en requisitos, usuarios reales, precios aprobados, anuncios iniciales ni categorías obligatorias. Tampoco se infiere permiso de uso de imágenes ni afiliación institucional formal. Las reglas y campos funcionales proceden del PDF; la imagen guía su presentación.

La paleta azul, verde y crema y las cajas rectangulares que §5.2 del PDF atribuye a sus diagramas describen esos diagramas técnicos. Para la interfaz se registra la referencia granate/dorada, fondos claros y tarjetas redondeadas solicitada a partir del prototipo.

## Relación con la arquitectura

La referencia visual se aplica al frontend React + TypeScript + Vite. Se conserva un backend único Node.js + Express + TypeScript como monolito modular con ocho módulos y arquitectura limpia: presentación, aplicación, dominio e infraestructura; dominio independiente de Express y Supabase. Supabase Auth, PostgreSQL y Storage son infraestructura prevista. La navegación visible no define microservicios ni despliegues separados. Véase [arquitectura](../architecture/00-arquitectura.md).

La interfaz futura deberá mostrar por separado acuerdo, pago y entrega, y restringir comprobantes y accesos de tutoría conforme a la propuesta. Esas pantallas no están observadas en esta imagen; su diseño queda pendiente y no se afirma que el prototipo las resuelva.
