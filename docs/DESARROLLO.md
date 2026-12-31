# CineMood · Guía técnica (web)

Qué ver según tu estado de ánimo: recomendaciones, tu lista, especiales y tráilers. Además, permite ver
las fuentes de vídeo de tus addons en el reproductor integrado o en VLC.

Web: https://ferrerasdorado.github.io/cinemood/

Es una aplicación web (PWA) sin paso de compilación: HTML, CSS y JavaScript que el navegador carga tal cual.
Funciona en el móvil (se puede instalar en la pantalla de inicio) y en el ordenador.

## Estructura

```
index.html            Pantallas de la app (solo HTML) y dos scripts mínimos de arranque (tema y modo TV,
                      en línea para que no se vea un parpadeo de colores al abrir)
css/                  Estilos, en el orden en que se aplican
  app.css             Base de toda la app
  editorial.css       Rediseño editorial, cabecera fija, menú inferior y modo oscuro
  fuentes-nas.css     Hoja «Ver», addons y vídeos
  acceso.css          Pantalla de entrada
  componentes.css     Avisos, diálogos, foco con teclado y ajustes comunes (ficha, Mi lista, Tú, Acerca de)
js/                   Lógica, un archivo por apartado (nucleo, dialogos, accesibilidad, navegacion,
                      descubre, ficha, fuentes, reproductor, subtitulos, cuenta…). Se cargan
                      como scripts clásicos y comparten el ámbito global.
  app.js              Lo único que se ejecuta al cargar, en orden. Se carga después de los demás,
                      así todas las funciones ya existen cuando arranca.
sw.js                 Service worker: abre la app al instante y avisa cuando hay versión nueva
supabase/             SQL de las tablas (ejecutar en el SQL Editor de Supabase)
pruebas/e2e.js        Prueba automática de «Ver» y el reproductor en móvil y escritorio
herramientas/         versionar.py: pone la huella (?v=) a css/, js/ y datos en index.html, bingo.html y fiesta.html
```

Después de cambiar cualquier archivo de `css/`, `js/`, `datos/`, `bingo/` o `fiesta/`, ejecuta
`python herramientas/versionar.py` antes de subirlo. Así los móviles descargan la versión nueva en lugar de usar la
guardada. Es el único script de versionar: la huella se calcula con los saltos de línea normalizados (LF), así que solo
cambia la de los archivos que han cambiado, en Windows y en Linux (`.gitattributes` guarda todo con LF).
Pone la huella a:

- los `js/` y `css/` de `index.html`, `bingo.html` y `fiesta.html`;
- los datos que los scripts piden con huella fija (`datos/viaje.json?v=…` en `js/viaje.js`, etc.);
- `data-v` de `bingo.html` y `fiesta.html`, una huella de todos los `.json` de `bingo/` y `fiesta/`, que `js/bingo.js` y
  `js/fiesta.js` añaden al pedirlos.

Las pruebas de huellas (`node --test pruebas/`) fallan si se olvida.

## Ver y elegir fuente

En la ficha de una película o serie:

- **▶ Ver** pregunta a tus addons por fuentes de ese título:
  - Filtros rápidos de **idioma** y **calidad**, búsqueda por nombre, orden (**Recomendado**: primero lo que
    el debrid tiene listo, luego en español —castellano antes que latino— y buena calidad) y «Más filtros».
  - Se muestran **20 resultados** y «Mostrar más». Cada tarjeta lleva etiquetas (⚡ Al instante, 1080p, HDR,
    tamaño, semillas, idioma, «Temporada completa»…), el nombre del torrent y **un botón principal**:
    **Reproducir** (reproductor integrado, con hls.js y mpegts.js).
  - El resto de acciones va en **«⋯»**: Abrir en VLC, Copiar enlace y Descargar.
  - **¿Se ve aquí?** Un navegador no reproduce cualquier archivo (Safari no abre MKV; ninguno descodifica audio
    DTS ni TrueHD; HEVC y AC-3 dependen del equipo). Del nombre del archivo se sacan contenedor y códecs y se
    pregunta al navegador (`canPlayType`): las compatibles llevan «▶ Se ve aquí» y van primero; las demás,
    «Mejor en VLC», con VLC como botón principal. Hay un chip para ver solo las que se ven aquí.
  - Si una fuente no arranca en 12 s, o se ve sin sonido, el reproductor lo dice y ofrece **«Probar otra que se
    ve aquí»**, «Abrir en VLC» o seguir esperando.

El reproductor integrado tiene **Subtítulos** (de tus addons de subtítulos, primero en español) y
**Abrir en VLC** debajo del vídeo.

### Cómo se distingue un capítulo de un pack

Los addons ponen el nombre del torrent en la primera línea y, si es un pack, el archivo del capítulo en la
segunda. Con eso se clasifica cada torrent (`_fteTipoTorrent` en `js/fuentes.js`):

| Nombre del torrent | Tipo |
|---|---|
| `Breaking.Bad.S01E01.Pilot.1080p…`, `…1x01…` | un capítulo |
| `Breaking.Bad.S01.1080p…`, `Season 1`, `1ª Temporada Completa`, `S01E01-07` | temporada entera |
| `Breaking Bad Complete S01-S05…`, `Seasons 1-5`, `1ª a 5ª Temporada` | serie entera |

### Accesibilidad y detalles de interfaz

- Se puede hacer zoom; en iPhone los campos de texto van a 16 px para que Safari no amplíe solo.
- Todo lo que se pulsa funciona con teclado y lector de pantalla (`js/accesibilidad.js`); foco visible.
- Sin ventanas del navegador: avisos, confirmaciones y campos propios de la app (`js/dialogos.js`).
- Géneros de series que TMDB no traduce («Action & Adventure»…) se traducen al recibirlos (`js/app.js`).
- Contraste mínimo de 4,5 en textos, en modo claro y oscuro.

