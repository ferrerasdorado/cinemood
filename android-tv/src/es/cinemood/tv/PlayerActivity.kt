@file:OptIn(ExperimentalTvMaterial3Api::class)

package es.cinemood.tv

import android.graphics.Bitmap
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.focusGroup
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.nativeKeyCode
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.lifecycleScope
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.TrackSelectionOverride
import androidx.media3.common.Tracks
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DefaultDataSource
import androidx.media3.datasource.okhttp.OkHttpDataSource
import androidx.media3.exoplayer.mediacodec.MediaCodecSelector
import androidx.media3.extractor.DefaultExtractorsFactory
import androidx.media3.extractor.Extractor
import androidx.media3.extractor.ExtractorsFactory
import es.cinemood.tv.datos.Red
import androidx.media3.exoplayer.DefaultLoadControl
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.exoplayer.trackselection.DefaultTrackSelector
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import androidx.tv.material3.Border
import androidx.tv.material3.ClickableSurfaceDefaults
import androidx.tv.material3.ExperimentalTvMaterial3Api
import androidx.tv.material3.Surface
import es.cinemood.tv.datos.Catalogo
import es.cinemood.tv.datos.Fuente
import es.cinemood.tv.datos.Fuentes
import es.cinemood.tv.datos.MiLista
import es.cinemood.tv.datos.Progreso
import es.cinemood.tv.datos.Subtitulo
import es.cinemood.tv.datos.Tmdb
import es.cinemood.tv.ui.App
import es.cinemood.tv.ui.Boton
import es.cinemood.tv.ui.C as Col
import es.cinemood.tv.ui.Contexto
import es.cinemood.tv.ui.Etiqueta
import es.cinemood.tv.ui.Icono
import es.cinemood.tv.ui.Imagen
import es.cinemood.tv.ui.TemaCineMood
import es.cinemood.tv.ui.Texto
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.coroutines.withTimeout
import kotlinx.coroutines.isActive
import java.io.File
import java.nio.charset.Charset

// CineMood TV · Reproductor (Media3 / ExoPlayer) con controles propios.
//  · Si no se elige fuente, busca en tus addons y empieza por la mejor (al instante, en español, más calidad).
//  · Si una fuente no arranca, pasa sola a la siguiente; si se corta a mitad, reintenta en el mismo punto.
//  · Audio con FFmpeg cuando el decodificador de la tele no puede (MP3, AC-3, DTS, TrueHD…).
//  · Panel de audio y subtítulos (los del archivo y los de tus addons), y miniaturas al avanzar o retroceder.
//  · En series, «Siguiente capítulo» en los créditos sin salir del reproductor; lo visto se marca en tu cuenta.

/** Lo que se va a ver: lo deja preparado la app antes de abrir el reproductor */
object Reproduccion {
    var ctx: Contexto? = null
    var elegida: Fuente? = null
    var alternativas: List<Fuente> = emptyList()

    private var ultimaApertura = 0L
    fun abrir(c: android.content.Context, ctx: Contexto, elegida: Fuente? = null, alternativas: List<Fuente> = emptyList()) {
        // Un doble OK (o la repetición de tecla del mando) no abre dos reproductores
        val ahora = System.currentTimeMillis()
        if (ahora - ultimaApertura < 1500) return
        ultimaApertura = ahora
        this.ctx = ctx; this.elegida = elegida; this.alternativas = alternativas
        c.startActivity(android.content.Intent(c, PlayerActivity::class.java))
    }
}

/** Cambio automático de la frecuencia de la tele (pendiente de afinar; ver ajustarFrecuencia) */
private const val CAMBIAR_FRECUENCIA = true

private enum class Fase { BUSCANDO, CARGANDO, VIENDO, ERROR }

@androidx.annotation.OptIn(markerClass = [UnstableApi::class])
class PlayerActivity : ComponentActivity() {
    private lateinit var player: ExoPlayer
    private var ctx by mutableStateOf<Contexto?>(null)
    private var fase by mutableStateOf(Fase.BUSCANDO)
    private var mensaje by mutableStateOf("")
    private var aviso by mutableStateOf("")
    private var candidatos = mutableListOf<Fuente>()
    private var indice by mutableIntStateOf(0)
    private val actual get() = candidatos.getOrNull(indice)
    private var arrancada = false          // esta fuente ya ha llegado a reproducirse
    private var reintentada = false        // ya se reintentó en el mismo punto
    private var listoDesde = 0L            // tras 60 s reproduciendo bien, un nuevo corte vuelve a reintentarse
    private var vigilante: Job? = null

    // Controles
    private var controles by mutableStateOf(false)
    private var ultimaTecla = 0L
    private var posicion by mutableLongStateOf(0L)
    private var duracion by mutableLongStateOf(0L)
    private var reproduciendo by mutableStateOf(false)
    private var panelPistas by mutableStateOf(false)
    private var panelTemporiz by mutableStateOf(false)
    private var tempAlTerminar by mutableStateOf(false)
    private var tempFinMs by mutableStateOf(0L)
    private var tempRestante by mutableStateOf(0L)
    private var versionPistas by mutableIntStateOf(0)

    // Avanzar / retroceder con miniaturas
    private var objetivo by mutableStateOf<Long?>(null)
    private var pulsaciones = 0
    private var ultimaPulsacionSalto = 0L
    private var miniatura by mutableStateOf<Bitmap?>(null)
    private var extractor: MediaMetadataRetriever? = null
    private var extractorUrl = ""

    // Subtítulos de los addons
    private var subsAddons by mutableStateOf<List<Subtitulo>>(emptyList())
    private var subActivo: Subtitulo? = null
    private var subArchivo: Uri? = null
    private var subsAutoHecho = false

    // Siguiente capítulo
    private var siguiente by mutableStateOf<Contexto?>(null)
    private var cuentaAtras by mutableStateOf<Int?>(null)
    private var siguienteDescartado = false
    private var vistoMarcado = false

    // Intro, resumen y créditos (IntroDB)
    private var segmentos by mutableStateOf(es.cinemood.tv.datos.Segmentos.NADA)
    private var salto by mutableStateOf<Pair<String, es.cinemood.tv.datos.Tramo>?>(null)
    private val saltadosSolos = mutableSetOf<String>()
    private var saltarSolo = false
    private var avisoPost by mutableStateOf(false)

    // Velocidad, formato de imagen y lo recordado de la serie
    private var velocidad by mutableStateOf(1f)
    private var pcmPorVelocidad = false
    private var formato by mutableIntStateOf(0)
    private var memoria: es.cinemood.tv.datos.MemoriaPistas? = null
    private var memoriaAplicada = false
    @Volatile private var subTexto = ""
    @Volatile private var subExt = ""
    private var subRetraso by mutableLongStateOf(0L)
    private var trabajoRetraso: Job? = null

    override fun onCreate(estado: Bundle?) {
        super.onCreate(estado)
        val c = Reproduccion.ctx ?: run { finish(); return }
        formato = es.cinemood.tv.datos.Pistas.formato(this).coerceIn(0, 2)
        crearReproductor()
        // Por si en algún momento nada tiene el foco: el Atrás del sistema hace lo mismo que el de la pantalla
        onBackPressedDispatcher.addCallback(this, object : androidx.activity.OnBackPressedCallback(true) { override fun handleOnBackPressed() = atras() })
        setContent { TemaCineMood { Pantalla() } }
        empezar(c, Reproduccion.elegida, Reproduccion.alternativas)
        // Posición, duración y créditos: se mira dos veces por segundo
        lifecycleScope.launch {
            while (true) {
                delay(500)
                if (fase == Fase.VIENDO) {
                    posicion = player.currentPosition.coerceAtLeast(0)
                    duracion = player.duration.takeIf { it != C.TIME_UNSET && it > 0 } ?: 0
                    revisarCreditos()
                    revisarSaltos()
                }
                if (controles && objetivo == null && !panelPistas && reproduciendo && System.currentTimeMillis() - ultimaTecla > 5000) controles = false
                if (tempFinMs > 0L) {
                    tempRestante = tempFinMs - System.currentTimeMillis()
                    if (tempRestante <= 0L) { tempFinMs = 0L; tempRestante = 0L; guardarProgreso(); runCatching { player.pause() }; finish() }
                }
            }
        }
    }

    /** Si el decodificador de audio de la tele falla con un archivo, se pasa a FFmpeg (por software) para el resto */
    private var ffmpegPrimero = false
    private var vista: PlayerView? = null

