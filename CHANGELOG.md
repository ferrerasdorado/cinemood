# Historial de cambios

Lo más importante de cada etapa de CineMood. El detalle de cada cambio está en el historial de commits.

## 9 de diciembre de 2026 · Código abierto

- 📖 CineMood pasa a ser **software libre** con licencia **AGPL v3** (antes, propietario). Las tipografías
  Satoshi y Cabinet Grotesk conservan su propia licencia.
- «Acerca de CineMood» enlaza al código.
- ⚖️ **Política de privacidad** y **aviso legal**, enlazados desde la entrada y desde «Acerca de».
- 🎟️ **Solo por invitación**: se cierra el registro abierto. El administrador crea la cuenta desde «Usuarios de
  CineMood» y copia la invitación (enlace, email y contraseña) para enviarla.

## 9 de diciembre de 2026 · Todo, para todos

- 🎁 CineMood es **gratis y sin planes de pago**: todas las funciones para todas las cuentas, en la web y en
  Android TV (addons sin límite, Mi lista sin límite, la mejor calidad, descargas, TV en directo, Explorador,
  predicción «Para ti», hasta 6 perfiles y la app de Android TV).
- «Mis addons» ya no recomienda ni configura addons concretos: cada persona añade los suyos.

## [3.3] · 3 de diciembre de 2026 · Perfiles dentro de la cuenta

- 🙂 **Perfiles** dentro de una misma cuenta, como Netflix (web y Android TV): cada perfil tiene su propia lista,
  sus valoraciones, su progreso y su predicción «Para ti», para que no se mezclen los gustos de quien comparta
  la cuenta.
  - **Hasta 6 perfiles** por cuenta, cada uno con su color a elegir
    (avatar como los de Netflix: un cuadrado de color con una carita, sin fotos ni iconos externos).
  - **«Qué os gusta a los dos»**: compara la predicción de dos perfiles y sugiere, de lo pendiente, lo que
    probablemente os guste a ambos.
  - En Android TV, al abrir la app se elige el perfil igual que en Netflix; crear uno nuevo se hace también
    desde la tele (renombrarlo o cambiarle el color, desde la web).
  - Nueva tabla `cm_perfiles` y columna `perfil_id` en `mi_biblioteca` y `mi_progreso`.

## [3.1] · 1 de diciembre de 2026 · TV en directo

- 📡 **TV en directo** (Android TV y web): canales **gratuitos y en abierto**, sin suscripción.
  - Canales oficiales de **España** (TDT y autonómicas) y una selección de **Reino Unido, Irlanda, Estados Unidos
    y Venezuela**.
  - **Pluto TV** con su parrilla en directo desde su API oficial (en la app de Android TV).
  - **Listas M3U propias**, añadidas desde *Tú → Listas de TV* y guardadas en tu cuenta.
  - **Guía de programación** (ahora / después), **buscador** de canales, **favoritos** y vista en **lista** o
    **cuadrícula**.
  - En Android TV: cambio de canal con ▲▼ y «Atrás» que vuelve a las categorías sin salir de la app.
  - En la web se reproduce en el visor; los canales que no autorizan verse en el navegador (CORS) avisan y ofrecen VLC.
- Nueva tabla `supabase/listas_tv.sql` para guardar las listas M3U de cada cuenta.

## [3.0] · 28–30 de noviembre de 2026 · Android TV nativa y el Modo TV

### App de Android TV, ahora nativa
- Reescrita en **Kotlin + Compose para TV + Media3** en lugar de cargar la web en un navegador: mucho más fluida
  en descodificadores modestos.
- **Reproductor propio**: elige la fuente solo y pasa a la siguiente si falla, audio y subtítulos (del archivo y
  de tus addons), avance con miniaturas, siguiente capítulo, audio con FFmpeg, Dolby y DTS directo a la barra,
  Dolby Vision y cambio a 24 Hz.
- Portada con etiquetas («Nº 1 esta semana», «Recién llegada», «Próximamente»), edad, valoración en % y
  **tráiler mudo** de fondo.
- **Para ti** (tu valoración prevista), **Te va a encantar**, **¿Qué vemos esta noche?**, estados de ánimo,
  **Sorpréndeme**, Top 10 y saga en la ficha.
- Buscador con teclado en pantalla, por coincidencia, popularidad y personas.
- **Seguir viendo** en la pantalla de inicio de Android TV.
- **Tráiler dentro de la app**, a pantalla completa, sin saltar a YouTube.
- Barra de arriba **fija**; mantener OK abre el menú sin pulsar nada al soltar, y el foco vuelve a donde estabas.

### El móvil y Android TV, juntos
- **«Seguir viendo» compartido** entre Android TV, móvil y ordenador, en el mismo minuto.
- **Reproducir en la TV** desde el móvil, en tiempo real.

### Web
- **Modo TV**: la interfaz de Android TV en el móvil en horizontal, con «Ver» que elige solo una fuente que el
  móvil puede reproducir.
- Ficha: **luz ambiente** con el color del póster, **póster 3D**, **mapa de calor de capítulos**, **cuenta atrás**
  de estrenos, **índice de secciones** fijo y «**si empiezas ya, acaba a las…**».
- «Ver» trae los addons de tu cuenta en un aparato nuevo; país de la ficha en español.
- Fuera el ranking S/A/B/C/D: basta la puntuación del 1 al 10.
- Sin dibujos animados en lo que se propone.

## [2.5] · 26–27 de noviembre de 2026 · Ver y pulido

- La app se separa en `css/` y `js/`, un archivo por apartado.
- **«Ver» rediseñado**: filtros de idioma y calidad, orden recomendado, etiquetas claras, «Mostrar más» y menú «⋯».
- **¿Se ve aquí?**: la app sabe qué fuentes reproduce el navegador (contenedor y códecs) y ofrece VLC para el resto.
- Accesibilidad (teclado, lector de pantalla, contraste), diálogos propios, modo oscuro y ficha sin saltos al abrir.
- Barra superior adaptable a cualquier ancho y zoom.

## [2.0] · 11–22 de noviembre de 2026 · Android TV, usuarios y juegos

- **Modo TV** y primera app de Android TV (web en un navegador interno).
- **Gestión de cuentas** y saludo con tu nombre.
- **Seis grados**: el camino más corto entre dos actores.
- Similares con filtros, «Lo bueno» en Descubre, **mezclas para ti**, «algo entre estas dos» y explorador.
- Estado de las series, «lo que pasó hasta ahora», **versiones y remakes**, «¿qué versión ver?» y crítica frente
  a público.
- Premios: BAFTA, Globos de Oro, Venecia y Berlín.

## [1.0] · 7–8 de noviembre de 2026 · Primera versión

- Recomendaciones **según tu estado de ánimo**, tu lista y tus valoraciones.
- **Le pondrías un…**: predicción de tu valoración en la ficha, en los pósters y en Mi lista.
- **Esta noche**, **Tu ADN de cine** y **por qué te gustó**.
- **Avisos en el móvil**: episodios nuevos, llegadas a tus plataformas y estrenos.
- **¿Cuál de estas?**: escáner de capturas y de la cámara.
- **Especiales**: maratones de Marvel y X-Men con rutas, y los premios (Óscar, Goya, Cannes) con tu porra.
