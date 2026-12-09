package es.cinemood.tv.datos

import android.content.Context
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import org.json.JSONObject

// Temas de una ficha (palabras clave de TMDB traducidas con el mismo diccionario que la web, assets/temas.json)
// y ordenados por lo que definen al título: primero los que también tienen sus parecidas.
data class Tema(val id: Int, val nombre: String, val principal: Boolean = false)

object Temas {
    private var es: Map<String, String> = emptyMap()
    private var fuera: Set<String> = emptySet()
    private val cache = android.util.LruCache<String, List<Tema>>(40)

    private fun diccionario(ctx: Context) {
        if (es.isNotEmpty()) return
        try {
            val o = JSONObject(ctx.assets.open("temas.json").bufferedReader().use { it.readText() })
            val m = o.getJSONObject("es"); es = m.keys().asSequence().associateWith { m.getString(it) }
            val f = o.getJSONArray("fuera"); fuera = (0 until f.length()).map { f.getString(it) }.toSet()
        } catch (e: Exception) { }
    }

    private suspend fun claves(tipo: String, id: Int): List<Pair<Int, String>> {
        val d = Tmdb.json("/$tipo/$id/keywords")
        val a = d.optJSONArray("keywords") ?: d.optJSONArray("results") ?: return emptyList()
        return (0 until a.length()).map { a.getJSONObject(it) }.map { it.optInt("id") to it.optString("name") }
    }

    /** Los temas ya ordenados; los 3 primeros van marcados si de verdad definen al título */
    suspend fun de(ctx: Context, tipo: String, id: Int): List<Tema> {
        cache.get("$tipo-$id")?.let { return it }
        diccionario(ctx)
        val kws = claves(tipo, id).filter { it.second.isNotBlank() && it.second.lowercase() !in fuera }
            .map { (k, n) -> Triple(k, es[n.lowercase()], n) }
        // Solo los traducidos; los que solo existen en inglés, únicamente si no hay ninguno traducido
        val traducidos = kws.filter { it.second != null }
        val vistos = HashSet<String>()
        val todos = (if (traducidos.isNotEmpty()) traducidos else kws.take(5))
            .map { (k, es, en) -> k to (es ?: en) }.filter { vistos.add(it.second.lowercase()) }
        if (todos.isEmpty()) return emptyList()
        val pesos = if (todos.size >= 2) pesar(tipo, id) else null
        val orden = if (pesos == null) todos else todos.withIndex().sortedWith(compareByDescending<IndexedValue<Pair<Int, String>>> { pesos[it.value.first] ?: 0.0 }.thenBy { it.index }).map { it.value }
        val res = orden.take(10).mapIndexed { i, (k, n) -> Tema(k, n.replaceFirstChar { it.uppercase() }, pesos != null && i < 3 && (pesos[k] ?: 0.0) >= 0.2) }
        cache.put("$tipo-$id", res)
        return res
    }

    /** Peso de cada tema = en cuántas de sus 15 recomendaciones aparece (0 a 1) */
    private suspend fun pesar(tipo: String, id: Int): Map<Int, Double>? = try {
        val recs = Tmdb.json("/$tipo/$id/recommendations", "page=1").optJSONArray("results")?.let { a -> (0 until minOf(a.length(), 15)).map { a.getJSONObject(it) } } ?: emptyList()
        if (recs.size < 5) null else coroutineScope {
            val sem = Semaphore(8)
            val listas = recs.map { r -> async { sem.withPermit { try { claves(r.optString("media_type").ifEmpty { tipo }, r.optInt("id")).map { it.first }.toSet() } catch (e: Exception) { null } } } }.awaitAll().filterNotNull()
            if (listas.size < 5) null else {
                val cuenta = HashMap<Int, Int>(); listas.forEach { s -> s.forEach { cuenta[it] = (cuenta[it] ?: 0) + 1 } }
                cuenta.mapValues { it.value.toDouble() / listas.size }
            }
        }
    } catch (e: Exception) { null }

    /** Lo mejor valorado sobre un tema, del mismo tipo que la ficha */
    suspend fun titulos(tipo: String, tema: Int, pagina: Int) = Catalogo.descubrir(tipo, "with_keywords=$tema&sort_by=vote_count.desc", pagina)
}
