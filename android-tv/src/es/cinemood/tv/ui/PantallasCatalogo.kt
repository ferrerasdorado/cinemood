@file:OptIn(ExperimentalTvMaterial3Api::class, ExperimentalComposeUiApi::class)

package es.cinemood.tv.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.foundation.lazy.grid.rememberLazyGridState
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.focusRequester
import androidx.compose.foundation.focusGroup
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.tv.material3.Border
import androidx.tv.material3.ClickableSurfaceDefaults
import androidx.tv.material3.ExperimentalTvMaterial3Api
import androidx.tv.material3.Surface
import es.cinemood.tv.datos.Catalogo
import es.cinemood.tv.datos.EnLista
import es.cinemood.tv.datos.MiLista
import es.cinemood.tv.datos.Progreso
import es.cinemood.tv.datos.Tmdb
import es.cinemood.tv.datos.Titulo
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.collect
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filter
import kotlinx.coroutines.launch

// CineMood TV · Inicio, Series, Películas, Descubre, categorías, Buscar y Mi lista.

private val refrescado = HashMap<String, Long>()

/** Carga varias filas a la vez; si alguna falla, se queda fuera sin estropear las demás */
private suspend fun filas(vararg def: Triple<String, String, suspend () -> List<Titulo>>): List<FilaDatos> = coroutineScope {
    def.map { (k, t, f) -> async { try { FilaDatos(k, t, f().take(20)) } catch (e: Exception) { null } } }.awaitAll().filterNotNull().filter { it.items.isNotEmpty() }
}

private fun mezclar(a: List<Titulo>, b: List<Titulo>) = (0 until maxOf(a.size, b.size)).flatMap { listOfNotNull(a.getOrNull(it), b.getOrNull(it)) }

private suspend fun portadaDe(lista: List<Titulo>) = coroutineScope {
    lista.filter { it.fondo != null }.take(6).map { t -> async { t to Catalogo.logo(t) } }.awaitAll()
}

/** Portada de Descubre: lo más popular del último año que ya se puede ver y gusta al público */
private suspend fun portadaDescubre() = coroutineScope {
    val f = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US)
    val cal = java.util.Calendar.getInstance(); val hoy = f.format(cal.time)
    cal.add(java.util.Calendar.YEAR, -1); val hace = f.format(cal.time)
    val pelis = async { try { Catalogo.descubrir("movie", "primary_release_date.gte=$hace&primary_release_date.lte=$hoy&vote_count.gte=200&vote_average.gte=6.5&sort_by=popularity.desc") } catch (e: Exception) { emptyList() } }
    val series = async { try { Catalogo.descubrir("tv", "first_air_date.gte=$hace&first_air_date.lte=$hoy&vote_count.gte=80&vote_average.gte=7&sort_by=popularity.desc") } catch (e: Exception) { emptyList() } }
    portadaDe(mezclar(pelis.await(), series.await()))
}

private val GENEROS_PELI_INICIO = listOf(28, 35, 27, 878, 53, 18, 16, 10749)
private val GENEROS_SERIE_INICIO = listOf(10759, 80, 35, 10765, 18, 16, 9648)

suspend fun cargarPestana(p: Pestana): DatosPestana = when (p) {
    Pestana.SERIES -> DatosPestana(portadaDe(Catalogo.tendencias("tv")), filas(
        Triple("tend", "Tendencias en series", { Catalogo.tendencias("tv") }),
        Triple("pop", "Series populares", { Catalogo.populares("tv") }),
        Triple("emision", "En emisión", { Catalogo.enEmision() }),
        Triple("top", "Las mejor valoradas", { Catalogo.mejorValoradas("tv") }),
        *GENEROS_SERIE_INICIO.map { g -> Triple<String, String, suspend () -> List<Titulo>>("g$g", Catalogo.GENEROS_SERIE[g] ?: "", { Catalogo.genero("tv", g) }) }.toTypedArray()))
    Pestana.PELICULAS -> DatosPestana(portadaDe(Catalogo.tendencias("movie")), filas(
        Triple("tend", "Tendencias en películas", { Catalogo.tendencias("movie") }),
        Triple("cine", "En cines", { Catalogo.estrenos() }),
        Triple("pop", "Películas populares", { Catalogo.populares("movie") }),
        Triple("top", "Las mejor valoradas", { Catalogo.mejorValoradas("movie") }),
        *GENEROS_PELI_INICIO.map { g -> Triple<String, String, suspend () -> List<Titulo>>("g$g", Catalogo.GENEROS_PELI[g] ?: "", { Catalogo.genero("movie", g) }) }.toTypedArray()))
    Pestana.DESCUBRE -> DatosPestana(portadaDescubre(), filas(
        *PLATAFORMAS.map { (id, n) -> Triple<String, String, suspend () -> List<Titulo>>("p$id", "Lo más visto en $n", { mezclar(Catalogo.plataforma("movie", id), Catalogo.plataforma("tv", id)) }) }.toTypedArray(),
        Triple("joyas", "Joyas poco vistas", { mezclar(Catalogo.descubrir("movie", "vote_average.gte=7.4&vote_count.gte=200&vote_count.lte=1500&sort_by=vote_average.desc"),
            Catalogo.descubrir("tv", "vote_average.gte=7.8&vote_count.gte=150&vote_count.lte=1200&sort_by=vote_average.desc")) }),
        Triple("clasicos", "Clásicos imprescindibles", { Catalogo.descubrir("movie", "primary_release_date.lte=1995-12-31&vote_count.gte=3000&sort_by=vote_average.desc") }),
        Triple("es", "Cine español", { Catalogo.descubrir("movie", "with_origin_country=ES&vote_count.gte=100") }),
        Triple("anime", "Anime", { Catalogo.descubrir("tv", "with_genres=16&with_original_language=ja&vote_count.gte=200") })))
    else -> DatosPestana(Catalogo.portada(), filas(
        Triple("top10", "Top 10 de hoy", { Catalogo.topHoy() }),
        Triple("tend", "Tendencias de la semana", { Catalogo.tendencias("all") }),
        Triple("cine", "En cines", { Catalogo.estrenos() }),
        Triple("pelis", "Películas populares", { Catalogo.populares("movie") }),
        Triple("series", "Series populares", { Catalogo.populares("tv") }),
        Triple("emision", "Series en emisión", { Catalogo.enEmision() }),
        Triple("top", "Las mejor valoradas", { mezclar(Catalogo.mejorValoradas("movie"), Catalogo.mejorValoradas("tv")) })))
}

