package es.cinemood.tv.datos

import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.sync.withPermit
import org.json.JSONArray
import org.json.JSONObject

// CineMood TV · Catálogo: lo que se pinta en Inicio, Descubre, Buscar y la ficha.

data class Titulo(
    val id: Int,
    val tipo: String,              // "movie" o "tv"
    val nombre: String,
    val poster: String?,
    val fondo: String?,
    val anio: String,
    val nota: Double,
    val sinopsis: String,
    val generos: List<Int> = emptyList(),
    val fecha: String = "",        // estreno (AAAA-MM-DD), para «Recién llegada»
) {
    val clave get() = "$tipo-$id"
    val esSerie get() = tipo == "tv"
}

data class Persona(val id: Int, val nombre: String, val papel: String, val foto: String?)
data class Temporada(val numero: Int, val nombre: String, val episodios: Int, val anio: String)
data class Episodio(val numero: Int, val nombre: String, val sinopsis: String, val imagen: String?, val fecha: String, val minutos: Int)

data class Detalle(
    val t: Titulo,
    val logo: String?,
    val minutos: Int,
    val generos: List<String>,
    val edad: String,
    val lema: String,
    val imdb: String?,
    val trailer: String?,          // clave de YouTube
    val reparto: List<Persona>,
    val direccion: String,
    val temporadas: List<Temporada>,
    val similares: List<Titulo>,
    val estado: String,
    val saga: Pair<String, List<Titulo>>? = null,   // la colección a la que pertenece una película
    val info: InfoNota? = null,                       // para tu nota prevista («Para ti»)
    val cines: String? = null,                        // «En cines» o «Estreno 12 dic» si aún no se puede ver en casa
    val fechaEs: String? = null,                      // estreno en España (AAAA-MM-DD), si TMDB lo tiene
)

object Catalogo {
    /** Fichas ya cargadas (o precargadas al pasar el foco por un cartel) */
    val fichas = android.util.LruCache<String, Detalle>(60)

    val GENEROS_PELI = linkedMapOf(28 to "Acción", 12 to "Aventura", 16 to "Animación", 35 to "Comedia", 80 to "Crimen",
        99 to "Documental", 18 to "Drama", 10751 to "Familia", 14 to "Fantasía", 36 to "Historia", 27 to "Terror",
        10402 to "Música", 9648 to "Misterio", 10749 to "Romance", 878 to "Ciencia ficción", 53 to "Suspense", 10752 to "Bélica", 37 to "Western")
    val GENEROS_SERIE = linkedMapOf(10759 to "Acción y aventura", 16 to "Animación", 35 to "Comedia", 80 to "Crimen",
        99 to "Documental", 18 to "Drama", 10751 to "Familia", 9648 to "Misterio", 10765 to "Ciencia ficción y fantasía",
        10768 to "Bélica y política", 37 to "Western", 10764 to "Reality")

    fun titulo(o: JSONObject, tipoPorDefecto: String? = null): Titulo? {
        val tipo = o.optString("media_type").ifEmpty { tipoPorDefecto ?: if (o.has("first_air_date") || o.has("name") && !o.has("title")) "tv" else "movie" }
        if (tipo != "movie" && tipo != "tv") return null
        val gen = o.optJSONArray("genre_ids")?.let { a -> List(a.length()) { a.optInt(it) } }
            ?: o.optJSONArray("genres")?.let { a -> List(a.length()) { a.optJSONObject(it)?.optInt("id") ?: 0 } } ?: emptyList()
        return Titulo(
            id = o.optInt("id"), tipo = tipo,
            nombre = o.optString(if (tipo == "tv") "name" else "title").ifEmpty { o.optString("title").ifEmpty { o.optString("name") } },
            poster = o.optString("poster_path").takeIf { it.startsWith("/") },
            fondo = o.optString("backdrop_path").takeIf { it.startsWith("/") },
            anio = o.optString(if (tipo == "tv") "first_air_date" else "release_date").take(4),
            nota = o.optDouble("vote_average", 0.0).let { if (it.isNaN()) 0.0 else it },
            sinopsis = o.optString("overview"),
            generos = gen,
            fecha = o.optString(if (tipo == "tv") "first_air_date" else "release_date"),
        )
    }

    fun lista(o: JSONObject, tipo: String? = null): List<Titulo> {
        val a = o.optJSONArray("results") ?: return emptyList()
        return (0 until a.length()).mapNotNull { a.optJSONObject(it)?.let { x -> titulo(x, tipo) } }
            .filter { it.poster != null && it.nombre.isNotBlank() }
            .distinctBy { it.clave }
    }