## RadioMood y PodcastMood

Se entra desde «Tú». `js/audio.js` es el reproductor común (mini, pantalla completa, temporizador, cola, velocidad,
pantalla de bloqueo y descargas en IndexedDB); `js/radiomood.js` y `js/podcastmood.js`, las pantallas; `css/audio.css`, el estilo.

- **Emisoras españolas:** `datos/radios-es.json`, generado con `python herramientas/radios-es.py` desde TDTChannels
  (prueba cada una y quita las que no responden; conviene repetirlo cada cierto tiempo). **Del mundo:** Radio Browser.
- **Podcasts:** directorio de Apple, sin clave. Corta si se le pregunta mucho seguido, por eso se guarda lo ya consultado.
- **Qué suena, programa y descargas de SER:** función `supabase/functions/audio-info`, que hay que desplegar una vez.
  Sin ella la radio suena igual, pero no dice la canción ni el programa.
- **En la cuenta** (por perfil): los identificadores de emisoras favoritas y podcasts seguidos en `user_metadata.cm_audio`; el
  progreso, los episodios guardados, la cola, las canciones y los gustos en la tabla `mi_audio` (`supabase/audio.sql`, ejecutar
  una vez). `js/audio-nube.js` sincroniza y `js/audio-fusion.js` decide qué gana (con pruebas). Sin la tabla, todo queda en el
  aparato. Las descargas nunca salen de él.
- **Explorar:** portadas, logos y colores de `datos/explora.json`; regenerar de vez en cuando con `python herramientas/explora.py`
  (necesita Pillow).
- **Apple Music:** `js/audio-musica.js` elige la canción exacta (con pruebas). Los enlaces de búsqueda no sirven: la app del iPhone se abre vacía.
- **Películas y series:** `js/audio-cine.js` elige qué episodios hablan de cada título (con pruebas).
- **Aviso de episodios nuevos:** `supabase/functions/cinemood-avisos/podcasts.ts`; un aviso al día, solo a quien lo activa.
- **Portadas y barra propias:** `js/audio-casa.js` y `css/audio-casa.css` (dial, ánimos, recomendaciones, sesión a medida, Catas).
  Dentro de cada una no se ve la barra de CineMood; se sale con la flecha de su portada.
- **Globo:** `js/radiomundo.js` (canvas, sin librerías) con `datos/mundo.json`, generado con `python herramientas/mundo.py`
  (costas de Natural Earth y posiciones de Radio Browser). Las emisoras de cada sitio se piden en directo.
- **Probar en el ordenador, con todo:** `node herramientas/servidor-local.mjs` (Node 24) → http://localhost:8842

## LibroMood

Tercera app de «Tú», con las piezas de RadioMood y PodcastMood. `js/libromood.js` y `css/libromood.css` son las pantallas; usa la barra,
el dial y las portadas de `js/audio-casa.js`, y las tarjetas del panel de fuentes del cine.

- **El addon:** `supabase/functions/libros-addon`, con las rutas de un addon de Stremio (`manifest`, `catalog`, `meta`, `stream`) y tipo
  propio «libro», que Stremio no tiene. Hay que desplegarlo una vez. Sin él, LibroMood no funciona en cinemood.es.
- **Catálogo:** Open Library (todo) y Apple Books España (los más vendidos y los autores actuales). Si una falla, sigue la otra.
- **Tres técnicas:** Open Library e Internet Archive por API, Project Gutenberg por su catálogo OPDS y Wikisource leyendo el HTML.
- **Solo libros que se pueden repartir.** De Internet Archive, solo fondos digitalizados por bibliotecas. Los que tienen derechos
  llevan a Apple Books, Open Library o eBiblio.
- **`/archivo/…`** hace de puente porque Gutenberg y Wikisource no dejan bajar desde otra web (CORS). Construye la dirección a partir
  de un identificador; nunca acepta una dirección de fuera.
- **Pasarlo a Libros:** iOS no deja que una web meta archivos en Libros por su cuenta: se abre el menú Compartir y se elige Libros.
- **Guardado:** los archivos, en IndexedDB (`cinemood-libros`); pendientes, leyendo y leídos, en localStorage por perfil. No se sincroniza aún.
- **Temas de «Explorar»:** `node herramientas/explora-libros.mjs` renueva `datos/explora-libros.json`.
- **Pruebas:** `node --test pruebas/libros-addon.test.mjs`

## TVMood

Cuarta app de «Tú»: la tele en directo, de España y del mundo. `js/tvmood.js` y `css/tvmood.css` son las pantallas; usa la barra,
el dial y las portadas de `js/audio-casa.js` y el globo de la radio (`js/radiomundo.js`, con la paleta azul `GLOBO_AZUL`).
Sustituye a la antigua pantalla «En directo»: `abrirDirecto()` ahora abre TVMood.

- **Canales:** `python herramientas/tv.py` renueva `datos/tv-es.json` (TDTChannels: prueba cada señal y quita las que no responden;
  las cadenas sin señal abierta quedan como «Ver en su web») y `datos/tv-mundo.json` (iptv-org: sin canales para adultos, cerrados,
  sin https o que piden cabeceras). `python herramientas/tv.py es` o `mundo` renueva solo uno. Después, `python herramientas/versionar.py`.