val PLATAFORMAS = listOf(8 to "Netflix", 119 to "Prime Video", 337 to "Disney+", 1899 to "Max", 350 to "Apple TV+", 149 to "Movistar Plus+", 63 to "Filmin", 1773 to "SkyShowtime")

/** Menú al mantener OK sobre un cartel */
fun menuTitulo(t: Titulo) {
    App.menu = Menu(t.nombre, opciones = listOf(
        OpcionMenu("Abrir la ficha", "ℹ️") { App.ficha(t) },
        OpcionMenu("Añadir a Mi lista", "＋") { App.ambito.launch { try { MiLista.ponerPendiente(t, true); App.versionLista++; App.avisar("«${t.nombre}» está en Mi lista.") } catch (e: Exception) { App.error(e) } } },
        OpcionMenu("Marcar como vista", "✓") { App.ambito.launch { try { MiLista.ponerVisto(t, true); App.versionLista++; App.avisar("Marcada como vista.") } catch (e: Exception) { App.error(e) } } },
    ))
}

@Composable
fun PantallaPestana(p: Pestana) {
    val clave = "pestana-${p.name}"
    var datos by remember { mutableStateOf(CacheDisco.leer(clave)) }
    var error by remember { mutableStateOf<String?>(null) }
    val ctx = LocalContext.current
    LaunchedEffect(p) {
        if (datos != null && System.currentTimeMillis() - (refrescado[clave] ?: 0) < 10 * 60_000) return@LaunchedEffect
        try { val d = cargarPestana(p); datos = d; CacheDisco.guardar(clave, d); refrescado[clave] = System.currentTimeMillis(); error = null }
        catch (e: Exception) { if (datos == null) error = e.message }
    }
    // Lo personal no se guarda en disco: Seguir viendo (sincronizado con la cuenta) y Mi lista
    var versionProgreso by remember { mutableIntStateOf(0) }
    // Lo visto en el móvil o en otra tele aparece aquí
    LaunchedEffect(p) { if (p == Pestana.INICIO) { Progreso.sincronizar(ctx); versionProgreso++ } }
    val seguir = remember(App.versionLista, versionProgreso) { if (p == Pestana.INICIO) Progreso.lista(ctx) else emptyList() }
    var pendientes by remember { mutableStateOf<List<Titulo>>(emptyList()) }
    var paraTi by remember { mutableStateOf(App.cacheParaTi) }
    LaunchedEffect(p) { if (p == Pestana.INICIO && paraTi.isEmpty()) paraTi = try { es.cinemood.tv.datos.Gusto.teVaAEncantar().also { App.cacheParaTi = it } } catch (e: Exception) { emptyList() } }
    // Especial de temporada (Navidad, Halloween…): solo mientras dura
    val temporada = remember { if (p == Pestana.INICIO) es.cinemood.tv.datos.Temporadas.activa() else null }
    var pelisTemporada by remember { mutableStateOf(App.cacheTemporada) }
    LaunchedEffect(p) { if (temporada != null && pelisTemporada.isEmpty()) pelisTemporada = try { es.cinemood.tv.datos.Temporadas.peliculas(temporada.first).also { App.cacheTemporada = it } } catch (e: Exception) { emptyList() } }
    LaunchedEffect(p, App.versionLista) {
        if (p == Pestana.INICIO) pendientes = try { MiLista.cargar().filter { it.pendiente && !it.visto }.map { it.t }.take(30) } catch (e: Exception) { emptyList() }
    }
    val estadoLista = rememberLazyListState()
    // La barra de arriba se queda fija: el contenido se desplaza por debajo
    Column(Modifier.fillMaxSize()) {
    BarraSuperior(p)
    LazyColumn(Modifier.fillMaxWidth().weight(1f), state = estadoLista, contentPadding = PaddingValues(top = 6.dp, bottom = 60.dp)) {
        val d = datos
        if (d == null) {
            item(key = "cargando") { if (error != null) Cargando(error!!) else Cargando() }
            return@LazyColumn
        }
        if (d.portada.isNotEmpty()) item(key = "portada") { Portada(d.portada) }
        if (p == Pestana.DESCUBRE) {
            item(key = "desc-top") { TopDescubre() }
            if (es.cinemood.tv.datos.Gusto.listo) item(key = "desc-parami") {
                Row(Modifier.padding(start = MARGEN.dp, top = 22.dp)) {
                    Chip("✨  Para mí", App.descParaMi, { App.descParaMi = !App.descParaMi }, Modifier.focoRecordado("desc-parami"))
                }
            }
            item(key = "plataformas") { FilaPlataformas(pedir = d.portada.isEmpty()) }
        }
        if (p == Pestana.INICIO) {
            fila("seguir", "Seguir viendo", seguir, { it.t.clave }) { pr ->
                TarjetaApaisada(Tmdb.img(pr.t.fondo, "w780") ?: Tmdb.img(pr.t.poster, "w500"), pr.t.nombre,
                    if (pr.temporada != null) "T${pr.temporada} · E${pr.episodio}" else "Película", "seguir-${pr.t.clave}",
                    onClick = { App.ficha(pr.t) }, ancho = 240.dp, progreso = pr.fraccion,
                    onLongClick = { App.menu = Menu(pr.t.nombre, opciones = listOf(OpcionMenu("Quitar de «Seguir viendo»", "✕") { Progreso.quitar(ctx, pr); App.versionLista++ })) })
            }
            if (temporada != null) fila("temporada-${temporada.first.id}", "Especial ${temporada.first.titulo} · ${es.cinemood.tv.datos.Temporadas.hasta(temporada.second)}", pelisTemporada, { it.clave }) { t ->
                TarjetaPoster(t, "temporada-${t.clave}", { App.ficha(t) }, onLongClick = { menuTitulo(t) })
            }
            fila("milista", "Mi lista", pendientes, { it.clave }) { t ->
                TarjetaPoster(t, "milista-${t.clave}", { App.ficha(t) }, onLongClick = { menuTitulo(t) })
            }
            item(key = "animos") { FilaAnimos() }
            fila("parati", "Te va a encantar", paraTi, { it.first.clave }) { (t, n) ->
                TarjetaPoster(t, "parati-${t.clave}", { App.ficha(t) }, prevista = n, onLongClick = { menuTitulo(t) })
            }
        }
        d.filas.forEach { f ->
            if (f.clave == "top10") {
                fila(f.clave, f.titulo, f.items, { it.clave }) { t -> TarjetaTop(t, f.items.indexOf(t) + 1, "top-${t.clave}") }
                return@forEach
            }
            // Descubre con «Para mí»: cada fila ordenada por tu nota prevista
            val previstas = if (p == Pestana.DESCUBRE && App.descParaMi) f.items.associateWith { es.cinemood.tv.datos.Gusto.preverRapido(it) } else null
            val items = previstas?.let { m -> f.items.sortedByDescending { m[it] ?: 0.0 } } ?: f.items
            fila(f.clave + (if (previstas != null) "-pm" else ""), f.titulo, items, { it.clave }) { t ->
                TarjetaPoster(t, "${f.clave}-${t.clave}", { App.ficha(t) }, onLongClick = { menuTitulo(t) }, cintaSerie = p != Pestana.SERIES,
                    prevista = previstas?.get(t),
                    pedirSiNada = d.portada.isEmpty() && p != Pestana.DESCUBRE && f == d.filas.first() && t == f.items.first())
            }
        }
        if (p == Pestana.SERIES || p == Pestana.PELICULAS) item(key = "generos") { FilaGeneros(if (p == Pestana.SERIES) "tv" else "movie") }
        if (p == Pestana.INICIO) item(key = "tmdb") { Texto("Datos de películas y series: TMDB", Modifier.padding(start = MARGEN.dp, top = 30.dp), tam = 12, color = C.tenue) }
    }
    }
}

