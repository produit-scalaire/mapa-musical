# Mapa musical de la lengua española

Mapa de América Latina y España con canciones ubicadas en el lugar de origen de sus artistas. Es una página estática, sin compilación.

- **Sumar canciones:** agrega una línea en `datos/canciones.js`. El formato está explicado al inicio del archivo.
- **Cambiar la favorita de un artista:** intercambia su línea en `CANCIONES` con la que quieras de `OTRAS`, en el mismo archivo.
- **Enlaces a Spotify, Apple Music y Deezer:** están en `datos/enlaces.js`. Si una canción no tiene enlace, su botón abre la búsqueda de esa plataforma.
- **Años:** el último dato de cada canción es el año de su primer lanzamiento con ese artista. El control de años se ajusta solo al más antiguo y al más reciente.
- **Artistas de otros países:** van en el mapita del mundo. En su lugar pon `isla: "mundo"` y el código numérico ISO del país en `iso` (Italia `"380"`, Guinea Ecuatorial `"226"`, Filipinas `"608"`), que lo resalta.
- **Idioma:** es un dato aparte del género. Si la canción no está en español, escribe su lengua después del año. Su punto lleva un borde de cuentas y aparece en el filtro de idioma "Indígenas".
- **Géneros:** se definen en `datos/canciones.js`. Los que no tienen canciones salen atenuados.
- **Publicar:** en GitHub, Settings → Pages → Deploy from a branch → `main`, carpeta `/ (root)`.
- **Probar en tu computador:** `npx http-server .` y abre la dirección que indique. Si abres `index.html` con doble clic, YouTube no reproduce los videos.

Contornos: Natural Earth. Librerías: D3 y topojson-client. Tipografías: Sansita Swashed y Archivo (Omnibus-Type, licencia OFL).
