// CineMood · Audio: reproductor común de RadioMood y PodcastMood (mini reproductor, pantalla completa, temporizador,
// cola, velocidad, pantalla de bloqueo, descargas y guardado)
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    // Un «item» es una emisora {t:'r', id, n, l, u, h, g, w, tdt, p} o un episodio {t:'e', id, n, pod, podId, l, u, d, f, desc}
    const AU = { el:null, item:null, lista:[], i:-1, estado:'parado', vel:1, finMs:0, finEp:false, ahora:null, reintentos:0, objUrl:'' };
    Object.assign(_TAB_DE_PANTALLA, {'p-radio':'cuenta', 'p-radio-lista':'cuenta', 'p-podcasts':'cuenta', 'p-podcast':'cuenta', 'p-podcast-lista':'cuenta'});

    // ── Iconos (línea, como el resto de la app) ──
    const _AUI = {
      play:'<path d="M8 5.2v13.6a.8.8 0 001.2.7l10.6-6.8a.8.8 0 000-1.4L9.2 4.5a.8.8 0 00-1.2.7z" fill="currentColor" stroke="none"/>',
      pausa:'<rect x="6.5" y="5" width="3.8" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.2" fill="currentColor" stroke="none"/>',
      x:'<path d="M6 6l12 12M18 6L6 18"/>', abajo:'<path d="M6 9l6 6 6-6"/>', corazon:'<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7.2 4.3 4.3 0 0119.500 10c0 5.400-7.500 10-7.500 10z"/>',
      luna:'<path d="M20 14.500A8 8 0 019.500 4a8 8 0 1010.500 10.500z"/>', compartir:'<path d="M12 15V4M8 7.500L12 3.500l4 4M5 12v7a1.500 1.500 0 001.500 1.500h11A1.500 1.500 0 0019 19v-7"/>',
      bajar:'<path d="M12 4v11M8 11.500l4 4 4-4M5 20h14"/>', hecho:'<path d="M5 12.500l4.500 4.500L19 7.500"/>', cola:'<path d="M4 7h11M4 12h11M4 17h7M18 10v7M14.500 13.500h7"/>', lista:'<path d="M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01"/>',
      nota:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>', radio:'<rect x="3" y="8" width="18" height="12" rx="2.500"/><path d="M7 8l10-4.500"/><circle cx="8.500" cy="14" r="2.500"/><path d="M14.500 12h3.500M14.500 16h3.500"/>',
      micro:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0013 0M12 18v3M9 21h6"/>', lupa:'<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>', mundo:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
      azar:'<path d="M3 7h3.500l10 10H20M3 17h3.500l3.200-3.200M14.500 7H20"/><path d="M17.500 4.200L20.500 7l-3 2.800M17.500 14.200l3 2.800-3 2.800"/>', reloj:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5.500l3.500 2"/>', menos:'<path d="M5 12h14"/>',
      ant:'<path d="M18 6v12L9 12zM6 6v12"/>', sig:'<path d="M6 6v12l9-6zM18 6v12"/>', papelera:'<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13"/>', mas:'<path d="M12 5v14M5 12h14"/>', fuera:'<path d="M14 4.500h5.500V10M19.500 4.500L11 13M17 14v4.500a1.500 1.500 0 01-1.500 1.500h-10A1.500 1.500 0 014 18.500v-10A1.500 1.500 0 015.500 7H10"/>', campana:'<path d="M6 16.500V11a6 6 0 0112 0v5.500l1.500 2h-15zM10 21h4"/>'
    };
    const _auIco = (k, c) => `<svg viewBox="0 0 24 24" aria-hidden="true"${c ? ` class="${c}"` : ''}>${_AUI[k]}</svg>`;

    // ── Guardado: cada perfil, lo suyo ──
    function auLeer(k, def){ try{ const v = JSON.parse(localStorage.getItem(_lsPerfil('au:'+k))); return v==null ? def : v; }catch(e){ return def; } }
    function auGuardar(k, v){ try{ localStorage.setItem(_lsPerfil('au:'+k), JSON.stringify(v)); }catch(e){} }
    // Emisoras favoritas y podcasts seguidos van también a la cuenta, solo con su identificador (ocupa poquísimo)
    function _auNubeMia(){ const m = sesionActual?.user?.user_metadata?.cm_audio; return (m && m[perfilActivo||'-']) || null; }
    let _auNubeT = 0;
    function auSubir(){
      clearTimeout(_auNubeT);
      _auNubeT = setTimeout(async ()=>{
        if(!sesionActual) return;
        const pf = perfilActivo||'-', mio = {r: auLeer('emisoras', []).map(x=>x.id).slice(0,60), p: auLeer('podcasts', []).map(x=>x.id).slice(0,100), t: auLeer('tvfav', []).map(x=>x.id).filter(id=>/^(es|w):/.test(id)).slice(0,100), j: auLeer('rtfav', []).map(x=>x.id).filter(id=>/^h:/.test(id)).slice(0,200), a: auLeer('artefav', []).map(x=>x.id).slice(0,300)};
        try{
          await _metaSubir('cm_audio', {...(sesionActual.user.user_metadata?.cm_audio||{}), [pf]: mio});
          if(sesionActual.user.user_metadata?.cm_audio?.[pf] && pf===(perfilActivo||'-')) auGuardar('nube', mio);
        }catch(e){}
      }, 1500);
    }
    // Lo que se ha añadido o quitado en otro aparato
    async function auBajar(){
      const n = _auNubeMia(); if(!n || window._auBajando) return false;
      window._auBajando = true;
      let cambio = false;
      try{
        const base = auLeer('nube', {r:[], p:[]});
        for(const [k, clave, traer] of [['r','emisoras',radioPorIds], ['p','podcasts',podPorIds], ...(typeof tvPorIds==='function' ? [['t','tvfav',tvPorIds]] : []), ...(typeof rtPorIds==='function' ? [['j','rtfav',rtPorIds]] : []), ...(typeof artePorIds==='function' ? [['a','artefav',artePorIds]] : [])]){
          if((k==='t' && !n.t) || (k==='j' && !n.j) || (k==='a' && !n.a)) continue;   // cuentas de antes de TVMood, RetroMood o ArteMood
          const nube = (n[k]||[]).map(String), b = (base[k]||[]).map(String), aqui = auLeer(clave, []);
          const quedan = aqui.filter(x=>nube.includes(String(x.id)) || !b.includes(String(x.id)));
          const tengo = new Set(aqui.map(x=>String(x.id))), faltan = nube.filter(id=>!tengo.has(id) && !b.includes(id));
          const nuevos = faltan.length ? await traer(faltan) : [];
          if(nuevos.length || quedan.length!==aqui.length){ auGuardar(clave, [...quedan, ...nuevos]); cambio = true; }
        }
        auGuardar('nube', {r:(n.r||[]).map(String), p:(n.p||[]).map(String), t:(n.t||[]).map(String), j:(n.j||[]).map(String), a:(n.a||[]).map(String)});
      }catch(e){}
      window._auBajando = false;
      return cambio;
    }

    // ── Imágenes: si un logo no carga, sus iniciales ──
    function _auIniciales(n){ const p = String(n||'').replace(/[^\p{L}\p{N} ]/gu,' ').split(/\s+/).filter(Boolean); return ((p[0]||'')[0]||'') + ((p[1]||'')[0]||''); }
    function auArte(x, clase){
      let h = 0; for(const c of String(x.n||'')) h = (h*31 + c.charCodeAt(0)) % 360;
      const src = clase==='grande' || clase==='disco' ? x.l : String(x.l||'').replace(/\/\d+x\d+bb/, '/300x300bb');   // en pequeño, portada pequeña
      // Emisoras: si su logo no carga o es muy pequeño, el icono de su web; si tampoco, una carátula con su nombre
      let otro = ''; if(x.t==='r' && x.w) try{ const w = new URL(x.w).hostname; if(w.includes('.')) otro = `https://www.google.com/s2/favicons?domain=${w}&sz=128`; }catch(e){}
      const bien = /^(https:|blob:)/.test(src||''), u = bien ? src : otro;
      const img = u ? `<img src="${_escHtml(u)}"${bien && otro ? ` data-otro="${_escHtml(otro)}"` : bien ? '' : ' data-fin="1"'} alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="_auLogo(this,1)" onerror="_auLogo(this,0)">` : '';
      return `<span class="au-arte ${clase||''}" style="--ah:${h}"><b aria-hidden="true">${_escHtml(_auIniciales(x.pod || x.n).toUpperCase())}</b><em aria-hidden="true">${_escHtml(String(x.pod || x.n || '').slice(0,40))}</em>${img}</span>`;
    }
    function _auLogo(im, ok){
      const p = im.parentNode, d = im.dataset, w = im.naturalWidth; if(!p) return;
      if(d.otro && (!ok || (w && w<96))){ d.prev = ok ? im.src : ''; const o = d.otro; delete d.otro; d.fin = '1'; im.src = o; return; }
      if(d.fin && (!ok || (w && w<48) || (d.prev && w<=64))){ delete d.fin; if(d.prev){ im.src = d.prev; return; } im.remove(); return; }
      if(!ok){ im.remove(); return; }
      im.classList.add('ok'); p.classList.toggle('peq', w>0 && w<150);
    }
    function auDur(s){ s = Math.max(0, Math.round(s||0)); const h = Math.floor(s/3600), m = Math.floor(s%3600/60), g = s%60; return (h ? h+':'+String(m).padStart(2,'0') : m) + ':' + String(g).padStart(2,'0'); }
    function auMin(s){ const m = Math.round((s||0)/60); return !m ? '' : m<60 ? m+' min' : Math.floor(m/60)+' h'+(m%60 ? ' '+(m%60)+' min' : ''); }
    function auFecha(iso){
      const d = new Date(iso); if(isNaN(d)) return '';
      const dias = Math.round((new Date(_hoyISO()) - new Date(_fechaLocal(d)))/864e5);
      if(dias<=0) return 'Hoy'; if(dias===1) return 'Ayer'; if(dias<7) return `Hace ${dias} días`;
      return d.toLocaleDateString('es-ES', {day:'numeric', month:'short', ...(d.getFullYear()!==new Date().getFullYear() ? {year:'numeric'} : {})});
    }

    // ══ REPRODUCIR ══════════════════════════════════════════════════════
    function _auElemento(){
      if(AU.el) return AU.el;
      const a = AU.el = document.createElement('audio'); a.preload = 'none'; a.id = 'au-audio'; a.hidden = true; document.body.appendChild(a);
      a.addEventListener('playing', ()=>{ AU.libre = true; if(AU.muda) return; AU.estado = 'suena'; AU.reintentos = 0; _auPintar(); });
      a.addEventListener('waiting', ()=>{ if(AU.estado==='suena'){ AU.estado = 'cargando'; _auPintar(); } });
      a.addEventListener('pause', ()=>{ if(!AU.muda && AU.estado!=='parado' && AU.estado!=='error' && !AU.cambiando){ AU.estado = 'pausa'; _auProgreso(true); _auPintar(); } });
      a.addEventListener('timeupdate', ()=>{ _auTic(); _auContar(); });
      a.addEventListener('loadedmetadata', ()=>{
        if(AU.item?.t!=='e') return;
        const p = auProg(AU.item.id); if(AU.irA!=null){ a.currentTime = AU.irA; AU.irA = null; } else if(p && !p.fin && p.s>5) a.currentTime = p.s;
        a.playbackRate = AU.vel; _auPosicion();
      });
      a.addEventListener('ended', ()=>{
        if(AU.muda) return;
        if(AU.item?.t!=='e'){ _auCaida(); return; }
        auMarcar(AU.item, true);
        if(AU.finEp){ AU.finEp = false; AU.estado = 'pausa'; _auPintar(); return; }
        const q = auLeer('cola', []);
        if(q.length){ const s = q.shift(); auGuardar('cola', q); auPoner(s); } else { AU.estado = 'pausa'; _auPintar(); }
      });
      a.addEventListener('error', ()=>{ if(a.getAttribute('src') && !AU.cambiando && !AU.muda) _auCaida(); });
      return a;
    }
    // Se corta la señal: se vuelve a intentar solo antes de avisar
    function _auCaida(){
      const it = AU.item; if(!it || AU.estado==='parado' || AU.estado==='pausa') return;
      if(it.t==='r' && AU.reintentos<3){ AU.reintentos++; AU.estado = 'cargando'; _auPintar(); clearTimeout(AU.reT); AU.reT = setTimeout(()=>{ if(AU.item===it && AU.estado==='cargando') _auSonar(it); }, 900*AU.reintentos); return; }
      AU.estado = 'error'; _auPintar();
      _aviso(navigator.onLine===false ? 'Sin conexión.' : it.t==='r' ? 'Esta emisora no responde ahora mismo.' : 'Este episodio no se puede reproducir ahora mismo.', true);
    }
    window.addEventListener('online', ()=>{ if(AU.item && AU.estado==='error'){ AU.reintentos = 0; AU.estado = 'cargando'; _auSonar(AU.item); } });

    function _auSoltarHls(){ if(AU.hls){ try{ AU.hls.destroy(); }catch(e){} AU.hls = null; } if(AU.objUrl){ URL.revokeObjectURL(AU.objUrl); AU.objUrl = ''; } }
    async function _auSonar(it){
      const a = _auElemento(); AU.cambiando = true; _auSoltarHls();
      const vale = ()=>AU.item===it;
      let u = it.u;
      if(it.t==='e' && _auBajados.has(String(it.id))){ const g = await auDescarga(it.id); if(!vale()) return; if(g){ u = AU.objUrl = URL.createObjectURL(g.blob); } }
      const safari = _auSafari();
      if(it.h && !safari){
        const lib = await _cargarLibStream('https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js', ()=>!!(window.Hls && window.Hls.isSupported)); if(!vale()) return;
        if(lib && Hls.isSupported()){
          const h = AU.hls = new Hls({enableWorker:true}); h.on(Hls.Events.ERROR, (e, d)=>{ if(d.fatal && AU.hls===h) _auCaida(); });
          a.removeAttribute('src'); h.loadSource(u); h.attachMedia(a); AU.cambiando = false; return _auPlay(a, it);
        }
      }
      a.src = u; AU.cambiando = false;
      return _auPlay(a, it);
    }
    function _auSafari(){ return _esIOS() || /^((?!chrome|chromium|android|edg).)*safari/i.test(navigator.userAgent); }
    async function _auPlay(a, it){
      try{ await a.play(); }
      catch(e){
        if(AU.item!==it || e.name==='AbortError') return;
        if(e.name==='NotAllowedError'){ AU.estado = 'pausa'; _auPintar(); }   // el navegador pide otro toque
        else if(AU.estado!=='error' && !a.error) _auCaida();
      }
    }
    // lista: por dónde se sigue con «siguiente» (emisoras de la misma fila)
    function auPoner(it, lista, desde){
      if(!it || !it.u){ _aviso('No hay audio disponible.', true); return; }
      if(AU.item && AU.item.id===it.id && desde==null){ auAlternar(); return; }
      _auProgreso(true);
      if(typeof bsoParar==='function') bsoParar();
      const a = _auElemento();
      AU.cambiando = true; a.pause(); AU.muda = false; clearTimeout(AU.reT);
      AU.item = it; AU.estado = 'cargando'; AU.reintentos = 0; AU.ahora = null; AU.irA = desde==null ? null : desde;
      if(lista){ AU.lista = lista; }
      else if(it.t==='r' && !AU.lista.some(x=>x.id===it.id)) AU.lista = [it];
      AU.i = AU.lista.findIndex(x=>x.id===it.id);
      AU.vel = it.t==='e' ? auLeer('vel', 1) : 1;
      if(it.t==='r'){ auGuardar('recientes', [it, ...auLeer('recientes', []).filter(x=>x.id!==it.id)].slice(0,24)); radioContar(it); }
      else { const {desc, ...corto} = it; auGuardar('oidos', [corto, ...auLeer('oidos', []).filter(x=>x.id!==it.id)].slice(0,60)); }
      _auSonar(it); _auPintar(true); _auSesion(); auAhora(true);
    }
    // Dentro de un toque: deja el reproductor listo para sonar solo unos segundos después
    const _AU_NADA = 'data:audio/wav;base64,UklGRjQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YRAAAACAgICAgICAgICAgICAgICA';
    function auPreparar(){
      if(AU.libre || AU.item?.t==='e' || _auSonando()) return; const a = _auElemento();
      AU.muda = true; a.src = _AU_NADA; Promise.resolve(a.play()).catch(()=>{});
    }
    function auAlternar(){
      const a = _auElemento(), it = AU.item; if(!it) return; AU.muda = false;
      if(AU.estado==='suena' || AU.estado==='cargando') auPausar();
      else if(it.t==='r' || AU.estado==='error' || !a.currentSrc){ AU.estado = 'cargando'; AU.reintentos = 0; _auSonar(it); _auPintar(); auAhora(true); }   // la radio vuelve al directo, no donde se quedó
      else _auPlay(a, it);
    }
    function auPausar(){ const a = AU.el; if(!a || !AU.item || AU.estado==='pausa') return; clearTimeout(AU.reT); AU.estado = 'pausa'; a.pause(); if(AU.item.t==='r') { AU.cambiando = true; _auSoltarHls(); a.removeAttribute('src'); a.load(); AU.cambiando = false; } _auProgreso(true); _auPintar(); }
    function auCerrar(){
      _auProgreso(true); const a = AU.el; AU.estado = 'parado'; AU.item = null; AU.ahora = null; clearTimeout(AU.reT); clearTimeout(AU.ahoraT); auTemporizador(0);
      if(a){ AU.cambiando = true; a.pause(); _auSoltarHls(); a.removeAttribute('src'); a.load(); AU.cambiando = false; }
      auCerrarGrande(); _auPintar(true);
      if('mediaSession' in navigator){ navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; }
    }
    function auSaltar(s){ const a = AU.el; if(!a || AU.item?.t!=='e' || !isFinite(a.duration)) return; a.currentTime = Math.min(Math.max(0, a.currentTime+s), a.duration-1); _auTic(); }
    function auIrA(s){ const it = AU.item, a = AU.el; if(!it) return; if(a && isFinite(a.duration)){ a.currentTime = s; if(a.paused) _auPlay(a, it); } else AU.irA = s; }
    function auVecina(d){
      if(AU.item?.t==='e'){ if(d<0) return auSaltar(-15); const q = auLeer('cola', []); if(!q.length) return auSaltar(30); const s = q.shift(); auGuardar('cola', q); return auPoner(s); }
      const l = AU.lista; if(l.length<2) return; auPoner(l[(AU.i+d+l.length)%l.length], l);
    }
    // Un vídeo (o cualquier otro audio) de la app manda: el audio se calla
    document.addEventListener('play', e=>{ if(e.target!==AU.el && !e.target.muted) auPausar(); }, true);
    new MutationObserver(()=>{ const v = document.getElementById('visor'); if(v && v.classList.contains('activo')) auPausar(); }).observe(document.getElementById('visor'), {attributes:true, attributeFilter:['class']});

    // ── Por dónde vas en cada episodio ──
    function auProg(id){ return (AU.prog && AU.progK===_lsPerfil('') ? AU.prog : (AU.progK = _lsPerfil(''), AU.prog = auLeer('prog', {})))[id]; }
    function _auProgPoner(id, v){ auProg(id); AU.prog[id] = v; const ks = Object.keys(AU.prog); if(ks.length>600) ks.sort((a,b)=>AU.prog[a].t-AU.prog[b].t).slice(0, 100).forEach(k=>delete AU.prog[k]); auGuardar('prog', AU.prog); }
    function _auProgreso(ya){
      const a = AU.el, it = AU.item; if(!a || it?.t!=='e' || !isFinite(a.duration) || a.currentTime<5) return;
      if(!ya && Date.now()-(AU.progT||0)<8000) return; AU.progT = Date.now();
      const p = auProg(it.id), fin = a.duration-a.currentTime < Math.min(60, a.duration*.03);
      if(p && p.fin && fin) return;
      _auProgPoner(it.id, {s:Math.floor(a.currentTime), d:Math.floor(a.duration), t:Date.now(), ...(fin ? {fin:1} : {})});
    }
    function auMarcar(it, oido){ _auProgPoner(it.id, {s:0, d:it.d||0, t:Date.now(), ...(oido ? {fin:1} : {})}); }
    window.addEventListener('pagehide', ()=>_auProgreso(true));

    // ── Temporizador: se comprueba también con cada avance del audio, así funciona con la pantalla apagada ──
    function auTemporizador(min, alFinal){
      clearTimeout(AU.finT); AU.finEp = !!alFinal; AU.finMs = min ? Date.now()+min*60000 : 0;
      if(min) AU.finT = setTimeout(_auApagar, min*60000);
      _auPintarTemp();
    }
    function _auApagar(){
      if(!AU.finMs) return; AU.finMs = 0; clearTimeout(AU.finT);
      const a = AU.el, v = a ? a.volume : 1; let k = 10;   // se va apagando en 3 segundos (el iPhone no deja tocar el volumen: ahí corta)
      const t = setInterval(()=>{ k--; try{ a.volume = Math.max(0, v*k/10); }catch(e){} if(k<=0){ clearInterval(t); auPausar(); try{ a.volume = v; }catch(e){} } }, 300);
      _auPintarTemp();
    }
    function auAbrirTemp(){
      const ep = AU.item?.t==='e', on = AU.finMs || AU.finEp;
      const f = (t, oc, sel)=>`<button type="button" class="au-op${sel ? ' on' : ''}" onclick="${oc};_fhCerrar('au-hoja')">${t}${sel ? _auIco('hecho') : ''}</button>`;
      _fhAbrir('au-hoja', `<div class="au-ops">${ep ? f('Al terminar el episodio', 'auTemporizador(0,true)', AU.finEp) : ''}${[10,15,30,45,60,90].map(m=>f(`En ${m} minutos`, `auTemporizador(${m})`, false)).join('')}${on ? f('Quitar el temporizador', 'auTemporizador(0)', false) : ''}</div>`, '', {tit: AU.finMs ? `Se apaga en ${Math.max(1, Math.ceil((AU.finMs-Date.now())/60000))} min` : 'Apagar solo', ico:_AUI.luna, color:'#b79cff'});
    }
    function auAbrirVel(){
      _fhAbrir('au-hoja', `<div class="au-vels">${[0.8,1,1.2,1.35,1.5,1.75,2].map(v=>`<button type="button" class="noche-chip${v===AU.vel ? ' activo' : ''}" onclick="auVel(${v});_fhCerrar('au-hoja')">${String(v).replace('.',',')}×</button>`).join('')}</div>`, '', {tit:'Velocidad', ico:_AUI.reloj, color:'#7cb4ff'});
    }
    function auVel(v){ AU.vel = v; auGuardar('vel', v); if(AU.el) AU.el.playbackRate = v; _auPintar(); _auPosicion(); }

    // ── Pantalla de bloqueo, auriculares y coche ──
    function _auSesion(){
      if(!('mediaSession' in navigator) || !AU.item) return;
      const ms = navigator.mediaSession, it = AU.item, a = AU.ahora || {};
      const arte = a.arte || it.l;
      try{ ms.metadata = new MediaMetadata({ title: a.cancion || it.n, artist: a.artista ? `${a.artista} · ${it.n}` : it.t==='e' ? it.pod||'' : (a.programa || 'En directo'), album: it.t==='e' ? 'PodcastMood' : 'RadioMood',
        artwork: [{src: /^https:/.test(arte||'') ? arte : new URL('icon-512.png', location.href).href, sizes:'512x512'}] }); }catch(e){}
      const ep = it.t==='e', on = (k, f)=>{ try{ ms.setActionHandler(k, f); }catch(e){} };
      on('play', ()=>{ if(AU.estado!=='suena') auAlternar(); }); on('pause', auPausar); on('stop', auPausar);
      on('seekbackward', ep ? d=>auSaltar(-(d.seekOffset||15)) : null); on('seekforward', ep ? d=>auSaltar(d.seekOffset||30) : null);
      on('seekto', ep ? d=>auIrA(d.seekTime) : null);
      on('previoustrack', !ep && AU.lista.length>1 ? ()=>auVecina(-1) : null); on('nexttrack', !ep && AU.lista.length>1 ? ()=>auVecina(1) : null);
    }
    function _auPosicion(){ const a = AU.el; if(!a || AU.item?.t!=='e' || !isFinite(a.duration) || !navigator.mediaSession?.setPositionState) return; try{ navigator.mediaSession.setPositionState({duration:a.duration, position:Math.min(a.currentTime, a.duration), playbackRate:a.playbackRate||1}); }catch(e){} }

    // ══ QUÉ SUENA ═══════════════════════════════════════════════════════
    // Lo pregunta a la función «audio-info» (las emisoras no dejan leerlo desde una web). Si no está desplegada, no se insiste.
    const _AU_LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    async function auInfo(q){
      const cab = {}; if(!_AU_LOCAL){ const {data} = await sb.auth.getSession(); if(!data?.session) return null; cab.Authorization = 'Bearer '+data.session.access_token; cab.apikey = SUPABASE_KEY; }
      const r = await fetch((_AU_LOCAL ? '/audio-info?' : SUPABASE_URL+'/functions/v1/audio-info?')+new URLSearchParams(q), {headers:cab, cache:'no-store'});
      if(r.status===404) window._auSinInfo = true;
      return r.ok ? r.json() : null;
    }
    async function auAhora(yaMismo){
      clearTimeout(AU.ahoraT);
      const it = AU.item; if(!it || it.t!=='r' || window._auSinInfo) return;
      if(!yaMismo && (document.hidden && !AU.ahora) ) { AU.ahoraT = setTimeout(auAhora, 60000); return; }
      if(AU.estado==='suena' || AU.estado==='cargando'){
        const q = it.tdt ? {tdt:it.tdt, ...(it.p ? {epg:it.p} : {})} : {rb:it.id.slice(3)};
        try{
          const d = await auInfo(q);
          if(AU.item!==it || window._auSinInfo) return;
          if(d) await _auAhoraPoner(it, d);
        }catch(e){}
      }
      if(AU.item===it) AU.ahoraT = setTimeout(auAhora, 30000);
    }
    // «105 - Fórmula Olé», «0 - Sin Programa», publicidad… no son canciones
    function auCancion(t, emisora){
      t = String(t||'').replace(/\s+/g,' ').trim();
      if(!t || /sin programa|hilo musical|publicidad|\badvert|\bspot\b|shopify|https?:|www\.|\.(com|es)\b/i.test(t)) return null;
      const m = /^(.{2,90}?)\s+[-–]\s+(.{2,120})$/.exec(t); if(!m || /^[\d\s]+$/.test(m[1])) return null;
      const N = s=>s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
      if(N(m[1])===N(emisora||'') || N(m[2])===N(emisora||'')) return null;
      const bonito = s=>s===s.toUpperCase() && /[A-Z]{3}/.test(s) ? s.toLowerCase().replace(/(^|[\s(\-/&.])(\p{L})/gu, (x,a,b)=>a+b.toUpperCase()) : s;
      return {artista: bonito(m[1].replace(/\s*,\s*/g, ', ')), cancion: bonito(m[2].replace(/^.{2,40}:\s+(?=.{4})/, ''))};
    }
    async function _auAhoraPoner(it, d){
      const c = auCancion(d.titulo, it.n), g = d.programa?.ahora, antes = AU.ahora || {};
      const n = {programa: g?.t || '', con: g?.d || '', hi: g?.hi, hf: g?.hf, luego: d.programa?.luego?.t || '', ...(c||{})};
      if(c && c.cancion===antes.cancion && c.artista===antes.artista){ n.arte = antes.arte; n.album = antes.album; n.musica = antes.musica; }
      const cambia = JSON.stringify(n)!==JSON.stringify(antes); AU.ahora = n;
      if(c && !(c.cancion===antes.cancion && c.artista===antes.artista)){ const h = auLeer('sonado', []); if(!(h[0] && h[0].c===c.cancion && h[0].id===it.id)) auGuardar('sonado', [{c:c.cancion, a:c.artista, id:it.id, e:it.n, t:Date.now()}, ...h].slice(0,80)); }
      if(cambia){ _auPintar(); _auSesion(); }
      if(c && !('arte' in n)){
        n.arte = '';
        let m = null; try{ m = await auMusicaBuscar(c.artista, c.cancion); }catch(e){}
        const y = AU.ahora; if(!y || y.cancion!==c.cancion || y.artista!==c.artista) return;
        y.musica = m ? musicaEnlace(m) : '';
        if(m){ y.arte = _auCaratula(m); y.album = m.collectionName||''; const h = auLeer('sonado', []); if(h[0]?.c===c.cancion){ h[0].l = y.arte; h[0].u = y.musica; auGuardar('sonado', h); } }
        _auPintar(); _auSesion();
      }
    }
    // Apple Music: enlace a la canción exacta (js/audio-musica.js). La app del iPhone no hace caso a los enlaces de
    // búsqueda, se abre vacía: si Apple no reconoce la canción, se copia el título para pegarlo en su buscador.
    const _auCaratula = m => String(m.artworkUrl100||'').replace('100x100','600x600');
    async function auMusicaBuscar(a, c){
      for(const term of musicaBusquedas(a, c)){ const m = musicaElegir((await auApple('search', {media:'music', entity:'song', limit:25, country:'ES', term}, 864e5)).results, a, c); if(m) return m; }
      return null;
    }
    function auMusicaAttrs(x){
      const t = `${x.a} ${x.c}`;
      return x.u ? `href="${_escHtml(x.u)}" target="_blank" rel="noopener"`
        : `href="https://music.apple.com/es/search?term=${_escHtml(encodeURIComponent(t))}" target="_blank" rel="noopener" data-t="${_escHtml(t)}" onclick="auMusicaCopiar(this.dataset.t)"`;
    }
    function auMusicaCopiar(t){ try{ navigator.clipboard.writeText(t).then(()=>_aviso('Apple no da el enlace de esta canción. Título copiado: pégalo en el buscador de Apple Music.'), ()=>{}); }catch(e){} }
    // Las que se guardaron sin enlace se buscan al enseñarlas, una vez por sesión
    const _auMusicaVistas = new Set();
    async function auMusicaCompletar(clave, l, pintar){
      const id = x=>x.a+'|'+x.c, faltan = l.filter(x=>!x.u && x.a && x.c && !_auMusicaVistas.has(id(x))).slice(0,8); if(!faltan.length) return;
      faltan.forEach(x=>_auMusicaVistas.add(id(x))); let hay = false;
      for(const x of faltan){
        let m; try{ m = await auMusicaBuscar(x.a, x.c); }catch(e){ faltan.forEach(y=>_auMusicaVistas.delete(id(y))); break; }
        if(!m) continue;
        const g = auLeer(clave, []); g.forEach(y=>{ if(id(y)===id(x) && !y.u){ y.u = musicaEnlace(m); y.l = y.l || _auCaratula(m); hay = true; } }); auGuardar(clave, g);
      }
      if(hay) pintar();
    }
    function auGuardarSonada(i){
      const x = (window._auSonadas||[])[i]; if(!x) return; const l = auLeer('canciones', []), k = l.findIndex(y=>y.c===x.c && y.a===x.a);
      if(k>=0) l.splice(k,1); else l.unshift({c:x.c, a:x.a, l:x.l||'', u:x.u||'', e:x.e, t:Date.now()}); auGuardar('canciones', l.slice(0,500)); _aviso(k>=0 ? 'Canción quitada de tu lista.' : 'Canción guardada en RadioMood.'); _auPintar();
    }
    function auGuardarCancion(){
      const a = AU.ahora; if(!a || !a.cancion) return;
      const l = auLeer('canciones', []), i = l.findIndex(x=>x.c===a.cancion && x.a===a.artista);
      if(i>=0) l.splice(i,1); else l.unshift({c:a.cancion, a:a.artista, l:a.arte||'', u:a.musica||'', e:AU.item.n, t:Date.now()});
      auGuardar('canciones', l.slice(0,500)); _aviso(i>=0 ? 'Canción quitada de tu lista.' : 'Canción guardada en RadioMood.'); _auPintar();
    }

    // ══ APPLE (directorio de podcasts y carátulas): sin clave, pero corta si se le pregunta mucho seguido ══
    const _auCache = new Map(); let _auTurno = Promise.resolve(), _auFreno = 0;
    function auApple(ruta, params, ms){
      const u = (ruta.startsWith('http') ? ruta : 'https://itunes.apple.com/'+ruta) + (params ? '?'+new URLSearchParams(params) : ''), c = _auCache.get(u);
      if(c && Date.now()-c.t < (ms||6e5)) return c.p;
      const p = (_auTurno = _auTurno.then(()=>new Promise(r=>setTimeout(r, 120)), ()=>{})).then(async ()=>{
        if(Date.now()<_auFreno) throw new Error('limite');
        const r = await fetch(u); if(r.status===429 || r.status===403){ _auFreno = Date.now()+45000; throw new Error('limite'); } if(!r.ok) throw new Error('HTTP '+r.status); return r.json();
      });
      _auCache.set(u, {t:Date.now(), p}); p.catch(()=>_auCache.delete(u));
      if(_auCache.size>150) _auCache.delete(_auCache.keys().next().value);
      return p;
    }
    const auError = e => navigator.onLine===false ? 'Sin conexión.' : e && e.message==='limite' ? 'El directorio pide un respiro. Prueba dentro de un minuto.' : 'No se ha podido cargar. Inténtalo otra vez.';

    // ══ DESCARGAS (episodios guardados en este aparato) ══════════════════
    // El episodio se guarda por partes de 4 MB en IndexedDB a medida que llega: nunca está entero en memoria (en el
    // iPhone, un episodio largo leído de una vez podía hacer que el sistema cerrara la app). Para oírlo, el Blob se arma
    // con las partes guardadas, que el navegador tiene en disco: no se copian a memoria.
    //  · eps: {id, de, item, tam, t, tipo, pk, n}. pk es la clave de sus partes y n cuántas son.
    //    Las descargas de antes llevan {blob} con el episodio entero y siguen sonando y borrándose igual.
    //  · partes: {k:[pk, i], b:Blob}. pk = «id|hora de inicio»: cada intento tiene las suyas y no se pisan.
    const _AU_PARTE = 4*1048576;
    const _auBajados = new Set(), _auBajando = new Map(); let _auBD = null;
    function _auDb(){ return _auBD || (_auBD = new Promise((ok, mal)=>{
      const r = indexedDB.open('cinemood-audio', 2);
      r.onupgradeneeded = ()=>{ const db = r.result; if(!db.objectStoreNames.contains('eps')) db.createObjectStore('eps', {keyPath:'id'}); if(!db.objectStoreNames.contains('partes')) db.createObjectStore('partes', {keyPath:'k'}); };
      r.onsuccess = ()=>{ const db = r.result; db.onversionchange = ()=>{ db.close(); _auBD = null; }; ok(db); };
      r.onerror = ()=>{ _auBD = null; mal(r.error); };
    })); }
    // f(tx) devuelve una petición (se resuelve con su resultado) o una función que da el resultado al terminar
    async function _auTx(almacenes, modo, f){
      const db = await _auDb();
      return new Promise((ok, mal)=>{
        let tx, r; try{ tx = db.transaction(almacenes, modo); r = f(tx); }catch(e){ try{ tx && tx.abort(); }catch(_){ } mal(e); return; }
        tx.oncomplete = ()=>ok(typeof r==='function' ? r() : r && typeof r==='object' && 'readyState' in r ? r.result : r);
        tx.onerror = tx.onabort = ()=>mal(tx.error || new Error('IndexedDB'));
      });
    }
    const _auDbHacer = (modo, f)=>_auTx('eps', modo, tx=>f(tx.objectStore('eps')));
    const _auRango = pk=>IDBKeyRange.bound([pk, 0], [pk, Infinity]);
    const _auBorrarPartes = pk=>_auTx('partes', 'readwrite', tx=>tx.objectStore('partes').delete(_auRango(pk))).catch(()=>{});
    async function auDescarga(id){
      try{
        const x = await _auDbHacer('readonly', s=>s.get(String(id))); if(!x) return null;
        if(x.blob || !x.pk) return x;   // descarga de antes: el episodio entero en un Blob
        const partes = await _auTx('partes', 'readonly', tx=>tx.objectStore('partes').getAll(_auRango(x.pk)));
        if(!partes || partes.length!==x.n) return null;   // le falta algo: mejor por internet que cortado
        return {...x, blob:new Blob(partes.map(p=>p.b), {type:x.tipo||'audio/mpeg'})};
      }catch(e){ return null; }
    }
    async function auDescargas(){ try{ const l = (await _auDbHacer('readonly', s=>s.getAll())||[]).filter(x=>x.de===_lsPerfil('')); _auBajados.clear(); l.forEach(x=>_auBajados.add(x.id)); setTimeout(_auLimpiar, 4000); return l.sort((a,b)=>b.t-a.t); }catch(e){ return []; } }
    // Partes sueltas de descargas que no acabaron (la app se cerró a medias): una vez por sesión, las de hace más de 2 horas
    let _auLimpio = false;
    function _auLimpiar(){
      if(_auLimpio) return; _auLimpio = true;
      _auTx(['eps','partes'], 'readwrite', tx=>{
        const partes = tx.objectStore('partes'), r1 = tx.objectStore('eps').getAll();
        r1.onsuccess = ()=>{
          const vivas = new Set((r1.result||[]).map(x=>x.pk).filter(Boolean)); _auBajando.forEach(b=>vivas.add(b.pk));
          const r2 = partes.getAllKeys();
          r2.onsuccess = ()=>{ new Set((r2.result||[]).map(k=>k[0])).forEach(pk=>{ if(!vivas.has(pk) && Date.now()-Number(String(pk).split('|').pop()) > 72e5) partes.delete(_auRango(pk)); }); };
        };
      }).catch(()=>{});
    }
    const _auSinSitio = e=>!!e && (e.name==='QuotaExceededError' || /quota|espacio/i.test(e.message||''));
    async function auBajar1(it){
      const id = String(it.id);
      if(_auBajando.has(id)){ _auBajando.get(id).corte.abort(); return; }
      if(_auBajados.has(id)){ if(await _confirmar('¿Quitar este episodio de tus descargas?', {aceptar:'Quitar', peligro:true})) await auBorrarDescarga(id); return; }
      const est = {corte:new AbortController(), p:0, it, pk:id+'|'+Date.now()}; _auBajando.set(id, est); _auPintarBajada(id);
      let partes = 0;
      try{
        navigator.storage?.persist?.().catch(()=>{});
        let r; const pedir = async u=>{ try{ return await fetch(u, {signal:est.corte.signal}); }catch(e){ if(e.name==='AbortError') throw e; if(navigator.onLine===false) throw new Error('red'); return null; } };
        r = await pedir(it.u);
        if(!r && !window._auSinInfo){ const d = await auInfo({ep:it.u}).catch(()=>null); if(d && /^https:/.test(d.url||'') && d.url!==it.u) r = await pedir(d.url); }
        if(!r) throw new Error('cors');
        if(!r.ok || !r.body) throw new Error('red');
        const total = Number(r.headers.get('content-length'))||0, tipo = r.headers.get('content-type') || 'audio/mpeg', lector = r.body.getReader();
        // si ya se sabe que no cabe, se avisa antes de bajar nada
        if(total && navigator.storage?.estimate){ const e = await navigator.storage.estimate().catch(()=>null); if(e && e.quota && e.quota-(e.usage||0) < total*1.02) throw new Error('quota'); }
        let trozos = [], enTrozos = 0, n = 0;
        const volcar = async ()=>{
          if(!enTrozos) return;
          const k = [est.pk, partes], b = new Blob(trozos, {type:tipo}); trozos = []; enTrozos = 0;
          await _auTx('partes', 'readwrite', tx=>tx.objectStore('partes').put({k, b})); partes++;
        };
        for(;;){
          const {value, done} = await lector.read(); if(done) break;
          trozos.push(value); enTrozos += value.length; n += value.length;
          const p = total ? Math.min(99, Math.floor(n/total*100)) : 0; if(p!==est.p){ est.p = p; _auPintarBajada(id); }
          if(enTrozos>=_AU_PARTE) await volcar();   // se espera a que quede en disco antes de seguir leyendo
        }
        if(total && n<total) throw new Error('red');
        await volcar();
        // la ficha del episodio, solo al final: hasta aquí no cuenta como descargado. Si había otra descarga suya, fuera sus partes.
        await _auTx(['eps','partes'], 'readwrite', tx=>{
          const eps = tx.objectStore('eps'), r0 = eps.get(id);
          r0.onsuccess = ()=>{ const ant = r0.result; if(ant && ant.pk && ant.pk!==est.pk) tx.objectStore('partes').delete(_auRango(ant.pk)); eps.put({id, de:_lsPerfil(''), item:it, tam:n, t:Date.now(), tipo, pk:est.pk, n:partes}); };
        });
        _auBajados.add(id); _aviso('Descargado: lo tienes en PodcastMood, también sin conexión.');
      }catch(e){
        try{ est.corte.abort(); }catch(_){ }   // deja de bajar si el fallo ha sido al guardar
        if(partes || _auSinSitio(e)) await _auBorrarPartes(est.pk);
        if(e.message==='cors') _confirmar('Este podcast no deja guardarse dentro de CineMood. ¿Abrir el audio fuera para descargarlo?', {aceptar:'Abrir'}).then(si=>{ if(si) window.open(it.u, '_blank', 'noopener'); });
        else if(e.name!=='AbortError') _aviso(_auSinSitio(e) ? 'No queda espacio en este aparato. Quita alguna descarga y vuelve a probar.' : 'La descarga se ha cortado. Inténtalo otra vez.', true);
      }
      _auBajando.delete(id); _auPintarBajada(id); if(typeof podPintarDescargas==='function') podPintarDescargas();
    }
    async function auBorrarDescarga(id){
      id = String(id);
      try{ await _auTx(['eps','partes'], 'readwrite', tx=>{ const eps = tx.objectStore('eps'), r = eps.get(id); r.onsuccess = ()=>{ const x = r.result; eps.delete(id); if(x && x.pk) tx.objectStore('partes').delete(_auRango(x.pk)); }; }); }catch(e){}
      _auBajados.delete(id); _auPintarBajada(id); if(typeof podPintarDescargas==='function') podPintarDescargas();
    }
    function auBajadaIco(id){ const b = _auBajando.get(String(id)); return b ? `<span class="au-anillo" style="--p:${b.p}">${_auIco('x')}</span>` : _auIco(_auBajados.has(String(id)) ? 'hecho' : 'bajar', _auBajados.has(String(id)) ? 'si' : ''); }
    function _auPintarBajada(id){ document.querySelectorAll(`[data-bajar="${CSS.escape(String(id))}"]`).forEach(b=>{ b.innerHTML = auBajadaIco(id) + (b.dataset.txt ? `<span>${_auBajando.has(String(id)) ? _auBajando.get(String(id)).p+' %' : _auBajados.has(String(id)) ? 'Descargado' : 'Descargar'}</span>` : ''); b.setAttribute('aria-label', _auBajando.has(String(id)) ? 'Cancelar descarga' : _auBajados.has(String(id)) ? 'Quitar descarga' : 'Descargar'); }); }

    // ── Cola ──
    function auEncolar(it){
      const q = auLeer('cola', []), i = q.findIndex(x=>x.id===it.id); if(i>=0) q.splice(i,1); else { const {desc, ...c} = it; q.push(c); }
      auGuardar('cola', q); _aviso(i>=0 ? 'Quitado de la cola.' : 'Añadido a la cola.'); _auPintar();
    }
    function auAbrirCola(){
      const q = auLeer('cola', []); window._auColaV = q;
      _fhAbrir('au-hoja', q.length ? `<div class="au-lista">${q.map((x,i)=>`<div class="au-fila"><button type="button" class="au-fila-b" onclick="_auColaPoner(${i})">${auArte(x)}<span class="au-fila-t"><b>${_escHtml(x.n)}</b><small>${_escHtml(x.pod||'')}</small></span></button><button type="button" class="au-ico" aria-label="Quitar de la cola" onclick="_auColaQuitar(${i})">${_auIco('x')}</button></div>`).join('')}</div>` : '<p class="au-vacio">No hay nada en la cola. Añade episodios con «A la cola» y sonarán uno detrás de otro.</p>', '', {tit:'A continuación', ico:_AUI.cola, color:'#5be8a4'});
    }
    function _auColaPoner(i){ const q = auLeer('cola', []), [s] = q.splice(i,1); auGuardar('cola', q); _fhCerrar('au-hoja'); if(s) auPoner(s); }
    function _auColaQuitar(i){ const q = auLeer('cola', []); q.splice(i,1); auGuardar('cola', q); auAbrirCola(); _auPintar(); }

    async function auCompartir(){
      const it = AU.item; if(!it) return; const url = it.t==='r' ? it.w || it.u : it.web || it.u, texto = it.t==='r' ? it.n : `${it.n} · ${it.pod}`;
      try{ if(navigator.share){ await navigator.share({title:it.n, text:texto, url}); return; } }catch(e){ return; }
      try{ await navigator.clipboard.writeText(`${texto} ${url}`); _aviso('Enlace copiado.'); }catch(e){}
    }

    // ══ PINTAR ═══════════════════════════════════════════════════════════
    const _auSonando = ()=>AU.estado==='suena' || AU.estado==='cargando';
    function _auSub(){ const it = AU.item, a = AU.ahora||{}; return AU.estado==='error' ? 'No responde' : AU.estado==='cargando' ? 'Conectando…' : it.t==='e' ? it.pod||'' : a.cancion ? `${a.artista} · ${a.cancion}` : a.programa || it.g || 'En directo'; }
    function _auPintar(entero){
      const mini = document.getElementById('au-mini'), it = AU.item;
      document.body.classList.toggle('con-audio', !!it);
      if('mediaSession' in navigator && it) navigator.mediaSession.playbackState = _auSonando() ? 'playing' : 'paused';
      // qué fila o tarjeta está sonando
      document.querySelectorAll('[data-au]').forEach(e=>{ const si = !!it && e.dataset.au===String(it.id); e.classList.toggle('au-on', si); e.classList.toggle('au-sonando', si && _auSonando()); });
      mundoBoton();
      if(!it){ mini.hidden = true; return; }
      const boton = _auSonando() ? 'pausa' : 'play';
      mini.hidden = false;
      mini.innerHTML = `<i class="au-mini-p" id="au-mini-p"></i><button type="button" class="au-mini-b" onclick="auAbrirGrande()" aria-label="Abrir el reproductor: ${_escHtml(it.n)}">${auArte({...it, l:(AU.ahora&&AU.ahora.arte)||it.l})}<span class="au-fila-t"><b>${_escHtml(it.n)}</b><small>${_escHtml(_auSub())}</small></span></button><button type="button" class="au-ico au-mini-play${AU.estado==='cargando' ? ' carga' : ''}" onclick="auAlternar()" aria-label="${_auSonando() ? 'Pausar' : 'Reproducir'}">${_auIco(boton)}</button><button type="button" class="au-ico" onclick="auCerrar()" aria-label="Cerrar el reproductor">${_auIco('x')}</button>`;
      if(document.getElementById('au-full').classList.contains('activo')) _auPintarGrande(entero);
      _auTic();
    }
    function _auPintarGrande(){
      const it = AU.item, c = document.getElementById('au-full-c'), sc = document.getElementById('au-full'); if(!it) return;
      const ep = it.t==='e', a = AU.ahora||{}, arte = a.arte || it.l, fav = ep ? podSigo(it.podId) : radioEsFav(it.id);
      const bg = document.getElementById('au-full-bg'), url = /^(https:|blob:)/.test(arte||'') ? `url("${String(arte).replace(/["\\\n]/g, encodeURIComponent)}")` : 'none'; if(bg.style.backgroundImage!==url) bg.style.backgroundImage = url;
      document.getElementById('au-full-k').textContent = ep ? 'PodcastMood' : 'RadioMood';
      const guardada = a.cancion && auLeer('canciones', []).some(x=>x.c===a.cancion && x.a===a.artista);
      const ya = Date.now()/1000, enCola = auLeer('cola', []).length;
      const caps = ep ? podCapitulos(it.desc) : [], sonadas = window._auSonadas = ep ? [] : auLeer('sonado', []).filter(x=>x.id===it.id && !(x.c===a.cancion && Date.now()-x.t<6e5)).slice(0,8);
      if(sonadas.length) auMusicaCompletar('sonado', sonadas, _auPintar);
      const arteK = String(arte||'')+it.id, ar = document.getElementById('au-full-arte');
      if(ar.dataset.k!==arteK){ ar.dataset.k = arteK; ar.innerHTML = `<span class="au-aro" aria-hidden="true"><i></i><i></i><i></i></span>${auArte({...it, l:arte}, 'grande')}`; }
      sc.classList.toggle('late', AU.estado==='suena'); sc.classList.toggle('es-ep', ep);
      const barra = c.querySelector('#au-barra'); if(barra && barra.dataset.arr) return;   // no se repinta mientras se arrastra la barra
      const pos = sc.scrollTop;
      c.innerHTML = `
        <div class="au-tit"><div class="au-tit-t">${ep ? '' : `<span class="au-directo${AU.estado==='suena' ? ' on' : ''}">${AU.estado==='cargando' ? 'Conectando' : AU.estado==='error' ? 'No responde' : 'En directo'}</span>`}<h2>${_escHtml(a.cancion || it.n)}</h2>${ep ? `<button type="button" class="au-pod-l" onclick="auCerrarGrande();podAbrir('${_escHtml(String(it.podId||''))}')">${_escHtml(it.pod||'')} ›</button>` : `<p>${_escHtml(a.cancion ? `${a.artista} · ${it.n}` : it.g||'')}</p>`}</div>
          <button type="button" class="au-ico au-fav${fav ? ' on' : ''}" onclick="${ep ? 'podSeguirActual()' : 'radioFavActual()'}" aria-pressed="${fav}" aria-label="${ep ? 'Seguir este podcast' : 'Emisora favorita'}">${_auIco('corazon')}</button></div>
        ${ep ? `<div class="au-barra-c"><input type="range" id="au-barra" min="0" max="1000" value="0" step="1" aria-label="Posición"><div class="au-tiempos"><span id="au-t0">0:00</span><span id="au-t1"></span></div></div>`
          : a.programa ? `<div class="au-prog"><b>${_escHtml(a.programa)}</b>${a.con ? `<small>${_escHtml(a.con)}</small>` : ''}<i><i style="width:${Math.min(100, Math.max(0, (ya-a.hi)/(a.hf-a.hi)*100)).toFixed(1)}%"></i></i>${a.luego ? `<small>Después: ${_escHtml(a.luego)}</small>` : ''}</div>` : ''}
        <div class="au-mandos">
          <button type="button" class="au-ico" onclick="${ep ? 'auSaltar(-15)' : 'auVecina(-1)'}" aria-label="${ep ? 'Retroceder 15 segundos' : 'Emisora anterior'}"${!ep && AU.lista.length<2 ? ' disabled' : ''}>${ep ? '<b>−15</b>' : _auIco('ant')}</button>
          <button type="button" class="au-play${AU.estado==='cargando' ? ' carga' : ''}" onclick="auAlternar()" aria-label="${_auSonando() ? 'Pausar' : 'Reproducir'}">${_auIco(_auSonando() ? 'pausa' : 'play')}</button>
          <button type="button" class="au-ico" onclick="${ep ? 'auSaltar(30)' : 'auVecina(1)'}" aria-label="${ep ? 'Avanzar 30 segundos' : 'Emisora siguiente'}"${!ep && AU.lista.length<2 ? ' disabled' : ''}>${ep ? '<b>+30</b>' : _auIco('sig')}</button>
        </div>
        <div class="au-extras">
          <button type="button" onclick="auAbrirTemp()" id="au-temp"></button>
          ${ep ? `<button type="button" onclick="auAbrirVel()"><b class="au-vel">${String(AU.vel).replace('.',',')}×</b><span>Velocidad</span></button><button type="button" onclick="auAbrirCola()">${_auIco('cola')}<span>Cola${enCola ? ' · '+enCola : ''}</span></button><button type="button" data-bajar="${_escHtml(String(it.id))}" data-txt="1" onclick="auBajar1(AU.item)"></button>`
            : `<button type="button" onclick="auGuardarCancion()"${a.cancion ? '' : ' disabled'} class="${guardada ? 'on' : ''}">${_auIco('nota')}<span>${guardada ? 'Guardada' : 'Guardar canción'}</span></button>${a.cancion ? `${a.musica===undefined ? `<button type="button" disabled>${_auIco('fuera')}<span>Buscando…</span></button>` : `<a ${auMusicaAttrs({u:a.musica, a:a.artista, c:a.cancion})}>${_auIco('fuera')}<span>Apple Music</span></a>`}` : ''}`}
          <button type="button" onclick="auCompartir()">${_auIco('compartir')}<span>Compartir</span></button>
        </div>
        ${sonadas.length ? `<h3 class="au-h">Ha sonado</h3><div class="au-sonado">${sonadas.map((x,i)=>{ const g = auLeer('canciones', []).some(y=>y.c===x.c && y.a===x.a); return `<div><time>${new Date(x.t).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}</time><a ${auMusicaAttrs(x)} aria-label="Abrir ${_escHtml(x.c)} en Apple Music"><b>${_escHtml(x.c)}</b><small>${_escHtml(x.a)}</small></a><button type="button" class="au-ico au-fav${g ? ' on' : ''}" aria-pressed="${g}" aria-label="Guardar ${_escHtml(x.c)}" onclick="auGuardarSonada(${i})">${_auIco('corazon')}</button></div>`; }).join('')}</div>` : ''}
        ${caps.length ? `<h3 class="au-h">Capítulos</h3><div class="au-caps">${caps.map(x=>`<button type="button" onclick="auIrA(${x.s})"><span>${auDur(x.s)}</span>${_escHtml(x.t)}</button>`).join('')}</div>` : ''}
        ${ep && it.desc ? `<h3 class="au-h">Sobre el episodio</h3><p class="au-desc">${_escHtml(it.desc)}</p>` : ''}`;
      sc.scrollTop = pos;
      if(ep) _auPintarBajada(it.id);
      const b = c.querySelector('#au-barra');
      if(b){ b.addEventListener('input', ()=>{ b.dataset.arr = '1'; b.style.setProperty('--v', b.value/10+'%'); const d = AU.el?.duration; if(isFinite(d)) document.getElementById('au-t0').textContent = auDur(b.value/1000*d); });
        b.addEventListener('change', ()=>{ delete b.dataset.arr; const d = AU.el?.duration; if(isFinite(d)) auIrA(b.value/1000*d); _auPosicion(); }); }
      _auPintarTemp(); _auTic();
    }
    function _auPintarTemp(){
      const b = document.getElementById('au-temp'); if(!b) return; const on = AU.finMs || AU.finEp;
      b.classList.toggle('on', !!on); b.innerHTML = _auIco('luna')+`<span>${AU.finEp ? 'Al terminar' : AU.finMs ? Math.max(1, Math.ceil((AU.finMs-Date.now())/60000))+' min' : 'Temporizador'}</span>`;
    }
    function _auTic(){
      const a = AU.el, it = AU.item; if(!a || !it) return;
      if(AU.finMs){ if(Date.now()>=AU.finMs) _auApagar(); else if(Date.now()-(AU.tempT||0)>5000){ AU.tempT = Date.now(); _auPintarTemp(); } }
      if(it.t!=='e') return;
      _auProgreso(); const g = auProg(it.id), d = isFinite(a.duration) && a.duration ? a.duration : it.d||0, s = isFinite(a.duration) ? a.currentTime : AU.irA ?? (g && !g.fin ? g.s : 0), p = d ? s/d : 0;
      const m = document.getElementById('au-mini-p'); if(m) m.style.transform = `scaleX(${p.toFixed(4)})`;
      const b = document.getElementById('au-barra'); if(!b || b.dataset.arr) return;
      b.value = Math.round(p*1000); b.style.setProperty('--v', (p*100).toFixed(2)+'%'); b.setAttribute('aria-valuetext', auDur(s));
      document.getElementById('au-t0').textContent = auDur(s); document.getElementById('au-t1').textContent = d ? '−'+auDur(d-s) : '';
    }

    // ── Reproductor grande: sube desde abajo y se cierra arrastrándolo con el dedo ──
    function auAbrirGrande(){
      const f = document.getElementById('au-full'); if(!AU.item || f.classList.contains('activo')) return;
      f.style.transform = ''; f.classList.add('activo'); f.scrollTop = 0; document.documentElement.classList.add('au-fijo'); f._foco = document.activeElement;
      _auPintarGrande(); void f.offsetWidth; f.classList.add('dentro'); f.focus({preventScroll:true});
    }
    function auCerrarGrande(){
      const f = document.getElementById('au-full'); if(!f.classList.contains('activo')) return;
      f.style.transform = ''; f.classList.remove('dentro','activo'); document.documentElement.classList.remove('au-fijo');
      if(f._foco && f._foco.isConnected) f._foco.focus({preventScroll:true});
    }
    (function(){
      const f = document.getElementById('au-full'), z = document.getElementById('au-full-z');
      let y0 = null, x0 = 0, eje = '', dx = 0, dy = 0, t = 0, v = 0, yv = 0; const art = document.getElementById('au-full-arte');
      z.addEventListener('pointerdown', e=>{ if(e.target.closest('button') || (e.pointerType==='mouse' && e.button)) return; y0 = e.clientY; x0 = e.clientX; eje = ''; dx = 0; art.style.transition = 'none'; yv = y0; t = e.timeStamp; v = dy = 0; z.setPointerCapture(e.pointerId); f.classList.add('arrastra'); });
      z.addEventListener('pointermove', e=>{
        if(y0===null) return; const d = e.clientY-y0, dt = e.timeStamp-t, lx = e.clientX-x0;
        if(!eje && Math.hypot(lx,d)>8) eje = Math.abs(lx)>Math.abs(d) && AU.item?.t==='r' && AU.lista.length>1 ? 'x' : 'y';
        if(eje==='x'){ dx = lx; art.style.transform = `translateX(${lx}px) rotate(${(lx*.03).toFixed(2)}deg)`; art.style.opacity = Math.max(.3, 1-Math.abs(lx)/420); return; }
        if(dt>0){ v = (e.clientY-yv)/dt; yv = e.clientY; t = e.timeStamp; }
        if(d<0){ dy = 0; f.style.transform = ''; f.scrollTop = -d; } else { dy = d; f.style.transform = `translateY(${d}px)`; }
      });
      const fin = ()=>{ if(y0===null) return; y0 = null; f.classList.remove('arrastra');
        if(eje==='x'){ const pasa = Math.abs(dx)>70, s = Math.sign(dx); art.style.transition = 'transform .18s ease-out, opacity .18s'; if(!pasa){ art.style.transform = art.style.opacity = ''; return; }
          art.style.transform = `translateX(${s*110}%)`; art.style.opacity = 0; setTimeout(()=>{ auVecina(-s); art.style.transition = 'none'; art.style.transform = `translateX(${-s*60}%)`; void art.offsetWidth; art.style.transition = 'transform .32s cubic-bezier(.22,1,.36,1), opacity .25s'; art.style.transform = art.style.opacity = ''; }, 170); return; } if(dy>140 || (dy>20 && v>.5)) auCerrarGrande(); else f.style.transform = ''; };
      z.addEventListener('pointerup', fin); z.addEventListener('pointercancel', fin);
      document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !_hojas.length && f.classList.contains('activo')) auCerrarGrande(); });
    })();

    // ── Piezas comunes de las dos pantallas ──
    const _auReg = new Map();   // lo que hay pintado: id → item (los botones solo llevan el id)
    function auApuntar(l){ l.forEach(x=>_auReg.set(String(x.id), x)); return l; }
    function auTocar(id, grupo){ const it = _auReg.get(String(id)); if(it) auPoner(it, grupo && window._auGrupos?.[grupo]); }
    function auGrupo(k, l){ (window._auGrupos = window._auGrupos||{})[k] = auApuntar(l); return l; }
    const auOnda = '<span class="au-onda" aria-hidden="true"><i></i><i></i><i></i></span>';
    function auFilaCab(t, sub, accion, txt){ return `<div class="desc-fila-cab"><div><h3>${_escHtml(t)}</h3>${sub ? `<p class="au-sub">${_escHtml(sub)}</p>` : ''}</div>${accion ? `<button type="button" class="au-todo" onclick="${accion}">${txt||'Ver todo'} ›</button>` : ''}</div>`; }
    const auHuecos = (n, c)=>`<div class="desc-scroll">${`<span class="au-hueco ${c||''}"></span>`.repeat(n)}</div>`;
    // Listas largas: al acercarse al final pide la página siguiente. «pedir» añade y devuelve true si ya no queda nada.
    function auMas(el, pedir){
      if(el._auIo) el._auIo.disconnect();
      const f = document.createElement('div'); f.className = 'au-mas'; f.setAttribute('role','status'); el.after(f);
      if(el._auFin) el._auFin.remove(); el._auFin = f;
      let ocupado = false;
      const ir = async ()=>{
        if(ocupado || el._auFin!==f) return; ocupado = true; f.innerHTML = '<span class="au-hueco fila"></span>'.repeat(2);
        try{
          const fin = await pedir(); if(el._auFin!==f) return;
          f.innerHTML = ''; _auPintar();
          if(fin){ auMasFin(el); return; }
          io.unobserve(f); io.observe(f);   // si aún se ve el final, vuelve a pedir
        }catch(e){ if(el._auFin===f){ f.innerHTML = `<p>${auError(e)}</p><button type="button" class="ml-secundario">Cargar más</button>`; f.lastChild.onclick = ()=>{ ocupado = false; ir(); }; } return; }
        ocupado = false;
      };
      const io = el._auIo = new IntersectionObserver(x=>{ if(x.some(y=>y.isIntersecting)) ir(); }, {rootMargin:'700px 0px'}); io.observe(f);
    }
    function auMasFin(el){ if(el._auIo) el._auIo.disconnect(); if(el._auFin) el._auFin.remove(); el._auIo = el._auFin = null; }
    function auAtras(){ if(_navEstado().i>0) history.back(); else irA('p-cuenta', true); }
    document.addEventListener('DOMContentLoaded', ()=>auDescargas()); if(document.readyState!=='loading') auDescargas();
