@file:OptIn(ExperimentalTvMaterial3Api::class)

package es.cinemood.tv.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.tv.material3.ExperimentalTvMaterial3Api
import es.cinemood.tv.datos.Actualizador
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

// Aviso de «hay una versión nueva» en la tele: comprueba al arrancar y, si toca, ofrece actualizar.
// Solo aparece una vez por sesión de app; si se descarta, no vuelve a molestar hasta reabrir.
@Composable
fun ActualizarUI() {
    val ctx = LocalContext.current
    val alcance = rememberCoroutineScope()
    var nov by remember { mutableStateOf<Actualizador.Novedad?>(null) }
    var cerrado by remember { mutableStateOf(false) }
    var descargando by remember { mutableStateOf(false) }
    var progreso by remember { mutableFloatStateOf(0f) }
    val fr = remember { FocusRequester() }

    LaunchedEffect(Unit) {
        delay(2500)   // sin prisa: deja que arranque lo importante primero
        nov = runCatching { Actualizador.comprobar(ctx) }.getOrNull()
    }

    val n = nov
    if (n == null || cerrado) return

    Box(Modifier.fillMaxSize().background(Color(0xCC000000)), contentAlignment = Alignment.Center) {
        Column(
            Modifier.widthIn(max = 560.dp).fillMaxWidth(0.62f)
                .background(C.superficie, RoundedCornerShape(16.dp))
                .border(1.dp, C.linea, RoundedCornerShape(16.dp))
                .padding(horizontal = 32.dp, vertical = 28.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Texto("Hay una versión nueva de CineMood", tam = 22, peso = FontWeight.Bold, titulo = true, color = C.tinta, centrado = true)
            Spacer(Modifier.height(8.dp))
            Texto(
                "Versión ${n.version} · tienes la ${Actualizador.versionActual(ctx)}",
                tam = 14, color = C.suave, centrado = true,
            )
            if (n.notas.isNotEmpty()) {
                Spacer(Modifier.height(10.dp))
                Texto(n.notas, tam = 13, color = C.suave, centrado = true, lineas = 4)
            }
            Spacer(Modifier.height(22.dp))
            if (descargando) {
                Texto("Descargando… ${(progreso * 100).toInt()} %", tam = 16, peso = FontWeight.Bold, color = C.tinta)
            } else {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Boton(
                        "Actualizar", icono = "⤓", principal = true, modifier = Modifier.focusRequester(fr),
                        onClick = {
                            descargando = true
                            alcance.launch {
                                try {
                                    Actualizador.descargarEInstalar(ctx, n) { progreso = it }
                                    cerrado = true   // se abre el instalador del sistema
                                } catch (e: Exception) {
                                    descargando = false
                                    App.error(e)
                                }
                            }
                        },
                    )
                    Boton("Ahora no", onClick = { cerrado = true })
                }
            }
        }
    }

    LaunchedEffect(n) { delay(120); runCatching { fr.requestFocus() } }
}
