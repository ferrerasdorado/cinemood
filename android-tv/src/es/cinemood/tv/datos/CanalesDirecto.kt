package es.cinemood.tv.datos

import es.cinemood.tv.R
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.UUID

// CineMood TV · «TV en directo»: canales gratuitos y en abierto, sin suscripción ni registro.
//
// Criterio: solo emisiones OFICIALES de cada cadena (su propio servidor o su distribuidor oficial de canales
// gratuitos con publicidad, como Pluto TV, Samsung TV Plus, Roku o Xumo). Nada de canales de pago reemitidos
// por terceros, aunque aparezcan en listas públicas. Cada enlace se ha comprobado (lista maestra, variante y
// fragmento de vídeo) desde España antes de incluirlo.
//
// Pluto TV no se guarda aquí: se pide en el momento a su API oficial (api.pluto.tv), que devuelve la parrilla
// del país desde el que se conecta la tele, con lo que se emite ahora en cada canal.

data class CanalDirecto(
    val id: String, val nombre: String, val logo: Int, val url: String, val emisora: String, val grupo: String,
    val logoUrl: String? = null,
    val ahora: String? = null,     // lo que se está emitiendo (de Pluto TV o de la guía EPG)
    val siguiente: String? = null, // lo siguiente, con su hora («21:30 · Telediario»)
    val epgId: String? = null,     // identificador del canal en la guía (tvg-id)
    val hasta: String? = null,     // hora a la que acaba lo de ahora
)

data class PaisTv(val id: String, val nombre: String, val bandera: String, val canales: List<CanalDirecto>, val dinamico: Boolean = false) {
    val etiqueta get() = "$bandera  $nombre"
}

object CanalesDirecto {
    private val espana = listOf(
        // Nacionales
        CanalDirecto("la1", "La 1", R.drawable.canal_la1, "https://rtvelivestream.rtve.es/rtvesec/la1/la1_main.m3u8", "RTVE", "Nacionales"),
        CanalDirecto("la2", "La 2", R.drawable.canal_la2, "https://rtvelivestream.rtve.es/rtvesec/la2/la2_main.m3u8", "RTVE", "Nacionales"),
        CanalDirecto("24h", "24 Horas", R.drawable.canal_24h, "https://rtvelivestream.rtve.es/rtvesec/24h/24h_main_dvr.m3u8", "RTVE", "Nacionales"),
        CanalDirecto("clan", "Clan", R.drawable.canal_clan, "https://rtvelivestream.rtve.es/rtvesec/clan/clan_main.m3u8", "RTVE", "Nacionales"),
        CanalDirecto("tdp", "Teledeporte", R.drawable.canal_tdp, "https://rtvelivestream.rtve.es/rtvesec/tdp/tdp_main.m3u8", "RTVE", "Nacionales"),
        CanalDirecto("trece", "TRECE", R.drawable.canal_trece, "https://play.cdn.enetres.net/091DB7AFBD77442B9BA2F141DCC182F5021/021/playlist.m3u8", "COPE", "Nacionales"),
        CanalDirecto("eltorotv", "El Toro TV", R.drawable.canal_eltorotv, "https://streaming-1.eltorotv.com/lb0/eltorotv-streaming-web/index.m3u8", "El Toro TV", "Nacionales"),
        CanalDirecto("bomcine", "BOM Cine", R.drawable.canal_bomcine, "https://squirrel.cdn.plenitas.pro/bomcine/hls/master.m3u8", "Squirrel+", "Nacionales"),
        CanalDirecto("squirrel2", "Squirrel 2", R.drawable.canal_squirrel2, "https://squirrel.cdn.plenitas.pro/squirreldos/hls/master.m3u8", "Squirrel+", "Nacionales"),
        // Autonómicas (la cadena pública principal de cada comunidad, cuando tiene un enlace directo fiable)
        CanalDirecto("cansur", "Canal Sur", R.drawable.canal_cansur, "https://dfk2a268yviz9.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-ddiii1m6jt6of/CanalSurAndaluciaES.m3u8", "Andalucía", "Autonómicas"),
        CanalDirecto("tv3", "TV3", R.drawable.canal_tv3, "https://directes3-tv-cat.3catdirectes.cat/live-content/tv3-hls/master.m3u8", "Catalunya", "Autonómicas"),
        CanalDirecto("etb1", "ETB 1", R.drawable.canal_etb1, "https://cdn1.etbon.eus/etb1/index.m3u8", "País Vasco", "Autonómicas"),
        CanalDirecto("etb2", "ETB 2", R.drawable.canal_etb2, "https://cdn1.etbon.eus/etb2/index.m3u8", "País Vasco", "Autonómicas"),
        CanalDirecto("extremadura", "Canal Extremadura", R.drawable.canal_extremadura, "https://d2ymuyhevki1a1.cloudfront.net/wct-ddd2992e-86fc-4611-a491-7f392259e9ba/continuous/9be76611-d2cd-474d-bf19-ef702ba31b02/index.m3u8", "Extremadura", "Autonómicas"),
        CanalDirecto("canaria", "TV Canaria", R.drawable.canal_canaria, "https://d1oyt3v08gcy18.cloudfront.net/index-events.m3u8", "Canarias", "Autonómicas"),
        CanalDirecto("rioja", "TV Rioja", 0, "https://5924d3ad0efcf.streamlock.net/riojatv/riojatvlive/playlist.m3u8", "La Rioja", "Autonómicas"),
        CanalDirecto("tvg", "TVG", 0, "https://crtvg-europa.flumotion.cloud/playlist_dvr.m3u8", "Galicia", "Autonómicas"),
    )

