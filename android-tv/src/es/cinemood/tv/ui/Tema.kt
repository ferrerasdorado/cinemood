@file:OptIn(ExperimentalTvMaterial3Api::class)

package es.cinemood.tv.ui

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.tv.material3.ExperimentalTvMaterial3Api
import androidx.tv.material3.MaterialTheme
import androidx.tv.material3.darkColorScheme
import es.cinemood.tv.R

// CineMood TV · Tema «Noir», el mismo que la web: negro casi puro (#09090B), rojo cine (#FF3B30),
// ámbar para la nota y verde menta para «Para ti». Satoshi para el texto y Cabinet Grotesk para los títulos.

object C {
    val fondo = Color(0xFF09090B)
    val superficie = Color(0xFF141416)
    val superficie2 = Color(0xFF1D1D20)
    val superficie3 = Color(0xFF27272B)
    val linea = Color(0xFF303035)
    val tinta = Color(0xFFF2F2F0)
    val suave = Color(0xFFA6A6AB)
    val tenue = Color(0xFF7E7E85)
    val acento = Color(0xFFFF3B30)
    val acentoClaro = Color(0xFFFF5A3C)
    val acentoTexto = Color(0xFFFF6E63)
    val acentoSuave = Color(0xFF2B1311)
    val verde = Color(0xFF5BE8A4)
    val verdeSuave = Color(0xFF0F2A1E)
    val ambar = Color(0xFFFF9F43)
}

val Satoshi = FontFamily(
    Font(R.font.satoshi_regular, FontWeight.Normal),
    Font(R.font.satoshi_medium, FontWeight.Medium),
    Font(R.font.satoshi_bold, FontWeight.Bold),
    Font(R.font.satoshi_black, FontWeight.Black),
)
val Cabinet = FontFamily(
    Font(R.font.cabinet_bold, FontWeight.Bold),
    Font(R.font.cabinet_extrabold, FontWeight.ExtraBold),
)

val Playfair = FontFamily(
    Font(R.font.playfair_bold, FontWeight.Bold),
    Font(R.font.playfair_extrabold, FontWeight.ExtraBold),
)

@Composable
fun TemaCineMood(contenido: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = C.acento, onPrimary = Color.White,
            background = C.fondo, onBackground = C.tinta,
            surface = C.superficie, onSurface = C.tinta,
            surfaceVariant = C.superficie2, onSurfaceVariant = C.suave,
            border = C.linea,
        ),
        content = contenido,
    )
}
