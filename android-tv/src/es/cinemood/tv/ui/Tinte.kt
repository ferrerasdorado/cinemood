package es.cinemood.tv.ui

import android.content.Context
import android.graphics.Bitmap
import android.graphics.drawable.BitmapDrawable
import androidx.compose.ui.graphics.Color
import coil.imageLoader
import coil.request.ImageRequest
import coil.request.SuccessResult
import es.cinemood.tv.datos.Tmdb
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlin.math.max
import kotlin.math.min

// CineMood TV · Tinte de la ficha: el color más vivo del póster (Matrix → verde), el mismo cálculo que la web (ficha.js).
// Se agrupan los píxeles por tono y pesa más lo saturado; luego se deja en un tono legible sobre negro.
object Tinte {
    private val cache = HashMap<String, Color?>()

    fun guardado(clave: String): Color? = cache[clave]

    suspend fun de(ctx: Context, clave: String, poster: String?): Color? {
        if (cache.containsKey(clave)) return cache[clave]
        val url = Tmdb.img(poster, "w92") ?: return null
        val color = try {
            val r = ctx.imageLoader.execute(ImageRequest.Builder(ctx).data(url).allowHardware(false).size(24, 36).build())
            val bmp = ((r as? SuccessResult)?.drawable as? BitmapDrawable)?.bitmap ?: return null
            withContext(Dispatchers.Default) { calcular(bmp) }
        } catch (e: Exception) { null }
        cache[clave] = color
        return color
    }

    private fun calcular(origen: Bitmap): Color? {
        val bmp = if (origen.width > 48) Bitmap.createScaledBitmap(origen, 24, 36, true) else origen
        val px = IntArray(bmp.width * bmp.height).also { bmp.getPixels(it, 0, bmp.width, 0, 0, bmp.width, bmp.height) }
        val cw = DoubleArray(12); val cr = DoubleArray(12); val cg = DoubleArray(12); val cb = DoubleArray(12)
        var sr = 0.0; var sg = 0.0; var sb = 0.0; var n = 0
        for (p in px) {
            val r = (p shr 16) and 255; val g = (p shr 8) and 255; val b = p and 255
            val mx = max(r, max(g, b)); val mn = min(r, min(g, b))
            val br = (r + g + b) / 3.0
            if (br < 18 || br > 240) continue   // negro y blanco puros (bordes, letras) fuera
            sr += r; sg += g; sb += b; n++
            val sat = if (mx > 0) (mx - mn).toDouble() / mx else 0.0
            if (sat < 0.18 || mx < 40) continue
            val d = (mx - mn).toDouble()
            val hue = when (mx) { r -> ((g - b) / d + 6) % 6; g -> (b - r) / d + 2; else -> (r - g) / d + 4 }
            val i = (hue * 2).toInt() % 12; val w = sat * sat * (mx / 255.0)
            cw[i] += w; cr[i] += r * w; cg[i] += g * w; cb[i] += b * w
        }
        if (n == 0) return null
        val top = cw.indices.maxByOrNull { cw[it] } ?: 0
        val vivo = cw[top] > n * 0.02
        val (r0, g0, b0) = if (vivo) Triple(cr[top] / cw[top], cg[top] / cw[top], cb[top] / cw[top]) else Triple(sr / n, sg / n, sb / n)
        // HSL: saturación mínima y luminosidad media para que se lea sobre fondo oscuro
        val rr = r0 / 255; val gg = g0 / 255; val bb = b0 / 255
        val mx = max(rr, max(gg, bb)); val mn = min(rr, min(gg, bb))
        var h = 0.0; var s = 0.0; var l = (mx + mn) / 2
        if (mx != mn) {
            val d = mx - mn
            s = if (l > 0.5) d / (2 - mx - mn) else d / (mx + mn)
            h = when (mx) { rr -> (gg - bb) / d + (if (gg < bb) 6 else 0); gg -> (bb - rr) / d + 2; else -> (rr - gg) / d + 4 } / 6
        }
        if (vivo) s = max(s, 0.5)
        l = min(0.56, max(0.42, l))
        return Color.hsl((h * 360).toFloat().coerceIn(0f, 359.99f), s.toFloat().coerceIn(0f, 1f), l.toFloat())
    }
}