- **Pluto TV y Plex España:** `python herramientas/tv.py gratis` (también lo hace `es`) añade a `datos/tv-es.json` sus canales temáticos,
  sacados de las guías XMLTV de i.mjh.nz (grupos «Pluto TV» y «Plex», ids de guía `plu:<id>` y `plex:<id>`). El directo va por
  jmp2.uk. Plex deja verse en cualquier navegador: la función da su dirección final (`?directo=`), porque la redirección no deja
  leerse desde la web. Pluto solo deja reproducirse desde su web, así que en el navegador se ve solo en Safari (iPhone, iPad y Mac).
  Salen en sus filas de Inicio, en Explorar, en España (países), en la guía (filtros propios; «Todas» no los incluye) y en los
  estados de ánimo, detrás de las cadenas de siempre. Samsung TV Plus y LG Channels no tienen señal abierta.
- **La guía:** `supabase/functions/tv-guia` lee la guía de TDTChannels (no deja leerse desde otra web) y la devuelve por trozos:
  `?ahora=1`, `?desde=&horas=`, `?canal=`, `?buscar=`, junto con las guías de Pluto TV y Plex (si no llegan, sigue con la de TDTChannels). También hace de puente para listas M3U (`?m3u=`) y guías XMLTV (`?xmltv=&ids=`)
  que no dejan leerse desde la web; nunca abre direcciones internas. Hay que desplegarla una vez; sin ella, TVMood funciona sin guía.
- **Mis listas:** se guardan en la tabla `mis_listas_tv` (las mismas que ve la app de Android TV). Un archivo importado se queda en
  este aparato. Si la lista trae `url-tvg` en la cabecera, o sus canales tienen el `tvg-id` de TDTChannels, salen con su guía.
- **Estados de ánimo:** cada uno junta géneros de la guía (España) y categorías de iptv-org (mundo): `TV_ANIMOS`.
- **«Esta noche, para ti»:** las películas de la guía desde las 20:30, buscadas en TMDB solo si el título coincide exacto, ordenadas
  por la nota que les pondrías. «Recordármelo» crea un .ics con aviso 5 minutos antes.
- **Guardado:** favoritos, recientes, ajustes y tiempo viendo la tele en localStorage por perfil; los favoritos de España y del mundo
  también van a la cuenta (`cm_audio.t`).
- **Pruebas:** `node --test pruebas/tvmood.test.mjs`

## RetroMood

Quinta app de «Tú»: consolas de siempre. `js/retromood.js` y `css/retromood.css` son las pantallas (dial de cartuchos, estados de
ánimo, consolas, explorar, ficha y Mis juegos), con la barra y las piezas de `js/audio-casa.js`. Cada juego se dibuja como el
cartucho de su consola y se juega a pantalla completa con la carcasa y el mando táctil de esa consola (vertical u horizontal).

- **El emulador:** EmulatorJS 4.2.3 (GPL-3.0), desde su CDN, dentro de `retro-juego.html` (un iframe con su propia política de
  seguridad: es la única página que permite `unsafe-eval`, que el emulador necesita). Solo carga juegos de `hh3.gbdev.io` o del
  propio aparato (`blob:`). Habla con la app por `postMessage` (`listo`, `empieza`, `error`); la app pulsa los botones con
  `gameManager.simulateInput` (cada pulsación dura al menos 80 ms, para que los toques rápidos no se pierdan).
  Núcleos: NES fceumm, Super Nintendo snes9x, Game Boy y Color gambatte, Advance mGBA, Mega Drive, Master System y Game Gear
  Genesis Plus GX. Nintendo 3DS no existe para el navegador. Con un mando Bluetooth conectado se quitan los botones de la pantalla.
- **Catálogo homebrew:** `python herramientas/retro.py` renueva `datos/retro.json` desde Homebrew Hub (juegos de aficionados de
  Game Boy, Color, Advance y NES, publicados gratis por sus autores). Quita demos, juegos sin terminar y los que usan personajes de
  otros (Pokémon, Mario…). Las descripciones en español están en `herramientas/retro/descripciones.json`
  (`python herramientas/retro.py faltan` dice cuáles faltan). Después, `python herramientas/versionar.py`.
- **Tus copias:** Mis juegos → Tus copias. Se cargan .zip (se abren en el propio navegador) o el archivo suelto; la consola sale de
  la extensión o de la cabecera, y se guardan solo en ese aparato (IndexedDB `cm-retro`, almacén `propios`). La app no busca ni
  descarga juegos.
- **Reconocer tus copias:** `python herramientas/retro-ids.py` genera `datos/retro-ids/<consola>.json` desde libretro-database
  (huella CRC32 → nombre, año, compañía y género). La huella de NES se calcula sin su cabecera de 16 bytes y la de Super Nintendo sin
  la de 512 de las copiadoras. La carátula se pide a libretro-thumbnails con el nombre exacto. Si no se reconoce, se queda con el
  nombre del archivo.
- **Ficha completa de los juegos conocidos:** `python herramientas/retro-wiki.py` (después de `retro-ids.py`) genera
  `datos/retro-wiki.json` desde Wikidata (CC0): artículo de la Wikipedia en español, año, compañías, géneros, saga, franquicia y en
  cuántas Wikipedias sale cada juego, juntado por nombre con las listas de libretro. También escribe en cada huella de
  `datos/retro-ids` el número de Wikidata de su juego (5.º campo). Wikidata deja una consulta por minuto: tarda unos 15 minutos
  (`RETRO_WIKI_CACHE=<carpeta>` guarda las respuestas para repetirlo al momento). En la ficha de tu copia salen la entradilla de la
  Wikipedia en español (se pide al abrirla, con su crédito CC BY-SA, y se guarda en el aparato), la pantalla de título y una captura
  (libretro-thumbnails), y las filas «De la saga…», «Si te gustó…» (mismo género, compañía y consola, y que sea conocido) y «Más
  de…». Esos juegos se abren con id `w:<número>`: ficha sin «Jugar», con «Cargar mi copia» o «Jugar con tu copia» si ya la tienes.
