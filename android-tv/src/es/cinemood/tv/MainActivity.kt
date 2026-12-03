package es.cinemood.tv

import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalContext
import coil.Coil
import kotlinx.coroutines.launch
import coil.ImageLoader
import coil.disk.DiskCache
import coil.memory.MemoryCache
import es.cinemood.tv.datos.Red
import es.cinemood.tv.datos.Sesion
import es.cinemood.tv.ui.App
import es.cinemood.tv.ui.AvisoUI
import es.cinemood.tv.ui.C
import es.cinemood.tv.ui.CacheDisco
import es.cinemood.tv.ui.CajaCentrada
import es.cinemood.tv.ui.LocalPantalla
import es.cinemood.tv.ui.MenuUI
import es.cinemood.tv.ui.PanelFuentesUI
import es.cinemood.tv.ui.Pantalla
import es.cinemood.tv.ui.PantallaBuscar
import es.cinemood.tv.ui.PantallaCategoria
import es.cinemood.tv.ui.PantallaDescargas
import es.cinemood.tv.ui.PantallaEntrar
import es.cinemood.tv.ui.PantallaFicha
import es.cinemood.tv.ui.PantallaMiLista
import es.cinemood.tv.ui.PantallaPestana
import es.cinemood.tv.ui.PantallaPremiumRequerido
import es.cinemood.tv.ui.PantallaSelectorPerfil
import es.cinemood.tv.ui.PantallaTu
import es.cinemood.tv.ui.PantallaTvDirecto
import es.cinemood.tv.ui.Pestana
import es.cinemood.tv.ui.TemaCineMood
import es.cinemood.tv.ui.Texto

// CineMood para Android TV · app nativa.
// Antes la tele cargaba la web entera en un navegador interno (lento en aparatos modestos);
// ahora cada pantalla es nativa y solo se descargan los datos.
class MainActivity : ComponentActivity() {
    override fun onCreate(estado: Bundle?) {
        es.cinemood.tv.datos.Tele.iniciar(application)
        super.onCreate(estado)
        Red.iniciar(applicationContext)
        CacheDisco.iniciar(applicationContext)
        es.cinemood.tv.datos.Gusto.iniciar(applicationContext)
        // Imágenes: caché en memoria y en disco, con la misma conexión que el resto de la app
        Coil.setImageLoader(
            ImageLoader.Builder(applicationContext)
                .okHttpClient(Red.cliente)
                .memoryCache { MemoryCache.Builder(applicationContext).maxSizePercent(0.15).build() }
                .diskCache { DiskCache.Builder().directory(cacheDir.resolve("imagenes")).maxSizeBytes(250L * 1024 * 1024).build() }
                .respectCacheHeaders(false)
                .allowRgb565(true)       // la mitad de memoria por imagen: va mejor en teles con poca RAM
                .crossfade(false)
                .build()
        )
        setContent { TemaCineMood { Raiz() } }
        abrirEnlace(intent)
    }

    override fun onNewIntent(intent: android.content.Intent) {
        super.onNewIntent(intent)
        abrirEnlace(intent)
    }

    /** cinemood://ficha/tv/1234 (desde «Seguir viendo» de la pantalla de inicio de la tele) */
    private fun abrirEnlace(i: android.content.Intent?) {
        val u = i?.data ?: return
        if (u.scheme == "cinemood" && u.host == "noche" && Sesion.iniciada) { App.menu = null; App.fuentes = null; App.irA(Pestana.INICIO); App.abrir(Pantalla.Noche()); return }
        if (u.scheme == "cinemood" && u.host == "buscar" && Sesion.iniciada) {   // cinemood://buscar/tom hanks
            App.menu = null; App.fuentes = null
            App.ultimaBusqueda = u.pathSegments.joinToString(" "); App.versionBusqueda++
            App.irA(Pestana.BUSCAR); return
        }
        if (u.scheme != "cinemood" || u.host != "ficha") return
        val partes = u.pathSegments
        val tipo = partes.getOrNull(0)?.takeIf { it == "tv" || it == "movie" } ?: return
        val id = partes.getOrNull(1)?.toIntOrNull() ?: return
        if (!Sesion.iniciada) return
        App.menu = null; App.fuentes = null
        App.irA(Pestana.INICIO)
        if (u.getQueryParameter("auto") == "1")   // cinemood://ficha/tv/1396?auto=1&t=2&e=3
            App.autoVer = Triple(id, u.getQueryParameter("t")?.toIntOrNull(), u.getQueryParameter("e")?.toIntOrNull())
        App.ficha(es.cinemood.tv.datos.Titulo(id, tipo, "", null, null, "", 0.0, ""))
    }
}

