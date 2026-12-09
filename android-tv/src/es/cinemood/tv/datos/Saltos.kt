package es.cinemood.tv.datos

import android.content.Context
import org.json.JSONObject
import java.util.concurrent.ConcurrentHashMap

// CineMood TV · Tramos de intro, resumen y créditos de cada capítulo (IntroDB, base colaborativa y gratuita).

data class Tramo(val ini: Long, val fin: Long) {
    operator fun contains(ms: Long) = ms >= ini && ms < fin - 1000
}

data class Segmentos(val intro: Tramo?, val resumen: Tramo?, val creditos: Tramo?, val postCreditos: Tramo? = null) {
    companion object { val NADA = Segmentos(null, null, null) }
}

object Saltos {
    private const val BASE = "https://api.introdb.app/segments"
    private val cache = ConcurrentHashMap<String, Segmentos>()

    suspend fun de(imdb: String, temporada: Int, episodio: Int): Segmentos {
        val clave = "$imdb:$temporada:$episodio"
        cache[clave]?.let { return it }
        val s = try {
            leer(Red.get("$BASE?imdb_id=$imdb&season=$temporada&episode=$episodio", mapOf("User-Agent" to "CineMoodTV")))
        } catch (e: ErrorHttp) {
            if (e.codigo == 404) Segmentos.NADA else return Segmentos.NADA
        } catch (e: Exception) { return Segmentos.NADA }
        cache[clave] = s
        return s
    }

    private fun leer(cuerpo: String): Segmentos {
        val o = JSONObject(cuerpo)
        fun tramo(nombre: String): Tramo? {
            val t = o.optJSONObject(nombre) ?: return null
            val ini = if (t.has("start_ms")) t.optLong("start_ms") else (t.optDouble("start_sec", -1.0) * 1000).toLong()
            val fin = if (t.has("end_ms") && !t.isNull("end_ms")) t.optLong("end_ms") else if (t.has("end_sec") && !t.isNull("end_sec")) (t.optDouble("end_sec") * 1000).toLong() else Long.MAX_VALUE
            return if (ini >= 0 && fin > ini) Tramo(ini, fin) else null
        }
        return Segmentos(tramo("intro"), tramo("recap"), tramo("outro"), tramo("post_credits"))
    }

    // Ajuste: saltar solos (si no, se ofrece el botón)
    private fun prefs(c: Context) = c.getSharedPreferences("ajustes", Context.MODE_PRIVATE)
    fun automatico(c: Context) = prefs(c).getBoolean("saltar_solo", false)
    fun ponerAutomatico(c: Context, si: Boolean) = prefs(c).edit().putBoolean("saltar_solo", si).apply()
}
