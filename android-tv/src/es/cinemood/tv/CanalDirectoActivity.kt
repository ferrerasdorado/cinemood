@file:OptIn(androidx.tv.material3.ExperimentalTvMaterial3Api::class)

package es.cinemood.tv

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.ui.layout.ContentScale
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.lifecycleScope
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DefaultDataSource
import androidx.media3.datasource.okhttp.OkHttpDataSource
import androidx.media3.exoplayer.DefaultLoadControl
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.mediacodec.MediaCodecSelector
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.exoplayer.trackselection.DefaultTrackSelector
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import es.cinemood.tv.datos.CanalDirecto
import es.cinemood.tv.datos.CanalesDirecto
import es.cinemood.tv.datos.Red
import es.cinemood.tv.ui.Boton
import es.cinemood.tv.ui.C as Col
import es.cinemood.tv.ui.TemaCineMood
import es.cinemood.tv.ui.Texto
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

// CineMood TV · «TV en Directo»: reproductor simple para canales que emiten en abierto.
// A diferencia del reproductor de pelis y series, aquí no hay que buscar fuentes, no hay subtítulos de
// addons, no se puede retroceder ni hay «siguiente capítulo»: es un canal en directo, como en una tele normal.

@androidx.annotation.OptIn(markerClass = [UnstableApi::class])
class CanalDirectoActivity : ComponentActivity() {
    companion object {
        private const val EX_NOMBRE = "nombre"
        private const val EX_URL = "url"
        private const val EX_EMISORA = "emisora"
        private const val EX_LOGO = "logo"
        private const val EX_POS = "pos"

        fun abrir(c: Context, canal: CanalDirecto) {
            val lista = CanalesDirecto.zapping.ifEmpty { listOf(canal) }
            CanalesDirecto.zapping = lista
            c.startActivity(
                Intent(c, CanalDirectoActivity::class.java)
                    .putExtra(EX_URL, canal.url).putExtra(EX_POS, lista.indexOfFirst { it.id == canal.id }.coerceAtLeast(0))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            )
        }
    }

    private lateinit var player: ExoPlayer
    private var lista: List<CanalDirecto> = emptyList()
    private var pos by mutableStateOf(0)
    private val canal get() = lista.getOrNull(pos)
    private var cargando by mutableStateOf(true)
    private var error by mutableStateOf("")
    private var controles by mutableStateOf(true)
    private var ultimaTecla = 0L
    private val frRaiz = FocusRequester()

    override fun onCreate(estado: Bundle?) {
        super.onCreate(estado)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        lista = CanalesDirecto.zapping
        pos = intent.getIntExtra(EX_POS, 0).coerceIn(0, (lista.size - 1).coerceAtLeast(0))
        val url = intent.getStringExtra(EX_URL).orEmpty()
        if (url.isBlank() || lista.isEmpty()) { finish(); return }

        // Misma conexión (OkHttp) que el resto de la app
        val http = OkHttpDataSource.Factory(Red.clienteVideo).setUserAgent("CineMoodTV/3.0 (AndroidTV; Media3)")
        // FFmpeg solo para el AUDIO (el AC-3/DTS de la TDT, si el decodificador de la tele no puede);
        // su decodificador de vídeo es experimental y en algunas teles deja la pantalla en negro.
        val renderers = object : DefaultRenderersFactory(this) {
            override fun buildVideoRenderers(
                context: Context, extensionRendererMode: Int, mediaCodecSelector: MediaCodecSelector, enableDecoderFallback: Boolean,
                eventHandler: android.os.Handler, eventListener: androidx.media3.exoplayer.video.VideoRendererEventListener,
                allowedVideoJoiningTimeMs: Long, out: java.util.ArrayList<androidx.media3.exoplayer.Renderer>,
            ) = super.buildVideoRenderers(context, EXTENSION_RENDERER_MODE_OFF, mediaCodecSelector, enableDecoderFallback, eventHandler, eventListener, allowedVideoJoiningTimeMs, out)
        }
            .setExtensionRendererMode(DefaultRenderersFactory.EXTENSION_RENDERER_MODE_ON)
            .setEnableDecoderFallback(true)
        val pistas = DefaultTrackSelector(this).apply {
            setParameters(buildUponParameters().setPreferredAudioLanguage("es"))
        }
        player = ExoPlayer.Builder(this, renderers)
            .setMediaSourceFactory(DefaultMediaSourceFactory(DefaultDataSource.Factory(this, http)))
            .setTrackSelector(pistas)
            // Directo: poco búfer (no hace falta aguantar minutos como con una peli) y sin «hacia atrás»
            .setLoadControl(DefaultLoadControl.Builder().setBufferDurationsMs(8_000, 30_000, 2_000, 4_000).setBackBuffer(0, false).build())
            .setAudioAttributes(AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MOVIE).build(), true)
            .setHandleAudioBecomingNoisy(true)
            .build()
        player.addListener(object : Player.Listener {
            override fun onPlaybackStateChanged(playbackState: Int) { cargando = playbackState == Player.STATE_BUFFERING }
            override fun onPlayerError(e: PlaybackException) { error = "No se ha podido conectar con ${canal?.nombre.orEmpty()}.\n${e.errorCodeName}" }
        })
        sintonizar(pos)