    private val reinoUnido = listOf(
        CanalDirecto("cnbcuk", "CNBC", R.drawable.canal_cnbc, "https://amg01079-nbcuuk-amg01079c2-samsung-gb-1258.playouts.now.amagi.tv/playlist.m3u8", "NBCUniversal", "Noticias"),
        CanalDirecto("nbcnews-uk", "NBC News NOW", R.drawable.canal_nbcnews, "https://d1si3n1st4nkgb.cloudfront.net/10502/88896001/hls/master.m3u8?ads.xumo_channelId=88896001", "NBC News", "Noticias"),
        CanalDirecto("talktv", "TalkTV", R.drawable.canal_talktv, "https://488f4ce4.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/TEctZ2JfVGFsa19ITFM/playlist.m3u8", "News UK", "Noticias"),
        CanalDirecto("talksport", "talkSPORT", R.drawable.canal_talksport, "https://af7a8b4e.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/TEctZ2JfdGFsa1NQT1JUX0hMUw/playlist.m3u8", "News UK", "Deportes"),
        CanalDirecto("qvcuk", "QVC", R.drawable.canal_qvc, "https://qvcuk-live.akamaized.net/hls/live/2097112/qvc/master.m3u8", "QVC UK", "Entretenimiento"),
    )

    private val irlanda = listOf(
        CanalDirecto("tg4", "TG4", R.drawable.canal_tg4, "https://fastly.live.brightcove.com/6384196213112/eu-west-1/1555966122001/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJob3N0IjoieDl2YzlnLmVncmVzcy55ODN1ZWIiLCJhY2NvdW50X2lkIjoiMTU1NTk2NjEyMjAwMSIsImVobiI6ImZhc3RseS5saXZlLmJyaWdodGNvdmUuY29tIiwiaXNzIjoiYmxpdmUtcGxheWJhY2stc291cmNlLWFwaSIsInN1YiI6InBhdGhtYXB0b2tlbiIsImF1ZCI6WyIxNTU1OTY2MTIyMDAxIl0sImp0aSI6IjYzODQxOTYyMTMxMTIifQ.Co2xR3kmJBoxTaFTpwU0b37lJ05vNt-y32-SwfM26EA/chunklist.m3u8", "Televisión pública en irlandés", "Generalistas"),
    )

