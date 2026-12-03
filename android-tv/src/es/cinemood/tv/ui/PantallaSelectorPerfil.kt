@file:OptIn(ExperimentalTvMaterial3Api::class)

package es.cinemood.tv.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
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
import androidx.compose.foundation.shape.CircleShape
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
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
// Crear un perfil nuevo se hace aquí (requiere Premium: lo impone el servidor); renombrar, cambiar el
// avatar o borrar un perfil se hace desde la web, donde escribir es más cómodo.

@Composable
fun PantallaSelectorPerfil(perfiles: List<Perfil>, puedeAnadir: Boolean, alElegir: (Perfil) -> Unit, alCrear: suspend (String, String) -> String?) {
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

@Composable
private fun AvatarPerfil(p: Perfil, modifier: Modifier = Modifier, onClick: () -> Unit) {
    val color = runCatching { Color(android.graphics.Color.parseColor(p.color)) }.getOrDefault(C.acento)
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Surface(
            onClick = onClick,
            modifier = modifier.size(190.dp),
            shape = ClickableSurfaceDefaults.shape(CircleShape),
            colors = ClickableSurfaceDefaults.colors(containerColor = color, focusedContainerColor = color),
            scale = ClickableSurfaceDefaults.scale(focusedScale = 1.08f),
            border = ClickableSurfaceDefaults.border(focusedBorder = Border(BorderStroke(4.dp, Color.White), shape = CircleShape)),
        ) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                val img = Perfiles.AVATAR_IMG[p.avatar]
                if (img != null) Image(painterResource(img), p.nombre, Modifier.size(96.dp), contentScale = ContentScale.Fit)
                else Texto(p.avatar, tam = 56)
            }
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
            shape = ClickableSurfaceDefaults.shape(CircleShape),
            colors = ClickableSurfaceDefaults.colors(containerColor = C.superficie2, focusedContainerColor = C.tinta),
            scale = ClickableSurfaceDefaults.scale(focusedScale = 1.08f),
            border = ClickableSurfaceDefaults.border(focusedBorder = Border(BorderStroke(4.dp, Color.White), shape = CircleShape)),
        ) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { Texto("+", tam = 52, color = C.suave) }
        }
        Spacer(Modifier.height(10.dp))
        Texto("Añadir", tam = 20, color = C.suave)
    }
}

/** Como Chip, pero con la imagen del avatar en vez de texto */
@Composable
private fun AvatarChip(emoji: String, seleccionado: Boolean, onClick: () -> Unit) {
    val forma = CircleShape
    Surface(
        onClick = onClick,
        modifier = Modifier.size(44.dp),
        shape = ClickableSurfaceDefaults.shape(forma),
        colors = ClickableSurfaceDefaults.colors(
            containerColor = if (seleccionado) C.acento else C.superficie2,
            focusedContainerColor = C.tinta,
        ),
        scale = ClickableSurfaceDefaults.scale(focusedScale = 1.1f),
        border = ClickableSurfaceDefaults.border(focusedBorder = Border(BorderStroke(3.dp, Color.White), shape = forma)),
    ) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            val img = Perfiles.AVATAR_IMG[emoji]
            if (img != null) Image(painterResource(img), null, Modifier.size(26.dp), contentScale = ContentScale.Fit)
        }
    }
}

@Composable
private fun PantallaAnadirPerfil(alCrear: suspend (String, String) -> String?, alCrearOk: () -> Unit, alCancelar: () -> Unit) {
    var nombre by remember { mutableStateOf("") }
    var avatar by remember { mutableStateOf<String?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var creando by remember { mutableStateOf(false) }
    val ambito = rememberCoroutineScope()

    CajaCentrada(Modifier.fillMaxSize().background(C.fondo)) {
        Column(Modifier.widthIn(max = 560.dp).fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            Texto("Nuevo perfil", tam = 22, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta)
            Spacer(Modifier.height(18.dp))
            CampoTexto(nombre, { nombre = it }, "Nombre", Modifier.fillMaxWidth())
            Spacer(Modifier.height(18.dp))
            Perfiles.AVATARES.forEach { (cat, emojis) ->
                Texto(cat, tam = 13, peso = FontWeight.Bold, color = C.suave)
                Spacer(Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    emojis.forEach { em -> AvatarChip(em, avatar == em) { avatar = em } }
                }
                Spacer(Modifier.height(12.dp))
            }
            if (error != null) { Texto(error!!, tam = 14, color = C.acentoTexto); Spacer(Modifier.height(10.dp)) }
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Boton(if (creando) "Creando…" else "Crear", {
                    if (!creando && nombre.isNotBlank() && avatar != null) ambito.launch {
                        creando = true
                        val err = alCrear(nombre.trim(), avatar!!)
                        creando = false
                        if (err == null) alCrearOk() else error = err
                    }
                }, principal = true)
                Boton("Cancelar", alCancelar)
            }
        }
    }
}
