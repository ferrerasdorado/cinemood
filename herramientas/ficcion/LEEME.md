# Datos del Calendario de la ficción

`datos/ficcion.json` sale de `construir.py`, que tiene la lista escrita a mano (lista `P`): título en Wikidata,
título en España, año de estreno, mes, día, año dentro de la historia (o `None`), el texto y fechas extra.

Regla: solo entra una fecha si sale en la propia película o serie (un cartel, un diálogo, una carta, un rótulo)
o si es la del hecho real que cuenta. Ante la duda, se deja fuera (por ejemplo «Pompeya», «Akira», «Amélie»,
«Dunkerque» o «Terminator»).

Para añadir títulos:

1. Añadirlos a `P` en `construir.py`.
2. Si son nuevos, buscar su id de TMDB: `python ids.py` (consulta Wikidata por título y año de estreno, ±1, y
   se queda con el de más artículos; guarda en `ids.json` / `ids2.json`). Las series van en `ids_tv.py`.
3. `python construir.py` (comprueba que no hay repetidos y añade `vr`, las épocas de la Máquina del tiempo).
4. Desde la raíz: `python herramientas/versionar_experiencias.py` y `node --test pruebas/experiencias.test.js`.
