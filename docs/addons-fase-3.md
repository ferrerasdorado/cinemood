# Addons · fase 3 (duplicados y aportación real)

Fecha: 2027-01-02. Sigue a `docs/addons-fases-1-2.md` (misma rama `addons-diagnostico`, sin push; TV sin commit, versión local 3.52).

## Qué hace

- **Clave de grupo** (núcleo, igual en web y TV):
  - Torrent: hash normalizado (hex en minúsculas; los de base32 se pasan a hex) + archivo (nombre si se conoce, si no el índice).
    Un pack con varios capítulos no se mezcla. Un torrent sin archivo indicado solo se une al grupo si de ese hash se conoce un único archivo.
  - Enlace directo: servidor + ruta + parámetros sin los de firma o caducidad (`token`, `sig`, `expires`, `X-Amz-*`…), en orden.
    La clave vive solo en memoria: no se guarda ni se muestra.
  - Sin hash ni enlace: cada fila es su propio grupo.
  - Si solo coinciden nombre y tamaño, se cuenta como «posible coincidencia» y se conservan las dos.
- **Representante**: el más jugable (se ve aquí / al instante); si empatan, el del primer addon en orden fijo. No depende de quién conteste antes.
  Cada grupo conserva todos sus orígenes, y el filtro por addon (web) también encuentra los grupos en los que ese addon no es el representante.
- **Tarjeta**: «También disponible en …» con las etiquetas o alias de los demás addons.
- **Recuentos** de cada búsqueda: recibidas, válidas, descartadas, repetidas dentro de su addon, grupos, en varios addons, exclusivos, posibles coincidencias y «parcial».
  Los exclusivos salen también por addon. Con menos de dos addons con respuesta se muestra «Exclusivos: sin determinar».
  Si alguno falló, está pendiente o se recortó a 500, la comparación se marca «parcial».

Cambio visible en la TV: antes juntaba por hash sin mirar el archivo y también por nombre y tamaño.
Ahora muestra algo más de tarjetas (en Dexter: Resurrección T1·E1 pasó de 980 a 1123) porque esas coincidencias dudosas ya no se funden.

## Archivos

Web: `js/addons-nucleo.js` (claves, `agrupar`, `solapamiento`), `js/fuentes.js` (reagrupar, descartes, filtro por addon, «También disponible en», recuentos), `css/fuentes-nas.css`, `index.html`.
Pruebas: `pruebas/addons-agrupar.test.js`, la batería compartida `pruebas/casos/agrupar.json` y el arnés `pruebas/arnes-fuentes.js` (sacado de la prueba de la fase 2).

TV: `datos/AddonsNucleo.kt` (las mismas funciones y `recuento`), `datos/Fuentes.kt` (`archivoClave`, `provs`, `otros`, `claveGrupo`; `hashDe` delega en el núcleo), `ui/Paneles.kt` (reagrupar con el núcleo, exclusivos por addon, línea de recuentos, «También disponible en»), `build.gradle` (3.52, código 62).
Pruebas: `android-tv/pruebas/AddonsNucleoPrueba.kt` lee `android-tv/pruebas/casos/agrupar.json`, copia exacta de la de la web.

## Comandos que se han usado de verdad

```bash
# web (en el worktree)
node --test pruebas/addons-agrupar.test.js            # 19 pasan
node --test pruebas/*.test.js                          # 122 pasan, 1 falla (la de Inicio, que ya fallaba en def4762)
python3 herramientas/versionar.py

# TV (en android-tv/)
./pruebas/ejecutar.sh                                  # pasan 29 · fallan 0 (incluye la batería compartida)
JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home ANDROID_HOME=/opt/homebrew/share/android-commandlinetools \
  ~/.gradle/wrapper/dists/gradle-8.14.3-bin/manual/gradle-8.14.3/bin/gradle --no-daemon --offline assembleRelease
adb -s emulator-5554 install -r build/outputs/apk/release/CineMoodTV-release.apk
```

## Qué se ha probado de verdad

- **Prueba obligatoria del encargo** (A da X, X, Y; B da Y, Z), en el núcleo de las dos plataformas y de punta a punta en la web:
  5 recibidas, 1 repetida interna, 3 grupos, 2 exclusivos (uno por addon) y 1 compartido.
  Se obtiene lo mismo llegue antes A o B. Si C falla, queda «parcial»; al reintentar C y devolver X, A pasa a 0 exclusivos.
- **Batería compartida** (14 casos: packs, base32, enlaces firmados, posibles coincidencias, recortes…): pasa igual en web y TV.
- **Web en el navegador**, sin sesión y con addons ficticios: el mismo caso con «PeLis pruebas» y «PeLis» dio el recuento esperado y «También disponible en PeLis».
  Filtrar por «PeLis» muestra también el grupo que representa el otro addon.
  No hay captura: el panel del navegador estaba oculto y salían en negro.
- **TV en el emulador** con los addons reales (solo lectura): recuentos, exclusivos por addon y «También disponible en …» con los addons que lo repiten.
  Tras pulsar «+500» (la última ficha de la fila), el foco vuelve a «Todas» dentro del panel.

## Corrección sobre el informe de las fases 1–2

Las dos compilaciones de la TV hechas tras el primer arreglo del foco no se llegaron a ejecutar (`gradle` no estaba en el PATH de la terminal y el error quedó oculto por el filtro de salida).
La prueba que di por buena entonces se hizo con la APK anterior. Esta vez se compiló con la ruta completa de Gradle («BUILD SUCCESSFUL») y el arreglo se comprobó en la 3.52.

## Pendiente

- Fase 4 (panel Diagnóstico con exclusivos y solapamiento guardados por búsqueda) y fase 5 (vídeo, audio e idioma).
- En la TV no hay filtro por addon (no lo había antes); los orígenes se ven en la tarjeta.
- Nada en la tele real ni en el iPhone; nada publicado.
