# Datos de Cine a tu alrededor

`datos/rodajes.json`: `p` países, `t` títulos `[id TMDB, 1 si es serie, año, título, (países)]` ordenados por fama,
`l` lugares `[lat, lon, nombre, clase, país, tipo, [títulos]]` (clase 0 sitio exacto, 1 ciudad o pueblo, 2 zona)
y `costa`, los contornos de tierra.

1. Consultas: `python run.py q_pel.rq r_pel.json` (y lo mismo con `q_pel2`, `q_tv`, `q_temp`). Las series también
   sacan los lugares de sus temporadas y capítulos (`q_temp`). Estos `r_*.json` pesan decenas de MB y no se suben.
2. `python pares.py` → `r_pares.json` (título, lugar).
3. `python lugares.py` → `r_lugares2.json`: nombre, país, coordenadas y clase de cada lugar (solo pide los que faltan).
4. `python titulos.py` → `r_titulos.json`: título en español, año y si es corto, documental, telefilme o episodio.
5. `python series.py` y después `python series_genero.py` → `r_series_ok.json`: solo series de ficción. El segundo
   quita por tipo o género lo que se cuela como serie: concursos, realities, programas de entrevistas, motor,
   divulgación, lucha libre… (un falso documental o un musical siguen dentro).
6. `python costas.py ne_110m_land.geojson` → `costa.json` (Natural Earth 110m, dominio público; solo si cambia).
7. `python construir.py` → `datos/rodajes.json`. Aplica `tipos.py`: las regiones, cordilleras o islas pasan a zona,
   y los tipos sin sentido («asociación caritativa») se deducen del nombre.
8. Desde la raíz: `python herramientas/versionar_experiencias.py` y `node --test pruebas/rodajes.test.js`.