    private val usa = listOf(
        CanalDirecto("abcnews", "ABC News Live", R.drawable.canal_abcnews, "https://abcnews-livestreams.akamaized.net/out/v1/42a9b78d0a1f4b6599bbdfb1ae512bc4/abcn-live-01-cmaf-manifest/abcn-live-01-index.m3u8", "ABC News", "Noticias"),
        CanalDirecto("nbcnews", "NBC News NOW", R.drawable.canal_nbcnews, "https://d1si3n1st4nkgb.cloudfront.net/10502/88896001/hls/master.m3u8?ads.xumo_channelId=88896001", "NBC News", "Noticias"),
        CanalDirecto("livenow", "LiveNOW from FOX", R.drawable.canal_livenow, "https://aka-live1050.delivery.roku.com/eaf7d889-16e0-4c14-a299-a2932df9f467/t2-origin/out/v1/live.m3u8", "FOX", "Noticias"),
        CanalDirecto("scripps", "Scripps News", R.drawable.canal_scripps, "https://aka-live1050.delivery.roku.com/a48b72c9-5755-4ede-9dac-9e51e4ca5cc8/t2-origin/out/v1/live.m3u8", "E.W. Scripps", "Noticias"),
        CanalDirecto("reuters", "Reuters TV", R.drawable.canal_reuters, "https://amg00453-reuters-amg00453c1-rakuten-uk-2110.playouts.now.amagi.tv/playlist/amg00453-reuters-reuters-rakutenuk/playlist.m3u8", "Reuters", "Noticias"),
        CanalDirecto("newsmax", "Newsmax", R.drawable.canal_newsmax, "https://nmx1ota.akamaized.net/hls/live/2107010/Live_1/index.m3u8", "Newsmax", "Noticias"),
        CanalDirecto("cheddar", "Cheddar News", R.drawable.canal_cheddar, "https://hls.livecdn.io/cheddar.com/cheddar/playlist.m3u8", "Cheddar", "Noticias"),
        CanalDirecto("bloomberg", "Bloomberg Originals", R.drawable.canal_bloomberg, "https://bloomberg.com/media-manifest/streams/qt.m3u8", "Bloomberg", "Economía y tiempo"),
        CanalDirecto("accuweather", "AccuWeather NOW", R.drawable.canal_accuweather, "https://cdn-ue1-prod.tsv2.amagi.tv/linear/amg00684-accuweather-accuweather-plex/playlist.m3u8", "AccuWeather", "Economía y tiempo"),
        CanalDirecto("courttv", "Court TV", R.drawable.canal_courttv, "https://cdn-uw2-prod.tsv2.amagi.tv/linear/amg01438-ewscrippscompan-courttv-tablo/playlist.m3u8", "E.W. Scripps", "Entretenimiento"),
        CanalDirecto("lawcrime", "Law & Crime", R.drawable.canal_lawcrime, "https://a-cdn.klowdtv.com/live3/law_720p/playlist.m3u8", "Law & Crime", "Entretenimiento"),
        CanalDirecto("stadium", "Stadium", R.drawable.canal_stadium, "https://wurl120sports.global.transmit.live/hls/6865b0ce3b41686108809e5a/v1/stadium_gracenote/vizio_us/latest/main/hls/playlist.m3u8", "Stadium", "Deportes"),
        CanalDirecto("pbskids", "PBS Kids", R.drawable.canal_pbskids, "https://livestream.pbskids.org/out/v1/14507d931bbe48a69287e4850e53443c/est.m3u8", "PBS", "Infantil"),
    )

    private val venezuela = listOf(
        CanalDirecto("venevision", "Venevisión Internacional", R.drawable.canal_venevision, "https://vod2live.univtec.com/manifest/4c41c0d8-e2e4-43cc-bd43-79afe715e1b3.m3u8", "Venevisión", "Generalistas"),
        CanalDirecto("globovision", "Globovisión", R.drawable.canal_globovision, "https://59d39900ebfb8.streamlock.net/globo-720p/globo-720p/playlist.m3u8", "Globovisión", "Generalistas"),
        CanalDirecto("tamtv", "TAM TV", R.drawable.canal_tamtv, "https://rtmp.tamtv.com.ve/tmp_hls/stream/index.m3u8", "Mérida", "Generalistas"),
        CanalDirecto("islatv", "Isla TV", R.drawable.canal_islatv, "https://59d39900ebfb8.streamlock.net/islatv/islatv/playlist.m3u8", "Nueva Esparta", "Generalistas"),
        CanalDirecto("conexion", "Conexión TV", R.drawable.canal_conexion, "https://stream.conexion.com.ve:3468/hybrid/play.m3u8", "Conexión", "Generalistas"),
        CanalDirecto("telesur", "teleSUR", R.drawable.canal_telesur, "https://mblesmain01.telesur.ultrabase.net/mbliveMain/hd/playlist.m3u8", "teleSUR", "Noticias"),
        CanalDirecto("telesur-en", "teleSUR English", R.drawable.canal_telesur, "https://mblenmain01.telesur.ultrabase.net/mblivev3/hd/playlist.m3u8", "teleSUR", "Noticias"),
        CanalDirecto("canali", "Canal i", R.drawable.canal_canali, "https://streaming.canal-i.com/canal-i/live/master.m3u8", "Canal i", "Noticias"),
    )

