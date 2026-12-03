package es.cinemood.tv.datos

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import org.json.JSONObject
import java.util.UUID

// CineMood TV · Perfiles dentro de una misma cuenta (como Netflix): cada perfil tiene su propia
// lista, valoraciones y progreso (tabla cm_perfiles + columna perfil_id en mi_biblioteca/mi_progreso,
// igual que en la web). Gratis: 1 perfil (el de siempre, sin cambios). Premium: hasta 6.
// El candado real está en el servidor (trigger limite_perfiles_gratis); aquí solo se refleja.
// El perfil elegido se recuerda en esta tele (SharedPreferences), como en la web con localStorage.
// Gestionar perfiles (crear, renombrar, cambiar avatar) se hace desde la web: aquí solo se eligen.

data class Perfil(val id: String, val nombre: String, val avatar: String, val color: String)

object Perfiles {
    private const val PREFS = "perfiles"

    // Mismo catálogo que la web (js/perfiles.js), para que un perfil se vea igual en los dos sitios.
    // Imágenes reales (Twemoji, CC-BY 4.0 © Twitter, Inc. y colaboradores — ver README), nunca
    // personajes con copyright (ni Marvel, ni DC, ni ningún otro): solo figuras genéricas.
    val AVATARES = linkedMapOf(
        "Superhéroes" to listOf("🦸", "🦹", "🥷", "🦾", "⚡", "💥", "🔥", "💪"),
        "Divertidos" to listOf("🐻", "🦊", "🐼", "🐸", "🐵", "🦄", "🐯", "🐱"),
        "Bonitos" to listOf("🌟", "🌈", "🌸", "🍉", "🎈", "🌙", "🌻", "🎨"),
    )
    val AVATAR_IMG: Map<String, Int> = mapOf(
        "🦸" to es.cinemood.tv.R.drawable.avatar_1f9b8, "🦹" to es.cinemood.tv.R.drawable.avatar_1f9b9,
        "🥷" to es.cinemood.tv.R.drawable.avatar_1f977, "🦾" to es.cinemood.tv.R.drawable.avatar_1f9be,
        "⚡" to es.cinemood.tv.R.drawable.avatar_26a1, "💥" to es.cinemood.tv.R.drawable.avatar_1f4a5,
        "🔥" to es.cinemood.tv.R.drawable.avatar_1f525, "💪" to es.cinemood.tv.R.drawable.avatar_1f4aa,
        "🐻" to es.cinemood.tv.R.drawable.avatar_1f43b, "🦊" to es.cinemood.tv.R.drawable.avatar_1f98a,
        "🐼" to es.cinemood.tv.R.drawable.avatar_1f43c, "🐸" to es.cinemood.tv.R.drawable.avatar_1f438,
        "🐵" to es.cinemood.tv.R.drawable.avatar_1f435, "🦄" to es.cinemood.tv.R.drawable.avatar_1f984,
        "🐯" to es.cinemood.tv.R.drawable.avatar_1f42f, "🐱" to es.cinemood.tv.R.drawable.avatar_1f431,
        "🌟" to es.cinemood.tv.R.drawable.avatar_1f31f, "🌈" to es.cinemood.tv.R.drawable.avatar_1f308,
        "🌸" to es.cinemood.tv.R.drawable.avatar_1f338, "🍉" to es.cinemood.tv.R.drawable.avatar_1f349,
        "🎈" to es.cinemood.tv.R.drawable.avatar_1f388, "🌙" to es.cinemood.tv.R.drawable.avatar_1f319,
        "🌻" to es.cinemood.tv.R.drawable.avatar_1f33b, "🎨" to es.cinemood.tv.R.drawable.avatar_1f3a8,
    )
    val COLORES = listOf("#E63946", "#1D3557", "#2A9D8F", "#E9C46A", "#9B5DE5", "#F4A261", "#06D6A0", "#EF476F", "#457B9D", "#F72585")
    const val MAX = 6

    var lista by mutableStateOf<List<Perfil>>(emptyList())
        private set
    var activo by mutableStateOf<String?>(null)
        private set
    var listo by mutableStateOf(false)
        private set

    suspend fun cargar(ctx: Context) {
        try {
            val a = Bd.select("cm_perfiles", "select=id,nombre,avatar,color&user_id=eq.${Sesion.uid}&order=orden.asc,creado_en.asc")
            lista = (0 until a.length()).map { a.getJSONObject(it) }.map {
                Perfil(it.optString("id"), it.optString("nombre"), it.optString("avatar"), it.optString("color"))
            }
        } catch (e: Exception) { lista = emptyList() }
        elegirInicial(ctx)
        listo = true
    }

    private fun elegirInicial(ctx: Context) {
        if (lista.isEmpty()) { activo = null; return }
        if (lista.size == 1) { activo = lista[0].id; return }
        val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val guardado = p.getString("activo", null)
        // null si no hay nada recordado (o el perfil ya no existe): entonces se enseña el selector
        activo = guardado?.takeIf { g -> lista.any { it.id == g } }
    }

    /** Guarda la elección; quien llama debe recrear la Activity para que todo (modelo de gustos, caché…) arranque limpio */
    fun elegir(ctx: Context, id: String) {
        if (lista.none { it.id == id }) return
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("activo", id).apply()
    }

    /** Vuelve a enseñar el selector sin cerrar sesión (desde «Tú» → Cambiar de perfil) */
    fun cambiarDePerfil(ctx: Context) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove("activo").apply()
        activo = null
    }

    fun limpiar() { lista = emptyList(); activo = null; listo = false }

    /** Crea un perfil nuevo (requiere Premium: lo impone el servidor). Devuelve null si ha ido bien, o el error del servidor */
    suspend fun crear(nombre: String, avatar: String): String? {
        val id = UUID.randomUUID().toString()
        val color = COLORES[lista.size % COLORES.size]
        return try {
            Bd.insertar("cm_perfiles", org.json.JSONArray().put(
                JSONObject().put("id", id).put("user_id", Sesion.uid).put("nombre", nombre.take(30)).put("avatar", avatar).put("color", color).put("orden", lista.size)
            ))
            null
        } catch (e: ErrorHttp) { e.mensajeServidor.ifEmpty { "No se ha podido crear el perfil." } }
        catch (e: Exception) { "Sin conexión. Inténtalo de nuevo." }
    }
}