/** Etiqueta de la portada, como en las plataformas: «Nº 1», «Recién llegada», «Próximamente»… (texto, destacada) */
fun etiquetaPortada(t: Titulo, posicion: Int): Pair<String, Boolean>? {
    // Fecha de estreno en España si la ficha ya está precargada (la de TMDB por defecto es la mundial)
    val ficha = Catalogo.fichas.get(t.clave)
    val fecha = ficha?.fechaEs ?: t.fecha
    val dias = try { java.time.temporal.ChronoUnit.DAYS.between(java.time.LocalDate.parse(fecha), java.time.LocalDate.now()) } catch (e: Exception) { null }
    return when {
        posicion == 0 -> "Nº 1 esta semana" to true
        dias != null && dias < 0 -> (ficha?.cines?.takeIf { it.startsWith("Estreno") } ?: "Próximamente") to false
        dias != null && dias <= 45 -> (if (t.esSerie) "🔥 Serie nueva" else "🔥 Recién llegada") to true
        posicion in 1..2 -> "Top ${posicion + 1} esta semana" to false
        t.nota >= 7.8 -> "⭐ Muy valorada" to false
        else -> null
    }
}

/** Portada grande de arriba: va cambiando sola; con ← y → se pasa a mano; OK abre la ficha */
@Composable
fun Portada(lista: List<Pair<Titulo, String?>>) {
    var i by remember { mutableIntStateOf(0) }
    var enfocada by remember { mutableStateOf(false) }
    val (t, logo) = lista[i.coerceIn(0, lista.lastIndex)]
    // Tráiler mudo: con la portada enfocada y quieta 2,5 s (mientras suena, la portada no rota)
    val trailer = trailerActivo(Catalogo.fichas.get(t.clave)?.trailer, enfocada)
    LaunchedEffect(i, lista.size, trailer) { if (trailer != null) return@LaunchedEffect; delay(9000); if (lista.isNotEmpty()) i = (i + 1) % lista.size }
    var fichasListas by remember { mutableIntStateOf(0) }
    LaunchedEffect(lista) { lista.forEach { (t, _) -> try { Catalogo.detalle(t.tipo, t.id); fichasListas++ } catch (e: Exception) { } } }
    val forma = RoundedCornerShape(10.dp)
    Surface(
        onClick = { App.ficha(t) },
        modifier = Modifier.padding(horizontal = MARGEN.dp).padding(top = 6.dp).fillMaxWidth().height(310.dp)
            .focoRecordado("portada", pedirSiNada = true)
            .onFocusChanged { enfocada = it.hasFocus }
            .onPreviewKeyEvent { e ->
                if (e.type != KeyEventType.KeyDown) return@onPreviewKeyEvent false
                when (e.key) {
                    Key.DirectionRight -> { i = (i + 1) % lista.size; true }
                    Key.DirectionLeft -> { i = (i - 1 + lista.size) % lista.size; true }
                    else -> false
                }
            },
        shape = ClickableSurfaceDefaults.shape(forma),
        colors = ClickableSurfaceDefaults.colors(containerColor = C.superficie, focusedContainerColor = C.superficie),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1.01f),
        border = ClickableSurfaceDefaults.border(focusedBorder = Border(BorderStroke(3.dp, C.tinta), shape = forma)), glow = halo(),
    ) {
        @Suppress("UNUSED_EXPRESSION") fichasListas   // repinta cuando llegan las edades
        AnimatedContent(targetState = t to logo, transitionSpec = { fadeIn(tween(500)) togetherWith fadeOut(tween(500)) }, label = "portada") { (x, lg) ->
            Box(Modifier.fillMaxSize()) {
                Imagen(Tmdb.img(x.fondo, "w1280"), Modifier.fillMaxSize(), descripcion = x.nombre, alineacion = Alignment.TopCenter, fundido = true)
                if (trailer != null && x.clave == t.clave) TrailerPortada(trailer)
                Box(Modifier.fillMaxSize().velo())
                Column(Modifier.align(Alignment.BottomStart).padding(28.dp).fillMaxWidth(0.55f)) {
                    if (lg != null) Imagen(Tmdb.img(lg, "w500"), Modifier.heightIn(max = 90.dp).fillMaxWidth(0.8f), ajuste = ContentScale.Fit, descripcion = x.nombre, alineacion = Alignment.BottomStart)
                    else Texto(x.nombre, tam = 40, peso = FontWeight.ExtraBold, serif = true, color = C.tinta, lineas = 2)
                    Spacer(Modifier.height(12.dp))
                    etiquetaPortada(x, lista.indexOfFirst { it.first.clave == x.clave })?.let { (txt, destacada) ->
                        Etiqueta(txt, if (destacada) Color.White else C.tinta, if (destacada) C.acento else C.superficie3)
                        Spacer(Modifier.height(10.dp))
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        val gen = x.generos.firstNotNullOfOrNull { (if (x.esSerie) Catalogo.GENEROS_SERIE else Catalogo.GENEROS_PELI)[it] }
                        Texto(listOfNotNull(if (x.esSerie) "Serie" else "Película", gen, x.anio.ifEmpty { null }).joinToString("  ·  "), tam = 15, peso = FontWeight.Bold, color = C.tinta, lineas = 1)
                        if (x.nota > 0) { Spacer(Modifier.width(12.dp)); Texto("${(x.nota * 10).toInt()} %", tam = 15, lineas = 1, peso = FontWeight.Bold, color = if (x.nota >= 7) C.verde else C.ambar) }
                        // Edad recomendada, si la ficha ya está cargada (se precarga al pasar por la portada)
                        Catalogo.fichas.get(x.clave)?.edad?.takeIf { it.isNotEmpty() }?.let { e ->
                            Spacer(Modifier.width(12.dp)); Etiqueta(if (e == "TP") "TP" else "$e+", C.tinta, Color.Transparent, C.suave)
                        }
                    }
                    if (x.sinopsis.isNotEmpty()) { Spacer(Modifier.height(8.dp)); Texto(x.sinopsis, tam = 14, color = C.suave, lineas = 2, alto = 20) }
                }
                Row(Modifier.align(Alignment.BottomEnd).padding(24.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    lista.indices.forEach { k -> Box(Modifier.size(if (k == i) 18.dp else 7.dp, 7.dp).background(if (k == i) C.tinta else C.tinta.copy(alpha = 0.4f), CircleShape)) }
                }
            }
        }
    }
}