    // Identificadores de la guía de TDTChannels (EPG legal y abierto de la TDT española)
    private val EPG_ES = mapOf("la1" to "La1.TV", "la2" to "La2.TV", "24h" to "24Horas.TV", "clan" to "Clan.TV", "tdp" to "TDP.TV",
        "trece" to "13.TV", "eltorotv" to "ElToroTV.TV", "bomcine" to "BOM.TV", "squirrel2" to "Squirrel2.TV", "cansur" to "CanalSurA.TV",
        "tv3" to "TV3.TV", "etb1" to "ETB1.TV", "etb2" to "ETB2.TV", "extremadura" to "Extremadura.TV", "canaria" to "Canarias.TV",
        "rioja" to "7Rioja.TV", "tvg" to "TVGAL.TV")
    const val EPG_ESPANA = "https://www.tdtchannels.com/epg/TV.xml.gz"

    val paises = listOf(
        PaisTv("es", "España", "🇪🇸", espana.map { it.copy(epgId = EPG_ES[it.id]) }),
        PaisTv("pluto", "Pluto TV", "📺", emptyList(), dinamico = true),
        PaisTv("uk", "Reino Unido", "🇬🇧", reinoUnido),
        PaisTv("ie", "Irlanda", "🇮🇪", irlanda),
        PaisTv("us", "Estados Unidos", "🇺🇸", usa),
        PaisTv("ve", "Venezuela", "🇻🇪", venezuela),
    )

    /** Cómo se ven los canales: cuadrícula (tarjetas) o lista (con la guía). Se recuerda mientras la app está abierta */
    @Volatile var vistaLista = false

    /** Para buscar sin tildes ni mayúsculas («telesur» encuentra «teleSUR», «galicia» encuentra «TVG · Galicia») */
    private val marcas = Regex("\\p{Mn}+")
    fun normalizar(t: String): String = marcas.replace(java.text.Normalizer.normalize(t.lowercase(), java.text.Normalizer.Form.NFD), "")

    /** Los canales de la fila que se está viendo: en el reproductor, ▲ ▼ cambian al anterior o al siguiente */
    @Volatile var zapping: List<CanalDirecto> = emptyList()

    // ── Pluto TV (API oficial) ──
    // Como su propia web: primero se abre una sesión en boot.pluto.tv (dura 24 h) y cada canal se pide al «stitcher»
    // con esa sesión. Sin ella, Pluto TV emite un aviso de «no disponible en este dispositivo» en vez del canal.
    private var plutoCache: Pair<Long, List<CanalDirecto>>? = null
    private var plutoSesion: Triple<Long, String, String>? = null      // (caduca, servidor, parámetros con la sesión)
    private val cliente = UUID.randomUUID().toString()

    private suspend fun sesionPluto(): Pair<String, String> {
        plutoSesion?.let { if (System.currentTimeMillis() < it.first) return it.second to it.third }
        val o = JSONObject(Red.get("https://boot.pluto.tv/v4/start?appName=web&appVersion=8.0.0-111b2b9dc00bd0bea9030b30662159ed9e7c8bc6" +
            "&deviceVersion=122.0.0&deviceModel=web&deviceMake=chrome&deviceType=web&clientID=$cliente&clientModelNumber=1.0.0&serverSideAds=false"))
        val servidor = o.getJSONObject("servers").getString("stitcher")
        val params = o.getString("stitcherParams") + "&jwt=" + o.getString("sessionToken") + "&masterJWTPassthrough=true"
        val dura = (o.optLong("refreshInSec", 6 * 3600).coerceIn(600, 20 * 3600)) * 1000
        plutoSesion = Triple(System.currentTimeMillis() + dura, servidor, params)
        return servidor to params
    }

