@file:OptIn(ExperimentalTvMaterial3Api::class)

package es.cinemood.tv.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.tv.material3.Border
import androidx.tv.material3.ClickableSurfaceDefaults
import androidx.tv.material3.ExperimentalTvMaterial3Api
import androidx.tv.material3.Surface
import es.cinemood.tv.CanalDirectoActivity
import es.cinemood.tv.datos.CanalDirecto
import es.cinemood.tv.datos.CanalesDirecto

// CineMood TV · «TV en Directo»: canales que emiten gratis y en abierto, agrupados por país.
// De momento solo España tiene canales (los de RTVE, con enlace verificado); el resto se ve en el
// menú pero está vacío todavía, para que se note qué falta sin prometer algo que no funciona.

@Composable
fun PantallaTvDirecto() {
    var pais by remember { mutableStateOf(CanalesDirecto.paises.first()) }
    val ctx = LocalContext.current
    Column(Modifier.fillMaxSize()) {
        BarraSuperior(Pestana.TV_DIRECTO)
        LazyColumn(Modifier.fillMaxWidth().weight(1f), contentPadding = PaddingValues(top = 6.dp, bottom = 60.dp)) {
            item(key = "paises") {
                LazyRow(
                    contentPadding = PaddingValues(horizontal = MARGEN.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    items(CanalesDirecto.paises, key = { it.id }) { p -> Chip(p.nombre, p == pais, onClick = { pais = p }) }
                }
            }
            if (pais.canales.isEmpty()) {
                item(key = "vacio") {
                    Column(Modifier.fillMaxWidth().padding(horizontal = MARGEN.dp, vertical = 30.dp)) {
                        Texto("Próximamente", tam = 20, peso = FontWeight.ExtraBold, titulo = true, color = C.tinta)
                        Spacer(Modifier.height(6.dp))
                        Texto("Todavía no hay un enlace fiable para los canales de ${pais.nombre}.", tam = 14, color = C.suave)
                    }
                }
            } else {
                pais.canales.groupBy { it.grupo }.forEach { (grupo, canales) ->
                    fila("canales-${pais.id}-$grupo", "$grupo · ${pais.nombre}", canales, { it.id }) { canal ->
                        TarjetaCanal(canal) { CanalDirectoActivity.abrir(ctx, canal) }
                    }
                }
            }
        }
    }
}

@Composable
private fun TarjetaCanal(canal: CanalDirecto, onClick: () -> Unit) {
    val forma = RoundedCornerShape(6.dp)
    Column(Modifier.width(250.dp)) {
        Surface(
            onClick = onClick,
            modifier = Modifier.fillMaxWidth().aspectRatio(16f / 9f).focoRecordado("tv-${canal.id}"),
            shape = ClickableSurfaceDefaults.shape(forma),
            colors = ClickableSurfaceDefaults.colors(containerColor = C.superficie2, focusedContainerColor = C.superficie2),
            scale = ClickableSurfaceDefaults.scale(focusedScale = 1.06f),
            border = ClickableSurfaceDefaults.border(focusedBorder = Border(BorderStroke(3.dp, C.tinta), shape = forma)),
        ) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                if (canal.logo != 0) Image(painterResource(canal.logo), canal.nombre, Modifier.fillMaxWidth(0.55f))
                else Texto(canal.nombre, Modifier.padding(10.dp), tam = 15, peso = FontWeight.Bold, color = C.suave, centrado = true, lineas = 2)
            }
        }
        Spacer(Modifier.height(8.dp))
        Texto(canal.nombre, tam = 15, peso = FontWeight.Bold, color = C.tinta)
        Texto(canal.emisora, tam = 13, color = C.suave)
    }
}
