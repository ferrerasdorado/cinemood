# VideoMood · saltos y vídeos descartados (rama `videomood-recuperacion`)

Solo la PWA y solo YouTube. Esta rama no está desplegada.

## Diagnóstico confirmado

Se ha comprobado con el código de `origin/main` (11d2c77), con el arnés `pruebas/arnes-videomood.js` y con YouTube real en el navegador.

| Hipótesis | Resultado |
|---|---|
| Cualquier `onError` mete el ID en `vrotos` para siempre, con un tope de 3.000 | **Sí.** Con 5 o con 153 se ven los índices 1,2,3,4,5,5,5 y 7 IDs en `vrotos`. |
| Los cinco primeros errores avanzan y el sexto se guarda y se para | **Sí.** |
| Doble avance por el mismo final | **Sí.** El iframe manda el estado por dos vías, `onStateChange` e `infoDelivery`. La guarda de 1,5 s no para un `infoDelivery` 0 que llegue más tarde. |
| Un evento atrasado del vídeo anterior afecta al actual | **Sí.** El iframe se reutiliza. En el navegador real llegó un `infoDelivery` del vídeo anterior después de cambiar `src`. |
| Un final sin haber sonado cuenta como final | **Sí.** |
| El código actual recibe los eventos necesarios | **En parte.** Sin suscribirse, solo llegan `onError` e `infoDelivery`, y no llegan `onStateChange` ni `onAutoplayBlocked`. La rama se suscribe con `addEventListener` al recibir `onReady`. |
| 150 significa «roto» | **No.** Desde localhost, un ID que no existe devuelve 150 y no 100. |
| Los reportes ya han quitado vídeos del catálogo compartido | **No.** Hay 0 filas `vroto:%` en `mi_audio` (consulta de solo lectura del 2027-01-02). No hay nada que revertir en el servidor. |

La comparación de códigos de error en aparatos reales sigue pendiente. La rama guarda métricas locales para medirlo (ver más abajo).

### Dónde vive cada clave

| Clave | Dónde | Ámbito |
|---|---|---|
| `au:vfav` | localStorage y `mi_audio` (`vfav:ID`) | Perfil, sincronizada |
| `au:vno` | localStorage (`cm:p:<uid>:<perfil>:au:vno`) | Perfil y aparato, no se sincroniza |
| `au:vrotos` (antigua) | localStorage | Perfil y aparato |
| `au:vpen` (nueva) | localStorage | Perfil y aparato |
| `au:vrotos_copia1`, `au:vmig` | localStorage | Perfil y aparato |
| `au:vvistos`, `au:vrotosube` | localStorage | Perfil y aparato |
| `vroto:ID:DÍA` | `mi_audio` | Cuenta y perfil. Solo lo lee la regeneración del catálogo |
| `cm:vmetricas` | localStorage | Aparato, solo recuentos y sin IDs |

## Qué cambia

- **`js/videomood-control.js`** (nuevo): es el único que decide qué hacer y no toca el DOM.
  - Cada intento lleva un número, y solo cuentan los eventos del intento activo.
  - Espera de arranque: 8 s por intento y 20 s como máximo por canción. No corre en pausa, en segundo plano, sin red ni mientras espera un toque.
  - Un reintento del mismo vídeo.
  - Hasta dos publicaciones alternativas seguras. Las dudosas se ofrecen para elegirlas y nunca se ponen solas.
  - Solo hay un avance por canción, y solo si ha llegado a sonar.
  - Tras dos canciones seguidas fallidas, la cola se para.
  - En el mismo archivo están las penalizaciones, la migración, las alternativas y las métricas.
- **`js/videomood.js`**:
  - Crea un iframe nuevo en cada intento y destruye el anterior.
  - Valida el origen (youtube-nocookie o youtube) y la ventana.
  - Se suscribe a `onStateChange`, `onError` y `onAutoplayBlocked`.
  - Muestra el aviso sobre el vídeo con el motivo y las acciones.
  - Sigue siendo el modo sin cookies. La página no carga scripts de YouTube, así que la CSP no cambia.
- **`js/videomood-canal.js`**:
  - El `&start=` del canal entra por el mismo camino.
  - Se quita el segundo listener de mensajes.
  - Los reportes llevan el código y no se envían desde localhost.
- **`js/modulos.js` e `index.html`**: cargan el controlador con el módulo de VideoMood. `sw.js` no cambia: guarda el archivo nuevo por su `?v=`.
- **`css/videomood.css`**: estilos del aviso.

### Qué hace la app con cada señal

| Señal | Qué hace |
|---|---|
| 2 | Si el ID está mal formado, prueba otra publicación. Si el ID es válido, detiene la cadena (aviso de configuración) y no penaliza. |
| 5 | Espera 1,5 s y recrea el reproductor una vez, por donde iba. Después prueba otra publicación. Nunca penaliza ni reporta. |
| 100 | Penaliza ese ID 24 h (el tiempo se dobla si se repite, hasta 30 días), lo reporta con su código y prueba otra publicación. |
| 101 y 150 | Igual, pero la penalización es de 6 h. Si no hay más opciones, ofrece «Abrir en YouTube». |
| 153 | Se para, avisa y no penaliza ni reporta. |
| Autoplay bloqueado | Si llega `onAutoplayBlocked`, o si el reproductor está listo pero no arranca en 8 s, muestra «Toca para reproducir» y manda `playVideo` desde el toque. El vídeo sigue visible y se puede tocar. |
| Sin conexión | Conserva la selección y no cuenta errores. Cuando vuelve la red, ofrece «Reintentar». |
| Sin respuesta o error desconocido | Reintenta o prueba otra publicación, sin penalizar. Si se agota, ofrece «Reintentar». |