- **Partidas:** guardar y cargar (casilla «1») y la partida automática al salir o al cambiar de app («auto», con foto de la
  pantalla), en IndexedDB `cm-retro`, almacén `partidas`. «Seguir jugando» de Inicio sale de ahí. No van a la cuenta.
- **Guardado:** favoritos, recientes y tiempo jugado en localStorage por perfil; los favoritos del catálogo también van a la cuenta
  (`cm_audio.j`).
- **Pruebas:** `node --test pruebas/retromood.test.mjs`

## ArteMood

Sexta app de «Tú»: los cuadros de los grandes museos del mundo, en alta resolución. `js/artemood.js` y `css/artemood.css` son las
pantallas (dial de cuadros, la obra del día, estados de ánimo, museos con globo, explorar, ficha, pintor y Mis obras), con la barra y
las piezas de `js/audio-casa.js`. El globo es el de RadioMood (`js/radiomundo.js`) con un punto por museo.

- **Datos:** `python herramientas/arte.py` genera `datos/arte/obras.json` (museos, pintores, movimientos, géneros, temas y todos los
  cuadros, en filas compactas) y `datos/arte/fichas-<n>.json` (lo de la ficha, en 32 trozos por número de Wikidata % 32) desde
  Wikidata (CC0), consultado en QLever (`qlever.dev`), que responde en segundos y sin el límite de una consulta por minuto del
  servicio oficial. `ARTE_CACHE=<carpeta>` guarda las respuestas para repetirlo al momento. Después, `python herramientas/versionar.py`
  (las fichas usan la misma huella que `obras.json`).
- **Qué entra:** las pinturas con imagen y título de los museos de `MUSEOS` (71 grandes museos) que salen en alguna Wikipedia o son de
  un pintor conocido (30 Wikipedias o más), y todas las de «1001 pinturas que hay que ver antes de morir» que tengan imagen, estén
  donde estén. Fuera las de pintores muertos hace menos de 80 años (derechos de autor en España: Picasso, Dalí, Miró…) y los años
  imposibles (antes de nacer el pintor o después de morir). Unos 34.000 cuadros de 2.900 pintores en 187 museos.
- **Imágenes:** de Wikimedia Commons, con la carpeta (md5 del nombre del archivo) ya calculada. Commons solo sirve miniaturas de
  ciertos anchos (330, 960, 1280, 1920, 3840); si el original es más pequeño, se usa el original. A pantalla completa se carga la de
  3840 con zoom de pellizco y doble toque.
- **Ficha:** datos (técnica, medidas, museo), su tamaño de verdad junto a una persona de 1,70 m, «Qué aparece» (cada cosa lleva a más
  cuadros donde aparece), su paleta (sacada de la imagen con un canvas: Commons deja leerla), la entradilla de la Wikipedia en español
  o, si no hay, en inglés (con su crédito y el enlace al artículo), películas (Wikidata y unas pocas comprobadas a mano en
  `PELIS_A_MANO`; se abren en CineMood si TMDB las encuentra), y las filas «Más de…», «Si te gusta este cuadro…» (mismo movimiento,
  género, temas y ánimo, de cualquier museo), «Más obras en…» y «Pintados por las mismas fechas».
- **Estados de ánimo:** bits que pone el generador con expresiones sobre lo que aparece, el género y el título (`ANIMOS`).
- **Guardado:** favoritos y vistas en localStorage por perfil; los favoritos también van a la cuenta (`cm_audio.a`).
- **Más allá de la pintura** (Antiguo Egipto, esculturas y vikingos): otro archivo, `datos/arte/objetos.json`, que la app carga solo
  cuando hace falta (`arObjetos()`) y junta con los cuadros: los artistas que ya están como pintores (Miguel Ángel, Degas…) suman sus
  piezas, y los museos nuevos salen en el globo. Las piezas tienen id `m<n>` (Met), `c<n>` (Cleveland) o `w<n>` (Wikidata) y su ficha
  en `datos/arte/objetos-fichas-<n>.json` (16 trozos, por un hash del id que calculan igual `trozo()` del generador y `_arTrozo()` de
  la app). Para generarlo:
  1. `ARTE_CACHE=<carpeta> python herramientas/arte-met.py "10:*:isHighlight=true" "13:*:isHighlight=true" "12:sculpture:isHighlight=true" 13:statue 12:sculpture 10`
     baja del Met (API de acceso abierto, CC0) las piezas destacadas, las estatuas griegas y romanas, las esculturas europeas y el arte
     egipcio. Su búsqueda va por páginas de 500 y no pasa de 10.000 resultados; si se va deprisa bloquea (403) un rato, así que baja
     de dos en dos con pausa (unas 50 piezas por minuto) y se puede cortar y seguir.
  2. `ARTE_CACHE=<carpeta> python herramientas/arte-cleveland.py` baja del Museo de Arte de Cleveland (CC0) lo egipcio y las esculturas.
  3. `ARTE_CACHE=<carpeta> python herramientas/arte-objetos.py` junta lo bajado con Wikidata (Turín, Louvre, El Cairo, esculturas
     famosas de cualquier museo, piedras rúnicas, barcos y tesoros vikingos), clasifica cada pieza por tipo (sarcófago, ushebti,
     piedra rúnica…) y época (del Predinástico al Egipto romano, época vikinga…), y escribe los dos archivos. `ARTE_SIN_WIKIDATA=1`
     lo hace solo con el Met y Cleveland, para probar. Después, `python herramientas/versionar.py`.
  - **Imágenes:** las del Met (`m:` → `images.metmuseum.org`, `web-large` o `original`) y Cleveland (`v:` → `_web.jpg` o `_print.jpg`)
    son de dominio público; las de Commons (`c:`) llevan en la ficha el autor y la licencia de la foto, que se piden al abrirla.
    Las fotos del Met no se usan para sacar la paleta: el Met las redirige y la redirección no da permiso para leerlas.
  - **Ficha de pieza** (`arPieza`): más fotos (el Met suele tener varias vistas), fecha, época, dinastía, material, medidas, procedencia,
    sala, su tamaño junto a una persona, la Wikipedia o el texto del museo (en inglés), y las filas «Si te gusta esta pieza…» (misma
    colección, tipo, época y ánimo, de cualquier museo, como mucho tres del mismo), «Más piezas en…» y «De la misma época».
  - Las piedras rúnicas que están al aire libre van como «lugares» (`lugar:` en vez de museo): salen en el globo, no en las listas de museos.
