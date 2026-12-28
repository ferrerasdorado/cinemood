# Datos de la Máquina del tiempo (`datos/viaje.json`)

Cada película o serie lleva el año (o tramo de años) en que transcurre y los lugares donde pasa.
Si pasa en varias épocas («Regreso al futuro II», «Dark», «El ministerio del tiempo»), lleva además
una lista `o` con las otras.

## Formato

- `pel`: lista de títulos. `id` (TMDB), `s: 1` si es serie (id de serie de TMDB), `t` título,
  `y` año de estreno, `a`–`b` años en que transcurre, `c` clase (`p` pasado, `f` futuro imaginado),
  `l` lugares `[nombre, lat, lon]`, `x` lugares fuera de la Tierra, `e` etiqueta de la época,
  `k` fama (artículos en Wikipedia), `o` otras épocas `[a, b, c, lugares, etiqueta]`.
- `mundos`: mundos imaginarios sin año (galaxia muy lejana, Tierra Media, Poniente…).
- `tierra`: el mapa en puntos.

En la app, la clave de cada título es su id para las películas y `tv` + id para las series
(una película y una serie pueden tener el mismo número en TMDB).

## De dónde salen

- **Época y lugar**: Wikidata (CC0). Propiedades P2408 (periodo en que transcurre la obra), P840 (lugar
  donde transcurre), P4947 (id de película en TMDB) y P4983 (id de serie en TMDB). Si no hay periodo,
  se deduce del tema (P921) en películas históricas, bélicas o biográficas.
- **Revisión a mano**: `manual.py` y `manual2.py`.
  - Épocas precisadas («siglo XVIII» → 1757 en «El último mohicano») y lugares corregidos.
  - Películas del presente que Wikidata colocaba por un prólogo (X-Men en 1944, GoldenEye en 1986…):
    se quitan (`DROP2`).
  - Famosas que faltaban (`ADD3`, `ADD3_FUT`), series (`SERIES`, `SERIES_FUT`), otras épocas
    (`OTRAS`, `OTRAS_SERIES`) y mundos imaginarios.
  - Solo datos bien conocidos de cada título: nada inventado. Los ids de series están comprobados
    en Wikidata.
- **Mapa**: Natural Earth 1:110m (dominio público), convertido en puntos con `puntos.py`.

Ojo: Wikidata da los años antes de Cristo en notación astronómica (con año 0). `construir.py` les
resta uno: -479 es el 480 a. C.

## Reglas al construir

- Una película entra como pasado si su época acaba al menos 8 años antes del estreno; como futuro
  si empieza 3 o más años después. Las que pasan en su propio presente no entran: en la app, la
  búsqueda las encuentra en TMDB y lleva a su año de estreno.
- Regla del prólogo: si Wikidata da además un periodo corto cerca del estreno, la película es del
  presente y se quita, salvo que esté corregida a mano.

## Cómo regenerarlo

1. Consultas a https://query.wikidata.org/sparql (con `v2/run.py`): `q1.rq` (épocas), `q2.rq`
   (lugares), `q4.rq` (épocas por tema), `v2/a1.rq` y `v2/a2.rq` (películas menos conocidas),
   guardadas como `r1.json`, `r2.json`, `r4.json`, `v2/ra1.json` y `v2/ra2.json`.
2. `python cruzar.py` → `cruce.json`; `python tema.py` → `tema.json`; `python pub_tema.py` →
   `pub_tema.json`; `python unir.py` → `unido.json` (antes, `lugares.py` completa los lugares de las
   que vienen del tema). `python v2/cruzar2.py` y `python v2/titulos2.py` → `v2/cruce_a.json` y
   `v2/tit2.json`.
3. `python puntos.py ne_110m_land.geojson tierra.json 26000`.
4. `python construir.py ../../datos/viaje.json` (desde la carpeta con esos archivos).
5. Desde la raíz del repositorio: `python herramientas/versionar.py`, que pone la huella
   nueva a `datos/viaje.json`, `js/viaje.js` y `css/viaje.css` (solo cambia la de lo que ha cambiado; los
   móviles ven así la versión nueva). Después, `node --test pruebas/viaje.test.js`.

Los títulos se sacan de Wikidata y de Wikipedia en español; en la app, TMDB los sustituye por el
título español y el póster en cuanto responde.