@Composable
private fun FilaChips(titulo: String, contenido: LazyListScope.() -> Unit) {
    Column(Modifier.padding(top = 22.dp)) {
        Texto(titulo, Modifier.padding(start = MARGEN.dp, bottom = 10.dp), tam = 20, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta)
        LazyRow(Modifier.fillMaxWidth(), contentPadding = PaddingValues(horizontal = MARGEN.dp, vertical = 6.dp), horizontalArrangement = Arrangement.spacedBy(10.dp), content = contenido)
    }
}

/** Cartel del Top 10 con su número grande al lado */
@Composable
fun TarjetaTop(t: Titulo, n: Int, clave: String) {
    // El número va pegado al pie del cartel; debajo del cartel, el título
    Row(verticalAlignment = Alignment.Top) {
        Box(Modifier.height(177.dp), contentAlignment = Alignment.BottomEnd) { androidx.tv.material3.Text(n.toString(), fontFamily = Cabinet, fontWeight = FontWeight.ExtraBold, fontSize = androidx.compose.ui.unit.TextUnit(if (n == 10) 92f else 120f, androidx.compose.ui.unit.TextUnitType.Sp),
            modifier = Modifier.padding(end = 2.dp).offset(y = 18.dp),
            // Los tres primeros, rellenos con el degradado rojo → ámbar; del 4 al 10, contorno claro
            style = if (n <= 3) androidx.compose.ui.text.TextStyle(brush = androidx.compose.ui.graphics.Brush.verticalGradient(listOf(Color(0xFFFF7A3D), C.acento)))
                else androidx.compose.ui.text.TextStyle(color = C.suave.copy(alpha = 0.85f), drawStyle = androidx.compose.ui.graphics.drawscope.Stroke(width = 5f))) }
        TarjetaPoster(t, clave, { App.ficha(t) }, ancho = 118.dp, onLongClick = { menuTitulo(t) }, conTitulo = true)
    }
}

