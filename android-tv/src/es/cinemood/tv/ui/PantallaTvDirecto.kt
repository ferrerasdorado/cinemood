@file:OptIn(ExperimentalTvMaterial3Api::class)

package es.cinemood.tv.ui

import android.graphics.BitmapFactory
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.tv.material3.Border
import androidx.tv.material3.ClickableSurfaceDefaults
import androidx.tv.material3.ExperimentalTvMaterial3Api
import androidx.tv.material3.Surface
import coil.compose.AsyncImage
import kotlinx.coroutines.launch
import es.cinemood.tv.CanalDirectoActivity
import es.cinemood.tv.datos.CanalDirecto
import es.cinemood.tv.datos.CanalesDirecto
import es.cinemood.tv.datos.PaisTv
import es.cinemood.tv.datos.ListaTv
import es.cinemood.tv.datos.ListasTv
import es.cinemood.tv.datos.Epg
import es.cinemood.tv.datos.Programa

// CineMood TV · «TV en directo»: canales gratuitos y en abierto, por país, con Pluto TV en vivo.
// Las tarjetas son de tamaño contenido (como una guía de canales): el logo va centrado sobre una placa clara u
// oscura según el propio logo, para que se lea siempre, y bajo él el nombre y lo que se emite ahora.

private val PLACA_CLARA = Color(0xFFE8E6E1)
private val PLACA_OSCURA = Color(0xFF2B2F2C)

