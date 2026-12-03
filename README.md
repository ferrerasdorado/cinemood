<div align="center">

<img src="icon-512.png" alt="CineMood" width="140" />

# CineMood

**Recomendación personalizada de cine y series, y reproducción en un solo gesto.
En el móvil, en el ordenador y en Android TV.**

CineMood aprende de las valoraciones de cada persona y estima, antes de verla, la valoración que daría a cualquier
película o serie. Con ese modelo propone qué ver según el estado de ánimo, la compañía y el tiempo disponible y,
una vez elegido el título, localiza en los addons del usuario la mejor fuente compatible con el dispositivo e
inicia la reproducción.

[![Web](https://img.shields.io/badge/web-cinemood.es-B8302D?logo=googlechrome&logoColor=white)](https://cinemood.es)
![PWA](https://img.shields.io/badge/PWA-iPhone%20%C2%B7%20Android%20%C2%B7%20ordenador-5A0FC8?logo=pwa&logoColor=white)
![Android TV](https://img.shields.io/badge/Android%20TV-app%20nativa-3DDC84?logo=androidtv&logoColor=white)
![Kotlin](https://img.shields.io/badge/Kotlin-Compose%20para%20TV-7F52FF?logo=kotlin&logoColor=white)
![Versión](https://img.shields.io/badge/versi%C3%B3n-3.1-B8302D)
![Licencia](https://img.shields.io/badge/licencia-propietaria-blue)

<img src="docs/capturas/tele-inicio.jpg" alt="Pantalla de inicio de CineMood en Android TV" width="900" />

</div>

---

## Índice

- [Descripción general](#descripción-general)
  - [Novedades de la versión 3.1](#novedades-de-la-versión-31)
- [Funcionalidades](#funcionalidades)
- [Premium](#premium)
  - [Aplicación web para móvil y ordenador](#aplicación-web-para-móvil-y-ordenador)
  - [Valoración prevista](#valoración-prevista)
  - [Recomendación según el contexto](#recomendación-según-el-contexto)
  - [Fichas de películas, series y personas](#fichas-de-películas-series-y-personas)
  - [Reproducción: addons y selección automática de fuente](#reproducción-addons-y-selección-automática-de-fuente)
  - [TV en directo](#tv-en-directo)
  - [Aplicación nativa para Android TV](#aplicación-nativa-para-android-tv)
  - [Continuidad entre dispositivos](#continuidad-entre-dispositivos)
  - [Modo TV en el móvil](#modo-tv-en-el-móvil)
  - [Biblioteca, perfil de gustos y contenidos especiales](#biblioteca-perfil-de-gustos-y-contenidos-especiales)
- [Comparativa con Kodi, Stremio y Nuvio](#comparativa-con-kodi-stremio-y-nuvio)
- [Uso con el mando a distancia](#uso-con-el-mando-a-distancia)
- [Instalación](#instalación)
- [Requisitos](#requisitos)
- [Preguntas frecuentes](#preguntas-frecuentes)
- [Compilación y pruebas](#compilación-y-pruebas)
- [Arquitectura](#arquitectura)
- [Hoja de ruta](#hoja-de-ruta)
- [Seguridad y privacidad](#seguridad-y-privacidad)
- [Créditos](#créditos)
- [Licencia](#licencia)
- [Aviso legal](#aviso-legal)

---

## Descripción general

CineMood nació como un recomendador de cine basado en el estado de ánimo y ha evolucionado hasta convertirse en
una plataforma completa para **decidir qué ver y verlo**. Se compone de tres clientes que comparten una misma
cuenta:

- **Aplicación web progresiva (PWA)**: se utiliza desde el navegador o se instala como aplicación en iPhone,
  Android y ordenador.
- **Aplicación nativa para Android TV**: diseñada para el mando a distancia, con reproductor propio.
- **Modo TV**: la interfaz de la aplicación de Android TV dentro del móvil, en orientación horizontal.

Toda la actividad se sincroniza entre dispositivos: la lista, las valoraciones, los addons y el **punto exacto de
reproducción** de cada película o episodio. Una serie iniciada en Android TV puede continuarse en el móvil en el
mismo minuto.

### Novedades de la versión 3.1

- 📺 **Aplicación nativa para Android TV**, con reproductor propio compatible con 4K, HDR, Dolby Vision y salida
  directa de audio Dolby y DTS.
- 📱 **Modo TV**: la interfaz de Android TV disponible en el móvil en horizontal.
- 🔁 **Continuidad entre dispositivos**: «Seguir viendo» compartido entre Android TV, móvil y ordenador.
- 📲 **Envío a Android TV desde el móvil**, en tiempo real y sin necesidad de Chromecast.
- ✨ **Ficha renovada en la web**: iluminación ambiental, póster 3D, mapa de episodios, cuenta atrás de estrenos e
  índice de secciones.
- 🎬 **Tráileres integrados** en la aplicación de Android TV, sin salir a YouTube.
- 📡 **TV en directo**: canales gratuitos y en abierto (TDT española, Pluto TV y más), tus propias listas M3U, guía de programación y favoritos, tanto en Android TV como en la web.

El historial completo está disponible en [CHANGELOG.md](CHANGELOG.md).

---

## Funcionalidades

### Aplicación web para móvil y ordenador

<table>
<tr>
<td width="33%"><img src="docs/capturas/movil-inicio.jpg" alt="Inicio con tema claro" /></td>
<td width="33%"><img src="docs/capturas/movil-inicio-oscuro.jpg" alt="Inicio con tema oscuro" /></td>
<td width="33%"><img src="docs/capturas/movil-para-ti.jpg" alt="Recomendaciones personalizadas" /></td>
</tr>
<tr>
<td align="center"><sub><b>Inicio</b> · tema claro</sub></td>
<td align="center"><sub><b>Inicio</b> · tema oscuro</sub></td>
<td align="center"><sub><b>Para ti</b> · recomendaciones y su motivo</sub></td>
</tr>
<tr>
<td width="33%"><img src="docs/capturas/movil-buscar.jpg" alt="Búsqueda de títulos y personas" /></td>
<td width="33%"><img src="docs/capturas/movil-descubre.jpg" alt="Descubre" /></td>
<td width="33%"><img src="docs/capturas/movil-explorador.jpg" alt="Explorador con filtros" /></td>
</tr>
<tr>
<td align="center"><sub><b>Búsqueda</b> · títulos y personas</sub></td>
<td align="center"><sub><b>Descubre</b> · por plataforma y secciones</sub></td>
<td align="center"><sub><b>Explorador</b> · filtros y orden por afinidad</sub></td>
</tr>
</table>

- Funciona en cualquier navegador actual y **se instala como aplicación** en iPhone, Android y ordenador.
- **Tema claro u oscuro**, seleccionable con un solo toque (🌙 / ☀️) y recordado entre sesiones; por defecto sigue
  la preferencia del sistema. Incluye un modo de **negro puro para pantallas OLED** y varios **colores de acento**.
- **Búsqueda** de títulos y personas, con la valoración prevista en cada cartel.
- **Descubre** por plataforma, con secciones como *Lo más visto esta semana*, *Premios y festivales*, *Las 100
  imprescindibles* o *Seis grados*.
- **Explorador** con filtros combinables (plataforma, género, época, duración, idioma y valoración) y ordenación
  por afinidad con el usuario.
- Navegación inferior en el móvil y barra superior en el ordenador, arranque inmediato y aviso automático cuando hay
  una versión nueva.

### Valoración prevista

<p align="center"><img src="docs/capturas/tele-te-va-a-encantar.jpg" alt="Fila «Te va a encantar» con la valoración prevista en Android TV" width="900" /></p>

- Cada valoración del usuario (de 1 a 10) alimenta un **modelo de preferencias personal** que tiene en cuenta
  géneros, dirección, reparto, época, país de origen, duración y la acogida del público.
- Con ese modelo, CineMood estima la **valoración prevista** de cualquier título («Para ti 8,7»), que aparece en
  los carteles, en la ficha y en la ordenación de todas las propuestas.
- **Te va a encantar** selecciona, entre lo más popular, lo más valorado y las tendencias, los títulos con mayor
  valoración prevista que aún no se han visto.
- **Para ti** explica cada recomendación con el título visto que la motiva («❤ El diario de Noa»).
- Las propuestas excluyen la animación, que sigue disponible en su propia categoría.

<p align="center"><img src="docs/capturas/tele-ficha-para-ti.jpg" alt="Ficha con la valoración prevista «Para ti 8,6»" width="900" /></p>

### Recomendación según el contexto

<table>
<tr>
<td width="33%"><img src="docs/capturas/movil-esta-noche.jpg" alt="«Esta noche» en el móvil" /></td>
<td width="67%"><img src="docs/capturas/tele-esta-noche.jpg" alt="«¿Qué vemos esta noche?» en Android TV" /></td>
</tr>
<tr>
<td align="center"><sub><b>Esta noche</b> en el móvil</sub></td>
<td align="center"><sub><b>¿Qué vemos esta noche?</b> en Android TV</sub></td>
</tr>
</table>

- **¿Qué vemos esta noche?** combina el **estado de ánimo** (aburrido, triste, contento, estresado, romántico o
  pensativo), la **compañía** (solo, en pareja, en familia o con amigos) y el **tiempo disponible**, y presenta
  **tres propuestas** ordenadas por valoración prevista.
- En la web, las propuestas se limitan además a las **plataformas contratadas** (Netflix, Prime Video, Disney+,
  Max, Movistar+…) e indican dónde ver cada título y cuánto dura.
- **Sorpréndeme** elige un título al azar entre los más valorados.

### Fichas de películas, series y personas

<table>
<tr>
<td width="33%"><img src="docs/capturas/movil-ficha.jpg" alt="Ficha de Matrix" /></td>
<td width="33%"><img src="docs/capturas/movil-mapa-capitulos.jpg" alt="Mapa de episodios de Breaking Bad" /></td>
<td width="33%"><img src="docs/capturas/movil-rodaje.jpg" alt="Localizaciones de rodaje" /></td>
</tr>
<tr>
<td align="center"><sub><b>Ficha</b> · iluminación ambiental y hora de finalización</sub></td>
<td align="center"><sub><b>Mapa de episodios</b> por valoración</sub></td>
<td align="center"><sub><b>Localizaciones de rodaje</b> y Wikipedia</sub></td>
</tr>
<tr>
<td width="33%"><img src="docs/capturas/movil-reparto.jpg" alt="Reparto y versiones" /></td>
<td width="33%"><img src="docs/capturas/movil-actor.jpg" alt="Página de Keanu Reeves" /></td>
<td width="33%"><img src="docs/capturas/movil-premios.jpg" alt="Premios y festivales" /></td>
</tr>
<tr>
<td align="center"><sub><b>Reparto</b> · «Lo viste en…» y versiones</sub></td>
<td align="center"><sub><b>Persona</b> · filmografía y colaboradores</sub></td>
<td align="center"><sub><b>Premios</b> · nominadas y dónde verlas</sub></td>
</tr>
</table>

<table>
<tr>
<td width="50%"><img src="docs/capturas/tele-ficha.jpg" alt="Ficha de Matrix en Android TV" /></td>
<td width="50%"><img src="docs/capturas/tele-serie.jpg" alt="Ficha de una serie con sus episodios en Android TV" /></td>
</tr>
</table>

- **Cabecera**: logotipo oficial, valoración del público, calificación por edades, duración, lema y **valoración
  propia** o prevista. En la web, **iluminación ambiental** a partir de los colores del póster, **póster 3D** que
  responde al ratón o a la inclinación del móvil y **hora de finalización** («si empiezas ya, acaba a las 23:39»).
- **Índice de secciones** fijo: información, rodaje, tráiler, música, reparto, episodios, similares y dónde ver.
- **Series**: temporadas y episodios, progreso de visionado, **mapa de episodios** coloreado por valoración (con
  acceso directo a cada uno) y los episodios más valorados.
- **Contexto**: localizaciones de rodaje en un mapa, resumen de Wikipedia, premios, valoraciones de IMDb y
  Metacritic, **versiones y remakes**, guía de montajes y saga en orden cronológico.
- **Reparto**: cada intérprete indica en qué otros títulos ya lo ha visto el usuario («Lo viste en John Wick 4 y
  5 más»).
- **Personas**: biografía, títulos más conocidos, cuántos de su filmografía ha visto el usuario y los directores
  con los que más repite.
- **Premios y festivales**: Óscar, Goya y Cannes por año, con las ganadoras, la valoración prevista y las
  plataformas donde ver cada nominada.

### Reproducción: addons y selección automática de fuente

- CineMood implementa el **protocolo de addons de Stremio**. Cada usuario añade los suyos (por ejemplo, Torrentio
  con un servicio debrid, o addons de subtítulos) y quedan asociados a su cuenta en todos los dispositivos.
- **▶ Ver** consulta todos los addons en paralelo e inicia la reproducción con la **fuente más adecuada para el
  dispositivo**:
  - prioriza las fuentes disponibles al instante en el servicio debrid, el audio en castellano y una calidad
    apropiada a la pantalla;
  - en **Android TV**, el reproductor propio admite prácticamente cualquier formato (MKV, 4K, HDR, Dolby Vision y
    salida directa de Dolby y DTS a la barra de sonido);
  - en **iPhone y navegadores**, solo selecciona fuentes que el navegador puede reproducir: el contenedor y los
    códecs se deducen del nombre del archivo y se contrastan con el propio navegador (`canPlayType`).
- Si una fuente falla al iniciarse, **pasa automáticamente a la siguiente**.
- **☰ Fuentes** permite la selección manual, con filtros de idioma (castellano, latino, inglés con subtítulos en
  español), calidad y búsqueda, y etiquetas claras: disponibilidad inmediata, 4K, HDR, tamaño o temporada completa.
- En el navegador, las fuentes no compatibles pueden abrirse en **VLC** con un toque.

### Aplicación nativa para Android TV

<table>
<tr>
<td width="50%"><img src="docs/capturas/tele-series.jpg" alt="Sección Series con tráiler en la portada" /></td>
<td width="50%"><img src="docs/capturas/tele-buscar.jpg" alt="Buscador con teclado en pantalla" /></td>
</tr>
<tr>
<td align="center"><sub><b>Series</b> · portada con tráiler de fondo</sub></td>
<td align="center"><sub><b>Buscar</b> · teclado para el mando</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/capturas/tele-descubre.jpg" alt="Descubre por plataforma" /></td>
<td width="50%"><img src="docs/capturas/tele-trailer.jpg" alt="Tráiler a pantalla completa" /></td>
</tr>
<tr>
<td align="center"><sub><b>Descubre</b> · por plataforma</sub></td>
<td align="center"><sub><b>Tráiler</b> a pantalla completa, dentro de la aplicación</sub></td>
</tr>
</table>

Aplicación **nativa** (Kotlin, Jetpack Compose para TV y Media3), no una página web incrustada:

- **Portada dinámica** con logotipos, etiquetas («Nº 1 esta semana», «Recién llegada», «Próximamente»),
  calificación por edades, valoración y **tráiler silenciado** de fondo.
- Navegación por pestañas (**Buscar · Inicio · Descubre · Series · Películas · Mi lista**) en una barra superior
  fija.
- **Descubre** por plataforma, **Top 10 del día**, géneros y estados de ánimo.
- **Buscador** con teclado en pantalla optimizado para el mando, que también localiza personas y sus títulos más
  conocidos.
- **Reproductor propio**: selección y cambio automático de fuente, panel de audio y subtítulos (del archivo y de los
  addons), avance con miniaturas, aviso de **siguiente episodio**, decodificación de audio mediante FFmpeg cuando el
  hardware no la admite, Dolby Vision y ajuste de la frecuencia de refresco a 24 Hz.
- **Tráileres** a pantalla completa dentro de la aplicación, controlables con el mando.
- **Seguir viendo** integrado en la pantalla de inicio de Android TV.
- Rendimiento optimizado para descodificadores modestos: perfil de arranque precompilado, caché en disco e imágenes
  ligeras.

### Continuidad entre dispositivos

- **Reproducir en la TV**: con la aplicación abierta en Android TV, la ficha del móvil muestra el botón
  «📺 Reproducir en la TV». Al pulsarlo, Android TV abre el título y comienza la reproducción en tiempo real, sin
  Chromecast ni emparejamiento.
- **Seguir viendo** compartido: el punto exacto de reproducción se conserva entre Android TV, móvil y ordenador.
- La **lista**, las **valoraciones**, los **addons** y los **episodios vistos** son comunes a todos los
  dispositivos.

### Modo TV en el móvil

<p align="center"><img src="docs/capturas/movil-modo-tele.jpg" alt="Ficha de Breaking Bad en el Modo TV del móvil en horizontal" width="800" /></p>

- El botón **📺 Modo TV** transforma la web en la interfaz de la aplicación de Android TV: portada con tráiler,
  filas de carteles con la valoración prevista, Top 10 y una ficha idéntica.
- En Android activa la **pantalla completa en horizontal**; en iPhone solicita girar el dispositivo.
- **Ver** inicia directamente una fuente compatible con el móvil. **📱 Modo normal** devuelve a la interfaz
  habitual.

### TV en directo

Sección **📡 En directo** con canales de televisión **gratuitos y en abierto** (sin suscripción ni registro),
disponible tanto en la aplicación de Android TV como en la web (móvil y ordenador).

- **Canales oficiales** agrupados por país: TDT y autonómicas de **España**, y una selección de **Reino Unido,
  Irlanda, Estados Unidos y Venezuela**. Solo emisiones oficiales de cada cadena o de sus distribuidores
  gratuitos; nada de canales de pago reemitidos sin permiso.
- **Pluto TV**: su parrilla completa en directo, cargada desde su API oficial, con lo que se emite en cada canal
  (solo en la aplicación de Android TV).
- **Tus listas M3U**: añades la dirección de una lista desde *Tú → Listas de TV* y queda guardada en tu cuenta;
  aparece como una pestaña más, con sus canales y, si la lista la trae, su guía.
- **Guía de programación (EPG)**: cada canal muestra qué emite ahora (y a qué hora termina), a partir de guías
  abiertas como la de TDTChannels.
- **Buscador de canales** en todos los países y listas a la vez, **favoritos**, vista en **lista** o
  **cuadrícula**, y cambio de canal con ▲▼ en el reproductor (Android TV).
- La reproducción usa el **reproductor propio** de cada plataforma. En el navegador, los canales que no autorizan
  su emisión fuera de su web (CORS) se avisan con claridad y se ofrece abrirlos en VLC; en la aplicación de
  Android TV no existe esa limitación.

### Biblioteca, perfil de gustos y contenidos especiales

<table>
<tr>
<td width="33%"><img src="docs/capturas/movil-mi-lista.jpg" alt="Mi lista" /></td>
<td width="33%"><img src="docs/capturas/movil-adn.jpg" alt="Tu ADN de cine" /></td>
<td width="33%"><img src="docs/capturas/movil-estadisticas.jpg" alt="Estadísticas" /></td>
</tr>
<tr>
<td align="center"><sub><b>Mi lista</b> · colecciones, filtros y «Elige una por mí»</sub></td>
<td align="center"><sub><b>Tu ADN de cine</b> · precisión del modelo y preferencias</sub></td>
<td align="center"><sub><b>Estadísticas</b> · perfil de gusto y géneros</sub></td>
</tr>
<tr>
<td width="33%"><img src="docs/capturas/movil-tu-ano.jpg" alt="Tu año en cine" /></td>
<td width="33%"><img src="docs/capturas/movil-maraton.jpg" alt="Maratón del Universo Marvel" /></td>
<td width="33%"><img src="docs/capturas/movil-seis-grados.jpg" alt="Seis grados" /></td>
</tr>
<tr>
<td align="center"><sub><b>Tu año en cine</b> · resumen de los últimos 12 meses</sub></td>
<td align="center"><sub><b>Maratones</b> · itinerarios y progreso</sub></td>
<td align="center"><sub><b>Seis grados</b> · conexión entre intérpretes</sub></td>
</tr>
</table>

- **Mi lista**: títulos pendientes y vistos, puntuaciones de 1 a 10, colecciones propias, búsqueda, filtros,
  gestos en el móvil (deslizar para marcar como visto o eliminar), **«Elige una por mí»** y el **Mundial de tu
  lista**, un torneo para decidir entre los pendientes.
- **Tu ADN de cine**: qué porcentaje de las valoraciones acierta el modelo, la relación del usuario con el gusto
  del público, lo que realmente valora y los directores, intérpretes y géneros que más elevan su valoración.
- **Estadísticas** y **Tu año en cine**: títulos vistos, horas de pantalla, géneros dominantes, valoración media y
  perfil de gusto, con filtro por periodo.
- **Maratones** de **Marvel** y **X-Men** con itinerarios (completo, sin opcionales o solo esenciales), orden
  cronológico o de estreno y siguiente título recomendado.
- **Premios y festivales** con el recuento de títulos vistos y una porra de predicciones.
- **Seis grados**: el camino más corto entre dos intérpretes a través de las películas que comparten, con reto
  aleatorio y modo de juego.
- **¿Cuál de estas?**: reconocimiento con la cámara de una cartelera o una captura de pantalla para indicar qué
  título encaja mejor con el usuario.
- **Notificaciones**: nuevos episodios de las series seguidas, llegada a una plataforma de un título con alta
  valoración prevista y el estreno semanal más afín.
- Accesibilidad con teclado y lector de pantalla, y compatibilidad con el zoom del navegador.

---

## Premium

CineMood tiene un plan gratis con todo lo esencial, y un plan **Premium** con las funciones más avanzadas y con
acceso a la aplicación nativa de Android TV.

| | Gratis | Premium |
|---|:---:|:---:|
| Ver películas y series | ✅ | ✅ |
| Addons | 1 | Ilimitados |
| Mi lista | 5 películas + 5 series | Ilimitada |
| Calidad de vídeo | Hasta 720p* | Siempre la mejor disponible |
| Descargar el archivo / en VLC | — | ✅ |
| TV en Directo (canales y listas M3U propias) | — | ✅ |
| Explorador (búsqueda avanzada por filtros) | — | ✅ |
| Predicción «Para ti» | Se ve que existe, bloqueada | ✅ |
| **Perfiles** dentro de la cuenta (como Netflix) | 1 | Hasta 6 |
| **Aplicación de Android TV** | — | ✅ — la experiencia definitiva, en la tele y con el mando |

\* Se busca una fuente en 720p con buenas semillas; si no hay ninguna, se usa la mejor disponible — nunca te
quedas sin poder ver algo.

**Perfiles:** cada perfil tiene su propia lista, sus valoraciones, su progreso y su predicción «Para ti», para que
no se mezclen los gustos de quien comparta la cuenta (en «Tú → Perfiles», con avatar a elegir). Con dos o más
perfiles, **«Qué os gusta a los dos»** compara la predicción de dos perfiles y sugiere, de lo pendiente, lo que
probablemente os guste a ambos. En Android TV, al abrir la app se elige el perfil igual que en Netflix (crear un
perfil nuevo se hace también desde la tele; renombrarlo o cambiarle el avatar, desde la web).

**Precio:** 1,99 €/mes o 9,99 €/año (equivale a 0,83 €/mes), con **7 días de prueba gratis** en cualquiera de
los dos planes.

**Pago:** la suscripción se gestiona con **Stripe** (pago seguro; CineMood no almacena los datos de la tarjeta).
Al elegir plan en la pantalla de Premium se abre el pago de Stripe, con **7 días de prueba** y cancelación en
cualquier momento desde el portal de Stripe.

**Código promocional:** en la pantalla de Premium hay un campo para canjear un código y desbloquear Premium al
momento, sin pagar.

---

## Comparativa con Kodi, Stremio y Nuvio

Kodi, [Stremio](https://www.stremio.com/) y [Nuvio](https://nuvio.tv/) son excelentes **reproductores**: el
usuario decide qué quiere ver y ellos lo localizan. CineMood cubre esa misma función y añade lo que ninguno de
ellos ofrece: **ayudar a decidir**.

| | Kodi | Stremio | Nuvio | **CineMood** |
|---|:---:|:---:|:---:|:---:|
| Addons de Stremio para fuentes y subtítulos | Propios | ✅ | ✅ | ✅ |
| Aplicación para Android TV con 4K, HDR y Dolby | ✅ | ✅ | ✅ | ✅ |
| «Seguir viendo» sincronizado entre dispositivos | Con addons | ✅ | ✅ | ✅ |
| **Valoración prevista** de cada título a partir de las del usuario | — | — | — | ✅ |
| **Recomendación según** estado de ánimo, compañía y tiempo disponible | — | — | — | ✅ |
| **Perfil de gustos** con lo que el usuario valora realmente | — | — | — | ✅ |
| Interfaz de Android TV **en el móvil en horizontal** (Modo TV) | — | — | — | ✅ |
| Ficha con **mapa de episodios**, localizaciones, premios, versiones y hora de finalización | — | — | — | ✅ |
| **Maratones** con itinerarios, **porra de premios** y juegos como **Seis grados** | — | — | — | ✅ |

> Kodi, Stremio y Nuvio proporcionan las herramientas para ver. CineMood indica **qué** ver, **dónde** verlo, y
> lo reproduce.

---

## Uso con el mando a distancia

<p align="center"><img src="docs/capturas/tele-menu-mando.jpg" alt="Menú contextual al mantener pulsado OK sobre un cartel" width="900" /></p>

| Pantalla | Botón | Acción |
|---|---|---|
| Cualquier fila | **Mantener OK** | Menú contextual: abrir la ficha, añadir a Mi lista o marcar como visto (en «Seguir viendo», eliminar) |
| Ficha | **▶ Ver / Reanudar** | Reproduce con la mejor fuente disponible (en series, desde el episodio en curso) |
| Ficha | **☰ Fuentes** | Selección manual de la fuente |
| Ficha | **OK** sobre un episodio | Reproduce ese episodio |
| Ficha | **🎬 Tráiler** | Tráiler a pantalla completa (OK: pausa; ◀ ▶: 10 s; Atrás: volver) |
| Reproductor | **OK** | Pausa y reanuda |
| Reproductor | **◀ ▶** | Avance y retroceso con miniaturas |
| Reproductor | **▼** | Audio y subtítulos |
| Cualquier pantalla | **Atrás** | Vuelve a la pantalla anterior; desde una pestaña, a Inicio |

---

## Instalación

### Aplicación web (móvil y ordenador)

Abrir **<https://cinemood.es>** e iniciar sesión. (También disponible en <https://ferrerasdorado.github.io/cinemood/>.)

- **iPhone**: en Safari, *Compartir → Añadir a pantalla de inicio*.
- **Android**: en Chrome, *⋮ → Instalar aplicación*.
- **Ordenador**: en Chrome o Edge, icono de instalación de la barra de direcciones.

Las actualizaciones se aplican automáticamente: cuando hay una versión nueva, la aplicación ofrece «Actualizar».

### Android TV

> La aplicación de Android TV es **Premium** (ver [Premium](#premium)). No está en ninguna tienda de apps.

**Instalación sencilla (usuarios):** descarga el APK de la [última versión](https://github.com/ferrerasdorado/cinemood/releases/latest) e instálalo en tu Android TV. Dentro de la app web tienes la guía paso a paso en **Tú → Instalar en Android TV** (con la app Downloader o por USB).

**Instalación para desarrollo (ADB):**

1. En el dispositivo Android TV, activar las **opciones de desarrollador** y la **depuración por red**.
2. Desde un ordenador conectado a la misma red:

   ```bash
   cd android-tv
   ./compilar.sh                 # genera CineMood-TV.apk
   ./instalar.sh 192.168.1.X:5555
   ```

   `instalar.sh` instala la aplicación y la deja **precompilada** para un funcionamiento fluido desde el primer
   uso.
3. Abrir CineMood en Android TV e iniciar sesión con la misma cuenta (solo la primera vez).

### Cuentas

El **registro está abierto**: en la pantalla de entrada, «¿No tienes cuenta? Regístrate». La cuenta se crea al
momento, pero no puede entrar en CineMood hasta que un administrador la aprueba (panel «Usuarios de CineMood»,
dentro de «Tú», visible solo para cuentas administradoras). Cada cuenta accede únicamente a sus propios datos.

---

## Requisitos

| | Obligatorio | Finalidad |
|---|---|---|
| **Cuenta de CineMood** | Sí | Acceso y sincronización de lista, valoraciones y progreso. Se crea al momento en [cinemood.es](https://cinemood.es) (registro abierto, con aprobación del administrador). |
| **Navegador actual** (Safari, Chrome, Edge o Firefox) | Sí, para la web | Uso en móvil y ordenador |
| **Dispositivo con Android TV 7 o posterior** | No | Aplicación nativa (Google TV, Chromecast con Google TV, descodificadores Android TV…) |
| **Addons de Stremio** con fuentes | Solo para reproducir | Localizar dónde reproducir cada título. Sin ellos, el resto de funciones sigue disponible |
| **Servicio debrid** configurado en el addon | No | Disponibilidad inmediata de las fuentes y máxima velocidad |

---

## Preguntas frecuentes

<details>
<summary><b>¿Tiene algún coste?</b></summary>

No. CineMood es gratuito y no incluye publicidad. El único servicio de pago, si se utiliza, es el servicio debrid
de cada usuario.
</details>

<details>
<summary><b>¿Puede usarse solo para recibir recomendaciones?</b></summary>

Sí. Las recomendaciones, las valoraciones, la lista, los especiales y las estadísticas funcionan sin ningún addon.
Los addons solo son necesarios para reproducir.
</details>

<details>
<summary><b>¿Cuántas valoraciones necesita para acertar?</b></summary>

La valoración prevista se activa a partir de 8 valoraciones y su precisión aumenta con cada nueva valoración. Se
calcula exclusivamente con las valoraciones del propio usuario.
</details>

<details>
<summary><b>¿Por qué algunas fuentes se reproducen en Android TV y no en el iPhone?</b></summary>

Safari no admite archivos MKV ni algunos formatos de audio (DTS, TrueHD), mientras que el reproductor de la
aplicación de Android TV los admite. Por ello, en el iPhone, «Ver» selecciona únicamente fuentes compatibles con
Safari y ofrece abrir las demás en VLC.
</details>

<details>
<summary><b>¿Es necesario un Chromecast para enviar contenido a Android TV?</b></summary>

No. Con la aplicación abierta en Android TV, la ficha del móvil muestra «📺 Reproducir en la TV» y la reproducción
comienza de inmediato. El envío se realiza a través de la cuenta, sin emparejar dispositivos.
</details>

<details>
<summary><b>¿Qué ocurre con los datos personales?</b></summary>

Se almacenan en la cuenta del usuario y solo son accesibles desde ella. CineMood no los comparte con terceros, no
muestra publicidad y no utiliza herramientas de analítica externas. Más información en
[Seguridad y privacidad](#seguridad-y-privacidad).
</details>

<details>
<summary><b>¿Cómo se obtiene una cuenta?</b></summary>

El registro está abierto: en [cinemood.es](https://cinemood.es), «¿No tienes cuenta? Regístrate». La cuenta se crea
al momento, pero no puede entrar hasta que un administrador la aprueba.
</details>

---

## Compilación y pruebas

- **Web**: no requiere compilación (HTML, CSS y JavaScript que el navegador carga directamente). Tras modificar
  `css/` o `js/`, debe ejecutarse `python3 herramientas/versionar.py` para que los dispositivos descarguen la
  nueva versión.
- **Android TV**: requiere JDK 17 y el SDK de Android; `android-tv/compilar.sh` compila y firma el APK.
- **Pruebas de extremo a extremo** con Playwright, sin utilizar ninguna cuenta real:

  ```bash
  npm install --no-save playwright && npx playwright install chromium
  node pruebas/e2e.js                          # reproducción y fuentes, como un iPhone
  DISP="Desktop Chrome" node pruebas/e2e.js    # lo mismo en un ordenador
  node pruebas/e2e-modo-tele.js                # Modo TV en un iPhone en horizontal
  ```

El historial de cambios está disponible en [CHANGELOG.md](CHANGELOG.md).

---

## Arquitectura

```
 Móvil y ordenador (PWA)          Android TV (aplicación nativa)
 HTML + CSS + JavaScript          Kotlin + Compose para TV + Media3
          │                                   │
          └──────────────┬────────────────────┘
                         ▼
                Servidor de CineMood
   ├─ Cuentas: autenticación (registro abierto, con aprobación del administrador)
   ├─ Base de datos: lista, valoraciones, progreso y addons (cada cuenta accede solo a lo suyo)
   ├─ Tiempo real: envío del móvil a Android TV
   └─ Funciones: catálogo, valoraciones externas, notificaciones y Top 10
                         │
                         ▼
   TMDB (catálogo) · addons de Stremio (fuentes y subtítulos) · YouTube (tráileres)
```

- **Web**: JavaScript sin frameworks, organizado en un módulo por área funcional (`js/`), con service worker para
  el arranque inmediato y las notificaciones. Reproductor integrado basado en `<video>`, **hls.js** y
  **mpegts.js**.
- **Recomendación**: modelo de regresión entrenado en el propio dispositivo con las valoraciones del usuario y
  guardado en su cuenta, de modo que las notificaciones personalizadas puedan utilizarlo.
- **Android TV**: Compose para TV con gestión explícita del foco, **Media3 (ExoPlayer)** con decodificador de audio
  **FFmpeg**, OkHttp, Coil y una conexión en tiempo real propia para recibir los envíos desde el móvil.

### Tecnologías

| Componente | Tecnologías |
|---|---|
| Web y Modo TV | HTML, CSS y JavaScript sin frameworks · Service Worker (PWA) · Web Push · hls.js · mpegts.js · Leaflet |
| Aplicación de Android TV | Kotlin · Jetpack Compose para TV · Media3 (ExoPlayer) + FFmpeg · OkHttp · Coil |
| Cuentas y datos | Servidor propio: autenticación, base de datos con seguridad a nivel de fila, tiempo real y funciones |
| Datos cinematográficos | TMDB · OMDb · Wikipedia y Wikidata · YouTube |
| Pruebas | Playwright (pruebas de extremo a extremo en iPhone y ordenador) |

### Estructura del proyecto

```
index.html            Aplicación web: todas las pantallas
css/  js/             Estilos y lógica, un archivo por área funcional
sw.js  manifest.json  Componentes de la aplicación instalable (PWA)
android-tv/           Aplicación nativa para Android TV (Kotlin)
pruebas/              Pruebas automáticas con Playwright
docs/                 Capturas de pantalla
```

---

## Hoja de ruta

Líneas de trabajo previstas para próximas versiones:

- **Inicio de sesión en Android TV mediante código QR** desde el móvil, sin introducir la contraseña con el mando.
- **Temporizador de apagado** al finalizar el episodio.
- **Internacionalización** a otros idiomas.

---

## Seguridad y privacidad

- **Sin claves secretas en el código.** Las únicas claves presentes en la web son públicas por diseño: la clave
  pública del servidor (que por sí sola no concede acceso a ningún dato) y la clave pública de las notificaciones.
- **Aislamiento de datos**: todas las tablas aplican seguridad a nivel de fila en el servidor, de modo que cada
  cuenta solo accede a sus propios registros.
- **Claves de terceros protegidas**: las claves de TMDB y OMDb nunca llegan al navegador; el catálogo y las
  valoraciones externas se obtienen a través de funciones del servidor que, además, verifican que la sesión
  pertenece a una cuenta autorizada.
- **Acceso con aprobación**: el registro está abierto, pero una cuenta nueva no puede entrar hasta que un
  administrador la aprueba. Aunque se eludiera la pantalla de inicio de sesión, el servidor no facilitaría catálogo
  ni datos.
- Las claves privadas residen en los secretos del servidor y en archivos excluidos del repositorio.
- Los addons pueden incluir credenciales de un servicio debrid: se guardan en la cuenta del usuario y la aplicación
  advierte de que no deben compartirse sus enlaces.

---

## Créditos

- **[TMDB](https://www.themoviedb.org/)**: catálogo, imágenes, repartos y tráileres.
  *This product uses the TMDB API but is not endorsed or certified by TMDB.*
- **[Stremio](https://www.stremio.com/)**: protocolo de addons utilizado para fuentes y subtítulos.
- **[Wikipedia](https://www.wikipedia.org/) y [Wikidata](https://www.wikidata.org/)**: resúmenes, premios,
  localizaciones de rodaje, versiones y remakes.
- **[OMDb](https://www.omdbapi.com/)**: valoraciones de IMDb y Metacritic.
- **[Leaflet](https://leafletjs.com/)** con cartografía de **Esri**, **[world-atlas](https://github.com/topojson/world-atlas)**
  y **topojson**: mapas.
- **[hls.js](https://github.com/video-dev/hls.js)** y **[mpegts.js](https://github.com/xqq/mpegts.js)**:
  reproducción en el navegador. **[Tesseract.js](https://tesseract.projectnaptha.com/)**: reconocimiento de texto
  con la cámara.
- **[Media3 / ExoPlayer](https://developer.android.com/media/media3)** (Apache 2.0; el lector de MKV de
  `android-tv/src/es/cinemood/tv/mkv/` es una adaptación del suyo) y el
  **[decodificador FFmpeg de Jellyfin](https://github.com/jellyfin/jellyfin-androidx-media)**.
- Tipografías **Satoshi** y **Cabinet Grotesk**, de [Indian Type Foundry](https://www.indiantypefoundry.com/), vía
  [Fontshare](https://www.fontshare.com/) (ITF Free Font License, incluida en `android-tv/assets/licencias/`).
- Avatares de los perfiles: **[Twemoji](https://github.com/twitter/twemoji)**, con licencia
  [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) — © 2019 Twitter, Inc. y colaboradores.

---

## Licencia

CineMood es software propietario. Todos los derechos están reservados: queda prohibida su copia,
modificación, distribución o uso sin permiso previo y por escrito del autor. Se distribuye con la
esperanza de que resulte útil, pero **sin ninguna garantía**. El texto completo se encuentra en
[LICENSE](LICENSE).

Las bibliotecas y tipografías de terceros conservan sus respectivas licencias (Apache 2.0, MIT, ITF FFL…).

---

## Aviso legal

CineMood **no aloja, sube ni distribuye contenido**. Es un cliente que consulta servicios de terceros configurados
por cada usuario con sus propias cuentas y addons. Cada usuario es responsable de cumplir la legislación de su
país y las condiciones de los servicios que utilice. CineMood no mantiene relación alguna con TMDB, Stremio,
YouTube, las plataformas de streaming ni ninguno de los servicios mencionados.
