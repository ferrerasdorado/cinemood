// CineMood · Ficha de película o serie: reparto, mis series, sagas, top 10 y estudios
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    // Notas siempre con coma decimal («8,4»), igual que la predicción «Para ti»
    const _dec1 = v => (Number(v)||0).toFixed(1).replace('.', ',');
    // ══ REPARTO Y EQUIPO COMPLETOS (en series, de todas las temporadas, con episodios) ══
    const _DEPTOS = {Directing:'Dirección', Writing:'Guion', Production:'Producción', Sound:'Música y sonido', Camera:'Fotografía', Editing:'Montaje', Art:'Dirección artística', 'Costume & Make-Up':'Vestuario y maquillaje', 'Visual Effects':'Efectos visuales', Lighting:'Iluminación', Crew:'Equipo técnico', Creator:'Creación'};
    const _OFICIOS = {Director:'Dirección', Screenplay:'Guion', Writer:'Guion', Story:'Historia', Novel:'Novela', Characters:'Personajes', Producer:'Producción', 'Executive Producer':'Producción ejecutiva', 'Original Music Composer':'Música', 'Music Supervisor':'Supervisión musical', 'Director of Photography':'Dirección de fotografía', Editor:'Montaje', 'Production Design':'Diseño de producción', 'Art Direction':'Dirección artística', 'Costume Design':'Diseño de vestuario', 'Makeup Artist':'Maquillaje', Casting:'Casting', 'Visual Effects Supervisor':'Supervisión de efectos visuales', 'Sound Designer':'Diseño de sonido', 'Stunt Coordinator':'Coordinación de especialistas'};
    async function abrirRepartoCompleto(){
      const p = peliculaActual; if(!p) return;
      irA('p-reparto');
      document.getElementById('reparto-titulo').textContent = p.title || 'Reparto y equipo';
      const cont = document.getElementById('reparto-cont'), tabs = document.getElementById('reparto-tabs');
      cont.innerHTML = '<p class="rk-ayuda">Cargando…</p>'; tabs.innerHTML = '';
      try{
        const d = await _tmdbCacheado(p._tipo==='tv' ? `/tv/${p.id}/aggregate_credits&language=es-ES` : `/movie/${p.id}/credits&language=es-ES`);
        if(peliculaActual!==p) return;
        const reparto = (d.cast||[]).map(c=>({id:c.id, n:c.name, f:c.profile_path, r:c.character || (c.roles||[]).map(x=>x.character).filter(Boolean).slice(0,2).join(' / '), ep:c.total_episode_count || 0}));
        const porDepto = {};
        (d.crew||[]).forEach(c=>{
          const dep = _DEPTOS[c.department] || c.department || 'Equipo', oficios = c.job ? [c.job] : (c.jobs||[]).map(j=>j.job);
          const l = porDepto[dep] = porDepto[dep] || new Map(), x = l.get(c.id) || {id:c.id, n:c.name, f:c.profile_path, oficios:new Set(), ep:0};
          oficios.forEach(o=>x.oficios.add(_OFICIOS[o]||o)); x.ep += c.total_episode_count||0; l.set(c.id, x);
        });
        const orden = ['Dirección','Guion','Creación','Producción','Música y sonido','Fotografía','Montaje','Dirección artística','Vestuario y maquillaje','Efectos visuales','Iluminación','Equipo técnico'];
        const deptos = Object.keys(porDepto).sort((a,b)=>((orden.indexOf(a)+1)||99)-((orden.indexOf(b)+1)||99));
        window._repPersonas = [];
        const fila = (x, sub, rol) => { const i = window._repPersonas.push({id:x.id, n:x.n, f:x.f||'', r:rol}) - 1;
          return `<button type="button" class="rep-fila" onclick="abrirRepPersona(${i})"><span class="rep-img">${x.f ? `<img loading="lazy" src="https://image.tmdb.org/t/p/w92${x.f}" alt="">` : `<span>${_escHtml((x.n||'?').charAt(0))}</span>`}</span><span class="rep-t"><b>${_escHtml(x.n)}</b>${sub ? `<span>${sub}</span>` : ''}</span></button>`; };
        const pintarReparto = () => reparto.map(x=>fila(x, [x.r ? 'como '+_escHtml(x.r) : '', x.ep ? `${x.ep} ${x.ep===1?'episodio':'episodios'}` : ''].filter(Boolean).join(' · '), 'Actor')).join('') || '<p class="rk-ayuda">TMDB no tiene el reparto.</p>';
        const pintarEquipo = () => deptos.map(dep=>`<div class="fm-k">${_escHtml(dep)}</div>${[...porDepto[dep].values()].map(x=>fila(x, _escHtml([...x.oficios].join(', '))+(x.ep ? ` · ${x.ep} ep.` : ''), dep==='Dirección' ? 'Director' : dep==='Producción' ? 'Productor' : [...x.oficios][0]||'Equipo')).join('')}`).join('') || '<p class="rk-ayuda">TMDB no tiene el equipo.</p>';
        window._repVer = t => {
          tabs.querySelectorAll('.fm-tipo').forEach(b=>b.classList.toggle('activo', b.dataset.t===t));
          window._repPersonas = []; cont.innerHTML = t==='reparto' ? pintarReparto() : pintarEquipo();
        };
        const nEq = deptos.reduce((t,dp)=>t+porDepto[dp].size,0);
        tabs.innerHTML = `<button type="button" class="fm-tipo activo" data-t="reparto" onclick="_repVer('reparto')">Reparto ${reparto.length}</button><button type="button" class="fm-tipo" data-t="equipo" onclick="_repVer('equipo')">Equipo ${nEq}</button>`;
        window._repVer('reparto');
      }catch(e){ cont.innerHTML = '<p class="rk-ayuda">No se pudo cargar el reparto.</p>'; }
    }
    function abrirRepPersona(i){ const x = (window._repPersonas||[])[i]; if(x) mostrarFilmografia(x.id, x.n, x.f, x.r); }
    // ══ MIS SERIES: todas tus series con su progreso, agrupadas por cómo las llevas ══
    async function abrirMisSeries(){
      if(!sesionActual){ mostrarCuenta(); return; }
      irA('p-misseries');
      const cont = document.getElementById('misseries-cont'), turno = (window._msTurno = (window._msTurno||0)+1);
      cont.innerHTML = '<p class="rk-ayuda">Cargando tus series…</p>';
      try{
        const { data, error } = await sb.from('mi_biblioteca').select('tmdb_id,titulo,poster_path,visto,pendiente,episodios_vistos').eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).eq('tipo','tv');
        if(error) throw error;
        const filas = (data||[]).filter(x=>x.visto || x.pendiente || _episodiosVistos(x));
        let hechos = 0;
        const dets = await _fetchEnLotes(filas, async x=>{ const d = await _tmdbCacheado(`/tv/${x.tmdb_id}&language=es-ES`).catch(()=>null); if(turno===window._msTurno) cont.innerHTML = `<p class="rk-ayuda">Cargando tus series… ${++hechos} de ${filas.length}</p>`; return d; }, 5);
        if(turno!==window._msTurno) return;
        const hoy = _hoyISO();
        const series = filas.map((x,i)=>{
          const d = dets[i]; if(!d) return null;
          const q = _loQueQueda(d, x.episodios_vistos||{}) || {eps:0, min:0, pendientes:0};
          const vistos = _episodiosVistos(x), emitidos = vistos + q.eps;
          const finalizada = d.status==='Ended' || d.status==='Canceled';
          let grupo;
          if(esAbandonada(x.tmdb_id)) grupo = 'dejadas';
          else if(x.visto || (emitidos>0 && q.eps===0 && finalizada)) grupo = 'terminadas';
          else if(vistos===0) grupo = 'empezar';
          else if(q.eps===0) grupo = 'aldia';
          else grupo = 'curso';
          return {...x, d, q, vistos, emitidos, grupo, prox:d.next_episode_to_air, poster:x.poster_path||d.poster_path, nombre:d.name||x.titulo};
        }).filter(Boolean);
        window._misSeries = series;
        const G = [['curso','Viendo ahora'],['aldia','Al día'],['empezar','Sin empezar'],['terminadas','Terminadas'],['dejadas','Las dejé']];
        const fila = (x) => {
          const i = series.indexOf(x), pct = x.emitidos ? Math.round(x.vistos/x.emitidos*100) : (x.grupo==='terminadas' ? 100 : 0);
          let sub = '';
          if(x.grupo==='curso') sub = `Te ${x.q.eps===1?'queda':'quedan'} ${x.q.eps} ${x.q.eps===1?'episodio':'episodios'}${x.q.min ? ' · '+_duracionAprox(x.q.min) : ''}`;
          else if(x.grupo==='aldia') sub = x.prox?.air_date ? `Nuevo episodio el ${new Date(x.prox.air_date+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'long'})}` : (x.d.status==='Returning Series' ? 'Renovada · esperando nueva temporada' : 'Al día');
          else if(x.grupo==='empezar') sub = `${x.d.number_of_seasons||'?'} temp. · ${x.d.number_of_episodes||'?'} episodios`;
          else if(x.grupo==='terminadas') sub = x.d.status==='Returning Series' ? 'Vista · tendrá más temporadas' : 'Vista entera';
          else sub = `La dejaste con ${x.vistos} de ${x.emitidos} episodios`;
          const estado = x.d.status==='Canceled' ? 'Cancelada' : x.d.status==='Ended' ? 'Terminada' : (x.d.status==='Returning Series' && x.grupo!=='aldia' && x.grupo!=='terminadas') ? 'Renovada' : '';
          if(estado && x.grupo!=='terminadas') sub += ` · ${estado}`;
          return `<div class="ms-fila" onclick="abrirDetalle({id:_misSeries[${i}].tmdb_id,_tipo:'tv',title:_misSeries[${i}].nombre,poster_path:_misSeries[${i}].poster})">
            ${x.poster ? `<img loading="lazy" src="https://image.tmdb.org/t/p/w154${x.poster}" alt="">` : '<span class="est-mejor-sin"></span>'}
            <div class="fm-info"><div class="fm-t">${_escHtml(x.nombre)}</div><div class="fm-m">${_escHtml(sub)}</div>
              ${x.grupo==='terminadas' && !x.vistos ? `<div class="ms-barra"><div style="width:100%"></div></div><div class="ms-n">${x.d.number_of_episodes||'?'} episodios</div>` : x.grupo!=='empezar' ? `<div class="ms-barra"><div style="width:${pct}%"></div></div><div class="ms-n">${x.vistos} de ${x.emitidos||x.d.number_of_episodes||'?'} episodios${x.q.pendientes ? ` · ${x.q.pendientes} por emitir` : ''}</div>` : ''}</div></div>`;
        };
        const html = G.map(([g,t])=>{ const l = series.filter(x=>x.grupo===g); return l.length ? `<div class="ms-grupo"><div class="fm-k">${t} · ${l.length}</div>${l.map(fila).join('')}</div>` : ''; }).join('');
        const total = series.reduce((t,x)=>t+x.vistos,0);
        cont.innerHTML = series.length ? `<p class="rk-ayuda">${series.length} series · ${total} episodios vistos</p>${html}` : '<p class="rk-ayuda">Todavía no sigues ninguna serie. Márcalas como pendientes o ve marcando episodios desde su ficha.</p>';
      }catch(e){ if(turno===window._msTurno) cont.innerHTML = '<p class="rk-ayuda">No se pudieron cargar tus series. Comprueba tu conexión.</p>'; }
    }
    // ══ PÁGINA DE SAGA: todas las entregas en orden, tu progreso y lo que dura la maratón ══
    async function abrirSaga(colId){
      irA('p-saga');
      const cont = document.getElementById('saga-cont'), turno = (window._sagaTurno = (window._sagaTurno||0)+1);
      document.getElementById('saga-titulo').textContent = 'Saga';
      cont.innerHTML = '<div class="desc-hero skeleton"></div><p class="rk-ayuda">Cargando la saga…</p>';
      try{
        const col = await _tmdbCacheado(`/collection/${colId}&language=es-ES`);
        const partes = (col.parts||[]).filter(x=>x.poster_path).sort((a,b)=>(a.release_date||'9999').localeCompare(b.release_date||'9999'));
        const dets = await _fetchEnLotes(partes, x=>_tmdbCacheado(`/movie/${x.id}&language=es-ES`).catch(()=>null), 5);
        if(sesionActual && !(window.idsVistosSet && window.idsVistosSet.size)){ try{ await refrescarIdsVistos(); }catch(e){} }
        await _descCargarPendientes();
        if(turno!==window._sagaTurno) return;
        const hoy = _hoyISO(), vistos = window.idsVistosSet || new Set(), pend = window._descPend || new Set();
        const lista = partes.map((x,i)=>({...x, _tipo:'movie', title:x.title||x.name, _r:dets[i]?.runtime||0, _visto:vistos.has(`${x.id}-movie`), _pend:pend.has(`${x.id}-movie`), _fut:!x.release_date || x.release_date>hoy}));
        window._sagaLista = lista; window._sagaId = colId;
        const salidas = lista.filter(x=>!x._fut), vistas = salidas.filter(x=>x._visto), faltan = salidas.filter(x=>!x._visto);
        const min = l => l.reduce((t,x)=>t+(x._r||0),0);
        const nombre = String(col.name||'Saga').replace(/\s*[-–:]\s*Colecci[oó]n$/i,'').replace(/^Colecci[oó]n\s+(de\s+)?/i,'').trim();
        const anios = salidas.map(x=>x.release_date.slice(0,4));
        document.getElementById('saga-titulo').textContent = nombre;
        const porAnadir = faltan.filter(x=>!x._pend);
        cont.innerHTML = `
          <div class="saga-hero" style="background-image:url('https://image.tmdb.org/t/p/${_TAM_FONDO}${col.backdrop_path||partes[0]?.backdrop_path||''}')">
            <div class="desc-hero-velo"></div>
            <div class="saga-hero-info"><div class="desc-hero-k">Saga · ${lista.length} películas${anios.length ? ` · ${anios[0]}–${anios[anios.length-1]}` : ''}</div><div class="desc-hero-t">${_escHtml(nombre)}</div></div>
          </div>
          <div class="saga-progreso">
            <div class="saga-prog-t"><b>Has visto ${vistas.length} de ${salidas.length}</b>${faltan.length ? ` · te faltan ${faltan.length}${min(faltan) ? ` (${formatDuracion(min(faltan))})` : ''}` : ' · ¡saga completa!'}</div>
            <div class="lg-barra"><div style="width:${salidas.length ? Math.round(vistas.length/salidas.length*100) : 0}%"></div></div>
            ${min(salidas) ? `<div class="saga-prog-m">Maratón completa: <b>${formatDuracion(min(salidas))}</b>${lista.some(x=>x._fut) ? ' · y alguna más por estrenar' : ''}</div>` : ''}
            ${sesionActual && porAnadir.length ? `<button type="button" class="cta-btn saga-anadir" onclick="sagaAnadirFaltan(this)">＋ Añadir ${porAnadir.length===1 ? 'la que me falta' : `las ${porAnadir.length} que me faltan`} a «Para ver»</button>` : ''}
          </div>
          ${col.overview ? `<p class="saga-sinopsis">${_escHtml(col.overview)}</p>` : ''}
          <div class="saga-lista">${lista.map((x,i)=>`
            <div class="saga-fila${x._visto?' visto':''}" onclick="abrirDetalle(_sagaLista[${i}])" ${_lp({id:x.id,tipo:'movie',t:x.title,poster:x.poster_path,f:x.release_date})}>
              <span class="saga-n">${i+1}</span>
              <img loading="lazy" src="https://image.tmdb.org/t/p/w154${x.poster_path}" alt="">
              <div class="fm-info"><div class="fm-t">${_escHtml(x.title)}</div>
                <div class="fm-m">${x.release_date ? x.release_date.slice(0,4) : 'Sin fecha'}${x._r ? ' · '+formatDuracion(x._r) : ''}${x.vote_average ? ` · ★ ${_dec1(x.vote_average)}` : ''}</div></div>
              <span class="saga-e ${x._visto?'v':x._fut?'f':x._pend?'p':''}">${x._visto ? '<svg viewBox="0 0 24 24"><path d="M5 12l5 5L19 7"/></svg> Vista' : x._fut ? (x.release_date ? new Date(x.release_date+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'}) : 'Próximamente') : x._pend ? '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21V3Z"/></svg> Para ver' : '○ Sin ver'}</span>
            </div>`).join('')}</div>`;
      }catch(e){ if(turno===window._sagaTurno) cont.innerHTML = '<p class="rk-ayuda">No se pudo cargar la saga. Comprueba tu conexión.</p>'; }
    }
    async function sagaAnadirFaltan(btn){
      if(!sesionActual){ mostrarCuenta(); return; }
      const faltan = (window._sagaLista||[]).filter(x=>!x._visto && !x._fut && !x._pend); if(!faltan.length) return;
      btn.disabled = true; btn.textContent = 'Añadiendo…';
      const uid = sesionActual.user.id;
      const { error } = await sb.from('mi_biblioteca').upsert(faltan.map(x=>({user_id:uid, perfil_id:perfilActivo, tmdb_id:x.id, tipo:'movie', titulo:x.title, poster_path:x.poster_path||null, anio:(x.release_date||'').slice(0,4), pendiente:true})), { onConflict:'perfil_id,tmdb_id,tipo' });
      if(error){ btn.disabled = false; btn.textContent = 'No se pudo guardar. Reintentar'; return; }
      _avisoDeshacer(`＋ ${faltan.length} ${faltan.length===1?'película añadida':'películas añadidas'} a «Para ver»`, async ()=>{
        const { error:e2 } = await sb.from('mi_biblioteca').update({pendiente:false}).eq('user_id', uid).eq('perfil_id', perfilActivo).eq('tipo','movie').in('tmdb_id', faltan.map(x=>x.id));
        if(e2) throw e2; abrirSaga(window._sagaId);
      });
      abrirSaga(window._sagaId);
    }
    // ══ TOP 10 DE HOY: lo más visto del día en TMDB (películas y series), con el número gigante ══
    const _descTopVer = () => { try{ return localStorage.getItem('cm:descTop') || 'all'; }catch(e){ return 'all'; } };
    async function descTopVer(v){
      try{ if(v==='all') localStorage.removeItem('cm:descTop'); else localStorage.setItem('cm:descTop', v); }catch(e){}
      const el = document.getElementById('desc-top10'), alto = el ? el.offsetHeight : 0; if(el) el.style.minHeight = alto+'px';
      await _descPintarTop10(_descPlataforma());
      if(el){ el.style.minHeight = ''; el.querySelector('.desc-scroll')?.classList.add('entra'); }
    }
    async function _descPintarTop10(prov){
      const el = document.getElementById('desc-top10'); if(!el) return;
      if(prov){ el.innerHTML = ''; return; }
      el.innerHTML = '';
      try{
        const ver = _descTopVer();
        const r = await _descDatos({k:`top10-${ver}`, custom:async()=>{
          const d = await _tmdbJson(`/trending/${ver}/day&language=es-ES`);
          return {lista:(d.results||[]).map(x=>({...x, media_type:x.media_type||ver})).filter(x=>['movie','tv'].includes(x.media_type) && x.poster_path && !esOculta(x.id, x.media_type)).slice(0,10).map(x=>({...x, _tipo:x.media_type, title:x.title||x.name, release_date:x.release_date||x.first_air_date})), paginas:1};
        }}, 1);
        window._top10 = r.lista;
        if(r.lista.length<5) return;
        if(window._descYaSale) r.lista.forEach(x=>{ window._descYaSale.set(`${x.id}-${x._tipo}`, -1); });
        el.innerHTML = `<div class="desc-fila-cab"><h3>Top 10 de hoy<span class="desc-seg">${[['all','Todo'],['movie','Películas'],['tv','Series']].map(([k,l])=>`<button type="button" class="${k===ver?'on':''}" onclick="descTopVer('${k}')">${l}</button>`).join('')}</span></h3></div>
          <div class="desc-scroll top10">${r.lista.map((p,i)=>`<div class="top10-c" data-k="${p.id}-${p._tipo}" onclick="abrirDetalle(_top10[${i}])" ${_lp({id:p.id,tipo:p._tipo,t:p.title,poster:p.poster_path,f:p.release_date})}>
            <span class="top10-n">${i+1}</span>
            <div class="desc-poster"><img loading="lazy" src="https://image.tmdb.org/t/p/w342${p.poster_path}" alt="">${_descMarca(p)}</div></div>`).join('')}</div>`;
      }catch(e){ el.innerHTML = ''; }
    }
    // ══ ESTUDIOS Y PRODUCTORAS: desde la ficha o desde Descubre, todo lo que han hecho ══
    const DESC_ESTUDIOS = [[41077,'A24',/a24/i],[3,'Pixar',/pixar/i],[10342,'Studio Ghibli',/ghibli/i],[420,'Marvel Studios',/marvel/i],[1,'Lucasfilm',/lucasfilm/i],[3172,'Blumhouse',/blumhouse/i],
      [6125,'Disney Animation',/disney/i],[521,'DreamWorks Animation',/dreamworks/i],[6704,'Illumination',/illumination/i],[11537,'Laika',/laika/i],[297,'Aardman',/aardman/i],
      [9996,'Syncopy',/syncopy/i],[56,'Amblin',/amblin/i],[90733,'Neon',/neon/i],[13184,'Annapurna',/annapurna/i],[81,'Plan B',/plan b/i],[43,'Searchlight',/searchlight/i],[49,'El Deseo',/deseo/i]];
    function abrirEstudio(id, nombre, tipo, orden){
      const k = `est-${Number(id)}`;
      window._descExtra[k] = {k, n:nombre, e:'', movie:`with_companies=${Number(id)}`, tv:`with_companies=${Number(id)}`};
      descAbrirGenero(k, tipo, orden);
    }
    function abrirEstudioFicha(i){ const c = (window._estudiosFicha||[])[i]; if(c) abrirEstudio(c.id, c.name); }
    async function _descPintarEstudios(){
      const el = document.getElementById('desc-estudios'); if(!el) return;
      if(!window._estudiosOk){
        let cache = null; try{ cache = JSON.parse(localStorage.getItem('cm:estudios')||'null'); }catch(e){}
        if(cache && Date.now()-cache.t < 30*864e5) window._estudiosOk = cache.l;
        else{
          // se comprueba con TMDB el nombre de cada estudio (y se trae su logo); si no cuadra, no se muestra
          const res = await _fetchEnLotes(DESC_ESTUDIOS, async ([id,n,re])=>{ try{ const d = await _tmdbJson(`/company/${id}`); return d && re.test(d.name||'') ? {id, n, logo:d.logo_path||''} : null; }catch(e){ return null; } }, 6);
          window._estudiosOk = res.filter(Boolean);
          if(window._estudiosOk.length) try{ localStorage.setItem('cm:estudios', JSON.stringify({t:Date.now(), l:window._estudiosOk})); }catch(e){}
        }
      }
      const l = window._estudiosOk || [];
      el.innerHTML = l.length ? `<div class="desc-fila-cab"><h3>Explora por estudio</h3></div><div class="desc-gen-scroll">${l.map(x=>`<button type="button" class="desc-est" onclick="abrirEstudio(${x.id},'${_escHtml(x.n).replace(/'/g,"\\'")}')">${x.logo ? `<img loading="lazy" src="https://image.tmdb.org/t/p/w185${x.logo}" alt="${_escHtml(x.n)}">` : `<span>${_escHtml(x.n)}</span>`}</button>`).join('')}</div>` : '';
    }
    // ── Pantalla Buscar (pestaña de abajo): títulos y personas, con su propia lista de resultados ──
    function abrirBuscar(){
      irA('p-buscar', true);
      _buscarPintarRecientes();
      const inp = document.getElementById('buscar-input');
      if(!inp.value) setTimeout(()=>inp.focus(), 50);
    }
    // Sugerencias mientras escribes (títulos y personas) y tus últimas búsquedas
    function _separarAnio(q){ const m = String(q).trim().match(/^(.*\S)\s+\(?((?:18|19|20)\d{2})\)?$/); return m ? {q:m[1], anio:m[2]} : {q:String(q).trim(), anio:''}; }
    function _buscarSugerir(){
      clearTimeout(window._sugT);
      const q = document.getElementById('buscar-input').value.trim(), el = document.getElementById('buscar-sug');
      if(q.length<2){ el.innerHTML = ''; if(!q){ document.getElementById('resultados-buscar').innerHTML = ''; window._bus = null; } _buscarPintarRecientes(); return; }
      document.getElementById('buscar-recientes').innerHTML = '';
      window._sugT = setTimeout(async ()=>{
        const turno = (window._sugTurno = (window._sugTurno||0)+1), {q:texto, anio} = _separarAnio(q);
        try{
          const d = await _tmdbJson(`/search/multi&language=es-ES&include_adult=false&query=${encodeURIComponent(texto)}&page=1`);
          if(turno!==window._sugTurno) return;
          let r = (d.results||[]).filter(x=>['movie','tv','person'].includes(x.media_type) && (x.poster_path || x.profile_path) && !(x.media_type!=='person' && esOculta(x.id, x.media_type))
            && (x.media_type==='person' ? (x.popularity||0)>=1.5 && (x.known_for||[]).some(k=>(k.vote_count||0)>=100) : _busUtil(x)));
          if(anio){ const con = r.filter(x=>x.media_type==='person' || (x.release_date||x.first_air_date||'').startsWith(anio)); if(con.length) r = con; }
          r = r.sort((a,b)=>(b.popularity||0)-(a.popularity||0)).slice(0,8); // lo más conocido primero («nolan» → Christopher Nolan)
          window._sug = r;
          el.innerHTML = r.map((x,i)=>{
            const per = x.media_type==='person', f = (x.release_date||x.first_air_date||'').slice(0,4);
            const orig = !per && (x.original_title||x.original_name), verO = orig && normalizarTitulo(orig)!==normalizarTitulo(x.title||x.name||'');
            const sub = per ? `${x.known_for_department==='Directing' ? 'Dirección' : 'Interpretación'}${x.known_for?.[0] ? ` · ${_escHtml(x.known_for[0].title||x.known_for[0].name||'')}` : ''}` : `${x.media_type==='tv'?'Serie':'Película'}${f ? ' · '+f : ''}${x.vote_average ? ` · ★ ${_dec1(x.vote_average)}` : ''}`;
            return `<button type="button" class="sug${per?' per':''}" onclick="abrirSugerencia(${i})"><img loading="lazy" src="https://image.tmdb.org/t/p/w92${per ? x.profile_path : x.poster_path}" alt=""><span class="sug-t"><b>${_escHtml(x.title||x.name||'')}</b><span>${verO ? `${_escHtml(orig)} · ` : ''}${sub}</span></span></button>`;
          }).join('');
        }catch(e){}
      }, 280);
    }
    function abrirSugerencia(i){
      const x = (window._sug||[])[i]; if(!x) return;
      _buscarGuardarReciente(document.getElementById('buscar-input').value.trim());
      if(x.media_type==='person') mostrarFilmografia(x.id, x.name, x.profile_path||'', x.known_for_department==='Directing' ? 'Director' : 'Actor');
      else abrirDetalle({...x, _tipo:x.media_type, title:x.title||x.name, release_date:x.release_date||x.first_air_date});
    }
    function _buscarRecientes(){ try{ const a = JSON.parse(localStorage.getItem(_lsPerfil('busquedas'))||'[]'); return Array.isArray(a) ? a : []; }catch(e){ return []; } }
    function _buscarGuardarReciente(q){
      q = String(q||'').trim(); if(q.length<2) return;
      const a = [q, ..._buscarRecientes().filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,8);
      try{ localStorage.setItem(_lsPerfil('busquedas'), JSON.stringify(a)); }catch(e){}
    }
    function _buscarPintarRecientes(){
      const el = document.getElementById('buscar-recientes'), a = _buscarRecientes();
      if(!el) return;
      if(document.getElementById('buscar-input').value.trim() || document.getElementById('resultados-buscar')?.innerHTML.trim()){ el.innerHTML = ''; return; }
      const tend = window._busTend && window._busTend.length ? `<section class="bus-bloque"><h3 class="bus-h">Lo más buscado hoy</h3><div class="bus-tend">${window._busTend.slice(0,10).map((p,i)=>`<button type="button" class="bus-tend-f" onclick="abrirDetalle(_busTend[${i}])" ${_lp({id:p.id,tipo:p._tipo,t:p.title,poster:p.poster_path,f:p.release_date})}><span class="bus-tend-n">${i+1}</span><img loading="lazy" src="https://image.tmdb.org/t/p/w92${p.poster_path}" alt=""><span class="bus-tend-t"><b>${_escHtml(p.title)}</b><span>${p._tipo==='tv' ? 'Serie' : 'Película'}${(p.release_date||'').slice(0,4) ? ' · '+p.release_date.slice(0,4) : ''}</span></span></button>`).join('')}</div></section>` : '';
      if(!window._busTend) _busCargarTend();
      if(!a.length){ el.innerHTML = tend; return; }
      el.innerHTML = `<div class="busc-rec-cab"><span>Búsquedas recientes</span><button type="button" onclick="try{localStorage.removeItem(_lsPerfil('busquedas'))}catch(e){};_buscarPintarRecientes()">Borrar</button></div>
        <div class="busc-rec">${a.map((q,i)=>`<button type="button" onclick="buscarReciente(${i})">${_escHtml(q)}</button>`).join('')}</div>` + tend;
    }
    async function _busCargarTend(){
      window._busTend = [];
      try{
        const d = await _tmdbJson('/trending/all/day&language=es-ES');
        window._busTend = (d.results||[]).filter(x=>['movie','tv'].includes(x.media_type) && x.poster_path && !esOculta(x.id, x.media_type)).slice(0,12).map(x=>_busNorm({...x, _tipo:x.media_type}));
        if(typeof _descFechasES==='function') await _descFechasES(window._busTend);
      }catch(e){}
      if(window._busTend.length) _buscarPintarRecientes();
    }
    function buscarReciente(i){ const q = _buscarRecientes()[i]; if(!q) return; document.getElementById('buscar-input').value = q; buscarEnPantalla(); }
    async function buscarEnPantalla(){
      const inp = document.getElementById('buscar-input'), q = inp.value.trim(); if(!q) return;
      clearTimeout(window._sugT); window._sugTurno = (window._sugTurno||0)+1;
      document.getElementById('buscar-sug').innerHTML = ''; document.getElementById('buscar-recientes').innerHTML = '';
      _buscarGuardarReciente(q);
      const btn = document.getElementById('buscar-btn'), div = document.getElementById('resultados-buscar');
      inp.blur(); btn.disabled = true; btn.textContent = 'Buscando…';
      div.innerHTML = '<p class="rk-ayuda">Buscando…</p>';
      try{ await _busBuscar(q); }
      catch(e){ div.innerHTML = '<p class="rk-ayuda">No se pudo buscar. Comprueba tu conexión e inténtalo de nuevo.</p>'; }
      finally{ btn.disabled = false; btn.textContent = 'Buscar'; }
    }
    // ── Resultados de Buscar: personas, títulos por relevancia, erratas y «Parecidas» aparte ──
    const _busPeso = x => Math.log((x.vote_count||0)+1)*2 + Math.log((x.popularity||0)+1)*3;
    const _busUtil = x => !!(x.poster_path || x.profile_path) && ((x.vote_count||0)>=10 || (x.popularity||0)>=5);
    function _busNivel(x, qn){
      return Math.min(...[x.title,x.name,x.original_title,x.original_name].filter(Boolean).map(t=>{ const n = normalizarTitulo(t);
        return n===qn ? 0 : n.startsWith(qn) ? 1 : n.split(/\s+/).some(w=>w.startsWith(qn)) ? 2 : n.includes(qn) ? 3 : 4; }), 4);
    }
    const _busNorm = x => ({...x, title:x.title||x.name, release_date:x.release_date||x.first_air_date});
    async function _busTitulos(texto, anio){
      const qn = normalizarTitulo(texto);
      const res = await Promise.all(['movie','tv'].map(t=>_tmdbJson(`/search/${t}&language=es-ES&query=${encodeURIComponent(texto)}${anio ? (t==='movie' ? `&year=${anio}` : `&first_air_date_year=${anio}`) : ''}&page=1`)
        .then(d=>(d.results||[]).map(x=>_busNorm({...x, _tipo:t}))).catch(()=>[])));
      return res.flat().filter(x=>x.poster_path && _busUtil(x) && !esOculta(x.id, x._tipo))
        .map(x=>({x, s:_busPeso(x) + [6,4,2,0,0][_busNivel(x, qn)]})).sort((a,b)=>b.s-a.s).map(o=>o.x);
    }
    // Erratas: se prueban las letras cambiadas de sitio y las que sobran («matirx» → «matrix»)
    async function _busCorregir(texto){
      const t = texto.toLowerCase(); if(t.length<4 || t.length>30) return null;
      const vs = new Set();
      for(let i=0;i<t.length-1;i++) vs.add(t.slice(0,i)+t[i+1]+t[i]+t.slice(i+2));
      for(let i=0;i<t.length;i++) vs.add(t.slice(0,i)+t.slice(i+1));
      vs.delete(t);
      const lista = [...vs].filter(v=>v.trim().length>=3 && !/\s\s/.test(v)).slice(0,40);
      let mejor = null;
      await _fetchEnLotes(lista, async v=>{
        try{
          const d = await _tmdbJson(`/search/multi&language=es-ES&include_adult=false&query=${encodeURIComponent(v)}&page=1`), vn = normalizarTitulo(v);
          (d.results||[]).filter(x=>['movie','tv','person'].includes(x.media_type) && _busUtil(x)).slice(0,3).forEach(x=>{
            const sc = _busPeso(x) + (normalizarTitulo(x.title||x.name||'').includes(vn) ? 6 : 0);
            if(!mejor || sc>mejor.s) mejor = {v, s:sc};
          });
        }catch(e){}
      }, 10);
      return mejor && mejor.s>=14 ? mejor.v : null;
    }
    async function _busBuscar(q){
      let {q:texto, anio} = _separarAnio(q);
      let [titulos, personas] = await Promise.all([_busTitulos(texto, anio), _buscarPersonas(texto)]);
      let corregido = null;
      if(!titulos.length && !personas.length){
        const c = await _busCorregir(texto);
        if(c){ corregido = c; texto = c; [titulos, personas] = await Promise.all([_busTitulos(c, anio), _buscarPersonas(c)]); }
      }
      const qn = normalizarTitulo(texto), t0 = titulos[0];
      // Si lo buscado es claramente una persona («almodovar», «tom hanks»), debajo van sus títulos
      const cand = personas.find(x=>(x.popularity||0)>=1.5);
      const estrella = cand && !(t0 && _busNivel(t0, qn)===0 && (t0.vote_count||0)>=500) ? cand : null;
      let suyas = [], parecidas = [];
      if(estrella){
        try{
          const cc = await _tmdbJson(`/person/${estrella.id}/combined_credits&language=es-ES`), dir = estrella.known_for_department==='Directing';
          const ya = new Set();
          suyas = (dir ? (cc.crew||[]).filter(c=>c.job==='Director') : (cc.cast||[])).filter(c=>c.poster_path && (c.vote_count||0)>=50 && !(c.media_type==='tv' && (c.episode_count||0)<3)
              && !(c.genre_ids||[]).some(g=>[10763,10764,10767].includes(g)) && !/^(self|himself|herself|él mismo|ella misma)\b/i.test(c.character||''))
            .filter(c=>{ const k = `${c.media_type}-${c.id}`; if(ya.has(k)) return false; ya.add(k); return true; })
            .sort((a,b)=>_busPeso(b)-_busPeso(a)).slice(0,18).map(c=>_busNorm({...c, _tipo:c.media_type}));
          titulos = titulos.filter(x=>!ya.has(`${x._tipo}-${x.id}`));
        }catch(e){}
      } else if(t0){
        try{
          const d = await _tmdbJson(`/${t0._tipo}/${t0.id}/recommendations&language=es-ES&page=1`), ya = new Set(titulos.map(x=>`${x._tipo}-${x.id}`));
          parecidas = (d.results||[]).map(x=>_busNorm({...x, _tipo:x.media_type||t0._tipo})).filter(x=>x.poster_path && (x.vote_average||0)>=6 && (x.vote_count||0)>=50 && !ya.has(`${x._tipo}-${x.id}`) && !esOculta(x.id, x._tipo)).slice(0,20);
        }catch(e){}
      }
      if(typeof _descFechasES==='function') await Promise.all([_descFechasES(titulos), _descFechasES(suyas), _descFechasES(parecidas)]);
      window._bus = {q, corregido, personas, estrella, suyas, titulos:titulos.slice(0,30), parecidas, base:t0, filtro:'todo'};
      _busPintar();
    }
    function busFiltro(f){ if(!window._bus) return; window._bus.filtro = f; _busPintar(); }
    function _busPintar(){
      const B = window._bus, div = document.getElementById('resultados-buscar'); if(!B || !div) return;
      const f = B.filtro, pasa = x => f==='todo' || x._tipo===f;
      const todos = [...B.suyas, ...B.titulos, ...B.parecidas];
      const n = {movie: todos.filter(x=>x._tipo==='movie').length, tv: todos.filter(x=>x._tipo==='tv').length, person: B.personas.length};
      if(!n.movie && !n.tv && !n.person){ div.innerHTML = `<p class="rk-ayuda">Nada para «${_escHtml(B.q)}».</p>`; return; }
      const chips = [['todo','Todo'],['movie','Películas'],['tv','Series'],['person','Personas']].filter(([k])=>k==='todo' || n[k]);
      window._busVS = B.suyas.filter(pasa); window._busVT = B.titulos.filter(pasa); window._busVP = B.parecidas.filter(pasa);
      [..._busVS, ..._busVT].forEach(x=>{ x._verOriginal = true; });
      window._personasBuscadas = B.personas;
      const verPer = (f==='todo' || f==='person') && B.personas.length, verTit = f!=='person';
      const rejilla = (arr, nombre) => `<div class="desc-rejilla">${arr.map((p,i)=>_descTarjeta(p, nombre, i)).join('')}</div>`;
      const nombreE = B.estrella ? _escHtml(B.estrella.name) : '';
      div.innerHTML = `${chips.length>2 ? `<div class="bus-filtros">${chips.map(([k,l])=>`<button type="button" class="${k===f?'on':''}" onclick="busFiltro('${k}')">${l}${k!=='todo' ? `<small>${n[k]}</small>` : ''}</button>`).join('')}</div>` : ''}
        ${B.corregido ? `<div class="bus-corr">Mostrando «<b>${_escHtml(B.corregido)}</b>»</div>` : ''}
        ${verPer ? `<section class="bus-bloque"><h3 class="bus-h">Personas</h3>${B.personas.map((x,i)=>`<div class="persona-row" onclick="abrirPersonaBuscada(${i})"><img class="persona-avatar" src="https://image.tmdb.org/t/p/w92${x.profile_path}" alt=""><div><div class="persona-nombre">${_escHtml(x.name)}</div><div class="persona-rol-tag">${x.known_for_department==='Directing' ? 'Dirección' : 'Interpretación'}${x.known_for?.[0] ? ` · ${_escHtml(x.known_for[0].title||x.known_for[0].name||'')}` : ''}</div></div><span class="persona-arrow">›</span></div>`).join('')}</section>` : ''}
        ${verTit && _busVS.length ? `<section class="bus-bloque"><h3 class="bus-h">${B.estrella.known_for_department==='Directing' ? 'Dirigidas por' : 'Con'} ${nombreE}</h3>${rejilla(_busVS, '_busVS')}</section>` : ''}
        ${verTit && _busVT.length ? `<section class="bus-bloque"><h3 class="bus-h">${B.estrella ? 'Títulos' : 'Resultados'}</h3>${rejilla(_busVT, '_busVT')}</section>` : ''}
        ${verTit && _busVP.length ? `<section class="bus-bloque"><div class="desc-fila-cab"><h3 class="bus-h">Parecidas a ${_escHtml(B.base.title)}</h3></div><div class="desc-scroll">${_busVP.map((p,i)=>_descTarjeta(p, '_busVP', i)).join('')}</div></section>` : ''}`;
      if(typeof _prevProgramarObservar==='function') _prevProgramarObservar();
    }
    // Actores y directores cuyo nombre contiene todas las palabras buscadas («Almodóvar», «Cate Blanchett»…)
    async function _buscarPersonas(q){
      try{
        const palabras=normalizarTitulo(q).split(/\s+/).filter(Boolean);
        const res=(await _tmdbJson(`/search/person&language=es-ES&query=${encodeURIComponent(q)}&page=1`)).results||[];
        return res.filter(x=>x.profile_path && (x.popularity||0)>=1 && ['Acting','Directing'].includes(x.known_for_department)
            && palabras.every(w=>normalizarTitulo(x.name||'').includes(w))).slice(0,3);
      }catch(e){ return []; }
    }
    function _pintarPersonasBuscadas(personas){
      const enBuscar=window._destinoBuscar, div=document.getElementById(enBuscar?'resultados-buscar':'resultados');
      div.querySelector('.personas-busqueda')?.remove();
      if(!personas.length) return;
      window._personasBuscadas=personas;
      if(!div.querySelector('.res-lista')) div.querySelectorAll(':scope > p').forEach(x=>x.remove()); // solo hay personas
      div.insertAdjacentHTML('afterbegin',`<div class="personas-busqueda"><div class="result-title" style="margin-bottom:10px">Personas</div>${personas.map((x,i)=>`
        <div class="persona-row" onclick="abrirPersonaBuscada(${i})"><img class="persona-avatar" src="https://image.tmdb.org/t/p/w92${x.profile_path}" alt="${_escHtml(x.name)}"><div><div class="persona-nombre">${_escHtml(x.name)}</div><div class="persona-rol-tag">${x.known_for_department==='Directing'?'Dirección':'Interpretación'} · Ver filmografía</div></div><span class="persona-arrow">›</span></div>`).join('')}</div>`);
    }
    function abrirPersonaBuscada(i){
      const x=(window._personasBuscadas||[])[i]; if(!x) return;
      mostrarFilmografia(x.id, x.name, x.profile_path||'', x.known_for_department==='Directing'?'Director':'Actor');
    }

    function mostrarResultados(items,reset,titulo,error){
      const enBuscar=window._destinoBuscar, div=document.getElementById(enBuscar?'resultados-buscar':'resultados'), arr=enBuscar?'itemsBuscar':'itemsActuales';
      if(!items||!items.length){div.innerHTML=`<p style="color:var(--k-61635e);margin-top:16px">${error?_escHtml(error):'No encontramos nada. Prueba otra combinación.'}</p>`;return;}
      window[arr]=items;
      div.innerHTML=`<div class="result-header"><div class="result-title">${titulo?_escHtml(titulo):'Recomendaciones'}</div><div class="res-acciones">${titulo?'':'<div class="btn-otras" onclick="buscar(false)">Ver otras ↻</div>'}${_descVistaBotones()}</div></div><div class="res-lista" data-arr="${arr}"></div>`;
      _pintarResLista(div.querySelector('.res-lista'));
      if(!reset && !enBuscar)div.scrollIntoView({behavior:'smooth'});
    }

    // ── ACENTO DINÁMICO SEGÚN EL PÓSTER ──────────────────────────────────
    // TMDB no siempre sirve sus imágenes con cabeceras CORS consistentes (problema
    // conocido y documentado en su propio foro), así que esto puede fallar en
    // según qué imagen o navegador. Por eso todo va en try/catch y, si falla,
    // se queda tal cual con el morado de siempre — nunca rompe la ficha.
    function _extraerColorPoster(src){
      return new Promise((resolve)=>{
        try{
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = ()=>{
            try{
              const w = 24, h = 36;
              const canvas = document.createElement('canvas');
              canvas.width = w; canvas.height = h;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0, w, h);
              const data = ctx.getImageData(0,0,w,h).data;
              // Color dominante más vivo (no la media, que en casi todos los pósters sale gris):
              // se agrupan los píxeles por tono y pesa más lo saturado
              const cubos = Array.from({length:12}, ()=>({w:0, r:0, g:0, b:0}));
              let r=0,g=0,b=0,n=0;
              for(let i=0;i<data.length;i+=4){
                const R=data[i], G=data[i+1], B=data[i+2], mx=Math.max(R,G,B), mn=Math.min(R,G,B);
                const br = (R+G+B)/3;
                if(br<18 || br>240) continue; // negro/blanco puro (bordes, letras) fuera
                r+=R; g+=G; b+=B; n++;
                const sat = mx ? (mx-mn)/mx : 0; if(sat<0.18 || mx<40) continue;
                let hue = 0; const d = mx-mn;
                if(mx===R) hue = ((G-B)/d + 6) % 6; else if(mx===G) hue = (B-R)/d + 2; else hue = (R-G)/d + 4;
                const c = cubos[Math.floor(hue*2) % 12], w = sat*sat*(mx/255);
                c.w += w; c.r += R*w; c.g += G*w; c.b += B*w;
              }
              if(!n){ resolve(null); return; }
              const top = cubos.reduce((a,c)=>c.w>a.w ? c : a, cubos[0]);
              let col = top.w > n*0.02 ? {r:top.r/top.w, g:top.g/top.w, b:top.b/top.w} : {r:r/n, g:g/n, b:b/n};
              // tono legible sobre fondo oscuro: saturación mínima y luminosidad media
              const rr=col.r/255, gg=col.g/255, bb=col.b/255, mx=Math.max(rr,gg,bb), mn=Math.min(rr,gg,bb);
              let H=0, S=0, L=(mx+mn)/2;
              if(mx!==mn){ const d=mx-mn; S = L>0.5 ? d/(2-mx-mn) : d/(mx+mn); H = mx===rr ? ((gg-bb)/d + (gg<bb?6:0)) : mx===gg ? (bb-rr)/d + 2 : (rr-gg)/d + 4; H/=6; }
              if(top.w > n*0.02) S = Math.max(S, 0.5);
              L = Math.min(0.56, Math.max(0.42, L));
              const h2r = (p,q,t)=>{ if(t<0) t+=1; if(t>1) t-=1; return t<1/6 ? p+(q-p)*6*t : t<1/2 ? q : t<2/3 ? p+(q-p)*(2/3-t)*6 : p; };
              const q = L<0.5 ? L*(1+S) : L+S-L*S, pp = 2*L-q;
              resolve(S ? { r:Math.round(h2r(pp,q,H+1/3)*255), g:Math.round(h2r(pp,q,H)*255), b:Math.round(h2r(pp,q,H-1/3)*255) } : { r:Math.round(L*255), g:Math.round(L*255), b:Math.round(L*255) });
            }catch(e){ resolve(null); } // canvas contaminado por CORS u otro fallo: degradamos al acento fijo
          };
          img.onerror = ()=>resolve(null);
          // Copia aparte y en pequeño: si se reutiliza el póster ya cargado (pedido sin permiso CORS), el navegador no deja leer sus colores
          img.src = String(src).replace(/\/t\/p\/w\d+\//,'/t/p/w92/') + (String(src).includes('?') ? '&' : '?') + 'cm=color';
        }catch(e){ resolve(null); }
      });
    }
    function _aplicarAcentoDetalle(rgb){
      const el = document.getElementById('p-detalle');
      const meta = document.querySelector('meta[name="theme-color"]');
      window.acentoDetalleActual = rgb;
      if(!rgb){
        el.style.removeProperty('--acento-detalle');
        el.style.removeProperty('--acento-detalle-suave');
        el.style.removeProperty('--acento-detalle-bg');
        if(meta) meta.setAttribute('content', _colorBarra());
        return;
      }
      const {r,g,b} = rgb;
      const aclarar = v=>Math.round(v + (255-v)*0.35); // aclaramos para que siga leyéndose igual de bien que el morado actual sobre fondo oscuro
      el.style.setProperty('--acento-detalle', `rgb(${r},${g},${b})`);
      el.style.setProperty('--acento-detalle-suave', `rgb(${aclarar(r)},${aclarar(g)},${aclarar(b)})`);
      el.style.setProperty('--acento-detalle-bg', `rgba(${r},${g},${b},0.14)`);
      if(meta) meta.setAttribute('content', `rgb(${r},${g},${b})`);
    }

    // Nombre del país en español a partir de su código (TMDB lo da en inglés aunque se pida es-ES)
    function _paisEs(iso){ try{ return iso ? new Intl.DisplayNames(['es'],{type:'region'}).of(iso) : ''; }catch(e){ return ''; } }
    // Transición del póster a la ficha (como en las apps nativas): el póster que pulsas «vuela» hasta su sitio en la ficha.
    // Solo si el navegador lo admite, no se ha pedido reducir el movimiento y el clic fue en el póster de ese mismo título.
    let _vtOrigen = null;
    document.addEventListener('click', e=>{
      const img = e.target.closest && (e.target.closest('img') || e.target.closest('.desc-card, .similar-card, .desc-rk')?.querySelector('img'));
      _vtOrigen = img && /image\.tmdb\.org\/t\/p\//.test(img.currentSrc||img.src) ? {img, t:Date.now()} : null;
    }, true);
    function abrirDetalle(p, desdeHistorial){
      const o = _vtOrigen; _vtOrigen = null;
      const vale = o && document.startViewTransition && Date.now()-o.t < 1000 && o.img.isConnected && p && p.poster_path
        && (o.img.currentSrc||o.img.src).includes(p.poster_path) && !matchMedia('(prefers-reduced-motion: reduce)').matches
        && o.img.getBoundingClientRect().width > 30;
      if(!vale || document.hidden) return _abrirDetalleReal(p, desdeHistorial);
      const destino = document.getElementById('d-poster');
      let promesa = null;
      const abrirYa = ()=>{ if(!promesa) promesa = _abrirDetalleReal(p, desdeHistorial); return promesa; };
      o.img.style.viewTransitionName = 'cm-poster';
      let t;
      try{
        t = document.startViewTransition(()=>{
          o.img.style.viewTransitionName = '';
          abrirYa();
          // El póster pequeño ya está cargado: se usa mientras llega el grande, para que la animación no aterrice en un hueco
          const grande = destino.getAttribute('src'), peque = o.img.currentSrc||o.img.src;
          if(grande && grande!==peque){ destino.src = peque; const pre = new Image(); pre.onload = ()=>{ if(destino.getAttribute('src')===peque && peliculaActual===p) destino.src = grande; }; pre.src = grande; }
          destino.style.viewTransitionName = 'cm-poster';
        });
      }catch(e){ o.img.style.viewTransitionName = ''; return abrirYa(); }
      const limpiar = ()=>{ destino.style.viewTransitionName = ''; o.img.style.viewTransitionName = ''; };
      t.ready.catch(()=>{}); t.finished.then(limpiar, limpiar);
      // Si el navegador cancela la animación (pestaña en segundo plano, otra transición…), la ficha se abre igual
      return t.updateCallbackDone.then(abrirYa, ()=>{ limpiar(); return abrirYa(); });
    }
    async function _abrirDetalleReal(p, desdeHistorial){
      if(document.getElementById('juntos-hoja')?.style.display==='flex') cerrarJuntos(); // se abre desde la hoja «Juntos en…»
      bsoParar();
      const origenPrevio=document.querySelector('.pantalla.activa')?.id;
      if(origenPrevio && origenPrevio!=='p-detalle') window.origenDetalle=origenPrevio;
      peliculaActual=p;
      _fichaAsentar();
      setTimeout(colActualizarBotonFicha, 0);
      _pintarBotonAbandonada();
      _pintarBotonOcultar(false);
      _antesReiniciar();
      document.getElementById('d-siguiente').style.display='none'; window._sagaFicha=null;
      document.getElementById('d-titulo-header').textContent=p.title;
      const posterUrl = p.poster_path?'https://image.tmdb.org/t/p/w300'+p.poster_path:'';
      // Sin póster (o si no carga): hueco limpio en lugar del icono de imagen rota
      const imgPoster = document.getElementById('d-poster');
      imgPoster.onerror = ()=>{ imgPoster.removeAttribute('src'); imgPoster.parentElement.classList.add('sin-poster'); };
      imgPoster.parentElement.classList.toggle('sin-poster', !posterUrl);
      if(posterUrl) imgPoster.src = posterUrl; else imgPoster.removeAttribute('src');
      imgPoster.alt = posterUrl ? 'Póster de '+p.title : '';
      document.getElementById('d-titulo').textContent=p.title;
      { const a = document.getElementById('d-acaba'); a.hidden = true; a.textContent = ''; a.dataset.min = ''; window._acabaHora = null; window._verTxt = null; }
      document.getElementById('d-meta').textContent=(p.release_date?p.release_date.substring(0,4):'')+(p._tipo==='tv'?' · Serie':' · Película');
      document.getElementById('d-score').textContent=p.vote_average?_dec1(p.vote_average):'-'; _rateTmdb(p.vote_average);
      document.getElementById('d-votos').textContent='';
      document.getElementById('d-hero-backdrop-img').style.backgroundImage='linear-gradient(to bottom, #1b1d1c 0%, #1b1d1c 42%, var(--k-f5f3ef) 100%)';
      document.getElementById('d-hero-backdrop').style.transform='';
      document.getElementById('d-hero-backdrop').classList.add('cargando');
      _fichaHeroParar();
      document.getElementById('d-coleccion-box').style.display='none';
      document.getElementById('d-premios-box').style.display='none';
      document.getElementById('d-wiki-box').style.display='none'; document.getElementById('d-wiki').innerHTML='';
      document.getElementById('d-rodaje-box').style.display='none'; document.getElementById('d-basada').style.display='none'; window._basada=null;
      ['d-estado-serie','d-ficcion','d-rodajes','d-recap','d-montajes-box','d-versiones-box'].forEach(id=>{ const e = document.getElementById(id); if(e){ e.style.display='none'; e.innerHTML=''; } });
      document.getElementById('d-galeria-box').style.display='none'; document.getElementById('d-galeria').innerHTML='';
      document.getElementById('d-videos').innerHTML='';
      document.getElementById('d-logo').style.display='none';
      document.getElementById('d-logo').removeAttribute('src');
      document.getElementById('d-titulo').style.display='';
      document.getElementById('d-tagline').style.display='none';
      document.getElementById('d-titulo-original').style.display='none';
      { const b = document.getElementById('d-sinopsis-mas'); if(b) b.hidden = true; document.getElementById('d-sinopsis').classList.remove('abierta'); }
      cerrarMasAcciones(true);
      _detrasDevolver(); _fhCerrar('dtr-hoja'); _fhCerrar('tn-hoja');
      { const sg = document.getElementById('d-seguir'); if(sg){ sg.hidden = true; sg.innerHTML = ''; } }
      { const fb = document.getElementById('d-ficha-box'); if(fb){ fb.classList.add('corta'); const t = document.getElementById('d-ficha-todo'); if(t){ t.textContent = 'Todo ›'; t.setAttribute('aria-expanded','false'); } } }
      { const t = document.getElementById('d-mas-tit'); if(t) t.textContent = p.title || 'Más acciones'; }
      { const l = document.getElementById('d-sim-label'); if(l) l.textContent = 'También te puede gustar'; }
      _fadnReiniciar();
      _plegReiniciar();
      window._verDestino = null; _pintarBotonVerTexto('Ver ahora', '', null);
      _aplicarAcentoDetalle(null);
      if(posterUrl) _extraerColorPoster(posterUrl).then(rgb=>{ if(peliculaActual===p) _aplicarAcentoDetalle(rgb); });
      _esqPintar();
      document.getElementById('d-temporadas-box').style.display='none';
      document.getElementById('d-progreso-temporadas-box').style.display='none';
      window.temporadasSeriesActual = null;
      window.episodiosVistosGuardado = {};
      irA('p-detalle', false, desdeHistorial);
      if(typeof adaptacionesLibro!=='undefined') adaptacionesLibro.cine(p).catch(()=>{});
      if(typeof _telePintar==='function') _telePintar();
      { const n = document.getElementById('d-indice'); if(n){ n.hidden = true; n.innerHTML = ''; n.dataset.claves = ''; } }
      [1200, 3000, 6000].forEach(ms=>setTimeout(()=>{ if(peliculaActual===p) _indicePintar(); }, ms));   // las secciones van apareciendo según llegan los datos
      cargarEstadoBiblioteca();
      _pintarNotaPrevista(p);
      // La ficha se enseña entera en cuanto llegan los datos principales y la clasificación por edad
      // (datos, clasificación y palabras clave, de donde sale «No te levantes: escenas tras los créditos»)
      _fichaPaquete(p._tipo, p.id);   // antes que nadie: deja preparadas las partes que piden los de abajo
      const _pDetalles = cargarDetallesCompletos(p.id,p._tipo), _pCalif = cargarCalificacion(p.id,p._tipo), _pCreditos = cargarCreditos(p.id,p._tipo), _pTemas = cargarTemas(p.id,p._tipo);
      Promise.allSettled([_pDetalles, _pCalif, _pTemas]).then(()=>{ if(peliculaActual===p) _fichaDatosListos(); });
      await Promise.all([
        _pDetalles,
        _pCreditos,
        cargarPlataformas(p.id,p._tipo),
        _pTemas,
        _pCalif,
        cargarSimilares(p),
        cargarTrailer(p.id,p._tipo),
        p._tipo==='tv'?cargarTemporadas(p.id):Promise.resolve()
      ]);
    }

    function _mostrarMoodYTagline(d,tipo){
      window._fadnBase = {d, tipo, p: peliculaActual};
      _fadnPintar();
      const tag = document.getElementById('d-tagline');
      if(d.tagline && d.tagline.trim()){
        tag.textContent = `"${d.tagline.trim()}"`;
        tag.style.display = 'block';
      }
      const original = d.original_title || d.original_name;
      const actual = d.title || d.name;
      if(original && actual && original.trim().toLowerCase() !== actual.trim().toLowerCase()){
        const elOriginal = document.getElementById('d-titulo-original');
        elOriginal.textContent = `Título original: ${original}`;
        elOriginal.style.display = 'block';
      }
    }
    // Fotogramas: primero los que no llevan texto encima; se abren a pantalla completa y se pasan deslizando
    function _pintarGaleria(backdrops, p){
      const box = document.getElementById('d-galeria-box'), el = document.getElementById('d-galeria');
      const limpias = backdrops.filter(b=>!b.iso_639_1), conTexto = backdrops.filter(b=>b.iso_639_1);
      const fotos = [...limpias, ...conTexto].filter((b,i,a)=>a.findIndex(x=>x.file_path===b.file_path)===i).slice(0,20);
      if(fotos.length<2){ box.style.display = 'none'; return; }
      window._galeria = fotos.map(b=>b.file_path);
      el.innerHTML = window._galeria.map((f,i)=>`<button type="button" class="galeria-mini" onclick="abrirGaleria(${i})" aria-label="Ver imagen ${i+1}"><img loading="lazy" src="https://image.tmdb.org/t/p/w300${f}" alt=""></button>`).join('');
      box.style.display = 'block';
    }
    function abrirGaleria(i){
      let v = document.getElementById('galeria-visor');
      if(!v){
        v = document.createElement('div'); v.id = 'galeria-visor'; v.className = 'galeria-visor'; v.setAttribute('role','dialog'); v.setAttribute('aria-label','Imágenes');
        v.innerHTML = '<div class="galeria-pista" id="galeria-pista"></div><div class="galeria-cont" id="galeria-cont"></div><button type="button" class="galeria-cerrar" onclick="cerrarGaleria()" aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
        document.body.appendChild(v);
        v.querySelector('#galeria-pista').addEventListener('scroll', e=>{ const t = e.target, n = Math.round(t.scrollLeft/t.clientWidth); document.getElementById('galeria-cont').textContent = `${n+1} / ${window._galeria.length}`; }, {passive:true});
      }
      const pista = v.querySelector('#galeria-pista');
      pista.innerHTML = (window._galeria||[]).map(f=>`<div class="galeria-foto"><img loading="lazy" src="https://image.tmdb.org/t/p/w1280${f}" alt=""></div>`).join('');
      v.style.display = 'flex'; document.body.style.overflow = 'hidden';
      requestAnimationFrame(()=>{ pista.scrollLeft = i*pista.clientWidth; document.getElementById('galeria-cont').textContent = `${i+1} / ${window._galeria.length}`; });
    }
    function cerrarGaleria(){ const v = document.getElementById('galeria-visor'); if(v) v.style.display = 'none'; document.body.style.overflow = ''; }
    // ── Entrada en la ficha sin saltos ──
    // Al abrir una ficha, sus datos llegan por partes y la tarjeta de arriba crecía a trozos, empujando hacia abajo
    // todo lo demás. Ahora:
    //  · se ve al instante lo esencial (póster, título y año);
    //  · el resto aparece de una vez, con un fundido, en cuanto llegan los datos principales y la clasificación
    //    por edad (como mucho, 0,6 s);
    //  · lo que llega más tarde no empuja la tarjeta: el título y el logo ocupan lo mismo, la fila de
    //    IMDb/Metacritic tiene su hueco reservado, y «Basada en…» y la frase de crítica frente a público
    //    van en un recuadro bajo la nota (#d-extra).
    const _ficha = {tope:0, calma:0, ro:null, mo:null, alto:0, avisar:[]};
    // Lo secundario (temas de las parecidas, filmografías del reparto, Wikidata, banda sonora…) espera a que la ficha
    // esté en pantalla: así no le quita conexión a lo que hace falta para enseñarla (sobre todo en el móvil).
    function _fichaTrasMostrar(){
      const pag = document.getElementById('p-detalle');
      if(!pag || !pag.classList.contains('ficha-cargando') || !pag.classList.contains('activa')) return Promise.resolve();
      return new Promise(ok=>_ficha.avisar.push(ok));
    }
    const _fichaSinMovimiento = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function _fichaMostrar(){
      clearTimeout(_ficha.tope); clearTimeout(_ficha.calma);
      const pag = document.getElementById('p-detalle');
      if(!pag.classList.contains('ficha-cargando')) return;
      pag.classList.remove('ficha-cargando');
      _fichaSuavizar(pag);
      _ficha.avisar.splice(0).forEach(ok=>ok());
    }
    // Si después de mostrarse algo llega tarde y la tarjeta de arriba crece, lo de debajo baja deslizándose en vez de
    // saltar: el aviso de cambio de tamaño llega antes de pintar, así que se coloca donde estaba y se anima a su sitio.
    // Y lo que aparece dentro de la tarjeta (clasificación, lema, notas…) entra con un fundido.
    function _fichaSuavizar(pag){
      _fichaSoltar();
      if(_fichaSinMovimiento() || !('ResizeObserver' in window)) return;
      const fila = pag.querySelector('.detalle-poster-row');
      _ficha.alto = fila.getBoundingClientRect().height;
      _ficha.ro = new ResizeObserver(()=>{
        const alto = fila.getBoundingClientRect().height, d = alto - _ficha.alto;
        _ficha.alto = alto;
        if(Math.abs(d) < 2) return;
        for(let el = fila.nextElementSibling; el; el = el.nextElementSibling){
          el.style.transition = 'none'; el.style.transform = `translateY(${-d}px)`;
        }
        void fila.offsetHeight;   // aplica la posición de partida antes de animar
        for(let el = fila.nextElementSibling; el; el = el.nextElementSibling){
          el.style.transition = 'transform .35s cubic-bezier(.2,.7,.2,1)'; el.style.transform = '';
        }
      });
      _ficha.ro.observe(fila);
      _ficha.mo = new MutationObserver(cambios=>{
        for(const c of cambios){
          const el = c.target;
          if(el.nodeType===1 && el.parentElement && el.parentElement.closest('.detalle-poster-row, #d-extra') && el.offsetParent!==null && !el.classList.contains('ficha-aparece')){
            el.classList.add('ficha-aparece'); setTimeout(()=>el.classList.remove('ficha-aparece'), 450);
          }
        }
      });
      _ficha.mo.observe(fila, {attributes:true, attributeFilter:['style','hidden'], subtree:true});
      const extra = document.getElementById('d-extra'); if(extra) _ficha.mo.observe(extra, {attributes:true, attributeFilter:['hidden']});
      clearTimeout(_ficha.soltar); _ficha.soltar = setTimeout(_fichaSoltar, 8000);   // pasado el rato de carga, ya no hace falta vigilar
    }
    function _fichaSoltar(){
      if(_ficha.ro){ _ficha.ro.disconnect(); _ficha.ro = null; }
      if(_ficha.mo){ _ficha.mo.disconnect(); _ficha.mo = null; }
      const fila = document.querySelector('#p-detalle .detalle-poster-row');
      for(let el = fila && fila.nextElementSibling; el; el = el.nextElementSibling){ el.style.transition = ''; el.style.transform = ''; }
    }
    function _fichaAsentar(){
      clearTimeout(_ficha.tope); clearTimeout(_ficha.calma); clearTimeout(_ficha.soltar);
      _fichaSoltar();
      document.getElementById('p-detalle').classList.add('ficha-cargando');
      const notas = document.getElementById('d-notas-ext'), p = peliculaActual;
      notas.classList.add('reservado');
      setTimeout(()=>{ if(peliculaActual===p && !notas.childElementCount) notas.classList.remove('reservado'); }, 6000);   // por si nunca llegan
      const extra = document.getElementById('d-extra'); if(extra) extra.hidden = true;
      const gap = document.getElementById('d-notas-gap'); if(gap){ gap.hidden = true; gap.textContent = ''; }
      _ficha.tope = setTimeout(_fichaMostrar, 600);
    }
    // Un instante de margen para que se pinte lo que ha llegado a la vez
    function _fichaDatosListos(){ clearTimeout(_ficha.calma); _ficha.calma = setTimeout(_fichaMostrar, 80); }
    function _fichaLogoListo(){}   // el logo no retrasa la ficha (tiene su hueco reservado)

    // ¿Se leería el logo sobre la tarjeta oscura de la ficha? Se calcula la luminancia relativa media (WCAG, en
    // escala lineal) de sus partes visibles: por debajo de 0,1 el contraste con el fondo no llega a 3 y es un logo
    // oscuro (negro o gris oscuro, pensado para fondo blanco). Un rojo intenso, por ejemplo, sí se lee y se respeta.
    function _logoEsOscuro(img){
      try{
        const ancho = 64, alto = Math.max(1, Math.round(64 * img.naturalHeight / Math.max(1, img.naturalWidth)));
        const c = document.createElement('canvas'); c.width = ancho; c.height = alto;
        const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(img, 0, 0, ancho, alto);
        const d = x.getImageData(0, 0, ancho, alto).data;
        const lin = v => { v /= 255; return v <= 0.03928 ? v/12.92 : ((v+0.055)/1.055) ** 2.4; };
        let suma = 0, peso = 0;
        for(let i=0; i<d.length; i+=4){
          const a = d[i+3]/255; if(a < 0.2) continue;
          suma += a * (0.2126*lin(d[i]) + 0.7152*lin(d[i+1]) + 0.0722*lin(d[i+2])); peso += a;
        }
        return peso > 0 && suma/peso < 0.1;
      }catch(e){ return false; }   // si no se puede medir, se deja como está
    }
    async function _cargarLogoOficial(id,tipo){
      const p=peliculaActual;
      try{
        const data = await _tmdbJson(`/${tipo}/${id}/images&include_image_language=es,en,null`);
        if(peliculaActual!==p)return;
        _pintarGaleria(data.backdrops||[], p);
        const logos = data.logos||[];
        const elegido = logos.find(l=>l.iso_639_1==='es') || logos.find(l=>l.iso_639_1===null) || logos.find(l=>l.iso_639_1==='en') || logos[0];
        if(!elegido){ _fichaLogoListo(); return; } // sin logo disponible: se queda el título en texto de siempre
        const img = document.getElementById('d-logo');
        img.classList.remove('logo-oscuro');
        img.crossOrigin = 'anonymous';   // TMDB lo permite: así se puede medir si el logo es oscuro
        img.onload = ()=>{
          if(peliculaActual!==p)return;
          // Algunos logos son negros (pensados para fondo blanco) y sobre la tarjeta oscura no se verían: se pasan a blanco
          img.classList.toggle('logo-oscuro', _logoEsOscuro(img));
          img.style.display='block'; document.getElementById('d-titulo').style.display='none';
          _fichaLogoListo();
        };
        const src = `https://image.tmdb.org/t/p/w500${elegido.file_path}`;
        // Si la carga con permiso para medirla falla, se carga normal (sin medir): el logo se ve igual
        img.onerror = ()=>{
          if(peliculaActual!==p || !img.getAttribute('src')) return;   // el aviso es de otra ficha (al vaciar la imagen)
          if(img.crossOrigin){ img.removeAttribute('crossorigin'); img.src = src; } else _fichaLogoListo();
        };
        // «?cors=1»: el navegador podría tener ya esta imagen guardada sin permiso para leerla, y la reutilizaría
        img.src = src + '?cors=1';
      }catch(e){ _fichaLogoListo(); /* se queda el título en texto, comportamiento de siempre */ }
    }
    // Resalta en rojo (negrita) el título de la obra dentro de la sinopsis, a modo de énfasis (como el mockup).
    function _sinopsisEnfasis(texto, d){
      const t = (texto||'').trim();
      if(!t) return 'Sin sinopsis disponible.';
      let html = _escHtml(t);
      const brutos = [d&&(d.title||d.name), d&&(d.original_title||d.original_name)]
        .map(x=>(x||'').trim()).filter(x=>x.length>=3);
      // sin duplicados y sin subtítulos contenidos en otro más largo (evita <b> anidados)
      const titulos = [];
      brutos.sort((a,b)=>b.length-a.length).forEach(x=>{
        if(!titulos.some(y=>y.toLowerCase()===x.toLowerCase() || y.toLowerCase().includes(x.toLowerCase()))) titulos.push(x);
      });
      titulos.forEach(tit=>{
        const esc = _escHtml(tit).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
        try{
          const re = new RegExp('(^|[^\\p{L}\\p{N}])('+esc+')(?![\\p{L}\\p{N}])','giu');
          html = html.replace(re, (m,pre,match)=> pre+'<b>'+match+'</b>');
        }catch(e){}
      });
      return html;
    }
    async function _cargarColeccion(d,tipo){
      const box = document.getElementById('d-coleccion-box');
      if(tipo!=='movie' || !d.belongs_to_collection){ return; } // ya se deja oculta por defecto al abrir la ficha
      const p=peliculaActual;
      try{
        const col = await _tmdbJson(`/collection/${d.belongs_to_collection.id}&language=es-ES`);
        if(peliculaActual!==p)return;
        const partes = (col.parts||[]).filter(p=>p.poster_path).sort((a,b)=>(a.release_date||'9999')<(b.release_date||'9999')?-1:1);
        if(partes.length<2) return; // colección sin más entregas útiles que mostrar
        // si la ficha se abre nada más arrancar, se espera a tener tus vistas para no marcar mal el orden
        if(sesionActual && !(window.idsVistosSet && window.idsVistosSet.size)){ try{ await refrescarIdsVistos(); }catch(e){} if(peliculaActual!==p) return; }
        const vistosSet = window.idsVistosSet || new Set();
        const vistas = partes.filter(p=>vistosSet.has(`${p.id}-movie`)).length;
        _pintarAntesVe(d, col, partes, vistosSet);
        window._sagaFicha = {p, col, partes}; _pintarSiguienteSaga();
        const nombre = String(col.name||'').replace(/\s*[-–:]?\s*\(?(colecci[oó]n|collection|saga)\)?\s*$/i,'').replace(/^(colecci[oó]n|saga)\s*(de\s*)?/i,'') || col.name;
        const falta = partes.find(x=>!vistosSet.has(`${x.id}-movie`) && x.id!==p.id), pos = partes.findIndex(x=>x.id===p.id)+1, pct = Math.round(vistas/partes.length*100);
        window._sagaFalta = falta ? {...falta, _tipo:'movie', title:falta.title||falta.name} : null;
        const fondo = col.backdrop_path || (partes.find(x=>x.backdrop_path)||{}).backdrop_path;
        document.getElementById('d-coleccion-label').innerHTML = `<div class="saga-ban" style="${fondo ? `background-image:url(https://image.tmdb.org/t/p/w780${fondo})` : ''}" onclick="abrirSaga(${Number(d.belongs_to_collection.id)})">
            <div class="saga-ban-in">
              <div class="saga-ban-k">Saga · ${pos}.ª de ${partes.length}</div>
              <div class="saga-ban-t">${_escHtml(nombre)}</div>
              <div class="saga-ban-barra"><i style="width:${pct}%"></i></div>
              <div class="saga-ban-m">${vistas===partes.length ? '¡Las has visto todas!' : `${vistas} de ${partes.length} vistas`}${falta ? ` · te falta <b>${_escHtml(falta.title||falta.name)}</b>` : ''}</div>
              <span class="saga-ban-btn">Ver la saga ›</span>
            </div></div>`;
        window.coleccionActual = partes.map(p=>({...p, _tipo:'movie', title:p.title||p.name}));
        document.getElementById('d-coleccion').innerHTML = window.coleccionActual.map((p,i)=>{
          const visto = vistosSet.has(`${p.id}-movie`);
          const aqui = p.id===peliculaActual?.id;
          return `<div class="similar-card saga-card${aqui?' aqui':''}" onclick="abrirDetalle(coleccionActual[${i}])"><div style="position:relative"><img loading="lazy" src="https://image.tmdb.org/t/p/w200${p.poster_path}" alt="${_escHtml(p.title)}"><span class="saga-num">${i+1}</span>${aqui?'<span class="saga-aqui">Estás aquí</span>':''}${visto?'<div style="position:absolute;top:6px;right:6px;background:rgba(61,102,81,0.95);color:#fff;width:20px;height:20px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.4)"><svg viewBox="0 0 24 24" style="width:12px;height:12px;stroke:currentColor;fill:none;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round"><path d="M5 12l5 5L19 7"/></svg></div>':''}</div><div class="similar-titulo">${_escHtml(p.title)}</div><div class="similar-meta">${[p.release_date?p.release_date.substring(0,4):'', p.vote_average?'★ '+_dec1(p.vote_average):''].filter(Boolean).join(' · ')}</div></div>`;
        }).join('');
        box.style.display='block';
      }catch(e){ /* se queda oculta: no rompe el resto de la ficha */ }
    }
    // Cuando ya has visto esta, la siguiente de la saga que te falta (o cuándo se estrena)
    function _pintarSiguienteSaga(){
      const el = document.getElementById('d-siguiente'), s = window._sagaFicha; if(!el) return;
      el.style.display = 'none';
      if(!s || peliculaActual!==s.p) return;
      const vistos = window.idsVistosSet || new Set(), idx = s.partes.findIndex(x=>x.id===s.p.id);
      if(idx<0 || !vistos.has(`${s.p.id}-movie`)) return;
      const sig = s.partes.slice(idx+1).find(x=>!vistos.has(`${x.id}-movie`)); if(!sig) return;
      const hoy = _hoyISO(), fut = !sig.release_date || sig.release_date>hoy;
      window._sagaSig = {...sig, _tipo:'movie', title:sig.title||sig.name};
      const pend = (window._descPend||new Set()).has(`${sig.id}-movie`);
      el.innerHTML = `${sig.poster_path ? `<img src="https://image.tmdb.org/t/p/w154${sig.poster_path}" alt="">` : ''}
        <div class="d-sig-info"><div class="d-sig-k">${fut ? 'La siguiente de la saga' : '¿Sigues con la saga?'}</div>
          <div class="d-sig-t">${_escHtml(window._sagaSig.title)}</div>
          <div class="d-sig-m">${fut ? (sig.release_date ? `Se estrena el ${new Date(sig.release_date+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'})}` : 'Sin fecha de estreno') : (sig.release_date||'').slice(0,4)}</div>
          <div class="d-sig-b">${pend ? '<span class="d-sig-ya"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21V3Z"/></svg> Ya está en «Para ver»</span>' : `<button type="button" class="desc-hero-btn principal" onclick="sagaSigPendiente(this)">＋ Para ver</button>`}<button type="button" class="desc-hero-btn" onclick="abrirDetalle(_sagaSig)">Ver ficha</button></div></div>`;
      el.style.display = 'flex';
    }
    async function sagaSigPendiente(btn){
      const x = window._sagaSig; if(!x) return; btn.disabled = true;
      if(await _lpGuardar({id:x.id, tipo:'movie', t:x.title, poster:x.poster_path, f:x.release_date}, {pendiente:true}, `＋ «${x.title}» añadida a «Para ver»`)){ (window._descPend = window._descPend || new Set()).add(`${x.id}-movie`); btn.outerHTML = '<span class="d-sig-ya"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21V3Z"/></svg> Añadida a «Para ver»</span>'; }
      else btn.disabled = false;
    }
    // «Antes de verla»: cuántas anteriores tiene y si ya las has visto (el orden y el progreso, en la tarjeta de la saga)
    function _pintarAntesVe(d, col, partes, vistosSet){
      const el = document.getElementById('d-antes-saga'); if(!el) return;
      el.hidden = true; el.className = 'd-antes-saga';
      const hoy = _hoyISO(), idx = partes.findIndex(x=>x.id===d.id);
      if(idx<1) return _antesVis();
      const anteriores = partes.slice(0,idx).filter(x=>x.release_date && x.release_date<=hoy);
      if(!anteriores.length) return _antesVis();
      const n = anteriores.length, faltan = anteriores.filter(x=>!vistosSet.has(`${x.id}-movie`));
      const cuantas = n===1 ? 'la anterior' : `las ${n} anteriores`;
      window._antesFaltan = faltan.map(x=>({...x, _tipo:'movie', title:x.title||x.name}));
      if(!sesionActual) el.innerHTML = `${_icoAntes('saga')}<span>Mejor después de ver ${cuantas}</span>`;
      else if(!faltan.length) el.innerHTML = `${_icoAntes('ok')}<span>Mejor después de ver ${cuantas} · <b>ya ${n===1?'la has visto':'las has visto'}</b></span>`;
      else{
        el.classList.add('aviso');
        el.innerHTML = `${_icoAntes('aviso')}<span>Mejor después de ver ${cuantas} · te ${faltan.length===1?'falta':'faltan'} ${faltan.slice(0,2).map((x,i)=>`<button type="button" class="d-antes-ir" onclick="abrirDetalle(_antesFaltan[${i}])">${_escHtml(x.title)}</button>`).join(faltan.length===2?' y ':', ')}${faltan.length>2 ? ` y ${faltan.length-2} más` : ''}</span>`;
      }
      el.hidden = false; _antesVis();
    }
    async function cargarDetallesCompletos(id,tipo){
      // Si mientras tanto se abre otra ficha, estos datos ya no se pintan (evita mezclar títulos)
      const p=peliculaActual;
      try{
        const d=await _tmdbJson(`/${tipo}/${id}&language=es-ES`);
        if(peliculaActual!==p)return;
        // si se entró sin póster (enlace directo, algunas listas), el color sale ahora
        if(!window.acentoDetalleActual && d.poster_path) _extraerColorPoster(`https://image.tmdb.org/t/p/w92${d.poster_path}`).then(rgb=>{ if(peliculaActual===p && !window.acentoDetalleActual) _aplicarAcentoDetalle(rgb); });
        { const hb = document.getElementById('d-hero-backdrop');
          if(d.backdrop_path){ const im = new Image(); im.onload = im.onerror = ()=>{ if(peliculaActual===p){ hb.classList.remove('cargando'); _fichaHeroVideo(p); } }; im.src = `https://image.tmdb.org/t/p/${_TAM_FONDO}${d.backdrop_path}`; }
          else hb.classList.remove('cargando'); }
        if(d.backdrop_path){
          document.getElementById('d-hero-backdrop-img').style.backgroundImage=
            `linear-gradient(to bottom, rgba(9,9,11,0.25) 0%, rgba(9,9,11,0.05) 26%, rgba(9,9,11,0.45) 54%, rgba(9,9,11,0.6) 80%, rgba(9,9,11,0.6) 100%), url(https://image.tmdb.org/t/p/${_TAM_FONDO}${d.backdrop_path})`;
        }
        _cargarColeccion(d,tipo);
        _pintarEstadoSerie(d, tipo, p);
        _pintarHomenajeFicha(d, tipo, p);
        if(typeof _pintarFiccionFicha==='function') _pintarFiccionFicha(d, tipo, p);
        if(typeof _pintarRodajesFicha==='function') _pintarRodajesFicha(d, tipo, p);
        if(tipo==='movie'){ _pintarMontajes(p); _pintarVersiones(p); }
        _cargarLogoOficial(id,tipo);
        _pintarBSO(d);
        _pintarNotasExternas(tipo, id, p);
        _mostrarMoodYTagline(d,tipo);
        { const g = (d.genres||[])[0]?.name, an = (d.release_date||d.first_air_date||'').slice(0,4);
          document.getElementById('d-meta').textContent = [an, tipo==='tv' ? 'Serie' : '', g].filter(Boolean).join(' · '); }
        let sinopsis=d.overview&&d.overview.trim();
        if(!sinopsis){try{sinopsis=(await _tmdbJson(`/${tipo}/${id}&language=en-US`)).overview||'';}catch(e){}
          if(peliculaActual!==p)return;}
        document.getElementById('d-sinopsis').innerHTML=_sinopsisEnfasis(sinopsis, d);
        _sinopsisRecortar();
        // la nota de TMDB llega aquí aunque la ficha se abriera desde un sitio que no la traía (Mi lista, enlaces…)
        if(d.vote_average){ p.vote_average=d.vote_average; document.getElementById('d-score').textContent=_dec1(d.vote_average); _rateTmdb(d.vote_average); }
        if(d.vote_count){const v=d.vote_count>=1000?(d.vote_count/1000).toFixed(1)+'K':d.vote_count;document.getElementById('d-votos').textContent=`· ${v} votos`;}
        const items=[];
        if(tipo==='movie'){
          if(d.runtime)items.push({val:formatDuracion(d.runtime),label:'Duración'});
          if(peliculaActual && peliculaActual.id===id){
            // la ficha pudo abrirse sin fecha (Mi lista, enlaces…): con ella se sabe si está por estrenar
            if(d.release_date && !peliculaActual.release_date){ peliculaActual.release_date = d.release_date; if(_sinEstrenar(peliculaActual)) _pintarBotonVer(); }
            _acabaPintar(d.runtime, false);
          }
          if(d.release_date)items.push({val:d.release_date.substring(0,4),label:'Año'});
          const pc=d.production_countries?.[0], pais=pc&&(_paisEs(pc.iso_3166_1)||pc.name);if(pais)items.push({val:_escHtml(pais),label:'País'});
          if(d.original_language)items.push({val:_escHtml(_idiomaMayus(d.original_language)),label:'Idioma original'});
        }else{
          if(d.number_of_seasons)items.push({val:`${d.number_of_seasons} temp.`,label:'Temporadas'});
          if(d.number_of_episodes)items.push({val:`${d.number_of_episodes} ep.`,label:'Episodios'});
          const pc=d.production_countries?.[0], pais=pc&&(_paisEs(pc.iso_3166_1)||pc.name);if(pais)items.push({val:_escHtml(pais),label:'País'});
          if(d.first_air_date&&d.last_air_date){const finalizada=d.status==='Ended'||d.status==='Canceled';const fin=finalizada?d.last_air_date.substring(0,4):'hoy';items.push({val:`${d.first_air_date.substring(0,4)}–${fin}`,label:'Emisión'});}
          if(d.original_language)items.push({val:_escHtml(_idiomaMayus(d.original_language)),label:'Idioma original'});
        }
        let html='';
        if(tipo==='tv' && peliculaActual && peliculaActual.id===id){
          const rts=(d.episode_run_time||[]).filter(x=>x>0), m=rts.length ? Math.round(rts.reduce((a,b)=>a+b,0)/rts.length) : (d.last_episode_to_air?.runtime||0);
          _acabaPintar(m, true);
        }
        if(tipo==='tv'){
          const prox=d.next_episode_to_air;
          if(prox&&prox.air_date){
            const fd=new Date(prox.air_date+'T12:00:00'), f=fd.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',...(fd.getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})});
            const ca = prox.air_date > _hoyISO() ? _cuentaAtrasHTML(prox.air_date, `T${prox.season_number} · E${prox.episode_number} · ${f}`) : '';
            html += ca;
            const nombre = prox.name&&!/^Episodio \d+$/i.test(prox.name) ? `«${_escHtml(prox.name)}»` : '';
            // con cuenta atrás, la fecha ya está en ella: aquí solo queda el nombre (si lo tiene)
            if(!ca) html+=`<div class="ficha-proximo"><b>Próximo episodio:</b> T${prox.season_number} · E${prox.episode_number}${nombre?` ${nombre}`:''} · ${f}</div>`;
            else if(nombre) html+=`<div class="ficha-proximo">${nombre}</div>`;
          }else if(d.status==='Returning Series'){
            html+=`<div class="ficha-proximo"><b>Renovada:</b> habrá más temporadas, aún sin fecha.</div>`;
          }else if(d.status==='Ended'||d.status==='Canceled'){
            html+=`<div class="ficha-proximo fin">${d.status==='Canceled'?'<b>Cancelada</b>':'<b>Finalizada</b>'}${d.last_episode_to_air?.air_date?` · último episodio en ${d.last_episode_to_air.air_date.slice(0,4)}`:''}</div>`;
          }
        }
        if(items.length)html+=`<div class="ficha-grid">${items.map(i=>`<div class="ficha-item"><div class="ficha-valor">${i.val}</div><div class="ficha-label">${i.label}</div></div>`).join('')}</div>`;
        if(d.genres&&d.genres.length)html+=`<div class="ficha-row">${d.genres.map(g=>`<span class="ficha-tag">${_escHtml(g.name)}</span>`).join('')}</div>`;
        const prod=(d.production_companies||[]).slice(0,4);
        window._estudiosFicha=prod;
        if(prod.length)html+=`<div class="ficha-row">${prod.map((c,i)=>`<button type="button" class="ficha-tag ficha-tag-link" onclick="abrirEstudioFicha(${i})" title="Ver todo lo de ${_escHtml(c.name)}">${_escHtml(c.name)} ›</button>`).join('')}</div>`;
        if(tipo==='movie'){const pre=formatDinero(d.budget),rec=formatDinero(d.revenue);if(pre||rec)html+=`<div class="ficha-dinero">${pre?`<div class="ficha-dinero-item"><div class="ficha-dinero-val">${pre}</div><div class="ficha-dinero-label">Presupuesto</div></div>`:''} ${rec?`<div class="ficha-dinero-item"><div class="ficha-dinero-val">${rec}</div><div class="ficha-dinero-label">Recaudación</div></div>`:''}</div>`;}
        document.getElementById('d-ficha').innerHTML=html||'<span style="color:var(--k-767973);font-size:13px">No disponible</span>';
      }catch(e){if(peliculaActual!==p)return;document.getElementById('d-hero-backdrop').classList.remove('cargando');_fadnVisibilidad();document.getElementById('d-sinopsis').textContent='Sin sinopsis disponible.';document.getElementById('d-ficha').innerHTML='<span style="color:var(--k-767973);font-size:13px">No disponible</span>';}
    }
    // ── Sinopsis: 4 líneas y «Leer más» solo si de verdad está cortada ──
    function _sinopsisRecortar(){
      const el = document.getElementById('d-sinopsis'), b = document.getElementById('d-sinopsis-mas'); if(!el || !b) return;
      el.classList.remove('abierta'); b.hidden = true; b.textContent = 'Leer más'; b.setAttribute('aria-expanded','false');
      requestAnimationFrame(()=>{ b.hidden = !(el.scrollHeight > el.clientHeight + 2); });
    }
    function alternarSinopsis(){
      const el = document.getElementById('d-sinopsis'), b = document.getElementById('d-sinopsis-mas'); if(!el || !b) return;
      const abierta = el.classList.toggle('abierta');
      b.textContent = abierta ? 'Leer menos' : 'Leer más'; b.setAttribute('aria-expanded', abierta ? 'true' : 'false');
    }
    function formatDinero(n){if(!n||n===0)return null;if(n>=1e9)return(n/1e9).toFixed(1)+'B $';if(n>=1e6)return Math.round(n/1e6)+'M $';return n.toLocaleString()+' $';}
    function formatDuracion(min){if(!min)return null;const h=Math.floor(min/60),m=min%60;return h>0?`${h}h ${m}min`:`${m}min`;}

    // ── TEMPORADAS (solo series) ───────────────────────────────────────────
    // La ficha en una sola petición (append_to_response): datos, reparto, palabras clave, plataformas,
    // identificadores, clasificación por edad y recomendaciones. Cada parte queda lista con la dirección
    // que ya usaba quien la pide (js/app.js · _tmdbSembrar), así que el resto del código no cambia.
    function _fichaPaquete(tipo, id){
      if(typeof _tmdbSembrar!=='function') return;
      const edad = tipo==='movie' ? 'release_dates' : 'content_ratings';
      const ap = ['credits','keywords','watch/providers','external_ids',edad,'recommendations'];
      const parte = k => d => d && d[k] ? {id:d.id, ...d[k]} : undefined;
      _tmdbSembrar(`/${tipo}/${id}&language=es-ES&append_to_response=${ap.join(',')}`, {
        [`/${tipo}/${id}&language=es-ES`]: d => { const o = {...d}; ap.forEach(k=>delete o[k]); return o; },
        [`/${tipo}/${id}/credits&language=es-ES`]: parte('credits'),
        [`/${tipo}/${id}/keywords`]: parte('keywords'),
        [`/${tipo}/${id}/watch/providers`]: parte('watch/providers'),
        [`/${tipo}/${id}/external_ids`]: parte('external_ids'),
        [`/${tipo}/${id}/${edad}`]: parte(edad),
        [`/${tipo}/${id}/recommendations&language=es-ES&page=1`]: parte('recommendations'),
      }).catch(()=>{});
    }
    // Todas las temporadas de una serie en una o dos peticiones (hasta 20 por petición), en vez de una por temporada
    function _temporadasPaquete(id, nums){
      if(typeof _tmdbSembrar!=='function') return;
      for(let i=0; i<nums.length; i+=20){
        const grupo = nums.slice(i, i+20), partes = {};
        grupo.forEach(n=>{ partes[`/tv/${id}/season/${n}&language=es-ES`] = d => d && d[`season/${n}`]; });
        _tmdbSembrar(`/tv/${id}&language=es-ES&append_to_response=${grupo.map(n=>'season/'+n).join(',')}`, partes).catch(()=>{});
      }
    }
    async function cargarTemporadas(id){
      const p=peliculaActual;
      try{
        const d=await _tmdbJson(`/tv/${id}&language=es-ES`);
        if(peliculaActual!==p)return;
        const seasons=(d.seasons||[]).filter(s=>s.season_number>0); // excluir "Especiales" (season 0)
        window.temporadasSeriesActual = seasons;
        window.serieDetalleActual = d;
        window.tvIdActual = id;
        window.episodiosCache = {};
        _temporadasPaquete(id, seasons.map(s=>s.season_number));
        _epProgCargar(p);
        if(typeof _completarVistaSinCapitulos==='function') _completarVistaSinCapitulos();
        renderProgresoTemporadas();
        if(!seasons.length)return;
        document.getElementById('d-temporadas-box').style.display='block';
        _pintarMejorEpisodio(id, seasons, p);
        // Chips de temporada (con su nota media y tu progreso) y, debajo, los capítulos de la elegida
        const notasT = _notasTempLeer()[id]||{};
        document.getElementById('d-temporadas').innerHTML = `<div class="tp-chips" role="tablist" aria-label="Temporadas">${seasons.map(s=>`<button type="button" class="tp-chip" role="tab" id="tp-chip-${s.season_number}" data-s="${s.season_number}" aria-selected="false" onclick="elegirTemporada(${s.season_number})"><b>T${s.season_number}</b><small class="tp-nota" id="tp-nota-${s.season_number}"></small><i class="tp-prog"><i id="tp-prog-${s.season_number}"></i></i></button>`).join('')}</div>`
          + seasons.map(s=>`<div class="tp-panel" id="tp-panel-${s.season_number}" role="tabpanel" hidden>
            <div class="tp-cab"><div class="tp-cab-t"><b>${_escHtml(s.name)}</b><span>${[s.air_date?s.air_date.substring(0,4):'', `${s.episode_count} ${s.episode_count===1?'episodio':'episodios'}`].filter(Boolean).join(' · ')}</span></div>
              ${sesionActual && (!s.air_date || s.air_date<=_hoyISO()) ? `<button type="button" class="tp-nota-b${notasT[s.season_number]?' con':''}" id="tp-tunota-${s.season_number}" onclick="abrirNotaTemporada(${id},${s.season_number})">${notasT[s.season_number] ? `Tu nota <b>${notasT[s.season_number]}</b>` : 'Tu nota'}</button>` : ''}
              ${sesionActual ? `<button type="button" class="tp-toda" id="tp-toda-${s.season_number}" onclick="toggleTemporadaCompleta(${s.season_number},${s.episode_count})">Marcar toda</button>` : ''}</div>
            ${s.overview?`<div class="temporada-sinopsis" role="button" tabindex="0" aria-expanded="false" onclick="this.classList.toggle('abierta');this.setAttribute('aria-expanded',this.classList.contains('abierta'))">${_escHtml(s.overview)}</div>`:''}
            <span id="toggle-temp-${s.season_number}" data-abierto="0" hidden></span>
            <div class="tp-eps" id="episodios-temp-${s.season_number}" style="display:none"></div>
          </div>`).join('');
        seasons.forEach(se=>actualizarContadorTemporadaUI(se.season_number));
        elegirTemporada(_tpInicial(seasons), true);
      }catch(e){}
    }

    function renderProgresoTemporadas(){
      setTimeout(_pintarRecap, 0);
      setTimeout(_pintarBotonVer, 0);
      const box = document.getElementById('d-progreso-temporadas-box');
      const seasons = window.temporadasSeriesActual;
      if(!peliculaActual || peliculaActual._tipo!=='tv' || !seasons || !seasons.length){ box.style.display='none'; return; }
      if(!sesionActual){ box.style.display='none'; return; }
      const guardado = window.episodiosVistosGuardado || {};
      // los capítulos ya pintados (la lista está abierta desde el principio) se ponen al día con tu progreso
      seasons.forEach(se=>{ actualizarContadorTemporadaUI(se.season_number); if(window.episodiosCache?.[se.season_number] && window._epsPintados !== guardado) renderEpisodiosDeTemporada(se.season_number); });
      window._epsPintados = guardado;
      const totalEpisodios = seasons.reduce((s,se)=>s+(se.episode_count||0),0);
      const vistosEpisodios = seasons.reduce((s,se)=>s+((guardado[se.season_number]||[]).length),0);
      document.getElementById('d-progreso-temporadas').innerHTML = `
        <div class="d-puntuacion-row">
          ${seasons.map(se=>{
            const vistosTemp = (guardado[se.season_number]||[]).length;
            const completa = se.episode_count>0 && vistosTemp>=se.episode_count;
            return `<div class="d-punto ${completa?'active':''}" onclick="toggleTemporadaCompleta(${se.season_number},${se.episode_count})" title="${_escHtml(se.name)}: toca para marcar/desmarcar toda la temporada">${se.season_number}</div>`;
          }).join('')}
        </div>
        <div class="progreso-temporadas-texto">${vistosEpisodios}/${totalEpisodios} episodios vistos</div>
        ${(()=>{ const q = vistosEpisodios ? _loQueQueda(window.serieDetalleActual, guardado) : null; return q && q.eps ? `<div class="progreso-queda">Te ${q.eps===1?'queda':'quedan'} <b>${q.eps} ${q.eps===1?'episodio':'episodios'}</b>${q.min?` · ${_duracionAprox(q.min)}`:''}${q.pendientes?` <span>(+${q.pendientes} por emitir)</span>`:''}</div>` : ''; })()}
      `;
      box.style.display='block';
    }

    // si al guardar el progreso ya está el 100% de episodios vistos, se marca "Vista" sola.
    // Nunca la desmarca en sentido contrario: si quitas un episodio, tú decides si sigue siendo "Vista".
    function patchEpisodiosConVistoAuto(guardado){
      const seasons = window.temporadasSeriesActual || [];
      const totalEpisodios = seasons.reduce((s,se)=>s+(se.episode_count||0),0);
      const vistosEpisodios = seasons.reduce((s,se)=>s+((guardado[se.season_number]||[]).length),0);
      const patch = { episodios_vistos: guardado };
      if(totalEpisodios>0 && vistosEpisodios>=totalEpisodios) patch.visto = true;
      return patch;
    }
    // Episodios ya emitidos que te faltan por ver y el tiempo aproximado que suponen
    function _loQueQueda(d, vistos){
      if(!d || !d.seasons) return null;
      const prox = d.next_episode_to_air, hoy = _hoyISO();
      const yaEmitido = prox && prox.air_date && prox.air_date > hoy;
      const emitidos = s => !yaEmitido || s.season_number < prox.season_number ? (s.episode_count||0) : s.season_number === prox.season_number ? Math.max(0, prox.episode_number-1) : 0;
      let eps = 0, pendientes = 0;
      d.seasons.filter(s=>s.season_number>0).forEach(s=>{
        const e = emitidos(s), visto = ((vistos||{})[s.season_number]||[]).filter(n=>n<=e).length;
        eps += Math.max(0, e - visto); pendientes += Math.max(0, (s.episode_count||0) - e);
      });
      const rts = (d.episode_run_time||[]).filter(x=>x>0);
      const media = rts.length ? rts.reduce((a,b)=>a+b,0)/rts.length : (d.last_episode_to_air?.runtime || 0);
      return {eps, pendientes, min: media ? Math.round(eps*media) : 0};
    }
    function _duracionAprox(min){ return min < 60 ? `unos ${min} min` : min < 90 ? 'algo más de 1 h' : `unas ${Math.round(min/60)} h`; }
    // Sello «VISTA» sobre el póster de la ficha
    function _selloVista(){
      const w = document.querySelector('#p-detalle .d-poster-wrap'); if(!w) return;
      w.querySelector('.sello-vista')?.remove();
      const s = document.createElement('span'); s.className = 'sello-vista'; s.textContent = 'VISTA';
      w.appendChild(s); setTimeout(()=>s.remove(), 2600);
    }
    // Confeti y mensaje (grande al terminar algo entero; discreto al completar una temporada)
    function _celebrar(texto, grande){
      const reducido = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      const c = document.createElement('div'); c.className = 'celebra' + (grande ? ' grande' : '');
      const colores = ['var(--acento)','#ffd27a','#3d6651','#4f8fdb','#f08a82','#ffffff'];
      c.innerHTML = (reducido ? '' : Array.from({length: grande ? 70 : 28}, (_,i)=>`<i style="left:${Math.random()*100}%;background:${colores[i%colores.length]};animation-delay:${(Math.random()*0.5).toFixed(2)}s;animation-duration:${(1.6+Math.random()*1.2).toFixed(2)}s;transform:rotate(${Math.round(Math.random()*360)}deg)"></i>`).join('')) + `<div class="celebra-t">${_escHtml(texto)}</div>`;
      document.body.appendChild(c);
      if(navigator.vibrate) navigator.vibrate(grande ? [20,40,20] : 15);
      setTimeout(()=>c.classList.add('fuera'), grande ? 2600 : 1700);
      setTimeout(()=>c.remove(), grande ? 3100 : 2200);
    }
    // Capítulos ya emitidos de una temporada: por las fechas si ya se han cargado; si no, por el próximo que se emite
    function _emitidosTemporada(sn, total){
      const hoy = _hoyISO(), eps = window.episodiosCache?.[sn];
      if(Array.isArray(eps) && eps.length) return eps.filter(e=>e.air_date && e.air_date<=hoy).reduce((m,e)=>Math.max(m, e.episode_number||0), 0);
      const d = window.serieDetalleActual, prox = d && d.next_episode_to_air;
      if(!prox || !prox.air_date || prox.air_date<=hoy) return total;
      return sn < prox.season_number ? total : sn===prox.season_number ? Math.max(0, Math.min(total, prox.episode_number-1)) : 0;
    }
    async function toggleTemporadaCompleta(seasonNumber, episodeCount){
      if(!sesionActual){ mostrarCuenta(); return; }
      const fichaInicial = peliculaActual;   // si mientras preguntamos se abre otra serie, no se toca nada
      const guardado = { ...(window.episodiosVistosGuardado||{}) };
      const actuales = guardado[seasonNumber] || [];
      const emitidos = _emitidosTemporada(seasonNumber, episodeCount);   // los que aún no se han emitido no se marcan
      const completa = emitidos>0 && actuales.length >= emitidos;
      if(!completa && !emitidos) return;
      guardado[seasonNumber] = completa ? [] : Array.from({length:emitidos},(_,i)=>i+1);
      if(!completa && !patchEpisodiosConVistoAuto(guardado).visto) _celebrar(`Temporada ${seasonNumber} completada`, false);
      window.episodiosVistosGuardado = guardado;
      renderProgresoTemporadas();
      actualizarContadorTemporadaUI(seasonNumber);
      if(window.episodiosCache?.[seasonNumber]) renderEpisodiosDeTemporada(seasonNumber);
      await upsertBiblioteca(patchEpisodiosConVistoAuto(guardado));
    }

    async function toggleEpisodiosSeason(seasonNumber){
      const cont = document.getElementById(`episodios-temp-${seasonNumber}`);
      const link = document.getElementById(`toggle-temp-${seasonNumber}`);
      const abierto = link.dataset.abierto === '1';
      if(abierto){
        cont.style.display = 'none';
        link.dataset.abierto = '0';
        actualizarContadorTemporadaUI(seasonNumber);
        return;
      }
      if(!sesionActual){ mostrarCuenta(); return; }
      link.dataset.abierto = '1';
      cont.style.display = 'block';
      actualizarContadorTemporadaUI(seasonNumber);
      if(!window.episodiosCache) window.episodiosCache = {};
      if(!window.episodiosCache[seasonNumber]){
        cont.innerHTML = '<span style="color:var(--k-767973);font-size:12px">Cargando episodios...</span>';
        const fichaInicial = peliculaActual, tvId = window.tvIdActual, cache = window.episodiosCache;
        try{
          const d = await _tmdbJson(`/tv/${tvId}/season/${seasonNumber}&language=es-ES`);
          const eps = d.episodes||[];
          const generico = ep => !ep.name || /^Episodio \d+$/i.test(ep.name.trim());
          if(eps.some(ep=>!ep.overview || generico(ep))){
            try{
              const en = await _tmdbJson(`/tv/${tvId}/season/${seasonNumber}&language=en-US`);
              eps.forEach(ep=>{
                const x = (en.episodes||[]).find(y=>y.episode_number===ep.episode_number); if(!x) return;
                if(!ep.overview && x.overview){ ep.overview = x.overview; ep._sinopsisEn = true; }
                if(generico(ep) && x.name && !/^Episode \d+$/i.test(x.name.trim())) ep.name = x.name;
              });
            }catch(e){}
          }
          if(peliculaActual !== fichaInicial || window.episodiosCache !== cache) return;   // ya estás en otra serie
          window.episodiosCache[seasonNumber] = eps;
        }catch(e){
          cont.innerHTML = '<span style="color:#b3261e;font-size:12px">No se pudieron cargar los episodios. Comprueba tu conexión.</span>';
          return;
        }
      }
      renderEpisodiosDeTemporada(seasonNumber);
    }

    function renderEpisodiosDeTemporada(seasonNumber){
      const cont = document.getElementById(`episodios-temp-${seasonNumber}`);
      if(!cont) return;
      const episodios = window.episodiosCache?.[seasonNumber] || [];
      if(window._calorTemps) _pintarCalor(window._calorTemps);   // el mapa marca los vistos al día
      if(!episodios.length){ cont.innerHTML = '<span style="color:var(--k-767973);font-size:12px">Todavía no hay episodios listados para esta temporada.</span>'; return; }
      const hoyISO = _hoyISO();
      const mejores = _mejoresEpisodios(episodios, episodios.length > 12 ? 3 : 2);
      const ico = {
        visto:'<svg class="ep-on" viewBox="0 0 24 24"><path d="M5 12l5 5L19 7"/></svg>',
        siguiente:'<svg class="ep-sig" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z" fill="currentColor" stroke="none"/></svg>',
        medias:'<svg class="ep-med" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/></svg>',
        saltado:'<svg class="ep-salt" viewBox="0 0 24 24"><path d="M5 6l7 6-7 6zM13 6l7 6-7 6z" fill="currentColor" stroke="none"/></svg>',
        sinemitir:'<svg class="ep-lock" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
        pendiente:'<svg class="ep-off" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/></svg>'};
      cont.innerHTML = episodios.map(ep=>{
        const e = ep.episode_number, est = _epEstado(seasonNumber, ep), oculto = _spoilerOculta(seasonNumber, est.k);
        const fecha = ep.air_date ? new Date(ep.air_date+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric', month:'short', year:'numeric'}) : '';
        const nota = _notaFiable(ep) ? `★ ${_dec1(ep.vote_average)}` : '';
        const meta = [ep.air_date>hoyISO && fecha ? 'Se emite el '+fecha : '', ep.runtime ? ep.runtime+' min' : '', nota].filter(Boolean).join(' · ');
        const nombre = _escHtml(ep.name||'Episodio '+e);
        const tag = est.k==='siguiente' ? '<span class="ep-tag sig">Siguiente</span>' : est.k==='saltado' ? '<span class="ep-tag salt">Saltado</span>' : est.k==='sinemitir' ? '<span class="ep-tag lock">Sin emitir</span>' : '';
        const tit = oculto ? `<span class="spoiler-txt" aria-label="Título oculto">${nombre}</span>` : nombre;
        const check = est.k==='sinemitir' ? `<span class="ep-check">${ico.sinemitir}</span>`
          : `<button type="button" class="ep-check" aria-label="${est.k==='visto'?'Marcar como no visto':'Marcar como visto'}: episodio ${e}" onclick="event.stopPropagation();toggleEpisodioVisto(${seasonNumber},${e})">${ico[est.k]}</button>`;
        return `
        <div class="episodio-row ep2 est-${est.k}${mejores.has(e)?' mejor':''}" data-s="${seasonNumber}" data-e="${e}" role="button" tabindex="0" onclick="abrirTarjetaEpisodio(${seasonNumber},${e})" onkeydown="if(event.key==='Enter'){event.preventDefault();abrirTarjetaEpisodio(${seasonNumber},${e});}">
          <span class="ep-mini${oculto?' tapada':''}">${ep.still_path ? `<img loading="lazy" src="https://image.tmdb.org/t/p/w185${ep.still_path}" alt="">` : ''}${est.k==='medias' ? `<span class="ep-barra"><i style="width:${est.pct}%"></i></span>` : ''}${est.k==='sinemitir' ? '' : `<span class="episodio-play" role="button" aria-label="Ver el episodio ${e}" onclick="event.stopPropagation();abrirFuentesEpisodio(${seasonNumber},${e})">▶</span>`}</span>
          <div class="episodio-info">
            <span class="episodio-nombre">${e}. ${tit}${mejores.has(e)?' <span class="episodio-top">Top</span>':''}${tag}</span>
            ${meta ? `<span class="episodio-meta">${meta}</span>` : ''}
          </div>
          ${check}
        </div>`;
      }).join('');
    }
    // Nota de episodio: con pocos votos en TMDB no es fiable, así que no se enseña
    function _notaFiable(ep){ return ep && ep.vote_count >= 5 && ep.vote_average > 0 && (!ep.air_date || ep.air_date <= _hoyISO()); }
    function _mejoresEpisodios(eps, n){
      const conNota = eps.filter(_notaFiable);
      if(conNota.length < 4) return new Set();
      const media = conNota.reduce((t,e)=>t+e.vote_average,0)/conNota.length;
      // Solo los que destacan de verdad sobre el resto de la temporada (si todos empatan, ninguno)
      return new Set(conNota.sort((a,b)=>b.vote_average-a.vote_average || b.vote_count-a.vote_count).slice(0,n).filter(e=>e.vote_average>=7.5 && e.vote_average>=media+0.3).map(e=>e.episode_number));
    }
    // El mejor episodio de toda la serie (en series de hasta 12 temporadas, para no hacer decenas de peticiones)
    async function _pintarMejorEpisodio(id, seasons, p){
      const el = document.getElementById('d-mejor-ep'); if(!el) return;
      el.innerHTML = ''; el.style.display = 'none';
      const curva = document.getElementById('d-curva'); curva.innerHTML = ''; curva.style.display = 'none'; window._curvaActual = null;
      const calor = document.getElementById('d-calor'); if(calor){ calor.innerHTML = ''; calor.hidden = true; } window._calorTemps = null;
      if(!seasons.length || seasons.length > 12) return;
      const temps = await _fetchEnLotes(seasons, async s=>{ try{ return await _tmdbCacheado(`/tv/${id}/season/${s.season_number}&language=es-ES`); }catch(e){ return null; } }, 4);
      if(peliculaActual!==p) return;
      // nota media de cada temporada, con los episodios que tienen votos suficientes
      const datos = temps.filter(Boolean).map(t=>{ const e = (t.episodes||[]).filter(_notaFiable); return e.length>=3 ? {s:t.season_number, m:e.reduce((a,x)=>a+x.vote_average,0)/e.length} : null; }).filter(Boolean);
      if(datos.length>=2){ window._curvaActual = {id, datos}; _pintarCurva(); }
      datos.forEach(d=>{ const n = document.getElementById(`tp-nota-${d.s}`); if(n) n.textContent = _dec1(d.m); });
      _pintarCalor(temps.filter(Boolean));
      const todos = temps.filter(Boolean).flatMap(t=>(t.episodes||[]).map(e=>({...e, season_number:t.season_number})));
      const top = todos.filter(e=>_notaFiable(e) && e.vote_count>=10).sort((a,b)=>b.vote_average-a.vote_average || b.vote_count-a.vote_count).slice(0,3);
      if(!top.length || top[0].vote_average < 7.5) return;
      el.innerHTML = `<div class="mejor-ep-t">Los episodios mejor valorados</div>` + top.map(e=>`<div class="mejor-ep-f"><b>T${e.season_number} · E${e.episode_number}</b> ${_spoilerOculta(e.season_number, _epEstado(e.season_number, e).k) ? `<button type="button" class="spoiler" aria-label="Título oculto: mostrar" onclick="_spoilerVer(this)"><span aria-hidden="true">${_escHtml(e.name||'')}</span></button>` : _escHtml(e.name||'')} <span>★ ${_dec1(e.vote_average)}</span></div>`).join('');
      el.style.display = 'block';
    }
    // Mapa de calor: cada capítulo es una casilla del color de su nota (temporadas en columnas)
    function _calorColor(v){
      return v>=9 ? '#17693b' : v>=8.5 ? '#25894c' : v>=8 ? '#4aa860' : v>=7.5 ? '#97c24f' : v>=7 ? '#e2c547' : v>=6.5 ? '#eea13b' : v>=6 ? '#e26f38' : '#c43d36';
    }
    function _pintarCalor(temps){
      const el = document.getElementById('d-calor'); if(!el) return;
      window._calorTemps = temps;
      const ts = temps.filter(t=>t.season_number>0 && (t.episodes||[]).length).sort((a,b)=>a.season_number-b.season_number);
      const conNota = ts.reduce((n,t)=>n+t.episodes.filter(_notaFiable).length, 0);
      const puedeProg = !!sesionActual;
      let modo = puedeProg ? _calorModo() : 'notas';
      if(!ts.length || (conNota < 6 && !puedeProg)){ el.hidden = true; return; }
      if(modo==='notas' && conNota < 6) modo = 'progreso';   // sin notas suficientes, solo tu progreso
      const filas = Math.min(40, Math.max(...ts.map(t=>t.episodes.length)));
      const f = v => _dec1(v);
      const marca = {visto:'✓', siguiente:'▶', saltado:'⏭', sinemitir:'<svg viewBox="0 0 24 24"><rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8.5a3 3 0 0 1 6 0V11"/></svg>', pendiente:''};
      const col = t => `<div class="calor-col"><div class="calor-s">T${t.season_number}</div>` + Array.from({length:filas}, (_,i)=>{
        const e = t.episodes[i]; if(!e) return '<div class="calor-c vacia"></div>';
        const est = _epEstado(t.season_number, e), visto = est.k==='visto';
        const ok = _notaFiable(e), oculto = _spoilerOculta(t.season_number, est.k);
        const estTxt = {visto:'visto', medias:`a medias (${est.pct} %)`, siguiente:'el siguiente', saltado:'saltado', sinemitir:'sin emitir', pendiente:'pendiente'}[est.k];
        const tit = `T${t.season_number} · E${e.episode_number}${oculto ? '' : ' '+(e.name||'')}${ok ? ' · ★ '+f(e.vote_average) : ''}${puedeProg ? ' · '+estTxt : ''}`;
        const cont = modo==='progreso' ? (est.k==='medias' ? est.pct : marca[est.k]) : (ok ? f(e.vote_average) : '');
        const cls = modo==='progreso' ? ` prog est-${est.k}` : `${ok?'':' sin'}${visto?' visto':''}`;
        return `<button type="button" class="calor-c${cls}" style="${modo==='notas' && ok ? `--c:${_calorColor(e.vote_average)}` : modo==='progreso' && est.k==='medias' ? `--p:${est.pct}%` : ''}" title="${_escHtml(tit)}" aria-label="${_escHtml(tit)}" data-s="${t.season_number}" data-e="${e.episode_number}" onclick="calorIr(${t.season_number},${e.episode_number})">${cont}</button>`;
      }).join('') + '</div>';
      const leyenda = modo==='progreso'
        ? `<span><i class="est-visto"></i>Visto</span><span><i class="est-medias"></i>A medias</span><span><i class="est-siguiente"></i>Siguiente</span><span><i class="est-pendiente"></i>Pendiente</span><span><i class="est-sinemitir"></i>Sin emitir</span><span><i class="est-saltado"></i>Saltado</span>`
        : `<span><i style="--c:#c43d36"></i>flojo</span><span><i style="--c:#e2c547"></i>normal</span><span><i style="--c:#4aa860"></i>bueno</span><span><i style="--c:#17693b"></i>top</span>${puedeProg ? '<span><i class="visto-i"></i>visto</span>' : ''}`;
      const selector = puedeProg ? `<span class="calor-modo" role="group" aria-label="Qué enseña el mapa">${conNota>=6 ? `<button type="button" class="${modo==='notas'?'on':''}" aria-pressed="${modo==='notas'}" onclick="_calorModo('notas')">Notas</button>` : ''}<button type="button" class="${modo==='progreso'?'on':''}" aria-pressed="${modo==='progreso'}" onclick="_calorModo('progreso')">Tu progreso</button></span>` : '';
      el.innerHTML = `<div class="curva-t calor-cab">Mapa de capítulos${selector}</div>
        <div class="calor-wrap"><div class="calor-ejes"><div class="calor-s"></div>${Array.from({length:filas},(_,i)=>`<div class="calor-n">${i+1}</div>`).join('')}</div>${ts.map(col).join('')}</div>
        <div class="calor-leyenda">${leyenda}</div>`;
      el.hidden = false;
    }
    // Desde el mapa: abre esa temporada y lleva al capítulo, resaltándolo un momento
    async function calorIr(s, e){
      const link = document.getElementById(`toggle-temp-${s}`); if(!link) return;
      await elegirTemporada(s);
      const fila = document.querySelectorAll(`#episodios-temp-${s} .episodio-row`)[e-1]; if(!fila) return;
      fila.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'center'});
      fila.classList.remove('destello'); void fila.offsetWidth; fila.classList.add('destello');
    }
    function _pintarCurva(){
      const el = document.getElementById('d-curva'), c = window._curvaActual; if(!el || !c) return;
      const tus = _notasTempLeer()[c.id] || {};
      const ms = c.datos.map(d=>d.m), min = Math.min(...ms), max = Math.max(...ms);
      const lo = Math.max(0, Math.floor(min-0.6)), hi = Math.min(10, Math.max(lo+1, Math.ceil(max+0.1)));
      const alto = v => Math.round(12 + (v-lo)/(hi-lo)*88);
      const mejor = c.datos.find(d=>d.m===max), peor = c.datos.find(d=>d.m===min);
      const f = v => v.toFixed(1).replace('.', ',');
      let frase = 'Muy regular: todas las temporadas tienen una nota parecida.';
      if(max-min>=0.4){
        const ultima = c.datos[c.datos.length-1], primera = c.datos[0];
        frase = `La mejor temporada es la ${mejor.s} (${f(mejor.m)}) y la más floja, la ${peor.s} (${f(peor.m)}).`;
        if(ultima.m <= min+0.05 && ultima.m < primera.m-0.4) frase += ' Va a menos al final.';
        else if(ultima.m >= max-0.05 && ultima.m > primera.m+0.4) frase += ' Va a más.';
      }
      el.innerHTML = `<div class="curva-t">Calidad por temporada</div>
        <div class="curva-barras">${c.datos.map(d=>`<div class="curva-col"><div class="curva-v">${f(d.m)}</div><div class="curva-b${d===mejor&&max-min>=0.4?' top':''}${d===peor&&max-min>=0.4?' low':''}" style="height:${alto(d.m)}%"></div><div class="curva-s">T${d.s}</div>${tus[d.s] ? `<div class="curva-tu" title="Tu nota">Tú ${tus[d.s]}</div>` : ''}</div>`).join('')}</div>
        <div class="curva-frase">${frase}</div>`;
      el.style.display = 'block';
    }
    // Tu nota de cada temporada (en tu cuenta): { idSerie: { temporada: nota } }
    const NOTAS_TEMP_LS = 'cm:notasTemp';
    let _notasTempT = null;
    function _notasTempLeer(){ try{ return JSON.parse(localStorage.getItem(NOTAS_TEMP_LS)||'{}') || {}; }catch(e){ return {}; } }
    function _notasTempGuardar(o){
      try{ localStorage.setItem(NOTAS_TEMP_LS, JSON.stringify(o)); }catch(e){}
      if(!sesionActual) return;
      clearTimeout(_notasTempT);
      _notasTempT = setTimeout(async ()=>{ try{ await _metaSubir('cm_notas_temp', o, NOTAS_TEMP_LS); }catch(e){} }, 600);
    }
    function notasTempDesdeCuenta(){
      const r = sesionActual && sesionActual.user && sesionActual.user.user_metadata && sesionActual.user.user_metadata.cm_notas_temp;
      if(r && typeof r==='object'){ try{ localStorage.setItem(NOTAS_TEMP_LS, JSON.stringify(r)); }catch(e){} }
      else if(sesionActual){ const o = _notasTempLeer(); if(Object.keys(o).length) _notasTempGuardar(o); }
    }
    function guardarNotaTemporada(tv, s, v){
      if(!sesionActual){ mostrarCuenta(); return; }
      const o = _notasTempLeer(); o[tv] = o[tv] || {};
      if(v) o[tv][s] = Number(v); else delete o[tv][s];
      if(!Object.keys(o[tv]).length) delete o[tv];
      _notasTempGuardar(o);
      _pintarCurva();
    }
    // Sinopsis plegada por defecto (para no destripar nada al abrir la temporada)
    function verSinopsisEpisodio(btn){
      const p = btn.nextElementSibling; p.hidden = !p.hidden;
      btn.textContent = p.hidden ? 'Ver de qué va ▾' : 'Ocultar ▴';
    }

    function actualizarContadorTemporadaUI(seasonNumber){
      const seasons = window.temporadasSeriesActual || [];
      const s = seasons.find(se=>se.season_number===seasonNumber);
      if(!s) return;
      const vistos = (window.episodiosVistosGuardado?.[seasonNumber]||[]).length;
      const barra = document.getElementById(`tp-prog-${seasonNumber}`), chip = document.getElementById(`tp-chip-${seasonNumber}`);
      const pct = s.episode_count ? Math.min(100, vistos/s.episode_count*100) : 0;
      if(barra) barra.style.width = pct + '%';
      if(chip){ chip.classList.toggle('completa', pct>=100); chip.setAttribute('aria-label', `Temporada ${seasonNumber}: ${vistos} de ${s.episode_count} vistos`); }
      const toda = document.getElementById(`tp-toda-${seasonNumber}`); if(toda) toda.textContent = pct>=100 ? 'Desmarcar toda' : 'Marcar toda';
    }

    async function toggleEpisodioVisto(seasonNumber, episodeNumber, sinPreguntar){
      if(!sesionActual){ mostrarCuenta(); return; }
      const fichaInicial = peliculaActual;
      const guardado = { ...(window.episodiosVistosGuardado||{}) };
      const actuales = guardado[seasonNumber] ? [...guardado[seasonNumber]] : [];
      const idx = actuales.indexOf(episodeNumber);
      let tempsAnteriores = [];
      if(idx>=0) actuales.splice(idx,1);
      else{
        actuales.push(episodeNumber);
        // ¿y lo anterior? Útil si empiezas a apuntar una serie a medias
        const faltanAqui = Array.from({length:episodeNumber-1},(_,i)=>i+1).filter(n=>!actuales.includes(n));
        tempsAnteriores = (window.temporadasSeriesActual||[]).filter(se=>se.season_number<seasonNumber && (guardado[se.season_number]||[]).length < (se.episode_count||0));
        if(sinPreguntar){ faltanAqui.length = 0; tempsAnteriores = []; }
        if(faltanAqui.length || tempsAnteriores.length){
          const partes = [];
          if(tempsAnteriores.length) partes.push(tempsAnteriores.length===1 ? `la temporada ${tempsAnteriores[0].season_number} entera` : `las temporadas ${tempsAnteriores.map(t=>t.season_number).join(', ').replace(/, (\d+)$/,' y $1')} enteras`);
          if(faltanAqui.length) partes.push(faltanAqui.length===1 ? `el episodio ${faltanAqui[0]} de esta temporada` : `los ${faltanAqui.length} episodios anteriores de esta temporada`);
          const si = await _confirmar(`¿Marco también como vistos ${partes.join(' y ')}?`, {aceptar:'Sí, marcarlos', cancelar:'Solo este'});
          if(peliculaActual !== fichaInicial) return;
          if(si){
            faltanAqui.forEach(n=>actuales.push(n));
            tempsAnteriores.forEach(se=>{ guardado[se.season_number] = Array.from({length:se.episode_count},(_,i)=>i+1); });
          } else tempsAnteriores = [];
        }
        actuales.sort((a,b)=>a-b);
      }
      guardado[seasonNumber] = actuales;
      window.episodiosVistosGuardado = guardado;
      renderEpisodiosDeTemporada(seasonNumber);
      actualizarContadorTemporadaUI(seasonNumber);
      tempsAnteriores.forEach(se=>{ actualizarContadorTemporadaUI(se.season_number); if(window.episodiosCache?.[se.season_number]) renderEpisodiosDeTemporada(se.season_number); });
      renderProgresoTemporadas();
      const patchEp = patchEpisodiosConVistoAuto(guardado);
      const temp = (window.temporadasSeriesActual||[]).find(se=>se.season_number===seasonNumber);
      if(idx<0 && !patchEp.visto && temp && actuales.length>=temp.episode_count) _celebrar(`Temporada ${seasonNumber} completada`, false);
      await upsertBiblioteca(patchEp);
    }




    // ── SIMILARES — primero recomendaciones nativas TMDB, luego búsqueda manual ──
    async function cargarSimilares(item){
      const div=document.getElementById('d-similares');
      try{
        // 1. Intentar recomendaciones nativas de TMDB
        const recData=await _tmdbJson(`/${item._tipo}/${item.id}/recommendations&language=es-ES&page=1`);
        if(peliculaActual!==item)return;
        const vistosSim=window.idsVistosSet||new Set();
        const todosRec=(recData.results||[]).filter(s=>s.poster_path && !esOculta(s.id,item._tipo));
        const sinVer=todosRec.filter(s=>!vistosSim.has(`${s.id}-${item._tipo}`));
        const base=(sinVer.length>=4?sinVer:todosRec), solido=s=>(s.vote_average||0)>=6.5 && (s.vote_count||0)>=150;
        // lo sólido primero, ordenado por nota sin perder del todo el orden de relevancia de TMDB; lo flojo, al final
        const peso=(s,i)=>(s.vote_average||0)-i*0.04, fuertes=base.map((s,i)=>[s,peso(s,i)]).filter(([s])=>solido(s)).sort((a,b)=>b[1]-a[1]).map(([s])=>s);
        const recomendados=[...fuertes, ...base.filter(s=>!solido(s))].slice(0,20);

        if(recomendados.length>=4){
          // Suficientes recomendaciones nativas — usarlas directamente
          window.similaresActuales=recomendados.map(s=>({...s,_tipo:item._tipo,title:s.title||s.name,release_date:s.release_date||s.first_air_date}));
          _simIniciar(item, window.similaresActuales, div, true);
          return;
        }

        // 2. Fallback: búsqueda manual por géneros
        const det=await _tmdbJson(`/${item._tipo}/${item.id}&language=es-ES`);
        const gOrig=(det.genres||[]).map(g=>g.id);const esAnim=gOrig.includes(16);
        const fecha=det.release_date||det.first_air_date||'';const ano=fecha?parseInt(fecha.substring(0,4)):2000;
        const gStr=gOrig.slice(0,2).join(',');
        const idsVistos=new Set([item,...recomendados].map(r=>`${item._tipo}-${r.id}`));
        const similares=[...recomendados.map(s=>({...s,_tipo:item._tipo,title:s.title||s.name,release_date:s.release_date||s.first_air_date}))];
        const tipos=item._tipo==='movie'?['movie','tv']:['tv','movie'];
        // todas las páginas a la vez; se procesan en el orden de siempre (tipo, página)
        const pedidas=tipos.flatMap(t=>[1,2,3,4].map(p=>({t,p})));let fallos=0;
        const respuestas=await Promise.all(pedidas.map(async({t,p})=>{
          const campo=t==='movie'?'primary_release_date':'first_air_date';
          try{
            let url=`/discover/${t}&language=es-ES&sort_by=vote_average.desc&vote_count.gte=100&vote_average.gte=6.5&with_genres=${gStr}&${campo}.gte=${Math.max(1990,ano-15)}-01-01&${campo}.lte=${Math.min(ANIO_ACTUAL,ano+15)}-12-31&page=${p}`;
            if(!esAnim)url+=`&without_genres=16${t==='tv'?',10762':''}`;else if(t==='tv')url+=`&without_genres=10762`;
            return (await _tmdbJson(url)).results||[];
          }catch(e){fallos++;return [];}
        }));
        respuestas.forEach((res,k)=>{const t=pedidas[k].t;
          res.filter(s=>s.poster_path&&!idsVistos.has(`${t}-${s.id}`)).forEach(s=>{idsVistos.add(`${t}-${s.id}`);similares.push({...s,_tipo:t,title:s.title||s.name,release_date:s.release_date||s.first_air_date});});
        });
        if(!similares.length && fallos===pedidas.length) throw new Error('catálogo');
        if(peliculaActual!==item)return;
        window.similaresActuales=similares.sort((a,b)=>(b.vote_average||0)-(a.vote_average||0)).slice(0,60);
        _simIniciar(item, window.similaresActuales, div, false);
      }catch(e){if(peliculaActual!==item)return;div.innerHTML='<span style="color:var(--k-767973);font-size:13px">No se pudo cargar.</span>';}
    }

    // ── Póster de la ficha con efecto 3D ──
    // Se inclina siguiendo el ratón o el dedo (y, en Android, al mover el móvil).
    (function(){
      const wrap = document.querySelector('.d-poster-wrap'); if(!wrap) return;
      const quieto = matchMedia('(prefers-reduced-motion: reduce)');
      wrap.classList.add('poster-3d');
      let raf = 0, objetivo = {x:0, y:0};
      const aplicar = ()=>{ raf = 0; wrap.classList.toggle('inclinado', Math.abs(objetivo.x)+Math.abs(objetivo.y) > 0.08); wrap.style.setProperty('--rx', (objetivo.y*-12).toFixed(2)+'deg'); wrap.style.setProperty('--ry', (objetivo.x*14).toFixed(2)+'deg');
        };
      const mover = (x, y)=>{ if(quieto.matches) return; objetivo = {x:Math.max(-1,Math.min(1,x)), y:Math.max(-1,Math.min(1,y))}; if(!raf) raf = requestAnimationFrame(aplicar); };
      const soltar = ()=>{ wrap.classList.remove('activo'); objetivo = {x:0, y:0}; if(!raf) raf = requestAnimationFrame(aplicar); };
      wrap.addEventListener('pointermove', e=>{ const r = wrap.getBoundingClientRect(); wrap.classList.add('activo'); mover((e.clientX-r.left)/r.width*2-1, (e.clientY-r.top)/r.height*2-1); });
      wrap.addEventListener('pointerleave', soltar); wrap.addEventListener('pointerup', soltar); wrap.addEventListener('pointercancel', soltar);
      // Android (y navegadores que no piden permiso): inclinación del móvil, solo con la ficha a la vista
      if(window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function'){
        let base = null;
        window.addEventListener('deviceorientation', e=>{
          if(e.gamma==null || !document.getElementById('p-detalle')?.classList.contains('activa') || wrap.classList.contains('activo')) return;
          if(!base) base = {b:e.beta, g:e.gamma};
          mover((e.gamma-base.g)/25, (e.beta-base.b)/25);
        });
        document.addEventListener('visibilitychange', ()=>{ base = null; });
      }
    })();

    // ── Cuenta atrás de estreno (cines, llegada a casa o próximo capítulo) ──
    // Hasta las 00:00 de ese día en tu hora. Más de 60 días: no tiene gracia contar segundos, solo se enseña la fecha.
    function _cuentaAtrasHTML(fechaISO, texto){
      const fin = new Date(fechaISO+'T00:00:00').getTime();
      if(!(fin > Date.now()) || fin - Date.now() > 60*86400000) return '';
      setTimeout(_cuentaAtrasTic, 0);
      return `<div class="cuenta-atras" data-fin="${fin}"><div class="ca-t">${_escHtml(texto)}</div><div class="ca-n" aria-live="off"></div></div>`;
    }
    function _cuentaAtrasTic(){
      const els = document.querySelectorAll('.pantalla.activa .cuenta-atras[data-fin]');
      els.forEach(el=>{
        let s = Math.max(0, Math.floor((Number(el.dataset.fin) - Date.now())/1000));
        if(!s){ el.querySelector('.ca-n').textContent = '¡Ya está aquí!'; el.removeAttribute('data-fin'); return; }
        const d = Math.floor(s/86400); s -= d*86400; const h = Math.floor(s/3600); s -= h*3600; const m = Math.floor(s/60); s -= m*60;
        const caja = (n, u) => `<span class="ca-c"><b>${String(n).padStart(2,'0')}</b><small>${u}</small></span>`;
        el.querySelector('.ca-n').innerHTML = (d ? caja(d, d===1?'día':'días') : '') + caja(h,'h') + caja(m,'min') + caja(s,'s');
      });
      clearTimeout(window._caT);
      if(document.querySelector('.cuenta-atras[data-fin]')) window._caT = setTimeout(_cuentaAtrasTic, 1000 - Date.now()%1000);
    }

    // ── Índice de secciones de la ficha: se queda pegado arriba al bajar y marca dónde estás ──
    // Varias cajas comparten pestaña (Resumen, Reparto, Episodios, Más): cuenta la primera visible de cada una
    function _indiceSecciones(){
      const vistas = new Set();
      return [...document.querySelectorAll('#p-detalle [data-indice]')].filter(el=>{
        if(el.offsetParent===null || el.hidden || vistas.has(el.dataset.indice)) return false;
        vistas.add(el.dataset.indice); return true;
      });
    }
    function _indiceAlto(){
      const css = getComputedStyle(document.documentElement), barra = document.getElementById('d-indice');
      // en la ficha la cabecera no se queda pegada (va sobre la imagen) y el índice se pega arriba del todo:
      // no se suma --cab-h (antes cada sección quedaba ~70 px por debajo del índice)
      const cab = document.getElementById('p-detalle')?.classList.contains('activa') ? 0 : (parseFloat(css.getPropertyValue('--cab-h'))||0);
      return (parseFloat(css.getPropertyValue('--nav-h'))||0) + cab + (barra ? barra.offsetHeight : 0) + 10;
    }
    function _indicePintar(){
      const nav = document.getElementById('d-indice'); if(!nav) return;
      const secs = _indiceSecciones();
      if(secs.length < 3){ nav.hidden = true; nav.innerHTML = ''; return; }
      const claves = secs.map(s=>s.dataset.indice).join('|');
      if(nav.dataset.claves !== claves){
        nav.dataset.claves = claves;
        // Atrás dentro del índice: la cabecera se queda arriba al bajar y el índice pegado es lo único a mano
        nav.innerHTML = `<button type="button" class="d-indice-atras" onclick="volverDesdeDetalle()" aria-label="Atrás"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button>` + secs.map(s=>`<button type="button" class="d-indice-b" data-ir="${_escHtml(s.dataset.indice)}">${_escHtml(s.dataset.indice)}</button>`).join('') + '<i class="d-indice-raya" aria-hidden="true"></i>';
      }
      nav.hidden = false;
      _indiceMarcar();
    }
    function _indiceMarcar(){
      const nav = document.getElementById('d-indice'); if(!nav || nav.hidden || !document.getElementById('p-detalle').classList.contains('activa')) return;
      const limite = _indiceAlto() + 40;
      let actual = null;
      _indiceSecciones().forEach(s=>{ if(s.getBoundingClientRect().top <= limite) actual = s.dataset.indice; });
      // abajo del todo: la última
      if(window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4){ const ss = _indiceSecciones(); if(ss.length) actual = ss[ss.length-1].dataset.indice; }
      if(!actual){ const r = nav.querySelector('.d-indice-raya'); if(r) r.classList.remove('ver'); }
      // la pestaña que tocaste manda mientras sigas donde te dejó (aunque la página sea corta)
      if(_indiceElegido){ if(Math.abs(window.scrollY - _indiceElegido.y) < 40) actual = _indiceElegido.k; else if(Date.now() > _indiceElegido.t) _indiceElegido = null; }
      nav.classList.toggle('pegado', nav.getBoundingClientRect().top <= _indiceAlto() - nav.offsetHeight - 6);
      nav.querySelectorAll('.d-indice-b').forEach(b=>{
        const on = b.dataset.ir === actual;
        b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'true' : 'false');
        if(on){ const r = nav.querySelector('.d-indice-raya'); if(r){ r.style.width = b.offsetWidth+'px'; r.style.transform = `translateX(${b.offsetLeft}px)`; r.classList.add('ver'); } }
        if(on && nav.scrollWidth > nav.clientWidth && nav.dataset.on !== actual){
          nav.dataset.on = actual;
          const x = b.offsetLeft - (nav.clientWidth - b.offsetWidth)/2;
          nav.scrollTo({left: Math.max(0, x), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
        }
      });
    }
    document.addEventListener('click', e=>{
      const b = e.target.closest && e.target.closest('#d-indice .d-indice-b'); if(!b) return;
      const s = _indiceSecciones().find(x=>x.dataset.indice===b.dataset.ir); if(!s) return;
      if(s.classList.contains('plegada')) _plegAlternar(s, true);
      const y = Math.round(s.getBoundingClientRect().top + window.scrollY - _indiceAlto() + 2);
      _indiceElegido = {k: s.dataset.indice, y: Math.max(0, Math.min(y, document.documentElement.scrollHeight - window.innerHeight)), t: Date.now() + 1500};
      window.scrollTo({top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    });
    let _indiceElegido = null;
    let _indiceRaf = 0;
    window.addEventListener('scroll', ()=>{ if(!_indiceRaf) _indiceRaf = requestAnimationFrame(()=>{ _indiceRaf = 0; _indiceMarcar(); }); }, {passive:true});

    // ── «Si empiezas ahora, acaba a las 23:42» (en series, con lo que dura un capítulo) ──
    function _acabaPintar(min, serie){
      const el = document.getElementById('d-acaba'); if(!el) return;
      if(!(min > 0) || min > 600 || (!serie && _sinEstrenar(peliculaActual))){ el.hidden = true; el.dataset.min = ''; window._acabaHora = null; return; }
      el.dataset.min = min; el.dataset.serie = serie ? '1' : '';
      _acabaTic();
    }
    function _acabaTic(){
      const el = document.getElementById('d-acaba'); if(!el) return;
      const min = Number(el.dataset.min);
      if(!min){ el.hidden = true; return; }
      const fin = new Date(Date.now() + min*60000), hora = fin.toLocaleTimeString('es-ES', {hour:'2-digit', minute:'2-digit'});
      const otroDia = fin.getDate() !== new Date().getDate();
      { const antes = window._acabaHora && window._acabaHora.h;
        window._acabaHora = {p:peliculaActual, h:hora};
        if(antes !== hora && window._verTxt){ const v = window._verTxt; _pintarBotonVerTexto(v.titulo, v.sub, v.pct); } }
      el.innerHTML = `<svg viewBox="0 0 24 24" style="width:1em;height:1em;vertical-align:-0.14em;margin-right:0.3em;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;opacity:0.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>${el.dataset.serie ? `~${min} min por capítulo · uno ya acaba a las <b>${hora}</b>` : `${formatDuracion(min)} · acaba a las <b>${hora}</b>`}${otroDia ? ' <span>(de madrugada)</span>' : ''}`;
      el.hidden = true;   // la hora va en el botón «Ver»
    }
    // La hora se actualiza sola mientras miras la ficha
    setInterval(()=>{ if(document.getElementById('p-detalle')?.classList.contains('activa')) _acabaTic(); }, 30000);

    // ── Hoja «Más»: Colección, NAS, Compartir, La dejé, No me interesa y TMDB ──
    // Se cuelga del <body> la primera vez: dentro de la pantalla, un transform de la transición la descolocaría.
    function abrirMasAcciones(){
      const h = document.getElementById('d-mas-hoja'), f = document.getElementById('d-mas-fondo'); if(!h || !f) return;
      if(h.parentElement !== document.body){
        document.body.appendChild(f); document.body.appendChild(h);
        h.addEventListener('click', e=>{ if(e.target.closest('[onclick]') && e.target.closest('[onclick]') !== h) setTimeout(()=>cerrarMasAcciones(), 0); });
        let y0 = null;
        h.addEventListener('touchstart', e=>{ y0 = e.touches[0].clientY; }, {passive:true});
        h.addEventListener('touchmove', e=>{ if(y0!==null && e.touches[0].clientY - y0 > 60){ y0 = null; cerrarMasAcciones(); } }, {passive:true});
      }
      { const r = document.getElementById('btn-resumen'), p = peliculaActual, v = window.episodiosVistosGuardado || {};
        if(r) r.hidden = !(p && p._tipo==='tv' && Object.keys(v).some(s=>+s>0 && (v[s]||[]).length)); }
      window._masFoco = document.activeElement;
      _hojaAbierta('d-mas-hoja', ()=>cerrarMasAcciones());
      f.hidden = false; h.hidden = false;
      requestAnimationFrame(()=>{ f.classList.add('abierta'); h.classList.add('abierta'); });
      const primero = [...h.querySelectorAll('.d-accion-btn, button')].find(x=>x.offsetParent!==null);
      if(primero) primero.focus({preventScroll:true});
    }
    function cerrarMasAcciones(sinAnimar){
      const h = document.getElementById('d-mas-hoja'), f = document.getElementById('d-mas-fondo'); if(!h || !f || h.hidden) return;
      h.classList.remove('abierta'); f.classList.remove('abierta');
      _hojaCerrada('d-mas-hoja');
      const fin = ()=>{ h.hidden = true; f.hidden = true; };
      if(sinAnimar || matchMedia('(prefers-reduced-motion: reduce)').matches) fin(); else setTimeout(fin, 220);
      if(!sinAnimar && window._masFoco && window._masFoco.focus) window._masFoco.focus({preventScroll:true});
    }

    // ── «Su ADN»: qué tiene de cada ánimo (en %) y sus temas; al tocar uno, títulos parecidos debajo ──
    // El % sale de sus géneros (pesa más el principal), de sus palabras clave de TMDB y de su nota. Es una estimación.
    const FADN_ETIQUETA = { aburrido:'Te engancha', pensativo:'Te hace pensar', contento:'Buen rollo', triste:'Te levanta el ánimo', estresado:'Para desconectar', romantico:'Romántica',
      miedo:'Da miedo', emocion:'Te emociona', adrenalina:'Pura adrenalina', otromundo:'Otro mundo', nostalgia:'Nostálgica' };
    const FADN_PISTAS = {
      aburrido:['heist','chase','twist','suspense','murder','conspiracy','escape','mission','assassin','revenge','kidnapping','race against time','cat and mouse','drug'],
      pensativo:['dream','philosoph','memory','identity','existential','reality','subconscious','mind','grief','moral','dystopia','time travel','artificial intelligence','loneliness','meaning of life'],
      contento:['friendship','road trip','musical','party','buddy','fun','summer','dance'],
      triste:['feel-good','feel good','underdog','hope','inspirational','coming of age','second chance','friendship'],
      estresado:['feel-good','feel good','family','christmas','cooking','slice of life','animal','cozy','small town'],
      romantico:['romance','love','wedding','relationship','dating','love triangle','lovers'],
      miedo:['horror','haunted','ghost','demon','possession','slasher','supernatural','creepy','killer','monster'],
      emocion:['tearjerker','grief','loss','terminal illness','tragedy','sacrifice','redemption','family relationships','emotional'],
      adrenalina:['chase','shootout','explosion','fight','martial arts','car chase','heist','race against time','survival','assassin'],
      otromundo:['fantasy world','magic','dragon','space','alien','parallel world','multiverse','another world','wizard','planet'],
      nostalgia:['1980s','1990s','nostalgia','childhood','coming of age','retro']
    };
    function _fadnCalcular(d, tipo, kws){
      const t = tipo==='tv' ? 'tv' : 'movie', g = (d.genres||[]).map(x=>Number(x.id)), voto = d.vote_average||0;
      const nombres = (kws||[]).map(k=>String(k.en||k.name||'').toLowerCase());
      const pesos = [3, 2, 1.5, 1];
      const ano = Number(String(d.release_date||d.first_air_date||'').slice(0,4)) || 0;
      const filas = Object.entries(ANIMOS[t]).filter(([m])=>FADN_ETIQUETA[m]).map(([m,a])=>{
        if(a.desde && !(ano >= a.desde && ano <= a.hasta)) return {m, s:0};   // «Nostálgica»: solo si es de su época
        let gen = g.reduce((acc,x,i)=>acc + (a.con.includes(x) ? (pesos[i]||0.8) : 0), 0);
        const pistas = Math.min(3, nombres.filter(n=>(FADN_PISTAS[m]||[]).some(x=>n.includes(x))).length) * 0.8;
        if(m==='romantico'){ if(t==='tv' || !g.includes(10749)) gen = 0; }   // en series, «drama» no basta para ser romántica
        if(a.sin.some(x=>g.includes(x))) gen *= 0.3;
        if(a.voto && voto < a.voto) gen *= 0.6;
        return {m, s: gen + pistas};
      }).filter(x=>x.s > 0);
      let total = filas.reduce((acc,x)=>acc+x.s, 0); if(!total) return [];
      const visibles = filas.filter(x=>x.s/total >= 0.12).sort((a,b)=>b.s-a.s).slice(0,4);
      total = visibles.reduce((acc,x)=>acc+x.s, 0);
      // reparto que suma 100 exacto (mayor resto)
      const crudos = visibles.map(x=>x.s/total*100), enteros = crudos.map(Math.floor);
      let falta = 100 - enteros.reduce((a,b)=>a+b, 0);
      crudos.map((c,i)=>[c-enteros[i], i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{ if(falta>0){ enteros[i]++; falta--; } });
      return visibles.map((x,i)=>({m:x.m, pct:enteros[i]}));
    }
    function _fadnReiniciar(){
      window._fadnBase = null; window._fadnKws = null; window._fadnAbierto = null;
      const box = document.getElementById('d-adn-box'); if(!box) return;
      box.style.display = 'block';
      document.getElementById('d-adn').innerHTML = _esq('barras');
      const f = document.getElementById('d-adn-fila'); f.hidden = true; f.innerHTML = '';
    }
    function _fadnVisibilidad(){
      const box = document.getElementById('d-adn-box'); if(!box) return;
      const hayBarras = !!document.querySelector('#d-adn .fadn-b, #d-adn .fadn-ch'), hayTemas = document.getElementById('d-temas-box').style.display !== 'none';
      box.style.display = (hayBarras || hayTemas) ? 'block' : 'none';
    }
    function _fadnPintar(){
      const b = window._fadnBase, el = document.getElementById('d-adn'); if(!el) return;
      if(!b || b.p !== peliculaActual){ _fadnVisibilidad(); return; }
      const filas = _fadnCalcular(b.d, b.tipo, window._fadnKws);
      // Una sola barra partida por ánimos y, debajo, cada ánimo como chip (al tocarlo, su fila de títulos)
      el.innerHTML = filas.length ? `<div class="fadn-partida" aria-hidden="true">${filas.map((x,i)=>`<i class="fadn-seg c${i}" style="flex-grow:${x.pct}"></i>`).join('')}</div>
        <div class="fadn-ley">${filas.map((x,i)=>`<button type="button" class="fadn-ch${window._fadnAbierto==='m:'+x.m?' on':''}" data-adn="m:${x.m}" onclick="fadnAbrir('m:${x.m}')" aria-expanded="${window._fadnAbierto==='m:'+x.m}"><i class="fadn-pt c${i}"></i><span class="fadn-chn">${FADN_ETIQUETA[x.m]}</span><b>${x.pct}%</b></button>`).join('')}</div>` : '';
      _fadnVisibilidad();
    }
    // Cuando llegan las palabras clave (cargarTemas), se afina el reparto
    function _fadnConTemas(kws){ window._fadnKws = kws; _fadnPintar(); _fadnVisibilidad(); }
    async function fadnAbrir(clave){
      const p = peliculaActual, fila = document.getElementById('d-adn-fila'); if(!p || !fila) return;
      const cerrar = window._fadnAbierto === clave;
      window._fadnAbierto = cerrar ? null : clave;
      document.querySelectorAll('#d-adn-box [data-adn]').forEach(b=>{ const on = b.dataset.adn === window._fadnAbierto; b.classList.toggle('on', on); b.setAttribute('aria-expanded', on ? 'true' : 'false'); });
      if(cerrar){ fila.hidden = true; fila.innerHTML = ''; return; }
      const t = p._tipo, plural = t==='tv' ? 'series' : 'películas';
      let titulo = '', url = '', verTodo = '', mood = null;
      if(clave.startsWith('m:')){
        const m = clave.slice(2), a = ANIMOS[t][m], g = ((window._fadnBase&&window._fadnBase.d.genres)||[]).map(x=>Number(x.id));
        // su género principal + los que comparte con ese ánimo (sin los que el ánimo excluye): Drama+Crimen en Breaking Bad, no solo Crimen
        let comunes = [...new Set([g[0], ...g.filter(x=>a.con.includes(x))])].filter(x=>x!=null && !a.sin.includes(x)).slice(0,2);
        if(!comunes.length) comunes = a.con.slice(0,1);
        const sin = a.sin.concat(t==='tv' ? TV_FUERA : []);
        url = `/discover/${t}&language=es-ES&with_genres=${comunes.join(',')}${sin.length?`&without_genres=${sin.join(',')}`:''}&vote_count.gte=${t==='tv'?150:400}&vote_average.gte=7&${t==='tv'?'first_air_date':'primary_release_date'}.lte=${_hoyISO()}&sort_by=vote_count.desc&page=1`;
        if(m==='romantico'){ const kw = await _idPalabraClave('romance'); if(kw) url += `&with_keywords=${kw}`; }
        titulo = `${FADN_ETIQUETA[m]}, como ${_escHtml(p.title)}`; mood = m;
      } else {
        const i = Number(clave.slice(2)), k = (window._temasFicha||[])[i]; if(!k) return;
        url = `/discover/${t}&language=es-ES&with_keywords=${k.id}&sort_by=vote_count.desc&page=1`;
        titulo = `Más ${plural} sobre <b>${_escHtml(k.nombre || k.en)}</b>`;
        verTodo = `<button type="button" class="fadn-todo" onclick="abrirTema(${i})">Ver todas ›</button>`;
      }
      fila.hidden = false;
      fila.innerHTML = `<div class="fadn-fila-cab"><span>${titulo}</span>${verTodo}</div><div class="similares-scroll">${'<div class="fadn-esq"></div>'.repeat(4)}</div>`;
      try{
        let res = [];
        if(mood){
          // Primero, lo que TMDB recomienda a partir de ESTE título, ordenado por cuánto encaja en ese ánimo
          const pags = await Promise.all([`/${t}/${p.id}/recommendations&language=es-ES&page=1`, `/${t}/${p.id}/recommendations&language=es-ES&page=2`, `/${t}/${p.id}/similar&language=es-ES&page=1`].map(u=>_tmdbJson(u).catch(()=>({}))));
          const ya = new Set(), hoy = _hoyISO();
          // Parecido de géneros con ESTE título (Drama cuenta poco: casi todo lo es) e idioma: en series, TMDB cuela
          // telenovelas y culebrones con solo compartir «Drama»; se exige compartir algo más y mismo idioma (o inglés)
          const base = (window._fadnBase && window._fadnBase.d) || {}, gBase = new Set((base.genres||[]).map(x=>Number(x.id)));
          const peso = id => id===18 ? 0.35 : 1;
          const parecido = ids => { const u = new Set([...gBase, ...ids]); let c = 0, tot = 0; u.forEach(id=>{ tot += peso(id); if(gBase.has(id) && ids.includes(id)) c += peso(id); }); return tot ? c/tot : 0; };
          const fuerte = [...gBase].some(id=>id!==18);
          const idiomaVale = r => t!=='tv' || !base.original_language || r.original_language===base.original_language || r.original_language==='en';
          res = pags.flatMap(d=>d.results||[]).filter(r=>!ya.has(r.id) && ya.add(r.id) && (r.vote_count||0) >= 200 && (t!=='tv' || (r.vote_average||0) >= 7) && (r.release_date||r.first_air_date||'9') <= hoy && !(r.genre_ids||[]).some(x=>TV_FUERA.includes(x)) && idiomaVale(r))
            .filter(r=>!fuerte || (r.genre_ids||[]).some(id=>id!==18 && gBase.has(id)))
            .map(r=>{ const f = _fadnCalcular({genres:(r.genre_ids||[]).map(id=>({id})), vote_average:r.vote_average, release_date:r.release_date||r.first_air_date}, t, null).find(x=>x.m===mood); return {r, enc: f ? f.pct : 0, par: parecido(r.genre_ids||[])}; })
            .filter(x=>x.enc >= 30).map(x=>({...x, nota: x.enc/100*0.35 + x.par*0.25 + (x.r.vote_average||0)/10*0.25 + Math.min(1, Math.log10((x.r.vote_count||0)+1)/4)*0.15}))
            .sort((a,b)=>b.nota-a.nota).map(x=>x.r);   // encaje en el ánimo, nota y cuánta gente la ha visto
          if(peliculaActual!==p || window._fadnAbierto!==clave) return;
        }
        if(res.length < 4){
          const lang = t==='tv' && window._fadnBase && window._fadnBase.d && window._fadnBase.d.original_language;
          const extra = ((await _tmdbJson(url)).results || []).filter(r=>!mood || !lang || r.original_language===lang || r.original_language==='en');
          res = res.concat(extra).filter((r,i,a)=>a.findIndex(x=>x.id===r.id)===i);
        }
        if(peliculaActual!==p || window._fadnAbierto!==clave) return;
        const vistos = window.idsVistosSet || new Set();
        const lista = res.filter(r=>r.poster_path && r.id!==p.id && !esOculta(r.id, t)).sort((a,b)=>vistos.has(`${a.id}-${t}`) - vistos.has(`${b.id}-${t}`)).slice(0,12)
          .map(r=>({...r, _tipo:t, title:r.title||r.name, release_date:r.release_date||r.first_air_date}));
        window._fadnLista = lista;
        const cont = fila.querySelector('.similares-scroll');
        cont.innerHTML = lista.length ? lista.map((r,i)=>`<div class="similar-card fadn-card" style="animation-delay:${i*40}ms" onclick="abrirDetalle(_fadnLista[${i}])" ${_lp({id:r.id,tipo:r._tipo,t:r.title,poster:r.poster_path,f:r.release_date})}><img loading="lazy" src="https://image.tmdb.org/t/p/w200${r.poster_path}" alt="${_escHtml(r.title)}">${vistos.has(`${r.id}-${t}`)?'<span class="fadn-vista">Vista</span>':''}<div class="similar-titulo">${_escHtml(r.title)}</div><div class="similar-meta">${[r.release_date?r.release_date.substring(0,4):'', r.vote_average?'★ '+_dec1(r.vote_average):''].filter(Boolean).join(' · ')}</div></div>`).join('')
          : '<span class="txt-suave">No hemos encontrado títulos parecidos.</span>';
      }catch(e){ if(peliculaActual===p && window._fadnAbierto===clave){ const c = fila.querySelector('.similares-scroll'); if(c) c.innerHTML = '<span class="txt-suave">No se ha podido cargar. Vuelve a tocarlo para reintentar.</span>'; window._fadnAbierto = null; } }
    }

    // ── Bloques plegables: cada bloque con título se abre y se cierra con su flecha; por defecto, cerrados ──
    // Se hace por clase en la caja (no se mueve nada de sitio), así sirve también para los bloques que se repintan solos.
    // Abiertos de serie (con su flecha para cerrarlos): sinopsis, «Su ADN», reparto y, en series, tu progreso
    const PLEG_ABIERTOS = '#d-sinopsis-box, #d-adn-box, #d-reparto-box, #d-progreso-temporadas-box, #d-temporadas-box, #d-historial';
    function _plegPreparar(){
      document.querySelectorAll('#p-detalle .detalle-box').forEach(b=>{
        // siempre abiertos (carruseles, «Detrás», ficha) y las cajas que se abren en hoja desde «Detrás»
        if(b.classList.contains('no-pleg') || b.closest('.detras-cajas')) return;
        const l = b.firstElementChild; if(!l || !l.classList.contains('detalle-box-label')) return;
        if(!b.classList.contains('plegable')){ b.classList.add('plegable'); if(!b.matches(PLEG_ABIERTOS)) b.classList.add('plegada'); }
        if(!l.hasAttribute('role')){ l.setAttribute('role','button'); l.tabIndex = 0; }
        l.setAttribute('aria-expanded', b.classList.contains('plegada') ? 'false' : 'true');
      });
    }
    function _plegReiniciar(){
      document.querySelectorAll('#p-detalle .detalle-box.plegable').forEach(b=>b.classList.toggle('plegada', !b.matches(PLEG_ABIERTOS)));
      _plegPreparar();
    }
    function _plegAlternar(b, abrir){
      const abierta = abrir!==undefined ? abrir : b.classList.contains('plegada');
      b.classList.toggle('plegada', !abierta);
      const l = b.firstElementChild; if(l) l.setAttribute('aria-expanded', abierta ? 'true' : 'false');
      // Lo que se dibujó estando oculto (el mapa del rodaje, carruseles) necesita volver a medirse
      if(abierta) requestAnimationFrame(()=>{ window.dispatchEvent(new Event('resize')); if(b.id==='d-rodaje-box' && window._rodajeEncuadre) window._rodajeEncuadre(); if(typeof _indicePintar==='function') _indicePintar(); });
    }
    function _plegDesdeEvento(e){
      const l = e.target.closest && e.target.closest('#p-detalle .detalle-box.plegable > .detalle-box-label'); if(!l) return null;
      const dentro = e.target.closest('button, a, input, select'); if(dentro && l.contains(dentro)) return null;   // p. ej. «Reparto y equipo completos ›»
      return l.parentElement;
    }
    document.addEventListener('click', e=>{ const b = _plegDesdeEvento(e); if(b) _plegAlternar(b); });
    document.addEventListener('keydown', e=>{ if(e.key!=='Enter' && e.key!==' ') return; const b = _plegDesdeEvento(e); if(b){ e.preventDefault(); _plegAlternar(b); } });
    (function(){
      const raiz = document.querySelector('#p-detalle .wrap'); if(!raiz) return;
      let pend = 0;
      new MutationObserver(()=>{ if(!pend) pend = requestAnimationFrame(()=>{ pend = 0; _plegPreparar(); }); }).observe(raiz, {childList:true, subtree:true});
      _plegPreparar();
    })();

    // ── Botón principal «Ver»: sabe por dónde vas ──
    // Serie: «Continuar T2·E4 · quedan 23 min» (minuto guardado en mi_progreso) · «Continuar T2·E5» (siguiente sin ver)
    //        · «Empezar T1·E1» · «Volver a verla». Película a medias: «Seguir viendo · quedan 40 min».
    // Película que aún no se ha estrenado en ningún sitio: devuelve su fecha (AAAA-MM-DD) o null
    function _sinEstrenar(p){
      const f = p && p._tipo!=='tv' && (p.release_date||'').slice(0,10);
      return f && f > _hoyISO() ? f : null;
    }
    function _pintarBotonVerTexto(titulo, sub, pct){
      const b = document.getElementById('btn-ver'); if(!b) return;
      window._verTxt = {titulo, sub, pct};
      _seguirPintar(/^Continuar/.test(titulo) ? window._verDestino : null, sub, pct);
      // sin otra línea debajo, la hora a la que acaba (antes iba en «Antes de verla»); nunca en lo que no se ha estrenado
      if(!sub && !_sinEstrenar(peliculaActual) && window._acabaHora && window._acabaHora.p===peliculaActual) sub = `acaba a las ${window._acabaHora.h}`;
      const lbl = b.lastElementChild, barra = b.querySelector('.ver-barra');
      lbl.innerHTML = `<span class="ver-tit">${_escHtml(titulo)}</span>${sub ? `<span class="ver-sub">${_escHtml(sub)}</span>` : ''}`;
      b.setAttribute('aria-label', sub ? `${titulo}, ${sub}` : titulo);
      if(barra){ barra.hidden = pct==null; if(pct!=null) barra.style.setProperty('--p', Math.max(3, Math.min(100, pct)) + '%'); }
    }
    async function _ultimoProgreso(p){
      if(typeof _progSinTabla!=='undefined' && _progSinTabla) return null;
      if(!sesionActual) return null;
      try{
        const {data, error} = await sb.from('mi_progreso').select('temporada,episodio,pos_seg,dur_seg')
          .eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).eq('tmdb_id', p.id).eq('tipo', p._tipo)
          .order('actualizado', {ascending:false}).limit(1);
        if(error) return null;
        const r = (data||[])[0];
        return r && r.pos_seg > 5 && !progresoTerminadoPor(r.pos_seg, r.dur_seg) ? r : null;   // casi al final cuenta como terminado (criterio común, progreso.js)
      }catch(e){ return null; }
    }
    async function _pintarBotonVer(){
      const p = peliculaActual; if(!p) return;
      const prog = await _ultimoProgreso(p);
      if(peliculaActual!==p) return;
      const quedan = r => r.dur_seg > 0 ? Math.max(1, Math.round((r.dur_seg - r.pos_seg)/60)) : null;
      const pctDe = r => r.dur_seg > 0 ? r.pos_seg / r.dur_seg * 100 : null;
      if(p._tipo!=='tv'){
        window._verDestino = null;
        const estreno = !prog && _sinEstrenar(p);
        if(prog){ const q = quedan(prog); _pintarBotonVerTexto('Seguir viendo', q ? `quedan ${q} min` : '', pctDe(prog)); }
        else if(estreno) _pintarBotonVerTexto(`Se estrena el ${new Date(estreno+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short',...(estreno.slice(0,4)!==_hoyISO().slice(0,4)?{year:'numeric'}:{})})}`, '', null);
        else _pintarBotonVerTexto('Ver ahora', '', null);
        return;
      }
      const seasons = (window.temporadasSeriesActual||[]).filter(se=>se.season_number>0 && se.episode_count>0);
      if(prog && prog.temporada){
        window._verDestino = {s: prog.temporada, e: prog.episodio};
        const q = quedan(prog);
        _pintarBotonVerTexto(`Continuar T${prog.temporada}·E${prog.episodio}`, q ? `quedan ${q} min` : '', pctDe(prog));
        return;
      }
      if(!seasons.length){ window._verDestino = null; _pintarBotonVerTexto('Ver ahora', '', null); return; }
      const guardado = window.episodiosVistosGuardado || {};
      const total = seasons.reduce((a,se)=>a+se.episode_count, 0);
      const vistos = seasons.reduce((a,se)=>a+((guardado[se.season_number]||[]).length), 0);
      const ultimo = (window.serieDetalleActual||{}).last_episode_to_air;
      const emitido = (t,e)=> !ultimo || t < ultimo.season_number || (t===ultimo.season_number && e <= ultimo.episode_number);
      const visto = !!document.getElementById('btn-visto')?.classList.contains('active');
      const primero = {s: seasons[0].season_number, e: 1};
      if(!vistos){
        window._verDestino = primero;
        _pintarBotonVerTexto(visto ? 'Volver a verla' : `Empezar T${primero.s}·E1`, '', null);
        return;
      }
      // el siguiente sin ver después del último marcado
      const ult = calcularProgresoSerie(guardado);
      let sig = null;
      for(const se of seasons){
        if(se.season_number < ult.temporada) continue;
        const desde = se.season_number===ult.temporada ? ult.episodio + 1 : 1;
        for(let e = desde; e <= se.episode_count; e++){ if(!(guardado[se.season_number]||[]).includes(e) && !_epSaltado(se.season_number, e)){ sig = {s: se.season_number, e}; break; } }
        if(sig) break;
      }
      if(sig && emitido(sig.s, sig.e)){
        window._verDestino = sig;
        _pintarBotonVerTexto(`Continuar T${sig.s}·E${sig.e}`, `${vistos} de ${total} vistos`, vistos/total*100);
      } else {
        window._verDestino = primero;
        _pintarBotonVerTexto('Volver a verla', sig ? 'estás al día' : '', null);
      }
    }
    function verAhoraFicha(){
      const d = window._verDestino, p = peliculaActual;
      if(p && p._tipo==='tv' && d) abrirFuentesEpisodio(d.s, d.e); else verFuentesFicha();
    }

    // ── Esqueletos de carga: cajas con la forma final (en vez de «Cargando…»), con un brillo que pasa ──
    function _esq(tipo){
      const l = (w,h)=>`<span class="esq" style="width:${w};height:${h||12}px"></span>`;
      const fila = (n, html)=>`<div class="esq-fila">${html.repeat(n)}</div>`;
      switch(tipo){
        case 'texto':   return `<div class="esq-col">${l('100%')}${l('96%')}${l('99%')}${l('62%')}</div>`;
        case 'tiles':   return `<div class="esq-rejilla">${'<span class="esq" style="height:56px"></span>'.repeat(4)}</div>${fila(3, l('64px',22))}`;
        case 'video':   return `<span class="esq" style="display:block;width:100%;aspect-ratio:16/9;border-radius:12px"></span>`;
        case 'bso':     return `<div class="esq-fila"><span class="esq" style="width:44px;height:44px;border-radius:50%;flex:0 0 44px"></span><div class="esq-col" style="flex:1">${l('70%',14)}${l('45%')}</div></div>`;
        case 'persona': return `<div class="esq-fila"><span class="esq" style="width:46px;height:46px;border-radius:50%;flex:0 0 46px"></span><div class="esq-col" style="flex:1">${l('55%',14)}${l('30%')}</div></div>`;
        case 'caras':   return fila(4, `<div class="esq-col esq-cara"><span class="esq" style="width:62px;height:62px;border-radius:50%"></span>${l('70px',10)}${l('50px',9)}</div>`);
        case 'posters': return fila(4, `<div class="esq-col esq-poster"><span class="esq" style="width:108px;height:162px;border-radius:10px"></span>${l('86px',10)}</div>`);
        case 'logos':   return fila(4, '<span class="esq" style="width:32px;height:32px;border-radius:8px;flex:0 0 32px"></span>');
        case 'barras':  return `<div class="esq-col" style="gap:16px;padding:6px 0">${[71,38].map(w=>`<div class="esq-col">${l(w+'%',13)}<span class="esq" style="width:100%;height:6px;border-radius:3px"></span></div>`).join('')}</div>`;
      }
      return l('100%');
    }
    function _esqPintar(){
      const mapa = {'d-sinopsis':'texto','d-ficha':'tiles','d-trailer-content':'video','d-bso':'bso','d-directores':'persona','d-reparto':'caras','d-similares':'posters','d-plataformas':'logos'};
      Object.entries(mapa).forEach(([id,t])=>{ const el = document.getElementById(id); if(el) el.innerHTML = _esq(t); });
      // entrada escalonada de los bloques (~40 ms entre uno y otro)
      const wrap = document.querySelector('#p-detalle .wrap'); if(!wrap) return;
      if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      let n = 0;
      [...wrap.children].forEach(el=>{ if(el.classList.contains('detalle-poster-row') || el.id==='d-acciones' || el.classList.contains('detalle-box')){ el.style.setProperty('--i', Math.min(n++, 12)); } });
      wrap.classList.remove('entrando'); void wrap.offsetWidth; wrap.classList.add('entrando');
      clearTimeout(window._entrandoT); window._entrandoT = setTimeout(()=>wrap.classList.remove('entrando'), 1200);
    }


    // ══ Hojas inferiores sencillas de la ficha (mismo aspecto que «Más» y «Para ti») ══
    // cab = {tit, ico, color}: cabecera con icono, título y X. Sin cab, la X va sola arriba a la derecha.
    // Tocar fuera no la cierra (se cerraba sin querer); se cierra con la X, Esc o deslizando desde arriba.
    function _fhAbrir(id, html, clase, cab){
      let f = document.getElementById(id+'-fondo'), h = document.getElementById(id);
      if(!h){
        f = document.createElement('div'); f.id = id+'-fondo'; f.className = 'd-hoja-fondo'; f.hidden = true;
        h = document.createElement('div'); h.id = id; h.className = 'd-hoja '+(clase||''); h.hidden = true;
        h.setAttribute('role','dialog'); h.setAttribute('aria-modal','true');
        document.body.append(f, h);
        let y0 = null;
        h.addEventListener('touchstart', e=>{ y0 = h.scrollTop<=0 && e.target.closest('.d-hoja-asa, .d-hoja-cab') ? e.touches[0].clientY : null; }, {passive:true});
        h.addEventListener('touchmove', e=>{ if(y0!==null && e.touches[0].clientY - y0 > 60){ y0 = null; _fhCerrar(id); } }, {passive:true});
      }
      const x = `<button type="button" class="d-hoja-x" aria-label="Cerrar" onclick="_fhCerrar('${id}')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
      h.classList.toggle('con-cab', !!cab);
      h.innerHTML = '<div class="d-hoja-asa" aria-hidden="true"></div>' + (cab
        ? `<div class="d-hoja-cab"${cab.color ? ` style="--hc:${cab.color}"` : ''}>${cab.ico ? `<span class="d-hoja-cab-ico"><svg viewBox="0 0 24 24" aria-hidden="true">${cab.ico}</svg></span>` : ''}<b>${_escHtml(cab.tit||'')}</b>${x}</div>`
        : x) + html;
      if(cab && cab.tit) h.setAttribute('aria-label', cab.tit);
      h._foco = document.activeElement;
      _hojaAbierta(id, ()=>_fhCerrar(id));
      f.hidden = false; h.hidden = false; h.scrollTop = 0;
      requestAnimationFrame(()=>{ f.classList.add('abierta'); h.classList.add('abierta'); });
      return h;
    }
    function _fhCerrar(id){
      const f = document.getElementById(id+'-fondo'), h = document.getElementById(id); if(!h || h.hidden) return;
      h.classList.remove('abierta'); f.classList.remove('abierta');
      _hojaCerrada(id);
      setTimeout(()=>{ h.hidden = true; f.hidden = true; if(h._alCerrar && h.hidden){ const fn = h._alCerrar; h._alCerrar = null; fn(); } }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220);
      if(h._foco && h._foco.focus && h._foco.isConnected) h._foco.focus({preventScroll:true});
    }

    // ══ Mapa de capítulos: toque largo (o clic derecho) sobre una casilla = tarjeta del episodio ══
    function _epBuscar(s, e){
      const t = (window._calorTemps||[]).find(x=>x.season_number===s);
      return (t && (t.episodes||[]).find(x=>x.episode_number===e)) || (window.episodiosCache?.[s]||[]).find(x=>x.episode_number===e);
    }
    function abrirTarjetaEpisodio(s, e){ abrirMenuEpisodio(s, e, true); }
    (function(){
      let tm = null, x0 = 0, y0 = 0;
      const cancelar = ()=>{ clearTimeout(tm); tm = null; };
      document.addEventListener('pointerdown', ev=>{
        const c = ev.target.closest && ev.target.closest('#d-calor .calor-c[data-e]'); if(!c || ev.button>0) return;
        x0 = ev.clientX; y0 = ev.clientY; cancelar();
        tm = setTimeout(()=>{ tm = null; window._lpDisparado = Date.now(); if(navigator.vibrate) navigator.vibrate(15); abrirTarjetaEpisodio(+c.dataset.s, +c.dataset.e); }, 450);
      }, {passive:true});
      document.addEventListener('pointermove', ev=>{ if(tm && Math.hypot(ev.clientX-x0, ev.clientY-y0)>10) cancelar(); }, {passive:true});
      ['pointerup','pointercancel'].forEach(n=>document.addEventListener(n, cancelar, {passive:true}));
      document.addEventListener('scroll', cancelar, {passive:true, capture:true});
      document.addEventListener('contextmenu', ev=>{
        const c = ev.target.closest && ev.target.closest('#d-calor .calor-c[data-e]'); if(!c) return;
        ev.preventDefault(); cancelar(); window._lpDisparado = Date.now(); abrirTarjetaEpisodio(+c.dataset.s, +c.dataset.e);
      });
    })();

    // ══ Reparto: «Lo viste en…» abre una mini-hoja con esos títulos ══
    function abrirVistoEn(pid){
      const d = (window._suenaVistas||{})[pid]; if(!d) return;
      const a = d.a;
      window._vistoEnLista = d.vistas.map(x=>({id:x.id, _tipo: x.media_type==='tv' ? 'tv' : 'movie', title: x.title || x.name, poster_path: x.poster_path || null, release_date: x.release_date || x.first_air_date || '', vote_average: x.vote_average}));
      const papel = x => String(x.character || '').replace(/\s*\((voice|voz|uncredited)\)/ig, '');
      _fhAbrir('vte-hoja', `
        <div class="vte-cab">
          ${a.profile_path ? `<img class="vte-foto" src="https://image.tmdb.org/t/p/w185${a.profile_path}" alt="">` : ''}
          <div><div class="vte-tit">${_escHtml(a.name)}</div><div class="vte-sub">Lo viste en ${d.vistas.length} ${d.vistas.length===1 ? 'título' : 'títulos'}</div></div>
        </div>
        <div class="vte-rejilla">${window._vistoEnLista.map((x,i)=>`
          <button type="button" class="vte-p" onclick="_fhCerrar('vte-hoja'); abrirDetalle(_vistoEnLista[${i}])">
            <span class="vte-img">${x.poster_path ? `<img loading="lazy" src="https://image.tmdb.org/t/p/w185${x.poster_path}" alt="">` : ''}</span>
            <span class="vte-t">${_escHtml(x.title||'')}</span>
            ${papel(d.vistas[i]) ? `<span class="vte-r">${_escHtml(papel(d.vistas[i]))}</span>` : ''}
          </button>`).join('')}</div>
        <button type="button" class="ept-b principal vte-ficha" onclick="_fhCerrar('vte-hoja'); abrirPersonaActor(${d.i})">Ver su ficha</button>`, 'vte-hoja');
    }


    // ══ Cabecera: a los pocos segundos, la imagen pasa a ser el tráiler sin sonido y en bucle (como la portada de Descubre) ══
    async function _fichaHeroVideo(p){
      _fichaHeroParar();
      if(!p || !/^https?:$/.test(location.protocol)) return;
      if(document.documentElement.classList.contains('modo-tv') || navigator.connection?.saveData || matchMedia('(prefers-reduced-motion: reduce)').matches || !_videoFichaOn()) return;
      let t = null; try{ t = await _elegirTrailer(p._tipo, p.id); }catch(e){}
      if(!t || peliculaActual!==p) return;
      window._fhvT = setTimeout(()=>{
        const hb = document.getElementById('d-hero-backdrop');
        if(!hb || peliculaActual!==p || !document.getElementById('p-detalle').classList.contains('activa') || window.scrollY > 300) return;
        // En vertical (móvil) el vídeo va en una franja 16:9 arriba que funde a negro: llenar toda la cabecera lo amplía demasiado.
        // Siempre algo más grande que su hueco: así se recortan los rótulos y el logo de YouTube
        const cw = hb.clientWidth, ch = hb.clientHeight, banda = ch > cw*0.75;
        const hueco = banda ? Math.round(cw*9/16) + 40 : ch;
        const w = Math.max(cw, hueco*16/9) * 1.25, alto = w*9/16;
        const q = new URLSearchParams({autoplay:'1', mute:'1', loop:'1', playlist:t.key, controls:'0', playsinline:'1', modestbranding:'1', rel:'0', iv_load_policy:'3', disablekb:'1', enablejsapi:'1'});
        q.set('origin', location.origin);
        const v = document.createElement('div'); v.className = 'd-hero-video' + (banda ? ' banda' : ''); v.id = 'd-hero-video';
        if(banda) v.style.height = hueco + 'px';
        v.innerHTML = `<iframe onload="_ytEscuchar(this)" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(t.key)}?${q}" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" tabindex="-1" aria-hidden="true" style="width:${w}px;height:${alto}px"></iframe><div class="d-hero-velo"></div>`;
        hb.appendChild(v);
        window._fhvT = setTimeout(()=>{ v.classList.add('on'); if(banda) hb.classList.add('con-video'); }, 4000);   // la foto se queda hasta que YouTube quita sus rótulos del principio
      }, 2500);
    }
    function _fichaHeroParar(){ clearTimeout(window._fhvT); document.getElementById('d-hero-video')?.remove(); document.getElementById('d-hero-backdrop')?.classList.remove('con-video'); window._fhvPausa = false; }
    function _fichaHeroCmd(func){ const f = document.querySelector('#d-hero-video iframe'); try{ f && f.contentWindow.postMessage(JSON.stringify({event:'command', func, args:[]}), '*'); }catch(e){} }
    // Al bajar (ya no se ve) se pausa; al volver arriba, sigue. Al salir de la ficha, fuera
    window.addEventListener('scroll', ()=>{
      if(!document.getElementById('d-hero-video')) return;
      const fuera = window.scrollY > 520;
      if(fuera !== !!window._fhvPausa){ window._fhvPausa = fuera; _fichaHeroCmd(fuera ? 'pauseVideo' : 'playVideo'); }
    }, {passive:true});
    document.addEventListener('visibilitychange', ()=>{ if(document.getElementById('d-hero-video')) _fichaHeroCmd(document.hidden || window._fhvPausa ? 'pauseVideo' : 'playVideo'); });
    (function(){
      const pd = document.getElementById('p-detalle'); if(!pd) return;
      new MutationObserver(()=>{ if(!pd.classList.contains('activa')) _fichaHeroParar(); }).observe(pd, {attributes:true, attributeFilter:['class']});
    })();

    // ══ «Detrás de la película»: premios, rodaje, banda sonora y Wikipedia en tarjetas; al tocar, su caja en una hoja ══
    // Las cajas se rellenan como siempre dentro de #d-detras-cajas (oculto); la tarjeta resume y la hoja las muestra.
    const _DTR = [
      {id:'d-premios-box', k:'Premios', color:'#e7b44c', ico:'<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 6H5v1a3 3 0 003 3M16 6h3v1a3 3 0 01-3 3M12 13v4M9 20h6"/>',
        val(){ let g = 0, n = 0; document.querySelectorAll('#d-premios .premio-medalla').forEach(m=>{ const v = parseInt(m.textContent)||0; if(m.classList.contains('sin')) n += v; else g += v; });
          return g ? `${g} ${g===1?'premio':'premios'}` : n ? `${n} ${n===1?'nominación':'nominaciones'}` : 'Ver'; }},
      {id:'d-rodaje-box', k:'Rodaje', color:'#5be8a4', ico:'<path d="M12 21s-7-6.5-7-11a7 7 0 0114 0c0 4.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
        val(){ const l = window._rodaje||[]; const paises = new Set(l.map(x=>x.pais).filter(Boolean)).size;
          return paises>1 ? `${paises} países` : `${l.length} ${l.length===1?'lugar':'lugares'}`; }},
      {id:'d-bso-box', k:'Banda sonora', color:'#b79cff', ico:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
        val(){ const f = [...document.querySelectorAll('#d-equipo .ficha-equipo > div')].find(d=>d.firstElementChild && d.firstElementChild.textContent==='Música');
          return f ? f.textContent.replace(/^Música/,'').split(',')[0].trim() : 'Escuchar'; }},
      {id:'d-wiki-box', k:'Wikipedia', color:'#7cb4ff', ico:'<path d="M5 4h11l3 3v13H5z"/><path d="M8 10h8M8 14h8M8 18h5"/>',
        val(){ return peliculaActual && peliculaActual._tipo==='tv' ? 'Sobre la serie' : 'Sobre la película'; }},
    ];
    function _detrasVisible(b){ return b && b.style.display!=='none' && !b.querySelector('.no-trailer:only-child'); }
    function _detrasPintar(){
      const box = document.getElementById('d-detras'), fila = document.getElementById('d-detras-fila'); if(!box || !fila) return;
      const ok = _DTR.filter(d=>_detrasVisible(document.getElementById(d.id)));
      const html = ok.map(d=>`<button type="button" class="detras-t" style="--dc:${d.color}" onclick="abrirDetras('${d.id}')"><span class="detras-ico"><svg viewBox="0 0 24 24" aria-hidden="true">${d.ico}</svg></span><span class="detras-tx"><small>${d.k}</small><b>${_escHtml(d.val())}</b></span><i class="detras-fl" aria-hidden="true"></i></button>`).join('');
      if(fila.innerHTML !== html) fila.innerHTML = html;
      box.hidden = !ok.length;
      const l = document.getElementById('d-detras-label'); if(l) l.textContent = peliculaActual && peliculaActual._tipo==='tv' ? 'Detrás de la serie' : 'Detrás de la película';
    }
    function abrirDetras(id){
      const caja = document.getElementById(id); if(!caja) return;
      _detrasDevolver();
      const d = _DTR.find(x=>x.id===id) || {}, t = caja.querySelector('.detalle-box-label');
      _fhAbrir('dtr-hoja', '<div id="dtr-cuerpo"></div>', 'dtr-hoja', {tit: t ? t.textContent.trim() : d.k, ico: d.ico, color: d.color});
      const h = document.getElementById('dtr-hoja');
      document.getElementById('dtr-cuerpo').appendChild(caja);
      h._alCerrar = _detrasDevolver;
      if(id==='d-rodaje-box') setTimeout(()=>{ if(window._rodajeEncuadre) window._rodajeEncuadre(); }, 60);
    }
    function _detrasDevolver(){
      const dest = document.getElementById('d-detras-cajas'), c = document.getElementById('dtr-cuerpo'); if(!dest || !c) return;
      [...c.children].forEach(x=>dest.appendChild(x));
    }
    (function(){
      const cajas = document.getElementById('d-detras-cajas'), eq = document.getElementById('d-equipo'); if(!cajas) return;
      let pend = 0; const ya = ()=>{ if(!pend) pend = requestAnimationFrame(()=>{ pend = 0; _detrasPintar(); }); };
      const mo = new MutationObserver(ya);
      mo.observe(cajas, {childList:true, subtree:true, attributes:true, attributeFilter:['style']});
      if(eq) mo.observe(eq, {childList:true, subtree:true});
    })();
    // ── Cabecera: sin «Para ti», el anillo es la nota de TMDB ──
    function _rateTmdb(v){
      const el = document.getElementById('d-rate-tmdb'); if(!el) return;
      el.innerHTML = v ? _npaAnillo(Number(v), 'fi') : '';
    }
    // ── Ficha corta: dirección y 4 datos; «Todo ›» enseña géneros, productoras, dinero y equipo ──
    function alternarFichaTodo(){
      const b = document.getElementById('d-ficha-box'), t = document.getElementById('d-ficha-todo'); if(!b) return;
      const corta = b.classList.toggle('corta');
      if(t){ t.textContent = corta ? 'Todo ›' : 'Menos ‹'; t.setAttribute('aria-expanded', corta ? 'false' : 'true'); }
    }

    // ── «Tu nota» en la fila de botones: con nota, el número; al tocar, la escala del 1 al 10 en una hoja ──
    function _tuNotaPintar(visible, valor){
      const b = document.getElementById('btn-tu-nota'), n = document.getElementById('tn-num'); if(!b || !n) return;
      b.hidden = !visible;
      const v = Number(valor) || 0;
      n.hidden = !v; n.textContent = v ? String(v) : '';
      b.classList.toggle('con-nota', !!v);
      b.setAttribute('aria-label', v ? `Tu nota: ${v} de 10` : 'Poner nota');
    }
    function abrirTuNota(){
      const v = Number((document.getElementById('tn-num')||{}).textContent) || 0;
      _fhAbrir('tn-hoja', `<div class="d-hoja-tit">Tu nota</div><div class="tn-escala" role="radiogroup" aria-label="Tu nota">${Array.from({length:10},(_,i)=>i+1).map(n=>
        `<button type="button" class="d-punto${v===n?' active':''}" role="radio" aria-checked="${v===n}" aria-label="${n} de 10" onclick="guardarPuntuacion(${n});_fhCerrar('tn-hoja')">${n}</button>`).join('')}</div>`, 'tn-hoja');
    }

    // ══ Series: temporada elegida y tarjeta «Seguir» ══
    function _tpInicial(seasons){
      const d = window._verDestino; if(d && seasons.some(x=>x.season_number===d.s)) return d.s;
      const g = window.episodiosVistosGuardado || {};
      const a = seasons.find(x=>(g[x.season_number]||[]).length && (g[x.season_number]||[]).length < x.episode_count);
      return (a || seasons[0]).season_number;
    }
    async function elegirTemporada(n, inicial){
      document.querySelectorAll('#d-temporadas .tp-chip').forEach(c=>{ const on = Number(c.dataset.s)===n; c.classList.toggle('on', on); c.setAttribute('aria-selected', on ? 'true' : 'false'); if(on && !inicial) c.scrollIntoView({block:'nearest', inline:'center', behavior:'smooth'}); });
      document.querySelectorAll('#d-temporadas .tp-panel').forEach(pn=>{ pn.hidden = pn.id !== `tp-panel-${n}`; });
      const link = document.getElementById(`toggle-temp-${n}`);
      if(link && link.dataset.abierto !== '1' && sesionActual) await toggleEpisodiosSeason(n);
      else if(!sesionActual){ const c = document.getElementById(`episodios-temp-${n}`); if(c){ c.style.display = 'block'; } }
    }
    async function _seguirPintar(dest, sub, pct){
      const el = document.getElementById('d-seguir'), p = peliculaActual; if(!el) return;
      if(!dest || !p || p._tipo!=='tv'){ el.hidden = true; el.innerHTML = ''; return; }
      let ep = (window.episodiosCache?.[dest.s]||[]).find(x=>x.episode_number===dest.e);
      if(!ep && window.tvIdActual){ try{ const t = await _tmdbCacheado(`/tv/${window.tvIdActual}/season/${dest.s}&language=es-ES`); ep = (t.episodes||[]).find(x=>x.episode_number===dest.e); }catch(e){} }
      if(peliculaActual!==p || window._verDestino!==dest) return;
      const oculto = typeof _spoilerOn==='function' && _spoilerOn();
      const nombre = ep && ep.name && !/^Episodio \d+$/i.test(ep.name) && !oculto ? ` · ${_escHtml(ep.name)}` : '';
      const linea = [ep && ep.runtime ? `${ep.runtime} min` : '', sub ? _escHtml(sub) : ''].filter(Boolean).join(' · ');
      el.innerHTML = `<button type="button" class="seg-t" onclick="verAhoraFicha()" aria-label="Seguir: temporada ${dest.s}, episodio ${dest.e}">
        <span class="seg-mini${oculto?' tapada':''}">${ep && ep.still_path ? `<img src="https://image.tmdb.org/t/p/w300${ep.still_path}" alt="">` : ''}${pct!=null ? `<i class="seg-barra" style="width:${Math.max(3,Math.min(100,pct))}%"></i>` : ''}</span>
        <span class="seg-txt"><b>T${dest.s} · E${dest.e}${nombre}</b>${linea ? `<small>${linea}</small>` : ''}</span>
        <span class="seg-play" aria-hidden="true"></span></button>`;
      el.hidden = false;
    }
    // Nota de una temporada: la misma escala que «Tu nota», en una hoja
    function abrirNotaTemporada(tv, sn){
      const v = Number((_notasTempLeer()[tv]||{})[sn]) || 0;
      _fhAbrir('tn-hoja', `<div class="d-hoja-tit">Temporada ${sn} · tu nota</div><div class="tn-escala" role="radiogroup" aria-label="Tu nota de la temporada ${sn}">${Array.from({length:10},(_,i)=>i+1).map(n=>
        `<button type="button" class="d-punto${v===n?' active':''}" role="radio" aria-checked="${v===n}" aria-label="${n} de 10" onclick="_notaTempPoner(${tv},${sn},${v===n?0:n})">${n}</button>`).join('')}</div>`, 'tn-hoja');
    }
    function _notaTempPoner(tv, sn, n){
      guardarNotaTemporada(tv, sn, n || '');
      const b = document.getElementById(`tp-tunota-${sn}`);
      if(b){ b.classList.toggle('con', !!n); b.innerHTML = n ? `Tu nota <b>${n}</b>` : 'Tu nota'; }
      _fhCerrar('tn-hoja');
    }