@Composable
fun PantallaTvDirecto() {
    // Pestañas: los países fijos, Pluto TV y, al final, las listas M3U que hayas añadido desde la web (Tú → Listas de TV)
    var listas by remember { mutableStateOf<List<ListaTv>>(emptyList()) }
    val ctxFav = androidx.compose.ui.platform.LocalContext.current
    LaunchedEffect(Unit) { es.cinemood.tv.datos.Favoritos.iniciar(ctxFav); listas = ListasTv.mias() }
    // ⭐ Favoritos va la primera (solo si tienes alguno); luego los países y tus listas M3U
    val favHay = es.cinemood.tv.datos.Favoritos.version.let { es.cinemood.tv.datos.Favoritos.hay }
    val pestanas = remember(listas, es.cinemood.tv.datos.Favoritos.version) {
        (if (es.cinemood.tv.datos.Favoritos.hay) listOf(PaisTv("fav", "Favoritos", "⭐", emptyList(), dinamico = true)) else emptyList()) +
        CanalesDirecto.paises + listas.map { PaisTv("m3u-${it.id}", it.nombre, "📋", emptyList(), dinamico = true) }
    }
    var pais by remember { mutableStateOf(CanalesDirecto.paises.first()) }
    val cargados = remember { mutableStateMapOf<String, List<CanalDirecto>>() }
    val errores = remember { mutableStateMapOf<String, String>() }
    var intento by remember { mutableIntStateOf(0) }
    LaunchedEffect(pais, intento) {
        if (pais.id == "fav" || !pais.dinamico || (cargados[pais.id] != null && intento == 0)) return@LaunchedEffect
        errores.remove(pais.id)
        val p = pais
        try {
            cargados[p.id] = if (p.id == "pluto") CanalesDirecto.pluto(forzar = intento > 0)
                else ListasTv.canales(listas.first { "m3u-${it.id}" == p.id }, forzar = intento > 0)
        } catch (e: Exception) {
            errores[p.id] = if (p.id == "pluto") "No se ha podido cargar Pluto TV. Comprueba la conexión."
                else "No se ha podido abrir la lista «${p.nombre}». Revisa que la dirección siga funcionando."
        }
        intento = 0
    }
    // Guía de programación: la de TDTChannels para España y la que declare cada lista M3U (url-tvg)
    var guia by remember { mutableStateOf<Map<String, List<Programa>>>(emptyMap()) }
    val favs = es.cinemood.tv.datos.Favoritos.version.let { es.cinemood.tv.datos.Favoritos.lista }
    // Si quitas el último favorito estando en esa pestaña, vuelve a España
    LaunchedEffect(es.cinemood.tv.datos.Favoritos.version) { if (pais.id == "fav" && !es.cinemood.tv.datos.Favoritos.hay) pais = CanalesDirecto.paises.first() }
    val base = when { pais.id == "fav" -> favs.map { it.canal }; pais.dinamico -> cargados[pais.id].orEmpty(); else -> pais.canales }
    LaunchedEffect(pais.id, base.size) {
        guia = emptyMap()
        val url = when { pais.id == "es" -> CanalesDirecto.EPG_ESPANA; pais.id.startsWith("m3u-") -> ListasTv.guias[pais.id.removePrefix("m3u-")]; else -> null } ?: return@LaunchedEffect
        val ids = base.mapNotNull { it.epgId }.toSet(); if (ids.isEmpty()) return@LaunchedEffect
        guia = try { Epg.guia(url, ids) } catch (e: Exception) { emptyMap() }
    }
    val canales = remember(base, guia) { if (guia.isEmpty()) base else base.map { Epg.aplicar(it, guia) } }
    var lista by remember { mutableStateOf(CanalesDirecto.vistaLista) }
    var buscando by remember { mutableStateOf(false) }
    val frBuscar = remember { androidx.compose.ui.focus.FocusRequester() }
    // Al salir del buscador, el foco vuelve a «Buscar canal»
    val cerrarBuscador: () -> Unit = {
        buscando = false
        App.pila.lastOrNull()?.clave?.let { App.focoGuardado[it] = "tv-buscar" }
        App.versionFoco++
    }
    if (buscando) { BuscadorCanales(pestanas, listas, cargados, cerrarBuscador); return }

    // Atrás: si has bajado por los canales, vuelve arriba (a las categorías) en vez de salir de «En directo».
    // Así no te sales de la app sin querer y vuelves al menú de un toque.
    val estadoLista = androidx.compose.foundation.lazy.rememberLazyListState()
    val ambito = rememberCoroutineScope()
    val paisAhora = rememberUpdatedState(pais)
    androidx.compose.runtime.DisposableEffect(Unit) {
        App.alAtras = {
            if (estadoLista.firstVisibleItemIndex > 0 || estadoLista.firstVisibleItemScrollOffset > 0) {
                App.pila.lastOrNull()?.clave?.let { App.focoGuardado[it] = "pais-${paisAhora.value.id}" }
                App.versionFoco++
                ambito.launch { estadoLista.animateScrollToItem(0) }
                true
            } else false
        }
        onDispose { App.alAtras = null }
    }

    Column(Modifier.fillMaxSize()) {
        BarraSuperior(Pestana.TV_DIRECTO)
        LazyColumn(Modifier.fillMaxWidth().weight(1f), state = estadoLista, contentPadding = PaddingValues(top = 4.dp, bottom = 60.dp)) {
            item(key = "cabecera") {
                Column(Modifier.padding(start = MARGEN.dp, end = MARGEN.dp, top = 8.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Texto("TV en directo", tam = 28, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta)
                        Spacer(Modifier.width(14.dp))
                        EnDirecto()
                        Spacer(Modifier.weight(1f))
                        Chip("🔍  Buscar canal", false, onClick = { buscando = true }, modifier = Modifier.focusRequester(frBuscar).focoRecordado("tv-buscar"))
                        Spacer(Modifier.width(10.dp))
                        Chip("▦  Cuadrícula", !lista, onClick = { lista = false; CanalesDirecto.vistaLista = false }, modifier = Modifier.focoRecordado("tv-cuadricula"))
                        Spacer(Modifier.width(8.dp))
                        Chip("☰  Lista", lista, onClick = { lista = true; CanalesDirecto.vistaLista = true }, modifier = Modifier.focoRecordado("tv-lista"))
                    }
                    Spacer(Modifier.height(4.dp))
                    Texto("Canales gratuitos y en abierto. ◀ Atrás vuelve a las categorías · en el reproductor, ▲ ▼ cambian de canal.", tam = 14, color = C.suave)
                }
            }
            item(key = "paises") {
                LazyRow(
                    contentPadding = PaddingValues(horizontal = MARGEN.dp, vertical = 14.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    items(pestanas, key = { it.id }) { p ->
                        Chip(etiquetaPais(p, if (p.dinamico) cargados[p.id]?.size else p.canales.size), p.id == pais.id, onClick = { pais = p },
                            // ▲ desde los países va a «Buscar canal» (si no, saltaría a la barra de arriba)
                            modifier = Modifier.focusProperties { up = frBuscar }.focoRecordado("pais-${p.id}", pedirSiNada = p == CanalesDirecto.paises.first()))
                    }
                }
            }
            val error = errores[pais.id]
            when {
                pais.dinamico && error != null -> item(key = "error") {
                    Column(Modifier.padding(horizontal = MARGEN.dp, vertical = 24.dp)) {
                        Texto(error, tam = 16, color = C.suave)
                        Spacer(Modifier.height(12.dp))
                        Boton("Reintentar", { intento++ }, principal = true)
                    }
                }
                pais.id != "fav" && pais.dinamico && cargados[pais.id] == null -> item(key = "cargando") {
                    Cargando(if (pais.id == "pluto") "Cargando la parrilla de Pluto TV…" else "Abriendo la lista «${pais.nombre}»…")
                }
                else -> {
                    // En Favoritos se agrupan por el país de origen; en el resto, por su categoría.
                    val grupoDe: (CanalDirecto) -> String = if (pais.id == "fav") {
                        val m = favs.associate { it.canal.id to "${it.bandera}  ${it.paisNombre}" }; { c -> m[c.id] ?: "Favoritos" }
                    } else { c -> c.grupo }
                    val grupos = canales.map(grupoDe).distinct()
                    item(key = "categorias-${pais.id}") {
                        if (grupos.size > 1) LazyRow(
                            contentPadding = PaddingValues(horizontal = MARGEN.dp),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            item(key = "cat-tit") { Box(Modifier.height(36.dp), contentAlignment = Alignment.Center) { Texto("Ir a:", tam = 13, color = C.suave) } }
                            items(grupos, key = { "cat-$it" }) { g ->
                                Chip(g, false, onClick = {
                                    val canal0 = canales.first { it.grupo == g }
                                    App.pila.lastOrNull()?.clave?.let { App.focoGuardado[it] = (if (lista) "tvl-" else "tv-") + canal0.id }
                                    App.versionFoco++
                                    ambito.launch { estadoLista.animateScrollToItem(4 + grupos.indexOf(g)) }
                                }, modifier = Modifier.focoRecordado("cat-${pais.id}-$g"))
                            }
                        }
                    }
                    item(key = "nota-${pais.id}") {
                        val nota = when {
                            pais.id == "fav" -> "Mantén pulsado OK sobre un canal para quitarlo de favoritos."
                            pais.id == "pluto" -> "Pluto TV es un servicio gratuito con anuncios. Parrilla en directo de ${canales.size} canales."
                            pais.id.startsWith("m3u-") -> "Tu lista «${pais.nombre}» · ${canales.size} canales. Se gestiona desde la web: Tú → Listas de TV."
                            else -> null
                        }
                        if (nota != null) Texto(nota, Modifier.padding(start = MARGEN.dp, top = 6.dp, bottom = 2.dp), tam = 13, color = C.suave)
                    }
                    grupos.forEach { grupo ->
                        val delGrupo = canales.filter { grupoDe(it) == grupo }
                        item(key = "grupo-${pais.id}-$grupo") {
                            Column(Modifier.padding(top = 22.dp)) {
                                Texto(grupo, Modifier.padding(start = MARGEN.dp, bottom = if (lista) 8.dp else 10.dp), tam = 20, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta)
                                if (lista) {
                                    delGrupo.forEach { canal ->
                                        FilaCanal(canal, Modifier.padding(horizontal = MARGEN.dp, vertical = 4.dp), onLongClick = { marcarFavorito(canal, pais, favs) }) {
                                            CanalesDirecto.zapping = delGrupo
                                            CanalDirectoActivity.abrir(it, canal)
                                        }
                                    }
                                } else LazyRow(
                                    contentPadding = PaddingValues(horizontal = MARGEN.dp, vertical = 6.dp),
                                    horizontalArrangement = Arrangement.spacedBy(16.dp),
                                ) {
                                    items(delGrupo, key = { it.id }) { canal ->
                                        TarjetaCanal(canal, onLongClick = { marcarFavorito(canal, pais, favs) }) {
                                            CanalesDirecto.zapping = delGrupo
                                            CanalDirectoActivity.abrir(it, canal)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

private fun etiquetaPais(p: PaisTv, n: Int?) = if (n != null && n > 0) "${p.etiqueta}  ·  $n" else p.etiqueta

/** Píldora «● EN DIRECTO» */
@Composable
fun EnDirecto(pequeno: Boolean = false) {
    Row(
        Modifier.background(C.acento, RoundedCornerShape(50)).padding(horizontal = if (pequeno) 7.dp else 10.dp, vertical = if (pequeno) 2.dp else 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(if (pequeno) 6.dp else 7.dp).background(Color.White, CircleShape))
        Spacer(Modifier.width(5.dp))
        Texto("EN DIRECTO", tam = if (pequeno) 9 else 11, peso = FontWeight.ExtraBold, color = Color.White, lineas = 1)
    }
}

// ¿El logo es claro (blanco)? Entonces va sobre placa oscura; si no, sobre placa clara. Se mide una vez por logo.
private val esLogoClaro = HashMap<Int, Boolean>()

@Composable
private fun logoClaro(res: Int): Boolean {
    val ctx = LocalContext.current
    return remember(res) {
        esLogoClaro.getOrPut(res) {
            runCatching {
                val b = BitmapFactory.decodeResource(ctx.resources, res, BitmapFactory.Options().apply { inSampleSize = 4 })
                var suma = 0.0; var n = 0
                for (x in 0 until b.width step 2) for (y in 0 until b.height step 2) {
                    val p = b.getPixel(x, y); if ((p ushr 24) < 140) continue
                    val r = (p shr 16 and 0xFF) / 255.0; val g = (p shr 8 and 0xFF) / 255.0; val bl = (p and 0xFF) / 255.0
                    suma += 0.2126 * r + 0.7152 * g + 0.0722 * bl; n++
                }
                b.recycle()
                n > 0 && suma / n > 0.72
            }.getOrDefault(false)
        }
    }
}

@Composable
private fun TarjetaCanal(canal: CanalDirecto, onLongClick: (() -> Unit)? = null, onClick: (android.content.Context) -> Unit) {
    val ctx = LocalContext.current
    val forma = RoundedCornerShape(10.dp)
    val favorito = es.cinemood.tv.datos.Favoritos.version.let { es.cinemood.tv.datos.Favoritos.es(canal.id) }
    val claro = when {
        canal.logo != 0 -> logoClaro(canal.logo)
        canal.logoUrl != null -> true          // los logos de Pluto TV están pensados para fondo oscuro
        else -> true
    }
    val placa = if (claro) PLACA_OSCURA else PLACA_CLARA
    Column(Modifier.width(180.dp)) {
        Surface(
            onClick = { onClick(ctx) },
            onLongClick = onLongClick?.let { { it() } },
            modifier = Modifier.fillMaxWidth().aspectRatio(16f / 9f).focoRecordado("tv-${canal.id}"),
            shape = ClickableSurfaceDefaults.shape(forma),
            colors = ClickableSurfaceDefaults.colors(containerColor = placa, focusedContainerColor = placa),
            scale = ClickableSurfaceDefaults.scale(focusedScale = 1.07f),
            border = ClickableSurfaceDefaults.border(focusedBorder = Border(BorderStroke(3.dp, C.tinta), shape = forma)),
            glow = androidx.tv.material3.ClickableSurfaceDefaults.glow(focusedGlow = androidx.tv.material3.Glow(C.acento.copy(alpha = 0.5f), 18.dp)),
        ) {
            Box(
                Modifier.fillMaxSize().background(
                    Brush.verticalGradient(listOf(Color.White.copy(alpha = if (claro) 0.05f else 0f), Color.Black.copy(alpha = if (claro) 0.18f else 0.05f)))
                ),
            ) {
                // Logo contenido: como mucho ~45 % del ancho y un tercio del alto de la tarjeta (como en una guía de canales)
                Box(Modifier.fillMaxSize().padding(horizontal = 50.dp, vertical = 33.dp), contentAlignment = Alignment.Center) {
                    when {
                        canal.logo != 0 -> Image(painterResource(canal.logo), canal.nombre, Modifier.fillMaxSize(), contentScale = ContentScale.Fit)
                        canal.logoUrl != null -> AsyncImage(canal.logoUrl, canal.nombre, Modifier.fillMaxSize(), contentScale = ContentScale.Fit)
                        else -> Texto(canal.nombre, tam = 17, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta, centrado = true, lineas = 2)
                    }
                }
                if (favorito) Texto("⭐", Modifier.align(Alignment.TopEnd).padding(8.dp), tam = 15)
            }
        }
        Spacer(Modifier.height(9.dp))
        Texto(canal.nombre, tam = 15, peso = FontWeight.Bold, color = C.tinta, lineas = 1)
        Texto(canal.ahora?.let { "Ahora: $it" } ?: canal.emisora, tam = 12, color = C.suave, lineas = 1)
    }
}

/** Logo del canal centrado y contenido, sobre la placa que le corresponde (clara u oscura) */
@Composable
private fun LogoCanal(canal: CanalDirecto, modifier: Modifier, relleno: androidx.compose.foundation.layout.PaddingValues) {
    val claro = if (canal.logo != 0) logoClaro(canal.logo) else true
    Box(modifier.background(if (claro) PLACA_OSCURA else PLACA_CLARA, RoundedCornerShape(8.dp)).padding(relleno), contentAlignment = Alignment.Center) {
        when {
            canal.logo != 0 -> Image(painterResource(canal.logo), canal.nombre, Modifier.fillMaxSize(), contentScale = ContentScale.Fit)
            canal.logoUrl != null -> AsyncImage(canal.logoUrl, canal.nombre, Modifier.fillMaxSize(), contentScale = ContentScale.Fit)
            else -> Texto(canal.nombre, tam = 12, peso = FontWeight.ExtraBold, color = C.tinta, centrado = true, lineas = 2)
        }
    }
}

/** Vista de lista: una fila por canal con su logo, lo que se emite ahora (hasta qué hora) y lo siguiente */
@Composable
private fun FilaCanal(canal: CanalDirecto, modifier: Modifier = Modifier, etiqueta: String? = null, onLongClick: (() -> Unit)? = null, onClick: (android.content.Context) -> Unit) {
    val ctx = LocalContext.current
    val forma = RoundedCornerShape(10.dp)
    val favorito = es.cinemood.tv.datos.Favoritos.version.let { es.cinemood.tv.datos.Favoritos.es(canal.id) }
    val estrella = if (favorito) "⭐ " else ""
    Surface(
        onClick = { onClick(ctx) },
        onLongClick = onLongClick?.let { { it() } },
        modifier = modifier.fillMaxWidth().focoRecordado("tvl-${canal.id}"),
        shape = ClickableSurfaceDefaults.shape(forma),
        colors = ClickableSurfaceDefaults.colors(containerColor = C.superficie, focusedContainerColor = C.superficie3),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1.015f),
        border = ClickableSurfaceDefaults.border(focusedBorder = Border(BorderStroke(2.dp, C.tinta), shape = forma)),
    ) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
            LogoCanal(canal, Modifier.size(width = 104.dp, height = 58.dp), PaddingValues(horizontal = 16.dp, vertical = 10.dp))
            Spacer(Modifier.width(18.dp))
            // En el buscador (con etiqueta de país) va todo en una columna: el hueco es más estrecho
            if (etiqueta != null) {
                Column(Modifier.weight(1f)) {
                    Texto(estrella + canal.nombre, tam = 16, peso = FontWeight.Bold, color = C.tinta, lineas = 1)
                    Texto(etiqueta, tam = 12, color = C.suave, lineas = 1)
                    canal.ahora?.let { Texto("Ahora: $it" + (canal.hasta?.let { h -> " · hasta las $h" } ?: ""), tam = 12, color = C.acentoTexto, lineas = 1) }
                }
                return@Row
            }
            Column(Modifier.width(230.dp)) {
                Texto(estrella + canal.nombre, tam = 16, peso = FontWeight.Bold, color = C.tinta, lineas = 1)
                Texto(canal.emisora, tam = 12, color = C.suave, lineas = 1)
            }
            Spacer(Modifier.width(18.dp))
            Column(Modifier.weight(1f)) {
                if (canal.ahora != null) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Texto("AHORA", tam = 10, peso = FontWeight.ExtraBold, color = C.acentoTexto)
                        Spacer(Modifier.width(8.dp))
                        Texto(canal.ahora + (canal.hasta?.let { "  ·  hasta las $it" } ?: ""), tam = 14, peso = FontWeight.Medium, color = C.tinta, lineas = 1)
                    }
                    canal.siguiente?.let { Texto("Después  $it", tam = 12, color = C.suave, lineas = 1) }
                } else Texto("Sin guía de programación", tam = 13, color = C.suave.copy(alpha = 0.7f), lineas = 1)
            }
        }
    }
}

/**
 * Buscador de canales: busca en todos los países, en Pluto TV y en tus listas M3U a la vez,
 * por nombre del canal, emisora, grupo o lo que se emite ahora. Teclado a la izquierda y resultados a la derecha.
 */
@Composable
private fun BuscadorCanales(pestanas: List<PaisTv>, listas: List<ListaTv>, cargados: MutableMap<String, List<CanalDirecto>>, alCerrar: () -> Unit) {
    var texto by remember { mutableStateOf("") }
    var cargando by remember { mutableStateOf(true) }
    // Se cargan Pluto TV y las listas que aún no se hubieran abierto (los errores se ignoran: se busca en lo que haya)
    LaunchedEffect(Unit) {
        if (cargados["pluto"] == null) runCatching { cargados["pluto"] = CanalesDirecto.pluto() }
        listas.forEach { l -> if (cargados["m3u-${l.id}"] == null) runCatching { cargados["m3u-${l.id}"] = ListasTv.canales(l) } }
        cargando = false
    }
    // Índice de búsqueda (texto ya normalizado) y filtrado fuera del hilo principal: con listas de miles de
    // canales, hacerlo en cada pulsación bloqueaba el mando
    var indice by remember { mutableStateOf<List<Indexado>>(emptyList()) }
    LaunchedEffect(cargados.size, cargando) {
        // La guía de España (ya descargada al ver la pestaña, se reutiliza) para que los resultados digan qué echan
        val guiaEs = runCatching { Epg.guia(CanalesDirecto.EPG_ESPANA, CanalesDirecto.paises.first().canales.mapNotNull { it.epgId }.toSet()) }.getOrDefault(emptyMap())
        indice = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.Default) {
            pestanas.flatMap { p -> (if (p.dinamico) cargados[p.id].orEmpty() else if (p.id == "es") p.canales.map { Epg.aplicar(it, guiaEs) } else p.canales).map { c ->
                Indexado(c, p, CanalesDirecto.normalizar("${c.nombre} ${c.emisora} ${c.grupo} ${c.ahora.orEmpty()} ${p.nombre}"), CanalesDirecto.normalizar(c.nombre))
            } }
        }
    }
    val q = CanalesDirecto.normalizar(texto.trim())
    var resultados by remember { mutableStateOf<List<Pair<CanalDirecto, PaisTv>>>(emptyList()) }
    LaunchedEffect(q, indice) {
        if (q.isEmpty()) { resultados = emptyList(); return@LaunchedEffect }
        kotlinx.coroutines.delay(150)
        resultados = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.Default) {
            indice.asSequence().filter { q in it.clave }
                .sortedBy { if (it.nombre.startsWith(q)) 0 else if (q in it.nombre) 1 else 2 }
                .take(60).map { it.c to it.p }.toList()
        }
    }
    val todos = indice
    // Atrás cierra el buscador y vuelve a los canales (en vez de irse a Inicio)
    androidx.compose.runtime.DisposableEffect(Unit) {
        App.alAtras = { alCerrar(); true }
        onDispose { App.alAtras = null }
    }
    Column(Modifier.fillMaxSize()) {
        BarraSuperior(Pestana.TV_DIRECTO)
        val frA = remember { androidx.compose.ui.focus.FocusRequester() }
        // Al abrir, el foco va directo a la «A» del teclado
        LaunchedEffect(Unit) { kotlinx.coroutines.delay(120); runCatching { frA.requestFocus() } }
        Row(Modifier.fillMaxSize()) {
            Column(Modifier.padding(start = MARGEN.dp, top = 8.dp).width(342.dp)) {
                Teclado(texto, { texto = it }, Modifier.fillMaxWidth(), frA)
                Spacer(Modifier.height(14.dp))
                Boton("‹  Volver a los canales", alCerrar, Modifier.fillMaxWidth(), pequeno = true)
            }
            LazyColumn(Modifier.weight(1f), contentPadding = PaddingValues(start = 28.dp, end = MARGEN.dp, top = 8.dp, bottom = 60.dp)) {
                item(key = "titulo") {
                    Texto(when {
                        q.isEmpty() -> "Busca un canal en todos los países, Pluto TV y tus listas"
                        resultados.isEmpty() && cargando -> "Buscando «$texto»…"
                        resultados.isEmpty() -> "Ningún canal con «$texto»"
                        else -> "${resultados.size} ${if (resultados.size == 1) "canal" else "canales"} con «$texto»"
                    }, Modifier.padding(bottom = 10.dp), tam = 18, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta)
                    if (q.isEmpty()) Texto("Por nombre, cadena, temática o lo que se emite ahora. ${todos.size} canales disponibles" + if (cargando) " (cargando Pluto TV y tus listas…)" else ".", tam = 13, color = C.suave)
                }
                items(resultados, key = { (c, p) -> "b-${p.id}-${c.id}" }) { (c, p) ->
                    FilaCanal(c, Modifier.padding(vertical = 4.dp), etiqueta = "${p.bandera}  ${p.nombre}  ·  ${c.grupo}") {
                        CanalesDirecto.zapping = resultados.map { it.first }
                        CanalDirectoActivity.abrir(it, c)
                    }
                }
            }
        }
    }
}

private class Indexado(val c: CanalDirecto, val p: PaisTv, val clave: String, val nombre: String)

private fun marcarFavorito(canal: CanalDirecto, pais: PaisTv, favs: List<es.cinemood.tv.datos.FavCanal>) {
    val origen = if (pais.id == "fav") favs.firstOrNull { it.canal.id == canal.id } else null
    val pid = origen?.paisId ?: pais.id
    val pnombre = origen?.paisNombre ?: pais.nombre
    val bandera = origen?.bandera ?: pais.bandera
    val add = es.cinemood.tv.datos.Favoritos.alternar(canal, pid, pnombre, bandera)
    App.avisar(if (add) "⭐ «${canal.nombre}» añadido a Favoritos" else "«${canal.nombre}» quitado de Favoritos")
}