    /** Parrilla de Pluto TV del país de la tele, agrupada por categoría y con lo que se emite ahora (se guarda 10 min) */
    suspend fun pluto(forzar: Boolean = false): List<CanalDirecto> = withContext(Dispatchers.IO) {
        plutoCache?.let { if (!forzar && System.currentTimeMillis() - it.first < 10 * 60_000) return@withContext it.second }
        val (servidor, params) = sesionPluto()
        val fmt = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US).apply { timeZone = TimeZone.getTimeZone("UTC") }
        val ahora = System.currentTimeMillis()
        val texto = Red.get("https://api.pluto.tv/v2/channels?start=${fmt.format(Date(ahora - 60_000))}&stop=${fmt.format(Date(ahora + 4 * 3_600_000))}")
        val a = JSONArray(texto)
        val lista = (0 until a.length()).mapNotNull { i ->
            val c = a.optJSONObject(i) ?: return@mapNotNull null
            val id = c.optString("_id"); if (id.isBlank() || !c.optBoolean("isStitched", true)) return@mapNotNull null
            CanalDirecto(
                id = "pluto-$id", nombre = c.optString("name").trim(), logo = 0,
                url = "$servidor/v2/stitch/hls/channel/$id/master.m3u8?$params", emisora = "Pluto TV",
                grupo = c.optString("category").ifBlank { "Pluto TV" },
                logoUrl = c.optJSONObject("colorLogoPNG")?.optString("path")?.takeIf { it.isNotBlank() },
                ahora = programaActual(c, ahora, 0), siguiente = programaActual(c, ahora, 1),
            )
        }
        plutoCache = System.currentTimeMillis() to lista
        lista
    }

    /** desplazamiento 0 = lo que se emite ahora; 1 = lo siguiente (con su hora de inicio) */
    private fun programaActual(c: JSONObject, ahora: Long, desplazamiento: Int): String? {
        val t = c.optJSONArray("timelines") ?: return null
        val iso = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US).apply { timeZone = TimeZone.getTimeZone("UTC") }
        for (i in 0 until t.length()) {
            val p = t.optJSONObject(i) ?: continue
            val ini = runCatching { iso.parse(p.optString("start").take(19))!!.time }.getOrNull() ?: continue
            val fin = runCatching { iso.parse(p.optString("stop").take(19))!!.time }.getOrNull() ?: continue
            if (ahora in ini until fin) {
                if (desplazamiento == 1) {
                    val sig = t.optJSONObject(i + 1) ?: return null
                    val h = runCatching { iso.parse(sig.optString("start").take(19))!!.time }.getOrNull() ?: return null
                    return Epg.hora(h) + " · " + sig.optString("title").ifBlank { return null }
                }
                val serie = p.optJSONObject("episode")?.optJSONObject("series")?.optString("name").orEmpty()
                val titulo = p.optString("title")
                return (if (serie.isNotBlank() && !titulo.contains(serie, ignoreCase = true)) "$serie · $titulo" else titulo).takeIf { it.isNotBlank() }
            }
        }
        return null
    }
}

// ── Listas M3U del usuario (se añaden desde la web: Tú → Listas de TV; tabla mis_listas_tv) ──
data class ListaTv(val id: String, val nombre: String, val url: String)

object ListasTv {
    private val cache = HashMap<String, Pair<Long, List<CanalDirecto>>>()
    /** Guía EPG que declara cada lista en su cabecera (url-tvg / x-tvg-url) */
    val guias = HashMap<String, String>()

    /** Las listas de tu cuenta (vacío si no hay ninguna o si aún no existe la tabla) */
    suspend fun mias(): List<ListaTv> = try {
        val a = Bd.select("mis_listas_tv", "select=id,nombre,url&user_id=eq.${Sesion.uid}&order=creado.asc")
        (0 until a.length()).mapNotNull { i -> a.optJSONObject(i)?.let { ListaTv(it.optString("id"), it.optString("nombre"), it.optString("url")) } }
            .filter { it.id.isNotBlank() && it.url.startsWith("http") }
    } catch (e: Exception) { emptyList() }

