# Datos de El cielo de tu cine

`datos/cielo.json` son las constelaciones fijas: 79 directores y Pixar. Las sagas no están aquí: se sacan en la
app de las colecciones de TMDB de lo que ha visto cada uno.

1. `python consultar.py`: la lista fija de directores (`DIRECTORES`) se busca en Wikidata (`r_qid.json`) y se piden
   sus películas en lotes de 12 (`r_dirs.json`): id de TMDB (P4947), año, número de artículos y directores.
   Quedan fuera cortos, documentales, telefilmes y episodios.
2. `python construir.py`: hasta 12 películas por director (las de más artículos, con al menos 20), solo las ya
   estrenadas y con dos directores como mucho; quita «(película de …)» del título y pone los nombres cortos
   (`CORTO`). Pixar sale de `pixar.json` + `ids_pixar.json`.
3. Desde la raíz: `python herramientas/versionar_experiencias.py` y `node --test pruebas/experiencias.test.js`.

En la app, el título que se enseña es el español de TMDB; el de aquí solo se usa mientras llega.