/** «Sorpréndeme»: un estado de ánimo al azar y, de ahí, un título bien valorado al azar */
fun sorprendeme() {
    App.avisar("Buscando algo para ti…")
    App.ambito.launch {
        try {
            val a = Catalogo.ANIMOS.random(); val tipo = listOf("movie", "tv").random()
            val t = Catalogo.animo(a, tipo, (1..3).random()).filter { it.fondo != null }.randomOrNull() ?: Catalogo.tendencias("all").random()
            App.aviso = null
            App.ficha(t)
        } catch (e: Exception) { App.error(e) }
    }
}

@Composable
fun FilaAnimos() = FilaChips("¿Cómo te sientes hoy?") {
    item(key = "noche") { Boton("¿Qué vemos esta noche?", { App.abrir(Pantalla.Noche()) }, Modifier.focoRecordado("noche"), icono = "🌙", principal = true) }
    item(key = "sorpresa") { Boton("Sorpréndeme", { sorprendeme() }, Modifier.focoRecordado("sorpresa"), icono = "🎲") }
    items(Catalogo.ANIMOS, key = { it.clave }) { a ->
        Boton(a.nombre, modifier = Modifier.focoRecordado("animo-${a.clave}"), onClick = {
            App.abrir(Pantalla.Categoria("Para cuando estás ${a.nombre.lowercase()}", listOf("movie", "tv")) { tipo, pag -> Catalogo.animo(a, tipo, pag) })
        })
    }
}

@Composable
fun FilaGeneros(tipo: String) = FilaChips("Todos los géneros") {
    val g = if (tipo == "tv") Catalogo.GENEROS_SERIE else Catalogo.GENEROS_PELI
    items(g.entries.toList(), key = { it.key }) { (id, n) ->
        Boton(n, modifier = Modifier.focoRecordado("gen-$id"), onClick = {
            App.abrir(Pantalla.Categoria(n, listOf(tipo)) { tp, pag -> Catalogo.genero(tp, id, pag) })
        })
    }
}

