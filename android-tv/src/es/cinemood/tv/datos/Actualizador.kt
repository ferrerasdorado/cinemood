package es.cinemood.tv.datos

import android.content.Context
import android.content.Intent
import androidx.core.content.FileProvider
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.Request
import org.json.JSONObject
import java.io.File

// CineMood TV · Autoactualización.
// Mira la última «release» de GitHub (la misma que publica el APK) y, si hay una versión más nueva
// que la instalada, la app ofrece descargarla e instalarla con una sola confirmación en pantalla.
// Android no deja instalar en silencio una app que viene de fuera de la tienda, así que el sistema
// pide confirmar la instalación (y, la primera vez, permitir «instalar apps desconocidas»).
object Actualizador {
    private const val API = "https://api.github.com/repos/ferrerasdorado/cinemood/releases/latest"
    private const val APK = "CineMoodTV.apk"

    data class Novedad(val version: String, val url: String, val notas: String)

    /** La versión instalada ahora mismo (p. ej. "3.1"). */
    fun versionActual(ctx: Context): String =
        try { ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName ?: "0" } catch (e: Exception) { "0" }

    /** Compara versiones tipo "3.2" > "3.1". Devuelve true si [a] es más nueva que [b]. */
    private fun esMasNueva(a: String, b: String): Boolean {
        val pa = a.trimStart('v', 'V').split('.', '-', '_').mapNotNull { it.toIntOrNull() }
        val pb = b.trimStart('v', 'V').split('.', '-', '_').mapNotNull { it.toIntOrNull() }
        for (i in 0 until maxOf(pa.size, pb.size)) {
            val x = pa.getOrElse(i) { 0 }; val y = pb.getOrElse(i) { 0 }
            if (x != y) return x > y
        }
        return false
    }

    /** Pregunta a GitHub por la última versión. Devuelve la novedad solo si es más nueva que la instalada. */
    suspend fun comprobar(ctx: Context): Novedad? = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder().url(API).header("Accept", "application/vnd.github+json").build()
            val txt = Red.cliente.newCall(req).execute().use { r ->
                if (!r.isSuccessful) return@withContext null
                r.body?.string().orEmpty()
            }
            val o = JSONObject(txt)
            if (o.optBoolean("draft") || o.optBoolean("prerelease")) return@withContext null
            val tag = o.optString("tag_name").ifEmpty { o.optString("name") }
            if (tag.isEmpty() || !esMasNueva(tag, versionActual(ctx))) return@withContext null
            val assets = o.optJSONArray("assets") ?: return@withContext null
            var url = ""
            for (i in 0 until assets.length()) {
                val a = assets.getJSONObject(i)
                if (a.optString("name") == APK) { url = a.optString("browser_download_url"); break }
            }
            if (url.isEmpty()) return@withContext null
            Novedad(tag.trimStart('v', 'V'), url, o.optString("body").trim().take(300))
        } catch (e: Exception) { null }
    }

    /**
     * Descarga el APK (informando del progreso, 0..1) y abre el instalador del sistema.
     * Lanza [ErrorCineMood] si la descarga falla.
     */
    suspend fun descargarEInstalar(ctx: Context, nov: Novedad, progreso: (Float) -> Unit) {
        val archivo = withContext(Dispatchers.IO) {
            val dir = File(ctx.cacheDir, "update").apply { mkdirs() }
            val destino = File(dir, APK)
            val req = Request.Builder().url(nov.url).build()
            Red.clienteVideo.newCall(req).execute().use { r ->
                if (!r.isSuccessful) throw ErrorCineMood("No se pudo descargar la actualización (${r.code}).")
                val cuerpo = r.body ?: throw ErrorCineMood("La descarga llegó vacía.")
                val total = cuerpo.contentLength()
                destino.outputStream().use { salida ->
                    cuerpo.byteStream().use { entrada ->
                        val buf = ByteArray(64 * 1024); var leido = 0L; var n: Int
                        while (entrada.read(buf).also { n = it } != -1) {
                            salida.write(buf, 0, n); leido += n
                            if (total > 0) progreso((leido.toFloat() / total).coerceIn(0f, 1f))
                        }
                    }
                }
            }
            destino
        }
        val uri = FileProvider.getUriForFile(ctx, "${ctx.packageName}.fileprovider", archivo)
        val i = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        ctx.startActivity(i)
    }
}
