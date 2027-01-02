# Addons · fases 1 y 2 (identidad, alias, pausa · diagnóstico y reintentos)

Fecha: 2027-01-02. Encargo: `CineMood-Addons-Claude.md`.

## Punto de partida

| Parte | Dónde | Commit de partida |
|---|---|---|
| Web (PWA) | worktree nuevo de `origin/main`, rama `addons-diagnostico` (sin push) | `def4762` |
| Android TV | `android-tv/` de la carpeta TRABAJO (3.41–3.50 sin commit) | `main` local `dee6df9` |

Commits de la web: `f39abb5` (fase 1), `2049b28` (fase 2) y el de este documento.
La TV queda **sin commit**, como las versiones anteriores (versión local 3.51, código 61, sin publicar).

## Qué hace

**Fase 1.** Cada addon instalado tiene un id propio (el `id` de `mis_addons`; los buscadores internos usan `int:<nombre>`).
Dos addons con el mismo nombre se muestran «X 1», «X 2» en un orden fijo (fecha de instalación y luego id).
Alias (hasta 40 caracteres, solo web) y pausa reversible: pausar no borra nada, un addon en pausa no se consulta para fuentes ni subtítulos, y se sincroniza entre dispositivos.
Si la migración no está aplicada, la pausa y el alias se guardan solo en ese dispositivo y se marca «Sin sincronizar».
Los datos de otra cuenta no se mezclan; un addon borrado en otro dispositivo no resucita.

**Fase 2.** Cada consulta real a un addon guarda un intento (resultado, ms, nº de fuentes, total, si se recortó, inicial o reintento) durante 30 días y 500 intentos por addon, sin URL ni hashes.
Los tipos de fallo son: sin respuesta (timeout), HTTP, red, formato, cancelada e incompatible; una respuesta vacía válida no cuenta como fallo.
Se puede reintentar uno o todos los fallidos; el reintento espera hasta 15 s y se salta la caché.
Se respeta `Retry-After` (con cuenta atrás), se marca «Revisar» tras 3 fallos técnicos seguidos (nunca pausa solo), y «+500» procesa más resultados de un addon que devolvió más de 500.
El orden de llegada no cambia el resultado agrupado.

## Archivos

Web: `js/addons-nucleo.js` (nuevo, reglas puras), `js/addons.js`, `js/fuentes.js`, `js/subtitulos.js`, `js/reproductor.js`, `js/visor-extra.js`, `css/fuentes-nas.css`, `index.html`.
Migración (sin aplicar): `supabase/addons_prefs.sql` y su reversión `supabase/addons_prefs_revertir.sql`: añaden `alias`, `activo` y `prefs_at` a `mis_addons` con RLS; la reversión solo quita esas columnas y no borra ningún addon.
Pruebas: `pruebas/addons-identidad.test.js`, `pruebas/addons-diagnostico.test.js`.

TV: `datos/AddonsNucleo.kt` (nuevo), `datos/Fuentes.kt`, `datos/Red.kt`, `datos/Busqueda.kt`, `datos/Tele.kt`, `ui/Paneles.kt`, `ui/Tu.kt`, `MainActivity.kt`, `PlayerActivity.kt`, `build.gradle`.
Pruebas: `android-tv/pruebas/AddonsNucleoPrueba.kt` y `android-tv/pruebas/ejecutar.sh`.

## Comandos que se han usado de verdad

```bash
# web (en el worktree)
node --test pruebas/addons-identidad.test.js pruebas/addons-diagnostico.test.js   # 22 pasan
node --test pruebas/*.test.js                                                      # 103 pasan, 1 falla (ya fallaba en def4762)
python3 herramientas/versionar.py

# TV (en android-tv/)
./pruebas/ejecutar.sh                                  # pasan 12 · fallan 0 (compilador Kotlin en caché, sin descargas)
gradle --no-daemon --offline assembleRelease
adb -s emulator-5554 install -r build/outputs/apk/release/CineMoodTV-release.apk
```

## Qué se ha probado de verdad

- **Pruebas automáticas**: las 22 nuevas de la web (con el `addons.js` real cargado en un contexto aislado y una nube falsa) y las 12 del núcleo de la TV.
  El caso del encargo (dos «PeLis», renombrar, pausar, otro dispositivo, reactivar) está cubierto.
- **Web en el navegador**, sin sesión y con addons **ficticios** servidos en local (`pelis1`, `pelis2`, `lento`, `lento2`, `caido`, `vacio`, `muchos`):
  «PeLis 1/2», renombrar y pausar desde la pantalla, el pausado no se consulta, «No respondió en 8 s · ↻», reintento de 15 s con el foco en su sitio, 503 con cuenta atrás de `Retry-After`, «Revisar» tras 3 cargas, «500 de 620 · +500» → 620, «Reintentar fallidos (2)».
- **TV en el emulador `cinemood_tv`** (nunca la tele real), con la sesión del usuario y **sin pausar nada**:
  «Mis addons» muestra «WebStreamrMBG 1/2/3»; el menú muestra Pausar/Cancelar (se canceló).
  En «Elegir fuente» con los addons reales salieron «Reintentar fallidos (2)», una ficha «↻» por addon caído, «· Revisar» y «+500 StremThru Torz» (980 → 1013 fuentes); el reintento individual funcionó.
- Al probarlo en el emulador apareció un fallo, ya corregido: al usar una ficha de reintento o «+500», el foco se escapaba del panel a la ficha de detrás.
  Ahora la ficha del addon se queda («↻…») mientras se reintenta y el foco vuelve a la fila de filtros.
- Dos veces el foco recordado cayó en «Mi lista» al volver a la ficha y se añadió el título (Dune: Parte tres, Dexter: Resurrección); las dos se deshicieron al momento («Quitada de Mi lista»).

## Qué no se ha probado o queda pendiente

- La migración **no se ha aplicado** ni probado en una copia local de Postgres (no hay `psql`/docker y habría que descargar algo). Sin ella todo funciona, pero la pausa y el alias no se sincronizan.
- La web no se ha probado con la sesión real (el encargo pedía no pausar addons reales); el alias en la TV solo se muestra, no se edita.
- Nada se ha probado en la tele real, en el iPhone, ni se ha publicado (ni push, ni `subir-apk.sh`).
- En pruebas con addons del mismo origen, el service worker de la app puede servir una respuesta guardada; con addons reales (otro origen) no pasa, porque `sw.js` no cachea peticiones a otros dominios.
- Fases 3 (duplicados y orígenes), 4 (panel Diagnóstico) y 5 (clasificación vídeo/audio/idioma) sin empezar.