        onBackPressedDispatcher.addCallback(this, object : androidx.activity.OnBackPressedCallback(true) { override fun handleOnBackPressed() { finish() } })
        setContent { TemaCineMood { Pantalla() } }

        // La información del canal se enseña un momento y se oculta sola
        lifecycleScope.launch {
            while (true) {
                delay(500)
                if (controles && System.currentTimeMillis() - ultimaTecla > 4000) controles = false
            }
        }
    }

    private fun mostrarControles() { controles = true; ultimaTecla = System.currentTimeMillis() }

    /** Cambia al canal de la posición p (con vuelta al principio o al final), como con el mando de la tele */
    private fun sintonizar(p: Int) {
        if (lista.isEmpty()) return
        pos = ((p % lista.size) + lista.size) % lista.size
        error = ""; cargando = true
        player.setMediaItem(MediaItem.fromUri(lista[pos].url))
        player.prepare()
        player.playWhenReady = true
        mostrarControles()
    }

    // Al salir con Home se para (y no se queda sonando de fondo); al volver, sigue en directo
    override fun onStop() { super.onStop(); if (::player.isInitialized) player.pause() }
    override fun onStart() { super.onStart(); if (::player.isInitialized && lista.isNotEmpty()) { player.seekToDefaultPosition(); player.play() } }

    @Composable
    private fun Pantalla() {
        val c = canal ?: return
        val nombre = c.nombre; val emisora = c.emisora; val logo = c.logo
        Box(
            Modifier.fillMaxSize().background(Color.Black).focusRequester(frRaiz).focusable().onPreviewKeyEvent { e ->
                if (e.type != KeyEventType.KeyDown) return@onPreviewKeyEvent false
                when (e.key) {
                    Key.Back -> { finish(); true }
                    Key.DirectionUp, Key.ChannelUp -> { sintonizar(pos - 1); true }
                    Key.DirectionDown, Key.ChannelDown -> { sintonizar(pos + 1); true }
                    else -> { mostrarControles(); true }
                }
            },
        ) {
            AndroidView(
                factory = { c ->
                    PlayerView(c).apply {
                        useController = false
                        resizeMode = AspectRatioFrameLayout.RESIZE_MODE_FIT
                        setShowBuffering(PlayerView.SHOW_BUFFERING_NEVER)
                        player = this@CanalDirectoActivity.player
                    }
                },
                modifier = Modifier.fillMaxSize(),
            )

            AnimatedVisibility(controles, enter = fadeIn(), exit = fadeOut(), modifier = Modifier.align(Alignment.TopStart)) {
                Row(
                    Modifier.padding(40.dp).background(Col.fondo.copy(alpha = 0.88f), RoundedCornerShape(12.dp)).padding(horizontal = 20.dp, vertical = 14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(Modifier.size(width = 96.dp, height = 54.dp).background(Col.superficie2, RoundedCornerShape(8.dp)).padding(8.dp), contentAlignment = Alignment.Center) {
                        when {
                            logo != 0 -> Image(painterResource(logo), nombre, Modifier.fillMaxSize(), contentScale = ContentScale.Fit)
                            c.logoUrl != null -> coil.compose.AsyncImage(c.logoUrl, nombre, Modifier.fillMaxSize(), contentScale = ContentScale.Fit)
                            else -> Texto(nombre.take(3), tam = 14, peso = FontWeight.Bold, color = Col.tinta)
                        }
                    }
                    Spacer(Modifier.width(16.dp))
                    Column {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Texto(nombre, tam = 18, peso = FontWeight.ExtraBold, color = Col.tinta, lineas = 1)
                            Spacer(Modifier.width(10.dp))
                            es.cinemood.tv.ui.EnDirecto(pequeno = true)
                        }
                        Texto(c.ahora?.let { "Ahora: $it" + (c.hasta?.let { h -> "  ·  hasta las $h" } ?: "") } ?: emisora, tam = 13, color = Col.suave, lineas = 1)
                        c.siguiente?.let { Texto("Después: $it", tam = 12, color = Col.suave.copy(alpha = 0.8f), lineas = 1) }
                        if (lista.size > 1) Texto("▲ ▼  cambiar de canal  ·  ${pos + 1} de ${lista.size}", tam = 12, color = Col.suave.copy(alpha = 0.8f), lineas = 1)
                    }
                }
            }
            if (cargando && error.isEmpty()) Texto("Conectando con $nombre…", Modifier.align(Alignment.Center), tam = 16, color = Col.suave)
            if (error.isNotEmpty()) Column(Modifier.align(Alignment.Center).padding(40.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Texto(error, tam = 16, color = Col.acentoTexto, centrado = true)
                Spacer(Modifier.height(16.dp))
                Boton("Volver", { finish() }, principal = true)
            }
        }
        LaunchedEffect(Unit) { delay(60); runCatching { frRaiz.requestFocus() } }
    }

    override fun onDestroy() { player.release(); super.onDestroy() }
}