    suspend fun masVistoHoy() = lista(Tmdb.json("/trending/all/day"))
    suspend fun topHoy(tipo: String = "all") = lista(Tmdb.json("/trending/$tipo/day"), tipo.takeIf { it != "all" }).take(10)
    suspend fun tendencias(tipo: String = "all", pagina: Int = 1) = lista(Tmdb.json("/trending/$tipo/week", "page=$pagina"), tipo.takeIf { it != "all" })
    suspend fun populares(tipo: String) = lista(Tmdb.json("/$tipo/popular", "region=ES"), tipo)
    suspend fun mejorValoradas(tipo: String) = lista(Tmdb.json("/$tipo/top_rated", "region=ES"), tipo)
    suspend fun estrenos() = lista(Tmdb.json("/movie/now_playing", "region=ES"), "movie")
    suspend fun enEmision() = lista(Tmdb.json("/tv/on_the_air", ""), "tv")

    suspend fun descubrir(tipo: String, filtros: String, pagina: Int = 1) =
        lista(Tmdb.json("/discover/$tipo", (if ("sort_by=" in filtros) "" else "sort_by=popularity.desc&") + "include_adult=false&page=$pagina&$filtros"), tipo)

    suspend fun genero(tipo: String, id: Int, pagina: Int = 1) = descubrir(tipo, "with_genres=$id&vote_count.gte=150", pagina)

    suspend fun plataforma(tipo: String, proveedor: Int, pagina: Int = 1) =
        verificarPlataforma(descubrir(tipo, "watch_region=ES&with_watch_providers=$proveedor&with_watch_monetization_types=flatrate", pagina), proveedor)

    // El buscador por plataforma de TMDB a veces mete títulos que su ficha no tiene en esa plataforma en España (Iron Man en Movistar…).
    // Se comprueba cada uno con su ficha de plataformas, y lo que está en casi todas va al final: así cada plataforma enseña lo suyo.
    private val plataformasDe = android.util.LruCache<String, Set<String>>(1500)
    private val RE_VARIANTE = Regex("\\s*(?:Standard with Ads|with Ads|Amazon Channel|Apple TV Channel|Ficción Total|Basic|Premium)\\s*$", RegexOption.IGNORE_CASE)

    /** Plataformas de suscripción en España (ids y nombres sin variantes), o null si no se ha podido saber */
    private suspend fun plataformasEs(t: Titulo): Pair<Set<Int>, Set<String>>? {
        val k = t.clave
        plataformasDe.get(k)?.let { c -> return c.mapNotNull { it.substringBefore('|').toIntOrNull() }.toSet() to c.map { it.substringAfter('|') }.toSet() }
        return try {
            val a = Tmdb.json("/${t.tipo}/${t.id}/watch/providers").optJSONObject("results")?.optJSONObject("ES")?.optJSONArray("flatrate")
            val l = if (a == null) emptyList() else (0 until a.length()).map { a.getJSONObject(it) }.map { it.optInt("provider_id") to RE_VARIANTE.replace(it.optString("provider_name"), "").trim().lowercase() }
            plataformasDe.put(k, l.map { "${it.first}|${it.second}" }.toSet())
            l.map { it.first }.toSet() to l.map { it.second }.toSet()
        } catch (e: Exception) { null }
    }

    private suspend fun verificarPlataforma(l: List<Titulo>, proveedor: Int): List<Titulo> = coroutineScope {
        val sem = kotlinx.coroutines.sync.Semaphore(8)
        val datos = l.map { t -> async { t to sem.withPermit { plataformasEs(t) } } }.map { it.await() }
        datos.filter { (_, p) -> p == null || proveedor in p.first }
            .sortedBy { (_, p) -> if ((p?.second?.size ?: 0) >= 4) 1 else 0 }   // estable: dentro de cada grupo, el orden de popularidad
            .map { it.first }
    }

    /** Películas y series en las que sale una persona, de más a menos popular */
    suspend fun dePersona(id: Int, tipo: String, pagina: Int, director: Boolean = false) =
        if (tipo == "tv") if (pagina > 1) emptyList() else lista(JSONObject().put("results", Tmdb.json("/person/$id/tv_credits").optJSONArray(if (director) "crew" else "cast") ?: JSONArray()), "tv")
        else descubrir("movie", (if (director) "with_crew=$id" else "with_cast=$id") + "&sort_by=popularity.desc", pagina)

