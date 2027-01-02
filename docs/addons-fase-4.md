# Addons · fase 4 (panel Tú → Mis addons → Diagnóstico)

Fecha: 2027-01-02. Sigue a `docs/addons-fase-3.md`. Misma rama `addons-diagnostico`, sin push. La TV queda sin commit, en la versión local 3.53.

## Mezcla con lo publicado mientras tanto

En paralelo se publicó en `origin/main` el commit `47f3ed9` («AllDebrid: comprobación de disponibilidad por lotes»). Toca `js/fuentes.js`, `css/fuentes-nas.css` e `index.html`, igual que esta rama.

Se trajo a la rama con el commit `dd7a3a0`. Los dos conflictos de `js/fuentes.js` se resolvieron conservando las dos partes:
- reintentos, recuentos y la nueva estructura de búsqueda;
- progreso de AllDebrid y `_adbPrepararCuenta`.

Las huellas `?v=` de `index.html` se regeneraron con `versionar.py`. Al quedarse con el `index.html` de `origin/main` se perdía la línea que carga `js/addons-nucleo.js`. Se repuso, y ahora hay una prueba que lo vigila («index.html carga el núcleo…»).

En la TV, el otro chat cambió `Debrid.kt` y `DebridNucleo.kt`, archivos que estas fases no tocan. La TV compila con los cambios de los dos chats.

## Qué hace

- **Aportación por búsqueda**:
  - Al cerrar una búsqueda se guarda una entrada. Lleva las instalaciones consultadas (por id de instalación), cuáles respondieron, y los grupos y exclusivos de cada una. También los grupos comunes por pareja y si fue parcial.
  - No guarda títulos, ids de IMDb, URL, claves, enlaces ni hashes. La búsqueda se identifica con un id aleatorio que solo vive en memoria.
  - Un reintento, «+500» o volver a abrir la misma ficha en 5 minutos sustituyen la entrada, no suman otra.
  - Se guardan como máximo 30 días y 500 búsquedas.
- **Panel**:
  - Se divide en integrados, vídeo, subtítulos, catálogo y directo.
  - Cada fila muestra alias, estado (Activo, En pausa, Revisar o Sin datos), última respuesta correcta, mediana, disponibilidad y exclusivos, con las acciones Detalle y Pausar/Reactivar.
  - Se puede ordenar por errores, rapidez o exclusivos.
- **Detalle**:
  - Por 7 y 30 días: muestras, disponibilidad, cobertura, mediana, p95, tiempos agotados y recortadas a 500.
  - Aportación, con los exclusivos de búsquedas completas y parciales por separado. Solo cuentan las búsquedas con al menos dos addons que respondieron.
  - Solapamiento con cada uno de los otros: comunes / unión en búsquedas completas; si no hay unión, «Sin datos».
  - Último error en palabras y fallos seguidos.
- **Informe exportable** (solo web), un JSON con:
  - ids de informe (A1, A2…), sin alias, nombres, URL ni ids de instalación;
  - categoría, activo, 7 y 30 días, aportación, solapamiento entre ids de informe y lecturas de caché.
- **Borrar estadísticas**: borra los intentos y las búsquedas, pero no los addons.
- No se envía nada fuera del aparato.

## Diferencias entre web y TV

- **Exportar el informe:** la TV no lo tiene, porque no tiene dónde dejar un archivo. El panel, el detalle y el borrado sí están.
- **Dónde está el panel:**
  - En la TV, «Diagnóstico» se despliega dentro de Tú → Mis addons. El detalle sale en un menú (OK sobre la fila), con Pausar/Reactivar.
  - En la web es una pantalla propia, con la tabla de 7 y 30 días.
- **Datos:** los de cada aparato son suyos, no se sincronizan.

## Archivos

**Web**
- `js/addons-nucleo.js`: `entradaBusqueda`, `diagBusqueda`, `aportacion`, `solapamientoHist`, `categoria`, `errorLegible`, `ordenarPanel` e `informe`.
- `js/addons.js`: la pantalla y la exportación.
- `js/fuentes.js`: guarda la búsqueda al cerrarse y tras «+500».
- También `js/navegacion.js`, `css/fuentes-nas.css` e `index.html`.
- Pruebas: `pruebas/addons-panel.test.js`.

**TV**
- `datos/AddonsNucleo.kt`: las mismas funciones. `Resumen` lleva ahora `truncadas` y `ultimoError`.
- `datos/Fuentes.kt`: `busquedas`, `apuntarBusqueda` y `borrarDiag`.
- `ui/Paneles.kt`: guarda la búsqueda al cerrarse.
- `ui/Tu.kt`: `DiagnosticoAddons`.
- `build.gradle`: 3.53, código 63.
- Pruebas: los casos de la fase 4 en `pruebas/AddonsNucleoPrueba.kt`, con los mismos números que la web.

## Comandos que se han usado de verdad

```bash
# web (worktree)
node --test pruebas/addons-panel.test.js     # 9 pasan
node --test pruebas/*.test.js                 # 146 pasan, 1 falla (Inicio, ya fallaba antes), 1 omitida
# TV (android-tv/)
./pruebas/ejecutar.sh                         # pasan 34 · fallan 0
```

## Qué se ha probado de verdad

- **Web, pruebas unitarias y de punta a punta** con el `fuentes.js` real:
  - Abrir la misma búsqueda dos veces deja una sola entrada y cuenta una lectura de caché.
  - Lo guardado no contiene direcciones, ids de título, títulos ni hashes.
  - Borrar las estadísticas no cambia `cm:addons`.
- **Web en el navegador**, sin sesión y con addons ficticios:
  - Se vieron el panel, el detalle (tabla 7/30, aportación, solapamiento 33 % con el otro PeLis, errores) y el orden.
  - Exportar da `cinemood-addons-2027-01-02.json`, sin nombres, direcciones ni ids de instalación.
  - Para tener una búsqueda completa se pausó el addon ficticio «Caido» y después se reactivó.
  - Sin sesión la app oculta las pantallas. Para la captura se quitó la clase `sin-sesion` solo en esa pestaña de pruebas.
- **TV 3.53 en el emulador**, con tus addons reales y solo leyendo:
  - Se abrió «Elegir fuente» de Dexter: Resurrección T1·E1, y después Tú → Mis addons → Diagnóstico.
  - Salen por categorías, ordenados por errores. Cada fila tiene estado, última correcta, mediana, disponibilidad y exclusivos.
  - El detalle de un addon muestra 7 y 30 días, aportación, solapamiento y último error.
  - No se pausó ni se borró nada.
- **Solapamiento en tu cuenta:** en la búsqueda de prueba sale «Sin datos». La búsqueda cuenta como parcial porque algún addon se recorta a 500, y el encargo pide comparar solo búsquedas completas. Con tus addons grandes el solapamiento solo aparecerá cuando ninguno pase de 500.

## Pendiente

- Fase 5 (vídeo, audio e idioma, con los filtros).
- Tele real e iPhone.
