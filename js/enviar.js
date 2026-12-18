// CineMood · Enviar a la tele desde el navegador: AirPlay (Safari) y Chromecast (Chrome).
// No sustituye a la app de Android TV (que reproduce MKV/DTS y todo); es un atajo para
// teles SIN la app. Chromecast solo admite formatos limpios (mp4/HLS/WebM/DASH): el propio
// Chromecast descarga el vídeo él solo, así que con MKV o fuentes con cabeceras especiales
// no se puede, y se avisa (igual que ya se hace con VLC).
(function(){
  var castCargando = false;

  // Lo llama el SDK de Google al cargarse (solo en navegadores compatibles)
  window.__onGCastApiAvailable = function(disponible){
    if(!disponible || !window.cast || !window.chrome || !chrome.cast) return;
    try{
      cast.framework.CastContext.getInstance().setOptions({
        receiverApplicationId: chrome.cast.media.DEFAULT_MEDIA_RECEIVER_APP_ID,
        autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED
      });
      window.__cmCastListo = true;
      _enviarActualizarBotones();
    }catch(e){}
  };

  function esChromium(){ return /Chrome|CriOS/.test(navigator.userAgent) && !/Edg|OPR|SamsungBrowser/.test(navigator.userAgent); }

  function cargarCastSDK(){
    if(window.__cmCastListo || castCargando || !esChromium()) return;
    castCargando = true;
    var s = document.createElement('script');
    s.src = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1';
    s.async = true;
    s.onerror = function(){ castCargando = false; };
    document.head.appendChild(s);
  }

  function mime(ext){
    return ({mp4:'video/mp4', m4v:'video/mp4', mov:'video/mp4', webm:'video/webm',
      m3u8:'application/x-mpegURL', mpd:'application/dash+xml'})[(ext||'').toLowerCase()] || 'video/mp4';
  }

  // ¿Esta fuente se puede enviar a Chromecast? (formato limpio y sin cabeceras especiales)
  function castable(env){
    if(!env || !env.src) return {ok:false, motivo:'No hay nada reproduciéndose ahora mismo.'};
    if(env.headers && Object.keys(env.headers).length) return {ok:false, motivo:'Esta fuente necesita cabeceras especiales: no se puede enviar a Chromecast.'};
    var ext = (env.ext||'').toLowerCase();
    if(['mp4','m4v','mov','webm','m3u8','mpd',''].indexOf(ext) === -1)
      return {ok:false, motivo:'Formato ' + ext.toUpperCase() + ': Chromecast no lo admite. Prueba una fuente ⚡ de debrid, o usa la app de Android TV.'};
    return {ok:true};
  }

  // Guarda la fuente que se está viendo para poder enviarla; lo llama el reproductor al abrir una fuente en el navegador.
  window._enviarPreparar = function(s, ext, ctx){
    window._cmEnv = {
      src: window._visorSrcActual,
      ext: ext,
      headers: (s && s.reqHeaders) || null,
      subs: (s && Array.isArray(s.subtitles)) ? s.subtitles : [],
      titulo: (ctx && ctx.titulo) || 'CineMood',
      progKey: null
    };
    try{ window._cmEnv.progKey = _progKey(ctx); }catch(e){}
    cargarCastSDK();
    _enviarActualizarBotones();
  };
  window._enviarLimpiar = function(){ window._cmEnv = null; _enviarActualizarBotones(); };

  function _enviarActualizarBotones(){
    var v = document.getElementById('visor-video');
    var bAir = document.getElementById('visor-airplay-btn');
    var bCast = document.getElementById('visor-cast-btn');
    if(bAir) bAir.hidden = !(v && typeof v.webkitShowPlaybackTargetPicker === 'function');
    if(bCast) bCast.hidden = !window.__cmCastListo;
  }
  window._enviarActualizarBotones = _enviarActualizarBotones;

  // Aviso corto dentro del visor (abajo), se desvanece solo
  function aviso(txt){
    var cont = document.getElementById('visor'); if(!cont) return;
    var t = document.getElementById('visor-env-msg');
    if(!t){ t = document.createElement('div'); t.id = 'visor-env-msg'; t.className = 'visor-env-msg'; t.setAttribute('role','status'); cont.appendChild(t); }
    t.textContent = txt; t.classList.add('visible');
    clearTimeout(window._envMsgT);
    window._envMsgT = setTimeout(function(){ t.classList.remove('visible'); }, 5200);
  }

  window._airplayVisor = function(){
    var v = document.getElementById('visor-video');
    if(v && v.webkitShowPlaybackTargetPicker){ try{ v.webkitShowPlaybackTargetPicker(); }catch(e){ aviso('No se pudo abrir AirPlay.'); } }
    else aviso('AirPlay solo está disponible en Safari (iPhone, iPad o Mac).');
  };

  window._castVisor = function(){
    var env = window._cmEnv, chk = castable(env);
    if(!chk.ok){ aviso(chk.motivo); return; }
    if(!window.__cmCastListo){ aviso('Chromecast solo está disponible en Chrome.'); return; }
    var ctxCast = cast.framework.CastContext.getInstance();
    ctxCast.requestSession().then(function(){
      var session = ctxCast.getCurrentSession(); if(!session) return;
      var info = new chrome.cast.media.MediaInfo(env.src, mime(env.ext));
      info.metadata = new chrome.cast.media.GenericMediaMetadata();
      info.metadata.title = env.titulo;
      // Chromecast solo lee WebVTT (y TTML): los SRT no se envían; los de español, primero y ya activados
      var esEs = function(x){ return /^(spa|es|esp|es-es|es-419)$/i.test(String(x.lang||'')); };
      var subs = (env.subs || []).filter(function(x){ return x && x.url && !/\.srt(?:[?#]|$)/i.test(x.url) && !/\.(?:ass|ssa|sub)(?:[?#]|$)/i.test(x.url); })
        .sort(function(a, b){ return esEs(b) - esEs(a); }).slice(0, 6);
      if(subs.length){
        info.tracks = subs.map(function(su, i){
          var tr = new chrome.cast.media.Track(i + 1, chrome.cast.media.TrackType.TEXT);
          tr.trackContentId = su.url; tr.trackContentType = /\.ttml?(?:[?#]|$)|\.dfxp(?:[?#]|$)/i.test(su.url) ? 'application/ttml+xml' : 'text/vtt';
          tr.subtype = chrome.cast.media.TextTrackType.SUBTITLES;
          tr.name = su.lang || ('Subtítulos ' + (i + 1)); tr.language = su.lang || 'und';
          return tr;
        });
      }
      var req = new chrome.cast.media.LoadRequest(info);
      if(subs.length && esEs(subs[0])) req.activeTrackIds = [1];
      try{ var pos = env.progKey ? _progLocalLeer(env.progKey).s : 0; if(pos > 5) req.currentTime = pos; }catch(e){}
      session.loadMedia(req).then(
        function(){ aviso('Enviado a la tele ▶'); },
        function(err){ aviso('No se pudo enviar: ' + ((err && err.description) || 'formato no admitido por Chromecast') + '.'); }
      );
    }).catch(function(){});
  };
})();