    private fun crearReproductor() {
        // Misma conexión (OkHttp) que el resto de la app: reutiliza conexiones y aguanta mejor las redes flojas
        val http = OkHttpDataSource.Factory(Red.clienteVideo).setUserAgent("CineMoodTV/3.0 (AndroidTV; Media3)")
        // Dolby Vision: primero el decodificador DV de la tele, si lo tiene
        val selector = MediaCodecSelector { mime, seguro, tunel ->
            val l = MediaCodecSelector.DEFAULT.getDecoderInfos(mime, seguro, tunel)
            if (mime == MimeTypes.VIDEO_DOLBY_VISION) l.sortedByDescending { it.name.contains("dovi", true) || it.name.contains(".dv", true) || it.name.contains("dolby", true) } else l
        }
        // FFmpeg solo para el AUDIO: su decodificador de vídeo es experimental y en el DIGI no dibuja nada (pantalla negra)
        val renderers = object : DefaultRenderersFactory(this) {
            override fun buildVideoRenderers(
                context: android.content.Context, extensionRendererMode: Int, mediaCodecSelector: MediaCodecSelector, enableDecoderFallback: Boolean,
                eventHandler: android.os.Handler, eventListener: androidx.media3.exoplayer.video.VideoRendererEventListener,
                allowedVideoJoiningTimeMs: Long, out: java.util.ArrayList<androidx.media3.exoplayer.Renderer>,
            ) = super.buildVideoRenderers(context, EXTENSION_RENDERER_MODE_OFF, mediaCodecSelector, enableDecoderFallback, eventHandler, eventListener, allowedVideoJoiningTimeMs, out)
        }
            // Normal: decodificadores de la tele (Dolby/DTS salen tal cual a la barra o al receptor) y FFmpeg solo detrás.
            // Si el audio ya falló con este archivo: FFmpeg delante.
            .setExtensionRendererMode(if (ffmpegPrimero) DefaultRenderersFactory.EXTENSION_RENDERER_MODE_PREFER else DefaultRenderersFactory.EXTENSION_RENDERER_MODE_ON)
            .setEnableDecoderFallback(true)
            .setMediaCodecSelector(selector)
        val pistas = DefaultTrackSelector(this).apply {
            setParameters(buildUponParameters().setPreferredAudioLanguage("es").setPreferredTextLanguage("es"))
        }
        // MKV tolerante primero (si una pista está rota se descarta solo esa) y luego los formatos de siempre
        val extractores = ExtractorsFactory { arrayOf<Extractor>(es.cinemood.tv.mkv.MatroskaExtractor()) + DefaultExtractorsFactory().createExtractors() }
        player = ExoPlayer.Builder(this, renderers)
            .setMediaSourceFactory(DefaultMediaSourceFactory(DefaultDataSource.Factory(this, http), extractores))
            .setTrackSelector(pistas)
            // Búfer más amplio (30 a 120 s) para que una red floja no corte; 30 s hacia atrás para retroceder sin recargar
            .setLoadControl(DefaultLoadControl.Builder().setBufferDurationsMs(30_000, 120_000, 2_500, 5_000).setBackBuffer(10_000, true).build())
            .setAudioAttributes(AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MOVIE).build(), true)
            .setHandleAudioBecomingNoisy(true)
            .build()
        player.videoChangeFrameRateStrategy = C.VIDEO_CHANGE_FRAME_RATE_STRATEGY_OFF   // la frecuencia la ajusta ajustarFrecuencia()
        // Muchos MKV no dicen a cuántos fotogramas por segundo van: se calcula con los primeros 48 fotogramas
        player.setVideoFrameMetadataListener { pts, _, _, _ ->
            if (frecuenciaHecha > 0f || cambiandoFrecuencia) return@setVideoFrameMetadataListener
            synchronized(tiempos) {
                if (tiempos.size < 48) tiempos.add(pts)
                if (tiempos.size == 48) {
                    val difs = tiempos.sorted().zipWithNext { a, b -> b - a }.filter { it > 0 }.sorted()
                    val med = difs.getOrNull(difs.size / 2) ?: return@synchronized
                    tiempos.add(-1)   // ya calculado
                    val fps = 1_000_000f / med
                    runOnUiThread { ajustarFrecuencia(redondearFps(fps)) }
                }
            }
        }
        player.addListener(object : Player.Listener {
            override fun onPlaybackStateChanged(s: Int) {
                if (s == Player.STATE_READY && fase == Fase.CARGANDO) { fase = Fase.VIENDO; vigilante?.cancel(); aplicarMemoria(); quizasSubtituloAutomatico(); revisarAudioVelocidad() }
                if (s == Player.STATE_READY) listoDesde = System.currentTimeMillis()
                if (s == Player.STATE_READY) arrancada = true
                if (s == Player.STATE_ENDED) alTerminar()
            }
            override fun onIsPlayingChanged(p: Boolean) {
                reproduciendo = p
                // La pantalla puede apagarse sola en pausa o en un error; reproduciendo, nunca
                if (p) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            }
            override fun onTracksChanged(t: Tracks) {
                // Hay vídeo pero la tele no sabe decodificarlo (p. ej. VC-1 de algunos Blu-ray): solo se oiría. A otra fuente.
                val videos = t.groups.filter { it.type == C.TRACK_TYPE_VIDEO }
                if (videos.isNotEmpty() && videos.none { g -> (0 until g.length).any { g.isTrackSupported(it) } } && fase != Fase.ERROR) {
                    val mime = videos.first().getTrackFormat(0).sampleMimeType.orEmpty().substringAfter('/').uppercase()
                    android.util.Log.w("CineMoodPistas", "vídeo $mime no compatible: se pasa a otra fuente")
                    lifecycleScope.launch { siguienteFuente(player.currentPosition.coerceAtLeast(0), "la tele no puede con el vídeo $mime") }
                    return
                }
                versionPistas++; aplicarMemoria(); quizasSubtituloAutomatico(); revisarAudioVelocidad()
                t.groups.firstOrNull { it.type == C.TRACK_TYPE_VIDEO && it.isSelected }?.let { g ->
                    (0 until g.length).firstOrNull { g.isTrackSelected(it) }?.let { ajustarFrecuencia(g.getTrackFormat(it).frameRate) }
                }
            }
            override fun onPlayerError(e: PlaybackException) { alFallar(e) }
        })
        vista?.player = player
        player.setPlaybackSpeed(velocidad)
    }

    /** El audio falló en la tele: se rehace el reproductor con FFmpeg delante y se sigue en el mismo punto */
    private fun reintentarConFfmpeg(pos: Long) {
        ffmpegPrimero = true
        aviso = "El sonido de este archivo no lo descodifica la tele. Pasando al descodificador de CineMood…"
        player.release()
        crearReproductor()
        lifecycleScope.launch { delay(4000); aviso = "" }
        abrirActual(pos)
    }

    /**
     * La tele cambia a la frecuencia del vídeo (24 Hz para el cine, 25/50 para lo europeo…) si la admite:
     * así los movimientos de cámara no van a saltitos. Se mantiene la misma resolución.
     */
    private var frecuenciaHecha = 0f
    private val tiempos = ArrayList<Long>()
    /** 23,98 / 24 / 25 / 29,97 / 30 / 50 / 59,94 / 60: el valor de cine o tele más cercano al medido */
    private fun redondearFps(f: Float): Float = listOf(23.976f, 24f, 25f, 29.97f, 30f, 50f, 59.94f, 60f).minByOrNull { kotlin.math.abs(it - f) }
        ?.takeIf { kotlin.math.abs(it - f) < 0.6f } ?: f
    /**
     * La tele cambia a la frecuencia exacta del vídeo (23,976 Hz para el cine, 50 para lo europeo…) y así los
     * movimientos de cámara no van a saltitos. En decos como el DIGI (Amlogic) cambiar de modo con el vídeo
     * dibujándose rompe la imagen, así que: pausa → cambio → se espera a que la tele confirme el modo →
     * se vacía el decodificador (seek al mismo punto) → sigue. Solo con frecuencias exactas y una vez por título.
     */
    private var cambiandoFrecuencia = false
    private fun ajustarFrecuencia(fps: Float) {
        if (!CAMBIAR_FRECUENCIA || cambiandoFrecuencia) return
        if (Build.VERSION.SDK_INT < 23 || fps <= 1f || frecuenciaHecha > 0f) return
        val f = listOf(23.976f, 24f, 25f, 29.97f, 30f, 50f, 59.94f, 60f).firstOrNull { kotlin.math.abs(it - fps) < 0.05f } ?: return
        frecuenciaHecha = f
        try {
            @Suppress("DEPRECATION")
            val d = (if (Build.VERSION.SDK_INT >= 30) display else windowManager.defaultDisplay) ?: return
            val actual = d.mode
            val mismos = d.supportedModes.filter { it.physicalWidth == actual.physicalWidth && it.physicalHeight == actual.physicalHeight }
            // Múltiplo exacto (error < 0,1 %): primero el doble si existe para 25/30 (la interfaz va más fluida a 50/60), si no el mismo
            fun exacto(m: android.view.Display.Mode, k: Int) = kotlin.math.abs(m.refreshRate - f * k) / (f * k) < 0.001f
            val preferencia = if (f < 26f && f > 24.5f || kotlin.math.abs(f - 29.97f) < 0.01f || f == 30f) listOf(2, 1) else listOf(1, 2)
            val mejor = preferencia.firstNotNullOfOrNull { k -> mismos.firstOrNull { exacto(it, k) } } ?: return
            if (mejor.modeId == actual.modeId) return
            android.util.Log.i("CineMoodHz", "vídeo ${f} fps → modo ${mejor.modeId} ${mejor.refreshRate} Hz (antes ${actual.refreshRate})")
            cambiandoFrecuencia = true
            val seguia = player.playWhenReady
            player.pause()
            val hz = String.format(java.util.Locale.US, "%.3f", mejor.refreshRate).trimEnd('0').trimEnd('.').replace('.', ',')
            aviso = "Ajustando la tele a $hz Hz para que el vídeo vaya fluido…"
            val dm = getSystemService(DISPLAY_SERVICE) as android.hardware.display.DisplayManager
            var listo = false
            val escucha = object : android.hardware.display.DisplayManager.DisplayListener {
                override fun onDisplayAdded(id: Int) {}
                override fun onDisplayRemoved(id: Int) {}
                override fun onDisplayChanged(id: Int) { if (id == d.displayId && d.mode.modeId == mejor.modeId) listo = true }
            }
            dm.registerDisplayListener(escucha, null)
            window.attributes = window.attributes.also { it.preferredDisplayModeId = mejor.modeId }
            lifecycleScope.launch {
                var t = 0
                while (!listo && t < 50) { delay(100); t++ }   // la tele tarda 1-3 s en cambiar de modo (como mucho 5 s)
                dm.unregisterDisplayListener(escucha)
                delay(400)
                player.seekTo(player.currentPosition)          // vacía el decodificador: nada de imagen vieja tras el cambio
                if (seguia && visible()) player.play()
                cambiandoFrecuencia = false
                aviso = if (listo) "Tele a $hz Hz para este vídeo" else ""
                android.util.Log.i("CineMoodHz", "cambio ${if (listo) "confirmado" else "sin confirmar"} en ${t * 100} ms")
                delay(2500); aviso = ""
            }
        } catch (e: Exception) { cambiandoFrecuencia = false; android.util.Log.w("CineMoodHz", "no se pudo cambiar: $e") }
    }

    // ── Elegir y abrir fuentes ──────────────────────────────────────────
    private fun empezar(c: Contexto, elegida: Fuente?, alternativas: List<Fuente>) {
        // cada título empieza con los de la tele (salvo que la velocidad pida audio descodificado)
        if (ffmpegPrimero && !(pcmPorVelocidad && velocidad != 1f)) { ffmpegPrimero = false; pcmPorVelocidad = false; player.release(); crearReproductor() }
        memoria = es.cinemood.tv.datos.Pistas.de(this, c.t); memoriaAplicada = false; avisoPost = false; subRetraso = 0
        frecuenciaHecha = 0f
        candidatos = mutableListOf(); indice = 0
        ctx = c; siguiente = null; cuentaAtras = null; siguienteDescartado = false; vistoMarcado = false
        subsAddons = emptyList(); subActivo = null; subArchivo = null; subsAutoHecho = false
        controles = false; objetivo = null
        lifecycleScope.launch { calcularSiguiente(c) }
        lifecycleScope.launch { cargarSubtitulos(c) }
        segmentos = es.cinemood.tv.datos.Segmentos.NADA; salto = null; saltadosSolos.clear()
        saltarSolo = es.cinemood.tv.datos.Saltos.automatico(this)
        lifecycleScope.launch { cargarSegmentos(c) }
        if (elegida != null) {
            candidatos = (listOf(elegida) + alternativas.filter { it.sePuedeVer && it.clave != elegida.clave && !es.cinemood.tv.datos.Rotas.es(this, it) }).toMutableList()
            indice = 0; abrirActual((Progreso.preparar(this, c.t, c.temporada, c.episodio) * 1000).let { if (c.desdeCero) 0L else it })
            return
        }
        fase = Fase.BUSCANDO; mensaje = "Buscando la mejor fuente en tus addons…"
        lifecycleScope.launch {
            val lista = try { buscar(c) } catch (e: Exception) { mensaje = e.message ?: "No se pudo buscar."; fase = Fase.ERROR; return@launch }
            if (lista.isEmpty()) { mensaje = "Ninguno de tus addons tiene ahora una fuente que se pueda ver aquí. Prueba con «Fuentes»" + (if (es.cinemood.tv.ui.App.conNas) " o envíalo al NAS." else "."); fase = Fase.ERROR; return@launch }
            candidatos = lista.toMutableList(); indice = 0
            abrirActual((Progreso.preparar(this@PlayerActivity, c.t, c.temporada, c.episodio) * 1000).let { if (c.desdeCero) 0L else it })
        }
    }

    /** Pregunta a todos tus addons a la vez. Empieza en cuanto hay buenas opciones (o a los 7 s con lo que haya) */
    private suspend fun buscar(c: Contexto): List<Fuente> {
        val tipoS = if (c.t.esSerie) "series" else "movie"
        val id = Fuentes.idStremio(Catalogo.imdbDe(c.t.tipo, c.t.id), c.temporada, c.episodio)
        val addons = Fuentes.addons().filter { it.maneja("stream", tipoS, id) }
        if (addons.isEmpty()) throw Exception("No tienes addons de fuentes en tu cuenta. Añádelos en la web (Tú → Mis addons).")
        val todas = java.util.Collections.synchronizedList(mutableListOf<Fuente>())
        var hechos = 0
        val total = addons.size
        val inicio = System.currentTimeMillis()
        withTimeoutOrNull(7_000) {
            coroutineScope {
                val tareas = addons.map { a -> async { try { todas.addAll(Fuentes.deAddon(a, c.t.tipo, id)) } catch (e: Exception) { }; hechos++; mensaje = "Buscando fuentes… ($hechos de $total)" } }
                // Sale antes si ya hay varias que se ven al instante
                while (tareas.any { it.isActive }) {
                    delay(250)
                    val buenas = synchronized(todas) { todas.count { it.sePuedeVer && it.meta.alInstante } }
                    if (buenas >= 3 && System.currentTimeMillis() - inicio > 2500) { tareas.forEach { it.cancel() }; break }
                }
            }
        }
        val rotas = es.cinemood.tv.datos.Rotas.lista(this)
        return Fuentes.ordenarParaReproducir(synchronized(todas) { todas.toList() }.filter { it.sePuedeVer && es.cinemood.tv.datos.Rotas.clave(it) !in rotas }.distinctBy { it.url ?: it.hash }).take(12)
    }

    private fun abrirActual(posMs: Long) {
        val f = actual ?: return
        fase = Fase.CARGANDO
        mensaje = if (indice == 0) "Cargando…" else "Probando otra fuente (${indice + 1} de ${candidatos.size})…"
        arrancada = false; reintentada = false; memoriaAplicada = false
        synchronized(tiempos) { tiempos.clear() }
        frecuenciaHecha = 0f
        vigilante?.cancel()
        // Torrent: primero AllDebrid lo convierte en enlace (solo si ya lo tiene guardado; si no, se pasa a la siguiente)
        if (f.url == null) {
            val c = ctx ?: return
            mensaje = "Preparando en AllDebrid…"
            val i = indice
            vigilante = lifecycleScope.launch {
                val r = runCatching {
                    val abs = if (c.t.esSerie) es.cinemood.tv.datos.Debrid.numeroAbsoluto(c.t, c.temporada, c.episodio) else null
                    withTimeout(25_000) { es.cinemood.tv.datos.Debrid.resolver(f, c.temporada, c.episodio, abs) }
                }
                if (!isActive || indice != i || actual !== f || ctx !== c) return@launch
                r.fold({ u -> candidatos[i] = f.copy(url = u); abrirActual(posMs) },
                    { e -> siguienteFuente(posMs, if (e is kotlinx.coroutines.TimeoutCancellationException) "AllDebrid tarda demasiado" else e.message ?: "AllDebrid ha fallado") })
            }
            return
        }
        player.setMediaItem(mediaItem(f), posMs.coerceAtLeast(0))
        player.prepare(); player.playWhenReady = visible()
        // Si en 30 s no ha empezado, se da por mala
        vigilante = lifecycleScope.launch { delay(30_000); if (fase == Fase.CARGANDO) siguienteFuente(posMs, "tarda demasiado") }
    }

    private fun mediaItem(f: Fuente): MediaItem {
        val url = f.url!!
        val b = MediaItem.Builder().setUri(url)
        val l = url.lowercase()
        if (".m3u8" in l || "format=hls" in l) b.setMimeType(MimeTypes.APPLICATION_M3U8) else if (".mpd" in l) b.setMimeType(MimeTypes.APPLICATION_MPD)
        subArchivo?.let { u ->
            val mime = when (u.path?.substringAfterLast('.')) { "srt" -> MimeTypes.APPLICATION_SUBRIP; "ass" -> MimeTypes.TEXT_SSA; else -> MimeTypes.TEXT_VTT }
            b.setSubtitleConfigurations(listOf(MediaItem.SubtitleConfiguration.Builder(u).setMimeType(mime)
                .setLanguage(subActivo?.idioma ?: "es").setLabel(subActivo?.etiqueta ?: "Subtítulo").setSelectionFlags(C.SELECTION_FLAG_DEFAULT).build()))
        }
        return b.build()
    }

    /** Solo se reproduce si la app está a la vista (no con la tele en otra app tras pulsar Inicio) */
    private fun visible() = lifecycle.currentState.isAtLeast(androidx.lifecycle.Lifecycle.State.STARTED)

    private fun alFallar(e: PlaybackException) {
        val pos = player.currentPosition.coerceAtLeast(0)
        // Falla el descodificador de audio de la tele (p. ej. algunos MP3): misma fuente, con FFmpeg
        val ex = e as? androidx.media3.exoplayer.ExoPlaybackException
        // Falla un subtítulo: se quita solo el subtítulo, la película sigue
        val mimeFallo = ex?.rendererFormat?.sampleMimeType.orEmpty()
        if (ex != null && ex.type == androidx.media3.exoplayer.ExoPlaybackException.TYPE_RENDERER && (mimeFallo.startsWith("text/") || mimeFallo.startsWith("application/x-subrip") || mimeFallo.contains("ttml") || mimeFallo.contains("pgs") || mimeFallo.contains("dvbsubs"))) {
            android.util.Log.w("CineMoodSubs", "Subtítulo no válido ($mimeFallo): se desactiva", e)
            subActivo = null; subArchivo = null
            player.trackSelectionParameters = player.trackSelectionParameters.buildUpon().clearOverridesOfType(C.TRACK_TYPE_TEXT).setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true).build()
            player.setMediaItem(mediaItem(actual!!), pos); player.prepare(); player.playWhenReady = visible()
            aviso = "Ese subtítulo no se puede mostrar. Prueba otro."; lifecycleScope.launch { delay(3500); aviso = "" }
            return
        }
        if (!ffmpegPrimero && ex != null && ex.type == androidx.media3.exoplayer.ExoPlaybackException.TYPE_RENDERER &&
            ex.rendererFormat?.sampleMimeType?.startsWith("audio/") == true) { reintentarConFfmpeg(pos); return }
        if (reintentada && listoDesde > 0 && System.currentTimeMillis() - listoDesde > 60_000) reintentada = false
        if (arrancada && !reintentada) {
            // Se ha cortado a mitad: se reintenta en el mismo punto
            reintentada = true; aviso = "Se ha cortado. Reintentando…"
            lifecycleScope.launch { delay(800); player.setMediaItem(mediaItem(actual!!), pos); player.prepare(); player.playWhenReady = visible(); delay(2500); aviso = "" }
            return
        }
        siguienteFuente(pos, e.errorCodeName)
    }

    private fun siguienteFuente(pos: Long, motivo: String) {
        if (indice + 1 < candidatos.size) {
            indice++
            aviso = "Esa fuente no funciona aquí ($motivo). Probando otra…"
            lifecycleScope.launch { delay(3500); aviso = "" }
            abrirActual(pos)
        } else {
            player.stop()
            fase = Fase.ERROR
            mensaje = "Ninguna fuente ha funcionado en el reproductor de la tele (último error: $motivo). Puedes abrir la última en VLC o elegir otra en «Fuentes»."
        }
    }

    // ── Siguiente capítulo y vistos ─────────────────────────────────────
    private suspend fun calcularSiguiente(c: Contexto) {
        if (!c.t.esSerie || c.temporada == null || c.episodio == null) return
        try {
            val d = Catalogo.detalle(c.t.tipo, c.t.id)
            val temp = d.temporadas.firstOrNull { it.numero == c.temporada }
            val sig = if (temp != null && c.episodio < temp.episodios) Contexto(c.t, c.temporada, c.episodio + 1)
                else d.temporadas.firstOrNull { it.numero > c.temporada }?.let { Contexto(c.t, it.numero, 1) } ?: return
            val nombre = try { Catalogo.episodios(c.t.id, sig.temporada!!).firstOrNull { it.numero == sig.episodio }?.nombre.orEmpty() } catch (e: Exception) { "" }
            if (ctx == c) siguiente = sig.copy(nombreEpisodio = nombre)
        } catch (e: Exception) { }
    }

    private suspend fun cargarSegmentos(c: Contexto) {
        if (!c.t.esSerie || c.temporada == null || c.episodio == null) return
        val s = withTimeoutOrNull(10_000) {
            try { es.cinemood.tv.datos.Saltos.de(Catalogo.imdbDe(c.t.tipo, c.t.id), c.temporada, c.episodio) } catch (e: Exception) { null }
        } ?: return
        if (ctx == c) segmentos = s
    }

    /** Créditos de IntroDB, si son creíbles (en la segunda mitad y antes del final) */
    private fun inicioCreditos(): Long? {
        val cr = segmentos.creditos ?: return null
        return cr.ini.takeIf { duracion > 0 && it > duracion / 2 && it < duracion - 5_000 }
    }

    /** Escena tras los créditos (IntroDB), si es creíble */
    private fun escenaPost(): es.cinemood.tv.datos.Tramo? =
        segmentos.postCreditos?.takeIf { duracion > 0 && it.ini > duracion / 2 && it.ini < duracion }

    /** Dentro de la intro o el resumen: botón «Omitir» (o salto directo si está activado) */
    private fun revisarSaltos() {
        val s = segmentos
        val t = listOfNotNull(s.resumen?.let { "Omitir resumen" to it }, s.intro?.let { "Omitir intro" to it })
            .firstOrNull { posicion in it.second && (duracion <= 0 || it.second.ini < duracion) }
        if (t == null) { salto = null; return }
        if (saltarSolo && t.first !in saltadosSolos && objetivo == null) {
            saltadosSolos += t.first
            omitir(t.second, if (t.first == "Omitir intro") "Intro omitida" else "Resumen omitido")
            return
        }
        salto = t
    }

    private fun omitir(tramo: es.cinemood.tv.datos.Tramo, texto: String? = null) {
        val fin = if (duracion > 0) minOf(tramo.fin, duracion - 1_000) else tramo.fin
        if (fin == Long.MAX_VALUE) return
        player.seekTo(fin); posicion = fin; salto = null
        if (texto != null) { aviso = texto; lifecycleScope.launch { delay(2500); if (aviso == texto) aviso = "" } }
    }

    /** En los créditos (los de IntroDB o, si no hay, los últimos 45 s) aparece «Siguiente capítulo» con cuenta atrás */
    private fun revisarCreditos() {
        if (duracion <= 0) return
        val queda = duracion - posicion
        val creditos = inicioCreditos()
        if (!vistoMarcado && (posicion >= duracion * 0.92 || (creditos != null && posicion >= creditos))) marcarVisto()
        val post = escenaPost()
        avisoPost = post != null && creditos != null && posicion >= creditos && posicion < post.ini
        val sig = siguiente ?: return
        if (siguienteDescartado || cuentaAtras != null) return
        val enCreditos = when {
            post != null -> posicion >= minOf(post.fin, duracion - 15_000) && queda > 0   // primero la escena; luego, el siguiente
            creditos != null -> posicion >= creditos && queda > 0
            else -> queda in 1..45_000
        }
        if (enCreditos && duracion > 10 * 60_000) {
            cuentaAtras = 15
            lifecycleScope.launch {
                while ((cuentaAtras ?: 0) > 0) {
                    delay(1000)
                    val n = cuentaAtras ?: return@launch
                    if (player.isPlaying) cuentaAtras = n - 1   // en pausa (o fuera de la app) no cuenta
                }
                if (cuentaAtras == 0) irASiguiente(sig)
            }
        }
    }

    private fun marcarVisto() {
        val c = ctx ?: return
        vistoMarcado = true
        App.ambito.launch {
            try {
                if (c.t.esSerie && c.temporada != null && c.episodio != null) {
                    val tot = try { Catalogo.detalle("tv", c.t.id).temporadas.associate { it.numero to it.episodios } } catch (e: Exception) { emptyMap() }
                    MiLista.marcarEpisodios(c.t, c.temporada, listOf(c.episodio), true, tot)
                } else MiLista.ponerVisto(c.t, true)
                App.versionLista++
            } catch (e: Exception) { }
        }
    }

    private fun alTerminar() {
        guardarProgreso()
        if (!vistoMarcado) marcarVisto()
        val sig = siguiente
        if (tempAlTerminar) { finish(); return }
        if (sig != null && !siguienteDescartado) irASiguiente(sig) else finish()
    }

    private fun irASiguiente(sig: Contexto) {
        guardarProgreso()
        cuentaAtras = null
        player.stop()
        empezar(sig, null, emptyList())
    }

    // ── Subtítulos ──────────────────────────────────────────────────────
    private suspend fun cargarSubtitulos(c: Contexto) {
        val l = withTimeoutOrNull(15_000) {
            try { Fuentes.subtitulos(c.t.tipo, Fuentes.idStremio(Catalogo.imdbDe(c.t.tipo, c.t.id), c.temporada, c.episodio)) } catch (e: Exception) { emptyList() }
        } ?: emptyList()
        if (ctx == c) { subsAddons = l; if (memoriaAplicada) subExternoRecordado(); quizasSubtituloAutomatico() }
    }

    private fun esEspanol(l: String?) = l != null && Regex("^(es|spa|esp|es-.*)$|spanish|español|castellano", RegexOption.IGNORE_CASE).containsMatchIn(l)

    /** Audio que no está en español: si el archivo no trae subtítulos en español, se pone el primero de tus addons */
    private fun quizasSubtituloAutomatico() {
        val f = actual ?: return
        if (memoria?.sub != null) return   // en esta serie ya elegiste tú
        if (subsAutoHecho || subActivo != null || f.meta.es || f.meta.multi || fase != Fase.VIENDO) return
        if (player.currentTracks.groups.any { it.type == C.TRACK_TYPE_TEXT && it.length > 0 && esEspanol(it.getTrackFormat(0).language) }) { subsAutoHecho = true; return }
        val s = subsAddons.firstOrNull { esEspanol(it.idioma) } ?: return
        subsAutoHecho = true
        ponerSubtitulo(s, "Subtítulos en español activados", manual = false)
    }

    private fun ponerSubtitulo(s: Subtitulo, avisoOk: String = "Subtítulo activado", manual: Boolean = true) {
        aviso = "Cargando subtítulo…"
        lifecycleScope.launch {
            val archivo = withContext(Dispatchers.IO) {
                try {
                    val bytes = Red.clienteVideo.newCall(okhttp3.Request.Builder().url(s.url).header("User-Agent", "CineMoodTV/3.0").build()).execute().use { r ->
                        if (!r.isSuccessful) throw Exception("HTTP ${r.code}")
                        val cuerpo = r.body ?: throw Exception("vacío")
                        if (cuerpo.contentLength() > 5_000_000) throw Exception("demasiado grande")
                        cuerpo.bytes().also { if (it.size > 5_000_000) throw Exception("demasiado grande") }
                    }
                    var txt = String(bytes, Charsets.UTF_8)
                    if ('�' in txt) txt = String(bytes, Charset.forName("windows-1252"))
                    txt = txt.replace("﻿", "").replace("\r\n", "\n").replace("\r", "\n").trim()
                    // SRT y WebVTT los lee el propio reproductor; ASS/SSA también. Se guarda con su extensión real.
                    val ext = when {
                        txt.startsWith("WEBVTT") -> "vtt"
                        txt.contains("[Script Info]") -> "ass"
                        Regex("\\d{1,2}:\\d{2}:\\d{2}[,.]\\d{1,3}\\s*-->").containsMatchIn(txt) -> "srt"
                        else -> throw Exception("formato no reconocido")
                    }
                    subTexto = txt; subExt = ext
                    File(cacheDir, "cm_sub_${System.currentTimeMillis()}.$ext").apply { writeText(txt) }
                } catch (e: Exception) { android.util.Log.w("CineMoodSubs", "No se pudo cargar ${s.url}: $e"); null }
            }
            if (archivo == null) { aviso = "No se ha podido cargar ese subtítulo. Prueba otro."; delay(3000); aviso = ""; return@launch }
            subActivo = s; subArchivo = Uri.fromFile(archivo); subRetraso = 0
            if (manual) recordar { it.copy(sub = es.cinemood.tv.datos.Pistas.norm(s.idioma) ?: return@recordar it, externo = true) }
            val pos = player.currentPosition; val jugando = player.playWhenReady
            player.trackSelectionParameters = player.trackSelectionParameters.buildUpon().clearOverridesOfType(C.TRACK_TYPE_TEXT).setTrackTypeDisabled(C.TRACK_TYPE_TEXT, false).setPreferredTextLanguage(s.idioma).build()
            player.setMediaItem(mediaItem(actual!!), pos); player.prepare(); player.playWhenReady = jugando
            aviso = avisoOk; delay(2500); aviso = ""
        }
    }

    private fun quitarSubtitulos() {
        recordar { it.copy(sub = "off", externo = false) }
        player.trackSelectionParameters = player.trackSelectionParameters.buildUpon().setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true).build()
        if (subArchivo != null) {
            subActivo = null; subArchivo = null
            val pos = player.currentPosition; val jugando = player.playWhenReady
            player.setMediaItem(mediaItem(actual!!), pos); player.prepare(); player.playWhenReady = jugando
        }
    }

    private fun elegirPista(g: Tracks.Group) {
        es.cinemood.tv.datos.Pistas.norm(g.getTrackFormat(0).language)?.let { l ->
            recordar { if (g.type == C.TRACK_TYPE_AUDIO) it.copy(audio = l) else it.copy(sub = l, externo = false) }
        }
        val b = player.trackSelectionParameters.buildUpon().setOverrideForType(TrackSelectionOverride(g.mediaTrackGroup, 0))
        if (g.type == C.TRACK_TYPE_TEXT) {
            b.setTrackTypeDisabled(C.TRACK_TYPE_TEXT, false)
            if (subArchivo != null) { subActivo = null; subArchivo = null; val pos = player.currentPosition; player.trackSelectionParameters = b.build(); player.setMediaItem(mediaItem(actual!!), pos); player.prepare(); return }
        }
        player.trackSelectionParameters = b.build()
    }

    // ── Lo recordado de la serie: audio y subtítulos ────────────────────
    private fun recordar(cambio: (es.cinemood.tv.datos.MemoriaPistas) -> es.cinemood.tv.datos.MemoriaPistas) {
        val c = ctx ?: return
        es.cinemood.tv.datos.Pistas.guardar(this, c.t, cambio)
        memoria = es.cinemood.tv.datos.Pistas.de(this, c.t)
    }

    /** Al empezar cada archivo: el audio y los subtítulos que elegiste en esta serie */
    private fun aplicarMemoria() {
        val m = memoria ?: return
        if (memoriaAplicada || fase != Fase.VIENDO) return
        val grupos = player.currentTracks.groups
        if (grupos.isEmpty()) return
        memoriaAplicada = true
        fun idiomaDe(g: Tracks.Group) = es.cinemood.tv.datos.Pistas.norm(g.getTrackFormat(0).language)
        val b = player.trackSelectionParameters.buildUpon()
        var cambia = false
        m.audio?.let { a ->
            grupos.firstOrNull { it.type == C.TRACK_TYPE_AUDIO && it.length > 0 && idiomaDe(it) == a }?.let { g ->
                if (!g.isSelected) { b.setOverrideForType(TrackSelectionOverride(g.mediaTrackGroup, 0)); cambia = true }
            }
        }
        when {
            m.sub == "off" -> { if (subArchivo == null) { b.setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true); cambia = true } }
            m.sub != null && !m.externo -> grupos.firstOrNull { it.type == C.TRACK_TYPE_TEXT && it.length > 0 && idiomaDe(it) == m.sub }?.let { g ->
                if (!g.isSelected) { b.setTrackTypeDisabled(C.TRACK_TYPE_TEXT, false).setOverrideForType(TrackSelectionOverride(g.mediaTrackGroup, 0)); cambia = true }
            }
            m.sub != null -> subExternoRecordado()
        }
        if (cambia) player.trackSelectionParameters = b.build()
    }

    private fun subExternoRecordado() {
        val m = memoria ?: return
        if (!m.externo || m.sub == null || m.sub == "off" || subActivo != null) return
        val s = subsAddons.firstOrNull { es.cinemood.tv.datos.Pistas.norm(it.idioma) == m.sub } ?: return
        subsAutoHecho = true
        ponerSubtitulo(s, "Subtítulos: " + idioma(s.idioma), manual = false)
    }

    // ── Sincronía del subtítulo externo (se reescribe el archivo con los tiempos movidos) ──
    private fun ajustarRetraso(delta: Long) {
        if (subArchivo == null || subTexto.isEmpty()) return
        subRetraso += delta
        trabajoRetraso?.cancel()
        trabajoRetraso = lifecycleScope.launch {
            delay(1200)   // se espera a que dejes de pulsar: cada cambio recarga el vídeo
            val ms = subRetraso; val ext = subExt; val txt = subTexto
            val f = withContext(Dispatchers.IO) { File(cacheDir, "cm_sub_${System.currentTimeMillis()}.$ext").apply { writeText(desplazar(txt, ext, ms)) } }
            subArchivo = Uri.fromFile(f)
            val pos = player.currentPosition; val jugando = player.playWhenReady
            player.setMediaItem(mediaItem(actual!!), pos); player.prepare(); player.playWhenReady = jugando
        }
    }

    private fun desplazar(txt: String, ext: String, ms: Long): String {
        if (ms == 0L) return txt
        val L = java.util.Locale.ROOT
        fun hora(t: Long, sep: Char, cent: Boolean): String {
            val v = t.coerceAtLeast(0); val h = v / 3_600_000; val m = v / 60_000 % 60; val s = v / 1000 % 60; val r = v % 1000
            return if (cent) String.format(L, "%d:%02d:%02d.%02d", h, m, s, r / 10) else String.format(L, "%02d:%02d:%02d%c%03d", h, m, s, sep, r)
        }
        return if (ext == "ass") {
            val re = Regex("(\\d+):(\\d{2}):(\\d{2})\\.(\\d{2})")
            txt.lines().joinToString("\n") { l ->
                if (!l.startsWith("Dialogue:")) l else { var n = 0; re.replace(l) { m ->
                    if (n++ >= 2) m.value else { val (h, mi, se, cs) = m.destructured; hora(h.toLong() * 3_600_000 + mi.toLong() * 60_000 + se.toLong() * 1000 + cs.toLong() * 10 + ms, '.', true) }
                } }
            }
        } else {
            val re = Regex("(?:(\\d{1,2}):)?(\\d{2}):(\\d{2})([,.])(\\d{3})")
            txt.lines().joinToString("\n") { l ->
                if ("-->" !in l) l else re.replace(l) { m ->
                    val (h, mi, se, sep, r) = m.destructured
                    hora((h.toLongOrNull() ?: 0) * 3_600_000 + mi.toLong() * 60_000 + se.toLong() * 1000 + r.toLong() + ms, sep[0], false)
                }
            }
        }
    }

    // ── Velocidad y formato de imagen ───────────────────────────────────
    private val AUDIO_DIRECTO = setOf(MimeTypes.AUDIO_AC3, MimeTypes.AUDIO_E_AC3, MimeTypes.AUDIO_E_AC3_JOC, MimeTypes.AUDIO_AC4,
        MimeTypes.AUDIO_DTS, MimeTypes.AUDIO_DTS_HD, MimeTypes.AUDIO_DTS_EXPRESS, MimeTypes.AUDIO_TRUEHD)
    private fun audioDirecto() = player.currentTracks.groups.any { g ->
        g.type == C.TRACK_TYPE_AUDIO && g.isSelected && (0 until g.length).any { g.isTrackSelected(it) && g.getTrackFormat(it).sampleMimeType in AUDIO_DIRECTO }
    }

    private fun ponerVelocidad(v: Float) {
        velocidad = v
        player.setPlaybackSpeed(v)
        revisarAudioVelocidad()
    }

    /** Dolby/DTS van tal cual a la barra o al receptor y así no se pueden acelerar: a otra velocidad se descodifican aquí */
    private fun revisarAudioVelocidad() {
        if (fase != Fase.VIENDO) return
        val pcm = when {
            velocidad != 1f && !ffmpegPrimero && audioDirecto() -> true
            velocidad == 1f && pcmPorVelocidad && ffmpegPrimero -> false
            else -> return
        }
        val pos = player.currentPosition
        ffmpegPrimero = pcm; pcmPorVelocidad = pcm
        player.release(); crearReproductor(); abrirActual(pos)
    }

    private val MODOS_IMAGEN = intArrayOf(AspectRatioFrameLayout.RESIZE_MODE_FIT, AspectRatioFrameLayout.RESIZE_MODE_ZOOM, AspectRatioFrameLayout.RESIZE_MODE_FILL)
    private fun ponerFormato(f: Int) {
        formato = f
        vista?.resizeMode = MODOS_IMAGEN[f]
        es.cinemood.tv.datos.Pistas.ponerFormato(this, f)
    }

    // ── Avanzar / retroceder con miniaturas ─────────────────────────────
    private fun saltar(adelante: Boolean) {
        val ahora = System.currentTimeMillis()
        pulsaciones = if (ahora - ultimaPulsacionSalto < 700) pulsaciones + 1 else 0
        ultimaPulsacionSalto = ahora
        val paso = when { pulsaciones > 12 -> 120_000L; pulsaciones > 6 -> 60_000L; pulsaciones > 2 -> 30_000L; else -> 10_000L }
        val base = objetivo ?: player.currentPosition
        val tope = if (duracion > 0) duracion - 1000 else Long.MAX_VALUE
        objetivo = (base + if (adelante) paso else -paso).coerceIn(0, tope)
        if (player.isPlaying) player.pause()
        controles = true
    }

    private fun confirmarSalto() {
        objetivo?.let { player.seekTo(it) }
        objetivo = null; miniatura = null; player.play()
    }

    private val candadoMiniaturas = kotlinx.coroutines.sync.Mutex()
    private suspend fun cargarMiniatura(ms: Long) {
        val f = actual ?: return
        val url = f.url ?: return
        if (f.meta.calidad >= 2160) return   // en 4K, sacar fotogramas competiría con el propio vídeo por el descodificador
        val bmp = candadoMiniaturas.withLock { withContext(Dispatchers.IO) {
            try {
                if (extractorUrl != url) { extractor?.release(); extractor = MediaMetadataRetriever().apply { setDataSource(url, HashMap()) }; extractorUrl = url }
                val r = extractor!!
                if (Build.VERSION.SDK_INT >= 27) r.getScaledFrameAtTime(ms * 1000, MediaMetadataRetriever.OPTION_CLOSEST_SYNC, 384, 216)
                else r.getFrameAtTime(ms * 1000, MediaMetadataRetriever.OPTION_CLOSEST_SYNC)
            } catch (e: Exception) { null }
        } }
        if (objetivo == ms) miniatura = bmp
    }

    // ── Teclas del mando ────────────────────────────────────────────────
    private fun tecla(k: Key, abajo: Boolean, code: Int): Boolean {
        ultimaTecla = System.currentTimeMillis()
        if (!abajo) return k == Key.Back
        if (k == Key.Back) return false   // se gestiona al soltar
        if (fase != Fase.VIENDO || panelPistas || panelTemporiz) return false
        when (code) {
            android.view.KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> { if (player.isPlaying) player.pause() else player.play(); controles = true; return true }
            android.view.KeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> { saltar(true); return true }
            android.view.KeyEvent.KEYCODE_MEDIA_REWIND -> { saltar(false); return true }
        }
        if (cuentaAtras != null) return false
        val sa = salto
        if (sa != null && !controles && objetivo == null && (k == Key.DirectionCenter || k == Key.Enter)) { omitir(sa.second); return true }
        val po = escenaPost()
        if (avisoPost && po != null && !controles && objetivo == null && (k == Key.DirectionCenter || k == Key.Enter)) { player.seekTo(po.ini); avisoPost = false; return true }
        if (objetivo != null) {
            when (k) {
                Key.DirectionRight -> { saltar(true); return true }
                Key.DirectionLeft -> { saltar(false); return true }
                Key.DirectionCenter, Key.Enter -> { confirmarSalto(); return true }
                else -> return true
            }
        }
        if (!controles) {
            when (k) {
                Key.DirectionCenter, Key.Enter -> { if (player.isPlaying) player.pause() else player.play(); controles = true; return true }
                Key.DirectionLeft -> { saltar(false); return true }
                Key.DirectionRight -> { saltar(true); return true }
                Key.DirectionUp, Key.DirectionDown -> { controles = true; return true }
                else -> {}
            }
        }
        return false
    }

    private fun atras() {
        when {
            panelTemporiz -> panelTemporiz = false
            panelPistas -> panelPistas = false
            objetivo != null -> { objetivo = null; miniatura = null; player.play() }
            cuentaAtras != null -> { cuentaAtras = null; siguienteDescartado = true }
            controles && fase == Fase.VIENDO -> controles = false
            else -> { guardarProgreso(); finish() }
        }
    }

    // ── Pantalla ────────────────────────────────────────────────────────
    private val frRaiz = FocusRequester()

    @Composable
    private fun Pantalla() {
        // La pantalla entera recibe el foco: si no, las teclas del mando se las queda la tele (sale el volumen)
        LaunchedEffect(controles, panelPistas, panelTemporiz, cuentaAtras, fase) {
            if (!controles && !panelPistas && !panelTemporiz && cuentaAtras == null && fase != Fase.ERROR) { delay(50); runCatching { frRaiz.requestFocus() } }
        }
        Box(
            Modifier.fillMaxSize().background(Color.Black).focusRequester(frRaiz).focusable().onPreviewKeyEvent { e ->
                val abajo = e.type == KeyEventType.KeyDown
                if (e.key == Key.Back) { if (e.type == KeyEventType.KeyUp) atras(); true }
                else tecla(e.key, abajo, e.key.nativeKeyCode)
            },
        ) {
            AndroidView(factory = { c ->
                PlayerView(c).apply {
                    vista = this
                    useController = false
                    resizeMode = MODOS_IMAGEN[formato]
                    setShowBuffering(PlayerView.SHOW_BUFFERING_NEVER)
                    player = this@PlayerActivity.player
                }
            }, modifier = Modifier.fillMaxSize())

            val c = ctx
            if (fase != Fase.VIENDO && c != null) {
                // Fondo de la ficha mientras se busca o carga
                Box(Modifier.fillMaxSize()) {
                    Imagen(Tmdb.img(c.t.fondo, "w1280"), Modifier.fillMaxSize())
                    Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.72f)))
                    Column(Modifier.align(Alignment.CenterStart).padding(start = 80.dp).fillMaxWidth(0.6f)) {
                        Texto(c.t.nombre, tam = 44, peso = FontWeight.ExtraBold, serif = true, color = Col.tinta, lineas = 2)
                        if (c.etiqueta.isNotEmpty()) Texto(c.etiqueta + if (c.nombreEpisodio.isNotEmpty()) " · ${c.nombreEpisodio}" else "", tam = 20, color = Col.suave)
                        Spacer(Modifier.height(24.dp))
                        Texto(mensaje, tam = 18, color = if (fase == Fase.ERROR) Col.acentoTexto else Col.tinta, lineas = 4)
                        // La fuente elegida, con sus etiquetas (como en el panel «Fuentes»)
                        val f = actual
                        if (f != null && fase == Fase.CARGANDO) {
                            Spacer(Modifier.height(16.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                if (f.meta.alInstante) Etiqueta("⚡ Al instante", Col.verde, Col.verdeSuave)
                                if (f.meta.cam) Etiqueta("CAM", androidx.compose.ui.graphics.Color.White, Col.acento)
                                if (f.meta.calidad > 0) Etiqueta(if (f.meta.calidad >= 2160) "4K" else "${f.meta.calidad}p", Col.tinta, Col.superficie3)
                                if (f.meta.dv) Etiqueta("Dolby Vision") else if (f.meta.hdr) Etiqueta("HDR")
                                if (f.meta.idioma.isNotEmpty()) Etiqueta(f.meta.idioma, if (f.meta.es) Col.acentoTexto else Col.suave, if (f.meta.es) Col.acentoSuave else Col.superficie2)
                                if (f.meta.tamano > 0) Etiqueta(Fuentes.bytes(f.meta.tamano))
                            }
                            Spacer(Modifier.height(8.dp))
                            Texto(f.torrent, tam = 15, color = Col.suave, lineas = 1)
                            Texto(f.origen + if (candidatos.size > 1) "  ·  ${candidatos.size - indice - 1} más de reserva por si falla" else "", tam = 13, color = Col.tenue, lineas = 1)
                        }
                        if (fase == Fase.ERROR) {
                            Spacer(Modifier.height(22.dp))
                            val fr = remember { FocusRequester() }
                            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                Boton("Volver", { finish() }, Modifier.focusRequester(fr), principal = true)
                                actual?.url?.let { u -> Boton("Abrir en VLC", { Externo.abrirEnVLC(this@PlayerActivity, u, c.t.nombre); finish() }) }
                            }
                            LaunchedEffect(Unit) { delay(80); runCatching { fr.requestFocus() } }
                        }
                    }
                }
            }

            AnimatedVisibility(controles && fase == Fase.VIENDO, enter = fadeIn(), exit = fadeOut()) { Controles() }
            objetivo?.let { ms -> Salto(ms) }
            if (panelPistas) PanelPistas()
            if (panelTemporiz) PanelTemporizador()
            cuentaAtras?.let { n -> siguiente?.let { s -> TarjetaSiguiente(s, n) } }
            if (avisoPost && salto == null && !controles && objetivo == null && cuentaAtras == null && !panelPistas && !panelTemporiz && fase == Fase.VIENDO)
                Row(Modifier.align(Alignment.BottomEnd).padding(48.dp).background(Color.White, RoundedCornerShape(8.dp)).padding(horizontal = 24.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icono("🎬", tam = 18, color = Color.Black); Spacer(Modifier.width(10.dp))
                    Texto("Escena tras los créditos", tam = 18, peso = FontWeight.Bold, color = Color.Black)
                }
            salto?.let { (texto, _) ->
                if (!controles && objetivo == null && cuentaAtras == null && !panelPistas && !panelTemporiz && fase == Fase.VIENDO)
                    Row(Modifier.align(Alignment.BottomEnd).padding(48.dp).background(Color.White, RoundedCornerShape(8.dp)).padding(horizontal = 24.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icono("⏭", tam = 18, color = Color.Black); Spacer(Modifier.width(10.dp))
                        Texto(texto, tam = 18, peso = FontWeight.Bold, color = Color.Black)
                    }
            }
            if (aviso.isNotEmpty()) Texto(aviso, Modifier.align(Alignment.TopCenter).padding(top = 30.dp)
                .background(Col.superficie3.copy(alpha = 0.95f), RoundedCornerShape(10.dp)).padding(horizontal = 22.dp, vertical = 12.dp), tam = 16, color = Col.tinta)
            if (fase == Fase.CARGANDO || fase == Fase.BUSCANDO) Spinner(Modifier.align(Alignment.BottomEnd).padding(40.dp))
        }
    }

    @Composable
    private fun Spinner(modifier: Modifier) {
        var paso by remember { mutableIntStateOf(0) }
        LaunchedEffect(Unit) { while (true) { delay(350); paso = (paso + 1) % 4 } }
        Texto("●".repeat(paso + 1).padEnd(4, '○'), modifier, tam = 18, color = Col.acentoTexto)
    }

    private fun tiempo(ms: Long): String {
        val s = ms / 1000; val h = s / 3600; val m = s % 3600 / 60; val ss = s % 60
        return if (h > 0) String.format("%d:%02d:%02d", h, m, ss) else String.format("%d:%02d", m, ss)
    }

    @Composable
    private fun Controles() {
        val c = ctx ?: return
        val f = actual
        val frPrimero = remember { FocusRequester() }
        Box(Modifier.fillMaxSize()) {
            Box(Modifier.fillMaxWidth().height(160.dp).background(Brush.verticalGradient(listOf(Color.Black.copy(alpha = 0.8f), Color.Transparent))))
            Column(Modifier.padding(start = 48.dp, top = 30.dp)) {
                Texto(c.t.nombre + if (c.etiqueta.isNotEmpty()) " · ${c.etiqueta}" else "", tam = 26, peso = FontWeight.ExtraBold, serif = true, color = Col.tinta, lineas = 1)
                Texto(listOf(c.nombreEpisodio, f?.meta?.idioma.orEmpty(), f?.let { if (it.meta.calidad >= 2160) "4K" else if (it.meta.calidad > 0) "${it.meta.calidad}p" else "" }.orEmpty(), f?.origen.orEmpty())
                    .filter { it.isNotEmpty() }.joinToString("  ·  "), tam = 15, color = Col.suave, lineas = 1)
            }
            Column(Modifier.align(Alignment.BottomCenter).fillMaxWidth().background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.85f)))).padding(horizontal = 48.dp, vertical = 28.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icono(if (reproduciendo) "▶" else "❚❚", tam = 20, color = Col.tinta)
                    Spacer(Modifier.width(16.dp))
                    Texto(tiempo(posicion), tam = 16, color = Col.tinta)
                    Spacer(Modifier.width(14.dp))
                    Box(Modifier.weight(1f).height(6.dp).background(Color.White.copy(alpha = 0.25f), RoundedCornerShape(3.dp))) {
                        Box(Modifier.fillMaxWidth(if (duracion > 0) (posicion.toFloat() / duracion).coerceIn(0f, 1f) else 0f).fillMaxHeight().background(Col.acento, RoundedCornerShape(3.dp)))
                    }
                    Spacer(Modifier.width(14.dp))
                    Texto(tiempo(duracion), tam = 16, color = Col.tinta)
                }
                Spacer(Modifier.height(18.dp))
                Row(Modifier.focusGroup(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Boton(if (reproduciendo) "Pausa" else "Seguir", { if (player.isPlaying) player.pause() else player.play() }, Modifier.focusRequester(frPrimero), icono = if (reproduciendo) "❚❚" else "▶", pequeno = true)
                    salto?.let { (texto, tramo) -> Boton(texto, { omitir(tramo) }, icono = "⏭", pequeno = true) }
                    Boton("Audio y subtítulos", { panelPistas = true }, icono = "💬", pequeno = true)
                    if (indice + 1 < candidatos.size) Boton("Otra fuente", { siguienteFuente(player.currentPosition, "cambio a mano") }, icono = "⇄", pequeno = true)
                    siguiente?.let { s -> Boton("Siguiente capítulo", { irASiguiente(s) }, icono = "⏭", pequeno = true) }
                    f?.url?.let { u -> Boton("VLC", { guardarProgreso(); player.pause(); Externo.abrirEnVLC(this@PlayerActivity, u, c.t.nombre) }, icono = "🟠", pequeno = true) }
                    Boton(tempEtiqueta(), { panelTemporiz = true }, icono = "🌙", pequeno = true)
                }
            }
        }
        LaunchedEffect(panelPistas, panelTemporiz, cuentaAtras) { if (!panelPistas && !panelTemporiz && cuentaAtras == null) { delay(60); runCatching { frPrimero.requestFocus() } } }
    }

    @Composable
    private fun Salto(ms: Long) {
        LaunchedEffect(ms) { delay(220); cargarMiniatura(ms) }
        LaunchedEffect(ms) { delay(4000); if (objetivo == ms) confirmarSalto() }   // si no se pulsa nada, salta solo
        Box(Modifier.fillMaxSize()) {
            Column(Modifier.align(Alignment.BottomCenter).padding(bottom = 150.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Box(Modifier.size(384.dp, 216.dp).background(Col.superficie, RoundedCornerShape(10.dp)).border(2.dp, Col.tinta, RoundedCornerShape(10.dp)), contentAlignment = Alignment.Center) {
                    val b = miniatura
                    if (b != null) Image(b.asImageBitmap(), null, Modifier.fillMaxSize())
                    else Texto("…", tam = 30, color = Col.suave)
                }
                Spacer(Modifier.height(12.dp))
                val dif = (ms - player.currentPosition) / 1000
                Texto(tiempo(ms) + "   (" + (if (dif >= 0) "+" else "−") + tiempo(kotlin.math.abs(dif) * 1000) + ")", Modifier.background(Color.Black.copy(alpha = 0.7f), RoundedCornerShape(6.dp)).padding(horizontal = 14.dp, vertical = 6.dp), tam = 20, peso = FontWeight.Bold, color = Col.tinta)
            }
        }
    }

    private fun tempEtiqueta(): String = when {
        tempAlTerminar -> "Apagar: al terminar"
        tempFinMs > 0L -> "Apagar: " + tiempo(tempRestante.coerceAtLeast(0))
        else -> "Temporizador"
    }

    private fun ponerTemporizador(min: Int, alTerminar: Boolean) {
        tempAlTerminar = alTerminar
        tempFinMs = if (min > 0) System.currentTimeMillis() + min * 60_000L else 0L
        tempRestante = tempFinMs - System.currentTimeMillis()
        panelTemporiz = false
    }

    @Composable
    private fun PanelTemporizador() {
        val fr = remember { FocusRequester() }
        val activo = tempAlTerminar || tempFinMs > 0L
        Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.5f))) {
            Column(
                Modifier.align(Alignment.CenterEnd).fillMaxHeight().width(520.dp).background(Col.superficie).padding(horizontal = 26.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Spacer(Modifier.height(30.dp))
                Texto("Temporizador de apagado", tam = 22, peso = FontWeight.ExtraBold, titulo = true, color = Col.tinta)
                Spacer(Modifier.height(10.dp))
                OpcionPista("Desactivado", !activo, Modifier.focusRequester(fr)) { ponerTemporizador(0, false) }
                OpcionPista("Al terminar el capítulo", tempAlTerminar) { ponerTemporizador(0, true) }
                OpcionPista("En 15 minutos", !tempAlTerminar && tempFinMs > 0L && tempRestante in 1..(16*60_000L)) { ponerTemporizador(15, false) }
                OpcionPista("En 30 minutos", false) { ponerTemporizador(30, false) }
                OpcionPista("En 45 minutos", false) { ponerTemporizador(45, false) }
                OpcionPista("En 60 minutos", false) { ponerTemporizador(60, false) }
            }
        }
        LaunchedEffect(Unit) { delay(80); runCatching { fr.requestFocus() } }
    }

    @Composable
    private fun PanelPistas() {
        val v = versionPistas   // se repinta cuando cambian las pistas
        val grupos = remember(v) { player.currentTracks.groups.toList() }
        val audio = grupos.filter { it.type == C.TRACK_TYPE_AUDIO && it.length > 0 }
        val texto = grupos.filter { it.type == C.TRACK_TYPE_TEXT && it.length > 0 }
        val subsOff = player.trackSelectionParameters.disabledTrackTypes.contains(C.TRACK_TYPE_TEXT) || (texto.none { it.isSelected } && subActivo == null)
        val fr = remember { FocusRequester() }
        Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.5f))) {
            LazyColumn(
                Modifier.align(Alignment.CenterEnd).fillMaxHeight().width(520.dp).background(Col.superficie).padding(horizontal = 26.dp),
                contentPadding = PaddingValues(vertical = 30.dp), verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                item { Texto("Audio", tam = 22, peso = FontWeight.ExtraBold, titulo = true, color = Col.tinta) }
                if (audio.isEmpty()) item { Texto("Una sola pista", tam = 14, color = Col.suave) }
                items(audio.size) { i ->
                    val g = audio[i]; val fmt = g.getTrackFormat(0)
                    val nombre = listOfNotNull(idioma(fmt.language), fmt.label, canales(fmt.channelCount), fmt.sampleMimeType?.substringAfter('/')?.uppercase()).distinct().joinToString(" · ")
                    OpcionPista(nombre.ifEmpty { "Pista ${i + 1}" }, g.isSelected, if (i == 0) Modifier.focusRequester(fr) else Modifier) { elegirPista(g) }
                }
                item { Spacer(Modifier.height(12.dp)); Texto("Subtítulos", tam = 22, peso = FontWeight.ExtraBold, titulo = true, color = Col.tinta) }
                item { OpcionPista("Sin subtítulos", subsOff, if (audio.isEmpty()) Modifier.focusRequester(fr) else Modifier) { quitarSubtitulos() } }
                items(texto.size) { i ->
                    val g = texto[i]; val fmt = g.getTrackFormat(0)
                    OpcionPista(listOfNotNull(idioma(fmt.language), fmt.label).distinct().joinToString(" · ").ifEmpty { "Subtítulo ${i + 1}" } + "  (del archivo)", g.isSelected && subActivo == null) { elegirPista(g) }
                }
                if (subsAddons.isNotEmpty()) item { Spacer(Modifier.height(6.dp)); Texto("De tus addons", tam = 15, peso = FontWeight.Bold, color = Col.suave) }
                items(subsAddons, key = { it.url }) { s -> OpcionPista(idioma(s.idioma) + " · " + s.etiqueta.substringAfter(" · ", ""), subActivo?.url == s.url) { ponerSubtitulo(s) } }
                if (subArchivo != null) {
                    item { Spacer(Modifier.height(6.dp)); Texto("Sincronía del subtítulo", tam = 15, peso = FontWeight.Bold, color = Col.suave) }
                    item {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OpcionCorta("−0,5 s", false, Modifier.weight(1f)) { ajustarRetraso(-500) }
                            OpcionCorta((if (subRetraso > 0) "+" else "") + String.format(java.util.Locale("es", "ES"), "%.1f s", subRetraso / 1000f), subRetraso == 0L, Modifier.weight(1f)) { ajustarRetraso(-subRetraso) }
                            OpcionCorta("+0,5 s", false, Modifier.weight(1f)) { ajustarRetraso(500) }
                        }
                    }
                }
                item { Spacer(Modifier.height(12.dp)); Texto("Velocidad", tam = 22, peso = FontWeight.ExtraBold, titulo = true, color = Col.tinta) }
                item {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf(0.75f, 1f, 1.25f, 1.5f, 2f).forEach { v ->
                            OpcionCorta(String.format(java.util.Locale("es", "ES"), if (v * 100 % 10 == 0f) "%.1fx" else "%.2fx", v).replace(",0x", "x"), velocidad == v, Modifier.weight(1f)) { ponerVelocidad(v) }
                        }
                    }
                }
                item { Spacer(Modifier.height(12.dp)); Texto("Imagen", tam = 22, peso = FontWeight.ExtraBold, titulo = true, color = Col.tinta) }
                item {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("Original", "Ampliar", "Estirar").forEachIndexed { i, n -> OpcionCorta(n, formato == i, Modifier.weight(1f)) { ponerFormato(i) } }
                    }
                }
            }
        }
        LaunchedEffect(Unit) { delay(80); runCatching { fr.requestFocus() } }
    }

    @Composable
    private fun OpcionCorta(texto: String, elegida: Boolean, modifier: Modifier = Modifier, alPulsar: () -> Unit) {
        val forma = RoundedCornerShape(8.dp)
        Surface(onClick = alPulsar, modifier = modifier, shape = ClickableSurfaceDefaults.shape(forma),
            colors = ClickableSurfaceDefaults.colors(containerColor = if (elegida) Col.verdeSuave else Col.superficie2, contentColor = if (elegida) Col.verde else Col.tinta, focusedContainerColor = Col.tinta, focusedContentColor = Col.fondo),
            border = ClickableSurfaceDefaults.border(focusedBorder = Border(BorderStroke(2.dp, Color.White), shape = forma)),
            scale = ClickableSurfaceDefaults.scale(focusedScale = 1.04f)) {
            Box(Modifier.fillMaxWidth().padding(vertical = 12.dp), contentAlignment = Alignment.Center) { Texto(texto, tam = 15, peso = FontWeight.Bold, lineas = 1) }
        }
    }

    @Composable
    private fun OpcionPista(texto: String, elegida: Boolean, modifier: Modifier = Modifier, alPulsar: () -> Unit) {
        val forma = RoundedCornerShape(8.dp)
        Surface(onClick = alPulsar, modifier = modifier.fillMaxWidth(), shape = ClickableSurfaceDefaults.shape(forma),
            colors = ClickableSurfaceDefaults.colors(containerColor = if (elegida) Col.verdeSuave else Col.superficie2, contentColor = if (elegida) Col.verde else Col.tinta, focusedContainerColor = Col.tinta, focusedContentColor = Col.fondo),
            border = ClickableSurfaceDefaults.border(focusedBorder = Border(BorderStroke(2.dp, Color.White), shape = forma)),
            scale = ClickableSurfaceDefaults.scale(focusedScale = 1.02f)) {
            Row(Modifier.padding(horizontal = 16.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                Texto(if (elegida) "✓" else " ", tam = 16, peso = FontWeight.Bold); Spacer(Modifier.width(12.dp))
                Texto(texto, tam = 16, peso = FontWeight.Medium, lineas = 1)
            }
        }
    }

    private fun idioma(c: String?): String {
        if (c.isNullOrBlank() || c == "und") return "Desconocido"
        val m = mapOf("spa" to "es", "eng" to "en", "fre" to "fr", "fra" to "fr", "ger" to "de", "deu" to "de", "ita" to "it", "por" to "pt", "pob" to "pt", "jpn" to "ja")
        return try { java.util.Locale.forLanguageTag(m[c] ?: c).getDisplayLanguage(java.util.Locale("es")).replaceFirstChar { it.uppercase() }.ifEmpty { c } } catch (e: Exception) { c }
    }
    private fun canales(n: Int) = when (n) { 1 -> "Mono"; 2 -> "Estéreo"; 6 -> "5.1"; 8 -> "7.1"; else -> if (n > 0) "$n canales" else null }

    @Composable
    private fun TarjetaSiguiente(s: Contexto, n: Int) {
        val fr = remember { FocusRequester() }
        Box(Modifier.fillMaxSize()) {
            Column(Modifier.align(Alignment.BottomEnd).padding(48.dp).width(420.dp).background(Col.superficie.copy(alpha = 0.96f), RoundedCornerShape(12.dp))
                .border(1.dp, Col.linea, RoundedCornerShape(12.dp)).padding(22.dp)) {
                Texto("Siguiente capítulo en $n s", tam = 14, color = Col.acentoTexto, peso = FontWeight.Bold)
                Texto(s.etiqueta + if (s.nombreEpisodio.isNotEmpty()) " · ${s.nombreEpisodio}" else "", tam = 18, peso = FontWeight.Bold, color = Col.tinta, lineas = 2)
                Spacer(Modifier.height(14.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Boton("Ver ahora", { irASiguiente(s) }, Modifier.focusRequester(fr), icono = "⏭", principal = true, pequeno = true)
                    Boton("Seguir viendo los créditos", { cuentaAtras = null; siguienteDescartado = true }, pequeno = true)
                }
            }
        }
        LaunchedEffect(Unit) { delay(60); runCatching { fr.requestFocus() } }
    }

    // ── Progreso ────────────────────────────────────────────────────────
    private fun guardarProgreso() {
        val c = ctx ?: return
        if (fase != Fase.VIENDO) return
        val dur = player.duration.takeIf { it != C.TIME_UNSET && it > 0 } ?: 0
        Progreso.guardar(this, Progreso.clave(c.t, c.temporada, c.episodio), player.currentPosition / 1000, dur / 1000)
        App.versionLista++
    }

    override fun onStop() {
        vigilante?.cancel()
        if (cuentaAtras != null) { cuentaAtras = null; siguienteDescartado = true }
        guardarProgreso()
        if (::player.isInitialized) player.pause()
        super.onStop()
    }

    override fun onDestroy() {
        vigilante?.cancel()
        val r = extractor; extractor = null
        if (r != null) Thread { try { r.release() } catch (e: Exception) { } }.start()   // liberar puede tardar: fuera del hilo principal
        if (::player.isInitialized) player.release()
        cacheDir.listFiles { f -> f.name.startsWith("cm_sub_") }?.forEach { it.delete() }
        super.onDestroy()
    }
}