- **Visitas en 360°** (`AR_360`): vídeos 360° de los propios museos en YouTube (Prado, Museos Vaticanos, Met y el Museo de Historia
  Natural del Smithsonian), comprobados con el oEmbed de YouTube (si responde 200, deja verse dentro de otra web). Salen en Inicio, en
  Museos, en la página de cada museo y al parar el globo en él; se ven con `youtube-nocookie` a pantalla completa (`ar360`). El Prado,
  el Louvre y el Smithsonian no dejan meter sus visitas virtuales de su web (X-Frame-Options), por eso solo están los vídeos.
- **Pruebas:** `node --test pruebas/artemood.test.mjs`

## Especiales y homenajes

Los especiales son listas para ver en orden con línea temporal (`js/colecciones.js` pinta, `js/rutas.js` lleva la ruta
y la barra «Siguiente»). Los datos de cada lista están en `js/especiales.js` y su ficha (título, textos, colores) en el
array `ESPECIALES` de `js/app.js`. En la app solo se ven los de `ESP_VISIBLES` (`js/especiales.js`): Marvel, X-Men y el
homenaje a Clint Eastwood, en las secciones «Maratones» y «Homenajes» de Especiales y en la fila de Mi lista.

Cada título puede llevar:

| Campo | Para qué |
|---|---|
| `imp` | `c` clave, `i` importante, `o` opcional. Activa los filtros de ruta (Completa / Sin opcionales / Solo claves). |
| `era`, `eraCap`, `nota` | Etapa de la línea temporal (se pone en el primer título de cada etapa) y su subtítulo; `nota` es la etiqueta sobre la ficha. |
| `rel` | Conexiones `[n, tipo, texto]`: `c` continúa, `a` reaparece, `i` prepara, `v` viene de. Con `n` nulo es solo texto. |
| `rol` | Solo en homenajes: `a` actúa, `d` dirige, `ad` las dos cosas. Sale como etiqueta en la ficha. |
| `tmdb_id` | Id fijo de TMDB; si falta, se busca por título y año al abrir la lista. |

**Homenajes** (`homenaje:true` en la ficha del especial):

- `roles:['actor','director']` añade el selector **Faceta** (Todo / Actor / Director). Al filtrar, cada título hereda la
  etapa de su grupo y se numera por posición (`_espFiltrarRol`).
- `personas` y `personaId` activan **Lista: Completa y al día**, que trae de TMDB sus películas como director y, con
  `roles` de actor, también sus papeles (sin documentales, cameos sin acreditar ni apariciones como sí mismo). Los
  títulos que están en la lista comentada conservan su texto.
- `color`, `colorSoft`, `colorBg`, `acento` (con `colorRgb` y `acentoRgb`) dan a la pantalla su propio color en lugar
  del rojo de la app (`.esp-tema` en `css/editorial.css`): en modo claro se usa `acento`, el tono oscuro, por contraste.
- `hero` elige el título cuya imagen hace de fondo de la tarjeta.
- Los textos de la leyenda y de la ruta cambian a «muy recomendable», «para completistas» y «lo esencial de su carrera».

**Cómo se llega a un homenaje** (`js/extras-ficha.js`):

- **Inicio**: tarjeta destacada (`cargarHomenajeInicio`, en `#inicio-homenaje`), con la imagen de `hero`, lo que llevas
  visto y los botones «Ver el homenaje» y «Las N claves» (abre con la ruta «Solo claves»). La × la quita de Inicio
  (`cm:homenajesQuitados`, con «Deshacer»). Si ese homenaje ya es tu maratón, solo sale la tarjeta del maratón.
- **Ficha**: bajo el título, «Homenaje · Clint Eastwood · 36 de 62» (`_pintarHomenajeFicha`, botón `#d-homenaje`), que
  abre la lista en esa película; si la faceta elegida la deja fuera, vuelve a «Todo».
- **Orden**: los homenajes van primero en la fila de Mi lista y en la pantalla Especiales.

El modo TV (`css/modo-tele.css`) usa también la clase `.mt-barra`; dentro de las tarjetas de Inicio se anula
(`.mt-card .mt-barra` en `css/inicio-plus.css`), porque si no la barra de progreso salía gruesa y gris.

El de **Clint Eastwood** (`EASTWOOD`) tiene 62 títulos en orden de estreno, por etapas de su carrera: 46 como actor,
40 como director y 12 claves. Los ids de TMDB salen de Wikidata (propiedad P4947); «Rawhide» se resuelve al abrir la
lista. Para añadir otro homenaje basta con otra lista con `rol` en cada título y su ficha con `homenaje:true`.

## Máquina del tiempo

