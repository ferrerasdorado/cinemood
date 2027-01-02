// CineMood · Esta noche
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    // ══ ESTA NOCHE: lo que más te va a gustar de lo que tienes en tus plataformas, a la medida de tu tiempo ══
    function _nocheOpts(){
      let o = null; try{ o = JSON.parse(localStorage.getItem('cm:noche')||'null'); }catch(e){}
      o = o || {}; const prov = _descPlataforma();
      return {min: [0,90,120,150].includes(o.min) ? o.min : 0, tipo: ['movie','tv','todo'].includes(o.tipo) ? o.tipo : 'todo', plats: Array.isArray(o.plats) ? o.plats : (prov && prov!=='gratis' ? prov.split('|') : [])};   // «Mis plataformas» llega como «8|119»: una a una
    }
    function _nocheMomento(){ const h = new Date().getHours(); return h<6 ? 'Esta noche' : h<14 ? 'Hoy' : h<20 ? 'Esta tarde' : 'Esta noche'; }
    const _nocheHora = min => { const d = new Date(Date.now()+min*60e3); return d.toLocaleTimeString('es-ES', {hour:'2-digit', minute:'2-digit'}); };
    // El último mazo se guarda también en el dispositivo: al abrir la app, Inicio lo pinta al momento
    // y el nuevo se calcula detrás (calcularlo son decenas de consultas al catálogo)
    const _NOCHE_FRESCO = 30*60e3, _NOCHE_GUARDADO = 24*3600e3;
    function _nocheClave(){ const uid = sesionActual?.user.id; return uid ? `cm:nocheMazo:${uid}:${perfilActivo||''}:${JSON.stringify(_nocheOpts())}` : null; }
    function _nocheLeerGuardado(clave){
      try{
        const c = JSON.parse(localStorage.getItem(clave)||'null');
        if(!c || !Array.isArray(c.mazo) || Date.now()-c.t > _NOCHE_GUARDADO) return null;
        const vistos = window.idsVistosSet || new Set();
        c.mazo = c.mazo.filter(x=>!vistos.has(`${x.id}-${x._tipo}`) && !esOculta(x.id, x._tipo));
        return c;
      }catch(e){ return null; }
    }
    function _nocheGuardar(res){
      try{
        Object.keys(localStorage).filter(k=>k.startsWith('cm:nocheMazo:') && k!==res.clave).forEach(k=>localStorage.removeItem(k));
        localStorage.setItem(res.clave, JSON.stringify(res));
      }catch(e){}
    }
    async function _nocheMazo(forzar, alAdelanto){
      const o = _nocheOpts(), uid = sesionActual?.user.id; if(!uid) return null;
      const clave = _nocheClave();
      if(!forzar){
        if(window._noche && window._noche.clave===clave && Date.now()-window._noche.t < _NOCHE_FRESCO) return window._noche;
        const c = _nocheLeerGuardado(clave); if(c && Date.now()-c.t < _NOCHE_FRESCO){ window._noche = c; return c; }
      }
      if(window._nocheCalculando && window._nocheCalculando.clave===clave) return window._nocheCalculando.p;
      const p = _nocheCalcular(o, uid, clave, alAdelanto).finally(()=>{ if(window._nocheCalculando && window._nocheCalculando.p===p) window._nocheCalculando = null; });
      window._nocheCalculando = {clave, p};
      return p;
    }
    async function _nocheCalcular(o, uid, clave, alAdelanto){
      const m = await _modeloNotaObtener().catch(()=>null);
      if(!m || !m.fit) return {clave, t:Date.now(), mazo:[], sinModelo:true, notas: m ? m.muestras.length : 0}; // (con menos de 8 notas)
      const plats = o.plats.length ? o.plats : DESC_PLATAFORMAS.map(x=>x[0]).filter(Boolean);
      const pq = `&watch_region=ES&with_watch_providers=${plats.join('|')}&with_watch_monetization_types=flatrate`;
      const tipos = o.tipo==='todo' ? ['movie','tv'] : [o.tipo], rutas = [];
      tipos.forEach(t=>{
        const rt = t==='movie' ? `&with_runtime.gte=65${o.min ? `&with_runtime.lte=${o.min}` : ''}` : '';
        const sin = t==='movie' ? '99,10770,16' : '10763,10764,10767,99,16,10762';   // sin documentales, realities ni dibujos animados
        [1,2,3].forEach(pg=>rutas.push([t, `/discover/${t}&language=es-ES${pq}${rt}&without_genres=${sin}&sort_by=popularity.desc&vote_count.gte=${t==='movie'?150:80}&page=${pg}`]));
        [1,2].forEach(pg=>rutas.push([t, `/discover/${t}&language=es-ES${pq}${rt}&without_genres=${sin}&sort_by=vote_average.desc&vote_count.gte=${t==='movie'?600:250}&page=${pg}`]));
        // lo nuevo de los últimos 4 meses, para que no salga siempre lo mismo
        const f = t==='movie' ? 'primary_release_date' : 'first_air_date', hoy = _hoyISO(), desde = new Date(Date.now()-120*864e5).toISOString().slice(0,10);
        rutas.push([t+':nuevo', `/discover/${t}&language=es-ES${pq}${rt}&without_genres=${sin}&sort_by=popularity.desc&${f}.gte=${desde}&${f}.lte=${hoy}&vote_count.gte=${t==='movie'?30:15}&page=1`]);
      });
      // «Para ti»: recomendaciones a partir de lo que más te ha gustado (luego se mira que estén en tus plataformas)
      const pParaTi = typeof _candidatosParaTi==='function'
        ? Promise.all(tipos.map(t=>_candidatosParaTi(t, {nSemillas:6, maxPorSemilla:3, conHistorial:false}).catch(()=>null))).then(l=>l.flat().filter(Boolean).map(x=>({...x, _paraTi:true})))
        : Promise.resolve([]);
      const listas = await Promise.all(rutas.map(([t,r])=>_tmdbJson(r).then(d=>(d.results||[]).map(x=>({...x, _tipo:t.split(':')[0], _nuevo:t.endsWith(':nuevo'), title:x.title||x.name, release_date:x.release_date||x.first_air_date}))).catch(()=>[])));
      let pend = [];
      try{ const r = await sb.from('mi_biblioteca').select('tmdb_id,tipo,titulo,poster_path,anio,visto,pendiente').eq('user_id', uid).eq('perfil_id', perfilActivo).eq('pendiente', true); pend = (r.data||[]).filter(x=>!x.visto && tipos.includes(x.tipo)); }catch(e){}
      const vistos = window.idsVistosSet || new Set(), ya = new Set(), cands = [];
      const meter = x => { const k = `${x.id}-${x._tipo}`; if(ya.has(k) || vistos.has(k) || esOculta(x.id, x._tipo) || (x._tipo==='tv' && esAbandonada(x.id))) return; ya.add(k); cands.push(x); };
      pend.forEach(x=>meter({id:x.tmdb_id, _tipo:x.tipo, title:x.titulo, poster_path:x.poster_path, release_date:x.anio ? x.anio+'-01-01' : '', _pend:true}));
      const paraTi = await pParaTi;
      [...listas.flat(), ...paraTi].filter(x=>(x.backdrop_path || x.poster_path) && !(x.genre_ids||[]).some(g=>g===16||g===10762)).forEach(meter);
      const rapida = x => { const v = _notaRapida(x); return (v==null ? m.fit.media : v) + (x._pend ? 0.35 : 0); };
      const orden = cands.map(x=>({x, v:rapida(x)})).sort((a,b)=>b.v-a.v).map(o=>o.x);
      // las 16 que más te van a gustar y, aparte, las 4 mejores novedades (si no, ganan siempre los clásicos)
      // y hasta 12 de «Para ti» (muchas no estarán en tus plataformas y se caen al comprobarlo)
      const top = orden.slice(0,16), resto = orden.slice(16);
      resto.filter(x=>x._nuevo).slice(0,4).forEach(x=>top.push(x));
      resto.filter(x=>x._paraTi && !top.includes(x)).slice(0,12).forEach(x=>top.push(x));
      const nombresPlat = {}; DESC_PLATAFORMAS.forEach(([id,n])=>{ if(id) nombresPlat[id] = n; });
      // Con «alAdelanto», en cuanto están las primeras candidatas (las que mejor pintan) se enseña ya la mejor de ellas
      const listas5 = [], nPrimeras = Math.min(5, top.length); let hechas = 0;
      const adelantar = v=>{ if(v) listas5.push(v); if(++hechas===nPrimeras && alAdelanto && listas5.length && clave===_nocheClave()) try{ alAdelanto({clave, t:Date.now(), mazo:listas5.slice().sort((a,b)=>b.score-a.score), i:0}); }catch(e){} return v; };
      const mazo = (await _fetchEnLotes(top, async x=>adelantar(await (async ()=>{
        try{
          // Una sola petición por título: detalle + créditos + plataformas (append_to_response).
          const d = await _tmdbJson(`/${x._tipo}/${x.id}&language=es-ES&append_to_response=credits,watch/providers`).catch(()=>null);
          if(!d || !d.id) return null;
          const pak = {detalle:d, creditos:d.credits||{}};
          const prov = d['watch/providers'] || await _tmdbJson(`/${x._tipo}/${x.id}/watch/providers`).catch(()=>({}));
          const enES = ((prov.results||{}).ES||{}).flatrate || [];
          const donde = enES.filter(pv=>plats.includes(String(pv.provider_id)));
          if(!donde.length) return null;
          const dur = x._tipo==='movie' ? (d.runtime||0) : ((d.episode_run_time||[])[0] || d.last_episode_to_air?.runtime || 0);
          if(x._tipo==='movie' && o.min && dur > o.min) return null;
          const info = _infoDesdePak(x._tipo, pak); _piGuardar(x._tipo, x.id, info);
          const pr = _notaPredecir(m.fit, x._tipo, info); if(!pr) return null;
          window._prevCache.set(`${x.id}-${x._tipo}`, {t:m.t, v:pr.nota});
          const fuertes = pr.partes.filter(q=>q.a>=0.15).sort((a,b)=>b.a-a.a).slice(0,2);
          const dirs = {}; if(info.d?.id) dirs[info.d.id] = info.d.n;
          const porque = await Promise.all(fuertes.map(q=>_notaNombreRasgo(q.k, dirs)));
          return {id:x.id, _tipo:x._tipo, title:d.title||d.name||x.title, poster_path:d.poster_path||x.poster_path, backdrop_path:d.backdrop_path||x.backdrop_path, release_date:d.release_date||d.first_air_date||'',
            vote_average:d.vote_average, nota:pr.nota, score:pr.nota+(x._pend?0.35:0), pend:!!x._pend, dur, temps:d.number_of_seasons||0,
            generos:(d.genres||[]).slice(0,2).map(g=>g.name), donde: donde.slice(0,2).map(pv=>({n: nombresPlat[String(pv.provider_id)] || pv.provider_name, logo: pv.logo_path})), porque, porqueDe: x._porque||''};
        }catch(e){ return null; }
      })()), 5)).filter(Boolean).sort((a,b)=>b.score-a.score);
      const res = {clave, t:Date.now(), mazo, i:0};
      if(clave===_nocheClave()){ window._noche = res; if(mazo.length) _nocheGuardar(res); }
      return res;
    }
    function _nocheTarjeta(x, enInicio){
      const fin = x._tipo==='movie' && x.dur ? `Dura ${formatDuracion(x.dur)} · si empiezas ya, acabas a las ${_nocheHora(x.dur)}` : x._tipo==='tv' ? `Serie${x.temps ? ` de ${x.temps} ${x.temps===1?'temporada':'temporadas'}` : ''}${x.dur ? ` · episodios de ${x.dur} min` : ''}` : '';
      const donde = x.donde.map(d=>`${d.logo ? `<img src="https://image.tmdb.org/t/p/w92${d.logo}" alt="">` : ''}${_escHtml(d.n)}`).join(' · ');
      const img = x.backdrop_path ? `https://image.tmdb.org/t/p/${_TAM_FONDO}${x.backdrop_path}` : `https://image.tmdb.org/t/p/w780${x.poster_path}`;
      const porque = x.porqueDe ? `Porque te gustó ${_escHtml(x.porqueDe)}` : x.porque.length ? `Porque te suele gustar ${x.porque.map(_escHtml).join(' y ')}` : '';
      const anyo = (x.release_date||'').slice(0,4);
      const genEls = [anyo, ...x.generos.slice(0,2)].filter(Boolean).map(g=>`<span>${_escHtml(g)}</span>`).join('');
      const runTxt = x._tipo==='movie' && x.dur ? formatDuracion(x.dur)
        : x._tipo==='tv' ? (x.temps ? `${x.temps} ${x.temps===1?'temporada':'temporadas'}` : 'Serie') : '';
      const plat0 = (x.donde && x.donde[0]) || null;
      const platChip = plat0 ? `<span class="chip">${plat0.logo ? `<img src="https://image.tmdb.org/t/p/w92${plat0.logo}" alt="">` : ''}${_escHtml(plat0.n)}</span>` : '';
      const runChip = runTxt ? `<span class="chip">${_escHtml(runTxt)}</span>` : '';
      return `<div class="noche-hero" onclick="nocheFicha()">
        <div class="noche-fondo" style="background-image:url('${img}')" aria-hidden="true"></div>
        <div class="noche-in">
          <div class="noche-k">${_nocheMomento()}${enInicio ? ', te propongo' : ''}${x.pend ? ' · de tu lista' : ''}</div>
          <div class="noche-t">${_escHtml(x.title)}</div>
          ${genEls ? `<div class="noche-genres">${genEls}</div>` : ''}
          <div class="noche-b">
            <button type="button" class="noche-btn principal" onclick="event.stopPropagation();nocheFicha()"><svg class="nb-play" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Ver ahora</button>
            <button type="button" class="noche-btn" onclick="event.stopPropagation();${enInicio ? 'nocheInicioOtra()' : 'nocheOtra()'}">${enInicio ? 'Más ideas' : 'Otra'}</button>
            ${enInicio ? `<button type="button" class="noche-btn noche-ni" aria-label="No me interesa" title="No me interesa" onclick="event.stopPropagation();nocheInicioNoMeInteresa()"><svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.1 4M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7c1.9 0 3.6-.6 5-1.4M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg></button>` : `<button type="button" class="noche-btn" onclick="event.stopPropagation();nocheNoMeInteresa()">No me interesa</button>`}
          </div>
          <div class="noche-chips">
            <span class="chip match"><i></i>${_notaFmt(x.nota)} para ti</span>
            ${runChip}${platChip}
          </div>
          ${porque ? `<div class="noche-porque">${porque}</div>` : ''}
        </div></div>`;
    }
    function _nocheVacia(r){
      if(r && r.sinModelo) return `<div class="noche-vacia" onclick="abrirPuntuar()" role="button"><b>${_nocheMomento()}, ¿qué ves?</b><span>Puntúa al menos 8 títulos que hayas visto (llevas ${r.notas||0}) y aquí te diré qué te va a gustar más de tus plataformas. Toca para puntuar rápido ›</span></div>`;
      return `<div class="noche-vacia"><b>No he encontrado nada que encaje</b><span>Prueba con más tiempo, otro tipo o más plataformas.</span></div>`;
    }
    // Tráiler en mudo sobre el hero del Inicio: lo busca en TMDB, lo inserta detrás del texto y lo
    // revela a los ~2,5 s (fundido). Respeta "reducir movimiento" y no hace nada si no hay tráiler.
    let _nocheTrailerT = null;
    async function _nocheTrailerInicio(x){
      try{
        if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        if(_nocheTrailerT){ clearTimeout(_nocheTrailerT); _nocheTrailerT = null; }
        const box = document.getElementById('inicio-noche'); if(!box) return;
        const hero = box.querySelector('.noche-hero'); if(!hero || hero.classList.contains('noche-esqueleto')) return;
        const d = await _tmdbJson(`/${x._tipo}/${x.id}/videos&language=en-US`).catch(()=>null);
        const yt = ((d && d.results) || []).filter(v=>v.site==='YouTube');
        const tr = yt.find(v=>v.type==='Trailer'&&v.official) || yt.find(v=>v.type==='Trailer') || yt.find(v=>v.type==='Teaser') || null;
        if(!tr || !tr.key) return;
        if(box.querySelector('.noche-hero') !== hero) return; // el hero ya se ha reemplazado
        const layer = document.createElement('div');
        layer.className = 'noche-video';
        const src = `https://www.youtube-nocookie.com/embed/${tr.key}?autoplay=1&mute=1&controls=0&loop=1&playlist=${tr.key}&playsinline=1&modestbranding=1&rel=0&iv_load_policy=3&disablekb=1&fs=0`;
        layer.innerHTML = `<iframe allow="autoplay; encrypted-media" title="Tráiler" data-src="${src}"></iframe>`;
        hero.insertBefore(layer, hero.firstChild);
        _nocheTrailerT = setTimeout(()=>{
          if(!document.body.contains(hero)) return;
          layer.dataset.listo = '1';
          _nocheTrailerVer(hero);
        }, 2500);
        // fuera de la vista (has bajado, otra pantalla o la app en segundo plano) el tráiler se quita: no suena ni gasta
        if('IntersectionObserver' in window){
          const obs = new IntersectionObserver(es=>{
            if(!document.body.contains(hero)){ obs.disconnect(); return; }
            hero._trVisible = es[es.length-1].isIntersecting; _nocheTrailerVer(hero);
          }, {threshold:0.2});
          obs.observe(hero);
        } else hero._trVisible = true;
      }catch(e){}
    }
    function _nocheTrailerVer(hero){
      const layer = hero.querySelector('.noche-video'), ifr = layer && layer.querySelector('iframe');
      if(!ifr || !layer.dataset.listo) return;
      const ver = hero._trVisible !== false && !document.hidden;
      if(ver && !ifr.dataset.on){ ifr.dataset.on = '1'; ifr.src = ifr.dataset.src; hero.classList.add('reproduciendo'); }
      else if(!ver && ifr.dataset.on){ delete ifr.dataset.on; ifr.src = 'about:blank'; hero.classList.remove('reproduciendo'); }
    }
    document.addEventListener('visibilitychange', ()=>{ const h = document.querySelector('#inicio-noche .noche-hero'); if(h) _nocheTrailerVer(h); });
    // Logo oficial del título (artwork) sobre el hero de Inicio, como en la ficha.
    // Si TMDB tiene logo, sustituye al título serif; si no, se queda el serif de siempre.
    async function _nocheLogoInicio(x){
      try{
        const box = document.getElementById('inicio-noche'); if(!box) return;
        const hero = box.querySelector('.noche-hero'); if(!hero) return;
        const t = hero.querySelector('.noche-t'); if(!t) return;
        const data = await _tmdbJson(`/${x._tipo}/${x.id}/images&include_image_language=es,en,null`).catch(()=>null);
        if(!data) return;
        const logos = data.logos||[];
        const eleg = logos.find(l=>l.iso_639_1==='es') || logos.find(l=>l.iso_639_1===null) || logos.find(l=>l.iso_639_1==='en') || logos[0];
        if(!eleg || !eleg.file_path) return;
        if(box.querySelector('.noche-hero') !== hero) return; // ya se reemplazó el hero
        const img = new Image();
        img.className = 'noche-logo';
        img.alt = x.title || '';
        img.onload = ()=>{
          const t2 = box.querySelector('.noche-hero .noche-t');
          if(t2 && box.querySelector('.noche-hero') === hero) t2.replaceWith(img);
        };
        img.src = `https://image.tmdb.org/t/p/w500${eleg.file_path}`;
      }catch(e){}
    }
    // Propuestas de Inicio ya enseñadas (solo en este dispositivo): {"id-tipo": ["2026-12-08", …]}
    const _NOCHE_VISTAS = 'nochePropuestas_v1';
    const _nocheHoy = ()=>{ const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
    function _nocheVistasLeer(){
      let v = {}; try{ v = JSON.parse(localStorage.getItem(_NOCHE_VISTAS)||'{}') || {}; }catch(e){}
      const limite = new Date(Date.now()-21*864e5).toISOString().slice(0,10);   // a las 3 semanas se olvida
      Object.keys(v).forEach(k=>{ v[k] = (v[k]||[]).filter(d=>d>=limite); if(!v[k].length) delete v[k]; });
      return v;
    }
    function _nocheVistasGuardar(v){ try{ localStorage.setItem(_NOCHE_VISTAS, JSON.stringify(v)); }catch(e){} }
    // Número entre 0 y 1 fijo para cada título y día: así el orden cambia de un día a otro pero no al recargar
    function _nocheAzar(txt){ let h = 2166136261; for(let i=0;i<txt.length;i++){ h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h>>>0) % 10000) / 10000; }
    function _nocheOrdenInicio(mazo){
      const v = _nocheVistasLeer(), hoy = _nocheHoy();
      return mazo.map((x,i)=>{
        const k = `${x.id}-${x._tipo}`, dias = (v[k]||[]).filter(d=>d!==hoy).length;
        return {i, s: x.score + _nocheAzar(hoy+'|'+k)*0.8 - Math.min(dias, 3)*0.25};
      }).sort((a,b)=>b.s-a.s).map(o=>o.i);
    }
    function _nocheMarcarPropuesta(x){
      if(!x) return; const v = _nocheVistasLeer(), k = `${x.id}-${x._tipo}`, hoy = _nocheHoy();
      v[k] = v[k] || []; if(!v[k].includes(hoy)) v[k].push(hoy); _nocheVistasGuardar(v);
    }
    async function cargarNocheInicio(){
      const box = document.getElementById('inicio-noche'); if(!box) return;
      if(!sesionActual){ box.innerHTML = ''; return; }
      if(!box.innerHTML) box.innerHTML = '<div class="noche-hero skeleton noche-esqueleto" aria-busy="true" aria-label="Preparando tus recomendaciones"><i style="width:38%;height:11px"></i><i style="width:78%;height:30px"></i><i style="width:46%;height:26px;border-radius:13px"></i><i style="width:64%;height:12px"></i><span class="ne-botones"><i style="width:84px;height:38px;border-radius:19px"></i><i style="width:110px;height:38px;border-radius:19px"></i></span></div>';
      const pintar = r=>{
        window._nocheInicioOrden = _nocheOrdenInicio(r.mazo); window._nocheInicioI = 0;
        const x = r.mazo[window._nocheInicioOrden[0]] || null;
        window._nocheActual = x; window._nocheDesdeInicio = true;
        box.innerHTML = x ? _nocheTarjeta(x, true) : _nocheVacia(r);
        if(x){ _nocheLogoInicio(x); _nocheMarcarPropuesta(x); }   // sin tráiler: en vertical quedaba mal y YouTube metía sus controles
      };
      // Lo guardado (aunque tenga horas) sale al instante; si no es reciente, el mazo nuevo se prepara detrás
      // y la portada no salta: «Más ideas» ya tira de él
      const clave = _nocheClave(), guardado = window._noche && window._noche.clave===clave ? window._noche : _nocheLeerGuardado(clave);
      if(guardado && guardado.mazo.length){
        window._noche = guardado; pintar(guardado);
        if(Date.now()-guardado.t >= _NOCHE_FRESCO){
          _nocheMazo(true).then(r=>{
            if(!r || !r.mazo.length || window._noche!==r) return;
            const actual = window._nocheActual, orden = _nocheOrdenInicio(r.mazo);
            const k = actual ? orden.findIndex(i=>r.mazo[i].id===actual.id && r.mazo[i]._tipo===actual._tipo) : -1;
            window._nocheInicioOrden = orden; window._nocheInicioI = k;   // con -1, «Más ideas» empieza por la primera nueva
          }).catch(()=>{});
        }
        return;
      }
      try{
        let adelanto = null;
        const r = await _nocheMazo(false, a=>{ adelanto = a; pintar(a); });
        if(!r) { box.innerHTML = ''; return; }
        if(adelanto && window._nocheActual && r.mazo.length){
          // ya se enseña una: la portada no salta y «Más ideas» sigue con el mazo completo
          const actual = window._nocheActual, orden = _nocheOrdenInicio(r.mazo);
          window._nocheInicioOrden = orden; window._nocheInicioI = orden.findIndex(i=>r.mazo[i].id===actual.id && r.mazo[i]._tipo===actual._tipo);
        } else pintar(r);
      }catch(e){ if(!window._nocheActual) box.innerHTML = ''; }
    }
    function _nochePintarOpts(){
      const o = _nocheOpts();
      const chip = (act, txt, fn) => `<button type="button" class="noche-chip${act?' activo':''}" onclick="${fn}" aria-pressed="${act}">${txt}</button>`;
      document.getElementById('noche-titulo').textContent = _nocheMomento();
      document.getElementById('noche-opts').innerHTML = `
        <div class="section-label">¿Cuánto tiempo tienes?</div><div class="noche-chips">${[[90,'1 h 30'],[120,'2 h'],[150,'2 h 30'],[0,'Sin prisa']].map(([v,t])=>chip(o.min===v, t, `nocheOpt('min',${v})`)).join('')}</div>
        <div class="section-label">¿Qué te apetece?</div><div class="noche-chips">${[['movie','Película'],['tv','Serie'],['todo','Lo que sea']].map(([v,t])=>chip(o.tipo===v, t, `nocheOpt('tipo','${v}')`)).join('')}</div>
        <div class="section-label">¿Dónde? <span style="text-transform:none;letter-spacing:0;font-weight:500">(sin marcar: en cualquiera)</span></div><div class="noche-chips">${DESC_PLATAFORMAS.filter(([id])=>id).map(([id,n])=>chip(o.plats.includes(id), _escHtml(n), `nocheOpt('plat','${id}')`)).join('')}</div>`;
    }
    function nocheOpt(k, v){
      const o = _nocheOpts();
      if(k==='plat') o.plats = o.plats.includes(v) ? o.plats.filter(x=>x!==v) : [...o.plats, v]; else o[k] = v;
      try{ localStorage.setItem('cm:noche', JSON.stringify(o)); }catch(e){}
      _nochePintarOpts(); _nocheCargarMesa(false);
      document.getElementById('inicio-noche') && (document.getElementById('inicio-noche').innerHTML = '');
    }
    async function abrirEstaNoche(){
      if(!sesionActual){ mostrarCuenta(); return; }
      irA('p-noche'); _nochePintarOpts();
      await _nocheCargarMesa(false);
    }
    async function _nocheCargarMesa(forzar){
      const mesa = document.getElementById('noche-mesa'), turno = (window._nocheTurno = (window._nocheTurno||0)+1);
      mesa.innerHTML = '<div class="noche-hero skeleton"></div><p class="rk-ayuda" style="text-align:center">Mirando qué hay en tus plataformas y qué te va a gustar más…</p>';
      const r = await _nocheMazo(forzar).catch(()=>null);
      if(turno!==window._nocheTurno) return;
      if(!r || !r.mazo.length){ mesa.innerHTML = _nocheVacia(r); window._nocheActual = null; return; }
      r.i = r.i || 0; _nochePintarMesa();
    }
    function _nochePintarMesa(){
      const r = window._noche, mesa = document.getElementById('noche-mesa'); if(!r || !mesa) return;
      if(r.i >= r.mazo.length){ mesa.innerHTML = `<div class="noche-vacia"><b>Ya no me quedan ideas buenas</b><span>Prueba con más tiempo u otras plataformas, o <a href="#" style="color:inherit" onclick="event.preventDefault();window._noche.i=0;_nochePintarMesa()">vuelve a empezar</a>.</span></div>`; return; }
      const x = window._nocheActual = r.mazo[r.i]; window._nocheDesdeInicio = false;
      mesa.innerHTML = `<div class="noche-cont">${r.i+1} de ${r.mazo.length} · ordenadas por la nota que le pondrías</div>` + _nocheTarjeta(x, false);
    }
    // «Más ideas» en Inicio: la portada pasa a la siguiente propuesta del mismo mazo, sin salir de Inicio
    function nocheInicioOtra(dir){
      const r = window._noche, box = document.getElementById('inicio-noche'); if(!r || !r.mazo.length || !box) return;
      const n = r.mazo.length; dir = dir===-1 ? -1 : 1;
      window._nocheInicioI = (((window._nocheInicioI||0) + dir) % n + n) % n;
      const orden = window._nocheInicioOrden && window._nocheInicioOrden.length===n ? window._nocheInicioOrden : r.mazo.map((_,k)=>k);
      const x = r.mazo[orden[window._nocheInicioI]]; window._nocheActual = x; window._nocheDesdeInicio = true;
      if(_nocheTrailerT){ clearTimeout(_nocheTrailerT); _nocheTrailerT = null; }
      box.innerHTML = _nocheTarjeta(x, true);
      const h = box.querySelector('.noche-hero'); if(h) h.classList.add('noche-entra', dir===-1 ? 'desde-izq' : 'desde-der');
      _nocheLogoInicio(x);
    }
    function nocheOtra(){ const r = window._noche; if(!r) return; r.i++; _nochePintarMesa(); }
    function nocheFicha(){ if(Date.now() - (window._nocheDeslizado||0) < 500) return; const x = window._nocheActual;
      if(x && window._nocheDesdeInicio){ const v = _nocheVistasLeer(); delete v[`${x.id}-${x._tipo}`]; _nocheVistasGuardar(v); }
      if(x) abrirDetalle({id:x.id, _tipo:x._tipo, title:x.title, poster_path:x.poster_path, release_date:x.release_date, vote_average:x.vote_average}); }
    // En la portada de Inicio: se descarta y pasa a la siguiente propuesta
    function nocheInicioNoMeInteresa(){
      const x = window._nocheActual, r = window._noche; if(!x || !r) return;
      ocultarTitulo({id:x.id, tipo:x._tipo, t:x.title, poster:x.poster_path, f:x.release_date});
      r.mazo = r.mazo.filter(y=>y!==x); try{ sessionStorage.setItem(r.clave, JSON.stringify(r)); }catch(e){}
      window._nocheInicioOrden = null;
      if(!r.mazo.length){ const box = document.getElementById('inicio-noche'); if(box) box.style.display = 'none'; return; }
      window._nocheInicioI = (window._nocheInicioI||0) - 1;
      nocheInicioOtra(1);
    }
    function nocheNoMeInteresa(){
      const x = window._nocheActual, r = window._noche; if(!x || !r) return;
      ocultarTitulo({id:x.id, tipo:x._tipo, t:x.title, poster:x.poster_path, f:x.release_date});
      r.mazo.splice(r.i, 1); try{ sessionStorage.setItem(r.clave, JSON.stringify(r)); }catch(e){}
      _nochePintarMesa();
    }
    function alternarMasFiltros(){
      const box = document.getElementById('inicio-mas-filtros'), b = document.getElementById('inicio-mas-filtros-btn');
      box.hidden = !box.hidden; b.setAttribute('aria-expanded', String(!box.hidden));
      b.textContent = box.hidden ? 'Más filtros: tono, género, nota, año ▾' : 'Menos filtros ▴';
    }

    // Portada de Inicio: deslizar a los lados pasa a otra propuesta (izquierda = siguiente, derecha = la anterior)
    (function(){
      const box = document.getElementById('inicio-noche'); if(!box) return;
      let x0 = null, y0 = 0, t0 = 0;
      box.addEventListener('touchstart', e=>{ if(e.touches.length!==1 || !box.querySelector('.noche-hero:not(.noche-esqueleto)')) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); }, {passive:true});
      box.addEventListener('touchend', e=>{
        if(x0===null) return; const sx = x0, t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - y0; x0 = null;
        if(Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)*1.5 || Date.now()-t0 > 700) return;
        if(sx < 24) return;   // desde el borde izquierdo: es el gesto de volver, no este
        window._nocheDeslizado = Date.now();
        nocheInicioOtra(dx < 0 ? 1 : -1);
      }, {passive:true});
    })();