    data class PersonaBuscada(val id: Int, val nombre: String, val foto: String?, val oficio: String, val director: Boolean)
    data class Busqueda(val titulos: List<Titulo>, val personas: List<PersonaBuscada>)

    /** Sin tildes, en minúsculas y sin signos: «Acción: El Regreso!» → «accion el regreso» */
    fun normalizar(s: String): String = java.text.Normalizer.normalize(s.lowercase(), java.text.Normalizer.Form.NFD)
        .replace(Regex("\\p{Mn}+"), "").replace(Regex("[^a-z0-9ñ ]"), " ").replace(Regex("\\s+"), " ").trim()

    /**
     * Buscar como las plataformas grandes:
     *  1) primero lo que coincide con lo escrito (exacto → empieza por → alguna palabra empieza por → lo contiene),
     *  2) dentro de cada nivel, lo más popular y votado (no por fecha),
     *  3) fuera lo que no aporta (sin cartel o casi sin votos),
     * y aparte, las personas (actores, actrices, directores) para ver sus películas y series.
     */
    suspend fun buscar(texto: String): Busqueda = coroutineScope {
        val q = normalizar(texto)
        if (q.isEmpty()) return@coroutineScope Busqueda(emptyList(), emptyList())
        val pags = (1..2).map { p -> async { try { Tmdb.json("/search/multi", "query=${Red.cod(texto.trim())}&include_adult=false&page=$p").optJSONArray("results") } catch (e: Exception) { if (p == 1) throw e else null } } }.map { it.await() }
        val todos = pags.filterNotNull().flatMap { a -> (0 until a.length()).mapNotNull { a.optJSONObject(it) } }
        fun nivel(vararg nombres: String): Int = nombres.map { normalizar(it) }.filter { it.isNotEmpty() }.minOfOrNull { n ->
            when { n == q -> 0; n.startsWith(q) -> 1; n.split(' ').any { it.startsWith(q) } -> 2; q in n -> 3; else -> 4 }
        } ?: 4
        val titulos = todos.filter { it.optString("media_type") != "person" }.mapNotNull { o ->
            val t = titulo(o) ?: return@mapNotNull null
            if (t.poster == null || t.nombre.isBlank()) return@mapNotNull null
            val n = nivel(t.nombre, o.optString("original_title"), o.optString("original_name"))
            val votos = o.optInt("vote_count"); val pop = o.optDouble("popularity", 0.0)
            if (n >= 3 && votos < 30 && pop < 4) return@mapNotNull null          // coincidencia floja y casi nadie la ha visto
            if (votos < 3 && pop < 1.5) return@mapNotNull null
            Triple(t, n, kotlin.math.ln(votos + 1.0) * 2 + kotlin.math.ln(pop + 1.0) * 3)
        }.sortedWith(compareBy<Triple<Titulo, Int, Double>> { it.second }.thenByDescending { it.third }).map { it.first }.distinctBy { it.clave }
        val personas = todos.filter { it.optString("media_type") == "person" && it.optDouble("popularity", 0.0) >= 1.0 }.map { o ->
            val dep = o.optString("known_for_department")
            val oficio = when (dep) { "Directing" -> "Dirección"; "Writing" -> "Guion"; "Acting" -> if (o.optInt("gender") == 1) "Actriz" else "Actor"; else -> dep }
            Triple(PersonaBuscada(o.optInt("id"), o.optString("name"), o.optString("profile_path").takeIf { it.startsWith("/") }, oficio, dep == "Directing"),
                nivel(o.optString("name")), o.optDouble("popularity", 0.0))
        }.filter { it.second <= 2 }.sortedWith(compareBy<Triple<PersonaBuscada, Int, Double>> { it.second }.thenByDescending { it.third })
        // Si lo escrito es el nombre de una persona conocida, primero sus películas y series más famosas
        val estrella = personas.firstOrNull { it.second == 0 && it.third >= 3 }?.first
        val suyas = if (estrella == null) emptyList() else try {
            val cc = Tmdb.json("/person/${estrella.id}/combined_credits")
            val arr = cc.optJSONArray(if (estrella.director) "crew" else "cast") ?: JSONArray()
            (0 until arr.length()).mapNotNull { arr.optJSONObject(it) }
                .filter { !estrella.director || it.optString("job") == "Director" }
                .filter { it.optInt("vote_count") >= 50 && !(it.optString("media_type") == "tv" && it.optInt("episode_count") < 3) }
                .sortedByDescending { it.optInt("vote_count") }
                .mapNotNull { titulo(it) }.filter { it.poster != null }.distinctBy { it.clave }.take(20)
        } catch (e: Exception) { emptyList() }
        Busqueda((suyas + titulos).distinctBy { it.clave }, personas.map { it.first }.take(8))
    }

