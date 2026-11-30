<div align="center">

<img src="icon-512.png" alt="CineMood" width="140" />

# CineMood

**Qué ver según cómo te sientes. En el móvil, en el ordenador y en Android TV.**

CineMood aprende de tus valoraciones y te dice qué valoración le darías a cada película o serie antes de verla.
Te propone qué ver esta noche según tu ánimo, tu tiempo y tus plataformas, y cuando lo eliges, lo pone:
busca en tus addons la mejor fuente para el aparato en el que estás y empieza.

[![Web](https://img.shields.io/badge/web-ferrerasdorado.github.io%2Fcinemood-B8302D?logo=googlechrome&logoColor=white)](https://ferrerasdorado.github.io/cinemood/)
[![Solicitar acceso](https://img.shields.io/badge/%F0%9F%8E%9F%EF%B8%8F-solicitar%20acceso-555)](https://github.com/ferrerasdorado/cinemood/issues/new?template=solicitar-acceso.yml)
![PWA](https://img.shields.io/badge/PWA-iPhone%20%C2%B7%20Android%20%C2%B7%20ordenador-5A0FC8?logo=pwa&logoColor=white)
![Android TV](https://img.shields.io/badge/Android%20TV-app%20nativa-3DDC84?logo=androidtv&logoColor=white)
![Kotlin](https://img.shields.io/badge/Kotlin-Compose%20para%20TV-7F52FF?logo=kotlin&logoColor=white)
![Versión](https://img.shields.io/badge/versi%C3%B3n-3.0-B8302D)
![Licencia](https://img.shields.io/badge/licencia-GPL--3.0-blue)

<img src="docs/capturas/tele-inicio.jpg" alt="Inicio de CineMood en Android TV" width="900" />

</div>

---

## Índice

- [Qué es CineMood](#qué-es-cinemood)
  - [Novedades de la 3.0](#novedades-de-la-30)
- [Funciones](#funciones)
  - [La web, en el móvil y en el ordenador](#la-web-en-el-móvil-y-en-el-ordenador)
  - [Te conoce: tu valoración prevista](#te-conoce-tu-valoración-prevista)
  - [¿Qué vemos esta noche?](#qué-vemos-esta-noche)
  - [Fichas de películas y series](#fichas-de-películas-y-series)
  - [Ver: tus addons y la mejor fuente](#ver-tus-addons-y-la-mejor-fuente)
  - [La app de Android TV](#la-app-de-android-tv)
  - [El móvil y Android TV, juntos](#el-móvil-y-android-tv-juntos)
  - [Modo tele en el móvil](#modo-tele-en-el-móvil)
  - [Mi lista, Tú y mucho más](#mi-lista-tú-y-mucho-más)
- [CineMood frente a Kodi, Stremio y Nuvio](#cinemood-frente-a-kodi-stremio-y-nuvio)
- [Cómo se usa con el mando](#cómo-se-usa-con-el-mando)
- [Instalación](#instalación)
- [Qué necesitas](#qué-necesitas)
- [Preguntas frecuentes](#preguntas-frecuentes)
- [Compilar y desarrollar](#compilar-y-desarrollar)
- [Cómo está hecho](#cómo-está-hecho)
- [Hoja de ruta](#hoja-de-ruta)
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
- **El modo tele**: la interfaz de Android TV dentro del móvil puesto en horizontal.

Lo que haces en un sitio aparece en los demás: tu lista, tus valoraciones, tus addons y **por dónde vas** en cada
película o capítulo. Empiezas una serie en Android TV y la sigues en el móvil en el mismo minuto.

### Novedades de la 3.0

- 📺 **App de Android TV nativa**, con reproductor propio (4K, HDR, Dolby Vision, Dolby y DTS a la barra).
- 📱 **Modo tele en el móvil**: la interfaz de Android TV en el móvil puesto en horizontal.
- 🔁 **«Seguir viendo» compartido** entre Android TV, móvil y ordenador, en el mismo minuto.
- 📲 **Reproducir en la tele** desde la ficha del móvil, al momento y sin Chromecast.
- ✨ Ficha nueva en la web: **luz ambiente**, **póster 3D**, **mapa de capítulos**, cuenta atrás e índice fijo.
- 🎬 **Tráiler dentro de la app** de Android TV, sin saltar a YouTube.

Todo el historial está en [CHANGELOG.md](CHANGELOG.md).

---

## Funciones

### La web, en el móvil y en el ordenador

<table>
<tr>
<td width="50%"><img src="docs/capturas/web-inicio-oscuro.jpg" alt="Inicio en el ordenador, tema oscuro" /></td>
<td width="50%"><img src="docs/capturas/web-inicio-claro.jpg" alt="Inicio en el ordenador, tema claro" /></td>
</tr>
<tr>
<td align="center"><sub>Tema oscuro…</sub></td>
<td align="center"><sub>…o claro, con un toque en 🌙 / ☀️</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/capturas/web-ficha.jpg" alt="Ficha de Matrix con luz ambiente" /></td>
<td width="50%"><img src="docs/capturas/web-mapa-capitulos.jpg" alt="Mapa de capítulos de Breaking Bad" /></td>
</tr>
<tr>
<td align="center"><sub>Ficha con luz ambiente, «si empiezas ya, acaba a las…» e índice de secciones</sub></td>
<td align="center"><sub>Mapa de capítulos por valoración y los mejor valorados</sub></td>
</tr>
</table>

<table>
<tr>
<td width="33%"><img src="docs/capturas/movil-ficha.jpg" alt="Ficha en el móvil" /></td>
<td width="33%"><img src="docs/capturas/movil-descubre.jpg" alt="Descubre en el móvil" /></td>
<td width="33%"><img src="docs/capturas/movil-mi-lista.jpg" alt="Mi lista en el móvil" /></td>
</tr>
<tr>
<td align="center"><sub>Ficha</sub></td>
<td align="center"><sub>Descubre</sub></td>
<td align="center"><sub>Mi lista</sub></td>
</tr>
</table>

- Funciona en cualquier navegador y **se instala como una app** en el iPhone, Android o el ordenador.
- **Tema claro u oscuro** con un toque, menú inferior en el móvil y barra arriba en el ordenador.
- Abre al instante y avisa cuando hay versión nueva.

### Te conoce: tu valoración prevista

<table>
<tr>
<td width="50%"><img src="docs/capturas/tele-te-va-a-encantar.jpg" alt="Te va a encantar" /></td>
<td width="50%"><img src="docs/capturas/movil-esta-noche.jpg" alt="Esta noche: «Le pondrías un 9,2»" /></td>
</tr>
</table>

<p align="center"><img src="docs/capturas/tele-ficha-para-ti.jpg" alt="Ficha con «Para ti 8,6»: la valoración que le darías" width="760" /></p>

- Con cada valoración que das (del 1 al 10), CineMood entrena un **modelo de tus gustos**: géneros, directores,
  actores, época, país, duración y cómo valora el público. Con él predice **cuánto le pondrías** a cualquier título:
  «Para ti 8,7».
- La valoración prevista sale en los carteles, en la ficha («Le pondrías un 9») y ordena las propuestas.
- **Te va a encantar**: lo que mejor encaja contigo entre lo popular, lo mejor valorado y lo que es tendencia,
  sin lo que ya has visto.
- **Tu ADN de cine**, **por qué te gustó** (los motivos al puntuar) y **lo que valoras de verdad**.
- Nada de dibujos animados en lo que te propone (si quieres animación, está en su propia fila).

### ¿Qué vemos esta noche?

<p align="center"><img src="docs/capturas/tele-esta-noche.jpg" alt="¿Qué vemos esta noche?" width="760" /></p>

- Eliges **cómo te sientes** (aburrido, triste, contento, estresado, romántico, pensativo), **con quién lo ves**
  (solo, en pareja, en familia, con amigos) y **cuánto tiempo tienes**, y te propone **tres títulos** ordenados por
  la valoración que le darías. «Otras 3» si no te convencen.
- En la web, además, solo en **tus plataformas** (Netflix, Prime Video, Disney+, Max, Movistar+…) y con lo que
  dura cada uno.
- **Sorpréndeme**: un título bien valorado al azar, según un ánimo al azar.

### Fichas de películas y series

<table>
<tr>
<td width="50%"><img src="docs/capturas/tele-ficha.jpg" alt="Ficha de Matrix en Android TV" /></td>
<td width="50%"><img src="docs/capturas/tele-serie.jpg" alt="Ficha de una serie con sus capítulos" /></td>
</tr>
</table>

- Logo oficial, valoración del público, edad recomendada, duración, frase promocional, **tu valoración** o la que le darías.
- **Tráiler** dentro de la app (en Android TV, a pantalla completa y sin saltar a YouTube).
- Series con **temporadas y capítulos**, por dónde vas y capítulos vistos sincronizados.
- **Reparto**, **saga en orden** (con «esta» marcada) y **más como esta**.
- En la web, además:
  - **luz ambiente** con el color del póster y **póster 3D** que se inclina con el ratón o el móvil;
  - **índice de secciones** fijo arriba;
  - **«si empiezas ya, acaba a las 23:40»** y cuenta atrás de los estrenos;
  - **mapa de calor de capítulos** por valoración (toca uno y te lleva a él);
  - **dónde verla** en tus plataformas, **dónde se rodó** en un mapa, premios, IMDb y Metacritic, Wikipedia,
    **versiones y remakes**, **¿qué versión ver?** (montajes del director, ediciones extendidas) y
    **lo que pasó hasta ahora** en una serie.

### Ver: tus addons y la mejor fuente

<p align="center"><img src="docs/capturas/tele-fuentes.jpg" alt="Elegir fuente" width="760" /></p>

- CineMood habla el **protocolo de addons de Stremio**: añades los tuyos (por ejemplo Torrentio con tu servicio
  debrid, o addons de subtítulos) y se guardan en tu cuenta, para todos tus aparatos.
- **▶ Ver elige solo**: pregunta a todos tus addons a la vez y empieza con la mejor fuente **para ese aparato**:
  - primero lo que el debrid tiene listo («⚡ Al instante»), en castellano, y en buena calidad;
  - en **Android TV**, casi todo vale (MKV, 4K, HDR, Dolby Vision, audio Dolby y DTS directo a la barra de sonido);
  - en el **iPhone o el navegador**, solo lo que ese navegador puede reproducir: CineMood lee del nombre del
    archivo el contenedor y los códecs y se lo pregunta al propio navegador (`canPlayType`). Se salta las MKV o
    el audio DTS en Safari, por ejemplo.
- Si una fuente no arranca, **pasa sola a la siguiente**.
- **☰ Fuentes** para elegir tú: filtros de idioma (castellano, latino, inglés + subtítulos en español),
  calidad, búsqueda y etiquetas claras (⚡ Al instante, 4K, HDR, tamaño, semillas, temporada completa…).
- En el navegador, lo que no se puede ver ahí se abre en **VLC** con un toque.

### La app de Android TV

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
  tus addons), avance con miniaturas, **siguiente capítulo** en los créditos, audio por FFmpeg cuando Android TV no
  puede, Dolby Vision y ajuste a 24 Hz.
- **Seguir viendo** también en la pantalla de inicio de Android TV.
- Rápida en descodificadores modestos: perfil de arranque precompilado, caché en disco e imágenes ligeras.

<p align="center"><img src="docs/capturas/tele-descubre.jpg" alt="Descubre por plataforma" width="760" /></p>

### El móvil y Android TV, juntos

- **Reproducir en la tele**: cuando la app de Android TV está abierta, la ficha del móvil enseña
  «📺 Reproducir en la tele». Al pulsarlo, Android TV abre ese título y empieza, en tiempo real (sin Chromecast).
- **Seguir viendo** compartido: el minuto exacto viaja contigo entre Android TV, el móvil y el ordenador.
- Tu **lista**, tus **valoraciones**, tus **addons** y los **capítulos vistos** son los mismos en todos lados.

### Modo tele en el móvil

<table>
<tr>
<td width="50%"><img src="docs/capturas/web-modo-tele.jpg" alt="Modo tele en el ordenador, con el tráiler de fondo" /></td>
<td width="50%"><img src="docs/capturas/movil-modo-tele.jpg" alt="Ficha en el modo tele del móvil en horizontal" /></td>
</tr>
</table>

- El botón **📺** convierte la web en la interfaz de Android TV: portada con tráiler, filas de carteles con tu valoración
  prevista, Top 10 y una ficha igual que la de Android TV.
- En Android se pone a **pantalla completa y en horizontal**; en el iPhone te pide girarlo.
- «Ver» empieza solo con una fuente que el móvil puede reproducir; **📱 Modo normal** para volver.

### Mi lista, Tú y mucho más

- **Mi lista**: pendientes y vistas, puntuaciones del 1 al 10, colecciones, gestos en el móvil (desliza para marcar
  como vista o quitar), resumen y copia de seguridad.
- **Tú**: estadísticas, **tu año en cine**, actividad y evolución de tus gustos, **la red de tu cine** (un mapa
  de lo que has visto y cómo se conecta), logros, puntuar rápido y «¿la has visto?».
- **Especiales**: maratones de **Marvel** y **X-Men** con rutas (completa, sin opcionales, solo las clave) y los
  **premios** (Óscar, Goya, Cannes, BAFTA, Globos de Oro, Venecia, Berlín) con cuántas has visto y tu porra.
- **Seis grados**: el camino más corto entre dos actores, con reto aleatorio.
- **¿Cuál de estas?**: apunta con la cámara a una cartelera o una captura y te dice cuál te gustaría más.
- **Avisos en el móvil**: capítulo nuevo de tus series, algo que te va a encantar llega a tu plataforma, y el
  estreno del viernes que más encaja contigo.
- **Tema claro u oscuro** en la web: se cambia con un toque en 🌙 / ☀️ (arriba en el móvil y en el ordenador) y se
  recuerda; por defecto sigue el del sistema. Además, **negro puro** para pantallas OLED y varios **colores de acento**.
- Accesible con teclado y lector de pantalla, y se puede hacer zoom.

---

## CineMood frente a Kodi, Stremio y Nuvio

Kodi, [Stremio](https://www.stremio.com/) y [Nuvio](https://nuvio.tv/) son muy buenos **reproductores**: les
dices qué quieres ver y lo buscan. CineMood hace eso mismo y añade lo que ninguno hace, **ayudarte a decidir**:

| | Kodi | Stremio | Nuvio | **CineMood** |
|---|:---:|:---:|:---:|:---:|
| Addons de Stremio para fuentes y subtítulos | Los suyos | ✅ | ✅ | ✅ |
| App para Android TV con 4K, HDR y Dolby | ✅ | ✅ | ✅ | ✅ |
| «Seguir viendo» en el mismo minuto en otros aparatos | Con addons | ✅ | ✅ | ✅ |
| **Predice la valoración que le darías** a cada título, aprendiendo de las tuyas | — | — | — | ✅ |
| **Te propone qué ver** según tu ánimo, con quién lo ves y el tiempo que tienes | — | — | — | ✅ |
| **Tu ADN de cine**: qué valoras de verdad y por qué te gustó cada una | — | — | — | ✅ |
| La interfaz de Android TV **en el móvil en horizontal** (modo tele) | — | — | — | ✅ |
| Ficha con **mapa de capítulos por valoración**, dónde se rodó, premios, versiones y «acaba a las…» | — | — | — | ✅ |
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

1. En Android TV, activa las **opciones de desarrollador** y la **depuración (inalámbrica o por red)**.
2. Desde el ordenador, con Android TV en la misma red:

   ```bash
   cd android-tv
   ./compilar.sh                 # genera CineMood-TV.apk
   ./instalar.sh 192.168.1.X:5555
   ```

   `instalar.sh` la instala y la deja **precompilada**, para que vaya fluida desde el primer uso.
3. Abre CineMood en Android TV e inicia sesión con la misma cuenta (solo la primera vez).

### Cuentas

Ahora mismo los **registros están cerrados temporalmente**. Si quieres probar CineMood, pide tu plaza:

<p align="center">
  <a href="https://github.com/ferrerasdorado/cinemood/issues/new?template=solicitar-acceso.yml"><img src="https://img.shields.io/badge/%F0%9F%8E%9F%EF%B8%8F%20Solicitar%20acceso-B8302D?style=for-the-badge" alt="Solicitar acceso" /></a>
</p>

Te responderemos en tu propia solicitud cuando haya una plaza (GitHub te avisa por correo). Cada cuenta solo ve
sus propios datos.

---

## Qué necesitas

| | ¿Obligatorio? | Para qué |
|---|---|---|
| **Una cuenta de CineMood** | Sí | Entrar, y que tu lista, valoraciones y progreso te sigan a todos lados. [Pide acceso](https://github.com/ferrerasdorado/cinemood/issues/new?template=solicitar-acceso.yml) |
| **Un navegador actual** (Safari, Chrome, Edge, Firefox) | Sí, para la web | Usar CineMood en el móvil o el ordenador |
| **Una tele con Android TV 7 o posterior** | No | La app de Android TV (Google TV, Chromecast con Google TV, descodificadores Android TV…) |
| **Addons de Stremio** con fuentes | Solo para ver | Que «Ver» encuentre dónde reproducir. Sin ellos, CineMood sigue recomendando, puntuando y llevando tu lista |
| **Un servicio debrid** configurado en tu addon | No | Que las fuentes salgan «⚡ Al instante» y a máxima velocidad |

---

## Preguntas frecuentes

<details>
<summary><b>¿Es gratis?</b></summary>

Sí. CineMood no cobra nada ni tiene publicidad. Lo único de pago, si lo usas, es tu propio servicio debrid.
</details>

<details>
<summary><b>¿Puedo usarlo solo para que me recomiende, sin ver nada?</b></summary>

Claro. Recomendar, puntuar, tu lista, los especiales y las estadísticas funcionan sin ningún addon. Los addons
solo hacen falta para el botón «Ver».
</details>

<details>
<summary><b>¿Cuántas valoraciones necesita para acertar?</b></summary>

Empieza a predecir a partir de 8 valoraciones, y cuantas más das, mejor afina. La predicción se calcula con tus propias valoraciones,
no con las de otras personas.
</details>

<details>
<summary><b>¿Por qué en el iPhone algunas fuentes no se ven y en Android TV sí?</b></summary>

Safari no abre archivos MKV ni algunos audios (DTS, TrueHD). Android TV tiene su propio reproductor y abre de todo.
Por eso, en el iPhone, «Ver» elige solo fuentes que Safari puede reproducir, y las demás te las ofrece para
abrirlas en VLC.
</details>

<details>
<summary><b>¿Necesito Chromecast para mandar algo a Android TV?</b></summary>

No. Con la app de CineMood abierta en Android TV, la ficha del móvil enseña «📺 Reproducir en la tele» y Android TV
empieza al momento. Funciona por internet, con tu cuenta, sin estar emparejados.
</details>

<details>
<summary><b>¿Qué pasa con mis datos?</b></summary>

Se guardan en tu cuenta y solo los ve tu cuenta. CineMood no los comparte con nadie, no tiene publicidad y no usa
analíticas de terceros. Más detalles en [Seguridad y privacidad](#seguridad-y-privacidad).
</details>

<details>
<summary><b>¿Cómo consigo una cuenta?</b></summary>

Los registros están cerrados temporalmente. Pide tu plaza con el
[formulario de solicitud](https://github.com/ferrerasdorado/cinemood/issues/new?template=solicitar-acceso.yml) y
te responderemos allí mismo.
</details>

---

## Compilar y desarrollar

- **Web**: no tiene paso de compilación (HTML, CSS y JavaScript que el navegador carga tal cual). Después de
  cambiar algo en `css/` o `js/`, ejecuta `python3 herramientas/versionar.py` para que los móviles descarguen la
  versión nueva.
- **Android TV**: JDK 17 y el SDK de Android; `android-tv/compilar.sh` compila y firma la APK.
- **Pruebas** de extremo a extremo con Playwright (sin tocar ninguna cuenta real):

  ```bash
  npm install --no-save playwright && npx playwright install chromium
  node pruebas/e2e.js                          # «Ver», fuentes, reproductor… como un iPhone
  DISP="Desktop Chrome" node pruebas/e2e.js    # lo mismo en el ordenador
  node pruebas/e2e-modo-tele.js                # el modo tele en un iPhone en horizontal
  ```

El historial de cambios está en **[CHANGELOG.md](CHANGELOG.md)**.

---

## Cómo está hecho

```
 Móvil / ordenador (PWA)          Android TV (app nativa)
 HTML + CSS + JavaScript          Kotlin + Compose para TV + Media3
          │                                   │
          └──────────────┬────────────────────┘
                         ▼
                 Servidor de CineMood
   ├─ Cuentas: inicio de sesión (registros cerrados por ahora)
   ├─ Base de datos: lista, valoraciones, progreso, addons… (cada cuenta solo lo suyo)
   ├─ Tiempo real: «Reproducir en la tele» (móvil → Android TV al momento)
   └─ Funciones: catálogo, valoraciones externas, avisos push y Top 10
                         │
                         ▼
   TMDB (catálogo) · tus addons de Stremio (fuentes y subtítulos) · YouTube (tráileres)
```

- **Web**: JavaScript sin frameworks, un archivo por apartado (`js/`), service worker para abrir al instante y
  avisos push. Reproductor integrado con `<video>`, **hls.js** y **mpegts.js**.
- **Recomendaciones**: un modelo de regresión que se entrena en tu propio dispositivo con tus valoraciones y se guarda
  en tu cuenta (los avisos de «te va a encantar» lo usan desde el servidor).
- **Android TV**: Compose para TV con el foco gestionado a mano para que el mando nunca se pierda, **Media3 (ExoPlayer)**
  con el descodificador de audio **FFmpeg**, OkHttp, Coil y una conexión en tiempo real propia para recibir lo que
  mandas desde el móvil.

### Tecnologías

| Parte | Con qué está hecha |
|---|---|
| Web y modo tele | HTML, CSS y JavaScript sin frameworks · Service Worker (PWA) · Web Push · hls.js · mpegts.js · Leaflet |
| App de Android TV | Kotlin · Jetpack Compose para TV · Media3 (ExoPlayer) + FFmpeg · OkHttp · Coil |
| Cuentas y datos | Servidor propio: cuentas, base de datos con seguridad por filas, tiempo real y funciones |
| Datos de cine | TMDB · OMDb · Wikipedia y Wikidata · YouTube |
| Pruebas | Playwright (de extremo a extremo, en iPhone y ordenador) |

### Estructura del proyecto

```
index.html            La web: todas las pantallas
css/  js/             Estilos y lógica, un archivo por apartado (ficha, fuentes, reproductor, modo-tele…)
sw.js  manifest.json  La parte de app instalable (PWA)
android-tv/           La app nativa de Android TV (Kotlin)
pruebas/              Pruebas automáticas con Playwright
docs/                 Capturas
```

---

## Hoja de ruta

Ideas para las próximas versiones:

- Entrar en Android TV **escaneando un QR** con el móvil, sin escribir la contraseña con el mando.
- **Temporizador** para apagar al terminar el capítulo.
- **Perfiles** dentro de una misma cuenta, con sus propias valoraciones y recomendaciones.
- Más idiomas además del español.

---

## Seguridad y privacidad

- **Ninguna clave secreta en el código.** Las únicas que van en la web son públicas por diseño: la
  clave pública del servidor (no da acceso a nada por sí sola) y la clave pública de los avisos push.
- **Cada cuenta solo ve lo suyo**: todas las tablas tienen seguridad por filas (RLS) en el servidor.
- **Las claves de TMDB y OMDb no salen nunca al navegador**: el catálogo y las valoraciones de IMDb y Metacritic pasan
  por funciones del servidor que además comprueban que la sesión es de una cuenta
  autorizada.
- **Registros cerrados** y lista de cuentas permitidas: aunque alguien se saltara la pantalla de entrada, el
  servidor no le daría catálogo ni datos.
- Las claves privadas viven en los secretos del servidor y en archivos que **no se suben** al repositorio.
- Tus addons pueden llevar dentro tu acceso a un servicio debrid: se guardan en **tu** cuenta y la app avisa de
  que no compartas sus enlaces.

---

## Créditos

- **[TMDB](https://www.themoviedb.org/)**: catálogo, imágenes, repartos y tráileres.
  *This product uses the TMDB API but is not endorsed or certified by TMDB.*
- **[Stremio](https://www.stremio.com/)**: el protocolo de addons que usa CineMood para fuentes y subtítulos.
- **[Wikipedia](https://www.wikipedia.org/) y [Wikidata](https://www.wikidata.org/)**: resúmenes, premios,
  lugares de rodaje, versiones y remakes.
- **[OMDb](https://www.omdbapi.com/)**: valoraciones de IMDb y Metacritic.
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