@Composable
private fun Raiz() {
    var conSesion by remember { mutableStateOf(Sesion.iniciada) }
    val ctx = LocalContext.current
    var ultimoAtras by remember { mutableStateOf(0L) }
    remember { Sesion.alCaducar = { App.ambito.launch { App.limpiarCuenta(); conSesion = false } }; 0 }
    fun atras() {
        if (App.atras()) return
        val ahora = System.currentTimeMillis()
        if (ahora - ultimoAtras < 2200) (ctx as? ComponentActivity)?.finish()
        else { ultimoAtras = ahora; Toast.makeText(ctx, "Pulsa Atrás otra vez para salir de CineMood", Toast.LENGTH_SHORT).show() }
    }
    // Atrás lo gestiona siempre la app (si no, en la tele Compose lo usa antes para mover el foco y los menús no se cierran)
    Box(Modifier.fillMaxSize().background(C.fondo).onPreviewKeyEvent { e ->
        App.huboTecla = true
        if (e.key == Key.Back && conSesion) { if (e.type == KeyEventType.KeyUp) atras(); true } else false
    }) {
        if (!conSesion) {
            PantallaEntrar { App.irA(Pestana.INICIO); conSesion = true }
        } else {
            val guardado = rememberSaveableStateHolder()
            val actual = App.pila.last()
            androidx.compose.runtime.LaunchedEffect(actual) { App.entradaPantalla = System.currentTimeMillis(); App.huboTecla = false }
            // Tus addons se piden al abrir la app: el panel «Ver» ya los tiene al pulsar
            androidx.compose.runtime.LaunchedEffect(Unit) { try { es.cinemood.tv.datos.Fuentes.addons() } catch (e: Exception) { } }
            // ¿Esta cuenta tiene NAS? (solo la administradora)
            androidx.compose.runtime.LaunchedEffect(Unit) { App.conNas = try { es.cinemood.tv.datos.Bd.select("cm_admins", "select=user_id&user_id=eq.${Sesion.uid}").length() > 0 } catch (e: Exception) { false } }
            // ¿Esta cuenta es premium? Toda la app de Android TV es Premium: sin eso no se pasa de aquí.
            androidx.compose.runtime.LaunchedEffect(Unit) { es.cinemood.tv.datos.Premium.comprobar(ctx) }
            // Perfiles dentro de la cuenta (como Netflix): se cargan en cuanto hay sesión, no hace falta esperar a Premium
            androidx.compose.runtime.LaunchedEffect(Unit) { es.cinemood.tv.datos.Perfiles.cargar(ctx) }
            // Tu modelo de gustos se prepara por detrás, ya con el perfil elegido (la primera vez pide las fichas de lo que has puntuado)
            androidx.compose.runtime.LaunchedEffect(es.cinemood.tv.datos.Perfiles.activo) {
                if (es.cinemood.tv.datos.Perfiles.activo != null) try { es.cinemood.tv.datos.Gusto.preparar() } catch (e: Exception) { }
            }
            // Cada pantalla conserva su posición (scroll) aunque se salga y se vuelva a ella
            when {
                !es.cinemood.tv.datos.Premium.listo -> CajaCentrada(Modifier.fillMaxSize()) { Texto("Cargando…", tam = 16, color = C.suave) }
                !es.cinemood.tv.datos.Premium.activo -> PantallaPremiumRequerido(
                    alComprobar = { es.cinemood.tv.datos.Premium.comprobar(ctx, forzar = true) },
                    alCerrarSesion = { Sesion.salir(); CacheDisco.borrarTodo(); App.limpiarCuenta(); conSesion = false },
                )
                !es.cinemood.tv.datos.Perfiles.listo -> CajaCentrada(Modifier.fillMaxSize()) { Texto("Cargando…", tam = 16, color = C.suave) }
                es.cinemood.tv.datos.Perfiles.activo == null -> PantallaSelectorPerfil(
                    perfiles = es.cinemood.tv.datos.Perfiles.lista,
                    puedeAnadir = es.cinemood.tv.datos.Perfiles.lista.size < es.cinemood.tv.datos.Perfiles.MAX,
                    alElegir = { p -> es.cinemood.tv.datos.Perfiles.elegir(ctx, p.id); App.limpiarPerfil(); (ctx as? ComponentActivity)?.recreate() },
                    alCrear = { nombre, color, cara -> es.cinemood.tv.datos.Perfiles.crear(nombre, color, cara).also { err -> if (err == null) es.cinemood.tv.datos.Perfiles.cargar(ctx) } },
                )
                else -> {
                    guardado.SaveableStateProvider(actual.clave) {
                        CompositionLocalProvider(LocalPantalla provides actual.clave) {
                            when (actual) {
                                is Pantalla.Raiz -> when (actual.p) {
                                    Pestana.BUSCAR -> PantallaBuscar()
                                    Pestana.MI_LISTA -> PantallaMiLista()
                                    Pestana.TU -> PantallaTu { Sesion.salir(); CacheDisco.borrarTodo(); App.limpiarCuenta(); conSesion = false }
                                    Pestana.TV_DIRECTO -> PantallaTvDirecto()
                                    else -> PantallaPestana(actual.p)
                                }
                                is Pantalla.Ficha -> PantallaFicha(actual.t)
                                is Pantalla.Categoria -> PantallaCategoria(actual)
                                is Pantalla.Descargas -> PantallaDescargas()
                                is Pantalla.Noche -> es.cinemood.tv.ui.PantallaNoche()
                            }
                        }
                    }
                    App.fuentes?.let { PanelFuentesUI(it) }
                    // Autoactualización: avisa si hay una versión más nueva en GitHub
                    es.cinemood.tv.ui.ActualizarUI()
                }
            }
        }
        App.menu?.let { MenuUI(it) }
        AvisoUI(Modifier.align(Alignment.BottomCenter))
    }
    BackHandler { atras() }
}