@Composable
fun FilaPlataformas(pedir: Boolean = true) = FilaChips("Por plataforma") {
    items(PLATAFORMAS, key = { it.first }) { (id, n) ->
        Boton(n, modifier = Modifier.focoRecordado("plat-$id", pedirSiNada = pedir && id == PLATAFORMAS.first().first), onClick = {
            App.abrir(Pantalla.Categoria("En $n", listOf("movie", "tv")) { tp, pag -> Catalogo.plataforma(tp, id, pag) })
        })
    }
    item(key = "animos") { Spacer(Modifier.width(20.dp)) }
    items(Catalogo.ANIMOS, key = { "a" + it.clave }) { a ->
        Boton(a.nombre, modifier = Modifier.focoRecordado("danimo-${a.clave}"), onClick = {
            App.abrir(Pantalla.Categoria("Para cuando estás ${a.nombre.lowercase()}", listOf("movie", "tv")) { tipo, pag -> Catalogo.animo(a, tipo, pag) })
        })
    }
}

/** Top 10 de hoy en Descubre, con Todo / Películas / Series */
@Composable
fun TopDescubre() {
    val tipos = listOf("all" to "Todo", "movie" to "Películas", "tv" to "Series")
    var lista by remember { mutableStateOf(cacheTop[App.descTop] ?: emptyList()) }
    LaunchedEffect(App.descTop) {
        val k = App.descTop
        lista = cacheTop[k] ?: try { Catalogo.topHoy(k).also { cacheTop[k] = it } } catch (e: Exception) { emptyList() }
    }
    Column(Modifier.padding(top = 22.dp)) {
        Row(Modifier.padding(start = MARGEN.dp, end = MARGEN.dp, bottom = 6.dp), verticalAlignment = Alignment.CenterVertically) {
            Texto("Top 10 de hoy", Modifier.padding(end = 18.dp), tam = 20, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta)
            tipos.forEach { (k, n) -> Chip(n, App.descTop == k, { App.descTop = k }, Modifier.padding(end = 8.dp).focoRecordado("desc-top-$k")) }
        }
        LazyRow(Modifier.fillMaxWidth(), contentPadding = PaddingValues(horizontal = MARGEN.dp, vertical = 6.dp), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            items(lista, key = { "dtop-" + it.clave }) { t -> TarjetaTop(t, lista.indexOf(t) + 1, "dtop-${t.clave}") }
        }
    }
}
private val cacheTop = HashMap<String, List<Titulo>>()

/** Rejilla de carteles con carga por páginas al llegar al final */
@Composable
fun Rejilla(
    items: List<Titulo>, prefijo: String, modifier: Modifier = Modifier, alFinal: (() -> Unit)? = null,
    cabecera: (@Composable () -> Unit)? = null, etiqueta: (Titulo) -> String = { "" }, pedirPrimero: Boolean = true,
) {
    val estado = rememberLazyGridState()
    if (alFinal != null) LaunchedEffect(estado, items.size) {
        snapshotFlow { estado.layoutInfo.visibleItemsInfo.lastOrNull()?.index ?: 0 }
            .distinctUntilChanged().filter { it >= items.size - 8 }.collect { alFinal() }
    }
    LazyVerticalGrid(
        columns = GridCells.Adaptive(132.dp), state = estado, modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = MARGEN.dp, end = MARGEN.dp, bottom = 50.dp, top = 6.dp),
        horizontalArrangement = Arrangement.spacedBy(18.dp), verticalArrangement = Arrangement.spacedBy(20.dp),
    ) {
        if (cabecera != null) item(span = { androidx.compose.foundation.lazy.grid.GridItemSpan(maxLineSpan) }, key = "cab") { cabecera() }
        itemsIndexed(items, key = { _, t -> t.clave }) { idx, t ->
            TarjetaPoster(t, "$prefijo-${t.clave}", { App.ficha(t) }, ancho = 132.dp, conTitulo = true, onLongClick = { menuTitulo(t) }, etiqueta = etiqueta(t), pedirSiNada = pedirPrimero && idx == 0)
        }
    }
}

@Composable
fun PantallaCategoria(c: Pantalla.Categoria) {
    var tipo by remember { mutableStateOf(c.tipos.first()) }
    val items = remember(tipo) { mutableStateListOf<Titulo>() }
    var pagina by remember(tipo) { mutableIntStateOf(0) }
    var cargando by remember(tipo) { mutableStateOf(false) }
    var fin by remember(tipo) { mutableStateOf(false) }
    val ambito = androidx.compose.runtime.rememberCoroutineScope()
    fun mas() {
        if (cargando || fin || pagina >= 15) return
        cargando = true
        ambito.launch {
            try { val n = c.cargar(tipo, pagina + 1); pagina++; val vistos = items.map { it.clave }.toSet(); items.addAll(n.filter { it.clave !in vistos }); if (n.isEmpty()) fin = true }
            catch (e: Exception) { App.error(e); fin = true }
            cargando = false
        }
    }
    LaunchedEffect(tipo) { mas() }
    Column(Modifier.fillMaxSize()) {
        Row(Modifier.padding(start = MARGEN.dp, end = MARGEN.dp, top = 28.dp, bottom = 14.dp), verticalAlignment = Alignment.CenterVertically) {
            Texto(c.titulo, tam = 28, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta)
            Spacer(Modifier.weight(1f))
            if (c.tipos.size > 1) c.tipos.forEach { tp ->
                Chip(if (tp == "tv") "Series" else "Películas", tipo == tp, { tipo = tp }, Modifier.padding(start = 8.dp).focoRecordado("tipo-$tp"))
            }
        }
        if (items.isEmpty()) Cargando(if (fin) "No hay nada por aquí." else "Cargando…")
        else Rejilla(items, "cat-$tipo", alFinal = { mas() })
    }
}

