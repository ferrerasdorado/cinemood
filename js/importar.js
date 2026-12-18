// CineMood · Importar tu historial de otras apps
//  · Letterboxd: ratings.csv, watched.csv, diary.csv, watchlist.csv (nota de 0,5–5 → ×2).
//  · IMDb: ratings.csv y watchlist.csv (por su código tt…).
//  · Trakt: JSON de la exportación (ratings-*, watched-*, watchlist; con ids de TMDB y capítulos vistos).
//  · TV Time: CSV de capítulos vistos (serie, temporada y capítulo).
// Todo se lee en el navegador; se cruza con TMDB y no se pisa lo que ya tienes con nota.

    let _imp = null;

    function abrirImportar(){
      if(!sesionActual){ mostrarCuenta(); return; }
      let p = document.getElementById('p-importar');
      if(!p){
        p = document.createElement('div'); p.className = 'pantalla'; p.id = 'p-importar';
        p.innerHTML = `<div class="wrap">
          <div class="pantalla-header"><span class="btn-atras" onclick="mostrarCuenta()">‹ Atrás</span><h2>Importar historial</h2><span></span></div>
          <div class="imp-origenes"><span>Letterboxd</span><span>IMDb</span><span>Trakt</span><span>TV Time</span></div>
          <label class="cta-btn imp-elegir">Elegir archivos (.csv, .json)<input type="file" id="imp-archivos" accept=".csv,.json,text/csv,application/json" multiple hidden onchange="impLeer(this.files)"></label>
          <div id="imp-estado" class="imp-estado" role="status"></div>
          <div id="imp-res"></div>
        </div>`;
        document.getElementById('p-ocultas').after(p);
      }
      _imp = null;
      document.getElementById('imp-estado').textContent = '';
      document.getElementById('imp-res').innerHTML = '';
      irA('p-importar');
    }

    // ── Lectura ─────────────────────────────────────────────────────────
    function _csv(txt){
      const filas = []; let f = [], c = '', q = false;
      txt = txt.replace(/^﻿/, '');
      for(let i = 0; i < txt.length; i++){
        const ch = txt[i];
        if(q){ if(ch==='"'){ if(txt[i+1]==='"'){ c += '"'; i++; } else q = false; } else c += ch; continue; }
        if(ch==='"') q = true;
        else if(ch===','){ f.push(c); c = ''; }
        else if(ch==='\n' || ch==='\r'){ if(ch==='\r' && txt[i+1]==='\n') i++; f.push(c); c = ''; if(f.length>1 || f[0]) filas.push(f); f = []; }
        else c += ch;
      }
      if(c || f.length){ f.push(c); filas.push(f); }
      const cab = (filas.shift()||[]).map(h=>h.trim());
      return filas.map(r=>Object.fromEntries(cab.map((h,i)=>[h, (r[i]||'').trim()])));
    }
    const _num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
    const _nota10 = n => n==null ? null : Math.max(1, Math.min(10, Math.round(n)));

    // Cada archivo da entradas {fuente, tipo?, tmdb?, imdb?, tvdb?, t, y, nota, visto, pend, eps:{s:[e]}}
    function _impEntradas(nombre, txt){
      const n = nombre.toLowerCase(), lista = /watchlist/.test(n);
      if(/\.json$/.test(n)){
        let d; try{ d = JSON.parse(txt); }catch(e){ return {fuente:'?', l:[]}; }
        if(!Array.isArray(d)) return {fuente:'?', l:[]};
        const l = [];
        d.forEach(x=>{
          const m = x.movie, s = x.show;
          if(x.episode || x.season) return;   // notas sueltas de capítulos o temporadas: no
          const o = m || s; if(!o || !o.ids) return;
          const e = {fuente:'Trakt', tipo: m ? 'movie' : 'tv', tmdb:o.ids.tmdb||null, imdb:o.ids.imdb||null, tvdb:o.ids.tvdb||null, t:o.title||'', y:o.year||null,
            nota: x.rating!=null ? _nota10(x.rating) : null, visto: !lista && !/watchlist/.test(n), pend: lista, eps:null};
          if(s && Array.isArray(x.seasons)){
            e.eps = {};
            x.seasons.forEach(se=>{ if(se.number>0) e.eps[se.number] = (se.episodes||[]).map(ep=>ep.number).filter(k=>k>0); });
            e.visto = false;   // la serie entera no: solo los capítulos
          }
          l.push(e);
        });
        return {fuente:'Trakt', l};
      }
      const filas = _csv(txt); if(!filas.length) return {fuente:'?', l:[]};
      const k = Object.keys(filas[0]);
      // IMDb
      if(k.includes('Const')){
        return {fuente:'IMDb', l: filas.filter(r=>/^tt\d+$/.test(r.Const) && !/episode|video game|podcast/i.test(r['Title Type']||'')).map(r=>({
          fuente:'IMDb', tipo: /tv/i.test(r['Title Type']||'') ? 'tv' : 'movie', imdb:r.Const, t:r.Title||'', y:_num(r.Year),
          nota: _nota10(_num(r['Your Rating'])), visto: !lista && (r['Your Rating']!=null && r['Your Rating']!==''), pend: lista, eps:null}))};
      }
      // Letterboxd
      if(k.includes('Letterboxd URI') || (k.includes('Name') && k.includes('Year'))){
        return {fuente:'Letterboxd', l: filas.filter(r=>r.Name).map(r=>({
          fuente:'Letterboxd', tipo:'movie', t:r.Name, y:_num(r.Year), nota: r.Rating ? _nota10(_num(r.Rating)*2) : null,
          visto: !lista, pend: lista, eps:null}))};
      }
      // TV Time: una fila por capítulo visto
      const kSerie = k.find(h=>/tv_show_name|series_name|show_name/i.test(h)), kTemp = k.find(h=>/season/i.test(h)), kEp = k.find(h=>/episode_number|^episode$/i.test(h)), kId = k.find(h=>/tv_show_id|tvdb/i.test(h));
      if(kSerie && kTemp && kEp){
        const series = new Map();
        filas.forEach(r=>{
          const nom = r[kSerie]; if(!nom) return;
          const s = parseInt(r[kTemp]), e = parseInt(r[kEp]); if(!(s>0 && e>0)) return;
          const clave = (kId && r[kId]) || nom;
          if(!series.has(clave)) series.set(clave, {fuente:'TV Time', tipo:'tv', tvdb: kId && /^\d+$/.test(r[kId]) ? r[kId] : null, t:nom, y:null, nota:null, visto:false, pend:false, eps:{}});
          const o = series.get(clave); (o.eps[s] = o.eps[s] || []).push(e);
        });
        return {fuente:'TV Time', l:[...series.values()]};
      }
      return {fuente:'?', l:[]};
    }

    async function impLeer(archivos){
      const est = document.getElementById('imp-estado'), res = document.getElementById('imp-res');
      res.innerHTML = '';
      const partes = [];
      for(const a of archivos){ try{ const r = _impEntradas(a.name, await a.text()); partes.push({nombre:a.name, ...r}); }catch(e){ partes.push({nombre:a.name, fuente:'?', l:[]}); } }
      const todas = partes.flatMap(p=>p.l);
      res.innerHTML = `<div class="imp-archivos">${partes.map(p=>`<div class="imp-arch${p.l.length ? '' : ' mal'}"><b>${_escHtml(p.nombre)}</b><span>${p.l.length ? `${_escHtml(p.fuente)} · ${p.l.length}` : 'Formato no reconocido'}</span></div>`).join('')}</div>`;
      if(!todas.length){ est.textContent = ''; return; }
      // Cruce con TMDB
      let hechas = 0; est.textContent = `Buscando en TMDB… 0 de ${todas.length}`;
      const turno = (window._impTurno = (window._impTurno||0) + 1);
      await _fetchEnLotes(todas, async e=>{
        try{ Object.assign(e, await _impCruzar(e) || {}); }catch(x){}
        hechas++; if(turno===window._impTurno && (hechas % 5===0 || hechas===todas.length)) est.textContent = `Buscando en TMDB… ${hechas} de ${todas.length}`;
      }, 8);
      if(turno!==window._impTurno) return;
      // Repetidas entre archivos (p. ej. ratings + watched): se juntan
      const mapa = new Map(), fuera = [];
      todas.forEach(e=>{
        if(!e.id){ fuera.push(e); return; }
        const kk = `${e.tipo}:${e.id}`, o = mapa.get(kk);
        if(!o){ mapa.set(kk, e); return; }
        o.visto = o.visto || e.visto; o.pend = (o.pend || e.pend) && !o.visto;
        if(e.nota!=null) o.nota = e.nota;
        if(e.eps){ o.eps = o.eps || {}; Object.entries(e.eps).forEach(([s,l])=>{ o.eps[s] = [...new Set([...(o.eps[s]||[]), ...l])]; }); }
      });
      _imp = {lista:[...mapa.values()], fuera};
      await _impResumen();
    }

    async function _impCruzar(e){
      const conDatos = d => d ? {id:d.id, tipo:e.tipo, titulo:d.title||d.name||e.t, poster:d.poster_path||null, anio:String(d.release_date||d.first_air_date||e.y||'').slice(0,4)} : null;
      if(e.tmdb){
        const d = await _tmdbCacheado(`/${e.tipo}/${e.tmdb}&language=es-ES`).catch(()=>null);
        if(d) return conDatos(d);
      }
      for(const [cod, fuente] of [[e.imdb, 'imdb_id'], [e.tvdb, 'tvdb_id']]){
        if(!cod) continue;
        const f = await _tmdbCacheado(`/find/${encodeURIComponent(cod)}&external_source=${fuente}&language=es-ES`).catch(()=>null);
        const d = f && ((e.tipo==='tv' ? f.tv_results : f.movie_results)||[])[0] || f && ((e.tipo==='tv' ? f.movie_results : f.tv_results)||[])[0];
        if(d){ e.tipo = d.title===undefined && d.name!==undefined ? 'tv' : 'movie'; return conDatos(d); }
      }
      if(!e.t) return null;
      const q = encodeURIComponent(e.t), base = `/search/${e.tipo}&query=${q}&language=es-ES&include_adult=false`;
      const anio = e.y ? (e.tipo==='tv' ? `&first_air_date_year=${e.y}` : `&year=${e.y}`) : '';
      let r = await _tmdbCacheado(base + anio).catch(()=>null);
      if(!(r && r.results && r.results.length) && anio) r = await _tmdbCacheado(base).catch(()=>null);
      // el primero de TMDB no siempre es el bueno: manda el título exacto (o el original), luego el año y la popularidad
      const norm = t => String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const q0 = norm(e.t), anioDe = d => +String(d.release_date||d.first_air_date||'').slice(0,4);
      const puntos = d => (norm(d.title||d.name)===q0 || norm(d.original_title||d.original_name)===q0 ? 4 : 0)
        + (e.y && Math.abs(anioDe(d) - e.y) <= 1 ? 2 : 0) + Math.min(1.5, Math.log10(1 + (d.vote_count||0)) / 3);
      const mejor = ((r && r.results) || []).slice(0, 10).sort((a,b)=>puntos(b)-puntos(a))[0];
      return mejor && puntos(mejor) >= 2 ? conDatos(mejor) : null;
    }

    async function _impResumen(){
      const est = document.getElementById('imp-estado'), res = document.getElementById('imp-res');
      const l = _imp.lista;
      const pelis = l.filter(e=>e.tipo==='movie').length, series = l.length - pelis;
      const notas = l.filter(e=>e.nota!=null).length, pend = l.filter(e=>e.pend && !e.visto).length;
      const caps = l.reduce((n,e)=>n + (e.eps ? Object.values(e.eps).reduce((m,x)=>m+x.length, 0) : 0), 0);
      est.textContent = '';
      res.insertAdjacentHTML('beforeend', `<div class="imp-cuenta">
          <div><b>${pelis}</b><span>películas</span></div><div><b>${series}</b><span>series</span></div>
          <div><b>${notas}</b><span>notas</span></div>${pend ? `<div><b>${pend}</b><span>para ver</span></div>` : ''}${caps ? `<div><b>${caps}</b><span>capítulos</span></div>` : ''}
        </div>
        ${_imp.fuera.length ? `<details class="imp-fuera"><summary>${_imp.fuera.length} sin encontrar</summary><ul>${_imp.fuera.slice(0,100).map(e=>`<li>${_escHtml(e.t||e.imdb||'?')}${e.y ? ` (${e.y})` : ''}</li>`).join('')}</ul></details>` : ''}
        <button type="button" class="cta-btn" id="imp-ok" onclick="impGuardar(this)"${l.length ? '' : ' disabled'}>Importar ${l.length}</button>`);
    }

    // ── Guardado ────────────────────────────────────────────────────────
    async function impGuardar(b){
      if(!_imp || !sesionActual) return;
      b.disabled = true;
      const est = document.getElementById('imp-estado');
      est.textContent = 'Guardando…';
      const uid = sesionActual.user.id, perfil = perfilActivo;
      try{
        const { data: ya, error } = await sb.from('mi_biblioteca').select('tmdb_id,tipo,visto,pendiente,puntuacion,episodios_vistos').eq('user_id', uid).eq('perfil_id', perfil);
        if(error) throw error;
        const prev = new Map((ya||[]).map(x=>[`${x.tipo}:${x.tmdb_id}`, x]));
        const grupos = new Map();   // filas con las mismas columnas, juntas (el upsert en bloque lo pide)
        let saltadas = 0;
        _imp.lista.forEach(e=>{
          const p = prev.get(`${e.tipo}:${e.id}`), fila = {};
          if(e.visto){
            if(!(p && p.visto)) { fila.visto = true; fila.pendiente = false; }
            if(e.nota!=null && !(p && p.puntuacion!=null)) fila.puntuacion = e.nota;
          } else if(e.pend && !(p && (p.visto || p.pendiente))) fila.pendiente = true;
          if(e.eps && Object.keys(e.eps).length){
            const base = (p && p.episodios_vistos) || {}, junto = {...base};
            let nuevos = 0;
            Object.entries(e.eps).forEach(([s,l])=>{ const a = new Set((junto[s]||[]).map(Number)); l.forEach(x=>{ if(!a.has(+x)){ a.add(+x); nuevos++; } }); junto[s] = [...a].sort((x,y)=>x-y); });
            if(nuevos) fila.episodios_vistos = junto;
          }
          if(!Object.keys(fila).length){ saltadas++; return; }
          const r = {user_id:uid, perfil_id:perfil, tmdb_id:e.id, tipo:e.tipo, titulo:e.titulo||e.t||'', poster_path:e.poster, anio:e.anio||'', ...fila};
          const kk = Object.keys(r).sort().join(',');
          (grupos.get(kk) || grupos.set(kk, []).get(kk)).push(r);
        });
        let hechas = 0;
        for(const filas of grupos.values()){
          for(let i = 0; i < filas.length; i += 100){
            const { error: e2 } = await sb.from('mi_biblioteca').upsert(filas.slice(i, i+100), {onConflict:'perfil_id,tmdb_id,tipo'});
            if(e2) throw e2;
            hechas += Math.min(100, filas.length - i); est.textContent = `Guardando… ${hechas}`;
          }
        }
        est.textContent = `${hechas} ${hechas===1?'título importado':'títulos importados'}${saltadas ? ` · ${saltadas} ya estaban` : ''}`;
        b.hidden = true;
        window._modeloNota = null; window._modeloNotaVer = (window._modeloNotaVer||0) + 1; window._modeloNotaCargando = null;
        try{ await refrescarIdsVistos(); refrescarVistosNormalizados(); }catch(e){}
        _imp = null;
      }catch(e){
        est.textContent = 'No se ha podido guardar. Inténtalo de nuevo.';
        b.disabled = false;
      }
    }