- **Selección manual** (elegir una canción o tocar una fila de la cola): cuando se agotan las opciones, muestra «Reintentar», «Abrir en YouTube» y «Siguiente», y no avanza.
- **Reproducción continua**: avisa con un mensaje breve y avanza una vez.
- **«Siguiente»** responde al momento y sigue como reproducción continua. Además, reinicia el contador de fallos seguidos.
- **Al acabar la cola**: vuelve a aplicar `vno` y las penalizaciones antes de mezclar. Si no queda nada, muestra un estado vacío.

### Migración de `vrotos`

Se hace una vez por perfil guardado en el aparato, al cargar VideoMood:

1. Copia `au:vrotos` tal cual en `au:vrotos_copia1`.
2. Cada ID pasa a `au:vpen` como «pendiente», con una caducidad escalonada de 0 a 6 días. Así vuelven poco a poco y sin consultar a YouTube.
3. Borra `au:vrotos` y marca `au:vmig = 1`.

- Es idempotente. No toca `vfav` ni `vno`.
- Cuando un vídeo se reproduce, se quita su penalización técnica.

### Alternativas

Solo se buscan en el catálogo, con estas condiciones:

- Mismo artista y mismo título normalizado. Se ignoran coletillas como «Official Video», «HD» o «Remaster».
- Fuera directos, covers, remixes, karaoke, shorts y cambios de velocidad, salvo que el original también lo sea.
- En las sesiones y directos de festival, tiene que ser el mismo artista, festival y año.
- Con una diferencia de más de 15 s o del 12 % en la duración, se marca como dudosa.
- Nunca se usa un ID que esté en `vno`.

En el catálogo actual hay **1.791 canciones con otra publicación segura**, y 8 que solo tienen dudosas.

No hay clave de YouTube Data API en el proyecto, así que esa parte no está hecha. El flujo funciona solo con el catálogo actual.

## Servidor: cambio recomendado en la regeneración (no aplicado)

La consulta de `fiestamood/scripts/quitar_rotos.py` (solo en la copia local) cuenta días distintos, **aunque sean de la misma persona**. Con eso, un solo aparato que falle dos días podría quitar el vídeo a todos. Propuesta:

```sql
select split_part(clave,':',2) as id
from mi_audio
where clave like 'vroto:%'
  and coalesce((valor->>'c')::int, 100) in (100, 101, 150)
group by 1
having count(distinct user_id) >= 2
   and count(distinct split_part(clave,':',3)) >= 2;
```

La app de Android TV (3.49) también escribe `vroto:` sin código y con su propia lógica. Queda fuera de esta rama.

## Pruebas

```bash
node --test pruebas/videomood-control.test.js pruebas/videomood-reproductor.test.js
node herramientas/videomood-comparar.js <carpeta con los js de origin/main> 300 7
```

- 42 pruebas de VideoMood. La suite completa da 278 correctas y 1 fallo que ya existía en `origin/main` («Inicio: el orden nuevo…»), ajeno a VideoMood.
- El commit 33d6d3c contiene las pruebas en rojo contra el código antiguo: fallaban las 8.

## Métricas en el aparato

En la consola de la PWA, `vmMetricas()` devuelve:

- Selecciones.
- Cuántas empezaron con el original.
- Cuántas se recuperaron con una alternativa.
- Fallidas.
- Canceladas.
- Tiempo hasta PLAYING (mediana y p95).
- Errores por código.
- Autoplay bloqueado.
- Saltos por fallo.

No guarda IDs ni historial.

## Probar en el iPhone

1. Publica la rama en un sitio de pruebas o en cinemood.es. En localhost YouTube da 150 a los vídeos de discográfica.
2. Safari: VideoMood → elige una canción. Debe sonar o mostrar «Toca para reproducir». Al tocarlo tiene que arrancar. Si no arranca, toca el play de YouTube, que queda visible debajo.
3. PWA instalada: haz lo mismo, y luego «Ponme algo» y deja correr la cola dos o tres canciones. Cada final debe avanzar una sola vez.
4. Modo fiesta: abre el QR, pide una canción desde otro móvil y comprueba que entra detrás de la que suena.
5. Modo avión con un vídeo cargando: debe salir «Sin conexión». Al quitarlo, tiene que aparecer «Reintentar».
6. En la consola de Safari (Mac → Desarrollo → iPhone), `vmMetricas()`.

## Revertir

- **Código**: no fusiones la rama, o haz `git revert` de sus commits.
- **Datos**: no hay cambios en el servidor.
- **Datos de un aparato**: en la consola, `vmRestaurarRotos(localStorage)` devuelve `vrotos` a como estaba en cada perfil, quita las pendientes y marca `vmig = "r"`. Con esa marca, la versión nueva respeta la lista antigua y no vuelve a migrar.
- Si se vuelve al código anterior después de restaurar, encuentra su `vrotos` intacto.