/** Buscar: teclado propio a la izquierda (pensado para el mando) y resultados a la derecha, al momento */
@Composable
fun PantallaBuscar() {
    var texto by remember(App.versionBusqueda) { mutableStateOf(App.ultimaBusqueda) }
    var resultados by remember { mutableStateOf<List<Titulo>>(emptyList()) }
    var personas by remember { mutableStateOf<List<Catalogo.PersonaBuscada>>(emptyList()) }
    var hoy by remember { mutableStateOf<List<Titulo>>(emptyList()) }
    var buscando by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { hoy = try { Catalogo.masVistoHoy() } catch (e: Exception) { emptyList() } }
    LaunchedEffect(texto) {
        App.ultimaBusqueda = texto
        if (texto.isBlank()) { resultados = emptyList(); personas = emptyList(); return@LaunchedEffect }
        delay(350)
        buscando = true
        val b = try { Catalogo.buscar(texto) } catch (e: Exception) { App.error(e); Catalogo.Busqueda(emptyList(), emptyList()) }
        resultados = b.titulos; personas = b.personas
        buscando = false
    }
    val lista = if (texto.isBlank()) hoy else resultados
    Column(Modifier.fillMaxSize()) {
        BarraSuperior(Pestana.BUSCAR)
        val frA = remember { androidx.compose.ui.focus.FocusRequester() }
        Row(Modifier.fillMaxSize().focusProperties { enter = { frA } }.focusGroup()) {
            Teclado(texto, { texto = it }, Modifier.padding(start = MARGEN.dp, top = 8.dp).width(342.dp), frA)
            Rejilla(lista, "buscar", Modifier.weight(1f), pedirPrimero = false, cabecera = { Column {
                if (personas.isNotEmpty() && texto.isNotBlank()) {
                    Texto("Personas", Modifier.padding(top = 14.dp, bottom = 8.dp), tam = 20, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta)
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(14.dp), contentPadding = PaddingValues(vertical = 6.dp)) {
                        items(personas, key = { it.id }) { p -> TarjetaPersona(p) }
                    }
                }
                Texto(when {
                    texto.isBlank() -> "Lo más visto hoy"
                    buscando && resultados.isEmpty() -> "Buscando «$texto»…"
                    resultados.isEmpty() -> "Sin resultados para «$texto»"
                    else -> "Resultados para «$texto»"
                }, Modifier.padding(top = 14.dp, bottom = 4.dp), tam = 20, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta)
            } })
        }
    }
}

/** Actor, actriz o director: al pulsar, sus películas y series */
@Composable
private fun TarjetaPersona(p: Catalogo.PersonaBuscada) =
    TarjetaCara(p.nombre, p.oficio, p.foto, "persona-${p.id}", { App.abrir(Pantalla.Categoria("Con ${p.nombre}", listOf("movie", "tv")) { tp, pag -> Catalogo.dePersona(p.id, tp, pag, p.director) }) }, ancho = 118.dp, tamFoto = 84.dp)

private val TECLAS = (('A'..'N') + 'Ñ' + ('O'..'Z') + ('1'..'9') + '0').map { it.toString() }

