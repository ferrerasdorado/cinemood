package es.cinemood.tv.ui

import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

// CineMood TV · Iconos de línea (trazo 2 sobre 24×24), como en la web: nada de emojis.
// Se piden con el mismo símbolo que se usaba antes (icono = "▶", "★"…), así los botones no cambian.

private fun linea(nombre: String, d: String): ImageVector =
    ImageVector.Builder(nombre, 24.dp, 24.dp, 24f, 24f).addPath(
        addPathNodes(d), fill = null, stroke = SolidColor(Color.Black), strokeLineWidth = 2f,
        strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round,
    ).build()

private const val CIRCULO = "M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0"

private val ICONOS: Map<String, ImageVector> by lazy {
    val play = linea("play", "M6 3L20 12L6 21Z")
    val pausa = linea("pausa", "M6 4h4v16H6z M14 4h4v16h-4z")
    val saltar = linea("saltar", "M5 4L15 12L5 20Z M19 5v14")
    val lista = linea("lista", "M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01")
    val check = linea("check", "M20 6L9 17l-5-5")
    val estrella = linea("estrella", "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z")
    val claqueta = linea("claqueta", "M20.2 6L3 11l-0.9-2.4c-0.3-1.1 0.3-2.2 1.3-2.5l13.5-4c1.1-0.3 2.2 0.3 2.5 1.3Z M6.2 5.3l3.1 3.9 M12.4 3.4l3.1 4 M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z")
    val buscar = linea("buscar", "M19 11a8 8 0 1 1-16 0a8 8 0 1 1 16 0 M21 21l-4.3-4.3")
    val chispas = linea("chispas", "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z M19 15v4 M21 17h-4 M5 3v3 M6.5 4.5h-3")
    val luna = linea("luna", "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z")
    val usuario = linea("usuario", "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2 M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0")
    val usuarios = linea("usuarios", "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M13 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75")
    val corazon = linea("corazon", "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 0.5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z")
    val tele = linea("tele", "M4 7h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z M17 2l-5 5-5-5")
    val rayo = linea("rayo", "M13 2L3 14h9l-1 8 10-12h-9l1-8z")
    val bajar = linea("bajar", "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3")
    val equis = linea("equis", "M18 6L6 18 M6 6l12 12")
    val deshacer = linea("deshacer", "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8 M3 3v5h5")
    val salir = linea("salir", "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9")
    val cara = { boca: String -> linea("cara", "$CIRCULO $boca") }
    mapOf(
        "▶" to play, "❚❚" to pausa, "⏸" to pausa, "⏭" to saltar,
        "☰" to lista, "📋" to lista, "✓" to check,
        "✓✓" to linea("doble-check", "M18 6L7 17l-5-5 M22 10l-7.5 7.5L13 16"),
        "＋" to linea("mas", "M5 12h14 M12 5v14"),
        "★" to estrella, "⭐" to estrella,
        "👁" to linea("ojo", "M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0"),
        "🎬" to claqueta, "🔍" to buscar, "✨" to chispas, "🌙" to luna,
        "🔄" to linea("refrescar", "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8 M21 3v5h-5 M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16 M8 16H3v5"),
        "🎲" to linea("barajar", "M2 18h1.4c1.3 0 2.5-0.6 3.3-1.7l6.1-8.6c0.7-1.1 2-1.7 3.3-1.7H22 M18 2l4 4-4 4 M2 6h1.9c1.5 0 2.9 0.9 3.6 2.2 M22 18h-5.9c-1.3 0-2.6-0.7-3.3-1.8l-0.5-0.8 M18 14l4 4-4 4"),
        "↺" to deshacer, "✕" to equis, "⬇" to bajar, "↩" to salir,
        "📦" to linea("paquete", "M21 8l-9-5-9 5v8l9 5 9-5z M3 8l9 5 9-5 M12 13v8"),
        "🗑" to linea("papelera", "M3 6h18 M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6 M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"),
        "💬" to linea("subtitulos", "M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M7 15h4 M15 15h2 M7 11h2 M13 11h4"),
        "⇄" to linea("cambiar", "M8 3L4 7l4 4 M4 7h16 M16 21l4-4-4-4 M20 17H4"),
        "🟠" to linea("cono", "M9.3 6.5h5.4 M7.9 11h8.2 M2 21h20 M5 21L10.5 3h3L19 21"),
        "📱" to linea("movil", "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z M12 18h.01"),
        "🙂" to usuarios, "👤" to usuario, "👥" to usuarios, "💑" to corazon,
        "🏠" to linea("casa", "M3 10l9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10"),
        "⚡" to rayo, "📺" to tele,
        "▦" to linea("cuadricula", "M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z"),
        "🔥" to linea("llama", "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-0.5-2-1-3-1.07-2.14-0.22-4.05 2-6 0.5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15 0.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"),
        "⏱" to linea("crono", "M10 2h4 M12 14l3-3 M20 14a8 8 0 1 1-16 0a8 8 0 1 1 16 0"),
        "🍿" to linea("infinito", "M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Z M12 12c2 2.67 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.33-6 4Z"),
        // Ánimos de «¿Qué vemos?»
        "😴" to cara("M8 15h8 M8 9h2 M14 9h2"),
        "😢" to cara("M16 16s-1.5-2-4-2-4 2-4 2 M9 9h.01 M15 9h.01"),
        "😄" to cara("M8 14s1.5 2 4 2 4-2 4-2 M9 9h.01 M15 9h.01"),
        "😤" to cara("M16 16s-1.5-2-4-2-4 2-4 2 M7.5 8l3 1.5 M16.5 8l-3 1.5"),
        "🥰" to corazon,
        "🤔" to linea("bombilla", "M15 14c0.2-1 0.7-1.7 1.5-2.5 1-0.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 0.2 2.2 1.5 3.5 0.7 0.7 1.3 1.5 1.5 2.5 M9 18h6 M10 22h4"),
    )
}