    /** Estados de ánimo: los mismos criterios que la web (géneros que valen y géneros que no) */
    data class Animo(val clave: String, val emoji: String, val nombre: String, val pelis: String, val series: String)
    val ANIMOS = listOf(
        Animo("aburrido", "😴", "Aburrido", "with_genres=28|12|878|53&without_genres=99,10749,10402,16", "with_genres=10759|10765|80|9648&without_genres=99,16,10762"),
        Animo("triste", "😢", "Triste", "with_genres=35|10751|10402&without_genres=27,10752,53,16", "with_genres=35|10751&without_genres=10768,80,16,10762"),
        Animo("contento", "😄", "Contento", "with_genres=35|12|14|10402&without_genres=27,10752,16", "with_genres=35|10759|10765&without_genres=10768,80,16,10762"),
        Animo("estresado", "😤", "Estresado", "with_genres=35|10751|12&without_genres=27,53,80,10752,16", "with_genres=35|10751&without_genres=80,9648,10768,16,10762"),
        Animo("romantico", "🥰", "Romántico", "with_genres=10749&without_genres=27,10752,16", "with_genres=18|35&without_genres=80,10768,16,10762&vote_average.gte=7"),
        Animo("pensativo", "🤔", "Pensativo", "with_genres=18|878|9648|36|99&without_genres=28,12,16,10751,35&vote_average.gte=7", "with_genres=18|10765|9648|99&without_genres=35,16,10751,10759,10762&vote_average.gte=7.5"),
    )
    suspend fun animo(a: Animo, tipo: String, pagina: Int = 1) =
        descubrir(tipo, (if (tipo == "tv") a.series else a.pelis) + "&vote_count.gte=300&sort_by=vote_average.desc", pagina)

    /** Logo oficial (en español si lo hay, si no en inglés o sin idioma) */
    fun mejorLogo(imgs: JSONObject?): String? {
        val a = imgs?.optJSONArray("logos") ?: return null
        val logos = (0 until a.length()).mapNotNull { a.optJSONObject(it) }.filter { !it.optString("file_path").endsWith(".svg") }   // los SVG no se pueden dibujar sin un decodificador extra
        val orden = listOf("es", "en", "")
        return orden.firstNotNullOfOrNull { idioma -> logos.firstOrNull { (it.optString("iso_639_1").takeIf { s -> s != "null" } ?: "") == idioma } }
            ?.optString("file_path")
    }

    suspend fun logo(t: Titulo): String? = try {
        mejorLogo(Tmdb.json("/${t.tipo}/${t.id}/images", "include_image_language=es,en,null"))
    } catch (e: Exception) { null }

    suspend fun detalle(tipo: String, id: Int): Detalle = fichas.get("$tipo-$id") ?: detalleRed(tipo, id).also { fichas.put("$tipo-$id", it) }

