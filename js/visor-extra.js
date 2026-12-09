// CineMood · Extras del reproductor web (los mismos de la app de Android TV 3.10)
// (Se carga como script clásico después de reproductor.js y subtitulos.js: todo comparte el mismo ámbito global.)
//
//  · Omitir intro y resumen, y aviso de escena tras los créditos (IntroDB, a través de la función «introdb-proxy»).
//  · Panel «Más»: velocidad, formato de imagen, saltar intro solo y sincronía del subtítulo.
//  · Subtítulos recordados por serie y perfil: el siguiente capítulo empieza con los mismos.

    const VX = {turno:0, ctx:null, seg:null, saltados:new Set(), retraso:0};
    const VX_FORMATOS = [['contain','Original'],['cover','Ampliar'],['fill','Estirar']];
    const VX_VELOCIDADES = [0.75, 1, 1.25, 1.5, 2];
    const INTRODB_PROXY = typeof TMDB_PROXY==='string' ? TMDB_PROXY.replace('tmdb-proxy', 'introdb-proxy') : '';

    const _vxLs = (k, def)=>{ try{ const v = localStorage.getItem(k); return v==null ? def : v; }catch(e){ return def; } };
    const _vxLsPon = (k, v)=>{ try{ localStorage.setItem(k, v); }catch(e){} };
    const _vxSaltarSolo = ()=>_vxLs('cm:saltarSolo','0')==='1';
    const _vxFormato = ()=>{ const f = _vxLs('cm:formatoImagen','contain'); return VX_FORMATOS.some(x=>x[0]===f) ? f : 'contain'; };

    // ── Al abrir y cerrar el reproductor (lo llama reproductor.js) ──
    function _visorExtraPreparar(ctx){
      const v = document.getElementById('visor-video');
      const mio = ++VX.turno;
      VX.ctx = ctx; VX.seg = null; VX.saltados = new Set(); VX.retraso = 0;
      v.style.objectFit = _vxFormato();
      const vel = window._visorVel || 1;
      v.defaultPlaybackRate = vel; v.playbackRate = vel;
      _vxBoton(null);
      const p = document.getElementById('visor-mas'); if(p) p.hidden = true;
      const b = document.getElementById('visor-mas-btn'); if(b) b.setAttribute('aria-expanded','false');
      if(ctx.tipo==='tv' && ctx.season!=null && ctx.episode!=null){
        _vxSegmentos(ctx).then(s=>{ if(mio===VX.turno) VX.seg = s; });
        _vxSubRecordado(ctx, mio);
      }
    }
    function _visorExtraCerrar(){ VX.turno++; VX.ctx = null; VX.seg = null; _vxBoton(null); }

    // ── IntroDB ──
    async function _vxSegmentos(ctx){
      if(!INTRODB_PROXY || window._introdbSinServicio) return null;
      try{
        const imdb = await _imdbIdDe('tv', ctx.tmdbId);
        const {data} = await sb.auth.getSession(), t = data && data.session && data.session.access_token;
        if(!t) return null;
        const r = await fetch(`${INTRODB_PROXY}?i=${encodeURIComponent(imdb)}&s=${ctx.season}&e=${ctx.episode}`,
          {headers:{Authorization:'Bearer '+t, apikey:SUPABASE_KEY}, credentials:'omit', referrerPolicy:'no-referrer'});
        // Función aún sin desplegar: no se vuelve a preguntar en esta visita
        if(r.status===404 || r.status===503){ window._introdbSinServicio = true; return null; }
        if(!r.ok) return null;
        const d = await r.json();
        const tramo = x => x && isFinite(x.ini) ? {ini:x.ini/1000, fin: x.fin!=null && isFinite(x.fin) ? x.fin/1000 : Infinity} : null;
        return {intro:tramo(d.intro), resumen:tramo(d.resumen), creditos:tramo(d.creditos), post:tramo(d.post)};
      }catch(e){ return null; }
    }
    const _vxDentro = (t, x)=>x && t >= x.ini && t < x.fin - 1;

    function _vxRevisar(){
      const v = document.getElementById('visor-video'), s = VX.seg;
      if(!s || !VX.ctx || !document.getElementById('visor').classList.contains('activo')) return _vxBoton(null);
      const t = v.currentTime, dur = isFinite(v.duration) ? v.duration : 0;
      const tramo = _vxDentro(t, s.resumen) ? ['resumen', s.resumen] : _vxDentro(t, s.intro) ? ['intro', s.intro] : null;
      if(tramo){
        if(_vxSaltarSolo() && !VX.saltados.has(tramo[0])){
          VX.saltados.add(tramo[0]);
          _vxIr(tramo[1].fin);
          _vxAviso(tramo[0]==='intro' ? 'Intro omitida' : 'Resumen omitido');
          return _vxBoton(null);
        }
        return _vxBoton(tramo[0]==='intro' ? 'Omitir intro' : 'Omitir resumen', ()=>_vxIr(tramo[1].fin));
      }
      // Escena tras los créditos: durante los créditos, un botón lleva directo a ella
      const p = s.post, c = s.creditos;
      if(p && c && dur && p.ini > dur/2 && p.ini < dur && c.ini > dur/2 && t >= c.ini && t < p.ini)
        return _vxBoton('🎬 Escena tras los créditos', ()=>{ v.currentTime = p.ini; _vxBoton(null); });
      _vxBoton(null);
    }
    function _vxIr(seg){
      const v = document.getElementById('visor-video');
      const dur = isFinite(v.duration) ? v.duration : Infinity;
      if(!isFinite(seg) && !isFinite(dur)) return;
      v.currentTime = Math.min(seg, dur - 1);
    }
    function _vxBoton(texto, accion){
      const b = document.getElementById('visor-saltar'); if(!b) return;
      // Con un panel abierto no se pone encima
      const panel = ['visor-subs','visor-temp','visor-mas'].some(id=>{ const x = document.getElementById(id); return x && !x.hidden; });
      if(!texto || panel){ b.hidden = true; b.onclick = null; return; }
      if(b.textContent !== texto) b.textContent = texto;
      b.onclick = accion; b.hidden = false;
    }
    function _vxAviso(t){
      const m = document.getElementById('visor-saltar-aviso'); if(!m) return;
      m.textContent = t; m.hidden = false;
      clearTimeout(m._tm); m._tm = setTimeout(()=>{ m.hidden = true; }, 2500);
    }

    // ── Panel «Más» ──
    function _visorMasAlternar(){
      const panel = document.getElementById('visor-mas'), btn = document.getElementById('visor-mas-btn');
      ['visor-subs','visor-temp'].forEach(id=>{ const x = document.getElementById(id); if(x) x.hidden = true; });
      ['visor-subs-btn','visor-temp-btn'].forEach(id=>{ const x = document.getElementById(id); if(x) x.setAttribute('aria-expanded','false'); });
      if(!panel.hidden){ panel.hidden = true; btn.setAttribute('aria-expanded','false'); return; }
      _vxPintarMas(); panel.hidden = false; btn.setAttribute('aria-expanded','true'); _vxBoton(null);
    }
    function _vxPintarMas(){
      const panel = document.getElementById('visor-mas'), v = document.getElementById('visor-video');
      const op = (txt, activo, fn)=>_fEl('button',{type:'button',class:'visor-subs-op'+(activo?' activo':''),'aria-pressed':activo?'true':'false',onclick:()=>{ fn(); _vxPintarMas(); }}, txt);
      const fila = (...hijos)=>_fEl('div',{class:'visor-mas-fila'}, ...hijos);
      const vel = v.playbackRate || 1;
      const velTxt = x => String(x).replace('.', ',') + 'x';
      const pista = v.querySelector('track[data-cm-sub]');
      const ret = VX.retraso;
      panel.replaceChildren(
        _fEl('p',{class:'visor-mas-tit'},'Velocidad'),
        fila(...VX_VELOCIDADES.map(x=>op(velTxt(x), Math.abs(vel-x)<0.01, ()=>{ window._visorVel = x; v.defaultPlaybackRate = x; v.playbackRate = x; }))),
        _fEl('p',{class:'visor-mas-tit'},'Imagen'),
        fila(...VX_FORMATOS.map(([f,n])=>op(n, _vxFormato()===f, ()=>{ _vxLsPon('cm:formatoImagen', f); v.style.objectFit = f; }))),
        pista ? _fEl('p',{class:'visor-mas-tit'},'Sincronía del subtítulo') : null,
        pista ? fila(op('−0,5 s', false, ()=>_vxRetraso(-0.5)),
          op(ret===0 ? '0 s' : '↺ '+(ret>0?'+':'')+ret.toFixed(1).replace('.',',')+' s', ret===0, ()=>_vxRetraso(-ret)),
          op('+0,5 s', false, ()=>_vxRetraso(0.5))) : null,
        _fEl('p',{class:'visor-mas-tit'},'Intro y resumen'),
        fila(op('Botón', !_vxSaltarSolo(), ()=>_vxLsPon('cm:saltarSolo','0')), op('Saltar solos', _vxSaltarSolo(), ()=>_vxLsPon('cm:saltarSolo','1'))));
    }
    // Mueve todas las frases del subtítulo (positivo: salen más tarde). No hace falta recargar el vídeo.
    function _vxRetraso(d){
      const pista = document.querySelector('#visor-video track[data-cm-sub]');
      const cues = pista && pista.track && pista.track.cues; if(!cues) return;
      for(const c of Array.from(cues)){ c.startTime = Math.max(0, c.startTime + d); c.endTime = Math.max(c.startTime + 0.1, c.endTime + d); }
      VX.retraso = Math.round((VX.retraso + d)*10)/10;
    }
    function _visorRetrasoReset(){ VX.retraso = 0; }

    // ── Subtítulos recordados por serie ──
    const _vxClavePistas = ctx => `cm:pistas:${perfilActivo||'x'}:${ctx.tmdbId}`;
    function _pistasRecordar(ctx, sub){
      if(!ctx || ctx.tipo!=='tv') return;
      _vxLsPon(_vxClavePistas(ctx), JSON.stringify({s: sub}));
    }
    async function _vxSubRecordado(ctx, mio){
      let m = null; try{ m = JSON.parse(_vxLs(_vxClavePistas(ctx), 'null')); }catch(e){}
      if(!m || !m.s || m.s==='off') return;
      try{
        const imdb = await _imdbIdDe('tv', ctx.tmdbId);
        const id = `${imdb}:${ctx.season}:${ctx.episode}`;
        const addons = addonsLeer().filter(a=>_addonManeja(a,'subtitles','series',id));
        for(const a of addons){
          if(mio!==VX.turno) return;
          try{
            const d = await _fetchAddon(_addonUrl(a,'subtitles','series',id));
            const x = (Array.isArray(d && d.subtitles) ? d.subtitles : []).find(x=>x && _urlSegura(x.url) && _vxIdioma(x.lang)===m.s);
            if(x){
              if(mio!==VX.turno || !_subs.ctx) return;
              const estado = _fEl('p',{});   // sin panel abierto: el aviso no se enseña
              _subtitulosCargar(x, estado, _subs.ctx, ++_subs.turno, true);
              return;
            }
          }catch(e){}
        }
      }catch(e){}
    }
    // «es», «spa», «es-ES»… → «spa»
    function _vxIdioma(l){
      l = String(l||'').trim().toLowerCase(); if(!l) return '';
      const m = {es:'spa',esp:'spa',spa:'spa','es-es':'spa','es-419':'spa',en:'eng',eng:'eng',fr:'fra',fre:'fra',fra:'fra',de:'deu',ger:'deu',deu:'deu',it:'ita',ita:'ita',pt:'por',por:'por',pob:'pob','pt-br':'pob'};
      return m[l] || l;
    }

    // Un panel abierto cierra los demás
    (()=>{
      const cerrarMas = ()=>{ const p = document.getElementById('visor-mas'), b = document.getElementById('visor-mas-btn'); if(p) p.hidden = true; if(b) b.setAttribute('aria-expanded','false'); };
      ['_subtitulosAlternar','_temporizadorAlternar'].forEach(n=>{
        const f = window[n]; if(typeof f!=='function' || f._vx) return;
        window[n] = function(){ cerrarMas(); return f.apply(this, arguments); };
        window[n]._vx = true;
      });
      document.getElementById('visor-video')?.addEventListener('timeupdate', _vxRevisar);
    })();
