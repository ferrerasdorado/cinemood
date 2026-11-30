<div align="center">

<img src="icon-512.png" alt="CineMood" width="140" />

# CineMood

**Qué ver según cómo te sientes. En el móvil, en el ordenador y en la tele.**

CineMood aprende de las notas que pones y te dice cuánto le pondrías a cada película o serie antes de verla.
Te propone qué ver esta noche según tu ánimo, tu tiempo y tus plataformas, y cuando lo eliges, lo pone:
busca en tus addons la mejor fuente para el aparato en el que estás y empieza.

[![Web](https://img.shields.io/badge/web-ferrerasdorado.github.io%2Fcinemood-B8302D?logo=googlechrome&logoColor=white)](https://ferrerasdorado.github.io/cinemood/)
[![Solicitar acceso](https://img.shields.io/badge/%F0%9F%8E%9F%EF%B8%8F-solicitar%20acceso-555)](https://github.com/ferrerasdorado/cinemood/issues/new?template=solicitar-acceso.yml)
![PWA](https://img.shields.io/badge/PWA-iPhone%20%C2%B7%20Android%20%C2%B7%20ordenador-5A0FC8?logo=pwa&logoColor=white)
![Android TV](https://img.shields.io/badge/Android%20TV-app%20nativa-3DDC84?logo=androidtv&logoColor=white)
![Kotlin](https://img.shields.io/badge/Kotlin-Compose%20para%20TV-7F52FF?logo=kotlin&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-cuenta%20y%20sincronizaci%C3%B3n-3FCF8E?logo=supabase&logoColor=white)
![Versión](https://img.shields.io/badge/versi%C3%B3n-3.0-B8302D)
![Licencia](https://img.shields.io/badge/licencia-GPL--3.0-blue)

<img src="docs/capturas/tele-inicio.jpg" alt="Inicio de CineMood en la tele" width="900" />

</div>

---

## Índice

- [Qué es CineMood](#qué-es-cinemood)
- [Funciones](#funciones)
  - [Te conoce: tu nota prevista](#te-conoce-tu-nota-prevista)
  - [¿Qué vemos esta noche?](#qué-vemos-esta-noche)
  - [Fichas de películas y series](#fichas-de-películas-y-series)
  - [Ver: tus addons y la mejor fuente](#ver-tus-addons-y-la-mejor-fuente)
  - [La app de la tele](#la-app-de-la-tele)
  - [El móvil y la tele, juntos](#el-móvil-y-la-tele-juntos)
  - [Modo tele en el móvil](#modo-tele-en-el-móvil)
  - [Mi lista, Tú y mucho más](#mi-lista-tú-y-mucho-más)
- [CineMood frente a Kodi, Stremio y Nuvio](#cinemood-frente-a-kodi-stremio-y-nuvio)
- [Cómo se usa con el mando](#cómo-se-usa-con-el-mando)
- [Instalación](#instalación)
- [Compilar y desarrollar](#compilar-y-desarrollar)
- [Cómo está hecho](#cómo-está-hecho)
- [Seguridad y privacidad](#seguridad-y-privacidad)
- [Créditos](#créditos)
- [Licencia](#licencia)
- [Aviso legal](#aviso-legal)

---

## Qué es CineMood

CineMood empezó como un recomendador de cine «según tu estado de ánimo» y ha acabado siendo un centro
completo para decidir qué ver y verlo, con tres caras que comparten la misma cuenta:

- **La web** (PWA): se usa en el navegador o se instala en el iPhone, Android o el ordenador como una app más.
- **La app de Android TV**: nativa, pensada para el mando, con su propio reproductor.
- **El modo tele**: la interfaz de la tele dentro del móvil puesto en horizontal.

Lo que haces en un sitio aparece en los demás: tu lista, tus notas, tus addons y **por dónde vas** en cada
película o capítulo. Empiezas una serie en la tele y la sigues en el móvil en el mismo minuto.

---

## Funciones

### Te conoce: tu nota prevista

<table>
<tr>
<td width="50%"><img src="docs/capturas/tele-te-va-a-encantar.jpg" alt="Te va a encantar" /></td>
<td width="50%"><img src="docs/capturas/movil-inicio.jpg" alt="Inicio en el móvil" /></td>
</tr>
</table>

<p align="center"><img src="docs/capturas/tele-ficha-para-ti.jpg" alt="Ficha con «Para ti 8,6»: la nota que le pondrías" width="760" /></p>

- Con cada nota que pones (del 1 al 10), CineMood entrena un **modelo de tus gustos**: géneros, directores,
  actores, época, país, duración y cómo valora el público. Con él predice **cuánto le pondrías** a cualquier título:
  «Para ti 8,7».
- La nota prevista sale en los carteles, en la ficha («Le pondrías un 9») y ordena las propuestas.
- **Te va a encantar**: lo que mejor encaja contigo entre lo popular, lo mejor valorado y lo que es tendencia,
  sin lo que ya has visto.
- **Tu ADN de cine**, **por qué te gustó** (los motivos al puntuar) y **lo que valoras de verdad**.
- Nada de dibujos animados en lo que te propone (si quieres animación, está en su propia fila).

### ¿Qué vemos esta noche?

<p align="center"><img src="docs/capturas/tele-esta-noche.jpg" alt="¿Qué vemos esta noche?" width="760" /></p>

- Eliges **cómo te sientes** (aburrido, triste, contento, estresado, romántico, pensativo), **con quién lo ves**
  (solo, en pareja, en familia, con amigos) y **cuánto tiempo tienes**, y te propone **tres títulos** ordenados por
  la nota que le pondrías. «Otras 3» si no te convencen.
- En la web, además, solo en **tus plataformas** (Netflix, Prime Video, Disney+, Max, Movistar+…) y con lo que
  dura cada uno.
- **Sorpréndeme**: un título bien valorado al azar, según un ánimo al azar.

### Fichas de películas y series

<table>
<tr>
<td width="50%"><img src="docs/capturas/tele-ficha.jpg" alt="Ficha de Matrix en la tele" /></td>
<td width="50%"><img src="docs/capturas/tele-serie.jpg" alt="Ficha de una serie con sus capítulos" /></td>
</tr>
</table>

- Logo oficial, nota, edad recomendada, duración, frase promocional, **tu nota** o la que le pondrías.
- **Tráiler** dentro de la app (en la tele, a pantalla completa y sin saltar a YouTube).
- Series con **temporadas y capítulos**, por dónde vas y capítulos vistos sincronizados.
- **Reparto**, **saga en orden** (con «esta» marcada) y **más como esta**.
- En la web, además:
  - **luz ambiente** con el color del póster y **póster 3D** que se inclina con el ratón o el móvil;
  - **índice de secciones** fijo arriba;
  - **«si empiezas ya, acaba a las 23:40»** y cuenta atrás de los estrenos;
  - **mapa de calor de capítulos** por nota (toca uno y te lleva a él);
  - **dónde verla** en tus plataformas, **dónde se rodó** en un mapa, premios, IMDb y Metacritic, Wikipedia,
    **versiones y remakes**, **¿qué versión ver?** (montajes del director, ediciones extendidas) y
    **lo que pasó hasta ahora** en una serie.

### Ver: tus addons y la mejor fuente

<p align="center"><img src="docs/capturas/tele-fuentes.jpg" alt="Elegir fuente" width="760" /></p>

- CineMood habla el **protocolo de addons de Stremio**: añades los tuyos (por ejemplo Torrentio con tu servicio
  debrid, o addons de subtítulos) y se guardan en tu cuenta, para todos tus aparatos.
- **▶ Ver elige solo**: pregunta a todos tus addons a la vez y empieza con la mejor fuente **para ese aparato**:
  - primero lo que el debrid tiene listo («⚡ Al instante»), en castellano, y en buena calidad;
  - en la **tele**, casi todo vale (MKV, 4K, HDR, Dolby Vision, audio Dolby y DTS directo a la barra de sonido);
  - en el **iPhone o el navegador**, solo lo que ese navegador puede reproducir: CineMood lee del nombre del
    archivo el contenedor y los códecs y se lo pregunta al propio navegador (`canPlayType`). Se salta las MKV o
    el audio DTS en Safari, por ejemplo.
- Si una fuente no arranca, **pasa sola a la siguiente**.
- **☰ Fuentes** para elegir tú: filtros de idioma (castellano, latino, inglés + subtítulos en español),
  calidad, búsqueda y etiquetas claras (⚡ Al instante, 4K, HDR, tamaño, semillas, temporada completa…).
- En el navegador, lo que no se puede ver ahí se abre en **VLC** con un toque.

### La app de la tele

<table>
<tr>
<td width="50%"><img src="docs/capturas/tele-series.jpg" alt="Series con tráiler en la portada" /></td>
<td width="50%"><img src="docs/capturas/tele-buscar.jpg" alt="Buscador con teclado en pantalla" /></td>
</tr>
</table>

Una app **nativa** de Android TV (Kotlin + Compose para TV + Media3), no la web metida en un navegador:

- **Portada** que cambia sola con logos, etiquetas («Nº 1 esta semana», «Recién llegada», «Próximamente»),
  edad y valoración, y **tráiler sin sonido** de fondo cuando te quedas en ella.
- Pestañas **🔍 · Inicio · Descubre · Series · Películas · Mi lista** en una barra fija arriba.
- **Descubre** por plataforma, **Top 10 de hoy** con los números grandes, géneros y estados de ánimo.
- **Buscador** con teclado en pantalla para el mando, que también encuentra personas (y sus títulos más famosos).
- **Reproductor propio**: elige y cambia de fuente solo, panel de audio y subtítulos (los del archivo y los de
  tus addons), avance con miniaturas, **siguiente capítulo** en los créditos, audio por FFmpeg cuando la tele no
  puede, Dolby Vision y ajuste a 24 Hz.
- **Seguir viendo** también en la pantalla de inicio de Android TV.
- Rápida en descodificadores modestos: perfil de arranque precompilado, caché en disco e imágenes ligeras.

<p align="center"><img src="docs/capturas/tele-descubre.jpg" alt="Descubre por plataforma" width="760" /></p>

### El móvil y la tele, juntos

- **Reproducir en la tele**: cuando la app de la tele está abierta, la ficha del móvil enseña
  «📺 Reproducir en la tele». Al pulsarlo, la tele abre ese título y empieza, en tiempo real (sin Chromecast).
- **Seguir viendo** compartido: el minuto exacto viaja contigo entre la tele, el móvil y el ordenador.
- Tu **lista**, tus **notas**, tus **addons** y los **capítulos vistos** son los mismos en todos lados.

### Modo tele en el móvil

- El botón **📺** convierte la web en la interfaz de la tele: portada con tráiler, filas de carteles con tu nota
  prevista, Top 10 y una ficha igual que la de la tele.
- En Android se pone a **pantalla completa y en horizontal**; en el iPhone te pide girarlo.
- «Ver» empieza solo con una fuente que el móvil puede reproducir; **📱 Modo normal** para volver.

### Mi lista, Tú y mucho más

- **Mi lista**: pendientes y vistas, notas del 1 al 10, colecciones, gestos en el móvil (desliza para marcar
  como vista o quitar), resumen y copia de seguridad.
- **Tú**: estadísticas, **tu año en cine**, actividad y evolución de tus gustos, **la red de tu cine** (un mapa
  de lo que has visto y cómo se conecta), logros, puntuar rápido y «¿la has visto?».
- **Especiales**: maratones de **Marvel** y **X-Men** con rutas (completa, sin opcionales, solo las clave) y los
  **premios** (Óscar, Goya, Cannes, BAFTA, Globos de Oro, Venecia, Berlín) con cuántas has visto y tu porra.
- **Seis grados**: el camino más corto entre dos actores, con reto aleatorio.
- **¿Cuál de estas?**: apunta con la cámara a una cartelera o una captura y te dice cuál te gustaría más.
- **Avisos en el móvil**: capítulo nuevo de tus series, algo que te va a encantar llega a tu plataforma, y el
  estreno del viernes que más encaja contigo.
- Modo oscuro (y OLED), colores de acento, accesible con teclado y lector de pantalla.

---

## CineMood frente a Kodi, Stremio y Nuvio

Kodi, [Stremio](https://www.stremio.com/) y [Nuvio](https://nuvio.tv/) son muy buenos **reproductores**: les
dices qué quieres ver y lo buscan. CineMood hace eso mismo y añade lo que ninguno hace, **ayudarte a decidir**:

| | Kodi | Stremio | Nuvio | **CineMood** |
|---|:---:|:---:|:---:|:---:|
| Addons de Stremio para fuentes y subtítulos | Los suyos | ✅ | ✅ | ✅ |
| App para Android TV con 4K, HDR y Dolby | ✅ | ✅ | ✅ | ✅ |
| «Seguir viendo» en el mismo minuto en otros aparatos | Con addons | ✅ | ✅ | ✅ |
| **Predice la nota que le pondrías** a cada título, aprendiendo de las tuyas | — | — | — | ✅ |
| **Te propone qué ver** según tu ánimo, con quién lo ves y el tiempo que tienes | — | — | — | ✅ |
| **Tu ADN de cine**: qué valoras de verdad y por qué te gustó cada una | — | — | — | ✅ |
| La interfaz de la tele **en el móvil en horizontal** (modo tele) | — | — | — | ✅ |
| Ficha con **mapa de capítulos por nota**, dónde se rodó, premios, versiones y «acaba a las…» | — | — | — | ✅ |
| **Maratones** con rutas, **premios con porra** y juegos como **Seis grados** | — | — | — | ✅ |

> Kodi, Stremio y Nuvio te dan las herramientas para ver. CineMood te dice **qué** ver, **dónde**, y te lo pone.

---

## Cómo se usa con el mando

<p align="center"><img src="docs/capturas/tele-menu-mando.jpg" alt="Menú al mantener OK sobre un cartel" width="640" /></p>

| Dónde | Botón | Qué hace |
|---|---|---|
| Cualquier fila | **Mantener OK** | Menú del título: abrir la ficha, añadir a Mi lista, marcar como vista (en «Seguir viendo», quitarlo) |
| Ficha | **▶ Ver / Reanudar** | Empieza solo con la mejor fuente (en series, por el capítulo en el que vas) |
| Ficha | **☰ Fuentes** | Elegir tú la fuente |
| Ficha | **OK** en un capítulo | Reproduce ese capítulo |
| Ficha | **🎬 Tráiler** | Tráiler a pantalla completa (OK pausa, ◀ ▶ 10 s, Atrás vuelve) |
| Reproductor | **OK** | Pausa / sigue |
| Reproductor | **◀ ▶** | Avanzar y retroceder con miniaturas |
| Reproductor | **▼** | Audio y subtítulos |
| Cualquier pantalla | **Atrás** | Vuelve; desde una pestaña, a Inicio |

---

## Instalación

### Web (móvil y ordenador)

Abre **<https://ferrerasdorado.github.io/cinemood/>** e inicia sesión.

- **iPhone**: en Safari, *Compartir → Añadir a pantalla de inicio*.
- **Android**: en Chrome, *⋮ → Instalar aplicación*.
- **Ordenador**: en Chrome o Edge, el icono de instalar de la barra de direcciones.

Las actualizaciones llegan solas: cuando hay versión nueva, la app avisa con «Actualizar».

### Android TV

1. En la tele, activa las **opciones de desarrollador** y la **depuración (inalámbrica o por red)**.
2. Desde el ordenador, con la tele en la misma red:

   ```bash
   cd android-tv
   ./compilar.sh                 # genera CineMood-TV.apk
   ./instalar.sh 192.168.1.X:5555
   ```

   `instalar.sh` la instala y la deja **precompilada**, para que vaya fluida desde el primer uso.
3. Abre CineMood en la tele e inicia sesión con la misma cuenta (solo la primera vez).

### Cuentas

Ahora mismo los **registros están cerrados temporalmente**. Si quieres probar CineMood, pide tu plaza:

<p align="center">
  <a href="https://github.com/ferrerasdorado/cinemood/issues/new?template=solicitar-acceso.yml"><img src="https://img.shields.io/badge/%F0%9F%8E%9F%EF%B8%8F%20Solicitar%20acceso-B8302D?style=for-the-badge" alt="Solicitar acceso" /></a>
</p>

Te responderemos en tu propia solicitud cuando haya una plaza (GitHub te avisa por correo). Cada cuenta solo ve
sus propios datos.

---

## Compilar y desarrollar

- **Web**: no tiene paso de compilación (HTML, CSS y JavaScript que el navegador carga tal cual). Después de
  cambiar algo en `css/` o `js/`, ejecuta `python3 herramientas/versionar.py` para que los móviles descarguen la
  versión nueva.
- **Tele**: JDK 17 y el SDK de Android; `android-tv/compilar.sh` compila y firma la APK.
- **Base de datos**: los SQL de `supabase/` se ejecutan en el SQL Editor de Supabase.
- **Pruebas** de extremo a extremo con Playwright (sin tocar ninguna cuenta real):

  ```bash
  npm install --no-save playwright && npx playwright install chromium
  node pruebas/e2e.js                          # «Ver», fuentes, reproductor… como un iPhone
  DISP="Desktop Chrome" node pruebas/e2e.js    # lo mismo en el ordenador
  node pruebas/e2e-modo-tele.js                # el modo tele en un iPhone en horizontal
  ```

La guía técnica completa (estructura de archivos, cómo funciona «Ver», el NAS, la app de la tele…) está en
**[docs/DESARROLLO.md](docs/DESARROLLO.md)**, y el historial de cambios en **[CHANGELOG.md](CHANGELOG.md)**.

---

## Cómo está hecho

```
 Móvil / ordenador (PWA)          Android TV (app nativa)
 HTML + CSS + JavaScript          Kotlin + Compose para TV + Media3
          │                                   │
          └──────────────┬────────────────────┘
                         ▼
                     Supabase
   ├─ Auth: inicio de sesión (registros cerrados por ahora)
   ├─ Postgres + RLS: lista, notas, progreso, addons… (cada cuenta solo lo suyo)
   ├─ Realtime: «Reproducir en la tele» (móvil → tele al momento)
   └─ Edge Functions: proxys de TMDB y OMDb, avisos push, Top 10 y gestión de cuentas
                         │
                         ▼
   TMDB (catálogo) · tus addons de Stremio (fuentes y subtítulos) · YouTube (tráileres)
```

- **Web**: JavaScript sin frameworks, un archivo por apartado (`js/`), service worker para abrir al instante y
  avisos push. Reproductor integrado con `<video>`, **hls.js** y **mpegts.js**.
- **Recomendaciones**: un modelo de regresión que se entrena en tu propio dispositivo con tus notas y se guarda
  en tu cuenta (los avisos de «te va a encantar» lo usan desde el servidor).
- **Tele**: Compose para TV con el foco gestionado a mano para que el mando nunca se pierda, **Media3 (ExoPlayer)**
  con el descodificador de audio **FFmpeg**, OkHttp, Coil y un cliente propio del protocolo Phoenix de Supabase
  Realtime para recibir lo que mandas desde el móvil.

---

## Seguridad y privacidad

- **Ninguna clave secreta en el código.** Las únicas que van en la web son públicas por diseño: la
  *publishable key* de Supabase (no da acceso a nada por sí sola) y la clave pública de los avisos push.
- **Cada cuenta solo ve lo suyo**: todas las tablas tienen seguridad por filas (RLS) en el servidor.
- **Las claves de TMDB y OMDb no salen nunca al navegador**: el catálogo y las notas de IMDb y Metacritic pasan
  por funciones de Supabase (`tmdb-proxy` y `omdb-proxy`) que además comprueban que la sesión es de una cuenta
  autorizada.
- **Registros cerrados** y lista de cuentas permitidas: aunque alguien se saltara la pantalla de entrada, el
  servidor no le daría catálogo ni datos.
- Las claves de servicio, de los avisos push y del NAS viven en los secretos de Supabase y en archivos que
  **no se suben** al repositorio (`.gitignore`).
- Tus addons pueden llevar dentro tu acceso a un servicio debrid: se guardan en **tu** cuenta y la app avisa de
  que no compartas sus enlaces.

---

## Créditos

- **[TMDB](https://www.themoviedb.org/)**: catálogo, imágenes, repartos y tráileres.
  *This product uses the TMDB API but is not endorsed or certified by TMDB.*
- **[Supabase](https://supabase.com/)**: cuentas, base de datos, tiempo real y funciones.
- **[Stremio](https://www.stremio.com/)**: el protocolo de addons que usa CineMood para fuentes y subtítulos.
- **[Wikipedia](https://www.wikipedia.org/) y [Wikidata](https://www.wikidata.org/)**: resúmenes, premios,
  lugares de rodaje, versiones y remakes.
- **[OMDb](https://www.omdbapi.com/)**: notas de IMDb y Metacritic.
- **[Leaflet](https://leafletjs.com/)** con mapas de **Esri**, **[world-atlas](https://github.com/topojson/world-atlas)**
  y **topojson**: los mapas.
- **[hls.js](https://github.com/video-dev/hls.js)** y **[mpegts.js](https://github.com/xqq/mpegts.js)**:
  reproducción en el navegador. **[Tesseract.js](https://tesseract.projectnaptha.com/)**: leer carteles con la cámara.
- **[Media3 / ExoPlayer](https://developer.android.com/media/media3)** (Apache 2.0; el lector de MKV de
  `android-tv/src/es/cinemood/tv/mkv/` es una versión adaptada del suyo) y el
  **[descodificador FFmpeg de Jellyfin](https://github.com/jellyfin/jellyfin-androidx-media)**.
- Tipografías **Satoshi** y **Cabinet Grotesk** de [Indian Type Foundry](https://www.indiantypefoundry.com/)
  vía [Fontshare](https://www.fontshare.com/) (ITF Free Font License, incluida en `android-tv/assets/licencias/`).

---

## Licencia

CineMood es software libre: puedes redistribuirlo y modificarlo bajo los términos de la
**GNU General Public License v3.0** publicada por la Free Software Foundation. Se distribuye con la esperanza de
que sea útil, pero **sin ninguna garantía**. El texto completo está en [LICENSE](LICENSE).

Las bibliotecas y tipografías de terceros mantienen sus propias licencias (Apache 2.0, MIT, ITF FFL…).

---

## Aviso legal

CineMood **no aloja, no sube y no distribuye contenido**. Es un cliente que consulta servicios de terceros que
configura cada persona con sus propias cuentas y addons. Cada uno es responsable de cumplir las leyes de su país
y las condiciones de los servicios que use. CineMood no tiene relación con TMDB, Stremio, YouTube, las
plataformas de streaming ni ninguno de los servicios mencionados.
