package es.cinemood.tv.datos

import android.content.Context
import android.content.SharedPreferences
import android.util.LruCache
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.coroutines.suspendCancellableCoroutine
import okhttp3.Cache
import okhttp3.ConnectionPool
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

// CineMood TV · Red: tu cuenta de Supabase y el catálogo de TMDB.
// Son los mismos servicios que usa la web (misma cuenta, misma lista, mismos addons y mismo NAS).

const val SUPABASE_URL = "https://qdkoksbclukpdvhgrucg.supabase.co"
// Clave pública del proyecto (la misma que lleva la web; no da acceso a nada sin iniciar sesión)
const val SUPABASE_KEY = "sb_publishable_mEC3C3ZxRmSk8EKSm0HTSw_73a4bOMt"
const val TMDB_PROXY = "$SUPABASE_URL/functions/v1/tmdb-proxy"

class ErrorCineMood(mensaje: String) : Exception(mensaje)

object Red {
    lateinit var cliente: OkHttpClient
        private set
    /** Cliente con tiempos cortos para los addons: si uno tarda, no frena a los demás */
    lateinit var clienteAddons: OkHttpClient
        private set
    private val JSON = "application/json; charset=utf-8".toMediaType()

    fun iniciar(ctx: Context) {
        if (::cliente.isInitialized) return
        cliente = OkHttpClient.Builder()
            .connectTimeout(10, TimeUnit.SECONDS)
            .readTimeout(20, TimeUnit.SECONDS)
            .connectionPool(ConnectionPool(8, 5, TimeUnit.MINUTES))
            .cache(Cache(File(ctx.cacheDir, "http"), 30L * 1024 * 1024))
            .build()
        clienteAddons = cliente.newBuilder()
            .connectTimeout(8, TimeUnit.SECONDS)
            .readTimeout(15, TimeUnit.SECONDS)
            .build()
        Sesion.iniciar(ctx)
    }

    fun cod(s: String): String = URLEncoder.encode(s, "UTF-8")

    /** Cliente sin caché para el vídeo: si no, OkHttp iría copiando la película entera en el disco de la tele */
    val clienteVideo: OkHttpClient by lazy { cliente.newBuilder().cache(null).build() }

    /**
     * Petición cancelable: si quien la pidió deja de esperar (p. ej. un addon que no responde y se pasa a otra cosa),
     * la conexión se corta de verdad en vez de seguir bloqueada hasta el tiempo máximo.
     */
    private suspend fun ejecutar(c: OkHttpClient, req: Request): String = suspendCancellableCoroutine { cont ->
        val call = c.newCall(req)
        cont.invokeOnCancellation { call.cancel() }
        call.enqueue(object : okhttp3.Callback {
            override fun onFailure(call: okhttp3.Call, e: IOException) { if (cont.isActive) cont.resumeWith(Result.failure(e)) }
            override fun onResponse(call: okhttp3.Call, response: okhttp3.Response) {
                response.use { r ->
                    val cuerpo = try { r.body?.string().orEmpty() } catch (e: IOException) { if (cont.isActive) cont.resumeWith(Result.failure(e)); return }
                    if (!cont.isActive) return
                    if (!r.isSuccessful) cont.resumeWith(Result.failure(ErrorHttp(r.code, cuerpo))) else cont.resumeWith(Result.success(cuerpo))
                }
            }
        })
    }

    suspend fun get(url: String, cabeceras: Map<String, String> = emptyMap(), c: OkHttpClient = cliente): String {
        val rb = Request.Builder().url(url)
        cabeceras.forEach { (k, v) -> rb.header(k, v) }
        return ejecutar(c, rb.build())
    }

    suspend fun enviar(metodo: String, url: String, cuerpo: String?, cabeceras: Map<String, String>): String {
        val rb = Request.Builder().url(url).method(metodo, cuerpo?.toRequestBody(JSON))
        cabeceras.forEach { (k, v) -> rb.header(k, v) }
        return ejecutar(cliente, rb.build())
    }
}

class ErrorHttp(val codigo: Int, val cuerpo: String) : IOException("HTTP $codigo") {
    /** El texto del error que devuelve Supabase, si lo hay */
    val mensajeServidor: String
        get() = try {
            val o = JSONObject(cuerpo)
            o.optString("msg").ifEmpty { o.optString("message").ifEmpty { o.optString("error_description").ifEmpty { o.optString("error") } } }
        } catch (e: Exception) { "" }
}

// ── Sesión ──────────────────────────────────────────────────────────────
// Se inicia una vez con el email y la contraseña de CineMood; después la app renueva sola el acceso.
object Sesion {
    private lateinit var prefs: SharedPreferences
    private val candado = Mutex()
    var uid: String = ""; private set
    var email: String = ""; private set
    private var acceso = ""
    private var renovar = ""
    private var caduca = 0L