    private suspend fun detalleRed(tipo: String, id: Int): Detalle = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.Default) { detalleLeer(tipo, id) }

    private suspend fun detalleLeer(tipo: String, id: Int): Detalle {
        val extra = if (tipo == "tv") "external_ids,images,videos,credits,recommendations,content_ratings"
        else "external_ids,images,videos,credits,recommendations,release_dates"
        val o = Tmdb.json("/$tipo/$id", "append_to_response=$extra&include_image_language=es,en,null&include_video_language=es,en")
        val t = titulo(o, tipo) ?: throw ErrorCineMood("No se encontró este título.")
        val generos = o.optJSONArray("genres")?.let { a -> (0 until a.length()).map { a.getJSONObject(it).let { g -> Tmdb.traducirGenero(g.optInt("id"), g.optString("name")) } } } ?: emptyList()
        val minutos = if (tipo == "tv") o.optJSONArray("episode_run_time")?.optInt(0) ?: 0 else o.optInt("runtime")
        val creditos = o.optJSONObject("credits")
        val reparto = creditos?.optJSONArray("cast")?.let { a -> (0 until minOf(a.length(), 15)).map { a.getJSONObject(it).let { p -> Persona(p.optInt("id"), p.optString("name"), personaje(p.optString("character")), p.optString("profile_path").takeIf { s -> s.startsWith("/") }) } } } ?: emptyList()
        val direccion = if (tipo == "tv") o.optJSONArray("created_by")?.let { a -> (0 until a.length()).map { a.getJSONObject(it).optString("name") }.filter { latino(it) }.joinToString(", ") }.orEmpty()
        else creditos?.optJSONArray("crew")?.let { a -> (0 until a.length()).map { a.getJSONObject(it) }.filter { it.optString("job") == "Director" && latino(it.optString("name")) }.joinToString(", ") { it.optString("name") } }.orEmpty()
        val temporadas = o.optJSONArray("seasons")?.let { a -> (0 until a.length()).map { a.getJSONObject(it) }
            .filter { it.optInt("season_number") > 0 && it.optInt("episode_count") > 0 }
            .map { Temporada(it.optInt("season_number"), it.optString("name"), it.optInt("episode_count"), it.optString("air_date").take(4)) } } ?: emptyList()
        val videos = o.optJSONObject("videos")?.optJSONArray("results")?.let { a -> (0 until a.length()).map { a.getJSONObject(it) } } ?: emptyList()
        val trailer = (videos.firstOrNull { it.optString("site") == "YouTube" && it.optString("type") == "Trailer" && it.optString("iso_639_1") == "es" }
            ?: videos.firstOrNull { it.optString("site") == "YouTube" && it.optString("type") == "Trailer" }
            ?: videos.firstOrNull { it.optString("site") == "YouTube" })?.optString("key")
        return Detalle(
            t = t, logo = mejorLogo(o.optJSONObject("images")), minutos = minutos, generos = generos,
            edad = edad(o, tipo), lema = o.optString("tagline"),
            imdb = o.optJSONObject("external_ids")?.optString("imdb_id")?.takeIf { it.startsWith("tt") } ?: o.optString("imdb_id").takeIf { it.startsWith("tt") },
            trailer = trailer, reparto = reparto, direccion = direccion, temporadas = temporadas,
            similares = o.optJSONObject("recommendations")?.let { lista(it) }?.take(20) ?: emptyList(),
            estado = o.optString("status"),
            info = InfoNota.deDetalle(tipo, o),
            cines = if (tipo == "movie") cines(o) else null,
            fechaEs = if (tipo == "movie") fechaEspana(o) else null,
            saga = o.optJSONObject("belongs_to_collection")?.optInt("id")?.takeIf { it > 0 }?.let { idc ->
                try {
                    val col = Tmdb.json("/collection/$idc")
                    val partes = col.optJSONArray("parts")?.let { a -> (0 until a.length()).mapNotNull { titulo(a.getJSONObject(it), "movie") } }
                        ?.filter { it.poster != null }?.sortedBy { it.anio.ifEmpty { "9999" } } ?: emptyList()
                    if (partes.size > 1) col.optString("name") to partes else null
                } catch (e: Exception) { null }
            },
        )
    }

    /** Nombres en alfabeto latino (TMDB a veces añade el mismo nombre en tailandés, chino…) */
    private fun latino(n: String) = n.isNotBlank() && n.none { it.isLetter() && Character.UnicodeScript.of(it.code) != Character.UnicodeScript.LATIN }

    /** Personaje en español: «(voice)» → «(voz)», fuera «(uncredited)» */
    private fun personaje(c: String) = c.replace(Regex("\\(voice\\)", RegexOption.IGNORE_CASE), "(voz)")
        .replace(Regex("\\s*\\((?:uncredited|archive footage)\\)", RegexOption.IGNORE_CASE), "").trim()

    private val MESES = listOf("ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic")

    /**
     * Película que aún no se puede ver en casa: sin estreno digital, físico ni en tele en ningún país.
     * «Estreno 12 dic» si en España (o donde sea) aún no ha salido; «En cines» si ya está en salas.
     */
    /** Primer estreno en España (en salas si lo hay; si no, el primero que haya) */
    private fun fechaEspana(o: JSONObject): String? {
        val a = o.optJSONObject("release_dates")?.optJSONArray("results") ?: return null
        val es = (0 until a.length()).map { a.getJSONObject(it) }.firstOrNull { it.optString("iso_3166_1") == "ES" } ?: return null
        val d = es.optJSONArray("release_dates") ?: return null
        val todas = (0 until d.length()).map { d.getJSONObject(it) }.mapNotNull { r -> r.optString("release_date").take(10).takeIf { it.length == 10 }?.let { r.optInt("type") to it } }
        return (todas.filter { it.first in 1..3 }.ifEmpty { todas }).minOfOrNull { it.second }
    }

    private fun cines(o: JSONObject): String? {
        // Fechas ISO (aaaa-mm-dd): se comparan como texto (java.time no está en las teles con Android 7)
        val fmtIso = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US)
        val cal = java.util.Calendar.getInstance()
        val hoy = fmtIso.format(cal.time)
        cal.add(java.util.Calendar.DAY_OF_YEAR, -60); val haceSeis = fmtIso.format(cal.time)
        val grupos = o.optJSONObject("release_dates")?.optJSONArray("results")?.let { a -> (0 until a.length()).map { a.getJSONObject(it) } } ?: emptyList()
        data class F(val pais: String, val tipo: Int, val fecha: String)
        val fechas = grupos.flatMap { g -> g.optJSONArray("release_dates")?.let { d -> (0 until d.length()).mapNotNull { k ->
            val r = d.getJSONObject(k); val f = r.optString("release_date").take(10)
            if (f.length == 10) F(g.optString("iso_3166_1"), r.optInt("type"), f) else null
        } } ?: emptyList() }
        if (fechas.any { it.tipo >= 4 && it.fecha <= hoy }) return null
        fun fmt(f: String): String {
            val m = f.substring(5, 7).toIntOrNull() ?: return "Próximamente"
            return "Estreno ${f.substring(8, 10).trimStart('0')} ${MESES[m - 1]}" + (if (f.take(4) != hoy.take(4)) " ${f.take(4)}" else "")
        }
        val salas = fechas.filter { it.tipo in 1..3 }
        if (salas.isEmpty()) {
            val f = o.optString("release_date").take(10)
            return if (f.length == 10 && f > hoy) fmt(f) else null
        }
        val es = salas.filter { it.pais == "ES" }.minByOrNull { it.fecha }
        if (es != null && es.fecha > hoy) return fmt(es.fecha)
        val primera = salas.minOf { it.fecha }
        if (primera > hoy) return fmt(primera)
        // Más de 60 días en salas: lo normal es que ya haya salido en casa aunque TMDB no lo sepa
        return if (primera > haceSeis) "En cines" else null
    }

    private fun edad(o: JSONObject, tipo: String): String {
        fun buscar(a: JSONArray?, campo: (JSONObject) -> String): String {
            if (a == null) return ""
            val todos = (0 until a.length()).map { a.getJSONObject(it) }
            val es = todos.firstOrNull { it.optString("iso_3166_1") == "ES" } ?: return ""
            return campo(es)
        }
        val e = if (tipo == "tv") buscar(o.optJSONObject("content_ratings")?.optJSONArray("results")) { it.optString("rating") }
        else buscar(o.optJSONObject("release_dates")?.optJSONArray("results")) { r ->
            r.optJSONArray("release_dates")?.let { d -> (0 until d.length()).map { d.getJSONObject(it).optString("certification") }.firstOrNull { it.isNotBlank() } }.orEmpty()
        }
        return when (e.uppercase()) { "", "NR" -> ""; "TP", "A", "APTA", "ALL" -> "TP"; else -> e.filter { it.isDigit() }.ifEmpty { e } }
    }

    suspend fun episodios(id: Int, temporada: Int): List<Episodio> {
        val o = Tmdb.json("/tv/$id/season/$temporada")
        val a = o.optJSONArray("episodes") ?: return emptyList()
        return (0 until a.length()).map { a.getJSONObject(it) }.map {
            Episodio(it.optInt("episode_number"), it.optString("name"), it.optString("overview"),
                it.optString("still_path").takeIf { s -> s.startsWith("/") }, it.optString("air_date"), it.optInt("runtime"))
        }
    }

    suspend fun imdbDe(tipo: String, id: Int): String {
        fichas.get("$tipo-$id")?.imdb?.let { return it }
        val o = Tmdb.json("/$tipo/$id/external_ids")
        return o.optString("imdb_id").takeIf { it.startsWith("tt") } ?: throw ErrorCineMood("TMDB no tiene el id de IMDb de este título, y los addons lo necesitan.")
    }

    /** Portada de Inicio: tendencias con imagen de fondo y su logo */
    suspend fun portada(): List<Pair<Titulo, String?>> = coroutineScope {
        val t = tendencias("all").filter { it.fondo != null }.take(6)
        t.map { x -> async { x to logo(x) } }.map { it.await() }
    }
}
