// CineMood · Lo que viene de lo tuyo
//  · Capítulos de las series que sigues (calendario «Mis series» y exportación .ics).
//  · Aviso cuando algo de «Para ver» llega a una de tus plataformas.
//  · Resumen «hasta donde lo dejaste» en la ficha de una serie a medias.

    // ── Capítulos de tus series ─────────────────────────────────────────
    // Series vistas o empezadas (sin las que dejaste): de cada una, los capítulos de la temporada en emisión
    // y de la siguiente anunciada. Se calcula una vez por perfil y hora.
    let _misCapsP = null, _misCapsK = '';
    async function _misCapitulos(){
      if(!sesionActual) return [];
      const k = `${sesionActual.user.id}:${perfilActivo}:${Math.floor(Date.now()/36e5)}`;
      if(_misCapsP && _misCapsK===k) return _misCapsP;
      _misCapsK = k;
      return _misCapsP = (async ()=>{
        const { data } = await sb.from('mi_biblioteca').select('tmdb_id,titulo,poster_path,visto,episodios_vistos')
          .eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).eq('tipo', 'tv');
        const mias = (data||[]).filter(x=>(x.visto || calcularProgresoSerie(x.episodios_vistos)) && !esAbandonada(x.tmdb_id));
        const hace = _fechaLocal(new Date(Date.now() - 62*864e5));
        const res = await _fetchEnLotes(mias, async x=>{
          try{
            const d = await _tmdbCacheado(`/tv/${x.tmdb_id}&language=es-ES`);
            if(!d || d.status==='Ended' || d.status==='Canceled') return [];
            const temps = new Set();
            if(d.next_episode_to_air) temps.add(d.next_episode_to_air.season_number);
            if(d.last_episode_to_air && d.last_episode_to_air.air_date >= hace) temps.add(d.last_episode_to_air.season_number);
            if(!temps.size) return [];
            const out = [];
            for(const s of temps){
              const t = await _tmdbCacheado(`/tv/${x.tmdb_id}/season/${s}&language=es-ES`).catch(()=>null);
              const eps = (t && t.episodes) || [], ult = eps.length ? eps[eps.length-1].episode_number : 0;
              eps.filter(e=>e.air_date).forEach(e=>out.push({
                id:x.tmdb_id, _tipo:'tv', title:d.name||x.titulo, poster_path:d.poster_path||x.poster_path,
                release_date:e.air_date, s:e.season_number, e:e.episode_number, en:e.name && !/^(Episodio|Episode) \d+$/i.test(e.name) ? e.name : '',
                overview:'', fin:e.episode_number===ult && eps.length>1, min:e.runtime || (d.episode_run_time||[])[0] || 0,
              }));
            }
            return out;
          }catch(e){ return []; }
        }, 5);
        return res.flat().filter(x=>x.poster_path).sort((a,b)=>a.release_date.localeCompare(b.release_date) || a.title.localeCompare(b.title) || a.e-b.e);
      })().catch(e=>{ _misCapsP = null; throw e; });
    }

    // Archivo .ics con los capítulos de hoy en adelante (eventos de día completo)
    async function calDescargarIcs(b){
      if(b) b.disabled = true;
      try{
        const hoy = _hoyISO(), l = (await _misCapitulos()).filter(x=>x.release_date>=hoy);
        if(!l.length){ _aviso('No hay capítulos próximos de tus series.'); return; }
        const esc = t => String(t).replace(/[\\;,]/g, m=>'\\'+m).replace(/\r?\n/g, '\\n');
        const dia = f => f.replace(/-/g, '');
        const sig = f => { const d = new Date(f+'T12:00:00'); d.setDate(d.getDate()+1); return _fechaLocal(d).replace(/-/g, ''); };
        const ahora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
        const ev = l.map(x=>[
          'BEGIN:VEVENT',
          `UID:cinemood-${x.id}-${x.s}-${x.e}@cinemood.es`,
          `DTSTAMP:${ahora}`,
          `DTSTART;VALUE=DATE:${dia(x.release_date)}`,
          `DTEND;VALUE=DATE:${sig(x.release_date)}`,
          `SUMMARY:${esc(`${x.title} · T${x.s}E${x.e}${x.en ? ' · '+x.en : ''}`)}`,
          `URL:https://cinemood.es/?id=${x.id}&tipo=tv`,
          'TRANSP:TRANSPARENT',
          'END:VEVENT'].join('\r\n'));
        const txt = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//CineMood//Capitulos//ES','CALSCALE:GREGORIAN','X-WR-CALNAME:CineMood · Mis series', ...ev, 'END:VCALENDAR'].join('\r\n');
        const url = URL.createObjectURL(new Blob([txt], {type:'text/calendar;charset=utf-8'}));
        const a = document.createElement('a'); a.href = url; a.download = 'cinemood-mis-series.ics'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(()=>URL.revokeObjectURL(url), 4000);
        _aviso(`${l.length} ${l.length===1?'capítulo':'capítulos'} en el archivo`);
      }catch(e){ _aviso('No se ha podido preparar el calendario.', true); }
      finally{ if(b) b.disabled = false; }
    }

    // ── «Ya está en tus plataformas» ────────────────────────────────────
    // Lo de «Para ver» que ya puedes ver con tus plataformas. Se avisa solo de lo que no estaba la última vez.
    async function _enMisPlataformas(){
      const mis = typeof _descMisPlats==='function' ? _descMisPlats() : [];
      if(!sesionActual || !mis.length || typeof _provDe!=='function') return null;
      const { data } = await sb.from('mi_biblioteca').select('tmdb_id,tipo,titulo,poster_path,anio')
        .eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).eq('pendiente', true).eq('visto', false);
      const l = (data||[]).slice(0, 120), quiero = new Set(mis.map(String));
      const res = await _fetchEnLotes(l, async x=>{
        try{ const d = await _provDe(x.tmdb_id, x.tipo); const id = d && [...d.ids].find(i=>quiero.has(String(i))); return id ? {...x, plat:id} : null; }catch(e){ return null; }
      }, 6);
      return res.filter(Boolean);
    }
    async function avisarPlataformas(){
      try{
        const l = await _enMisPlataformas(); if(!l) return;
        window._enMisPlats = new Map(l.map(x=>[`${x.tipo}:${x.tmdb_id}`, x.plat]));
        const clave = `cm:enMisPlats:${sesionActual.user.id}:${perfilActivo}`;
        let antes = null; try{ antes = JSON.parse(localStorage.getItem(clave)||'null'); }catch(e){}
        const ahora = l.map(x=>`${x.tipo}:${x.tmdb_id}`);
        try{ localStorage.setItem(clave, JSON.stringify(ahora)); }catch(e){}
        if(!Array.isArray(antes)) return;   // la primera vez solo se apunta lo que hay
        const nuevas = l.filter(x=>!antes.includes(`${x.tipo}:${x.tmdb_id}`));
        if(!nuevas.length) return;
        const nombre = id => ((typeof DESC_PLATAFORMAS!=='undefined' ? DESC_PLATAFORMAS : []).find(([i])=>String(i)===String(id)) || [])[1] || 'tus plataformas';
        _avisoDeshacer(nuevas.length===1 ? `«${nuevas[0].titulo}», de tu lista, ya está en ${nombre(nuevas[0].plat)}`
          : `${nuevas.length} títulos de tu lista ya están en tus plataformas`, null);
      }catch(e){}
    }
    function _platDeLista(tipo, id){ return window._enMisPlats ? window._enMisPlats.get(`${tipo}:${id}`) : null; }

    // ── Resumen «hasta donde lo dejaste» ────────────────────────────────
    // Sinopsis de los últimos capítulos que viste de la temporada en curso (las de TMDB, sin más).
    async function abrirResumenSerie(){
      const p = peliculaActual; if(!p || p._tipo!=='tv') return;
      const vistos = window.episodiosVistosGuardado || {};
      const temps = Object.keys(vistos).map(Number).filter(s=>s>0 && (vistos[s]||[]).length).sort((a,b)=>a-b);
      if(!temps.length) return;
      const s = temps[temps.length-1], ultimo = Math.max(...vistos[s].map(Number));
      const caja = _resumenCaja(); caja.cuerpo.innerHTML = '<p class="rk-ayuda">Cargando…</p>';
      try{
        const t = await _tmdbCacheado(`/tv/${p.id}/season/${s}&language=es-ES`);
        let eps = (t.episodes||[]).filter(e=>e.episode_number<=ultimo);
        // si la temporada acaba de empezar, también el final de la anterior
        if(eps.length<3 && s>1){
          const prev = await _tmdbCacheado(`/tv/${p.id}/season/${s-1}&language=es-ES`).catch(()=>null);
          if(prev && prev.episodes) eps = prev.episodes.slice(-(3-eps.length)).concat(eps);
        }
        eps = eps.slice(-8);
        caja.titulo.textContent = `${p.title} · hasta T${s} · E${ultimo}`;
        caja.cuerpo.innerHTML = eps.map(e=>`<div class="res-ep"><div class="res-ep-k">T${e.season_number} · E${e.episode_number}${e.name ? ' · '+_escHtml(e.name) : ''}</div>${e.overview ? `<p>${_escHtml(e.overview)}</p>` : '<p class="res-ep-sin">Sin sinopsis</p>'}</div>`).join('');
      }catch(e){ caja.cuerpo.innerHTML = '<p class="rk-ayuda">No se ha podido cargar.</p>'; }
    }
    function _resumenCaja(){
      let f = document.getElementById('res-fondo'), m = document.getElementById('res-hoja');
      if(!m){
        f = document.createElement('div'); f.id = 'res-fondo'; f.className = 'lp-fondo'; f.onclick = cerrarResumenSerie;
        m = document.createElement('div'); m.id = 'res-hoja'; m.className = 'lp-menu res-hoja'; m.setAttribute('role', 'dialog');
        m.innerHTML = '<div class="res-cab"><b id="res-t"></b><button type="button" class="res-x" aria-label="Cerrar" onclick="cerrarResumenSerie()">✕</button></div><div id="res-cuerpo" class="res-cuerpo"></div>';
        document.body.append(f, m);
      }
      f.classList.add('on'); m.classList.add('on');
      return {titulo: document.getElementById('res-t'), cuerpo: document.getElementById('res-cuerpo')};
    }
    function cerrarResumenSerie(){ ['res-fondo','res-hoja'].forEach(id=>{ const x = document.getElementById(id); if(x) x.classList.remove('on'); }); }