    val iniciada get() = renovar.isNotEmpty() && uid.isNotEmpty()
    /** La pantalla principal se entera de que la sesión ha caducado y vuelve a «Iniciar sesión» */
    var alCaducar: (() -> Unit)? = null

    fun iniciar(ctx: Context) {
        prefs = ctx.getSharedPreferences("sesion", Context.MODE_PRIVATE)
        uid = prefs.getString("uid", "").orEmpty()
        email = prefs.getString("email", "").orEmpty()
        acceso = prefs.getString("acceso", "").orEmpty()
        renovar = prefs.getString("renovar", "").orEmpty()
        caduca = prefs.getLong("caduca", 0L)
    }

    private fun guardar(o: JSONObject) {
        acceso = o.getString("access_token")
        renovar = o.optString("refresh_token", renovar)
        caduca = System.currentTimeMillis() + o.optLong("expires_in", 3600) * 1000L
        o.optJSONObject("user")?.let { u -> uid = u.optString("id", uid); email = u.optString("email", email) }
        prefs.edit().putString("uid", uid).putString("email", email).putString("acceso", acceso)
            .putString("renovar", renovar).putLong("caduca", caduca).commit()   // commit: el token renovado no se puede perder
    }

    suspend fun entrar(correo: String, clave: String) {
        val cuerpo = JSONObject().put("email", correo.trim()).put("password", clave).toString()
        try {
            guardar(JSONObject(Red.enviar("POST", "$SUPABASE_URL/auth/v1/token?grant_type=password", cuerpo, mapOf("apikey" to SUPABASE_KEY))))
        } catch (e: ErrorHttp) {
            throw ErrorCineMood(if (e.codigo == 400) "Email o contraseña incorrectos." else "No se pudo iniciar sesión (${e.codigo}).")
        } catch (e: IOException) {
            throw ErrorCineMood("Sin conexión. Comprueba la red de la tele.")
        }
    }

    /** Entrar con una sesión ya hecha (la que entrega el móvil al vincular por QR). */
    suspend fun entrarConTokens(acceso: String, refresco: String) {
        val u = JSONObject(Red.get("$SUPABASE_URL/auth/v1/user", mapOf("apikey" to SUPABASE_KEY, "Authorization" to "Bearer $acceso")))
        guardar(JSONObject().put("access_token", acceso).put("refresh_token", refresco).put("expires_in", 3600L).put("user", u))
    }

    fun salir() {
        uid = ""; email = ""; acceso = ""; renovar = ""; caduca = 0L
        prefs.edit().clear().apply()
    }

    /** Token de acceso válido (lo renueva si está a punto de caducar) */
    suspend fun token(): String = candado.withLock {
        if (!iniciada) throw ErrorCineMood("Inicia sesión para continuar.")
        if (acceso.isNotEmpty() && System.currentTimeMillis() < caduca - 60_000) return acceso
        val cuerpo = JSONObject().put("refresh_token", renovar).toString()
        try {
            guardar(JSONObject(Red.enviar("POST", "$SUPABASE_URL/auth/v1/token?grant_type=refresh_token", cuerpo, mapOf("apikey" to SUPABASE_KEY))))
        } catch (e: ErrorHttp) {
            if (e.codigo in 400..401) { salir(); alCaducar?.invoke(); throw ErrorCineMood("La sesión ha caducado. Vuelve a iniciar sesión.") }
            throw e
        }
        acceso
    }

    suspend fun cabeceras(): Map<String, String> = mapOf("apikey" to SUPABASE_KEY, "Authorization" to "Bearer ${token()}")
}

// ── Vincular la TV por QR (login desde el móvil) ─────────────────────────
object LoginTv {
    private const val FN = "$SUPABASE_URL/functions/v1/tv-login"
    private val cab = mapOf("apikey" to SUPABASE_KEY, "Authorization" to "Bearer $SUPABASE_KEY")
    /** Dirección que abre la web al escanear el QR */
    fun url(code: String) = "https://ferrerasdorado.github.io/cinemood/#tv=$code"

    /** Reserva un código nuevo para enseñar en pantalla */
    suspend fun crear(): String {
        val o = JSONObject(Red.enviar("POST", FN, JSONObject().put("accion", "crear").toString(), cab))
        return o.optString("code").ifEmpty { throw ErrorCineMood("No se pudo preparar el código.") }
    }

    /** Pregunta si el móvil ya ha vinculado. Devuelve "pendiente" | "expirado" | "ok". Si es "ok", deja la sesión iniciada. */
    suspend fun sondear(code: String): String {
        val o = JSONObject(Red.enviar("POST", FN, JSONObject().put("accion", "sondear").put("code", code).toString(), cab))
        val estado = o.optString("estado")
        if (estado == "ok") Sesion.entrarConTokens(o.optString("access_token"), o.optString("refresh_token"))
        return estado
    }
}