    /** Canales de una lista M3U: nombre, logo (tvg-logo), grupo (group-title) y dirección. Se guarda 15 min. */
    suspend fun canales(l: ListaTv, forzar: Boolean = false): List<CanalDirecto> = withContext(Dispatchers.IO) {
        cache[l.id]?.let { if (!forzar && System.currentTimeMillis() - it.first < 15 * 60_000) return@withContext it.second }
        val texto = Red.get(l.url, mapOf("User-Agent" to "CineMoodTV/3.0 (Android TV)"), Red.clienteVideo)
        val lista = analizarM3u(texto, l.id)
        Regex("""(?:url-tvg|x-tvg-url)="([^"]+)"""", RegexOption.IGNORE_CASE).find(texto.take(4000))?.groupValues?.get(1)
            ?.split(",")?.map { it.trim() }?.firstOrNull { it.startsWith("http") }?.let { guias[l.id] = it }
        if (lista.isEmpty()) throw IllegalStateException("La lista no tiene canales o no es una lista M3U.")
        cache[l.id] = System.currentTimeMillis() to lista
        lista
    }

    private val atributo = Regex("""([\w-]+)="([^"]*)"""")

    fun analizarM3u(texto: String, prefijo: String): List<CanalDirecto> {
        val out = ArrayList<CanalDirecto>()
        var info: String? = null
        var grupoExt: String? = null
        texto.lineSequence().map { it.trim() }.forEach { l ->
            when {
                l.startsWith("#EXTINF", ignoreCase = true) -> { info = l; grupoExt = null }
                l.startsWith("#EXTGRP:", ignoreCase = true) -> grupoExt = l.substringAfter(":").trim()
                l.isEmpty() || l.startsWith("#") -> {}
                info != null && (l.startsWith("http://") || l.startsWith("https://")) -> {
                    val inf = info!!
                    val attrs = atributo.findAll(inf).associate { it.groupValues[1].lowercase() to it.groupValues[2] }
                    val nombre = inf.substringAfterLast(",").trim().ifBlank { attrs["tvg-name"].orEmpty() }.ifBlank { "Canal ${out.size + 1}" }
                    val grupo = (attrs["group-title"] ?: grupoExt).orEmpty().trim().split(";").first().trim()
                        .let { if (it.isBlank() || it.equals("Undefined", true)) "Otros" else it }
                    out.add(CanalDirecto("m3u-$prefijo-${out.size}", nombre.take(60), 0, l, grupo, grupo,
                        logoUrl = attrs["tvg-logo"]?.takeIf { it.startsWith("http") }, epgId = attrs["tvg-id"]?.takeIf { it.isNotBlank() }))
                    info = null
                }
            }
        }
        return out
    }
}

// ── Guía de programación (EPG, formato XMLTV) ──
data class Programa(val inicio: Long, val fin: Long, val titulo: String)

object Epg {
    private val cache = HashMap<String, Pair<Long, Map<String, List<Programa>>>>()
    private val formato = java.text.SimpleDateFormat("yyyyMMddHHmmss Z", Locale.US)

    fun hora(t: Long): String = java.text.SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date(t))

    /**
     * Programas de los canales pedidos entre 3 h antes y 8 h después de ahora. La guía se lee por partes
     * (sin cargarla entera en memoria, admite .gz) y se guarda una hora.
     */
    suspend fun guia(url: String, ids: Set<String>): Map<String, List<Programa>> = withContext(Dispatchers.IO) {
        val clave = url + "#" + ids.hashCode()
        cache[clave]?.let { if (System.currentTimeMillis() - it.first < 3_600_000) return@withContext it.second }
        val ahora = System.currentTimeMillis(); val desde = ahora - 3 * 3_600_000; val hasta = ahora + 8 * 3_600_000
        val res = HashMap<String, MutableList<Programa>>()
        val req = okhttp3.Request.Builder().url(url).header("User-Agent", "CineMoodTV/3.0 (Android TV)").build()
        Red.clienteVideo.newCall(req).execute().use { r ->
            if (!r.isSuccessful) throw java.io.IOException("Guía no disponible (${r.code})")
            var ins: java.io.InputStream = java.io.BufferedInputStream(r.body!!.byteStream())
            ins.mark(4); val b1 = ins.read(); val b2 = ins.read(); ins.reset()
            if (b1 == 0x1f && b2 == 0x8b) ins = java.util.zip.GZIPInputStream(ins)
            val x = android.util.Xml.newPullParser().apply { setInput(ins, null) }
            var canal: String? = null; var ini = 0L; var fin = 0L; var enTitulo = false; var titulo = ""
            while (true) {
                when (x.next()) {
                    org.xmlpull.v1.XmlPullParser.END_DOCUMENT -> break
                    org.xmlpull.v1.XmlPullParser.START_TAG -> when (x.name) {
                        "programme" -> {
                            val c = x.getAttributeValue(null, "channel")
                            canal = if (c != null && (ids.isEmpty() || c in ids)) c else null
                            if (canal != null) {
                                ini = runCatching { formato.parse(x.getAttributeValue(null, "start").trim())!!.time }.getOrDefault(0L)
                                fin = runCatching { formato.parse(x.getAttributeValue(null, "stop").trim())!!.time }.getOrDefault(0L)
                                if (fin < desde || ini > hasta) canal = null
                            }
                            titulo = ""
                        }
                        "title" -> enTitulo = canal != null && titulo.isEmpty()
                    }
                    org.xmlpull.v1.XmlPullParser.TEXT -> if (enTitulo) titulo += x.text
                    org.xmlpull.v1.XmlPullParser.END_TAG -> when (x.name) {
                        "title" -> enTitulo = false
                        "programme" -> { canal?.let { if (titulo.isNotBlank()) res.getOrPut(it) { ArrayList() }.add(Programa(ini, fin, titulo.trim())) }; canal = null }
                    }
                }
            }
        }
        val g = res.mapValues { it.value.sortedBy { p -> p.inicio } }
        cache[clave] = System.currentTimeMillis() to g
        g
    }

    /** El canal con «ahora» y «a continuación» según la guía (si la guía no lo tiene, se queda como está) */
    fun aplicar(c: CanalDirecto, g: Map<String, List<Programa>>, ahora: Long = System.currentTimeMillis()): CanalDirecto {
        val lista = c.epgId?.let { g[it] } ?: return c
        val i = lista.indexOfFirst { ahora in it.inicio until it.fin }
        if (i < 0) return c
        val sig = lista.getOrNull(i + 1)
        return c.copy(ahora = lista[i].titulo, hasta = hora(lista[i].fin), siguiente = sig?.let { hora(it.inicio) + " · " + it.titulo })
    }
}

// ── Canales favoritos ──
// Se marcan con una pulsación larga en «En directo» y aparecen juntos en la categoría ⭐ Favoritos.
// Se guardan en la propia tele (incluyendo nombre, logo y de dónde son), así siguen ahí aunque no hayas
// entrado en Pluto TV o en tu lista en esta sesión.
data class FavCanal(val canal: CanalDirecto, val paisId: String, val paisNombre: String, val bandera: String)

object Favoritos {
    private const val PREFS = "cm_tv_fav"
    private var ctx: android.content.Context? = null
    private val items = LinkedHashMap<String, FavCanal>()
    var version by androidx.compose.runtime.mutableStateOf(0)
        private set

