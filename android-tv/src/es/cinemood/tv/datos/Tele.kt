package es.cinemood.tv.datos

import android.app.Activity
import android.app.Application
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.Log
import es.cinemood.tv.MainActivity
import es.cinemood.tv.ui.App
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import org.json.JSONObject

/**
 * «Ver en la tele»: mientras CineMood está en pantalla, la tele escucha en un canal en tiempo real de Supabase
 * (Realtime, protocolo Phoenix sobre WebSocket) propio de tu cuenta. Avisa de que está encendida (presencia)
 * para que el móvil enseñe el botón, y cuando el móvil pide abrir algo, abre su ficha y le confirma.
 */
object Tele {
    private const val TAG = "CineMoodTele"
    private val ambito = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val principal = Handler(Looper.getMainLooper())
    private lateinit var app: Context
    private var visibles = 0
    private var ws: WebSocket? = null
    private var tema = ""
    private var ref = 0
    private var reintento = 0L
    private var activa = false

    private val latido = object : Runnable {
        override fun run() {
            ws?.send(msg("phoenix", "heartbeat", JSONObject()))
            principal.postDelayed(this, 25_000)
        }
    }
    private val reconectar = Runnable { conectar() }

    /** Se llama una vez al arrancar: conecta cuando alguna pantalla de CineMood está visible y se desconecta al salir */
    fun iniciar(a: Application) {
        if (::app.isInitialized) return
        app = a
        a.registerActivityLifecycleCallbacks(object : Application.ActivityLifecycleCallbacks {
            override fun onActivityStarted(x: Activity) { if (visibles++ == 0) { activa = true; conectar() } }
            override fun onActivityStopped(x: Activity) { if (--visibles == 0) { activa = false; desconectar() } }
            override fun onActivityCreated(x: Activity, b: Bundle?) {}
            override fun onActivityResumed(x: Activity) {}
            override fun onActivityPaused(x: Activity) {}
            override fun onActivitySaveInstanceState(x: Activity, b: Bundle) {}
            override fun onActivityDestroyed(x: Activity) {}
        })
    }

    private var refUnion = ""
    private fun msg(topic: String, event: String, payload: JSONObject): String {
        val r = (++ref).toString()
        if (event == "phx_join") refUnion = r
        return JSONObject().put("topic", topic).put("event", event).put("payload", payload).put("ref", r)
            .apply { if (topic != "phoenix") put("join_ref", refUnion) }.toString()
    }

    private fun conectar() {
        principal.removeCallbacks(reconectar)
        if (!activa || ws != null) return
        if (!Sesion.iniciada) { principal.postDelayed(reconectar, 5_000); return }   // aún sin entrar: se mira cada 5 s
        ambito.launch {
            val token = runCatching { Sesion.token() }.getOrNull() ?: return@launch programarReintento()
            principal.post {
                if (!activa || ws != null) return@post
                tema = "realtime:cinemood-tele-${Sesion.uid}"
                val url = SUPABASE_URL.replace("https://", "wss://") + "/realtime/v1/websocket?apikey=$SUPABASE_KEY&vsn=1.0.0"
                ws = Red.cliente.newWebSocket(Request.Builder().url(url).build(), Oyente(token))
            }
        }
    }

    private fun desconectar() {
        principal.removeCallbacks(latido); principal.removeCallbacks(reconectar)
        ws?.close(1000, null); ws = null
    }

    private fun programarReintento() {
        principal.post {
            ws = null; principal.removeCallbacks(latido)
            if (!activa) return@post
            reintento = (if (reintento == 0L) 2_000L else reintento * 2).coerceAtMost(60_000L)
            principal.postDelayed(reconectar, reintento)
        }
    }

    private class Oyente(private val token: String) : WebSocketListener() {
        override fun onOpen(s: WebSocket, r: Response) {
            val config = JSONObject()
                .put("broadcast", JSONObject().put("self", false).put("ack", false))
                .put("presence", JSONObject().put("key", "tele"))
                .put("private", false)
            s.send(msg(tema, "phx_join", JSONObject().put("config", config).put("access_token", token)))
            principal.post { principal.removeCallbacks(latido); principal.postDelayed(latido, 25_000) }
        }

        override fun onMessage(s: WebSocket, texto: String) {
            val m = runCatching { JSONObject(texto) }.getOrNull() ?: return
            val ev = m.optString("event"); val p = m.optJSONObject("payload") ?: JSONObject()
            when {
                ev == "phx_reply" && m.optString("topic") == tema && m.optString("ref") == refUnion && p.optString("status") == "ok" -> {
                    reintento = 0L
                    // «Estoy encendida»: el móvil lo ve y enseña «Ver en la tele»
                    s.send(msg(tema, "presence", JSONObject().put("type", "presence").put("event", "track")
                        .put("payload", JSONObject().put("modelo", Build.MODEL ?: "Android TV"))))
                }
                ev == "phx_reply" && p.optString("status") == "error" -> { Log.w(TAG, "canal rechazado: $p"); s.close(1000, null) }
                ev == "phx_error" || ev == "phx_close" -> s.close(1000, null)
                ev == "broadcast" -> {
                    if (p.optString("event") != "abrir") return
                    val d = p.optJSONObject("payload") ?: return
                    val tipo = d.optString("tipo").takeIf { it == "movie" || it == "tv" } ?: return
                    val id = d.optInt("id", 0).takeIf { it > 0 } ?: return
                    val titulo = d.optString("titulo").take(200)
                    val ver = d.optString("accion") == "ver"
                    val t = d.optInt("temporada", 0).takeIf { it > 0 }; val e = d.optInt("episodio", 0).takeIf { it > 0 }
                    principal.post { abrir(tipo, id, titulo, ver, t, e) }
                    s.send(msg(tema, "broadcast", JSONObject().put("type", "broadcast").put("event", "abierto")
                        .put("payload", JSONObject().put("titulo", titulo))))
                }
            }
        }

        override fun onClosed(s: WebSocket, code: Int, reason: String) { if (ws === s) programarReintento() }
        override fun onFailure(s: WebSocket, t: Throwable, r: Response?) { Log.w(TAG, "sin conexión: ${t.message}"); if (ws === s) programarReintento() }
    }

    /** Abre la ficha (también si estabas en el reproductor: se cierra y vuelve a CineMood) */
    private fun abrir(tipo: String, id: Int, titulo: String, ver: Boolean, t: Int?, e: Int?) {
        App.avisar((if (ver) "📱 Reproduciendo desde el móvil: " else "📱 Desde el móvil: ") + titulo.ifBlank { "…" })   // se quita solo a los pocos segundos
        val extra = if (ver) "?auto=1" + (if (t != null && e != null) "&t=$t&e=$e" else "") else ""
        val i = Intent(app, MainActivity::class.java)
            .setData(Uri.parse("cinemood://ficha/$tipo/$id$extra"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        runCatching { app.startActivity(i) }
    }
}
