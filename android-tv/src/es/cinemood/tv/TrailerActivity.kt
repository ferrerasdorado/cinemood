package es.cinemood.tv

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView

/**
 * CineMood TV · Tráiler a pantalla completa dentro de la app (como en la web), sin saltar a YouTube.
 * Es el mismo vídeo de YouTube, pero en un navegador interno sin sus botones. Con el mando:
 * OK o ⏯ pausa y sigue · ◀ ▶ diez segundos atrás o adelante · Atrás vuelve a la ficha.
 * Si en 15 s no arranca (vídeo que no deja insertarse, por ejemplo), se abre en la app de YouTube como antes.
 */
class TrailerActivity : Activity() {
    companion object {
        fun abrir(ctx: Context, clave: String, titulo: String?) {
            ctx.startActivity(Intent(ctx, TrailerActivity::class.java).putExtra("clave", clave).putExtra("titulo", titulo ?: "")
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        }
    }

    private lateinit var web: WebView
    private lateinit var capa: LinearLayout
    private lateinit var estado: TextView
    private val principal = Handler(Looper.getMainLooper())
    private var empezado = false
    private var clave = ""
    private val ocultarCapa = Runnable { capa.animate().alpha(0f).setDuration(400).start() }

    // Quita lo de YouTube (título, botones, logo, «Más vídeos»…) y deja solo el vídeo
    private val limpiar = "(function(){if(document.getElementById('cm-limpio'))return;var s=document.createElement('style');s.id='cm-limpio';" +
        "s.textContent='.ytp-chrome-top,.ytp-chrome-bottom,.ytp-gradient-top,.ytp-gradient-bottom,.ytp-pause-overlay,.ytp-watermark,.ytp-youtube-button,.ytp-title,.ytp-large-play-button,.ytp-spinner,.ytp-ce-element,.ytp-cards-teaser,.ytp-paid-content-overlay,.ytp-impression-link,.ytp-show-cards-title,.ytp-cued-thumbnail-overlay,.ytp-contextmenu,.ytp-endscreen-content,.ytp-overlay,.ytp-tooltip,.branding-img{display:none!important}" +
        "html,body,#player,.html5-video-player,.html5-video-container{width:100%!important;height:100%!important;background:#000!important;overflow:hidden!important}" +
        "video{object-fit:contain!important;width:100%!important;height:100%!important;left:0!important;top:0!important}';" +
        "(document.head||document.documentElement).appendChild(s);})();"

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        clave = intent.getStringExtra("clave").orEmpty()
        val titulo = intent.getStringExtra("titulo").orEmpty()
        if (clave.isBlank()) { finish(); return }

        web = WebView(this).apply {
            setBackgroundColor(Color.BLACK)
            alpha = 0f   // oculto hasta que el vídeo corre: así no se ven los botones de YouTube mientras carga
            isFocusable = false; isFocusableInTouchMode = false
            isVerticalScrollBarEnabled = false; isHorizontalScrollBarEnabled = false
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            webChromeClient = WebChromeClient()
            webViewClient = object : WebViewClient() {
                override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean { aYouTube(); return true }
                override fun onPageFinished(view: WebView, url: String) { vigilar(0) }
            }
        }
        val raiz = FrameLayout(this).apply {
            setBackgroundColor(Color.BLACK)
            descendantFocusability = ViewGroup.FOCUS_BLOCK_DESCENDANTS   // el mando lo maneja esta pantalla, no el navegador
            addView(web, FrameLayout.LayoutParams(-1, -1))
        }
        // Título y ayuda del mando, arriba; se ocultan solos
        estado = TextView(this).apply { setTextColor(0xFFCFCDC8.toInt()); textSize = 15f; text = "Cargando el tráiler…" }
        capa = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(56, 40, 56, 60)
            background = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(0xCC000000.toInt(), 0x00000000))
            addView(TextView(this@TrailerActivity).apply {
                text = "🎬  " + (if (titulo.isBlank()) "Tráiler" else "Tráiler · $titulo")
                setTextColor(Color.WHITE); textSize = 24f; typeface = Typeface.DEFAULT_BOLD
            })
            addView(estado)
        }
        raiz.addView(capa, FrameLayout.LayoutParams(-1, -2, Gravity.TOP))
        setContentView(raiz)
        web.loadUrl("https://www.youtube-nocookie.com/embed/$clave?autoplay=1&controls=0&disablekb=1&fs=0&iv_load_policy=3&modestbranding=1&playsinline=1&rel=0&hl=es&cc_lang_pref=es&origin=https://ferrerasdorado.github.io",
            mapOf("Referer" to "https://ferrerasdorado.github.io/"))
        // Si no arranca en 15 s, a la app de YouTube (como antes)
        principal.postDelayed({ if (!empezado && !isFinishing) aYouTube() }, 15_000)
    }

    /** Comprueba que el vídeo corre (con sonido) antes de dar por buena la carga */
    private fun vigilar(n: Int) {
        if (isFinishing || empezado || n > 40) return
        web.evaluateJavascript(limpiar + "(function(){var v=document.querySelector('video');if(!v)return 'no';v.muted=false;v.volume=1;if(v.paused)v.play();return (v.paused||v.currentTime<0.2)?'no':'si';})()") { r ->
            if (r?.contains("si") == true) {
                empezado = true
                web.animate().alpha(1f).setDuration(500).start()
                estado.text = "OK pausa  ·  ◀ ▶ 10 s  ·  Atrás para volver"
                principal.postDelayed(ocultarCapa, 3500)
                vigilarFin()
            } else principal.postDelayed({ vigilar(n + 1) }, 350)
        }
    }

    /** Al acabar el tráiler se vuelve solo a la ficha */
    private fun vigilarFin() {
        if (isFinishing) return
        web.evaluateJavascript("(function(){var v=document.querySelector('video');return v&&v.ended?'fin':'';})()") { r ->
            if (r?.contains("fin") == true) finish() else principal.postDelayed({ vigilarFin() }, 1000)
        }
    }

    private fun mostrarCapa(texto: String? = null) {
        if (texto != null) estado.text = texto
        principal.removeCallbacks(ocultarCapa)
        capa.animate().alpha(1f).setDuration(150).start()
        principal.postDelayed(ocultarCapa, 2500)
    }

    private fun js(codigo: String) = web.evaluateJavascript("(function(){var v=document.querySelector('video');if(!v)return '';$codigo})()", null)

    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        when (keyCode) {
            KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE, KeyEvent.KEYCODE_SPACE -> {
                web.evaluateJavascript("(function(){var v=document.querySelector('video');if(!v)return '';if(v.paused){v.play();return 'play';}v.pause();return 'pausa';})()") { r ->
                    mostrarCapa(if (r?.contains("pausa") == true) "⏸ En pausa · OK para seguir" else "▶ Reproduciendo")
                }
                return true
            }
            KeyEvent.KEYCODE_MEDIA_PLAY -> { js("v.play();"); mostrarCapa("▶ Reproduciendo"); return true }
            KeyEvent.KEYCODE_MEDIA_PAUSE -> { js("v.pause();"); mostrarCapa("⏸ En pausa"); return true }
            KeyEvent.KEYCODE_DPAD_RIGHT, KeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> { js("v.currentTime=Math.min(v.duration||1e9,v.currentTime+10);"); mostrarCapa("⏩ +10 s"); return true }
            KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_MEDIA_REWIND -> { js("v.currentTime=Math.max(0,v.currentTime-10);"); mostrarCapa("⏪ −10 s"); return true }
            KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.KEYCODE_INFO -> { mostrarCapa(); return true }
        }
        return super.onKeyDown(keyCode, event)
    }

    private fun aYouTube() {
        if (isFinishing) return
        Externo.abrirTrailerEnYouTube(this, clave)
        finish()
    }

    override fun onPause() { super.onPause(); if (::web.isInitialized) js("v.pause();") }

    override fun onDestroy() {
        principal.removeCallbacksAndMessages(null)
        if (::web.isInitialized) { web.stopLoading(); web.loadUrl("about:blank"); (web.parent as? ViewGroup)?.removeView(web); web.destroy() }
        super.onDestroy()
    }
}
