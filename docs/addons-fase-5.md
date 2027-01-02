# Addons · Fase 5: vídeo, audio e idioma por separado

Rama `addons-diagnostico` (web, sin push) · TV 3.54 (versionCode 64, sin commit ni publicar).

## Qué hace
- `clasificar(texto, pistas)` en el núcleo (`js/addons-nucleo.js` y `AddonsNucleo.kt`, mismas reglas):
  - **Vídeo:** resolución, fuente (remux, bluray, web, tv, dvd, cam —incluye «TS» suelto—) y HDR (dv, hdr10+, hdr10, hdr).
  - **Audio por pista:** idioma (cast, lat, es sin región, en, otro, ?), origen (mic, line, digital, ?), códec y canales aparte.
    AC3, DTS, 5.1 o 4K no dan origen; HDTS marca la imagen como cam pero no el audio como MIC.
  - **Subtítulos** aparte del audio («VO + SUB ES», «VOSE»).
  - Archivos multilingües: una pista por idioma («CAST MIC + ENG 5.1» → cast/mic y en/5.1).
  - Pistas reales (`pistas`) mandan sobre el nombre y quedan como verificadas (✓).
- Filtros independientes, apagados por defecto (sin tocarlos, todo igual que antes):
  - **Ocultar MIC:** quita solo si no queda otra pista compatible; los de origen desconocido se quedan y se marcan «origen ?» (web).
  - **Solo castellano.**
  - **Origen de audio:** digital, LINE, MIC o desconocido.
- Etiquetas por pista: origen y códec/canales; con varias pistas, el idioma delante. MIC en color de aviso.
- La etiqueta de idioma reconoce ahora «CAST», «LAT», «ES-419» y «VO» sueltos (solo suma, nunca quita).

## Web
`js/addons-nucleo.js`, `js/fuentes.js` (meta.clasif, filtros en «Más filtros», etiquetas), `index.html` (versionado).

## TV
`datos/AddonsNucleo.kt` (clasificador), `datos/Fuentes.kt` (Meta.clasif), `ui/Paneles.kt` (3 chips tras los de idioma y
calidad: «Ocultar MIC», «Solo castellano», «Origen: …» que rota; etiquetas por pista). «Origen ?» no se marca en la TV.

## Pruebas
- Batería compartida `pruebas/casos/clasificar.json` (16 casos del encargo: «2160p + CAST MIC», «1080p + ES-419 LINE»,
  «4K + AC3 5.1», «VO + SUB ES», «Dual ES», «CAST MIC + ENG 5.1», MICHAEL, ONLINE, Line of Duty, HDTS, tamaños «1.4 GB»…).
- Web: `node --test pruebas/*.test.js` → 164/166 (falla «Inicio: el orden nuevo», ya fallaba; 1 omitida).
- TV: `./pruebas/ejecutar.sh` → 51/51.
- Navegador con addon ficticio «Audio» (los títulos de arriba): filtros sueltos y combinados, etiquetas.
- Emulador (cuenta real, solo lectura): panel de fuentes de una película en cines; «Solo castellano» y «Origen: MIC»
  vacíos como el chip «Castellano»; «Origen: ?» lista las demás; etiqueta «Inglés 5.1».
- Falta: tele real, iPhone y títulos reales con MIC/LINE.