/** El icono de línea de ese símbolo, o null si no hay */
fun iconoDe(simbolo: String): ImageVector? = ICONOS[simbolo.trim()]

private fun esEmoji(cp: Int) = cp >= 0x1F000 || cp in 0x2600..0x27BF || cp in 0x2B00..0x2BFF || cp == 0xFE0F || cp == 0x200D

/** Separa un símbolo del principio del texto («⚡ Al instante» → rayo + «Al instante»).
 *  Si es un emoji sin icono (las banderas, por ejemplo) se quita sin más. */
fun separarIcono(texto: String): Pair<ImageVector?, String> {
    val primero = texto.substringBefore(' ')
    if (primero.isNotEmpty() && primero.length < texto.length) iconoDe(primero)?.let { return it to texto.substring(primero.length).trimStart() }
    var i = 0
    while (i < texto.length) { val cp = texto.codePointAt(i); if (!esEmoji(cp)) break; i += Character.charCount(cp) }
    return null to if (i > 0) texto.substring(i).trimStart() else texto
}

@Composable
fun Icono(simbolo: String, tam: Int = 16, color: Color = Color.Unspecified, modifier: Modifier = Modifier) {
    val v = iconoDe(simbolo)
    if (v != null) androidx.tv.material3.Icon(v, null, modifier.size((tam + 2).dp), tint = if (color == Color.Unspecified) androidx.tv.material3.LocalContentColor.current else color)
    else if (separarIcono(simbolo).second.isNotEmpty()) Texto(simbolo, modifier, tam = tam, color = color)
}

/** Texto con su icono delante si empieza por un símbolo conocido */
@Composable
fun TextoConIcono(texto: String, modifier: Modifier = Modifier, tam: Int = 15, peso: FontWeight = FontWeight.Normal, color: Color = Color.Unspecified, lineas: Int = 1) {
    val (v, resto) = separarIcono(texto)
    if (v == null) { Texto(resto, modifier, tam = tam, peso = peso, color = color, lineas = lineas); return }
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        androidx.tv.material3.Icon(v, null, Modifier.size(tam.dp), tint = if (color == Color.Unspecified) androidx.tv.material3.LocalContentColor.current else color)
        Spacer(Modifier.width((tam / 2.5f).dp))
        Texto(resto, tam = tam, peso = peso, color = color, lineas = lineas)
    }
}
