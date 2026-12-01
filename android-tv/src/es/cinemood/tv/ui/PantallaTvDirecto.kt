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
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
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
    LaunchedEffect(Unit) { listas = ListasTv.mias() }
    val pestanas = remember(listas) { CanalesDirecto.paises + listas.map { PaisTv("m3u-${it.id}", it.nombre, "📋", emptyList(), dinamico = true) } }
    var pais by remember { mutableStateOf(CanalesDirecto.paises.first()) }
    val cargados = remember { mutableStateMapOf<String, List<CanalDirecto>>() }
    val errores = remember { mutableStateMapOf<String, String>() }
    var intento by remember { mutableIntStateOf(0) }
    LaunchedEffect(pais, intento) {
        if (!pais.dinamico || (cargados[pais.id] != null && intento == 0)) return@LaunchedEffect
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
    val base = if (pais.dinamico) cargados[pais.id].orEmpty() else pais.canales
    LaunchedEffect(pais.id, base.size) {
        guia = emptyMap()
        val url = when { pais.id == "es" -> CanalesDirecto.EPG_ESPANA; pais.id.startsWith("m3u-") -> ListasTv.guias[pais.id.removePrefix("m3u-")]; else -> null } ?: return@LaunchedEffect
        val ids = base.mapNotNull { it.epgId }.toSet(); if (ids.isEmpty()) return@LaunchedEffect
        guia = try { Epg.guia(url, ids) } catch (e: Exception) { emptyMap() }
    }
    val canales = remember(base, guia) { if (guia.isEmpty()) base else base.map { Epg.aplicar(it, guia) } }

    Column(Modifier.fillMaxSize()) {
        BarraSuperior(Pestana.TV_DIRECTO)
        LazyColumn(Modifier.fillMaxWidth().weight(1f), contentPadding = PaddingValues(top = 4.dp, bottom = 60.dp)) {
            item(key = "cabecera") {
                Column(Modifier.padding(start = MARGEN.dp, end = MARGEN.dp, top = 8.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Texto("TV en directo", tam = 28, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta)
                        Spacer(Modifier.width(14.dp))
                        EnDirecto()
                    }
                    Spacer(Modifier.height(4.dp))
                    Texto("Canales gratuitos y en abierto, sin suscripción. En el reproductor, ▲ ▼ cambian de canal.", tam = 14, color = C.suave)
                }
            }
            item(key = "paises") {
                LazyRow(
                    contentPadding = PaddingValues(horizontal = MARGEN.dp, vertical = 14.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    items(pestanas, key = { it.id }) { p ->
                        Chip(etiquetaPais(p, if (p.dinamico) cargados[p.id]?.size else p.canales.size), p.id == pais.id, onClick = { pais = p },
                            modifier = Modifier.focoRecordado("pais-${p.id}", pedirSiNada = p == CanalesDirecto.paises.first()))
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
                pais.dinamico && cargados[pais.id] == null -> item(key = "cargando") {
                    Cargando(if (pais.id == "pluto") "Cargando la parrilla de Pluto TV…" else "Abriendo la lista «${pais.nombre}»…")
                }
                else -> {
                    item(key = "nota-${pais.id}") {
                        val nota = when {
                            pais.id == "pluto" -> "Pluto TV es un servicio gratuito con anuncios. Parrilla en directo de ${canales.size} canales."
                            pais.id.startsWith("m3u-") -> "Tu lista «${pais.nombre}» · ${canales.size} canales. Se gestiona desde la web: Tú → Listas de TV."
                            else -> null
                        }
                        if (nota != null) Texto(nota, Modifier.padding(start = MARGEN.dp, bottom = 2.dp), tam = 13, color = C.suave)
                    }
                    canales.groupBy { it.grupo }.forEach { (grupo, lista) ->
                        fila("canales-${pais.id}-$grupo", grupo, lista, { it.id }) { canal ->
                            TarjetaCanal(canal) {
                                CanalesDirecto.zapping = lista
                                CanalDirectoActivity.abrir(it, canal)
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
private fun TarjetaCanal(canal: CanalDirecto, onClick: (android.content.Context) -> Unit) {
    val ctx = LocalContext.current
    val forma = RoundedCornerShape(10.dp)
    val claro = when {
        canal.logo != 0 -> logoClaro(canal.logo)
        canal.logoUrl != null -> true          // los logos de Pluto TV están pensados para fondo oscuro
        else -> true
    }
    val placa = if (claro) PLACA_OSCURA else PLACA_CLARA
    Column(Modifier.width(180.dp)) {
        Surface(
            onClick = { onClick(ctx) },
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
            }
        }
        Spacer(Modifier.height(9.dp))
        Texto(canal.nombre, tam = 15, peso = FontWeight.Bold, color = C.tinta, lineas = 1)
        Texto(canal.ahora?.let { "Ahora: $it" } ?: canal.emisora, tam = 12, color = C.suave, lineas = 1)
    }
}