«La historia del mundo contada por el cine». Pantalla `p-viaje`, código en `js/viaje.js` y `css/viaje.css`,
datos en `datos/viaje.json` (unos 2.500 títulos entre películas y series; se descarga al abrirla con huella `?v=`,
así que el service worker la guarda y la cambia cuando cambian los datos).

- **Globo de puntos** dibujado en un `canvas` con proyección ortográfica propia (sin librerías). Los
  continentes son ~6.900 puntos de Natural Earth; cada película es una luz en su lugar. Se puede girar con el dedo.
- **Barra del tiempo** (`vj-dial`): un dial que se arrastra con inercia; la aguja se queda en el centro.
  La escala va por tramos (`SEGS`): más sitio donde hay más cine (el siglo XX) y menos en la prehistoria.
  Las barritas son cuántas películas pasan en cada momento.
- **Al pasar de hoy** la cámara se aleja: la Tierra se encoge, aparecen la Luna y Marte, y las películas
  del espacio flotan arriba. Las de un futuro que ya pasó («Blade Runner», 2019) salen en azul con la etiqueta
  «Futuro imaginado en 1982». **Al final de la barra**, los mundos imaginarios (`MUNDOS` en los datos).
- **Viaje guiado** (`PARADAS`): 37 paradas, unos 3 minutos, con un arco que vuela de un lugar a otro.
  Cada texto está comprobado; si se cambia una parada, `pruebas/viaje.test.js` vigila que la película exista
  y que el año caiga en su época.
- **Series y varias épocas**: cada título tiene una clave `u` (el id para películas, `tv` + id para series).
  Si pasa en varias épocas, cada una es una aparición más en el globo (`viajes`); la barra «… también pasa en»
  (`#vj-otras`) lleva a las otras. Las tarjetas marcan «Serie» y «N épocas»; la ficha se abre con `_tipo:'tv'`.
- **Búsqueda**: primero en la máquina (títulos y mundos); después en TMDB (`/search/multi`). Si el título está
  escrito de otra forma, lo encuentra igual por su id; si no está en la máquina (pasa en su propio presente),
  lo ofrece aparte y viaja a su año de estreno con una tarjeta «Año de estreno».
- Búsqueda por título o año, «Mis viajes» (solo las vistas, con `idsVistosSet`) y tarjetas con póster y
  título español de TMDB (`_tmdbJson`, como mucho 4 peticiones a la vez). Primer toque: elige y gira el globo;
  segundo toque: abre la ficha.
- **Entradas**: tarjeta en Descubre (debajo de los accesos) y tarjeta en Inicio (`#inicio-viaje`, se puede
  quitar con Deshacer; queda en `cm:viajeInicioQuitado`). La bienvenida sale la primera vez (`cm:viajeVisto`).
- La pantalla oculta la barra de pestañas con `body:has(#p-viaje.activa)` y para la animación cuando no está
  a la vista.
- Al cambiar `js/viaje.js`, `css/viaje.css` o los datos, poner la huella con `python herramientas/versionar.py`.
- Cómo se generan y corrigen los datos: `herramientas/viaje/LEEME.md`. Ojo con los años a. C. de Wikidata
  (vienen con año 0).

## Experiencias: Mapa de sensaciones, Calendario de la ficción y El cielo de tu cine

Tres pantallas a pantalla completa, con la misma base que la Máquina del tiempo: `css/experiencias.css`
(estilos comunes `.xp-*` y los de cada una: `fc-*`, `ms-*`, `cie-*`) y `js/experiencias.js`, que deja en
`window.XP` lo compartido: títulos y pósters de TMDB en cola y guardados (`XP.info`, `cm:xpInfo1`), abrir la
ficha, «Quitar de Inicio» con Deshacer, lo visto (`XP.vistos`) y sus géneros (`XP.infoVistos`, la caché `cm:li2`).
Ocultan la barra de pestañas con `body:has(...)` y paran la animación cuando no están a la vista.

- **Calendario de la ficción** (`p-ficcion`, `js/ficcion.js`, `datos/ficcion.json`): una rueda de 366 días con
  los títulos cuya historia pasa en una fecha concreta. Se arrastra, se toca un día o se usan las flechas;
  «Hoy» vuelve al día de hoy; la lupa abre la agenda completa con buscador. Cada tarjeta lleva «Ver en la
  Máquina del tiempo» si el título está allí. La ficha de un título con fecha muestra «Calendario de la ficción ·
  fecha» (`#d-ficcion`). En Inicio, la tarjeta «Hoy en la ficción» (`#inicio-ficcion`, o el próximo día con
  historias; se quita con `cm:ficcionInicioQuitado`). Las fechas están escritas a mano en
  `herramientas/ficcion/construir.py`: solo entran las que salen en la propia historia o en el hecho real que
  cuenta. Ver `herramientas/ficcion/LEEME.md`.
- **Mapa de sensaciones** (`p-sensaciones`, `js/sensaciones.js`): un plano de calma ↔ tensión y luz ↔
  oscuridad. Cada título sin ver de tus plataformas (TMDB discover, guardado 10 h en `cm:msCache1`) se coloca
  según sus géneros (`V` y `PESO`, iguales para todos, con un pequeño desplazamiento fijo por id para que no se
  amontonen). El círculo se arrastra y abajo salen los más cercanos. Las sensaciones de «¿Qué te apetece sentir?»
  están colocadas en el plano (`SITIOS`). Lo visto deja un rastro dorado, y «Sal de tu zona» lleva al lado
  opuesto. Filtros: tipo, «Menos de 1 h 45» y «Animación». Acceso también desde la tarjeta «Verlo en un mapa»
  de Inicio.
