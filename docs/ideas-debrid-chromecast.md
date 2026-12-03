# Ideas pendientes de valorar: asistente de debrid y Chromecast/AirPlay

Notas de una sesión de análisis (diciembre 2026) comparando CineMood con Stremio, Nuvio, Netflix, HBO Max y Disney+. Nada de esto está implementado todavía — es para decidir con calma si se hace y en qué orden.

## De dónde sale esto

Al comparar con esos servicios, la lista completa de cosas que ellos tienen y CineMood no (confirmado mirando el código, no a ojo) era:

1. Control parental / PIN por perfil
2. Chromecast / AirPlay estándar
3. Ver juntos a distancia (Watch Party / GroupWatch)
4. Saltar intro / recap automático
5. Descargas offline gestionadas por la app (más allá de "abrir en VLC")
6. Sincronización con Trakt
7. Debrid (Real-Debrid / AllDebrid / Premiumize) como en Nuvio

El README ya tiene su propia tabla comparativa con Kodi/Stremio/Nuvio (addons, 4K/HDR, seguir viendo, etc. como iguales; valoración prevista, recomendación por contexto, Modo TV, maratones/porra/seis grados como exclusivos de CineMood) — esa parte no se repite aquí.

Dado que CineMood es para la familia/amigos cercanos y no un servicio público con desconocidos, el **1 y el 4** son los que tienen uso real pendiente; el **2 y el 3** tienen uso pero menos frecuente; el 5, 6 y 7 encajan peor con el tamaño del proyecto (Trakt y debrid sobre todo son soluciones pensadas para audiencias grandes y anónimas).

De esa lista, se profundizó en el **2 (Chromecast/AirPlay)** y el **7 (debrid)**.

## 7. Debrid (Real-Debrid / AllDebrid / Premiumize)

**Lo que ya existe hoy:** CineMood es un cliente del protocolo de addons de Stremio — nunca resuelve torrents él mismo, solo pinta lo que el addon devuelve. Si el addon (p. ej. Torrentio) está configurado con una clave de Real-Debrid/AllDebrid, el `stream` que llega ya trae una URL directa, y el código **ya lo detecta y lo etiqueta**: `_fteMetadatos` en `js/fuentes.js` busca justo los prefijos `AD+`/`RD+`/`PM+` que pone Torrentio cuando el enlace ya está cacheado en el debrid, y lo marca como "⚡ Al instante".

**Lo que falta no es soporte, es comodidad para configurarlo.** Hoy, para tener debrid hay que ir a la web de Torrentio, meter la clave allí, y pegar en "Mis addons" (`js/addons.js`) la URL larga que genera. Lo que sí se podría construir:

- Un asistente dentro de "Mis addons": un formulario "Proveedor + clave" que genere esa URL de Torrentio y la instale solo, sin salir de CineMood.
- Esto es un cambio pequeño: un formulario + una plantilla de URL. No es una integración nueva con la API de ningún debrid, ni tocar cómo se reproduce nada.
- El NAS (`js/nas.js`, `nas/cinemood_nas.py`) no se toca — es una ruta aparte, solo para torrents.

**Conclusión:** factible y barato, pero el beneficio es sobre todo de onboarding (menos pasos para configurar algo que ya funciona), no una función nueva de verdad.

## 2. Chromecast / AirPlay

Aquí hay que separar los dos, porque pesan muy distinto.

### AirPlay (solo Safari/iOS)

Pequeño. El vídeo ya es un `<video>` normal (`#visor-video` en `index.html`); añadir un botón que llame a `webkitShowPlaybackTargetPicker()` es casi todo el trabajo. Eso sí: solo sirve para lo que YA se reproduce en Safari hoy (lo que ya sale como "▶ Se ve aquí" en la hoja de fuentes); no arregla nada que ahora falle en el navegador.

### Chromecast de verdad (enviar desde el móvil/web a un Chromecast)

Más grande, pero factible sin servidor propio: SDK de envío de Google (`cast_sender.js`), un botón de cast, y el "Styled Media Receiver" de Google (gratis, no hay que programar ni alojar un receptor).

El problema no es de código, es de formato: **el propio Chromecast descarga la URL él solo**, directo del origen, sin pasar por el navegador. Eso implica:

- Nada de `proxyHeaders` (fuentes que ya se bloquean hoy por necesitar cabeceras especiales) — seguirían sin poder enviarse.
- Solo contenedores mp4 / WebM / HLS (m3u8) / DASH. **Nada de MKV ni AVI** — y MKV es el formato más habitual en los resultados de torrents/addons, incluidos muchos que hoy SÍ se ven bien en el navegador (porque el navegador lo descodifica con MSE, cosa que el receptor de Chromecast no sabe hacer).
- Los subtítulos tendrían que ir como pista WebVTT aparte.

En la práctica, el Chromecast real solo "encendería" para una parte de las fuentes — justo las que ya son mp4/HLS limpias, que suelen coincidir con las que vienen de un debrid. Aquí es donde el 7 ayuda al 2: cuantas más fuentes limpias por debrid, más cosas serán "enviables" a Chromecast. Para torrents crudos en MKV seguiría sin poder, con un aviso tipo "no se puede enviar a Chromecast: formato MKV", en la misma línea que el "Mejor en VLC" que ya existe.

**Matiz importante:** para un Chromecast con Google TV (el palo que lleva Android TV dentro), ya existe algo mejor que esto — instalar la app nativa de CineMood, que usa ExoPlayer y sí traga MKV/DTS/lo que sea, con la interfaz completa de la app. El Chromecast genérico solo aporta para los Chromecast "tontos" (sin Google TV) o teles con Chromecast integrado, y como atajo rápido sin abrir otra app — no sustituye a la app de Android TV.

**Conclusión:** factible, sin necesitar servidor propio, pero con cobertura parcial por el límite de formatos del receptor de Chromecast. Hay que avisar claramente cuándo una fuente no se puede enviar, igual que ya se hace con VLC.

## Resumen para decidir

| | Esfuerzo | Qué gana de verdad |
|---|---|---|
| Asistente de debrid | Bajo (un formulario) | Menos fricción para algo que ya funciona |
| AirPlay | Bajo (un botón) | Solo Safari/iOS, solo lo que ya se ve en el navegador |
| Chromecast | Medio (SDK + botón + registrar app en Google) | Cobertura parcial (no MKV); no mejora nada en los Chromecast con Google TV, que ya tienen la app nativa |

Pendiente: decidir si se hace alguno de los dos, los dos, o ninguno por ahora.