@Composable
internal fun Teclado(texto: String, onCambio: (String) -> Unit, modifier: Modifier = Modifier, frA: androidx.compose.ui.focus.FocusRequester) {
    Column(modifier) {
        // Lo escrito
        Row(Modifier.fillMaxWidth().background(C.superficie2, RoundedCornerShape(8.dp)).padding(horizontal = 14.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
            Icono("🔍", tam = 18, color = C.suave); Spacer(Modifier.width(12.dp))
            Texto(texto.ifEmpty { "Escribe con las letras…" }, tam = 17, peso = FontWeight.Medium, color = if (texto.isEmpty()) C.tenue else C.tinta, lineas = 1)
            if (texto.isNotEmpty()) Texto("▏", tam = 20, color = C.acentoTexto)
        }
        Spacer(Modifier.height(10.dp))
        TECLAS.chunked(7).forEachIndexed { f, fila ->
            Row(Modifier.padding(bottom = 6.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                fila.forEach { t -> Tecla(t, Modifier.width(43.dp).let { if (t == "A") it.focusRequester(frA) else it }.focoRecordado("tecla-$t", pedirSiNada = t == "A")) { onCambio(texto + t.lowercase()) } }
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Tecla("Espacio", Modifier.width(150.dp).focoRecordado("tecla-esp")) { if (texto.isNotEmpty() && !texto.endsWith(" ")) onCambio("$texto ") }
            Tecla("⌫", Modifier.width(60.dp).focoRecordado("tecla-del")) { onCambio(texto.dropLast(1)) }
            Tecla("Borrar", Modifier.width(120.dp).focoRecordado("tecla-borrar")) { onCambio("") }
        }
    }
}

@Composable
private fun Tecla(t: String, modifier: Modifier, alPulsar: () -> Unit) {
    val forma = RoundedCornerShape(6.dp)
    Surface(
        onClick = alPulsar, modifier = modifier.height(40.dp),
        shape = ClickableSurfaceDefaults.shape(forma),
        colors = ClickableSurfaceDefaults.colors(containerColor = C.superficie2, contentColor = C.tinta, focusedContainerColor = C.tinta, focusedContentColor = C.fondo),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1.08f),
    ) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { Texto(t, tam = 16, peso = FontWeight.Bold) }
    }
}

@Composable
fun PantallaMiLista() {
    var todo by remember { mutableStateOf<List<EnLista>?>(App.cacheLista) }
    var filtro by remember { mutableStateOf("pendientes") }
    LaunchedEffect(App.versionLista) {
        try { todo = MiLista.cargar(); App.cacheLista = todo } catch (e: Exception) { App.error(e); if (todo == null) todo = emptyList() }
    }
    val l = todo
    val visibles = when (filtro) {
        "pendientes" -> l?.filter { it.pendiente && !it.visto }
        "vistas" -> l?.filter { it.visto }
        "series" -> l?.filter { it.t.esSerie }
        else -> l
    }?.map { it.t } ?: emptyList()
    Column(Modifier.fillMaxSize()) {
    val ctxL = LocalContext.current
    LaunchedEffect(Unit) { es.cinemood.tv.datos.Estrenos.visitado(ctxL); try { es.cinemood.tv.datos.Estrenos.cargar(ctxL) } catch (e: Exception) { }; es.cinemood.tv.datos.Estrenos.visitado(ctxL) }
    BarraSuperior(Pestana.MI_LISTA)
    Rejilla(visibles, "lista-$filtro", Modifier.weight(1f), pedirPrimero = false, etiqueta = { t -> l?.firstOrNull { it.t.clave == t.clave }?.puntuacion?.let { "★ $it" } ?: "" }, cabecera = {
        Column {
            val estrenos = es.cinemood.tv.datos.Estrenos.lista.orEmpty()
            if (estrenos.isNotEmpty()) {
                Texto("Estrenos", Modifier.padding(top = 14.dp, bottom = 8.dp), tam = 20, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta)
                LazyRow(Modifier.offset(x = (-8).dp), contentPadding = PaddingValues(horizontal = 8.dp, vertical = 6.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    items(estrenos, key = { "${it.t.id}-${it.temporada}-${it.episodio}" }) { e ->
                        val c = Contexto(e.t, e.temporada, e.episodio, e.nombre)
                        TarjetaApaisada(Tmdb.img(e.imagen, "w300"), e.t.nombre,
                            "T${e.temporada} · E${e.episodio} · " + cuandoEstreno(e.fecha), "estreno-${e.t.id}-${e.temporada}-${e.episodio}",
                            onClick = { if (e.emitido) App.reproducirAuto(ctxL, c) else App.ficha(e.t) }, ancho = 240.dp,
                            etiqueta = if (e.emitido) "" else "Próximo",
                            onLongClick = { App.ficha(e.t) })
                    }
                }
            }
            Row(Modifier.padding(top = 14.dp, bottom = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                Texto("Mi lista", tam = 28, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta)
                Spacer(Modifier.width(24.dp))
                listOf("pendientes" to "Pendientes", "vistas" to "Vistas", "series" to "Series", "todo" to "Todo").forEach { (k, n) ->
                    Chip(n, filtro == k, { filtro = k }, Modifier.padding(end = 8.dp).focoRecordado("filtro-$k", pedirSiNada = k == "pendientes"))
                }
            }
            Texto(when {
                l == null -> "Cargando…"
                visibles.isEmpty() -> "Vacía"
                else -> "${visibles.size} títulos"
            }, Modifier.padding(bottom = 6.dp), tam = 14, color = C.suave)
        }
    })
    }
}

/** «Hoy», «Ayer», «Hace 3 días», «Mañana» o «12 dic» */
private fun cuandoEstreno(f: java.time.LocalDate): String {
    val d = java.time.temporal.ChronoUnit.DAYS.between(java.time.LocalDate.now(), f)
    return when {
        d == 0L -> "Hoy"
        d == -1L -> "Ayer"
        d < 0 -> "Hace ${-d} días"
        d == 1L -> "Mañana"
        else -> f.format(java.time.format.DateTimeFormatter.ofPattern("d MMM", java.util.Locale("es", "ES"))).replace(".", "")
    }
}