- **El cielo de tu cine** (`p-cielo`, `js/cielo.js`, `datos/cielo.json`): cada película vista es una estrella,
  más brillante cuanto mejor nota. Las constelaciones son 79 directores y Pixar (de Wikidata, `herramientas/cielo/`)
  más las sagas que has empezado (colecciones de TMDB, guardadas una semana en `cm:cieSagas1`). Las que faltan
  se ven como círculos apagados unidos con línea discontinua. Proyección estereográfica propia en `canvas`;
  se mueve con el dedo, se acerca con dos dedos o la rueda, y en móvil con el giroscopio (botón arriba a la
  derecha; en iPhone pide permiso). Abajo, «Para cerrar constelaciones»: las empezadas, de menos a más que
  faltan, con los pósters de lo que falta. Acceso desde Tú y Descubre.
- **Entradas**: fila «Experiencias» en Descubre (Máquina del tiempo + las tres), tarjeta de Inicio del
  calendario, tarjeta «Verlo en un mapa» en la fila de sensaciones de Inicio y botón en Tú.
- Al cambiar cualquiera de estos archivos o los datos: `python herramientas/versionar.py`. `pruebas/experiencias.test.js` vigila los datos y las huellas.

## Experiencias: Cine a tu alrededor y La cartelera del día que naciste

Mismo sistema que las anteriores (`css/experiencias.css` con `rd-*` y `ct-*`, `window.XP`, sin barra de pestañas).

- **Cine a tu alrededor** (`p-rodajes`, `js/rodajes.js`, `datos/rodajes.json`): mapa de dónde se rodaron unos
  12.300 títulos en 5.800 lugares (Wikidata, P915). Proyección azimutal equidistante en `canvas`, centrada en un
  punto: así los anillos marcan distancias reales. Costas de Natural Earth 110m (solo de lejos: de cerca se
  desvían varios km). Cada lugar tiene clase: **sitio exacto** (calle, edificio, estación…), **ciudad o pueblo**
  y **zona** (región, isla, sierra; solo se pintan de lejos). Wikidata guarda casi siempre la ciudad, así que
  los sitios exactos son minoría; las distancias solo se dan para sitios y ciudades y solo cuando el mapa está
  centrado en ti. «Cerca de mí» pide la ubicación al pulsar y no la guarda. Lupa: ciudades, sitios y títulos.
  Al elegir un título se ven solo sus lugares («Dónde se rodó»). La ficha muestra «Se rodó en …» (`#d-rodajes`,
  `_pintarRodajesFicha`, se carga 0,7 s después de abrirla). Ver `herramientas/rodajes/LEEME.md`.
- **La cartelera del día que naciste** (`p-cartelera`, `js/cartelera.js`, `datos/cartelera.json`): eliges una
  fecha y salen los estrenos en España de esa semana (lunes a domingo) según TMDB (`region=ES`, estreno en cines).
  Si hay menos de 4, amplía a la semana anterior y la siguiente; si aún faltan, enseña los estrenos en el mundo, y
  la pantalla lo dice. Debajo: la más taquillera de ese año (TMDB) y el Óscar a mejor película de la gala del año
  siguiente (Wikidata; en 1933 no hubo gala). «Es mi cumpleaños» guarda la fecha (`cm:carteleraCumple`) y la
  pantalla se abre en ella; también recuerda la última (`cm:carteleraFecha`). «Compartir» usa el menú del móvil
  o copia el texto.
- **Entradas**: dos tarjetas más en la fila «Experiencias» de Descubre y el aviso de la ficha.
- Versionar con `python herramientas/versionar.py`; `pruebas/rodajes.test.js` vigila los datos y las huellas.

## Inicio, Descubre y Tú agrupados

Con tantas funciones nuevas, cada pantalla se ordenó por grupos sin quitar nada (`css/agrupado.css`, `js/agrupado.js`).

- **Inicio**: portada más baja (58 vh), «¿Qué te apetece sentir?», **Seguir viendo**, **Hoy en CineMood**, Tu semana y Para ti.
  - «Seguir viendo» es una sola fila con tres fuentes que antes eran tres bloques. Cada una solo trae sus datos y llama a `_seguirPintar()`:
    `cargarSeguirViendo` (progreso.js → `window._seguirViendo`, lo que dejaste a medias), `cargarContinuarViendo` (juegos.js → `window.continuarViendoActual`,
    tus series; el siguiente episodio y su botón «Visto» los sigue poniendo `_pintarSiguientesEpisodios` en `#cv-ep-i`) y `_cargarMaratonInicio`
    (extras-ficha.js → `window._seguirMaraton`). Una serie que ya está a medias en el reproductor no se repite.
  - «Hoy en CineMood» (`#hoy-cm-pista`) es un carrusel con las cajas de siempre: `inicio-ficcion`, `inicio-homenaje`, `inicio-viaje`, `hoy-cine`,
    `inicio-temporada`, `inicio-oscar` y `logro-destacado`. Cada una la sigue pintando su código; `agrupado.js` solo cuenta las que tienen algo
    (MutationObserver), pone los puntos y oculta el carrusel si no queda ninguna. «Tal día como hoy» lleva a la Cartelera de esa fecha.
  - Ya no existen `#continuar-viendo-wrap` ni `#inicio-maraton`.
- **Descubre**: «Busca a tu manera» (Explorador, Sorpréndeme, Rápido, Seis grados, Comparar, Tráilers), «Experiencias» (en el móvil, cuadrícula de 2 × 3)
  y «Especiales y colecciones» (`#desc-especiales-fila`, que pinta `_pintarEspecialesMiLista` igual que la fila de Mi lista, y botones de Las 100
  imprescindibles, Premios, Calendario de estrenos y Mis colecciones). Después, las listas de siempre.
