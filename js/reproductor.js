// CineMood · Reproductor interno (HTML5, hls.js y mpegts.js)
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    // ── Reproductor interno: Media3 ExoPlayer en app Android TV + HTML5/hls.js/mpegts.js en web ──
    // Por dónde vas, guardado en este aparato para cada cuenta y perfil (nucleo.js · _lsPerfil).
    // Se guarda el segundo y cuándo: si la cuenta tiene un punto más reciente (de otro aparato), manda ese.
    function _progKey(ctx){ return _lsPerfil('prog:'+ctx.tipo+':'+ctx.tmdbId+(ctx.tipo==='tv'?':'+ctx.season+':'+ctx.episode:'')); }
    function _progLocalLeer(key){
      let v = null; try{ v = localStorage.getItem(key); }catch(e){}
      if(v==null) return {s:0, t:0};
      try{ const o = JSON.parse(v); if(o && typeof o==='object') return {s:Number(o.s)||0, t:Number(o.t)||0}; return {s:Number(o)||0, t:0}; }catch(e){ return {s:0, t:0}; }
    }
    function _progLocalGuardar(key, s, t){ try{ localStorage.setItem(key, JSON.stringify({s:Math.floor(s*10)/10, t:t==null ? Date.now() : t})); }catch(e){} }
    const _libsStream = {};
    function _cargarLibStream(url, check){
      if(check()) return Promise.resolve(true);
      if(_libsStream[url]) return _libsStream[url];
      return (_libsStream[url] = new Promise(res=>{
        const sc = _conSRI(document.createElement('script'), url);
        sc.src = url; sc.async = true;
        sc.onload = ()=>res(!!check());
        sc.onerror = ()=>{ delete _libsStream[url]; res(false); };
        document.head.appendChild(sc);
      }));
    }
    function _limpiarMotoresVisor(){
      if(window._visorHls){ try{ window._visorHls.destroy(); }catch(e){} window._visorHls = null; }
      if(window._visorMpegts){ try{ window._visorMpegts.unload(); window._visorMpegts.detachMediaElement(); window._visorMpegts.destroy(); }catch(e){} window._visorMpegts = null; }
    }
    async function _enviarSubtitulosAddonsATV(ctx, turnoTV){
      if(!window.CineMoodTV || typeof window.CineMoodTV.anadirSubtitulos !== 'function') return;
      try{
        if(ctx.tipo !== 'movie' && ctx.tipo !== 'tv') return;
        const imdb = await _imdbIdDe(ctx.tipo, ctx.tmdbId);
        if(window._visorTurnoTV !== turnoTV) return;
        const type = ctx.tipo==='tv' ? 'series' : 'movie';
        const id = ctx.tipo==='tv' ? `${imdb}:${ctx.season}:${ctx.episode}` : imdb;
        const addons = addonsLeer().filter(a=>_addonManeja(a,'subtitles',type,id));
        if(!addons.length) return;
        const acumulados = [];
        await Promise.all(addons.map(async a=>{
          try{
            const d = await _fetchAddon(_addonUrl(a,'subtitles',type,id));
            const items = (Array.isArray(d&&d.subtitles)?d.subtitles:[]).filter(x=>x&&_urlSegura(x.url)).slice(0,40);
            items.forEach((x,i)=>acumulados.push({
              url: _urlSegura(x.url),
              lang: String(x.lang||x.language||'und').slice(0,24),
              label: (String(x.label||x.lang||'Subtítulo').slice(0,70)+' · '+a.nombre+' #'+(i+1))
            }));
          }catch(e){}
        }));
        if(window._visorTurnoTV === turnoTV && acumulados.length){
          window.CineMoodTV.anadirSubtitulos(JSON.stringify(acumulados.slice(0,80)));
        }
      }catch(e){}
    }
    async function reproducirFuente(s, ctx){
      const src = _urlStreamValida(s.url);
      if(!src){ if(/^http:\/\//i.test(String(s.url||''))) _aviso('Este canal no usa https y el navegador no lo deja ver aquí: ábrelo en VLC o en la app de la tele.', true); return; }
      const key = _progKey(ctx);
      const subTxt = [ctx.tipo==='tv'?`T${ctx.season} · E${ctx.episode}`:'', ctx.fuente].filter(Boolean).join(' · ');
      if(_tieneExoNativo()){
        const turnoTV = (window._visorTurnoTV = (window._visorTurnoTV||0) + 1);
        if(!ctx.desdeCero) await progresoTraerPos(ctx, key);   // también aquí: si lo último que viste fue en otro aparato, se sigue desde ahí
        else { try{ localStorage.removeItem(key); }catch(e){} }
        if(turnoTV !== window._visorTurnoTV) return;
        const inicioSeg = Math.max(0, Math.floor(_progLocalLeer(key).s));
        window.CineMoodTV.reproducir(JSON.stringify({
          url: src,
          titulo: String(ctx.titulo||'CineMood'),
          subtitulo: subTxt,
          progKey: key,
          inicioSeg,
          headers: s.reqHeaders || null,
          subtitulos: Array.isArray(s.subtitles) ? s.subtitles : []
        }));
        _enviarSubtitulosAddonsATV(ctx, turnoTV);
        return;
      }
      const ov = document.getElementById('visor'), v = document.getElementById('visor-video'), err = document.getElementById('visor-error');
      const miTurno = (window._visorTurno = (window._visorTurno||0) + 1);
      _limpiarMotoresVisor();
      window._visorSrcActual = src; window._visorFuente = s;   // subtitulos.js ofrece también los subtítulos que trae la fuente
      const vlcLink=document.getElementById('visor-vlc-link');
      vlcLink.href=(_esVLCiOS()||_esAndroid()) ? (_vlcHref(src,'stream',ctx.titulo)||'#') : '#';
      vlcLink.textContent=(_esVLCiOS()||_esAndroid()) ? 'Abrir en VLC' : 'Abrir en VLC (.m3u)';
      err.hidden = true;
      document.getElementById('visor-titulo').textContent = ctx.titulo;
      document.getElementById('visor-sub').textContent = subTxt;
      _subtitulosPreparar(ctx);
      if(typeof _visorExtraPreparar==='function') _visorExtraPreparar(ctx);   // intro, velocidad, imagen, subtítulos recordados
      if(ctx.desdeCero){ try{ localStorage.removeItem(key); }catch(e){} }   // «Desde el principio»
      else await progresoTraerPos(ctx, key);   // si lo último que viste fue en otro aparato, se sigue desde ahí
      if(miTurno !== window._visorTurno) return;
      let ultimo = Date.now(), retomoAplicado = false, fallbackHlsIntentado = false, terminado = false, subido = -1;
      const enDirecto = ()=>ctx.tipo==='directo' || !isFinite(v.duration);   // un canal en vivo no tiene «por dónde iba»
      const retomar = ()=>{
        if(retomoAplicado) return; retomoAplicado = true;
        if(enDirecto()) return;
        const t = _progLocalLeer(key).s;
        if(t>5 && (!isFinite(v.duration) || !progresoTerminadoPor(t, v.duration))){ try{ v.currentTime = t; }catch(e){} }
      };
      const guardar = forzar=>{
        if(enDirecto() || v.currentTime<=1 || v.duration<=10 || terminado) return;
        // Sin reproducir desde la última subida no se vuelve a subir: si no, cerrar en el móvil (pausado en el 40)
        // pisaría con fecha de ahora lo que has seguido viendo en la tele
        if(Math.abs(v.currentTime - subido) < 2) return;
        _progLocalGuardar(key, v.currentTime);
        if(progresoTerminadoPor(v.currentTime, v.duration)){ terminado = true; progresoTerminado(ctx); }   // una sola vez, no en cada tic de los créditos
        else { subido = v.currentTime; progresoSubir(ctx, v.currentTime, v.duration, forzar===true); } };
      const mostrarError = detalle=>{
        if(miTurno !== window._visorTurno) return;
        _visorProblema('No se puede reproducir aquí: '+detalle, s, ctx);
      };
      // Vigilancia: si a los 12 s no ha empezado, o se ve pero sin sonido (audio que el navegador no descodifica,
      // como DTS o AC-3), se ofrece otra fuente que sí se vea aquí, o VLC, en vez de quedarse cargando sin fin
      clearTimeout(window._visorVigia);
      window._visorVigia = setTimeout(()=>{
        if(miTurno === window._visorTurno && v.readyState < 1 && err.hidden)
          _visorProblema('Esta fuente no arranca: probablemente su formato no se puede ver en el navegador.', s, ctx, true);
      }, 12000);
      let sonidoComprobado = false;
      v.onplaying = ()=>{
        if(miTurno !== window._visorTurno) return;
        err.hidden = true;
        // el aviso de «sin sonido» se comprueba una sola vez por fuente, y no en vídeos que no tienen pista de audio
        if(sonidoComprobado || !('webkitAudioDecodedByteCount' in v)) return;
        sonidoComprobado = true;
        if(v.audioTracks && v.audioTracks.length===0) return;
        setTimeout(()=>{
          if(miTurno === window._visorTurno && !v.paused && !v.muted && v.currentTime > 1.5 && v.webkitAudioDecodedByteCount === 0 && err.hidden)
            _visorProblema('Se ve pero sin sonido: el audio de esta fuente no se puede reproducir en el navegador.', s, ctx, true);
        }, 5000);
      };
      v.onloadedmetadata = ()=>{ clearTimeout(window._visorVigia); retomar(); };
      v.ontimeupdate = ()=>{ if(Date.now()-ultimo>10000){ ultimo = Date.now(); guardar(); } };
      v.onpause = ()=>guardar(true);
      v.onended = ()=>{
        // Un vídeo corto que «termina» (el aviso de «descargando» de un debrid, un fallo) no cuenta como visto
        if(!enDirecto() && v.duration > 600 && !terminado){ terminado = true; try{ localStorage.removeItem(key); }catch(e){} progresoTerminado(ctx); }
        if(window._visorTemp && window._visorTemp.alTerminar){ window._visorTemp.alTerminar = false; _temporizadorRender(); setTimeout(cerrarVisor, 400); }
        else if(!enDirecto() && v.duration > 600 && typeof _vxAlTerminar==='function') _vxAlTerminar(); };
      window._visorGuardar = ()=>guardar(true);
      window._visorCtx = ctx;   // «¿Continuamos en el salón?» (tele.js) sabe qué se ve y lo pasa a la tele
      ov.classList.add('activo');
      _temporizadorRender();
      document.body.style.overflow = 'hidden';

      const ext = _extDeFuente(s, src);
      try{ _enviarPreparar(s, ext, ctx); }catch(e){}   // AirPlay / Chromecast: preparar botones para esta fuente
      const iniciarPlay = ()=>{ const p = v.play(); if(p && p.catch) p.catch(()=>{}); };

      if(ext === 'm3u8'){
        const nativoHls = !!v.canPlayType('application/vnd.apple.mpegurl');
        if(!nativoHls){
          const okHls = await _cargarLibStream('https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js', ()=>!!(window.Hls && window.Hls.isSupported));
          if(miTurno !== window._visorTurno) return;
          if(okHls && window.Hls.isSupported()){
            const hls = new window.Hls({enableWorker:true, backBufferLength:60});
            window._visorHls = hls;
            hls.on(window.Hls.Events.MANIFEST_PARSED, ()=>{ retomar(); iniciarPlay(); });
            hls.on(window.Hls.Events.ERROR, (_, data)=>{
              if(!data || !data.fatal) return;
              if(data.type === window.Hls.ErrorTypes.NETWORK_ERROR) mostrarError('Error de red o bloqueo CORS al cargar la lista HLS.');
              else if(data.type === window.Hls.ErrorTypes.MEDIA_ERROR){
                // se intenta recuperar como mucho dos veces (la segunda cambiando el códec de audio); después, error
                hls._cmRecup = (hls._cmRecup||0) + 1;
                try{ if(hls._cmRecup===1) hls.recoverMediaError(); else if(hls._cmRecup===2){ hls.swapAudioCodec(); hls.recoverMediaError(); } else mostrarError('No se pudo decodificar el flujo HLS.'); }
                catch(e){ mostrarError('No se pudo decodificar el flujo HLS.'); }
              }
              else mostrarError('No se pudo iniciar el flujo HLS.');
            });
            hls.loadSource(src);
            hls.attachMedia(v);
            return;
          }
        }
      } else if(['ts','m2ts','flv'].includes(ext)){
        const okTs = await _cargarLibStream('https://cdn.jsdelivr.net/npm/mpegts.js@1.8.2/dist/mpegts.js', ()=>!!(window.mpegts && window.mpegts.isSupported));
        if(miTurno !== window._visorTurno) return;
        if(okTs && window.mpegts.isSupported()){
          try{
            const tipoTs = ext==='flv' ? 'flv' : 'mpegts';
            const mp = window.mpegts.createPlayer({type: tipoTs, isLive: false, url: src}, {enableWorker: true, lazyLoadMaxDuration: 180});
            window._visorMpegts = mp;
            mp.on(window.mpegts.Events.ERROR, (_, det)=>mostrarError('Flujo '+ext.toUpperCase()+' no accesible desde el navegador ('+(det||'posible bloqueo CORS')+').'));
            mp.attachMediaElement(v);
            mp.load();
            iniciarPlay();
            return;
          }catch(e){}
        }
      }

      v.onerror = async()=>{
        if(miTurno !== window._visorTurno) return;
        // Si una dirección sin extensión resulta ser HLS en un navegador sin HLS nativo, probar hls.js una vez
        if(!fallbackHlsIntentado && !ext && !v.canPlayType('application/vnd.apple.mpegurl')){
          fallbackHlsIntentado = true;
          const okHls = await _cargarLibStream('https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js', ()=>!!(window.Hls && window.Hls.isSupported));
          if(miTurno === window._visorTurno && okHls && window.Hls.isSupported()){
            v.onerror = null;
            const hls = new window.Hls({enableWorker:true});
            window._visorHls = hls;
            hls.on(window.Hls.Events.MANIFEST_PARSED, ()=>{ err.hidden = true; retomar(); iniciarPlay(); });
            hls.on(window.Hls.Events.ERROR, (_, data)=>{ if(data && data.fatal) mostrarError('El formato o códec no es compatible con este navegador.'); });
            hls.loadSource(src); hls.attachMedia(v);
            return;
          }
        }
        const msg = {1:'La carga se interrumpió.',2:'Error de red al cargar el vídeo.',3:'El códec de vídeo o audio no se pudo decodificar aquí.',4:'Este navegador no admite este contenedor/códec o el enlace no responde.'}[v.error&&v.error.code] || 'Formato no admitido directamente.';
        mostrarError(msg);
      };
      v.src = src;
      iniciarPlay();
    }
    // Aviso dentro del reproductor con salidas: otra fuente que se vea aquí, VLC o seguir esperando
    function _visorProblema(texto, s, ctx, puedeEsperar){
      const err = document.getElementById('visor-error');
      // la lista de reserva solo vale para el título que la buscó (si no, un canal o un vídeo que falla saltaría a la peli anterior)
      const lista = window._fteReproduciblesK===_progKey(ctx) ? (window._fteReproducibles || []) : [];
      const i = lista.findIndex(x=>x.s.url===s.url);
      const otra = lista.slice(i+1).find(x=>x.s.url!==s.url) || (i<0 ? lista[0] : null);
      // Como en la tele: si hay otra fuente que se ve aquí, se pasa sola a ella (hasta 3 veces por título)
      const k = _progKey(ctx), auto = window._visorAuto && window._visorAuto.k===k ? window._visorAuto : (window._visorAuto = {k, n:0});
      if(otra && auto.n < 3){
        auto.n++;
        const turno = window._visorTurno;
        err.replaceChildren(_fEl('p',{text:texto}), _fEl('p',{class:'visor-auto',text:`Probando otra fuente que se ve aquí (${auto.n} de 3)…`}),
          _fEl('div',{class:'visor-error-acc'}, _fEl('button',{type:'button',class:'visor-btn',onclick:()=>{ auto.n = 3; _visorProblema(texto, s, ctx, puedeEsperar); }},'No, déjame elegir')));
        err.hidden = false;
        setTimeout(()=>{ if(window._visorTurno===turno && auto.n<=3 && !err.hidden && err.querySelector('.visor-auto')) reproducirFuente(otra.s,{...ctx,fuente:otra.s.name||otra.a.nombre}); }, 1800);
        return;
      }
      err.replaceChildren(
        _fEl('p',{text:texto}),
        _fEl('div',{class:'visor-error-acc'},
          otra ? _fEl('button',{type:'button',class:'visor-btn prim',onclick:()=>reproducirFuente(otra.s,{...ctx,fuente:otra.s.name||otra.a.nombre})},'Probar otra que se ve aquí') : null,
          _fEl('button',{type:'button',class:'visor-btn',onclick:ev=>{ _abrirVLCVisor(ev); if(_esVLCiOS() && !_esAndroid()) location.href = document.getElementById('visor-vlc-link').href; }},'Abrir en VLC'),
          puedeEsperar ? _fEl('button',{type:'button',class:'visor-btn',onclick:()=>{ err.hidden = true; }},'Seguir esperando') : null));
      err.hidden = false;
    }
    // ── Temporizador de apagado: cierra el reproductor pasados X min, o al terminar el capítulo/película ──
    window._visorTemp = window._visorTemp || { finMs: 0, alTerminar: false };
    function _temporizadorReset(){
      clearTimeout(window._visorTempTimeout); clearInterval(window._visorTempTick);
      window._visorTemp = { finMs: 0, alTerminar: false };
      const p = document.getElementById('visor-temp'), b = document.getElementById('visor-temp-btn');
      if(p){ p.hidden = true; } if(b){ b.setAttribute('aria-expanded','false'); }
      _temporizadorRender();
    }
    function _temporizadorRender(){
      const b = document.getElementById('visor-temp-btn'); if(!b) return;
      const t = window._visorTemp || {};
      if(t.alTerminar){ b.textContent = 'Apagar: al terminar'; b.classList.add('activo'); }
      else if(t.finMs > Date.now()){
        const min = Math.max(1, Math.round((t.finMs - Date.now())/60000));
        b.textContent = 'Apagar en ' + min + ' min'; b.classList.add('activo');
      } else { b.textContent = 'Temporizador'; b.classList.remove('activo'); }
    }
    function _temporizadorPoner(min, alTerminar){
      clearTimeout(window._visorTempTimeout); clearInterval(window._visorTempTick);
      window._visorTemp = { finMs: min > 0 ? Date.now() + min*60000 : 0, alTerminar: !!alTerminar };
      if(min > 0){
        window._visorTempTimeout = setTimeout(()=>{ _temporizadorReset(); cerrarVisor(); }, min*60000);
        window._visorTempTick = setInterval(_temporizadorRender, 30000);
      }
      document.getElementById('visor-temp').hidden = true;
      document.getElementById('visor-temp-btn').setAttribute('aria-expanded','false');
      _temporizadorRender();
    }
    function _temporizadorAlternar(){
      const panel = document.getElementById('visor-temp'), btn = document.getElementById('visor-temp-btn');
      const subs = document.getElementById('visor-subs'); if(subs) subs.hidden = true;
      const sb = document.getElementById('visor-subs-btn'); if(sb) sb.setAttribute('aria-expanded','false');
      if(!panel.hidden){ panel.hidden = true; btn.setAttribute('aria-expanded','false'); return; }
      const t = window._visorTemp || {};
      const op = (txt, activo, fn)=>_fEl('button',{type:'button',class:'visor-subs-op'+(activo?' activo':''),role:'menuitemradio','aria-checked':activo?'true':'false',onclick:fn}, txt);
      const enMin = m => !t.alTerminar && t.finMs > Date.now() && Math.round((t.finMs-Date.now())/60000) === m;
      panel.replaceChildren(
        _fEl('p',{class:'visor-subs-estado'},'CineMood se cerrará solo. Útil para ver algo antes de dormir.'),
        _fEl('div',{class:'visor-subs-lista',role:'menu'},
          op('Desactivado', !t.alTerminar && !(t.finMs>Date.now()), ()=>_temporizadorPoner(0,false)),
          op('Al terminar el capítulo', !!t.alTerminar, ()=>_temporizadorPoner(0,true)),
          op('En 15 minutos', enMin(15), ()=>_temporizadorPoner(15,false)),
          op('En 30 minutos', enMin(30), ()=>_temporizadorPoner(30,false)),
          op('En 45 minutos', enMin(45), ()=>_temporizadorPoner(45,false)),
          op('En 60 minutos', enMin(60), ()=>_temporizadorPoner(60,false))));
      panel.hidden = false; btn.setAttribute('aria-expanded','true');
    }

    function cerrarVisor(){
      const ov = document.getElementById('visor'), v = document.getElementById('visor-video');
      if(!ov.classList.contains('activo')) return;
      clearTimeout(window._visorTempTimeout); clearInterval(window._visorTempTick); window._visorTemp = { finMs: 0, alTerminar: false };
      { const p = document.getElementById('visor-temp'); if(p) p.hidden = true; } _temporizadorRender();
      window._visorTurno = (window._visorTurno||0) + 1;
      window._visorSrcActual = '';
      if(window._visorGuardar) window._visorGuardar();
      setTimeout(cargarSeguirViendo, 800);   // la fila de Inicio se pone al día
      v.onpause = v.ontimeupdate = v.onerror = v.onended = v.onloadedmetadata = v.onplaying = null;
      clearTimeout(window._visorVigia);
      _limpiarMotoresVisor();
      try{ _enviarLimpiar(); }catch(e){}
      v.pause(); v.removeAttribute('src'); v.load();
      document.getElementById('visor-vlc-link').removeAttribute('href');
      _subtitulosCerrar();
      if(typeof _visorExtraCerrar==='function') _visorExtraCerrar();
      ov.classList.remove('activo');
      window._visorCtx = null;
      if(!document.getElementById('fuentes-modal').classList.contains('activo')) document.body.style.overflow = '';
    }
