@file:OptIn(ExperimentalTvMaterial3Api::class)

package es.cinemood.tv.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.tv.material3.Border
import androidx.tv.material3.ClickableSurfaceDefaults
import androidx.tv.material3.ExperimentalTvMaterial3Api
import androidx.tv.material3.Surface
import es.cinemood.tv.datos.Perfil
import es.cinemood.tv.datos.Perfiles
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

// CineMood TV · «¿Quién eres?»: selector de perfil, entre el candado de Premium y el resto de la app.
// Avatar: un cuadrado de color con una carita (varias expresiones, no siempre la misma), dibujado
// aquí mismo con Canvas — nada de imágenes externas.
// Crear un perfil nuevo se hace aquí (requiere Premium: lo impone el servidor); renombrar o cambiar
// el avatar de uno existente se hace desde la web, donde escribir es más cómodo.

@Composable
fun PantallaSelectorPerfil(perfiles: List<Perfil>, puedeAnadir: Boolean, alElegir: (Perfil) -> Unit, alCrear: suspend (String, String, String) -> String?) {
    var anadiendo by remember { mutableStateOf(false) }
    if (anadiendo) {
        PantallaAnadirPerfil(alCrear = alCrear, alCrearOk = { anadiendo = false }, alCancelar = { anadiendo = false })
        return
    }
    val frPrimero = remember { FocusRequester() }
    LaunchedEffect(Unit) { delay(120); runCatching { frPrimero.requestFocus() } }

    CajaCentrada(Modifier.fillMaxSize().background(C.fondo)) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Logo(tam = 28)
            Spacer(Modifier.height(12.dp))
            Texto("¿Quién eres?", tam = 24, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta)
            Spacer(Modifier.height(32.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(24.dp)) {
                perfiles.forEachIndexed { i, p ->
                    AvatarPerfil(p, modifier = if (i == 0) Modifier.focusRequester(frPrimero) else Modifier, onClick = { alElegir(p) })
                }
                if (puedeAnadir) AvatarAnadir(onClick = { anadiendo = true })
            }
        }
    }
}

/** La misma carita que en la web (js/perfiles.js): varias expresiones, en negro translúcido */
@Composable
internal fun CaraNetflix(cara: String, modifier: Modifier = Modifier) {
    val tinta = Color.Black.copy(alpha = 0.55f)
    Canvas(modifier) {
        val s = size.minDimension / 100f
        fun pt(x: Float, y: Float) = Offset(x * s, y * s)
        when (cara) {
            "guino" -> {
                drawLine(tinta, pt(26f, 42f), pt(42f, 42f), strokeWidth = 7f * s, cap = StrokeCap.Round)
                drawCircle(tinta, radius = 7.5f * s, center = pt(66f, 42f))
                val boca = Path().apply { moveTo(30f * s, 60f * s); quadraticBezierTo(50f * s, 80f * s, 70f * s, 60f * s) }
                drawPath(boca, tinta, style = Stroke(width = 8f * s, cap = StrokeCap.Round))
            }
            "risa" -> {
                drawCircle(tinta, radius = 6.5f * s, center = pt(34f, 40f))
                drawCircle(tinta, radius = 6.5f * s, center = pt(66f, 40f))
                val boca = Path().apply {
                    moveTo(32f * s, 58f * s); quadraticBezierTo(50f * s, 92f * s, 68f * s, 58f * s); close()
                }
                drawPath(boca, tinta)
            }
            "guay" -> {
                drawRoundRect(tinta, topLeft = pt(22f, 36f), size = androidx.compose.ui.geometry.Size(56f * s, 13f * s), cornerRadius = androidx.compose.ui.geometry.CornerRadius(6.5f * s))
                val boca = Path().apply { moveTo(36f * s, 62f * s); quadraticBezierTo(50f * s, 72f * s, 64f * s, 62f * s) }
                drawPath(boca, tinta, style = Stroke(width = 7f * s, cap = StrokeCap.Round))
            }
            "sorpresa" -> {
                drawCircle(tinta, radius = 9f * s, center = pt(34f, 40f))
                drawCircle(tinta, radius = 9f * s, center = pt(66f, 40f))
                drawCircle(tinta, radius = 9f * s, center = pt(50f, 67f))
            }
            "tranqui" -> {
                val ojoI = Path().apply { moveTo(26f * s, 42f * s); quadraticBezierTo(34f * s, 32f * s, 42f * s, 42f * s) }
                val ojoD = Path().apply { moveTo(58f * s, 42f * s); quadraticBezierTo(66f * s, 32f * s, 74f * s, 42f * s) }
                drawPath(ojoI, tinta, style = Stroke(width = 6f * s, cap = StrokeCap.Round))
                drawPath(ojoD, tinta, style = Stroke(width = 6f * s, cap = StrokeCap.Round))
                val boca = Path().apply { moveTo(34f * s, 60f * s); quadraticBezierTo(50f * s, 74f * s, 66f * s, 60f * s) }
                drawPath(boca, tinta, style = Stroke(width = 7f * s, cap = StrokeCap.Round))
            }
            else -> { // sonrisa (por defecto)
                drawCircle(tinta, radius = 7.5f * s, center = pt(34f, 42f))
                drawCircle(tinta, radius = 7.5f * s, center = pt(66f, 42f))
                val boca = Path().apply { moveTo(30f * s, 60f * s); quadraticBezierTo(50f * s, 80f * s, 70f * s, 60f * s) }
                drawPath(boca, tinta, style = Stroke(width = 8f * s, cap = StrokeCap.Round))
            }
        }
    }
}

