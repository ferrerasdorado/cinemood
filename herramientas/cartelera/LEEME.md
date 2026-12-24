# Datos de La cartelera del día que naciste

`datos/cartelera.json` solo guarda el Óscar a mejor película: `oscar[año] = [id TMDB, título]`, donde el año es el
anterior a la gala (la gala de 2000 premió «American Beauty», guardada en 1999). En 1933 no hubo gala. Los estrenos
y la taquilla se piden a TMDB en la propia app.

`python oscar.py` rehace el archivo desde Wikidata (P166 = Q102427 con la fecha de la gala, P585). Después, desde la
raíz: `python herramientas/versionar_experiencias.py` y `node --test pruebas/rodajes.test.js`.