    fun iniciar(c: android.content.Context) {
        if (ctx != null) return
        ctx = c.applicationContext
        runCatching {
            val a = JSONArray(c.getSharedPreferences(PREFS, android.content.Context.MODE_PRIVATE).getString("items", "[]"))
            for (i in 0 until a.length()) {
                val o = a.getJSONObject(i)
                val canal = CanalDirecto(o.getString("id"), o.getString("nombre"), o.optInt("logo"), o.getString("url"),
                    o.optString("emisora"), o.optString("grupo"), o.optString("logoUrl").takeIf { it.isNotBlank() }, epgId = o.optString("epgId").takeIf { it.isNotBlank() })
                items[canal.id] = FavCanal(canal, o.optString("paisId"), o.optString("paisNombre"), o.optString("bandera"))
            }
        }
    }

    fun es(id: String) = items.containsKey(id)
    val hay get() = items.isNotEmpty()
    val lista get() = items.values.toList()

    fun alternar(canal: CanalDirecto, paisId: String, paisNombre: String, bandera: String): Boolean {
        val añadido = if (items.remove(canal.id) == null) { items[canal.id] = FavCanal(canal, paisId, paisNombre, bandera); true } else false
        guardar(); version++
        return añadido
    }

    private fun guardar() {
        val c = ctx ?: return
        val a = JSONArray()
        items.values.forEach { f ->
            a.put(JSONObject().put("id", f.canal.id).put("nombre", f.canal.nombre).put("logo", f.canal.logo)
                .put("url", f.canal.url).put("emisora", f.canal.emisora).put("grupo", f.canal.grupo)
                .put("logoUrl", f.canal.logoUrl ?: "").put("epgId", f.canal.epgId ?: "")
                .put("paisId", f.paisId).put("paisNombre", f.paisNombre).put("bandera", f.bandera))
        }
        c.getSharedPreferences(PREFS, android.content.Context.MODE_PRIVATE).edit().putString("items", a.toString()).apply()
    }
}
