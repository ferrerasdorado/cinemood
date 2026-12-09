package es.cinemood.tv.datos

import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

// CineMood TV · Especiales de temporada, el mismo calendario que la web (js/temporadas.js).
// Cada uno sale solo en Inicio mientras dura: Navidad, Halloween, Semana Santa, Carnaval, San Valentín y cine de verano.
// Las películas salen de TMDB (palabras clave + género de respaldo), así que se renuevan solas cada año.

data class TemporadaEsp(
    val id: String, val titulo: String,
    val desde: Pair<Int, Int>? = null, val hasta: Pair<Int, Int>? = null,
    val pascua: Pair<Int, Int>? = null,          // días respecto al Domingo de Resurrección
    val claves: List<String>, val genero: Int, val votos: Int,
)

object Temporadas {
    // El orden es la prioridad si dos coinciden
    val lista = listOf(
        TemporadaEsp("navidad", "Navidad", 12 to 1, 1 to 6, claves = listOf("christmas"), genero = 10751, votos = 150),
        TemporadaEsp("halloween", "Halloween", 10 to 1, 10 to 31, claves = listOf("halloween"), genero = 27, votos = 150),
        TemporadaEsp("semana-santa", "Semana Santa", pascua = -7 to 1, claves = listOf("biblical epic", "sword and sandal", "ancient rome", "bible"), genero = 36, votos = 100),
        TemporadaEsp("carnaval", "Carnaval", pascua = -52 to -46, claves = listOf("carnival", "mardi gras", "masquerade", "costume party"), genero = 35, votos = 50),
        TemporadaEsp("san-valentin", "San Valentín", 2 to 1, 2 to 14, claves = listOf("valentine's day"), genero = 10749, votos = 300),
        TemporadaEsp("verano", "Cine de verano", 7 to 1, 8 to 31, claves = listOf("summer", "summer vacation", "summer camp", "beach"), genero = 12, votos = 200),
    )

    /** Domingo de Resurrección (Meeus/Jones/Butcher) */
    fun pascua(a: Int): LocalDate {
        val b = a % 19; val c = a / 100; val d = a % 100; val e = c / 4; val f = c % 4; val g = (c + 8) / 25; val h = (c - g + 1) / 3
        val i = (19 * b + c - e - h + 15) % 30; val k = d / 4; val l = d % 4; val m = (32 + 2 * f + 2 * k - i - l) % 7; val n = (b + 11 * i - 7 * m) / 451
        return LocalDate.of(a, (i + m - 7 * n + 114) / 31, ((i + m - 7 * n + 114) % 31) + 1)
    }

    /** Último día de la temporada si «hoy» cae dentro, o null */
    private fun finSi(t: TemporadaEsp, hoy: LocalDate): LocalDate? {
        if (t.pascua != null) {
            val p = pascua(hoy.year); val ini = p.plusDays(t.pascua.first.toLong()); val fin = p.plusDays(t.pascua.second.toLong())
            return if (!hoy.isBefore(ini) && !hoy.isAfter(fin)) fin else null
        }
        val (m1, d1) = t.desde!!; val (m2, d2) = t.hasta!!
        val cruza = m2 < m1   // del 1 de diciembre al 6 de enero
        val ini = LocalDate.of(if (cruza && hoy.monthValue <= m2) hoy.year - 1 else hoy.year, m1, d1)
        val fin = LocalDate.of(ini.year + (if (cruza) 1 else 0), m2, d2)
        return if (!hoy.isBefore(ini) && !hoy.isAfter(fin)) fin else null
    }

    /** Temporada activa y su último día */
    fun activa(hoy: LocalDate = LocalDate.now()): Pair<TemporadaEsp, LocalDate>? {
        for (t in lista) finSi(t, hoy)?.let { return t to it }
        return null
    }

    fun hasta(fin: LocalDate): String = "Hasta el " + fin.format(DateTimeFormatter.ofPattern("d 'de' MMMM", Locale("es", "ES")))

    private val idsClave = HashMap<String, Int>()

    private suspend fun idClave(nombre: String): Int? {
        idsClave[nombre]?.let { return it }
        return try {
            val r = Tmdb.json("/search/keyword", "query=${Red.cod(nombre)}").optJSONArray("results") ?: return null
            (0 until r.length()).mapNotNull { r.optJSONObject(it) }
                .firstOrNull { it.optString("name").equals(nombre, ignoreCase = true) }
                ?.optInt("id")?.also { idsClave[nombre] = it }
        } catch (e: Exception) { null }
    }

    /** Películas de la temporada: con sus palabras clave y, si salen pocas, completadas con el género */
    suspend fun peliculas(t: TemporadaEsp): List<Titulo> {
        val ids = t.claves.mapNotNull { idClave(it) }
        val base = "sort_by=popularity.desc&vote_count.gte=${t.votos}"
        var pelis = if (ids.isEmpty()) emptyList() else
            (1..2).flatMap { n -> try { Catalogo.descubrir("movie", "$base&with_keywords=${ids.joinToString("%7C")}", n) } catch (e: Exception) { emptyList() } }
        if (pelis.distinctBy { it.clave }.size < 20) pelis = pelis + Catalogo.descubrir("movie", "$base&with_genres=${t.genero}", 1)
        return pelis.distinctBy { it.clave }.take(40)
    }
}
