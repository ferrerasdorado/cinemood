package es.cinemood.tv.datos

import android.content.Context
import org.json.JSONObject
import java.util.Locale

// CineMood TV · Lo que eliges en el reproductor y se recuerda: audio y subtítulos por serie (y perfil),
// velocidad y formato de imagen para lo siguiente que se vea, y las fuentes marcadas como rotas.

/** Audio y subtítulos elegidos a mano en una serie. sub = idioma, "off" o null; externo = de tus addons; retraso en ms */
data class MemoriaPistas(val audio: String?, val sub: String?, val externo: Boolean, val retraso: Long)

object Pistas {
    private fun prefs(c: Context) = c.getSharedPreferences("pistas", Context.MODE_PRIVATE)
    private fun clave(t: Titulo) = "${Perfiles.activo ?: "x"}|${t.clave}"

    fun de(c: Context, t: Titulo): MemoriaPistas? {
        if (!t.esSerie) return null
        val o = prefs(c).getString(clave(t), null)?.let { runCatching { JSONObject(it) }.getOrNull() } ?: return null
        return MemoriaPistas(o.optString("a").ifEmpty { null }, o.optString("s").ifEmpty { null }, o.optBoolean("x"), o.optLong("r"))
    }

    fun guardar(c: Context, t: Titulo, cambio: (MemoriaPistas) -> MemoriaPistas) {
        if (!t.esSerie) return
        val m = cambio(de(c, t) ?: MemoriaPistas(null, null, false, 0))
        val o = JSONObject().put("a", m.audio ?: "").put("s", m.sub ?: "").put("x", m.externo).put("r", m.retraso)
        prefs(c).edit().putString(clave(t), o.toString()).apply()
    }

    /** «es», «spa», «es-ES» y «Spanish» acaban siendo «spa» */
    fun norm(l: String?): String? {
        if (l.isNullOrBlank()) return null
        val x = l.trim().lowercase()
        if (x.startsWith("spanish") || x.startsWith("español") || x.startsWith("castellano")) return "spa"
        if (x.startsWith("english")) return "eng"
        return runCatching { Locale.forLanguageTag(x).isO3Language }.getOrNull()?.ifEmpty { null } ?: x
    }

    // Velocidad y formato de imagen
    private fun ajustes(c: Context) = c.getSharedPreferences("ajustes", Context.MODE_PRIVATE)
    fun formato(c: Context) = ajustes(c).getInt("formato_imagen", 0)
    fun ponerFormato(c: Context, f: Int) = ajustes(c).edit().putInt("formato_imagen", f).apply()
}

/** Fuentes que no funcionan: no vuelven a salir (el mismo torrent en cualquier addon) */
object Rotas {
    private fun prefs(c: Context) = c.getSharedPreferences("rotas", Context.MODE_PRIVATE)
    fun clave(f: Fuente) = f.hash ?: f.url?.substringBefore('?') ?: f.torrent
    fun lista(c: Context): Set<String> = prefs(c).getStringSet("claves", emptySet()) ?: emptySet()
    fun es(c: Context, f: Fuente) = clave(f) in lista(c)
    fun marcar(c: Context, f: Fuente) = prefs(c).edit().putStringSet("claves", lista(c) + clave(f)).apply()
    fun restaurar(c: Context) = prefs(c).edit().remove("claves").apply()
}
