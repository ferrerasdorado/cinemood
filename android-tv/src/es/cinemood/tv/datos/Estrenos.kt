package es.cinemood.tv.datos

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import java.time.LocalDate
import java.time.temporal.ChronoUnit

// CineMood TV · Estrenos: capítulos de los últimos y próximos 30 días de las series que sigues
// (las de Mi lista y las que tienes en «Seguir viendo»). Punto rojo en Mi lista si hay alguno nuevo desde tu última visita.

data class Estreno(val t: Titulo, val temporada: Int, val episodio: Int, val nombre: String, val fecha: LocalDate, val imagen: String?) {
    val emitido get() = !fecha.isAfter(LocalDate.now())
}

object Estrenos {
    var lista by mutableStateOf<List<Estreno>?>(null)
        private set
    var nuevos by mutableIntStateOf(0)
        private set
    private var perfilCargado: String? = null
    private var cargadoEn = 0L
    @Volatile private var cargando = false

    private fun prefs(c: Context) = c.getSharedPreferences("estrenos", Context.MODE_PRIVATE)
    private fun claveVisita() = "visto_" + (Perfiles.activo ?: "x")

    /** Se carga una vez por perfil (y se renueva cada 6 h) */
    suspend fun cargar(c: Context, forzar: Boolean = false) {
        if (cargando) return
        if (!forzar && perfilCargado == Perfiles.activo && System.currentTimeMillis() - cargadoEn < 6 * 3_600_000L) return
        cargando = true
        try {
            if (perfilCargado != Perfiles.activo) { lista = null; nuevos = 0 }
            val series = (try { MiLista.cargar().filter { it.t.esSerie }.map { it.t } } catch (e: Exception) { emptyList() }) +
                Progreso.lista(c).map { it.t }.filter { it.esSerie }
            val unicas = series.distinctBy { it.id }.take(60)
            val hoy = LocalDate.now()
            val limite = Semaphore(6)
            val todos = coroutineScope {
                unicas.map { t -> async { limite.withPermit { deSerie(t, hoy) } } }.awaitAll().flatten()
            }
            // Emitidos, del más reciente al más antiguo; luego los próximos, del más cercano al más lejano
            val l = todos.filter { it.emitido }.sortedByDescending { it.fecha } + todos.filter { !it.emitido }.sortedBy { it.fecha }
            lista = l
            perfilCargado = Perfiles.activo; cargadoEn = System.currentTimeMillis()
            val ultima = prefs(c).getLong(claveVisita(), 0L)
            nuevos = l.count { it.emitido && it.fecha.toEpochDay() * 86_400_000L > ultima }
        } finally { cargando = false }
    }

    private suspend fun deSerie(t: Titulo, hoy: LocalDate): List<Estreno> = try {
        val o = Tmdb.json("/tv/${t.id}")
        val base = t.copy(nombre = o.optString("name").ifEmpty { t.nombre }, poster = o.optString("poster_path").takeIf { it.startsWith("/") } ?: t.poster,
            fondo = o.optString("backdrop_path").takeIf { it.startsWith("/") } ?: t.fondo)
        listOf("last_episode_to_air", "next_episode_to_air").mapNotNull { k ->
            val e = o.optJSONObject(k) ?: return@mapNotNull null
            val f = runCatching { LocalDate.parse(e.optString("air_date")) }.getOrNull() ?: return@mapNotNull null
            if (kotlin.math.abs(ChronoUnit.DAYS.between(hoy, f)) > 30) return@mapNotNull null
            Estreno(base, e.optInt("season_number"), e.optInt("episode_number"), e.optString("name"), f,
                e.optString("still_path").takeIf { it.startsWith("/") } ?: base.fondo)
        }
    } catch (e: Exception) { emptyList() }

    /** Al abrir Mi lista: lo que hay ya no es nuevo */
    fun visitado(c: Context) {
        prefs(c).edit().putLong(claveVisita(), System.currentTimeMillis()).apply()
        nuevos = 0
    }
}