// ── Base de datos de Supabase (API REST) ────────────────────────────────
object Bd {
    private const val REST = "$SUPABASE_URL/rest/v1"

    suspend fun select(tabla: String, consulta: String): JSONArray =
        JSONArray(Red.get("$REST/$tabla?$consulta", Sesion.cabeceras()))

    suspend fun insertar(tabla: String, filas: JSONArray) {
        Red.enviar("POST", "$REST/$tabla", filas.toString(), Sesion.cabeceras() + ("Prefer" to "return=minimal"))
    }

    suspend fun upsert(tabla: String, fila: JSONObject, conflicto: String) {
        Red.enviar("POST", "$REST/$tabla?on_conflict=$conflicto", fila.toString(),
            Sesion.cabeceras() + ("Prefer" to "resolution=merge-duplicates,return=minimal"))
    }

    suspend fun actualizar(tabla: String, filtro: String, cambios: JSONObject) {
        Red.enviar("PATCH", "$REST/$tabla?$filtro", cambios.toString(), Sesion.cabeceras() + ("Prefer" to "return=minimal"))
    }

    suspend fun borrar(tabla: String, filtro: String) {
        Red.enviar("DELETE", "$REST/$tabla?$filtro", null, Sesion.cabeceras() + ("Prefer" to "return=minimal"))
    }
}

// ── Catálogo de TMDB (a través del proxy de CineMood, que exige sesión) ──
object Tmdb {
    private val cache = LruCache<String, Pair<Long, String>>(300)
    private const val VIGENCIA = 15 * 60_000L
    // TMDB no traduce algunos géneros de series: los mismos nombres que en la web
    private val GENEROS_ES = mapOf(10759 to "Acción y aventura", 10762 to "Infantil", 10763 to "Noticias", 10764 to "Reality",
        10765 to "Ciencia ficción y fantasía", 10766 to "Telenovela", 10767 to "Entrevistas", 10768 to "Bélica y política")
    private val RE_GENEROS = Regex("\"id\":(1076[2-8]|10759),\"name\":\"[^\"]*\"")

    fun traducirGenero(id: Int, nombre: String) = GENEROS_ES[id] ?: nombre

    suspend fun json(ruta: String, params: String = ""): JSONObject {
        val p = if (Regex("(^|&)language=").containsMatchIn(params) || ruta.contains("/images")) params else (if (params.isEmpty()) "" else "$params&") + "language=es-ES"
        val url = "$TMDB_PROXY?path=${Red.cod(ruta)}" + (if (p.isEmpty()) "" else "&$p")
        cache.get(url)?.let { (t, txt) -> if (System.currentTimeMillis() - t < VIGENCIA) return withContext(Dispatchers.Default) { JSONObject(txt) } }
        var intento = 0
        while (true) {
            try {
                val t0 = System.currentTimeMillis()
                val bruto = Red.get(url, Sesion.cabeceras())
                // Traducir géneros y leer el JSON fuera del hilo de la pantalla (las fichas pesan 100-200 KB)
                val (txt, json) = withContext(Dispatchers.Default) {
                    val t = bruto.replace(RE_GENEROS) { m -> val id = m.groupValues[1].toInt(); "\"id\":$id,\"name\":\"${GENEROS_ES[id]}\"" }
                    t to JSONObject(t)
                }
                android.util.Log.i("CineMoodRed", "TMDB ${System.currentTimeMillis() - t0} ms $ruta")
                cache.put(url, System.currentTimeMillis() to txt)
                return json
            } catch (e: ErrorHttp) {
                android.util.Log.w("CineMoodRed", "TMDB error ${e.codigo} $ruta ?$p → ${e.cuerpo.take(300)}")
                if (e.codigo == 403) throw ErrorCineMood("Esta cuenta no tiene acceso a CineMood.")
                if (e.codigo == 401) throw ErrorCineMood("La sesión no es válida. Vuelve a iniciar sesión.")
                if ((e.codigo == 429 || e.codigo >= 500) && intento < 3) { delay(600L shl intento); intento++; continue }
                throw ErrorCineMood("El catálogo no responde (${e.codigo}).")
            } catch (e: IOException) {
                if (intento < 2) { delay(600L shl intento); intento++; continue }
                throw ErrorCineMood("Sin conexión con el catálogo.")
            }
        }
    }

    fun img(ruta: String?, tam: String): String? = if (ruta.isNullOrEmpty()) null else "https://image.tmdb.org/t/p/$tam$ruta"
}
