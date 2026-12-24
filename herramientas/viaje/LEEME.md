# Datos de la Máquina del tiempo (`datos/viaje.json`)

Cada película lleva el año (o tramo de años) en que transcurre y los lugares donde pasa.

## De dónde salen

- **Época y lugar**: Wikidata (CC0). Propiedades P2408 (periodo en que transcurre la obra), P840 (lugar
  donde transcurre) y P4947 (id de TMDB). Si no hay periodo, se deduce del tema (P921) en películas
  históricas, bélicas o biográficas.
- **Correcciones a mano**: `manual.py`. Ahí están las épocas precisadas («siglo XVIII» → 1757 en
  «El último mohicano»), las películas que Wikidata no trae con época («Apocalypto», «La pasión de
  Cristo», «Sinuhé, el egipcio»…), los futuros, los mundos imaginarios y los títulos españoles.
  Solo datos bien conocidos de cada película: nada inventado.
- **Mapa**: Natural Earth 1:110m (dominio público), convertido en puntos con `puntos.py`.

Ojo: Wikidata da los años antes de Cristo en notación astronómica (con año 0). `construir.py` les
resta uno: -479 es el 480 a. C.

## Cómo regenerarlo

1. Consultas a https://query.wikidata.org/sparql con `q1.rq` (épocas), `q2.rq` (lugares) y `q4.rq`
   (épocas por tema), guardadas como `r1.json`, `r2.json` y `r4.json`.
2. `python cruzar.py` → `cruce.json`; `python tema.py` → `tema.json`; `python unir.py` → `unido.json`
   (después, `lugares.py` completa los lugares de las que vienen del tema).
3. `python puntos.py ne_110m_land.geojson tierra.json 26000`.
4. `python construir.py ../../datos/viaje.json`.

Los títulos se sacan de Wikidata y de Wikipedia en español; en la app, TMDB los sustituye por el
título español y el póster en cuanto responde.
