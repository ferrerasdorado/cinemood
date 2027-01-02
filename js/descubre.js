// CineMood · Descubre, imprescindibles, «¿Qué vemos?» y calendario de estrenos
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    // ══ DESCUBRE: lo popular, lo que es tendencia, lo que hay en cines y en cada plataforma (datos de TMDB) ══
    const DESC_PLATAFORMAS = [['','Todo'],['8','Netflix'],['119','Prime Video'],['337','Disney+'],['1899','Max'],['149','Movistar+'],['350','Apple TV+'],['1773','SkyShowtime'],['63','Filmin']];
    // Logotipos de TMDB de cada plataforma (los mismos que salen en las fichas)
    const DESC_LOGOS = {'8':'/rK1KljqmbvO9HQa1PBFLILWah72.png','119':'/gMZdpavHmxFNnLpMHwVxfqeux2g.png','337':'/5eZ872CghnHFLB1j8grszbrx0dx.png','1899':'/skypuy7SXuugIQeYg0IglmzoKaS.png','149':'/7OEtlOKTmjTXh40eHUES11Oc1i7.png','350':'/v9SnyvYt0U3KGgBH3Sbh3z4yODe.png','1773':'/ube1pVpP3FklRkeyQjlDkkC3tL2.png','63':'/pQ3G3Ts5SWjy3Ds4Y6QZWoZFAKJ.png'};
    // Lo elegido en Descubre: '' (todo), 'mis' (tus plataformas), 'gratis' o el id de una plataforma
    function _descPlatSel(){ try{ return localStorage.getItem(_lsPerfil('descPlataforma')) || ''; }catch(e){ return ''; } }
    function _descMisPlats(){ try{ const l = JSON.parse(localStorage.getItem(_lsPerfil('misPlataformas'))||'[]'); return Array.isArray(l) ? l.filter(id=>DESC_PLATAFORMAS.some(([x])=>x===id && x)) : []; }catch(e){ return []; } }
    // Lo que usan las filas: '' · 'gratis' · '8' · '8|149' (varias)
    function _descPlataforma(){ const s = _descPlatSel(); if(s==='mis'){ const l = _descMisPlats(); return l.length ? l.join('|') : ''; } return s; }
    function _descProvNombre(prov){ if(!prov) return ''; if(prov==='gratis') return 'gratis'; if(prov.includes('|')) return 'tus plataformas'; return (DESC_PLATAFORMAS.find(([id])=>id===prov)||[])[1] || 'la plataforma'; }
    const _descEnProv = prov => !prov ? '' : prov==='gratis' ? 'gratis' : `en ${_descProvNombre(prov)}`;
    function _descProvQ(prov){ if(!prov) return ''; if(prov==='gratis') return '&watch_region=ES&with_watch_monetization_types=free|ads'; return `&watch_region=ES&with_watch_providers=${prov}&with_watch_monetization_types=flatrate`; }
    // Cada fila: título, tipo y la ruta de TMDB para una página concreta.
    // Dos modos: «Para ti» (filas que salen de tu historial y todo ordenado por tu nota) y «Explorar» (el catálogo general).
    // slot: 'a' va antes del Top 10, 'b' entre el Top 10 y los géneros; sin slot, debajo de los géneros.
    function _descFilas(prov, modo){
      const hoy = _hoyISO(), en = _descEnProv(prov), pq = _descProvQ(prov);
      const fecha = t => t==='movie' ? 'primary_release_date' : 'first_air_date';
      const cola = t => en ? ` ${en}` : '';
      const tend = prov ? [
        {k:`p${prov}-pop-m`, t:`Lo más visto${cola()} · Películas`, tipo:'movie', r:pg=>`/discover/movie&language=es-ES${pq}&sort_by=popularity.desc&page=${pg}`},
        {k:`p${prov}-pop-s`, t:`Lo más visto${cola()} · Series`, tipo:'tv', r:pg=>`/discover/tv&language=es-ES${pq}&sort_by=popularity.desc&page=${pg}`},
      ] : [
        {k:'tend-m', t:'Tendencias · Películas', tipo:'movie', r:pg=>`/trending/movie/week&language=es-ES&page=${pg}`},
        {k:'tend-s', t:'Tendencias · Series', tipo:'tv', r:pg=>`/trending/tv/week&language=es-ES&page=${pg}`},
      ];
      const novedades = prov ? [
        {k:`p${prov}-new-m`, t:`Novedades${cola()} · Películas`, tipo:'movie', r:pg=>`/discover/movie&language=es-ES${pq}&sort_by=${fecha('movie')}.desc&${fecha('movie')}.lte=${hoy}&vote_count.gte=10&page=${pg}`},
        {k:`p${prov}-new-s`, t:`Novedades${cola()} · Series`, tipo:'tv', r:pg=>`/discover/tv&language=es-ES${pq}&sort_by=${fecha('tv')}.desc&${fecha('tv')}.lte=${hoy}&vote_count.gte=10&page=${pg}`},
      ] : [];
      const cines = prov ? [] : [
        {k:'cines', t:'En cines', tipo:'movie', r:pg=>`/movie/now_playing&language=es-ES&region=ES&page=${pg}`},
        {k:'prox', t:'Próximamente en cines', tipo:'movie', calendario:true, custom:pg=>_descProximos(pg)},
        {k:'emision', t:'Series en emisión', tipo:'tv', r:pg=>`/discover/tv&language=es-ES&watch_region=ES&with_watch_monetization_types=flatrate&air_date.gte=${hoy}&air_date.lte=${_fechaLocal(new Date(Date.now()+7*864e5))}&first_air_date.gte=${_fechaLocal(new Date(Date.now()-8*365*864e5))}&vote_count.gte=30&without_genres=10763,10764,10767,99&sort_by=popularity.desc&page=${pg}`},
      ];
      const topN = prov ? [
        {k:`p${prov}-top-m`, t:`Mejor nota del público${cola()} · Películas`, tipo:'movie', r:pg=>`/discover/movie&language=es-ES${pq}&sort_by=vote_average.desc&vote_count.gte=500&page=${pg}`},
        {k:`p${prov}-top-s`, t:`Mejor nota del público${cola()} · Series`, tipo:'tv', r:pg=>`/discover/tv&language=es-ES${pq}&sort_by=vote_average.desc&vote_count.gte=300&page=${pg}`},
      ] : [
        {k:'top-m', t:'Mejor nota del público · Películas', tipo:'movie', r:pg=>`/movie/top_rated&language=es-ES&page=${pg}`},
        {k:'top-s', t:'Mejor nota del público · Series', tipo:'tv', r:pg=>`/tv/top_rated&language=es-ES&page=${pg}`},
      ];
      const series = [_descSeriesTiempo(prov)];
      // Tres bloques: «Para ti» (slot a), «Lo que se ve» (Top 10 y slot b) y «Para rebuscar» (el resto)
      if(modo==='parati'){
        // el orden de las filas de «Para ti» y «Para rebuscar» cambia cada día
        const dia = Math.floor(Date.now()/864e5), rotar = a => a.length<2 ? a : a.slice(dia % a.length).concat(a.slice(0, dia % a.length));
        return [
          ..._descEncantariaFilas(prov).map(f=>({...f, slot:'a'})),
          // menos filas seguidas: cada día salen 2 de estas 3 y uno de los dos bloques de «Para rebuscar» (van rotando)
          ...rotar([_descPorqueFila(prov), _descRinconesFila(prov), _descDiferente(prov)].filter(Boolean)).slice(0, 2).map(f=>({...f, slot:'a'})),
          ...[...novedades, ...tend, ...cines].map(f=>({...f, slot:'b'})),
          ...rotar([_descJoyas(prov), series])[0],
        ];
      }
      // «Explorar» es un directorio; las listas se abren desde él. Sin cuenta, debajo va además «Lo que se ve»
      if(modo==='todas') return [...topN, ..._descJoyas(prov), ...series,
        ...(prov ? [] : [{k:'publico-critica', t:'Al público le encantó y la crítica no', tipo:'movie', custom:pg=>_descPublicoVsCritica(pg)}])];
      return sesionActual ? [] : [...tend, ...novedades, ...cines].map(f=>({...f, slot:'b'}));
    }
    // «Hechas para ti»: poco conocidas y con tu nota prevista muy alta
    function _descEncantariaFilas(prov){
      if(!sesionActual) return [];
      return [['movie','Películas'],['tv','Series']].map(([t,l])=>({k:`encanta-${t}-${prov}`, t:`Hechas para ti · ${l}`, tipo:t, custom:pg=>_descEncantaria(prov, t, pg)}));
    }
    function _descJoyas(prov){
      const hoy = _hoyISO(), en = _descEnProv(prov), pq = _descProvQ(prov);
      return [
        {k:`joyas-m-${prov}`, t:`Joyas ocultas${en ? ' '+en : ''} · Películas`, tipo:'movie', r:pg=>`/discover/movie&language=es-ES${pq}&sort_by=vote_average.desc&vote_average.gte=7.4&vote_count.gte=${prov?60:150}&vote_count.lte=1800&primary_release_date.lte=${hoy}&without_genres=99,10770&with_runtime.gte=70&page=${pg}`},
        {k:`joyas-s-${prov}`, t:`Joyas ocultas${en ? ' '+en : ''} · Series`, tipo:'tv', r:pg=>`/discover/tv&language=es-ES${pq}&sort_by=vote_average.desc&vote_average.gte=7.6&vote_count.gte=${prov?40:80}&vote_count.lte=900&first_air_date.lte=${hoy}&without_genres=10763,10764,10767,99,16&page=${pg}`},
      ];
    }
    // Filas con variantes (selector en la cabecera): la elegida se recuerda
    const _descVarLeer = () => { try{ return JSON.parse(localStorage.getItem(_lsPerfil('descVar')) || '{}') || {}; }catch(e){ return {}; } };
    function _descConVariante(base, vars){
      const v = _descVarLeer()[base.vk], el = vars.find(x=>x.v===v) || vars[0];
      return {...base, ...el, k:`${base.k}-${el.v}`, vars, vSel:el.v};
    }
    // Series según el tiempo que piden: miniseries, terminadas (con final) o de capítulos cortos
    function _descSeriesTiempo(prov){
      const pq = _descProvQ(prov), hoy = _hoyISO();
      const q = extra => pg => `/discover/tv&language=es-ES${pq}&${extra}&first_air_date.lte=${hoy}&vote_average.gte=7&vote_count.gte=${prov?40:120}&without_genres=10763,10764,10767,10762,99,16&sort_by=popularity.desc&page=${pg}`;
      return _descConVariante({k:`series-tiempo-${prov}`, vk:'series', t:'Series para tu tiempo', tipo:'tv'}, [
        {v:'mini', l:'Miniseries', r:q('with_type=2')},
        {v:'final', l:'Con final', r:q('with_status=3')},
        {v:'cortas', l:'Capítulos cortos', r:q('with_runtime.lte=30&with_runtime.gte=10')},
      ]);
    }
    // «Algo diferente para ti»: lejos de lo que sueles ver, pero con opciones de gustarte (tres niveles)
    function _descDiferente(prov){
      return _descConVariante({k:`diferente-${prov}`, vk:'diferente', t:'Algo diferente para ti', tipo:'mix'}, [
        {v:'segura', l:'Segura', custom:pg=>_descDiferenteDatos(prov, 'segura', pg)},
        {v:'diferente', l:'Diferente', custom:pg=>_descDiferenteDatos(prov, 'diferente', pg)},
        {v:'loca', l:'Sorpréndeme', custom:pg=>_descDiferenteDatos(prov, 'loca', pg)},
      ]);
    }
    const _DIF_GEN = {movie:[28,12,16,35,80,18,14,36,27,9648,10749,878,53,10752,37,10402], tv:[10759,16,35,80,18,9648,10765,10768,37]};
    const _DIF_IDIOMAS = ['ko','ja','fr','it','de','da','sv','no','fa','tr','pt','zh','hi','pl','is','fi','nl'];
    async function _descDiferenteDatos(prov, nivel, pg){
      const m = await _modeloNotaObtener().catch(()=>null); if(!m || !m.fit) return {lista:[], paginas:1};
      const f = m.fit, peso = g => (f.ef['g'+g]||0)*(_NOTA_W.g||1), visto = k => (f.cuenta[k]||0);
      const pq = _descProvQ(prov), hoy = _hoyISO(), vistos = window.idsVistosSet || new Set();
      const lotes = await Promise.all(['movie','tv'].map(async t=>{
        const gens = _DIF_GEN[t].slice().sort((a,b)=>peso(b)-peso(a));
        const fecha = t==='movie' ? 'primary_release_date' : 'first_air_date', sin = t==='movie' ? '99,10770' : '10763,10764,10767,99,10762';
        let q;
        if(nivel==='segura') q = `with_genres=${gens.slice(0,3).join('|')}&sort_by=vote_average.desc&vote_count.gte=${t==='movie'?800:300}`;
        else if(nivel==='diferente'){
          const poco = gens.filter(g=>visto('g'+g)<=Math.max(2, (m.muestras.length||0)*0.06)).slice(0,5);
          q = `with_genres=${(poco.length ? poco : gens.slice(-4)).join('|')}&without_genres=${sin},${gens.slice(0,2).join(',')}&sort_by=vote_average.desc&vote_count.gte=${t==='movie'?300:120}`;
        } else {
          const idi = _DIF_IDIOMAS.filter(l=>visto('l'+l)<=2), dia = Math.floor(Date.now()/864e5);
          const elegidos = idi.length ? [0,1,2].map(i=>idi[(dia+i*5)%idi.length]) : ['ko','fr','da'];
          q = `with_original_language=${[...new Set(elegidos)].join('|')}&without_genres=${sin},${gens.slice(0,1).join(',')}&sort_by=vote_average.desc&vote_count.gte=${t==='movie'?150:60}`;
        }
        const pags = await Promise.all([1,2].map(n=>_tmdbJson(`/discover/${t}&language=es-ES${pq}&${q}${q.includes('without_genres') ? '' : `&without_genres=${sin}`}&${fecha}.lte=${hoy}&page=${(pg-1)*2+n}`).catch(()=>({}))));
        return pags.flatMap(d=>d.results||[]).map(x=>({...x, _tipo:t, title:x.title||x.name, release_date:x.release_date||x.first_air_date}));
      }));
      const minimo = f.media + (nivel==='segura' ? 0.9 : nivel==='diferente' ? 0.35 : 0);
      const lista = lotes.flat().filter(x=>x.poster_path && !vistos.has(`${x.id}-${x._tipo}`) && !esOculta(x.id, x._tipo))
        .map(x=>({x, v:_notaRapida(x)})).filter(o=>o.v!=null && o.v>=minimo).sort((a,b)=>b.v-a.v).map(o=>o.x);
      const ok = prov && prov!=='gratis' ? await _provVerificar(lista, prov) : lista;
      return {lista: ok, paginas:3};
    }
    // «Porque te encantó…»: recomendaciones de los títulos a los que más nota has puesto (se eligen al entrar)
    async function _descSemillasCargar(){
      const c = window._descSemillas;
      if(!sesionActual){ window._descSemillas = null; return; }
      if(c && c.uid===sesionActual.user.id && c.perfil===perfilActivo && Date.now()-c.t < 30*60e3) return;
      try{
        const { data } = await sb.from('mi_biblioteca').select('tmdb_id,tipo,titulo,puntuacion').eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).eq('visto', true).gte('puntuacion', 8.5).order('puntuacion', {ascending:false}).limit(60);
        const bolsa = barajar((data||[]).filter(x=>x.titulo && (x.tipo==='movie' || x.tipo==='tv')));
        // una película y una serie primero, si las hay; luego el resto
        const orden = [bolsa.find(x=>x.tipo==='movie'), bolsa.find(x=>x.tipo==='tv'), ...bolsa].filter(Boolean);
        const ya = new Set(), sel = orden.filter(x=>!ya.has(`${x.tmdb_id}-${x.tipo}`) && ya.add(`${x.tmdb_id}-${x.tipo}`)).slice(0,3);
        window._descSemillas = {uid:sesionActual.user.id, perfil:perfilActivo, t:Date.now(), l:sel};
      }catch(e){ window._descSemillas = null; }
    }
    function _descPorqueFilas(prov){
      const s = window._descSemillas; if(!s || !s.l) return [];
      return s.l.map(x=>({k:`porque-${x.tipo}-${x.tmdb_id}-${prov}`, t:`Porque te encantó ${x.titulo}`, tipo:x.tipo, custom:pg=>_descPorque(x, prov, pg)}));
    }
    // Una sola fila «Porque te encantó» con un chip por cada título de partida
    function _descPorqueFila(prov){
      const s = window._descSemillas; if(!s || !s.l || !s.l.length) return null;
      return _descConVariante({k:`porque-${prov}`, vk:'porque', t:'Porque te encantó', tipo:'mix'},
        s.l.map(x=>({v:`${x.tipo}${x.tmdb_id}`, l:x.titulo, tipo:x.tipo, custom:pg=>_descPorque(x, prov, pg)})));
    }
    // «Tus rincones»: las filas temáticas de tu ADN (país, director, época…) en una sola fila con chips
    function _descRinconesFila(prov){
      const defs = sesionActual && typeof _mezclasDefs==='function' ? _mezclasDefs() : []; if(!defs.length) return null;
      return _descConVariante({k:`rincones-${prov}`, vk:'rincones', t:'Tus rincones', tipo:'movie'},
        defs.map(d=>({v:d.k, l:d.l || d.t, tipo:'movie', custom:pg=>_descMezcla(d, prov, pg)})));
    }
    async function _descPorque(sem, prov, pg){
      const t = sem.tipo, vistos = window.idsVistosSet || new Set();
      const pags = await Promise.all([1,2].map(n=>_tmdbJson(`/${t}/${sem.tmdb_id}/recommendations&language=es-ES&page=${(pg-1)*2+n}`).catch(()=>({}))));
      const lista = pags.flatMap(d=>d.results||[]).filter(x=>x.poster_path && (x.vote_count||0)>=80 && !vistos.has(`${x.id}-${t}`) && !esOculta(x.id, t))
        .map(x=>({...x, _tipo:t, title:x.title||x.name, release_date:x.release_date||x.first_air_date}))
        .map((x,i)=>({x, i, v:_notaRapida(x)})).sort((a,b)=>((b.v??-1)-(a.v??-1)) || a.i-b.i).map(o=>o.x);
      const ok = prov && prov!=='gratis' ? await _provVerificar(lista, prov) : lista;
      return {lista: ok, paginas: Math.min(2, Math.ceil(((pags[0]||{}).total_pages||1)/2))};
    }
    // Lo ya comprobado (fecha de estreno en España, plataformas de cada título) se guarda un día en este navegador:
    // así no se repiten cientos de peticiones cada vez que se entra en Descubre.
    function _descMemo(clave, ttl){
      let datos = {}; try{ datos = JSON.parse(localStorage.getItem(clave) || '{}') || {}; }catch(e){}
      const ahora = Date.now(); Object.keys(datos).forEach(k=>{ if(!(ahora - (datos[k]?.t||0) < ttl)) delete datos[k]; });
      let t = null;
      const guardar = ()=>{
        try{ localStorage.setItem(clave, JSON.stringify(datos)); }
        catch(e){ try{ const ks = Object.keys(datos).sort((a,b)=>datos[a].t-datos[b].t); ks.slice(0, Math.ceil(ks.length/2)).forEach(k=>delete datos[k]); localStorage.setItem(clave, JSON.stringify(datos)); }catch(e2){} }
      };
      return {
        has: k => k in datos,
        get: k => datos[k]?.v,
        set(k, v){ datos[k] = {t:Date.now(), v}; clearTimeout(t); t = setTimeout(guardar, 1500); },
      };
    }
    // Como mucho unas pocas comprobaciones a la vez, para que no tapen las peticiones de lo que se está viendo
    function _descLimitar(max){
      let activas = 0; const cola = [];
      const siguiente = ()=>{ if(activas>=max || !cola.length) return; activas++; const [fn, ok, ko] = cola.shift(); Promise.resolve().then(fn).then(ok, ko).finally(()=>{ activas--; siguiente(); }); };
      return fn => new Promise((ok, ko)=>{ cola.push([fn, ok, ko]); siguiente(); });
    }
    const _descComprobar = _descLimitar(8);
    // Estreno en España: las listas sin región traen la fecha mundial y no cuadraba entre filas
    const _descFechaESMapa = _descMemo('cm:descFechasES', 24*3600e3);
    async function _descFechasES(lista){
      if(!Array.isArray(lista)) return;
      const hoy = new Date(Date.now()-7*864e5).toISOString().slice(0,10);
      const pend = lista.filter(x=>x._tipo==='movie' && x.release_date && x.release_date>=hoy);
      await Promise.all(pend.map(async x=>{
        if(!_descFechaESMapa.has(x.id)){
          try{
            const d = await _descComprobar(()=>_tmdbJson(`/movie/${x.id}/release_dates`));
            const es = ((d.results||[]).find(r=>r.iso_3166_1==='ES')||{}).release_dates||[];
            const f = (es.filter(r=>r.type===3||r.type===2).sort((a,b)=>a.release_date.localeCompare(b.release_date))[0] || es.find(r=>r.type===4) || {}).release_date;
            _descFechaESMapa.set(x.id, f ? f.slice(0,10) : null);
          }catch(e){ return; }
        }
        const f = _descFechaESMapa.get(x.id); if(f) x.release_date = f;
      }));
    }
    // El buscador por plataforma de TMDB a veces mete títulos que su ficha no tiene en esa plataforma en España (Iron Man en Movistar…).
    // Se comprueba cada uno con su ficha de plataformas; lo que está en casi todas va al final, para que cada plataforma enseñe lo suyo.
    const _provMapa = new Map(), _provGuardado = _descMemo('cm:descPlataformas', 24*3600e3);
    const _PROV_VARIANTE = /\s*(?:Standard with Ads|with Ads|Amazon Channel|Apple TV Channel|Ficción Total|Basic|Premium)\s*$/i;
    async function _provDe(id, tipo){
      const k = `${tipo}-${id}`; if(_provMapa.has(k)) return _provMapa.get(k);
      if(_provGuardado.has(k)){ const g = _provGuardado.get(k); const v = {ids:new Set(g.i||[]), n:g.n||0}; _provMapa.set(k, v); return v; }
      try{
        const d = await _descComprobar(()=>_tmdbJson(`/${tipo}/${id}/watch/providers`));
        const l = (d.results?.ES?.flatrate||[]);
        const v = {ids:new Set(l.map(p=>String(p.provider_id))), n:new Set(l.map(p=>String(p.provider_name||'').replace(_PROV_VARIANTE,'').trim().toLowerCase())).size};
        _provMapa.set(k, v); _provGuardado.set(k, {i:[...v.ids], n:v.n}); return v;
      }catch(e){ return null; }
    }
    async function _provVerificar(lista, prov){
      if(!prov || prov==='gratis' || !Array.isArray(lista) || !lista.length) return lista;
      const datos = new Map(), quiero = String(prov).split('|');
      await Promise.all(lista.map(async x=>{ datos.set(x, await _provDe(x.id, x._tipo || (x.title ? 'movie' : 'tv'))); }));
      const ok = lista.filter(x=>{ const d = datos.get(x); return !d || quiero.some(id=>d.ids.has(id)); });
      return ok.filter(x=>(datos.get(x)?.n||0) < 4).concat(ok.filter(x=>(datos.get(x)?.n||0) >= 4));
    }
    // Limpieza común: fuera los especiales (estreno mundial, making of…) y los títulos que solo están en otro alfabeto.
    // Si TMDB no tiene el título en español se prueba el inglés; si tampoco es latino, no sale
    const _DESC_ESPECIAL = /\b(world premiere|red carpet|making of|behind the scenes|sneak peek|first look|estreno mundial|alfombra roja)\b|\bspecial$/i;
    const _descLatino = t => !/[\u0370-\u03FF\u0400-\u04FF\u0590-\u06FF\u0900-\u0DFF\u0E00-\u0FFF\u1100-\u11FF\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]/.test(t||'');
    const _descTituloEN = _descMemo('cm:descTitulosEN', 7*24*3600e3);
    function _descLimpiaRapida(lista){
      if(!Array.isArray(lista)) return lista;
      return lista.filter(x=>!_DESC_ESPECIAL.test(x.title||'') && !_DESC_ESPECIAL.test(x.original_title||x.original_name||'')).filter(x=>{
        if(_descLatino(x.title)) return true;
        const en = _descTituloEN.get(`${x._tipo}-${x.id}`); if(en){ x.title = en; return true; }
        return false;
      });
    }
    async function _descLimpiar(lista){
      if(!Array.isArray(lista)) return lista;
      const pend = lista.filter(x=>x._tipo && !_descLatino(x.title) && !_descTituloEN.has(`${x._tipo}-${x.id}`));
      await Promise.all(pend.map(async x=>{
        try{ const d = await _descComprobar(()=>_tmdbJson(`/${x._tipo}/${x.id}&language=en-US`)); const t = d.title||d.name||''; _descTituloEN.set(`${x._tipo}-${x.id}`, _descLatino(t) ? t : ''); }catch(e){}
      }));
      return _descLimpiaRapida(lista);
    }
    // Con «alRefinar», la fila sale en cuanto llega la lista de TMDB y las comprobaciones (plataforma, estreno en España)
    // se hacen detrás: al terminar se llama a alRefinar con la lista ya comprobada. Sin él, se espera a tenerlo todo.
    async function _descDatos(fila, pg, alRefinar){
      if(fila.custom){
        const ck = `custom:${fila.k}:${pg}`, cc = window._descCache[ck];
        if(cc && Date.now()-cc.t < 30*60e3) return cc.d;
        const res = await fila.custom(pg); res.lista = await _descLimpiar(res.lista); await _descFechasES(res.lista); window._descCache[ck] = {t:Date.now(), d:res}; return res;
      }
      const ruta = fila.r(pg), c = window._descCache[ruta];
      if(c && Date.now()-c.t < 30*60e3) return c.d;
      const d = await _tmdbJson(ruta);
      const base = (d.results||[]).filter(x=>x.poster_path && !esOculta(x.id, fila.tipo) && !(fila.tipo==='tv' && (x.genre_ids||[]).some(g=>GENEROS_NO_FICCION_TV.has(g))))
        .map(x=>({...x, _tipo:fila.tipo, title:x.title||x.name, release_date:x.release_date||x.first_air_date}));
      const provRuta = (ruta.match(/with_watch_providers=([\d|]+)(?:&|$)/)||[])[1];
      const completo = (async ()=>{
        let lista = await _descLimpiar(base);
        if(provRuta) lista = await _provVerificar(lista, provRuta);
        if(/region=ES/.test(ruta)) lista.forEach(x=>{ if(x._tipo==='movie' && x.release_date) _descFechaESMapa.set(x.id, x.release_date); });
        else await _descFechasES(lista);
        const res = {lista, paginas:d.total_pages||1};
        window._descCache[ruta] = {t:Date.now(), d:res};
        return res;
      })();
      if(!alRefinar) return completo;
      // Si ya estaba casi todo comprobado (guardado de otras visitas), sale ya comprobada
      const pronto = await Promise.race([completo, new Promise(r=>setTimeout(()=>r(null), 120))]);
      if(pronto) return pronto;
      completo.then(alRefinar).catch(()=>{});
      return {lista: _descLimpiaRapida(base.slice()), paginas:d.total_pages||1};
    }
    // «Para ti en Netflix»: lo de esa plataforma que encaja con tus géneros favoritos, ordenado por tu gusto (sin lo que ya has visto)
    const _GEN_A_TV = {28:10759, 12:10759, 878:10765, 14:10765, 10752:10768, 27:9648, 53:80};
    async function _descParaTi(prov, pg){
      const perfil = _cargarPerfilGustoCache(); if(!perfil?.generosPeso) return {lista:[], paginas:1};
      const top = Object.entries(perfil.generosPeso).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([g])=>Number(g));
      const gTv = [...new Set(top.map(g=>_GEN_A_TV[g]||g))];
      const q = (t,g) => `/discover/${t}&language=es-ES${_descProvQ(prov)}&with_genres=${g.join('|')}&sort_by=popularity.desc&vote_average.gte=6.5&vote_count.gte=100&page=${pg}`;
      const [m, t] = await Promise.all([_tmdbJson(q('movie',top)).catch(()=>({})), _tmdbJson(q('tv',gTv)).catch(()=>({}))]);
      const vistos = window.idsVistosSet || new Set();
      const lista = [...(m.results||[]).map(x=>({...x,_tipo:'movie'})), ...(t.results||[]).map(x=>({...x,_tipo:'tv'}))]
        .filter(x=>x.poster_path && !vistos.has(`${x.id}-${x._tipo}`) && !esOculta(x.id, x._tipo))
        .map(x=>({...x, title:x.title||x.name, release_date:x.release_date||x.first_air_date, _g:_puntuarPorGustoEstable({genre_ids:x.genre_ids, release_date:x.release_date||x.first_air_date, vote_average:x.vote_average}, perfil)}))
        .sort((a,b)=>b._g-a._g);
      const ids = new Set((await _provVerificar(lista, prov)).map(x=>x)); // quita lo que no está de verdad en la plataforma (sin reordenar: aquí manda tu gusto)
      return {lista: lista.filter(x=>ids.has(x)), paginas:Math.min(m.total_pages||1, t.total_pages||1)};
    }
    // Explorar por género: tarjetas que abren una rejilla con orden y tipo (y la plataforma elegida, si hay).
    // Tres grupos: géneros, procedencia y colecciones (microgéneros por palabras clave de TMDB: kw se busca por nombre la primera vez).
    const DESC_GEN_CATS = [['gen','Géneros'],['origen','Procedencia'],['col','Colecciones']];
    const DESC_GENEROS = [
      {k:'accion', n:'Acción', c:'#b52c29', movie:'with_genres=28', tv:'with_genres=10759'},
      {k:'comedia', n:'Comedia', c:'#d4861c', movie:'with_genres=35&without_genres=16', tv:'with_genres=35&without_genres=16'},
      {k:'drama', n:'Drama', c:'#6b4fa0', movie:'with_genres=18', tv:'with_genres=18'},
      {k:'terror', n:'Terror', c:'#3a3d3b', movie:'with_genres=27'},
      {k:'thriller', n:'Thriller', c:'#3c4a5c', movie:'with_genres=53', tv:'with_genres=80|9648'},
      {k:'scifi', n:'Ciencia ficción', c:'#1f5f8b', movie:'with_genres=878', tv:'with_genres=10765'},
      {k:'fantasia', n:'Fantasía', c:'#3d6651', movie:'with_genres=14', tv:'with_genres=10765'},
      {k:'crimen', n:'Crimen', c:'#6a4330', movie:'with_genres=80', tv:'with_genres=80'},
      {k:'romance', n:'Romance', c:'#c2456b', movie:'with_genres=10749'},
      {k:'animacion', n:'Animación', c:'#e0703a', movie:'with_genres=16', tv:'with_genres=16'},
      {k:'docu', n:'Documentales', c:'#4f7a3a', movie:'with_genres=99', tv:'with_genres=99'},
      {k:'belicas', n:'Bélicas', c:'#5c5a3a', movie:'with_genres=10752', tv:'with_genres=10768'},
      {k:'western', n:'Western', c:'#9a6a34', movie:'with_genres=37', tv:'with_genres=37'},
      {k:'espanol', cat:'origen', n:'Cine español', c:'#c4302b', movie:'with_origin_country=ES&with_original_language=es', tv:'with_origin_country=ES&with_original_language=es'},
      {k:'latino', cat:'origen', n:'Latinoamérica', c:'#b8652b', movie:'with_origin_country=MX|AR|CO|CL|PE|UY&with_original_language=es', tv:'with_origin_country=MX|AR|CO|CL|PE|UY&with_original_language=es'},
      {k:'corea', cat:'origen', n:'Coreanas', c:'#2f4f8f', movie:'with_original_language=ko', tv:'with_original_language=ko&with_genres=18'},
      {k:'anime', cat:'origen', n:'Anime', c:'#d4497f', movie:'with_genres=16&with_original_language=ja', tv:'with_genres=16&with_original_language=ja'},
      {k:'japon', cat:'origen', n:'Japonesas', c:'#9b2d3a', movie:'with_original_language=ja&without_genres=16', tv:'with_original_language=ja&without_genres=16'},
      {k:'francia', cat:'origen', n:'Francesas', c:'#33508a', movie:'with_original_language=fr', tv:'with_original_language=fr'},
      {k:'reinounido', cat:'origen', n:'Británicas', c:'#4a3f6b', movie:'with_origin_country=GB', tv:'with_origin_country=GB'},
      {k:'nordico', cat:'origen', n:'Nórdicas', c:'#3b6b78', movie:'with_original_language=da|sv|no|fi|is', tv:'with_original_language=da|sv|no|fi|is'},
      {k:'italia', cat:'origen', n:'Italianas', c:'#3f7a4a', movie:'with_original_language=it', tv:'with_original_language=it'},
      {k:'familia', cat:'col', n:'En familia', c:'#3a8fb7', movie:'with_genres=10751', tv:'with_genres=10751'},
      {k:'clasicos', cat:'col', n:'Clásicos', c:'#6b5b4a', movie:'primary_release_date.lte=1979-12-31', clasico:true},
      {k:'giros', cat:'col', n:'Con giros inesperados', c:'#4b3a6b', kw:['twist ending','plot twist','surprise ending'], tipos:['movie','tv']},
      {k:'pensar', cat:'col', n:'Ciencia ficción que hace pensar', c:'#1f4f7b', kw:['philosophy','existentialism','artificial intelligence (a.i.)'], movie:'with_genres=878', tv:'with_genres=10765'},
      {k:'tiempo', cat:'col', n:'Viajes en el tiempo', c:'#28607a', kw:['time travel'], tipos:['movie','tv']},
      {k:'paralelos', cat:'col', n:'Universos paralelos', c:'#3f3a7a', kw:['parallel world','multiverse'], tipos:['movie','tv']},
      {k:'distopia', cat:'col', n:'Distopías', c:'#5a4a3a', kw:['dystopia'], tipos:['movie','tv']},
      {k:'atracos', cat:'col', n:'Grandes atracos', c:'#7a5a1f', kw:['heist'], tipos:['movie','tv']},
      {k:'venganza', cat:'col', n:'Historias de venganza', c:'#7a1f2b', kw:['revenge'], tipos:['movie','tv']},
      {k:'espias', cat:'col', n:'Espionaje', c:'#2f3f4f', kw:['spy','espionage'], tipos:['movie','tv']},
      {k:'superviv', cat:'col', n:'Supervivencia extrema', c:'#4a5f2f', kw:['survival'], tipos:['movie','tv']},
      {k:'pueblo', cat:'col', n:'Misterios de pueblo', c:'#3a4a3f', kw:['small town'], movie:'with_genres=9648|53', tv:'with_genres=9648|80'},
      {k:'habitacion', cat:'col', n:'En un solo lugar', c:'#4f3a2f', kw:['single location'], tipos:['movie']},
      {k:'sinresolver', cat:'col', n:'Crímenes reales', c:'#3f2f2f', kw:['true crime','unsolved murder'], tipos:['movie','tv']},
      {k:'falsodocu', cat:'col', n:'Falsos documentales', c:'#5f5a3a', kw:['mockumentary'], tipos:['movie','tv']},
      {k:'comedianegra', cat:'col', n:'Comedias negras', c:'#2f2f3f', kw:['dark comedy','black comedy'], tipos:['movie','tv']},
      {k:'psicologico', cat:'col', n:'Terror psicológico', c:'#3a2f3f', kw:['psychological horror'], tipos:['movie','tv']},
      {k:'finalabierto', cat:'col', n:'Finales abiertos', c:'#2f4a4f', kw:['open ended','no ending'], tipos:['movie']},
      {k:'miniseries', cat:'col', n:'Miniseries para un fin de semana', c:'#5a3f2f', tv:'with_type=2'},
    ];
    const _descGenCat = () => { try{ return localStorage.getItem(_lsPerfil('descGenCat')) || 'gen'; }catch(e){ return 'gen'; } };
    function descGenCat(c){
      try{ localStorage.setItem(_lsPerfil('descGenCat'), c); }catch(e){}
      _descPintarGeneros(_descPlataforma()); _descImagenesGeneros(_descPlataforma());
    }
    function _descPintarGeneros(prov){
      const en = _descEnProv(prov), cat = _descGenCat();
      document.getElementById('desc-generos').innerHTML = `<div class="desc-fila-cab"><h3>Explora por género${en ? `<span class="desc-tipo">${_escHtml(en.replace(/^./, c=>c.toUpperCase()))}</span>` : ''}<span class="desc-seg">${DESC_GEN_CATS.map(([k,l])=>`<button type="button" class="${k===cat?'on':''}" onclick="descGenCat('${k}')">${l}</button>`).join('')}</span></h3></div>
        <div class="desc-gen-scroll">${DESC_GENEROS.filter(g=>(g.cat||'gen')===cat).map(g=>`<button type="button" class="desc-gen" data-g="${g.k}" style="--c:${g.c}" onclick="descAbrirGenero('${g.k}')"><span class="desc-gen-n">${g.n}</span></button>`).join('')}</div>`;
    }
    // Palabras clave de TMDB de cada colección: se buscan por nombre una vez y se guardan un mes
    async function _descKw(g){
      if(!g.kw) return '';
      let mapa = {}; try{ mapa = JSON.parse(localStorage.getItem('cm:descKw')||'{}') || {}; }catch(e){}
      const ids = await Promise.all(g.kw.map(async n=>{
        const c = mapa[n]; if(c && Date.now()-c.t < 30*864e5) return c.id;
        try{
          const d = await _tmdbJson(`/search/keyword&query=${encodeURIComponent(n)}&page=1`);
          const x = (d.results||[]).find(r=>String(r.name).toLowerCase()===n.toLowerCase()); const id = x ? x.id : null;
          mapa[n] = {t:Date.now(), id}; return id;
        }catch(e){ return c ? c.id : null; }
      }));
      try{ localStorage.setItem('cm:descKw', JSON.stringify(mapa)); }catch(e){}
      const ok = ids.filter(Boolean); return ok.length ? `with_keywords=${ok.join('|')}` : '';
    }
    // La consulta de una tarjeta para un tipo: sus filtros de género y, si es una colección, sus palabras clave
    async function _descGenQ(g, tipo){
      const tieneTipo = g[tipo]!==undefined || (g.tipos||[]).includes(tipo); if(!tieneTipo) return null;
      const kw = await _descKw(g); if(g.kw && !kw) return null;
      return [g[tipo]||'', kw].filter(Boolean).join('&');
    }
    const _descGenTipos = g => ['movie','tv'].filter(t=>g[t]!==undefined || (g.tipos||[]).includes(t));
    // Fondo de cada tarjeta de género: la imagen del título más popular de ese género (y de la plataforma elegida)
    async function _descImagenesGeneros(prov, catForzada){
      const provQ = _descProvQ(prov), cat = catForzada || _descGenCat();
      const turno = (window._genTurno = (window._genTurno||0)+1), usadas = new Set();
      await _fetchEnLotes(DESC_GENEROS.filter(g=>(g.cat||'gen')===cat), async g=>{
        const tipo = _descGenTipos(g)[0];
        try{
          const q = await _descGenQ(g, tipo); if(q===null) return;
          const r = await _descDatos({k:`genimg-${g.k}-${prov}`, tipo, r:()=>`/discover/${tipo}&language=es-ES${provQ}${q ? '&'+q : ''}&sort_by=popularity.desc&vote_count.gte=${g.clasico?1000:g.kw?60:200}&page=1`}, 1);
          if(turno!==window._genTurno) return;
          const x = r.lista.find(y=>y.backdrop_path && !usadas.has(y.id)) || r.lista.find(y=>y.backdrop_path); if(!x) return;
          usadas.add(x.id);
          document.querySelectorAll(`.desc-gen[data-g="${g.k}"]`).forEach(b=>{ b.style.setProperty('--img', `url('https://image.tmdb.org/t/p/w300${x.backdrop_path}')`); b.classList.add('con-img'); });
        }catch(e){}
      }, 6);
    }
    // Época y nota mínima de las rejillas (se reinician al abrir otra)
    const DESC_EPOCAS = [['','Cualquier época'],['a80','Antes de 1980',null,'1979-12-31'],['80','1980 – 1999','1980-01-01','1999-12-31'],['00','2000 – 2014','2000-01-01','2014-12-31'],['15','De 2015 a hoy','2015-01-01',null]];
    function _descPasaFiltro(p){
      const e = DESC_EPOCAS.find(x=>x[0]===window._descF.ep), f = p.release_date || '';
      if(e && e[0]){ if(!f) return false; if(e[2] && f<e[2]) return false; if(e[3] && f>e[3]) return false; }
      if(window._descF.nota && !((p.vote_average||0) >= Number(window._descF.nota))) return false;
      return true;
    }
    function _descPintarFiltros(){
      const el = document.getElementById('desc-todo-filtros'); if(!el) return;
      const F = window._descF;
      el.innerHTML = `<select onchange="descCambiarFiltro('ep',this.value)" aria-label="Época">${DESC_EPOCAS.map(([v,l])=>`<option value="${v}"${v===F.ep?' selected':''}>${l}</option>`).join('')}</select>
        <select onchange="descCambiarFiltro('nota',this.value)" aria-label="Nota mínima">${[['','Cualquier nota'],['6','★ 6 o más'],['7','★ 7 o más'],['8','★ 8 o más']].map(([v,l])=>`<option value="${v}"${v===F.nota?' selected':''}>${l}</option>`).join('')}</select>
        <button type="button" class="desc-dado" onclick="descDado()" title="Elegir uno al azar" aria-label="Elegir uno al azar"><svg viewBox="0 0 24 24"><path d="M3 7h3.5l10 10H20M3 17h3.5l3.2-3.2M14.5 7H20"/><path d="M17.5 4.2L20.5 7l-3 2.8M17.5 14.2l3 2.8-3 2.8"/></svg></button>`;
    }
    function descCambiarFiltro(campo, v){
      window._descF[campo] = v;
      const a = window._descTodoArgs; if(!a) return;
      if(a.f.genero) descAbrirGenero(a.f.genero.k, a.f.genero.tipo, a.f.genero.orden);
      else _descTodoIniciar(a.f, a.titulo, a.ctl);
    }
    // Ruleta de Sorpréndeme, pero con lo que estás viendo en la rejilla (ya filtrado)
    async function descDado(){
      const d = window._descTodo; if(!d) return;
      if(d.lista.length<10 && d.pg<Math.min(d.paginas,20)) await _descTodoMas();
      const pool = (d.lista||[]).filter(p=>p.poster_path);
      if(pool.length<2){ _avisoDeshacer('No hay suficientes títulos para elegir al azar', null); return; }
      lanzarRuleta(pool);
    }
    async function descAbrirGenero(k, tipo, orden){
      const g = DESC_GENEROS.find(x=>x.k===k) || (window._descExtra||{})[k]; if(!g) return;
      if(window._descFKey!==k){ window._descF = {ep:'', nota:''}; window._descFKey = k; }
      const tipos = _descGenTipos(g);
      tipo = tipo && tipos.includes(tipo) ? tipo : tipos[0];
      orden = orden || (g.clasico ? 'nota' : 'pop');
      const prov = _descPlataforma(), hoy = _hoyISO(), fecha = tipo==='movie' ? 'primary_release_date' : 'first_air_date';
      const provQ = _descProvQ(prov);
      const sort = {pop:'popularity.desc', nota:'vote_average.desc', nuevas:`${fecha}.desc`}[orden];
      const F = window._descF, ep = DESC_EPOCAS.find(x=>x[0]===F.ep) || DESC_EPOCAS[0];
      const gq = await _descGenQ(g, tipo);
      if(gq===null){ _aviso('No se ha podido cargar esta colección. Inténtalo más tarde.', true); return; }
      const votos = Math.max(F.nota ? 100 : 0, orden==='nota' ? (g.clasico ? 1000 : g.kw ? 150 : 300) : g.clasico ? 300 : orden==='nuevas' ? 20 : g.kw ? 30 : 50); // en clásicos, solo títulos conocidos
      // un mismo filtro dos veces hace que TMDB rechace la petición: la fecha límite se calcula una sola vez
      const tope = gq.includes(`${fecha}.lte`) ? '' : (ep[3] && ep[3]<hoy ? ep[3] : hoy);
      const extra = `${tope ? `&${fecha}.lte=${tope}` : ''}${ep[2] ? `&${fecha}.gte=${ep[2]}` : ''}${F.nota ? `&vote_average.gte=${F.nota}` : ''}`;
      const f = {k:`gen-${k}-${tipo}-${orden}-${prov}-${F.ep}-${F.nota}`, tipo, t:g.n, genero:{k, tipo, orden}, r:pg=>`/discover/${tipo}&language=es-ES${provQ}${gq ? '&'+gq : ''}&sort_by=${sort}&vote_count.gte=${votos}${extra}&page=${pg}`};
      const en = _descEnProv(prov);
      const ctl = `${tipos.length>1 ? `<div class="fm-tipos">${[['movie','Películas'],['tv','Series']].map(([t,l])=>`<button type="button" class="fm-tipo${t===tipo?' activo':''}" onclick="descAbrirGenero('${k}','${t}','${orden}')">${l}</button>`).join('')}</div>` : '<span></span>'}
        <select onchange="descAbrirGenero('${k}','${tipo}',this.value)" aria-label="Ordenar">${[['pop','Popularidad'],['nota','Nota del público'],['nuevas','Más recientes']].map(([o,l])=>`<option value="${o}"${o===orden?' selected':''}>${l}</option>`).join('')}</select>`;
      _descTodoIniciar(f, `${g.n}${en ? ` ${en}` : ''}`, ctl);
    }
    // ══ LAS 100 IMPRESCINDIBLES: lo mejor valorado de la historia (TMDB) y cuántas te faltan ══
    async function abrirImprescindibles(tipo){
      irA('p-imprescindibles');
      window._imp = window._imp || {tipo:'movie', falta:false, orden:'rank'};
      if(tipo) window._imp.tipo = tipo;
      const t = window._imp.tipo;
      document.getElementById('imp-tipos').innerHTML = [['movie','Películas'],['tv','Series']].map(([k,l])=>`<button type="button" class="fm-tipo${k===t?' activo':''}" onclick="abrirImprescindibles('${k}')">${l}</button>`).join('');
      document.getElementById('imp-lista').innerHTML = '<p class="rk-ayuda">Cargando…</p>';
      window._impCache = window._impCache || {};
      if(!window._impCache[t]){
        const pags = await Promise.all([1,2,3,4,5,6].map(n=>_tmdbJson(`/${t}/top_rated&language=es-ES&page=${n}`).catch(()=>({}))));
        const ya = new Set();
        // fuera animación japonesa repetida, documentales y especiales de TV: la lista es de cine y series «de toda la vida»
        window._impCache[t] = pags.flatMap(d=>d.results||[]).filter(x=>x.poster_path && (x.vote_count||0)>=(t==='movie'?3000:800) && !(x.genre_ids||[]).some(g=>[99,10767,10764,10763].includes(g)) && !ya.has(x.id) && ya.add(x.id))
          .slice(0,100).map((x,i)=>({...x, _tipo:t, title:x.title||x.name, release_date:x.release_date||x.first_air_date, _rank:i+1}));
      }
      if(window._imp.tipo!==t) return;
      if(sesionActual && !(window.idsVistosSet && window.idsVistosSet.size)){ try{ await refrescarIdsVistos(); }catch(e){} }
      await _descCargarPendientes();
      _impPintar();
    }
    function impCambiar(k, v){ window._imp[k] = v; _impPintar(); }
    function _impPintar(){
      const t = window._imp.tipo, todos = (window._impCache||{})[t] || [], vistos = window.idsVistosSet || new Set();
      const visto = x => vistos.has(`${x.id}-${t}`), nV = todos.filter(visto).length, total = todos.length;
      const pct = total ? Math.round(nV/total*100) : 0;
      const sub = document.getElementById('imp-entrada-sub'); if(sub && t==='movie' && sesionActual) sub.textContent = `Has visto ${nV} de las ${total} mejores películas`;
      document.getElementById('imp-progreso').innerHTML = `<div class="saga-progreso"><div class="saga-prog-t"><b>Has visto ${nV} de ${total}</b> · ${nV===total ? '¡todas!' : `te faltan ${total-nV}`}</div><div class="lg-barra"><div style="width:${pct}%"></div></div>
        <div class="saga-prog-m">${pct>=80 ? 'Nivel leyenda' : pct>=50 ? 'Cinéfilo de verdad' : pct>=25 ? 'Vas por buen camino' : 'Te queda mucho por disfrutar'} · las ${total} ${t==='tv'?'series':'películas'} mejor valoradas en TMDB con muchos votos</div></div>`;
      document.getElementById('imp-ctl').innerHTML = `<div class="fm-tipos">${[[false,'Todas'],[true,'Solo las que me faltan']].map(([v,l])=>`<button type="button" class="fm-tipo${window._imp.falta===v?' activo':''}" onclick="impCambiar('falta',${v})">${l}</button>`).join('')}</div>
        <select onchange="impCambiar('orden',this.value)" aria-label="Ordenar"><option value="rank"${window._imp.orden==='rank'?' selected':''}>Por puesto</option><option value="gusto"${window._imp.orden==='gusto'?' selected':''}>Según mi gusto</option><option value="anio"${window._imp.orden==='anio'?' selected':''}>Por año</option></select>`;
      let l = todos.filter(x=>!window._imp.falta || !visto(x));
      const perfil = _cargarPerfilGustoCache();
      if(window._imp.orden==='gusto' && perfil) l = l.slice().sort((a,b)=>_puntuarPorGustoEstable(b,perfil)-_puntuarPorGustoEstable(a,perfil));
      else if(window._imp.orden==='anio') l = l.slice().sort((a,b)=>(a.release_date||'').localeCompare(b.release_date||''));
      window._impLista = l;
      document.getElementById('imp-lista').innerHTML = l.length ? l.map((x,i)=>`<div class="saga-fila${visto(x)?' visto':''}" onclick="abrirDetalle(_impLista[${i}])" ${_lp({id:x.id,tipo:t,t:x.title,poster:x.poster_path,f:x.release_date})}>
          <span class="saga-n">${x._rank}</span><img loading="lazy" src="https://image.tmdb.org/t/p/w154${x.poster_path}" alt="">
          <div class="fm-info"><div class="fm-t">${_escHtml(x.title)}</div><div class="fm-m">${(x.release_date||'').slice(0,4)} · ★ ${(x.vote_average||0).toFixed(1)}</div></div>
          ${visto(x) ? '<span class="saga-e v"><svg viewBox="0 0 24 24"><path d="M5 12l5 5L19 7"/></svg> Vista</span>' : `<button type="button" class="imp-marcar" onclick="event.stopPropagation();impMarcar(${i},this)" aria-label="Marcar como vista"><svg viewBox="0 0 24 24"><path d="M5 12l5 5L19 7"/></svg></button>`}</div>`).join('') : `<div class="pq-fin"><div class="pq-fin-e"><svg viewBox="0 0 24 24"><path d="M8 3h8v4a4 4 0 0 1-8 0V3Z"/><path d="M8 4H4v2a4 4 0 0 0 4 4"/><path d="M16 4h4v2a4 4 0 0 1-4 4"/><path d="M12 11v4"/><path d="M8 19h8"/><path d="M10 15h4v4h-4z"/></svg></div><div class="pq-fin-t">¡Las has visto todas!</div></div>`;
    }
    async function impMarcar(i, btn){
      const x = (window._impLista||[])[i]; if(!x) return;
      btn.disabled = true;
      if(await _lpGuardar({id:x.id, tipo:x._tipo, t:x.title, poster:x.poster_path, f:x.release_date}, {visto:true}, `«${x.title}» marcada como vista`)) _impPintar();
      else btn.disabled = false;
    }
    // ══ DESCUBRIMIENTO RÁPIDO (antes «¿Qué vemos?»): baraja de recomendaciones; → «Para ver», ← «No me interesa», ↑ ficha ══
    async function abrirQueVemos(){
      if(!sesionActual){ mostrarCuenta(); return; }
      irA('p-quevemos');
      window._qv = window._qv || {tipo:'todo', mazo:[], vistos:new Set(), anadidas:0, cargando:null};
      _qvPintarTipos();
      if(window._qv.mazo.length<3) await _qvCargar();
      _qvPintar();
    }
    function _qvPintarTipos(){
      const t = window._qv.tipo, prov = _descPlataforma(), n = _descProvNombre(prov);
      document.getElementById('qv-tipos').innerHTML = [['todo','Todo'],['movie','Películas'],['tv','Series']].map(([k,l])=>`<button type="button" class="fm-tipo${k===t?' activo':''}" onclick="qvTipo('${k}')">${l}</button>`).join('') + (prov ? `<span class="qv-prov">${_escHtml(_descEnProv(prov))}</span>` : '');
      document.getElementById('qv-cont').textContent = window._qv.anadidas ? `＋ ${window._qv.anadidas} a Mi lista` : '';
      const ex = document.getElementById('qv-exp');
      if(ex && typeof EXPERIENCIAS!=='undefined') ex.innerHTML = [['','Cualquiera'], ...EXPERIENCIAS].map(([k,l])=>`<button type="button" class="qv-exp-b${(window._qv.exp||'')===k?' activo':''}" onclick="qvExperiencia('${k}')">${l}</button>`).join('');
      const a = ex && ex.querySelector('.activo'); if(a && window._qv.exp) ex.scrollLeft = Math.max(0, a.offsetLeft - ex.offsetLeft - 20);
    }
    async function qvExperiencia(k){ window._qv.exp = k || null; window._qv.mazo = []; window._qv.pagExp = 0; _qvPintarTipos(); document.getElementById('qv-mesa').innerHTML = '<p class="rk-ayuda">Barajando…</p>'; await _qvCargar(); _qvPintar(); }
    // Con una experiencia elegida: lo bien valorado que encaja con ella (y con tu plataforma, si tienes una elegida)
    async function _qvCandidatosExperiencia(q, prov, tipos){
      q.pagExp = (q.pagExp||0) + 1;
      const etq = (EXPERIENCIAS.find(e=>e[0]===q.exp)||[])[1] || '';
      const res = await Promise.all(tipos.map(t=>{
        const a = ANIMOS[t][q.exp]; if(!a) return [];
        const campo = t==='movie' ? 'primary_release_date' : 'first_air_date';
        const sin = [...new Set([...a.sin, 16, ...(t==='tv' ? TV_FUERA : [10770])])];
        const url = `/discover/${t}&language=es-ES&sort_by=popularity.desc&vote_count.gte=${prov?60:200}&vote_average.gte=${Math.max(6.5, a.voto||0)}&with_genres=${a.con.join('|')}&without_genres=${sin.join(',')}`
          + (a.desde ? `&${campo}.gte=${a.desde}-01-01&${campo}.lte=${a.hasta}-12-31` : '') + (prov ? _descProvQ(prov) : '')
          + `&page=${q.pagExp + Math.floor(Math.random()*3)}`;
        return _tmdbJson(url).then(d=>(d.results||[]).map(x=>({...x, _tipo:t, title:x.title||x.name, release_date:x.release_date||x.first_air_date, _motivo:etq}))).catch(()=>[]);
      }));
      return res.flat();
    }
    async function qvTipo(t){ window._qv.tipo = t; window._qv.mazo = []; _qvPintarTipos(); document.getElementById('qv-mesa').innerHTML = '<p class="rk-ayuda">Barajando…</p>'; await _qvCargar(); _qvPintar(); }
    // Recomendaciones según lo que te gustó; si en Descubre tienes una plataforma elegida, solo de esa plataforma
    function _qvCargar(){
      const q = window._qv; if(q.cargando) return q.cargando;
      q.cargando = (async ()=>{
        const prov = _descPlataforma(), tipos = q.tipo==='todo' ? ['movie','tv'] : [q.tipo];
        await _descCargarPendientes();
        let cands = [];
        if(q.exp) cands = await _qvCandidatosExperiencia(q, prov, tipos);
        else if(prov){
          q.pag = (q.pag||0)+1;
          try{ cands = (await _descParaTi(prov, q.pag)).lista.map(x=>({...x, _motivo:'Encaja con tu gusto'})); }catch(e){}
          if(!cands.length){ // sin perfil de gusto todavía: lo más visto en esa plataforma
            const n = _descEnProv(prov);
            const res = await Promise.all(tipos.map(t=>_tmdbJson(`/discover/${t}&language=es-ES${_descProvQ(prov)}&sort_by=popularity.desc&page=${q.pag}`).then(d=>(d.results||[]).map(x=>({...x, _tipo:t, title:x.title||x.name, release_date:x.release_date||x.first_air_date, _motivo:`Popular ${n}`}))).catch(()=>[])));
            cands = res.flat();
          }
        } else {
          const res = await Promise.all(tipos.map(t=>_candidatosParaTi(t, {nSemillas:6, maxPorSemilla:4, conHistorial:false}).catch(()=>[])));
          cands = res.flat().map(x=>({...x, _motivo:x._porque ? `Porque te gustó ${x._porque}` : ''}));
          if(cands.length<8){ try{ const d = await _tmdbJson(`/trending/${q.tipo==='todo'?'all':q.tipo}/week&language=es-ES&page=${Math.ceil(Math.random()*3)}`); cands.push(...(d.results||[]).filter(x=>['movie','tv'].includes(x.media_type||q.tipo)).map(x=>({...x, _tipo:x.media_type||q.tipo, title:x.title||x.name, release_date:x.release_date||x.first_air_date, _motivo:'Tendencia esta semana'}))); }catch(e){} }
        }
        const vistos = window.idsVistosSet || new Set(), pend = window._descPend || new Set();
        const nuevas = barajar(cands).filter(x=>x.poster_path && tipos.includes(x._tipo) && !vistos.has(`${x.id}-${x._tipo}`) && !pend.has(`${x.id}-${x._tipo}`) && !esOculta(x.id, x._tipo) && !q.vistos.has(`${x.id}-${x._tipo}`) && !q.mazo.some(y=>y.id===x.id));
        // con tu nota: fuera lo que le pondrías menos de un 7 y primero lo que más te gustaría (con algo de azar)
        const m = window._modeloNota, conNota = m && m.fit ? nuevas.map(x=>({x, v:_notaRapida(x), r:Math.random()*0.8})).filter(o=>o.v==null || o.v>=7).sort((a,b)=>((b.v??7)+b.r)-((a.v??7)+a.r)).map(o=>o.x) : nuevas;
        q.mazo.push(...conNota);
        q.cargando = null;
      })();
      return q.cargando;
    }
    function _qvTarjeta(x, arriba){
      return `<div class="qv-carta${arriba?' arriba':''}" ${arriba?'id="qv-arriba"':''}>
        <img src="https://image.tmdb.org/t/p/w500${x.poster_path}" alt="" draggable="false">
        <span class="qv-sello si">MI LISTA</span><span class="qv-sello no">HOY NO</span>
        <div class="qv-info"><div class="qv-t">${_escHtml(x.title)}</div><div class="qv-m">${_descFecha(x)} · ${x._tipo==='tv'?'Serie':'Película'}${x.vote_average ? ` · ★ ${_notaFmt(x.vote_average)}` : ''}${_notaRapida(x)!=null ? ` · <b class="qv-para">${_notaFmt(_notaRapida(x))} para ti</b>` : ''}</div>${x._motivo ? `<div class="qv-motivo">${_escHtml(x._motivo)}</div>` : ''}</div></div>`;
    }
    function _qvPintar(){
      const q = window._qv, mesa = document.getElementById('qv-mesa');
      if(!q.mazo.length){ mesa.innerHTML = '<div class="pq-fin"><div class="pq-fin-e"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg></div><div class="pq-fin-t">No quedan más por ahora</div><p class="rk-ayuda">Vuelve más tarde o cambia de tipo o de plataforma en Descubre.</p></div>'; return; }
      mesa.innerHTML = (q.mazo[1] ? _qvTarjeta(q.mazo[1], false) : '') + _qvTarjeta(q.mazo[0], true);
      const sig = q.mazo[2]; if(sig){ const im = new Image(); im.src = `https://image.tmdb.org/t/p/w500${sig.poster_path}`; }
      _qvArrastre(document.getElementById('qv-arriba'));
      if(q.mazo.length<6) _qvCargar();
    }
    function _qvArrastre(c){
      if(!c) return;
      let x0=0, y0=0, dx=0, dy=0, activo=false;
      c.addEventListener('pointerdown', e=>{ activo = true; x0 = e.clientX; y0 = e.clientY; c.setPointerCapture(e.pointerId); c.style.transition = 'none'; });
      c.addEventListener('pointermove', e=>{ if(!activo) return; dx = e.clientX-x0; dy = e.clientY-y0; c.style.transform = `translate(${dx}px,${dy}px) rotate(${dx/18}deg)`; c.classList.toggle('a-si', dx>40); c.classList.toggle('a-no', dx<-40); });
      const fin = ()=>{ if(!activo) return; activo = false; c.style.transition = '';
        if(dx>110) qvAccion('si'); else if(dx<-110) qvAccion('pasar'); else if(dy<-120 && Math.abs(dx)<80){ c.style.transform = ''; qvAccion('ficha'); }
        else{ c.style.transform = ''; c.classList.remove('a-si','a-no'); }
        dx = dy = 0; };
      c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
    }
    async function qvAccion(a){
      const q = window._qv, x = q && q.mazo[0]; if(!x) return;
      if(a==='ficha'){ abrirDetalle({...x}); return; }
      const c = document.getElementById('qv-arriba');
      if(c){ c.style.transition = 'transform 0.3s ease, opacity 0.3s ease'; c.style.transform = `translate(${a==='si'?'':'-'}140%, -20px) rotate(${a==='si'?'':'-'}24deg)`; c.style.opacity = '0'; }
      q.mazo.shift(); q.vistos.add(`${x.id}-${x._tipo}`);
      setTimeout(_qvPintar, 260);
      if(a==='pasar') return; // hoy no: no se guarda nada, puede volver a salir otro día
      if(a==='no'){ ocultarTitulo({id:x.id, tipo:x._tipo, t:x.title, poster:x.poster_path, f:x.release_date, g:x.genre_ids||[]}); return; }
      if(await _lpGuardar({id:x.id, tipo:x._tipo, t:x.title, poster:x.poster_path, f:x.release_date}, {pendiente:true}, `＋ «${x.title}» a Mi lista`)){
        q.anadidas++; (window._descPend = window._descPend || new Set()).add(`${x.id}-${x._tipo}`); _qvPintarTipos();
      }
    }
    // ══ CALENDARIO DE ESTRENOS EN CINES (España), mes a mes ══
    const CAL_MODOS = [['cines','Cines'],['casa','En casa'],['series','Series']];
    // «Mis series» (capítulos de lo que sigues) solo con sesión
    function _calModos(){ return sesionActual ? [['mis','Mis series'], ...CAL_MODOS] : CAL_MODOS; }
    async function abrirCalendario(modo){
      irA('p-calendario');
      const h = new Date(); window._cal = window._cal || {y:h.getFullYear(), m:h.getMonth(), sel:null, modo:'cines'};
      if(modo) window._cal.modo = modo;
      _calPintarModos(); _calPintar();
    }
    function _calPintarModos(){
      const m = window._cal.modo;
      document.getElementById('cal-modos').innerHTML = _calModos().map(([k,l])=>`<button type="button" class="fm-tipo${k===m?' activo':''}" onclick="calModo('${k}')">${l}</button>`).join('');
    }
    function calModo(k){ window._cal.modo = k; window._cal.sel = null; _calPintarModos(); _calPintar(); }
    function calMover(n){ const c = window._cal; c.m += n; if(c.m<0){ c.m = 11; c.y--; } if(c.m>11){ c.m = 0; c.y++; } c.sel = null; _calPintar(); }
    async function _calPintar(){
      const c = window._cal, turno = (window._calTurno = (window._calTurno||0)+1);
      const ini = new Date(c.y, c.m, 1), dias = new Date(c.y, c.m+1, 0).getDate();
      const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      document.getElementById('cal-mes').textContent = ini.toLocaleDateString('es-ES',{month:'long', year:'numeric'}).replace(/^./, x=>x.toUpperCase());
      const rej = document.getElementById('cal-rejilla'), hoy = iso(new Date());
      const pintar = (porDia) => {
        const hueco = (ini.getDay()+6)%7;
        let html = Array(hueco).fill('<div class="cal-c vacio"></div>').join('');
        for(let d=1; d<=dias; d++){
          const f = iso(new Date(c.y, c.m, d)), l = porDia ? (porDia[f]||[]) : null;
          html += `<button type="button" class="cal-c${f===hoy?' hoy':''}${f<hoy?' pasado':''}${c.sel===f?' sel':''}${l&&l.length?' con':''}" onclick="calElegir('${f}')">
            <span class="cal-n">${d}</span>${l && l.length ? `<span class="cal-pos">${l.slice(0,2).map(x=>`<img src="https://image.tmdb.org/t/p/w92${x.poster_path}" alt="" loading="lazy">`).join('')}</span>${l.length>2 ? `<span class="cal-mas">+${l.length-2}</span>` : ''}` : ''}</button>`;
        }
        rej.innerHTML = html;
      };
      pintar(null);
      document.getElementById('cal-dia').innerHTML = '<p class="rk-ayuda">Cargando estrenos…</p>';
      const modo = c.modo || 'cines', clave = `${c.y}-${c.m}`, ck = `${modo}:${clave}`;
      window._calCache = window._calCache || {};
      let lista = window._calCache[ck];
      if(!lista && modo==='mis'){
        const d1 = iso(ini), d2 = iso(new Date(c.y, c.m, dias));
        lista = (await _misCapitulos().catch(()=>[])).filter(x=>x.release_date>=d1 && x.release_date<=d2);
        window._calCache[ck] = lista;
      }
      if(!lista){
        const d1 = iso(ini), d2 = iso(new Date(c.y, c.m, dias));
        // cines: estreno en salas · en casa: alquiler o compra digital en España · series: series nuevas que empiezan ese día
        const base = modo==='series'
          ? `/discover/tv&language=es-ES&first_air_date.gte=${d1}&first_air_date.lte=${d2}&sort_by=popularity.desc&without_genres=10763,10764,10767&with_original_language=en|es|ko|ja|fr|de|it|sv|da|no|pt`
          : `/discover/movie&language=es-ES&region=ES&with_release_type=${modo==='casa' ? '4' : '2|3'}&release_date.gte=${d1}&release_date.lte=${d2}&sort_by=popularity.desc`;
        const pags = await Promise.all([1,2,3].map(n=>_tmdbJson(`${base}&page=${n}`).catch(()=>({}))));
        const tipo = modo==='series' ? 'tv' : 'movie', ya = new Set();
        lista = pags.flatMap(d=>d.results||[]).map(x=>({...x, _tipo:tipo, title:x.title||x.name, release_date:x.release_date||x.first_air_date}))
          .filter(x=>x.poster_path && x.release_date && x.release_date>=d1 && x.release_date<=d2 && !esOculta(x.id,tipo) && !ya.has(x.id) && ya.add(x.id));
        window._calCache[ck] = lista;
      }
      if(turno!==window._calTurno) return;
      const porDia = {}; lista.forEach(x=>{ (porDia[x.release_date] = porDia[x.release_date] || []).push(x); });
      Object.values(porDia).forEach(l=>l.sort((a,b)=>(b.popularity||0)-(a.popularity||0)));
      window._calPorDia = porDia;
      if(!c.sel){ const dHoy = Object.keys(porDia).sort().find(f=>f>=hoy); c.sel = (hoy.slice(0,7)===clave.replace(/-(\d+)$/, (m,mm)=>'-'+String(+mm+1).padStart(2,'0')) && dHoy) || Object.keys(porDia).sort()[0] || null; }
      pintar(porDia);
      _calPintarDia();
    }
    function calElegir(f){ window._cal.sel = f; document.querySelectorAll('#cal-rejilla .cal-c').forEach(b=>b.classList.toggle('sel', b.getAttribute('onclick')===`calElegir('${f}')`)); _calPintarDia(); }
    function _calPintarDia(){
      const el = document.getElementById('cal-dia'), f = window._cal.sel, l = (window._calPorDia||{})[f] || [];
      const modo = window._cal.modo || 'cines', mis = modo==='mis';
      const ics = mis ? '<button type="button" class="d-saga-link cal-ics" onclick="calDescargarIcs(this)">Exportar a tu calendario (.ics)</button>' : '';
      if(!f){ el.innerHTML = (mis ? '<p class="rk-ayuda">Ningún capítulo de tus series este mes.</p>' : '<p class="rk-ayuda">No hay estrenos destacados este mes.</p>') + ics; return; }
      window._calLista = l;
      const d = new Date(f+'T12:00:00');
      const n = l.length, cuenta = mis ? `${n} ${n===1?'capítulo':'capítulos'}` : n ? `${n} ${n===1?'estreno':'estrenos'}` : 'sin estrenos';
      el.innerHTML = `<div class="fm-k">${d.toLocaleDateString('es-ES',{weekday:'long', day:'numeric', month:'long'}).replace(/^./, x=>x.toUpperCase())} · ${cuenta}</div>
        ${l.map((x,i)=>`<div class="saga-fila" onclick="abrirDetalle(_calLista[${i}])" ${_lp({id:x.id,tipo:x._tipo,t:x.title,poster:x.poster_path,f:x.release_date})}>
          <img loading="lazy" src="https://image.tmdb.org/t/p/w154${x.poster_path}" alt="">
          <div class="fm-info"><div class="fm-t">${_escHtml(x.title)}</div><div class="fm-m">${mis ? `T${x.s} · E${x.e}${x.en ? ' · '+_escHtml(x.en) : ''}${x.fin ? ' · Final de temporada' : ''}` : `${modo==='casa' ? 'Para alquilar o comprar' : modo==='series' ? 'Serie nueva' : 'En cines'} · ${_escHtml(_descFecha(x, true).replace(/^Estreno: /,''))}`}</div>${x.overview ? `<div class="cal-sin">${_escHtml(x.overview)}</div>` : ''}</div>${!mis && _descMarca(x) ? `<span class="saga-e p">${(window.idsVistosSet||new Set()).has(`${x.id}-${x._tipo}`) ? '<svg viewBox="0 0 24 24"><path d="M5 12l5 5L19 7"/></svg> Vista' : '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21V3Z"/></svg> Para ver'}</span>` : ''}</div>`).join('')}${ics}`;
    }
    // Próximos estrenos en cines de España: las más populares de los próximos 4 meses, ordenadas por fecha
    async function _descProximos(pg){
      const hoy = new Date(), iso = d => _fechaLocal(d), fin = new Date(hoy.getTime()+120*864e5);
      const base = `/discover/movie&language=es-ES&region=ES&with_release_type=2|3&release_date.gte=${iso(hoy)}&release_date.lte=${iso(fin)}&sort_by=popularity.desc`;
      const pags = await Promise.all([pg*3-2, pg*3-1, pg*3].map(n=>_tmdbJson(`${base}&page=${n}`).catch(()=>({}))));
      const ya = new Set(), lista = pags.flatMap(d=>d.results||[]).filter(x=>x.poster_path && x.release_date && !esOculta(x.id,'movie') && !ya.has(x.id) && ya.add(x.id))
        .map(x=>({...x, _tipo:'movie', title:x.title||x.name})).sort((a,b)=>a.release_date.localeCompare(b.release_date) || (b.popularity||0)-(a.popularity||0));
      return {lista, paginas:Math.ceil(Math.min(pags[0]?.total_pages||1, 15)/3)};
    }
    // Fecha de estreno para lo que aún no ha salido («30 oct · en 3 días»); si ya salió, el año
    function _descFecha(p, larga){
      const f = p.release_date || ''; if(!f) return 'Próximamente';
      const hoy = _hoyISO();
      if(f<hoy) return f.slice(0,4);
      if(f===hoy) return larga ? 'Se estrena hoy' : '¡Hoy en cines!';
      const d = new Date(f+'T12:00:00'), dias = Math.round((d - new Date(hoy+'T12:00:00'))/864e5);
      const txt = d.toLocaleDateString('es-ES', {day:'numeric', month:'short', ...(f.slice(0,4)!==hoy.slice(0,4) ? {year:'numeric'} : {})}).replace('.','');
      return larga ? `Estreno: ${txt} · ${dias===1 ? 'mañana' : `en ${dias} días`}` : `${txt}${dias<=31 ? ` · en ${dias} d` : ''}`;
    }
    function _descBadgeFecha(p){
      const f = p.release_date || '', hoy = _hoyISO();
      if(!f || f<hoy) return '';
      if(f===hoy) return '<span class="desc-fecha hoy"><b>HOY</b></span>';
      const d = new Date(f+'T12:00:00');
      return `<span class="desc-fecha"><b>${d.getDate()}</b>${d.toLocaleDateString('es-ES',{month:'short'}).replace('.','')}</span>`;
    }
    async function _descCargarPendientes(){
      if(!sesionActual){ window._descPend = new Set(); return; }
      try{ const { data } = await sb.from('mi_biblioteca').select('tmdb_id,tipo').eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).eq('pendiente', true).eq('visto', false); window._descPend = new Set((data||[]).map(x=>`${x.tmdb_id}-${x.tipo}`)); }catch(e){ window._descPend = window._descPend || new Set(); }
    }
    function _descMarca(p){
      const k = `${p.id}-${p._tipo}`;
      if((window.idsVistosSet||new Set()).has(k)) return '<span class="desc-marca visto" title="Vista"><svg viewBox="0 0 24 24"><path d="M5 12l5 5L19 7"/></svg></span>';
      if((window._descPend||new Set()).has(k)) return '<span class="desc-marca pend" title="En «Para ver»"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21V3Z"/></svg></span>';
      return '';
    }
    // Al volver a Descubre solo se actualizan las marcas de vista/pendiente (por si has marcado algo mientras tanto)
    async function _descRefrescarMarcas(){
      await _descCargarPendientes();
      document.querySelectorAll('#p-descubre .desc-card[data-k], #p-descubre-todo .desc-card[data-k], #p-descubre-todo .desc-rk[data-k]').forEach(c=>{
        const [id,tipo] = c.dataset.k.split('-'), pos = c.classList.contains('desc-rk') ? c : c.querySelector('.desc-poster'); if(!pos) return;
        pos.querySelector('.desc-marca')?.remove();
        const m = _descMarca({id, _tipo:tipo}); if(m) pos.insertAdjacentHTML('beforeend', m);
      });
    }
    // Con pocos votos la media de TMDB engaña (un 9,8 con 80 votos): la estrella solo sale con 150 o más
    const _descVotosOk = p => !!p.vote_average && (p.vote_count==null || p.vote_count>=150);
    // Cines y próximos estrenos: tarjeta apaisada con la imagen de fondo y el día de estreno
    function _descTarjetaAncha(p, arr, i){
      const img = p.backdrop_path ? `w500${p.backdrop_path}` : `w342${p.poster_path}`;
      const f = p.release_date || '', hoy = _hoyISO();
      let fecha = '';
      if(f && f>=hoy){
        const d = new Date(f+'T12:00:00'), dias = Math.round((d - new Date(hoy+'T12:00:00'))/864e5);
        fecha = f===hoy ? 'HOY' : dias < 7 ? `${d.toLocaleDateString('es-ES',{weekday:'short'}).replace('.','')} ${d.getDate()}` : `${d.getDate()} ${d.toLocaleDateString('es-ES',{month:'short'}).replace('.','')}`;
      }
      return `<div class="desc-card desc-ancha" data-k="${p.id}-${p._tipo}" onclick="abrirDetalle(${arr}[${i}])" ${_lp({id:p.id,tipo:p._tipo,t:p.title,poster:p.poster_path,f:p.release_date})}>
        <div class="desc-poster"><img loading="lazy" src="https://image.tmdb.org/t/p/${img}" alt="">${fecha ? `<span class="desc-ancha-f${f===hoy ? ' hoy' : ''}">${_escHtml(fecha.toUpperCase())}</span>` : ''}<b class="desc-ancha-t">${_escHtml(p.title)}</b>${_descMarca(p)}${_prevBadge(p)}</div></div>`;
    }
    // En los resultados del buscador, el título original debajo cuando no coincide con el de aquí («Tiempos modernos» / Modern Times)
    function _descOriginal(p){
      const o = p._verOriginal && (p.original_title || p.original_name);
      if(!o || normalizarTitulo(o) === normalizarTitulo(p.title||p.name||'')) return '';
      return `<div class="desc-o">${_escHtml(o)}</div>`;
    }
    function _descTarjeta(p, arr, i){
      return `<div class="desc-card" data-k="${p.id}-${p._tipo}" onclick="abrirDetalle(${arr}[${i}])" ${_lp({id:p.id,tipo:p._tipo,t:p.title,poster:p.poster_path,f:p.release_date})}>
        <div class="desc-poster"><img loading="lazy" src="https://image.tmdb.org/t/p/w342${p.poster_path}" alt="">${_descBadgeFecha(p)}${_descMarca(p)}${_prevBadge(p)}${p._tipo==='tv' ? '<span class="cinta-serie">Serie</span>' : ''}</div>
        <div class="desc-t">${_escHtml(p.title)}</div>${_descOriginal(p)}
        <div class="desc-m">${_descFecha(p)}${p._g!==undefined && p._tipo==='tv' ? ' · Serie' : ''}${_descVotosOk(p) ? ` · ★ ${p.vote_average.toFixed(1)}` : ''}</div></div>`;
    }
    async function abrirDescubre(){
      irA('p-descubre', true);
      const prov = _descPlataforma(), modo = _descModo();
      // ya cargada con la misma plataforma y el mismo modo hace menos de 30 minutos: se deja tal cual (misma portada, mismo sitio)
      const ya = window._descPintado;
      if(ya && ya.prov===prov && ya.modo===modo && Date.now()-ya.t < 30*60e3 && document.querySelector('#p-descubre .desc-fila .desc-card[data-k]')){ _descRefrescarMarcas(); _descHeroVideo(); return; }
      _descPintarPlataformas();
      await _descPintar(prov);
    }
    // ── Plataformas: logotipos, «Mis plataformas» (las que eliges una vez) y «Gratis» ──
    function _descPintarPlataformas(){
      const el = document.getElementById('desc-plataformas'); if(!el) return;
      const sel = _descPlatSel(), mis = _descMisPlats();
      const chip = (id, contenido, etiqueta, extra) => `<button type="button" class="desc-plat${extra||''}${id===sel?' activo':''}" data-p="${id}" onclick="descElegirPlataforma('${id}')"${etiqueta ? ` aria-label="${_escHtml(etiqueta)}" title="${_escHtml(etiqueta)}"` : ''} aria-pressed="${id===sel}">${contenido}</button>`;
      const logo = id => DESC_LOGOS[id] ? `<img src="https://image.tmdb.org/t/p/w92${DESC_LOGOS[id]}" alt="" loading="lazy">` : '';
      el.innerHTML = chip('', 'Todo')
        + (sesionActual ? chip('mis', `${mis.length ? `<span class="desc-plat-mini">${mis.slice(0,3).map(logo).join('')}</span>` : ''}Mis plataformas`, '', ' txt') : '')
        + DESC_PLATAFORMAS.filter(([id])=>id).map(([id,n])=>chip(id, logo(id) || _escHtml(n), n, DESC_LOGOS[id] ? ' logo' : '')).join('')
        + chip('gratis', 'Gratis', '', ' txt');
      _descPlatVisible();
    }
    // la elegida siempre a la vista (sin tener que desplazar la fila)
    function _descPlatVisible(){
      const el = document.getElementById('desc-plataformas'), b = el && el.querySelector('.desc-plat.activo'); if(!b) return;
      const r = b.getBoundingClientRect(), c = el.getBoundingClientRect();
      if(r.left < c.left || r.right > c.right) el.scrollLeft += (r.left - c.left) - (c.width - r.width)/2;
    }
    async function descElegirPlataforma(id){
      if(id==='mis' && !_descMisPlats().length){ const ok = await descEditarMisPlats(); if(!ok) return; }
      try{ localStorage.setItem(_lsPerfil('descPlataforma'), id); }catch(e){}
      _descPintarPlataformas();
      _descPintar(_descPlataforma());
    }
    // Elegir «Mis plataformas»: hoja con todas, se marcan las que tienes
    function descEditarMisPlats(){
      return new Promise(res=>{
        const actual = new Set(_descMisPlats());
        const fondo = document.createElement('div'); fondo.className = 'cm-dlg-fondo';
        const pintar = () => `<div class="cm-dlg desc-mis" role="dialog" aria-modal="true" aria-labelledby="desc-mis-t"><h3 class="cm-dlg-tit" id="desc-mis-t">Mis plataformas</h3>
          <div class="desc-mis-l">${DESC_PLATAFORMAS.filter(([id])=>id).map(([id,n])=>`<button type="button" class="desc-mis-p${actual.has(id)?' on':''}" data-id="${id}" aria-pressed="${actual.has(id)}">${DESC_LOGOS[id] ? `<img src="https://image.tmdb.org/t/p/w92${DESC_LOGOS[id]}" alt="">` : ''}<span>${_escHtml(n)}</span><i><svg viewBox="0 0 24 24"><path d="M5 12l5 5L19 7"/></svg></i></button>`).join('')}</div>
          <div class="cm-dlg-botones"><button type="button" class="cm-dlg-btn" data-a="no">Cancelar</button><button type="button" class="cm-dlg-btn prim" data-a="si">Guardar</button></div></div>`;
        fondo.innerHTML = pintar();
        const cerrar = ok => { fondo.remove(); res(ok); };
        fondo.addEventListener('click', e=>{
          if(e.target===fondo) return cerrar(false);
          const p = e.target.closest('.desc-mis-p'); if(p){ const id = p.dataset.id; actual.has(id) ? actual.delete(id) : actual.add(id); p.classList.toggle('on', actual.has(id)); p.setAttribute('aria-pressed', String(actual.has(id))); return; }
          const a = e.target.closest('[data-a]'); if(!a) return;
          if(a.dataset.a==='no') return cerrar(false);
          const l = DESC_PLATAFORMAS.map(([id])=>id).filter(id=>actual.has(id));
          try{ localStorage.setItem(_lsPerfil('misPlataformas'), JSON.stringify(l)); }catch(e){}
          if(!l.length && _descPlatSel()==='mis'){ try{ localStorage.setItem(_lsPerfil('descPlataforma'), ''); }catch(e){} }
          cerrar(l.length>0);
          _descPintarPlataformas();
          if(_descPlatSel()==='mis' || !l.length) _descPintar(_descPlataforma());
        });
        document.body.appendChild(fondo);
        fondo.querySelector('.desc-mis-p')?.focus();
      });
    }
    // ── Dos modos: «Para ti» (tu historial manda) y «Explorar» (el catálogo general) ──
    function _descModo(){ if(!sesionActual) return 'explorar'; try{ return localStorage.getItem(_lsPerfil('descModo')) || 'parati'; }catch(e){ return 'parati'; } }
    const _descOrdenParaMi = () => _descModo()==='parati';
    // En «Para ti» se ordena por tu nota prevista y se quita lo que le pondrías menos de un 7
    const _descSoloBueno = () => _descOrdenParaMi();
    function _descPintarModo(){
      const el = document.getElementById('desc-modo'); if(!el) return;
      el.hidden = !sesionActual; if(!sesionActual) return;
      const m = _descModo();
      el.innerHTML = [['parati','Para ti'],['explorar','Explorar']].map(([k,l])=>`<button type="button" class="${k===m?'on':''}" aria-pressed="${k===m}" onclick="descCambiarModo('${k}')">${l}</button>`).join('');
    }
    async function descCambiarModo(m){
      if(m===_descModo()) return;
      try{ localStorage.setItem(_lsPerfil('descModo'), m); }catch(e){}
      _descPintarModo(); window._descPintado = null;
      await _descPintar(_descPlataforma());
    }
    // «Hechas para ti»: títulos con pocos votos que tu nota prevista pone muy arriba
    async function _descEncantaria(prov, tipo, pg){
      const m = await _modeloNotaObtener().catch(()=>null); if(!m || !m.fit) return {lista:[], paginas:1};
      const hoy = _hoyISO(), pq = _descProvQ(prov);
      const fecha = tipo==='movie' ? 'primary_release_date' : 'first_air_date', sin = tipo==='movie' ? '99,10770' : '10763,10764,10767,99';
      const q = n => `/discover/${tipo}&language=es-ES${pq}&sort_by=vote_average.desc&vote_average.gte=6.6&vote_count.gte=${prov?30:60}&vote_count.lte=2500&${fecha}.lte=${hoy}&without_genres=${sin}&page=${n}`;
      const paginas = await Promise.all([1,2,3,4].map(n=>_tmdbJson(q((pg-1)*4+n)).catch(()=>({}))));
      const vistos = window.idsVistosSet || new Set();
      const lista = paginas.flatMap(d=>d.results||[]).filter(x=>x.poster_path && !vistos.has(`${x.id}-${tipo}`) && !esOculta(x.id, tipo))
        .map(x=>({...x, _tipo:tipo, title:x.title||x.name, release_date:x.release_date||x.first_air_date}))
        .map(x=>({x, v:_notaRapida(x)})).filter(o=>o.v!=null && o.v>=m.fit.media+0.6).sort((a,b)=>b.v-a.v).map(o=>o.x);
      return {lista, paginas: Math.max(1, Math.min(5, Math.ceil((paginas[0].total_pages||1)/4)))};
    }
    const _descParBase = f => (f.t.match(/^(.*) · (Películas|Series)$/) || [])[1] || null;
    const _descVerLeer = () => { try{ return JSON.parse(localStorage.getItem(_lsPerfil('descVer')) || '{}') || {}; }catch(e){ return {}; } };
    function descVerPar(btn, t){
      const sec = btn.closest('.desc-fila'), par = sec && sec.dataset.par; if(!par) return;
      document.querySelectorAll('#p-descubre .desc-fila[data-par]').forEach(x=>{ if(x.dataset.par===par) x.hidden = x.dataset.t!==t; });
      const v = _descVerLeer(), b = decodeURIComponent(par); if(t==='movie') delete v[b]; else v[b] = t;
      try{ localStorage.setItem(_lsPerfil('descVer'), JSON.stringify(v)); }catch(e){}
      if(typeof _prevProgramarObservar==='function') _prevProgramarObservar();
    }
    // Si una mitad de la pareja se queda vacía, la otra se queda sola y sin selector
    function _descQuitarFila(sec){
      if(!sec) return;
      const par = sec.dataset.par; sec.remove(); if(!par) return;
      document.querySelectorAll('#p-descubre .desc-fila[data-par]').forEach(x=>{ if(x.dataset.par!==par) return;
        x.hidden = false; delete x.dataset.par;
        const seg = x.querySelector('.desc-seg'); if(seg) seg.outerHTML = `<span class="desc-tipo">${x.dataset.t==='tv'?'Series':'Películas'}</span>`; });
    }
    // Filas con variantes: al cambiar, solo se recarga esa fila
    function descVarElegir(fi, v){
      const f = (window._descFilasAct||[])[fi]; if(!f || !f.vars) return;
      const m = _descVarLeer(); m[f.vk] = v; try{ localStorage.setItem(_lsPerfil('descVar'), JSON.stringify(m)); }catch(e){}
      const el = f.vars.find(x=>x.v===v) || f.vars[0], base = f.k.slice(0, f.k.length - f.vSel.length - 1);
      const nf = {...f, r:undefined, custom:undefined, ...el, k:`${base}-${el.v}`, vSel:el.v};
      window._descFilasAct[fi] = nf;
      const sec = document.getElementById(`desc-f-${fi}`)?.closest('.desc-fila'); if(!sec) return;
      sec.querySelectorAll('.desc-seg button').forEach(b=>b.classList.toggle('on', b.dataset.v===v));
      const sc = document.getElementById(`desc-f-${fi}`); sc.dataset.firma = ''; sc.scrollLeft = 0;
      sc.innerHTML = Array(5).fill('<div class="desc-card"><div class="desc-poster skeleton"></div></div>').join('');
      _descCargarFila(nf, fi, window._descTurno);
    }
    // Dónde va cada fila: antes del Top 10, entre el Top 10 y los géneros, o debajo
    const _descSlot = f => f.slot==='a' ? 'desc-filas-a' : f.slot==='b' ? 'desc-filas-b' : 'desc-filas';
    function _descCabFila(f, fi, par){
      const titulo = _escHtml(f.t.replace(/ · (Películas|Series)$/,''));
      const chips = f.vars ? `<div class="desc-seg desc-chips">${f.vars.map(x=>`<button type="button" data-v="${_escHtml(x.v)}" class="${x.v===f.vSel?'on':''}" onclick="descVarElegir(${fi},'${_escHtml(x.v)}')">${_escHtml(x.l)}</button>`).join('')}</div>` : '';
      const lado = par ? `<span class="desc-seg desc-mini"><button type="button" class="${f.tipo==='movie'?'on':''}" onclick="descVerPar(this,'movie')">Películas</button><button type="button" class="${f.tipo==='tv'?'on':''}" onclick="descVerPar(this,'tv')">Series</button></span>`
        : / · (Películas|Series)$/.test(f.t) ? `<span class="desc-tipo">${f.tipo==='tv'?'Series':'Películas'}</span>` : '';
      const cal = f.calendario ? `<button type="button" class="desc-cal-ico" onclick="abrirCalendario()" aria-label="Calendario de estrenos" title="Calendario de estrenos"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M8 3v4"/><path d="M16 3v4"/></svg></button>` : '';
      return `<div class="desc-fila-cab desc-cab2"><h3><button type="button" class="desc-tit" onclick="descVerTodo(${fi})"><span>${titulo}</span><i aria-hidden="true">›</i></button></h3>${lado}${cal}</div>${chips}`;
    }
    // ══ «Explorar»: un directorio para rebuscar (géneros, décadas, procedencia, colecciones y listas) ══
    const DESC_DECADAS = [[2020,'2020s'],[2010,'2010s'],[2000,'2000s'],[1990,'Años 90'],[1980,'Años 80'],[1970,'Años 70'],[1960,'Años 60'],[1950,'Años 50']];
    function descAbrirDecada(d){
      d = Number(d); const k = `dec-${d}`, hoy = _hoyISO(), fin = `${d+9}-12-31` < hoy ? `${d+9}-12-31` : hoy;
      window._descExtra = window._descExtra || {};
      window._descExtra[k] = {k, n:d>=2000 ? `Los ${d}` : `Los años ${String(d).slice(2)}`, e:'', movie:`primary_release_date.gte=${d}-01-01&primary_release_date.lte=${fin}`, tv:`first_air_date.gte=${d}-01-01&first_air_date.lte=${fin}`};
      descAbrirGenero(k);
    }
    function descAbrirLista(k, tipo){
      const prov = _descPlataforma(), todas = _descFilas(prov, 'todas'); tipo = tipo || 'movie';
      const busca = {top:x=>/(^|-)top-[ms]$/.test(x.k) && x.tipo===tipo, joyas:x=>/^joyas-[ms]-/.test(x.k) && x.tipo===tipo, series:x=>/^series-tiempo-/.test(x.k), publico:x=>x.k==='publico-critica'}[k];
      const f = busca && todas.find(busca); if(!f) return;
      window._descF = {ep:'', nota:''}; window._descFKey = null;
      const ctl = (k==='top' || k==='joyas') ? `<div class="fm-tipos">${[['movie','Películas'],['tv','Series']].map(([t,l])=>`<button type="button" class="fm-tipo${t===tipo?' activo':''}" onclick="descAbrirLista('${k}','${t}')">${l}</button>`).join('')}</div>` : '';
      _descTodoIniciar(f, f.t.replace(/ · (Películas|Series)$/,''), ctl);
    }
    function _descPintarDirectorio(prov){
      const el = document.getElementById('desc-dir'); if(!el) return;
      const de = c => DESC_GENEROS.filter(g=>(g.cat||'gen')===c);
      const chips = l => `<div class="dsc-chips">${l.map(([t,fn])=>`<button type="button" class="dsc-chip" onclick="${fn}">${_escHtml(t)}</button>`).join('')}</div>`;
      const sec = (t, cuerpo) => `<section class="dsc-sec"><h3 class="dsc-h">${t}</h3>${cuerpo}</section>`;
      const listas = [['top','Mejor nota del público',"descAbrirLista('top')"], ['joyas','Joyas ocultas',"descAbrirLista('joyas')"], ['series','Series para tu tiempo',"descAbrirLista('series','tv')"],
        ...(prov ? [] : [['publico','El público sí, la crítica no',"descAbrirLista('publico')"]]), ['imp','Las 100 imprescindibles','abrirImprescindibles()'], ['premios','Premios',"abrirPremios('oscar')"]];
      el.innerHTML = `<button type="button" class="dsc-exp" onclick="abrirExplorador(true)"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2.1"/><circle cx="15" cy="12" r="2.1"/><circle cx="8" cy="17" r="2.1"/></svg><b>Filtros avanzados</b><span>Género · año · plataforma · nota</span><i aria-hidden="true">›</i></button>`
        + sec('Géneros', `<div class="dsc-gen">${de('gen').map(g=>`<button type="button" class="desc-gen" data-g="${g.k}" style="--c:${g.c}" onclick="descAbrirGenero('${g.k}')"><span class="desc-gen-n">${_escHtml(g.n)}</span></button>`).join('')}</div>`)
        + sec('Por década', chips(DESC_DECADAS.map(([d,l])=>[l, `descAbrirDecada(${d})`])))
        + sec('Procedencia', chips(de('origen').map(g=>[g.n, `descAbrirGenero('${g.k}')`])))
        + sec('Colecciones', chips(de('col').map(g=>[g.n, `descAbrirGenero('${g.k}')`])))
        + sec('Listas', `<div class="dsc-listas">${listas.map(([,t,fn])=>`<button type="button" class="dsc-lista" onclick="${fn}"><span>${_escHtml(t)}</span><i aria-hidden="true">›</i></button>`).join('')}</div>`);
    }

    // ══ «Más para ti»: al final de «Para ti», una rejilla que sigue cargando al bajar ══
    function _descMasReiniciar(activo){
      const box = document.getElementById('desc-mas'); if(!box) return;
      window._descMas = {activo, tipo:(window._descMas||{}).tipo || 'movie', lista:[], ya:new Set(), fuente:0, pg:0, fin:false, cargando:false, turno:(window._descMasTurno = (window._descMasTurno||0)+1)};
      if(!activo){ box.innerHTML = ''; return; }
      const M = window._descMas;
      box.innerHTML = `<div class="desc-fila-cab desc-cab2"><h3><span class="desc-tit"><span>Más para ti</span></span></h3><span class="desc-seg desc-mini">${[['movie','Películas'],['tv','Series']].map(([t,l])=>`<button type="button" class="${t===M.tipo?'on':''}" onclick="descMasTipo('${t}')">${l}</button>`).join('')}</span></div>
        <div class="desc-rejilla" id="desc-mas-l"></div><div id="desc-mas-fin" class="desc-mas-fin"></div>`;
      if(!window._descMasObs){
        window._descMasObs = new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting) && document.getElementById('p-descubre')?.classList.contains('activa')) _descMasCargar(); }, {rootMargin:'700px'});
      }
      window._descMasObs.disconnect(); window._descMasObs.observe(document.getElementById('desc-mas-fin'));
    }
    function descMasTipo(t){ window._descMas.tipo = t; _descMasReiniciar(true); _descMasCargar(); }
    async function _descMasCargar(){
      const M = window._descMas; if(!M || !M.activo || M.fin || M.cargando) return;
      M.cargando = true;
      try{
        const prov = _descPlataforma(), vistos = window.idsVistosSet || new Set(), ya = window._descYaSale || new Map();
        let nuevos = [];
        for(let vuelta=0; vuelta<4 && nuevos.length<12 && !M.fin; vuelta++){
          let r = null;
          // primero «Hechas para ti» (páginas siguientes) y luego lo de tus géneros favoritos
          if(M.fuente===0){ M.pg++; r = await _descEncantaria(prov, M.tipo, M.pg + 1).catch(()=>null); if(!r || !r.lista.length || M.pg+1 >= (r.paginas||1)){ M.fuente = 1; M.pg = 0; } }
          else { M.pg++; r = await _descParaTi(prov, M.pg).catch(()=>null); if(!r || !r.lista.length || M.pg>=10) M.fin = true; }
          if(window._descMas!==M) return;
          const l = await _descLimpiar(((r && r.lista) || []).filter(x=>x._tipo===M.tipo));
          l.forEach(x=>{ const k = `${x.id}-${x._tipo}`; if(M.ya.has(k) || ya.has(k) || vistos.has(k) || esOculta(x.id, x._tipo) || !x.poster_path) return; M.ya.add(k); nuevos.push(x); });
        }
        if(window._descMas!==M) return;
        const cont = document.getElementById('desc-mas-l'); if(!cont) return;
        const desde = M.lista.length; M.lista.push(...nuevos);
        cont.insertAdjacentHTML('beforeend', nuevos.map((p,i)=>_descTarjeta(p, '_descMas.lista', desde+i)).join(''));
        _descPlatObservar(cont);
        if(typeof _prevProgramarObservar==='function') _prevProgramarObservar();
        if(!M.lista.length && M.fin) document.getElementById('desc-mas').innerHTML = '';
      } finally { M.cargando = false; }
      // si la rejilla aún no llena la pantalla, sigue
      const fin = document.getElementById('desc-mas-fin');
      if(fin && !M.fin && fin.getBoundingClientRect().top < window.innerHeight + 700) setTimeout(_descMasCargar, 50);
    }

    // ══ Logo de tu plataforma en el cartel: se comprueba al verse cada cartel (lo comprobado se guarda un día) ══
    function _descPlatObservar(cont){
      const mis = _descMisPlats(), prov = _descPlataforma();
      if(!mis.length || (prov && !prov.includes('|'))) return;
      if(!window._descPlatObs){
        window._descPlatObs = new IntersectionObserver(es=>es.forEach(e=>{
          if(!e.isIntersecting) return; window._descPlatObs.unobserve(e.target);
          const c = e.target, m = /^(\d+)-(movie|tv)$/.exec(c.dataset.k||''); if(!m || c.querySelector('.desc-plat-logo')) return;
          _provDe(m[1], m[2]).then(d=>{
            if(!d || c.querySelector('.desc-plat-logo')) return;
            const id = _descMisPlats().find(x=>d.ids.has(String(x)) && DESC_LOGOS[x]); if(!id) return;
            const pos = c.querySelector('.desc-poster'); if(!pos || pos.querySelector('.desc-fecha')) return;
            pos.insertAdjacentHTML('beforeend', `<span class="desc-plat-logo"><img src="https://image.tmdb.org/t/p/w45${DESC_LOGOS[id]}" alt=""></span>`);
          }).catch(()=>{});
        }), {rootMargin:'200px'});
      }
      cont.querySelectorAll('.desc-card[data-k]').forEach(c=>{ if(!c.dataset.platObs){ c.dataset.platObs = '1'; window._descPlatObs.observe(c); } });
    }
    async function _descPintar(prov){
      const turno = (window._descTurno = (window._descTurno||0)+1), modo = _descModo();
      window._descPintado = {prov, modo, t:Date.now()};
      document.getElementById('desc-hero').innerHTML = '';
      _descPintarModo();
      if(typeof _pintarEspecialesMiLista === 'function') _pintarEspecialesMiLista();   // «Especiales y colecciones»
      const gpt = document.getElementById('desc-g-pt'); if(gpt) gpt.hidden = !(modo==='parati' && sesionActual);
      const pag = document.getElementById('p-descubre');
      if(pag){ pag.classList.toggle('desc-modo-dir', modo==='explorar'); pag.classList.toggle('desc-dir-solo', modo==='explorar' && !!sesionActual); }
      if(modo==='explorar') _descPintarDirectorio(prov); else { const d = document.getElementById('desc-dir'); if(d) d.innerHTML = ''; }
      _descMasReiniciar(modo==='parati' && !!sesionActual);
      // Se espera a tu nota para que los pósters salgan ya con ella, pero como mucho 2,5 s: en un aparato nuevo
      // el modelo puede tardar mucho (pide los datos de todas tus notas) y Descubre se quedaba en esqueletos
      if(sesionActual){
        const modelo = _modeloNotaObtener().catch(()=>null);
        const listo = await Promise.race([modelo.then(()=>true), new Promise(r=>setTimeout(()=>r(false), 2500))]);
        if(modo==='parati') await _descSemillasCargar();
        if(!listo) modelo.then(m=>{ if(m && turno===window._descTurno) _prevRefrescar(); });
      }
      if(turno!==window._descTurno) return;
      const filas = _descFilas(prov, modo), hero = document.getElementById('desc-hero');
      window._descFilasAct = filas; window._descListas = {}; window._descHeroFi = null; window._descYaSale = new Map();
      _descPintarGeneros(prov);
      _descImagenesGeneros(prov, modo==='explorar' ? 'gen' : undefined);
      _descPintarTop10(prov);
      _descPintarEstudios();
      // Las parejas «· Películas» / «· Series» van en una sola fila con selector
      const pares = {}; filas.forEach((f,fi)=>{ const b = !f.vars && _descParBase(f); if(b) (pares[b] = pares[b] || []).push(fi); });
      const verPar = _descVerLeer(), html = {'desc-filas-a':'', 'desc-filas-b':'', 'desc-filas':''};
      filas.forEach((f,fi)=>{ const b = !f.vars && _descParBase(f), par = b && pares[b].length===2, vt = verPar[b] || 'movie';
        html[_descSlot(f)] += `<section class="desc-fila" data-t="${f.tipo}"${par ? ` data-par="${encodeURIComponent(b)}"${f.tipo!==vt ? ' hidden' : ''}` : ''}>${_descCabFila(f, fi, par)}
        <div class="desc-scroll" id="desc-f-${fi}">${Array(5).fill('<div class="desc-card"><div class="desc-poster skeleton"></div></div>').join('')}</div></section>`; });
      Object.entries(html).forEach(([id, h])=>{ const el = document.getElementById(id); if(el) el.innerHTML = h; });
      if(!hero.innerHTML) hero.innerHTML = '<div class="desc-hero skeleton"></div>';
      _descCargarPendientes();
      await _fetchEnLotes(filas.map((f,fi)=>({f,fi})), ({f,fi})=>_descCargarFila(f, fi, turno), 6);
      if(turno===window._descTurno && window._descHeroFi==null) hero.innerHTML = '';
    }
    // Carga una fila: se pinta con lo que trae TMDB y se vuelve a pintar cuando se ha comprobado (plataforma, estreno en España)
    async function _descCargarFila(f, fi, turno){
      const ordenMi = _descOrdenParaMi(), soloBueno = _descSoloBueno(), prov = _descPlataforma();
      let yaRefinada = false, ultima = null;
      const pintar = (lista, refinada)=>{
        if(turno!==window._descTurno || window._descFilasAct[fi]!==f || (!refinada && yaRefinada)) return;
        if(refinada) yaRefinada = true;
        ultima = lista;
        lista = (lista||[]).slice(0,20);
        if(ordenMi && !f.calendario) lista = lista.map((x,i)=>({x, i, v:_notaRapida(x)})).sort((a,b)=>((b.v??-1)-(a.v??-1)) || a.i-b.i).map(o=>o.x);
        // en «Para ti», fuera lo que le pondrías menos de un 7 (lo que aún no se puede calcular, se queda)
        if(soloBueno && !f.calendario) lista = lista.filter(x=>{ const v = _notaRapida(x); return v==null || v >= 7; });
        // lo que ya sale arriba en otra fila (o en el Top 10) pasa al final: así las primeras filas no repiten lo mismo
        const ya = window._descYaSale, rep = x => { const o = ya.get(`${x.id}-${x._tipo}`); return o!=null && o!==fi; };
        if(!f.calendario) lista = lista.filter(x=>!rep(x)).concat(lista.filter(rep));
        // en «Próximamente», fuera lo que ya se estrenó en España (la fecha española puede ser anterior a la mundial)
        else { const hoy = _hoyISO(); lista = lista.filter(x=>!x.release_date || x.release_date>=hoy); }
        const el = document.getElementById(`desc-f-${fi}`); if(!el) return;
        const firma = lista.map(x=>x.id+':'+(x.release_date||'')).join(',');
        if(el.dataset.firma===firma) return;   // la comprobación no ha cambiado nada: no se vuelve a pintar
        el.dataset.firma = firma;
        if(!lista.length){ window._descListas[fi] = lista; _descQuitarFila(el.closest('.desc-fila')); return; }
        // la portada sale de la primera fila que tenga algo (en la pareja, la que se ve)
        const sec = el.closest('.desc-fila');
        if(!f.calendario && (!sec || !sec.hidden) && (window._descHeroFi==null || fi<window._descHeroFi || (fi===window._descHeroFi && (!refinada || !window._descHero || !lista.some(x=>x.id===window._descHero.id))))){
          window._descHeroFi = fi; _descPintarHero(lista, prov, f);
        }
        // lo que sale en la portada no se repite al principio de su fila: pasa al final
        if(fi===window._descHeroFi && window._descHeroCtx){ const h = new Set(window._descHeroCtx.cands.map(x=>`${x.id}-${x._tipo}`)), en = x => h.has(`${x.id}-${x._tipo}`); lista = lista.filter(x=>!en(x)).concat(lista.filter(en)); }
        window._descListas[fi] = lista;
        lista.slice(0,8).forEach(x=>{ const k = `${x.id}-${x._tipo}`; if(!ya.has(k)) ya.set(k, fi); });
        const x0 = el.scrollLeft;
        const ancha = f.k==='cines' || f.calendario;
        el.innerHTML = lista.map((p,i)=>(ancha ? _descTarjetaAncha : _descTarjeta)(p, `_descListas[${fi}]`, i)).join('');
        if(!ancha) _descPlatObservar(el);
        if(refinada) el.scrollLeft = x0;
      };
      let res = null;
      try{ res = await _descDatos(f, 1, r=>pintar(r.lista, true)); }catch(e){
        // sin red o el catálogo falla: la fila se queda con «Reintentar» en vez de desaparecer
        const el = document.getElementById(`desc-f-${fi}`);
        if(!ultima && el && turno===window._descTurno){
          el.dataset.firma = '';
          el.replaceChildren(_fEl('button',{type:'button',class:'fte-link desc-reintentar',onclick:()=>{ el.innerHTML = Array(5).fill('<div class="desc-card"><div class="desc-poster skeleton"></div></div>').join(''); _descCargarFila(f, fi, turno); }},'No se pudo cargar · Reintentar'));
          return;
        }
      }
      pintar(res && res.lista, false);
      // en «Para ti», las primeras se ordenan con la nota completa (la misma del póster); solo si aún no has movido la fila
      const vis = window._descListas[fi];
      if(ordenMi && !f.calendario && vis && vis.length && typeof _expCompletar==='function'){
        await _expCompletar(vis.slice(0,12));
        const el = document.getElementById(`desc-f-${fi}`);
        if(el && el.scrollLeft < 8 && ultima) pintar(ultima, true);
      }
    }
    // Portada: una de las primeras de la primera fila; se desliza (o se tocan los puntos) para ver otra
    function _descPintarHero(lista, prov, fila){
      const cands = lista.slice(0,8).filter(x=>x.backdrop_path).slice(0,6);
      const hero = document.getElementById('desc-hero');
      if(!cands.length){ hero.innerHTML = ''; window._descHeroFi = null; return; }
      window._descHeroCtx = {cands, prov, fila};
      window._descHeroI = _descOrdenParaMi() ? 0 : Math.floor(Math.random()*cands.length);
      _descHeroRender(0);
    }
    function descHeroOtra(dir){
      const c = window._descHeroCtx; if(!c || c.cands.length<2 || !dir) return;
      window._descHeroI = (window._descHeroI + dir + c.cands.length*10) % c.cands.length;
      _descHeroRender(dir>0 ? 1 : -1);
    }
    function descHeroFicha(){ if(Date.now() - (window._descDeslizado||0) < 500) return; if(window._descHero) abrirDetalle(window._descHero); }
    const _descGenNombre = id => { const n = _NOTA_GEN[id]; return n ? n.charAt(0).toUpperCase()+n.slice(1) : ''; };
    function _descHeroKicker(fila, prov){
      const en = _descEnProv(prov);
      if(fila && /^encanta-/.test(fila.k)) return 'Hecha para ti';
      if(fila && /^porque-/.test(fila.k)){ const v = (fila.vars||[]).find(x=>x.v===fila.vSel); return v ? `Porque te encantó ${v.l}` : fila.t; }
      if(fila && fila.custom) return `Para ti${en ? ' '+en : ''}`;
      if(fila && /-new-/.test(fila.k)) return `Novedad${en ? ' '+en : ''}`;
      return en ? `Lo más visto ${en}` : 'Lo más visto esta semana';
    }
    function _descHeroNota(p){
      const v = _notaExacta(p);
      return v!=null ? `<span class="desc-hero-para2">${_npaAnillo(v, 'dh')}<em>Para ti</em></span>` : '';
    }
    function _descHeroRender(dir){
      const {cands, prov, fila} = window._descHeroCtx, i = window._descHeroI;
      const hero = document.getElementById('desc-hero');
      const p = window._descHero = cands[i];
      const gens = (p.genre_ids||[]).map(_descGenNombre).filter(Boolean).slice(0,2);
      const enLista = (window._descPend||new Set()).has(`${p.id}-${p._tipo}`);
      hero.innerHTML = `<div class="desc-hero${dir ? ` entra ${dir>0 ? 'desde-der' : 'desde-izq'}` : ''}" style="background-image:url('https://image.tmdb.org/t/p/${_TAM_FONDO}${p.backdrop_path}')" onclick="descHeroFicha()">
        <div class="desc-hero-velo"></div>
        <div class="desc-hero-info">
          <div class="desc-hero-k">${_escHtml(_descHeroKicker(fila, prov))}</div>
          <div class="desc-hero-t">${_escHtml(p.title)}</div>
          <div class="desc-hero-m">${[p.release_date ? p.release_date.slice(0,4) : '', p._tipo==='tv' ? 'Serie' : '', ...gens].filter(Boolean).map(_escHtml).join(' · ')}<span id="desc-hero-dur">${p._dur ? ' · '+_escHtml(p._dur) : ''}</span></div>
          <div class="desc-hero-notas">${_descVotosOk(p) ? `<span class="desc-hero-tmdb">★ ${_notaFmt(p.vote_average)}</span>` : ''}<span id="desc-hero-para">${_descHeroNota(p)}</span></div>
          ${p.overview ? `<div class="desc-hero-s">${_escHtml(p.overview)}</div>` : ''}
          <div class="desc-hero-b"><button type="button" class="desc-hero-btn principal" onclick="event.stopPropagation();abrirDetalle(_descHero)">Ver ficha</button><button type="button" class="desc-hero-btn" onclick="event.stopPropagation();descHeroPendiente(this)"${enLista ? ' disabled' : ''}>${enLista ? '<svg viewBox="0 0 24 24"><path d="M5 12l5 5L19 7"/></svg> En Mi lista' : '＋ Mi lista'}</button><button type="button" class="desc-hero-btn desc-hero-sonido" id="desc-hero-sonido" hidden onclick="event.stopPropagation();descHeroSonido()" aria-label="Activar sonido">${_SVG_SONIDO_MUDO}</button></div>
        </div>${cands.length>1 ? `<div class="desc-hero-puntos">${cands.map((_,j)=>`<button type="button" class="${j===i?'on':''}" aria-label="Portada ${j+1}" onclick="event.stopPropagation();descHeroOtra(${j-i})"></button>`).join('')}</div>` : ''}</div>`;
      _descHeroVideo();
      // tu nota para la portada (con los datos completos del título, la misma que en la ficha) y su duración
      const falta = sesionActual && _notaExacta(p)==null;
      if(falta || p._dur===undefined){
        _fetchDetalleYCreditos(p._tipo, p.id).then(pak=>{
          const d = (pak && pak.detalle) || {}, nt = d.number_of_seasons;
          p._dur = p._tipo==='tv' ? (nt ? `${nt} ${nt===1 ? 'temporada' : 'temporadas'}` : '') : (d.runtime ? formatDuracion(d.runtime) : '');
          if(falta){ const info = _infoDesdePak(p._tipo, pak); if(info) _piGuardar(p._tipo, p.id, info); }
          if(window._descHero===p){
            const el = document.getElementById('desc-hero-para'); if(el && falta) el.innerHTML = _descHeroNota(p);
            const du = document.getElementById('desc-hero-dur'); if(du && p._dur) du.textContent = ' · '+p._dur;
          }
        }).catch(()=>{});
      }
    }
    (function(){
      const box = document.getElementById('desc-hero'); if(!box) return;
      let x0 = null, y0 = 0, t0 = 0;
      box.addEventListener('touchstart', e=>{ if(e.touches.length!==1 || !box.querySelector('.desc-hero:not(.skeleton)')) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); }, {passive:true});
      box.addEventListener('touchend', e=>{
        if(x0===null) return; const sx = x0, t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - y0; x0 = null;
        if(Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)*1.5 || Date.now()-t0 > 700 || sx < 24) return;
        window._descDeslizado = Date.now();
        descHeroOtra(dx < 0 ? 1 : -1);
      }, {passive:true});
    })();
    // A los 2 s la portada pasa a ser el tráiler, sin sonido y en bucle (como en Netflix). Se para al salir de Descubre
    async function _descHeroVideo(){
      clearTimeout(window._heroT); _descHeroParar();
      const p = window._descHero; if(!p || !/^https?:$/.test(location.protocol)) return;
      if(document.documentElement.classList.contains('modo-tv') || navigator.connection?.saveData || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
      let t = null; try{ t = await _elegirTrailer(p._tipo, p.id); }catch(e){}
      if(!t || window._descHero!==p) return;
      window._heroT = setTimeout(()=>{
        const h = document.querySelector('#desc-hero .desc-hero'); if(!h || window._descHero!==p || !document.getElementById('p-descubre').classList.contains('activa')) return;
        const cw = h.clientWidth, ch = h.clientHeight, w = Math.max(cw, ch*16/9) * 1.45, alto = w*9/16; // bastante más grande: se recortan la barra de título y el logo de YouTube
        const q = new URLSearchParams({autoplay:'1', mute:'1', loop:'1', playlist:t.key, controls:'0', playsinline:'1', modestbranding:'1', rel:'0', iv_load_policy:'3', disablekb:'1', enablejsapi:'1'});
        if(location.origin.startsWith('http')) q.set('origin', location.origin);
        const d = document.createElement('div'); d.className = 'desc-hero-video';
        d.innerHTML = `<iframe data-yt="${_escHtml(t.key)}" onload="_ytEscuchar(this)" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(t.key)}?${q}" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" tabindex="-1" style="width:${w}px;height:${alto}px"></iframe>`;
        h.insertBefore(d, h.querySelector('.desc-hero-velo'));
        setTimeout(()=>{ d.classList.add('on'); const b = document.getElementById('desc-hero-sonido'); if(b) b.hidden = false; }, 4000); // se deja la foto hasta que YouTube quita sus rótulos del principio
      }, 2000);
    }
    const _SVG_SONIDO_MUDO = '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l4 6M21 9l-4 6"/></svg>';
    const _SVG_SONIDO_ON = '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18 6a8 8 0 0 1 0 12"/></svg>';
    function _descHeroParar(){ clearTimeout(window._heroT); document.querySelectorAll('.desc-hero-video').forEach(v=>v.remove()); window._heroSonido = false; const b = document.getElementById('desc-hero-sonido'); if(b){ b.hidden = true; b.innerHTML = _SVG_SONIDO_MUDO; } }
    function descHeroSonido(){
      const f = document.querySelector('.desc-hero-video iframe'); if(!f) return;
      window._heroSonido = !window._heroSonido;
      try{ f.contentWindow.postMessage(JSON.stringify({event:'command', func: window._heroSonido ? 'unMute' : 'mute', args:[]}), '*'); }catch(e){}
      document.getElementById('desc-hero-sonido').innerHTML = window._heroSonido ? _SVG_SONIDO_ON : _SVG_SONIDO_MUDO;
    }
    async function descHeroPendiente(btn){
      const p = window._descHero; if(!p) return;
      btn.disabled = true;
      if(await _lpGuardar({id:p.id, tipo:p._tipo, t:p.title, poster:p.poster_path, f:p.release_date}, {pendiente:true}, `«${p.title}» añadida a Mi lista`)){ btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12l5 5L19 7"/></svg> En Mi lista'; (window._descPend = window._descPend || new Set()).add(`${p.id}-${p._tipo}`); }
      else btn.disabled = false;
    }
    // Sorpréndeme en Descubre: al azar entre lo que tienes delante (respeta la plataforma y el modo), con más papeletas lo que más te gustaría
    async function descSorprendeme(){
      const vistos = window.idsVistosSet || new Set(), ya = new Set();
      let pool = Object.values(window._descListas||{}).flat().filter(x=>x && x.poster_path && !vistos.has(`${x.id}-${x._tipo}`) && (x.release_date||'') <= _hoyISO() && !ya.has(`${x.id}-${x._tipo}`) && ya.add(`${x.id}-${x._tipo}`));
      if(pool.length<2){ if(typeof sorprendeme==='function') return sorprendeme(); return; }
      const m = window._modeloNota;
      if(m && m.fit) pool = pool.flatMap(x=>{ const v = _notaRapida(x); return Array(v==null ? 1 : Math.max(1, Math.min(6, Math.round((v - m.fit.media + 1)*2)))).fill(x); });
      lanzarRuleta(pool);
    }
    // «Ver todo»: rejilla con todas las páginas, se cargan más al bajar
    async function descVerTodo(fi){
      const f = (window._descFilasAct||[])[fi]; if(!f) return;
      window._descF = {ep:'', nota:''}; window._descFKey = null;
      _descTodoIniciar(f, f.t.replace(/^[^\wÀ-ÿ¡¿]+/,''), '');
    }
    async function _descTodoIniciar(f, titulo, ctl){
      window._descTodo = {f, pg:0, paginas:1, lista:[], cargando:false};
      window._descTodoArgs = {f, titulo, ctl};
      _descPintarFiltros();
      document.getElementById('desc-todo-titulo').textContent = titulo;
      const c = document.getElementById('desc-todo-ctl'); c.innerHTML = (ctl || '<span></span>') + _descVistaBotones(); c.style.display = 'flex';
      const cont = document.getElementById('desc-todo'); cont.innerHTML = ''; cont.className = _descVista()==='ranking' ? 'desc-ranking' : 'desc-rejilla';
      if(!document.getElementById('p-descubre-todo').classList.contains('activa')) irA('p-descubre-todo'); else window.scrollTo(0,0);
      await _descTodoMas();
      if(!window._descObs){
        window._descObs = new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting) && document.getElementById('p-descubre-todo').classList.contains('activa')) _descTodoMas(); }, {rootMargin:'600px'});
        window._descObs.observe(document.getElementById('desc-todo-mas'));
      }
    }
    // Dos formas de ver «Ver todo»: carteles en rejilla o clasificación (puesto, imagen panorámica y sinopsis)
    function _descVista(){ try{ return localStorage.getItem('cm:descVista') || 'rejilla'; }catch(e){ return 'rejilla'; } }
    function _descVistaBotones(){
      const v = _descVista();
      return `<div class="desc-vista" role="group" aria-label="Vista">
        <button type="button" class="${v==='rejilla'?'activo':''}" onclick="descCambiarVista('rejilla')" aria-label="Carteles" title="Carteles"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/></svg></button>
        <button type="button" class="${v==='ranking'?'activo':''}" onclick="descCambiarVista('ranking')" aria-label="Clasificación" title="Clasificación"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/></svg></button></div>`;
    }
    function descCambiarVista(v){
      try{ localStorage.setItem('cm:descVista', v); }catch(e){}
      document.querySelectorAll('.desc-vista button').forEach((b,i)=>b.classList.toggle('activo', (i===0)===(v==='rejilla')));
      const d = window._descTodo, cont = document.getElementById('desc-todo');
      cont.className = v==='ranking' ? 'desc-ranking' : 'desc-rejilla';
      if(d) cont.innerHTML = d.lista.map((p,i)=>_descTarjetaVista(p, i)).join('');
      document.querySelectorAll('.res-lista').forEach(_pintarResLista);
    }
    // Resultados de la búsqueda por ánimo y de Buscar, con el mismo diseño que Descubre (sin puesto: no es una clasificación)
    function _pintarResLista(el){
      const arr = el.dataset.arr, items = window[arr] || [], v = _descVista();
      el.className = `res-lista ${v==='ranking' ? 'desc-ranking' : 'desc-rejilla'}`;
      el.innerHTML = items.map((p,i)=>v==='ranking' ? _descTarjetaRanking(p, i, arr, true) : _descTarjeta(p, arr, i)).join('');
    }
    function _descTarjetaVista(p, i){ return _descVista()==='ranking' ? _descTarjetaRanking(p, i) : _descTarjeta(p, '_descTodo.lista', i); }
    function _descTarjetaRanking(p, i, arr, sinNumero){
      arr = arr || '_descTodo.lista';
      const img = p.backdrop_path ? `https://image.tmdb.org/t/p/w780${p.backdrop_path}` : `https://image.tmdb.org/t/p/w500${p.poster_path}`;
      return `<div class="desc-rk${i<3&&!sinNumero?' podio':''}${sinNumero?' sin-n':''}" data-k="${p.id}-${p._tipo}" onclick="abrirDetalle(${arr}[${i}])" ${_lp({id:p.id,tipo:p._tipo,t:p.title,poster:p.poster_path,f:p.release_date})}>
        <div class="desc-rk-img${p.backdrop_path?'':' sin'}" style="background-image:url('${img}')"></div>
        <div class="desc-rk-velo"></div>
        ${sinNumero ? '' : `<span class="desc-rk-n"${i>=99 ? ' style="font-size:28px"' : i>=9 ? ' style="font-size:42px"' : ''}>${i+1}</span>`}
        ${_descMarca(p)}${_prevBadge(p)}
        <div class="desc-rk-info">
          <div class="desc-rk-t">${_escHtml(p.title)}</div>
          <div class="desc-rk-m">${_descFecha(p, true)} · ${p._tipo==='tv' ? 'Serie' : 'Película'}${p.vote_average ? ` · <b>★ ${p.vote_average.toFixed(1)}</b>` : ''}</div>
        </div></div>`;
    }
    async function _descTodoMas(){
      const d = window._descTodo; if(!d || d.cargando || d.pg>=Math.min(d.paginas, 20)) return;
      d.cargando = true;
      const mas = document.getElementById('desc-todo-mas'); mas.textContent = 'Cargando…';
      try{
        const r = await _descDatos(d.f, d.pg+1);
        if(window._descTodo!==d) return;
        d.pg++; d.paginas = r.paginas;
        // en las filas fijas (tendencias, cines…) la época y la nota se filtran aquí; en géneros y estudios ya lo hace TMDB
        const K = x=>`${x.id}-${x._tipo||''}`;   // una película y una serie pueden tener el mismo número
        const ya = new Set(d.lista.map(K)), nuevos = r.lista.filter(x=>!ya.has(K(x)) && (d.f.genero || _descPasaFiltro(x)));
        const desde = d.lista.length; d.lista.push(...nuevos);
        document.getElementById('desc-todo').insertAdjacentHTML('beforeend', nuevos.map((p,i)=>_descTarjetaVista(p, desde+i)).join(''));
        mas.textContent = !d.lista.length ? 'No hay títulos con estos filtros.' : d.pg>=Math.min(d.paginas,20) ? '' : 'Desliza para ver más';
        if(!d.f.genero && nuevos.length<6 && d.pg<Math.min(d.paginas,20)){ d.cargando = false; await _descTodoMas(); return; } // con filtros, se buscan más páginas
      }catch(e){
        // el aviso sigue a la vista, así que el observador no volvería a avisar: se reintenta con un toque
        mas.replaceChildren(_fEl('button',{type:'button',class:'fte-link',onclick:()=>_descTodoMas()},'No se pudo cargar · Reintentar'));
      }
      finally{ d.cargando = false; }
    }
