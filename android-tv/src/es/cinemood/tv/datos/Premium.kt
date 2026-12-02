package es.cinemood.tv.datos

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import org.json.JSONObject

// CineMood TV · Premium: en el móvil y la web, de propina (addons ilimitados, Mi lista sin tope,
// mejor calidad, TV en Directo, predicción «Para ti»…). En Android TV es la puerta de entrada:
// toda la app de la tele es Premium, así que aquí dentro no hace falta ningún candado más.
// El estado nunca se decide en el cliente: se pregunta siempre al servidor (función
// cinemood-premium), que es el único que puede escribir en la tabla «premium».

object Premium {
    private const val PREFS = "premium"
    // Un valor ya comprobado antes se puede reutilizar hasta 3 días si no hay red al abrir la app:
    // así un corte de conexión puntual no deja fuera a quien sí es premium.
    private const val VIGENCIA_SIN_RED_MS = 3 * 24 * 60 * 60 * 1000L

    var activo by mutableStateOf(false)
        private set
    /** true en cuanto se ha intentado comprobar al menos una vez (haya ido bien o mal) */
    var listo by mutableStateOf(false)
        private set

    /** Se llama una vez al entrar en la app (y de nuevo tras canjear un código o pagar) */
    suspend fun comprobar(ctx: Context, forzar: Boolean = false) {
        if (listo && !forzar) return
        val prefs = ctx.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        try {
            val cuerpo = JSONObject().put("accion", "estado").toString()
            val r = JSONObject(Red.enviar("POST", "$SUPABASE_URL/functions/v1/cinemood-premium", cuerpo, Sesion.cabeceras()))
            activo = r.optBoolean("premium", false)
            prefs.edit().putBoolean("activo", activo).putLong("cuando", System.currentTimeMillis()).apply()
        } catch (e: Exception) {
            // Sin red (o sesión aún sin token): se usa el último valor conocido, si no es demasiado viejo
            val cuando = prefs.getLong("cuando", 0L)
            activo = prefs.getBoolean("activo", false) && (System.currentTimeMillis() - cuando) < VIGENCIA_SIN_RED_MS
        }
        listo = true
    }

    /** Canjea un código; devuelve null si ha ido bien, o el mensaje de error para enseñarlo */
    suspend fun canjear(ctx: Context, codigo: String): String? {
        val cuerpo = JSONObject().put("accion", "canjear").put("codigo", codigo).toString()
        return try {
            JSONObject(Red.enviar("POST", "$SUPABASE_URL/functions/v1/cinemood-premium", cuerpo, Sesion.cabeceras()))
            comprobar(ctx, forzar = true)
            null
        } catch (e: ErrorHttp) { e.mensajeServidor.ifEmpty { "No se ha podido canjear el código." } }
        catch (e: Exception) { "Sin conexión. Inténtalo de nuevo." }
    }
}