- **Tú**: Mis series, Próximos capítulos y Mis colecciones arriba; «Para escuchar y leer» (RadioMood, PodcastMood y LibroMood, sin tocar); «Tu cine en datos»;
  y «Más», con cuatro desplegables (`<details>`): Mejorar mis recomendaciones, En la tele, Vídeos y descargas, y Ajustes y cuenta. Son desplegables y no
  pantallas nuevas para que cada botón conserve su id y su sitio dentro de `#p-cuenta`.
- Huellas: `python herramientas/versionar.py`. Lo vigila `pruebas/agrupado.test.js`.

## Limpieza tras la auditoría (diciembre de 2026)

Revisión completa con una sesión real (sin escribir nada en la cuenta). Lo que se quitó o arregló:

- **El Mundial** se quitó de la app a propósito: ya no quedan su pantalla (`#p-mundial`), su código (`herramientas.js`) ni sus estilos (`.mun-*`).
- **Emisoras caídas**: 11 de `datos/radios-es.json` no respondían (esRadio Granada, Málaga y Tudela, Nostalgia FM, Elixir FM, Gozadera FM,
  Radio Guiniguada, Radio Carnaval Tenerife, RTVCE, Sol Radio y Radio 90FM). Si `herramientas/radios-es.py` vuelve a generar la lista, las
  descarta solo si siguen sin responder.
- **Imágenes con la dirección vacía**: un `<img src="">` lanza un error en cada carga, y si queda a la vista enseña el icono de imagen rota.
  Ahora las imágenes que aún no tienen foto nacen sin `src`, se vacían con `removeAttribute('src')`, y en el reparto de la ficha una persona
  sin foto en TMDB lleva una silueta (`.foto-vacia`).
- Fuera también una búsqueda rápida que ya no se usaba (`buscarPorTituloRapido`) y la función `cinemood-top10`, que nunca se desplegó.
- Huellas: `python herramientas/versionar.py`. Lo vigila `pruebas/limpieza.test.js`.
- En local, «Qué suena ahora» de RadioMood da 404: la página pide `/audio-info` al servidor local, que no lo tiene. En cinemood.es funciona.

## App para Android TV (`android-tv/`)

La versión de la tele es una **app nativa** (Kotlin + Jetpack Compose para TV + Media3), no la web metida en un navegador.
La anterior cargaba la web entera (más de 1 MB de JavaScript) en un navegador interno e iba lenta en descodificadores modestos;
ahora cada pantalla se dibuja de forma nativa y solo se descargan los datos. Usa **la misma cuenta, Mi lista y addons**
que la web y el móvil (Supabase), así que lo que se hace en un sitio aparece en los demás.

- **Pantallas:** Inicio (portada que cambia sola, «Seguir viendo», Mi lista, estados de ánimo, tendencias…), Descubre
  (por plataforma, joyas poco vistas, clásicos…), Series, Películas, Buscar, Mi lista y Tú (addons y ajustes).
- **Ficha** a pantalla completa con logo, datos, temporadas y capítulos, reparto y recomendaciones. Botones: Ver, Mi lista,
  Marcar vista y Tráiler.
- **Elegir fuente:** panel lateral con tus addons y las mismas etiquetas que la web (⚡ Al instante, 4K, HDR, Castellano,
  packs…). Se reproduce en el reproductor nativo (Media3), con subtítulos de tus addons y VLC como alternativa.
- **Reproductor propio:** «Reproducir» busca en tus addons y elige la fuente (al instante, en español, 1080p o 4K ligero);
  si una falla pasa sola a la siguiente y si se corta a mitad reintenta en el mismo punto. Audio con FFmpeg cuando la tele
  no puede (MP3, AC-3, DTS, TrueHD), panel de audio y subtítulos (del archivo y de tus addons; con audio en inglés pone
  solos los subtítulos en español), avanzar/retroceder con miniaturas y «Siguiente capítulo» en los créditos.
- **Capítulos vistos** sincronizados con la web (ticks, marcar capítulo o temporada; se marcan solos al terminar).
- **Inicio:** Top 10 de hoy, «Sorpréndeme», saga de cada película en su ficha y «Seguir viendo» en la pantalla de
  inicio de Android TV (si el lanzador de la tele lo admite).
- **Rápida en teles modestas:** perfil de arranque (*baseline profile*) para que Android la precompile, R8, imágenes en
  RGB565, copia en disco de Inicio para abrir al instante y precarga de la ficha al pasar el foco por un cartel.

Código: `android-tv/src/es/cinemood/tv/` (`datos/` = Supabase, TMDB, addons y lista; `ui/` = pantallas).
Compilar: `android-tv/compilar.sh` · instalar en la tele por ADB y precompilar: `android-tv/instalar.sh [IP:PUERTO]`.

### «Seguir viendo» compartido entre aparatos

Por dónde vas en cada película o capítulo se guarda en tu cuenta (tabla `mi_progreso`): empiezas en la tele y sigues en
el móvil en el mismo minuto, y al revés. Hay que ejecutar una vez `supabase/progreso.sql` en Supabase → SQL Editor;
mientras no exista la tabla, cada aparato recuerda solo lo suyo, como antes.

## Pruebas

```
npm install --no-save playwright && npx playwright install chromium
node pruebas/e2e.js                      # como un iPhone 13
DISP="Desktop Chrome" node pruebas/e2e.js
node pruebas/e2e-modo-tele.js            # el «Modo tele» en un iPhone en horizontal
```

Recorre el flujo completo sin tocar ninguna cuenta real: la sesión y la base de datos se simulan
dentro del navegador.

## Mejoras futuras

- Pasar los archivos de `js/` a módulos ES con `import`/`export` para que cada uno declare lo que usa.
