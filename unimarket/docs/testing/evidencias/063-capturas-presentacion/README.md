# UniMarket — material local para presentación

Estas capturas proceden del **frontend Vite compilado** y ejecutado en Edge local,
con API pública interceptada y un producto sintético. No son un despliegue ni
evidencia de Auth, PostgreSQL o RLS reales. Los campos de acceso están vacíos.

| Vista | Escritorio, viewport 1280×800 | Móvil, viewport 390×844 |
| --- | --- | --- |
| Catálogo | [Abrir captura](desktop-catalogo.png) | [Abrir captura](movil-catalogo.png) |
| Detalle | [Abrir captura](desktop-detalle.png) | [Abrir captura](movil-detalle.png) |

Las imágenes son de página completa; su altura puede superar la del viewport.
[Índice y SHA-256 de cada PNG](index.json). Se revisaron visualmente las cuatro.

Guion breve sugerido, todavía **no ensayado con el equipo**:

1. Mostrar el catálogo en escritorio: paleta granate/dorada, jerarquía y tarjetas.
2. Mostrar móvil: disposición adaptable y ausencia de desbordamiento horizontal.
3. Abrir el detalle: descripción, precio ilustrativo y condición del producto.
4. Señalar que el visitante puede consultar, pero debe tener cuenta habilitada
   para comprar; en estas capturas no se inicia sesión ni se envían solicitudes.
5. Explicar el límite: UI real y build real, datos/API simulados. T034 y RLS siguen
   pendientes; aceptación no equivale a pago ni venta confirmada.

El precio y la publicación de las imágenes son datos ilustrativos, no requisitos
nuevos. Este material complementa `npm run demo:sprint2:visible`; no certifica una
presentación humana ni el recorrido completo con Supabase.

No editar ni reemplazar PNG o index.json para conservar la evidencia. El modo de
captura rechaza un directorio ya existente, por lo que una segunda ejecución no
sobrescribe estas imágenes. El smoke sin --capture puede seguir utilizándose.