@Composable
private fun AvatarPerfil(p: Perfil, modifier: Modifier = Modifier, onClick: () -> Unit) {
    val color = runCatching { Color(android.graphics.Color.parseColor(p.color)) }.getOrDefault(C.acento)
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Surface(
            onClick = onClick,
            modifier = modifier.size(190.dp),
            shape = ClickableSurfaceDefaults.shape(RoundedCornerShape(22)),
            colors = ClickableSurfaceDefaults.colors(containerColor = color, focusedContainerColor = color),
            scale = ClickableSurfaceDefaults.scale(focusedScale = 1.08f),
            border = ClickableSurfaceDefaults.border(focusedBorder = Border(BorderStroke(4.dp, Color.White), shape = RoundedCornerShape(22))),
        ) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { CaraNetflix(p.avatar, Modifier.size(110.dp)) }
        }
        Spacer(Modifier.height(10.dp))
        Texto(p.nombre, tam = 20, peso = FontWeight.Bold, color = C.tinta)
    }
}

@Composable
private fun AvatarAnadir(onClick: () -> Unit) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Surface(
            onClick = onClick, modifier = Modifier.size(190.dp),
            shape = ClickableSurfaceDefaults.shape(RoundedCornerShape(22)),
            colors = ClickableSurfaceDefaults.colors(containerColor = C.superficie2, focusedContainerColor = C.tinta),
            scale = ClickableSurfaceDefaults.scale(focusedScale = 1.08f),
            border = ClickableSurfaceDefaults.border(focusedBorder = Border(BorderStroke(4.dp, Color.White), shape = RoundedCornerShape(22))),
        ) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { Texto("+", tam = 52, color = C.suave) }
        }
        Spacer(Modifier.height(10.dp))
        Texto("Añadir", tam = 20, color = C.suave)
    }
}

/** Como Chip, pero con la carita del avatar sobre un cuadrado de color: una combinación por botón */
@Composable
private fun AvatarChip(colorHex: String, cara: String, seleccionado: Boolean, onClick: () -> Unit) {
    val color = runCatching { Color(android.graphics.Color.parseColor(colorHex)) }.getOrDefault(C.acento)
    val forma = RoundedCornerShape(22)
    Surface(
        onClick = onClick,
        modifier = Modifier.size(48.dp),
        shape = ClickableSurfaceDefaults.shape(forma),
        colors = ClickableSurfaceDefaults.colors(containerColor = color, focusedContainerColor = color),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1.1f),
        border = ClickableSurfaceDefaults.border(
            border = Border(BorderStroke(if (seleccionado) 3.dp else 0.dp, Color.White), shape = forma),
            focusedBorder = Border(BorderStroke(3.dp, Color.White), shape = forma),
        ),
    ) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { CaraNetflix(cara, Modifier.size(28.dp)) }
    }
}

@Composable
private fun PantallaAnadirPerfil(alCrear: suspend (String, String, String) -> String?, alCrearOk: () -> Unit, alCancelar: () -> Unit) {
    var nombre by remember { mutableStateOf("") }
    var combo by remember { mutableStateOf<Pair<String, String>?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var creando by remember { mutableStateOf(false) }
    val ambito = rememberCoroutineScope()

    CajaCentrada(Modifier.fillMaxSize().background(C.fondo)) {
        Column(Modifier.widthIn(max = 560.dp).fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            Texto("Nuevo perfil", tam = 22, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta)
            Spacer(Modifier.height(18.dp))
            CampoTexto(nombre, { nombre = it }, "Nombre", Modifier.fillMaxWidth())
            Spacer(Modifier.height(18.dp))
            Texto("Elige un avatar", tam = 13, peso = FontWeight.Bold, color = C.suave)
            Spacer(Modifier.height(6.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Perfiles.COMBOS.forEach { (c, cara) -> AvatarChip(c, cara, combo?.first == c && combo?.second == cara) { combo = c to cara } }
            }
            Spacer(Modifier.height(16.dp))
            if (error != null) { Texto(error!!, tam = 14, color = C.acentoTexto); Spacer(Modifier.height(10.dp)) }
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Boton(if (creando) "Creando…" else "Crear", {
                    if (!creando && nombre.isNotBlank() && combo != null) ambito.launch {
                        creando = true
                        val err = alCrear(nombre.trim(), combo!!.first, combo!!.second)
                        creando = false
                        if (err == null) alCrearOk() else error = err
                    }
                }, principal = true)
                Boton("Cancelar", alCancelar)
            }
        }
    }
}
