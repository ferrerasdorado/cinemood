package es.cinemood.tv.datos

import org.json.JSONArray
import org.json.JSONObject

// CineMood TV · AllDebrid directo: un torrent (solo el hash) se convierte en un enlace que se ve en la tele.
// La clave es la misma que ya llevan tus addons (p. ej. Torrentio con «alldebrid=…» en la dirección).
// Solo se usan los torrents que AllDebrid ya tiene guardados: los demás se quitan de tu cuenta al momento.

object Debrid {
    private const val BASE = "https://api.alldebrid.com/v4"
    private val RE_CLAVE = Regex("alldebrid=([A-Za-z0-9]{10,})")
    private val RE_VIDEO = Regex("\\.(mkv|mp4|m4v|avi|ts|webm|mov)$", RegexOption.IGNORE_CASE)
    private val RE_MUESTRA = Regex("\\bsample\\b|\\btrailer\\b|\\bextras?\\b|featurette", RegexOption.IGNORE_CASE)

    @Volatile private var clave: String? = null
    val hayClave get() = clave != null

    /** Lo llama Fuentes al leer tus addons */
    fun leerClave(urls: List<String>) {
        clave = urls.firstNotNullOfOrNull { RE_CLAVE.find(java.net.URLDecoder.decode(it, "UTF-8"))?.groupValues?.get(1) }
    }
    fun olvidar() { clave = null }

    private suspend fun llamar(ruta: String, params: String): JSONObject {
        val k = clave ?: throw ErrorCineMood("Sin AllDebrid")
        val txt = try {
            Red.get("$BASE/$ruta?agent=cinemood&$params", mapOf("Authorization" to "Bearer $k", "Cache-Control" to "no-store"))
        } catch (e: ErrorHttp) { e.cuerpo.ifEmpty { throw ErrorCineMood("AllDebrid no responde (${e.codigo})") } }
        val o = JSONObject(txt)
        if (o.optString("status") != "success") {
            val err = o.optJSONObject("error")
            throw ErrorCineMood(when (err?.optString("code")) {
                "AUTH_BAD_APIKEY", "AUTH_MISSING_APIKEY" -> "La clave de AllDebrid no vale"
                "AUTH_USER_BANNED", "MUST_BE_PREMIUM" -> "Tu cuenta de AllDebrid no está activa"
                else -> err?.optString("message")?.ifEmpty { null } ?: "AllDebrid ha fallado"
            })
        }
        return o.optJSONObject("data") ?: JSONObject()
    }

    /** Número absoluto del capítulo (los packs de anime suelen numerar así): para elegir el archivo en un pack */
    suspend fun numeroAbsoluto(t: Titulo, temporada: Int?, episodio: Int?): Int? =
        if (temporada != null && episodio != null && temporada > 1) try {
            val d = Catalogo.detalle(t.tipo, t.id)
            d.temporadas.filter { it.numero in 1 until temporada }.sumOf { it.episodios } + episodio
        } catch (e: Exception) { null } else episodio

    private data class Archivo(val nombre: String, val tamano: Long, val enlace: String)

    /** Enlace que se puede ver del archivo que toca (en un pack, el capítulo pedido) */
    suspend fun resolver(f: Fuente, temporada: Int?, episodio: Int?, absoluto: Int? = null): String {
        val hash = f.hash ?: throw ErrorCineMood("Sin hash")
        val m = llamar("magnet/upload", "magnets[]=${Red.cod(hash)}").optJSONArray("magnets")?.optJSONObject(0)
            ?: throw ErrorCineMood("AllDebrid no lo acepta")
        m.optJSONObject("error")?.let { throw ErrorCineMood(it.optString("message").ifEmpty { "AllDebrid no lo acepta" }) }
        val id = m.optLong("id")
        if (!m.optBoolean("ready")) {
            runCatching { llamar("magnet/delete", "id=$id") }
            throw ErrorCineMood("no está en la caché de AllDebrid")
        }
        val archivos = mutableListOf<Archivo>()
        val lista = llamar("magnet/files", "id[]=$id").optJSONArray("magnets")?.optJSONObject(0)?.optJSONArray("files")
        aplanar(lista, archivos)
        val videos = archivos.filter { RE_VIDEO.containsMatchIn(it.nombre) && !RE_MUESTRA.containsMatchIn(it.nombre) }
            .ifEmpty { archivos }
        if (videos.isEmpty()) throw ErrorCineMood("sin archivos de vídeo")
        val elegido = elegir(videos, f, temporada, episodio, absoluto) ?: throw ErrorCineMood("el capítulo no está en el pack")
        val u = llamar("link/unlock", "link=${Red.cod(elegido.enlace)}").optString("link")
        if (!u.startsWith("http")) throw ErrorCineMood("AllDebrid no da el enlace")
        return u
    }

    private fun aplanar(a: JSONArray?, salida: MutableList<Archivo>) {
        if (a == null) return
        for (i in 0 until a.length()) {
            val o = a.optJSONObject(i) ?: continue
            if (o.has("e")) aplanar(o.optJSONArray("e"), salida)
            else if (o.has("l")) salida += Archivo(o.optString("n"), o.optLong("s"), o.optString("l"))
        }
    }

    private fun elegir(v: List<Archivo>, f: Fuente, t: Int?, e: Int?, abs: Int?): Archivo? {
        if (f.archivo.isNotEmpty()) v.firstOrNull { it.nombre.equals(f.archivo, true) }?.let { return it }
        if (t == null || e == null || v.size == 1) return v.maxByOrNull { it.tamano }
        val ee = "%02d".format(e)
        val patrones = listOf(
            Regex("S0?${t}[ ._-]?E0?${e}(?!\\d)", RegexOption.IGNORE_CASE),
            Regex("(?<!\\d)${t}x$ee(?!\\d)", RegexOption.IGNORE_CASE),
        ) + listOfNotNull(abs?.let { Regex("(?:\\s-\\s|E|\\[|\\s|_)0*$it(?:v\\d)?(?=[\\s\\]._\\[(-]|$)", RegexOption.IGNORE_CASE) },
            if (t == 1 || abs == null) Regex("(?:\\s-\\s|\\bE|\\bEp?\\.?\\s?)0*$e(?:v\\d)?(?=[\\s\\]._\\[(-]|$)", RegexOption.IGNORE_CASE) else null)
        for (p in patrones) v.filter { p.containsMatchIn(it.nombre.substringAfterLast('/')) }.maxByOrNull { it.tamano }?.let { return it }
        return null
    }
}
