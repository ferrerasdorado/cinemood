// CineMood · Estado de ánimo, tono e inicio
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    // ══ ESTADO DE ÁNIMO Y TONO ══════════════════════════════════════════════
    // Sin animación (16): los dibujos solo salen si se marca el género a mano.
    // Cada estado de ánimo es una intención: géneros que valen (cualquiera de ellos), géneros que se excluyen
    // y, si hace falta, una nota mínima. «Quiero algo…» añade un requisito obligatorio.
    // TMDB: en with_genres la coma significa «todos a la vez» y la barra «cualquiera».
    const ANIMOS = {
      movie: {
        aburrido:  {con:[28,12,878,53],        sin:[99,10749,10402]},       // que enganche
        triste:    {con:[35,10751,10402],      sin:[27,10752,53]},          // que te levante
        contento:  {con:[35,12,14,10402],      sin:[27,10752]},             // seguir arriba
        estresado: {con:[35,10751,12],         sin:[27,53,80,10752]},       // desconectar
        romantico: {con:[10749],               sin:[27,10752]},             // romance obligatorio
        pensativo: {con:[18,878,9648,36,99],   sin:[28,12,16,10751,35], voto:7},  // para pensar, bien valoradas
        miedo:     {con:[27],                  sin:[35,10751,10749]},       // terror obligatorio
        emocion:   {con:[18],                  sin:[27,35,28,53], voto:7.2},  // drama que llega
        adrenalina:{con:[28,53],               sin:[10749,10751,99,10402]},
        otromundo: {con:[14,878],              sin:[27,10749,99]},
        nostalgia: {con:[12,35,10751,14,878,28], sin:[27,99,10752], desde:1978, hasta:2005}
      },
      tv: {   // TMDB no tiene «terror», «thriller» ni «romance» para series: se usan sus equivalentes
        aburrido:  {con:[10759,10765,80,9648], sin:[99]},
        triste:    {con:[35,10751],            sin:[10768,80]},
        contento:  {con:[35,10759,10765],      sin:[10768,80]},
        estresado: {con:[35,10751],            sin:[80,9648,10768]},
        romantico: {con:[18,35],               sin:[80,10768], palabra:'romance', voto:7},
        pensativo: {con:[18,10765,9648,99],    sin:[35,16,10751,10759], voto:7.5},
        miedo:     {con:[9648,10765,18],       sin:[35,10751], palabra:'horror'},
        emocion:   {con:[18],                  sin:[35,10759,80], voto:7.5},
        adrenalina:{con:[10759,80],            sin:[35,10751]},
        otromundo: {con:[10765],               sin:[99]},
        nostalgia: {con:[35,10751,10759,10765], sin:[99], desde:1980, hasta:2008}
      }
    };
    // «¿Qué te apetece sentir?»: la experiencia que buscas (la clave es la del ánimo de antes, para no perder nada guardado)
    const _EXP_IC = {
      aburrido:'<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
      contento:'<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4 4 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>',
      miedo:'<path d="M6 20V10a6 6 0 0 1 12 0v10l-2-1.6-2 1.6-2-1.6-2 1.6-2-1.6z"/><path d="M10 10.5h.01M14 10.5h.01"/>',
      emocion:'<path d="M12 3c3 4.5 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 3-6.5 6-11z"/>',
      adrenalina:'<path d="M12 3c.8 3.4 5 5.4 5 10.2A5 5 0 0 1 7 13c0-2.4 1.3-3.9 2.4-5 .2 1.9 1.2 2.9 2.4 2.9 0-2.9-.9-5.2.2-7.9z"/>',
      romantico:'<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
      otromundo:'<circle cx="12" cy="12" r="5.5"/><path d="M4.2 15.6c-1.6 2-1.9 3.5-.9 4.1 1.8 1 7-1.5 11.6-5.6s7-8.5 5.8-9.9c-.7-.8-2.4-.4-4.6.9"/>',
      estresado:'<path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14z"/><path d="M5 19l7-7"/>',
      triste:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
      pensativo:'<path d="M12 12.5a1.5 1.5 0 1 1 1.5-1.5c0 2.2-1.8 4-4 4a4 4 0 0 1-4-4c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5c0 5-4 9-9 9"/>',
      nostalgia:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="8.5" cy="12" r="2"/><circle cx="15.5" cy="12" r="2"/><path d="M10.5 12h3M7 18l1.5-2.5h7L17 18"/>',
      dado:'<rect x="4" y="4" width="16" height="16" rx="3.4"/><circle cx="8.8" cy="8.8" r="1.2"/><circle cx="15.2" cy="15.2" r="1.2"/><circle cx="15.2" cy="8.8" r="1.2"/><circle cx="8.8" cy="15.2" r="1.2"/><circle cx="12" cy="12" r="1.2"/>'
    };
    const EXPERIENCIAS = [
      ['aburrido','Algo que enganche','#ff9f0a'], ['contento','Reírme','#ffd60a'], ['miedo','Pasar miedo','#8e8e93'],
      ['emocion','Emocionarme','#64d2ff'], ['adrenalina','Sentir adrenalina','#ff453a'], ['romantico','Enamorarme','#ff375f'],
      ['otromundo','Viajar a otro mundo','#bf5af2'], ['estresado','Desconectar','#30d158'], ['triste','Sentirme mejor','#ffcc66'],
      ['pensativo','Darle vueltas','#5e9cff'], ['nostalgia','Tirar de nostalgia','#d4a373']
    ];
    (function(){
      const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${_EXP_IC[k]}</svg>`;
      const fila = document.getElementById('ia-cartas');
      if(fila) fila.innerHTML = EXPERIENCIAS.map(([k,t,c])=>`<button type="button" class="ia-chip ia-carta" data-mood="${k}" style="--c:${c}" onclick="animoAbrir('${k}')">${ic(k)}<span>${t}</span></button>`).join('')
        + `<button type="button" class="ia-chip ia-carta ia-dado" style="--c:#f2f2f7" onclick="sorprendeme()">${ic('dado')}<span>Sorpréndeme</span></button>`
        + `<button type="button" class="ia-chip ia-carta ia-mapa" style="--c:#bf5af2" onclick="abrirSensaciones()"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/><circle cx="12" cy="12" r="1.2"/></svg><span>Verlo en un mapa</span></button>`;
      const grid = document.getElementById('mood-grid');
      if(grid) grid.innerHTML = EXPERIENCIAS.map(([k,t])=>`<div class="mood-btn" data-mood="${k}" onclick="selectMood(this)"><span class="mood-text">${t}</span></div>`).join('');
    })();
    // «Quiero algo…»: cada uno es un grupo obligatorio (cualquiera de sus géneros)
    const TONOS = {
      movie: {'divertido':[35], 'de llorar':[18], 'de acción':[28], 'dramático':[18], 'que me haga pensar':[9648,878], 'romántico':[10749]},
      tv:    {'divertido':[35], 'de llorar':[18], 'de acción':[10759], 'dramático':[18], 'que me haga pensar':[9648,10765], 'romántico':[18,35]}
    };
    const TONO_SIN = {'divertido':[27,10752], 'de llorar':[35,28,12,878,27,53,80], 'romántico':[27]};
    const TONO_PALABRA = {tv:{'romántico':'romance'}};
    // Lo que nunca debe salir en una recomendación de series (infantil, realities, noticias, talk shows, culebrones)
    const TV_FUERA = [10762,10763,10764,10766,10767];
    // id de una palabra clave de TMDB («romance»), guardado en el dispositivo
    async function _idPalabraClave(nombre){
      const k = 'cm:kw:'+nombre;
      try{ const c = localStorage.getItem(k); if(c) return Number(c)||null; }catch(e){}
      try{
        const r = (await _tmdbJson(`/search/keyword&query=${encodeURIComponent(nombre)}&page=1`)).results||[];
        const x = r.find(y=>String(y.name).toLowerCase()===nombre) || r[0];
        if(x){ try{ localStorage.setItem(k, String(x.id)); }catch(e){} return x.id; }
      }catch(e){}
      return null;
    }
    // Plan de búsqueda para un tipo (movie/tv) a partir de lo marcado en Inicio
    function _planBusqueda(t){
      const moods = [...document.querySelectorAll('.mood-btn.active')].map(b=>b.dataset.mood);
      const tonos = [...document.querySelectorAll('#tones .tone-pill.active')].map(b=>b.textContent.trim());
      const chips = [...document.querySelectorAll('.genre-chip.active')];
      if(chips.length){
        // géneros elegidos a mano: todos a la vez y, si no hay bastante, cualquiera de ellos
        const ids = [...new Set(chips.flatMap(el=>el.dataset.id.split(',').map(Number)))];
        return {manual:true, ids, con:[], grupos:[], sin:[], voto:0, palabras:[], animacion:ids.includes(16)};
      }
      const defs = moods.map(m=>ANIMOS[t][m]).filter(Boolean);
      const con = [...new Set(defs.flatMap(d=>d.con))];
      const grupos = tonos.map(x=>TONOS[t][x]).filter(Boolean);
      const sin = [...new Set([...defs.flatMap(d=>d.sin), ...tonos.flatMap(x=>TONO_SIN[x]||[])])]
        .filter(g=>!con.includes(g) && !grupos.flat().includes(g));
      const palabras = [...new Set([...moods.map(m=>ANIMOS[t][m]?.palabra), ...tonos.map(x=>(TONO_PALABRA[t]||{})[x])].filter(Boolean))];
      const voto = Math.max(0, ...defs.map(d=>d.voto||0));
      const conAnos = defs.filter(d=>d.desde);   // «Tirar de nostalgia»: su época, salvo que se elija el año a mano
      const anos = conAnos.length===defs.length && conAnos.length ? {desde:Math.min(...conAnos.map(d=>d.desde)), hasta:Math.max(...conAnos.map(d=>d.hasta))} : null;
      const vacio = !con.length && !grupos.length;
      return {manual:false, con: vacio ? (t==='tv' ? [18,35,80] : [18,35,28]) : con, grupos, sin, voto, palabras,
              anos, animacion: false};   // dibujos animados solo si se eligen a mano en los géneros
    }
    // ¿Cumple el plan un título ya descargado? (se usa para afinar lo que TMDB no permite expresar en una sola consulta)
    function _cumplePlan(item, plan, nivel){
      const g = new Set((item.genre_ids||[]).map(Number));
      if(plan.manual) return nivel>=2 || plan.ids.every(x=>g.has(x));
      if(nivel<2 && plan.grupos.some(gr=>!gr.some(x=>g.has(x)))) return false;
      if(plan.con.length && !plan.con.some(x=>g.has(x))) return false;
      if(nivel<1 && plan.sin.some(x=>g.has(x))) return false;
      return true;
    }
    function animacionSeleccionada() { return [...document.querySelectorAll('.genre-chip.active')].some(el=>el.dataset.id==='16'); }


    async function buscar(reset=false) {
      const btn=document.getElementById('btnBuscar');
      btn.classList.add('loading'); btn.textContent='Buscando...';
      try{
      const tipo=getTipo(), punt=getPuntuacion();
      const desde=yearActivo?document.getElementById('year-desde').value:'1990';
      const hasta=yearActivo?document.getElementById('year-hasta').value:ANIO_ACTUAL;
      const plataformas=[...document.querySelectorAll('#inicio-animo .platform-chip.active')].map(el=>el.dataset.id);
      const tipos=tipo==='ambos'?['movie','tv']:tipo==='pelicula'?['movie']:['tv'];
      // Para cada tipo se prueba de lo más fiel a lo más flexible hasta tener al menos 8 títulos:
      // nivel 0 = todo lo marcado · 1 = sin las exclusiones · 2 = sin el tono · 3 = cualquier año y menos votos
      const porTipo=await Promise.all(tipos.map(async t=>{
        const plan=_planBusqueda(t);
        const campo=t==='movie'?'primary_release_date':'first_air_date';
        const palabras=(await Promise.all(plan.palabras.map(_idPalabraClave))).filter(Boolean);
        const recogidos=new Map();
        for(let nivel=0; nivel<=3 && recogidos.size<8; nivel++){
          // qué se le pide a TMDB en este nivel (lo que no se puede pedir de una vez se filtra después)
          let generos;
          if(plan.manual) generos = plan.ids.join(nivel>=2 ? '|' : ',');
          else if(nivel<2 && plan.grupos.length) generos = plan.grupos.length===1 ? plan.grupos[0].join('|') : plan.grupos.filter(gr=>gr.length===1).map(gr=>gr[0]).join(',') || plan.grupos[0].join('|');
          else generos = plan.con.join('|');
          const fuera=[...(nivel<1 ? plan.sin : []), ...(plan.animacion ? [] : [16]), ...(t==='tv' ? TV_FUERA : [10770])]; // 10770: telefilmes
          let base=`/discover/${t}&language=es-ES&sort_by=popularity.desc&vote_count.gte=${nivel<3?100:40}&with_genres=${generos}`;
          const ad = (!yearActivo && plan.anos) ? plan.anos.desde : desde, ah = (!yearActivo && plan.anos) ? plan.anos.hasta : hasta;
          if(nivel<3) base+=`&${campo}.gte=${ad}-01-01&${campo}.lte=${ah}-12-31`;
          if(t==='movie') base+='&with_runtime.gte=60'; // fuera cortos y conciertos
          const minimo=Math.max(punt.min, nivel<3 ? plan.voto : 0);
          if(minimo>0) base+=`&vote_average.gte=${minimo}`;
          if(punt.max<10) base+=`&vote_average.lte=${punt.max}`;
          if(fuera.length) base+=`&without_genres=${[...new Set(fuera)].join(',')}`;
          if(palabras.length && nivel<2) base+=`&with_keywords=${palabras.join('|')}`;
          if(plataformas.length && nivel<3) base+=`&with_watch_providers=${plataformas.join('|')}&watch_region=ES`;
          try{
            // primero la página 1 (para saber cuántas hay) y luego una al azar entre las que existen
            const p1=await _tmdbJson(base+'&page=1');
            const total=Math.min(p1.total_pages||1, 15);
            const otra=total>1 ? await _tmdbJson(base+`&page=${2+Math.floor(Math.random()*(total-1))}`) : {results:[]};
            [...(otra.results||[]), ...(p1.results||[])].forEach(item=>{
              if(!recogidos.has(item.id) && _cumplePlan(item, plan, nivel))
                recogidos.set(item.id, {...item,_tipo:t,title:item.title||item.name,release_date:item.release_date||item.first_air_date});
            });
          }catch(e){}
        }
        return [...recogidos.values()];
      }));
      const todos=porTipo.flat().filter(it=>!esOculta(it.id,it._tipo));
      const sinVistos=excluirVistos(todos);
      const filtrados=sinVistos.length>=4?sinVistos:todos;
      mostrarResultados(barajar(filtrados).slice(0,8),reset);
      }finally{ btn.classList.remove('loading'); btn.textContent='Buscar →'; }
    }
    // Fisher–Yates: copia barajada en la que todos los órdenes son igual de probables
    function barajar(lista){
      const a=[...lista];
      for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
      return a;
    }

    async function buscarDesdeNav(){const titulo=document.getElementById('pc-busqueda-input').value.trim();if(!titulo)return;const btn=document.getElementById('btnBuscar');btn.classList.add('loading');btn.textContent='Buscando...';try{irA('p-inicio');await buscarPorTitulo(titulo,true);}finally{btn.classList.remove('loading');btn.textContent='Buscar →';}}
    async function buscarPorTituloRapido(){const titulo=document.getElementById('busqueda-rapida-input').value.trim();if(!titulo)return;const btn=document.getElementById('btnBuscar');btn.classList.add('loading');btn.textContent='Buscando...';try{await buscarPorTitulo(titulo,true);}finally{btn.classList.remove('loading');btn.textContent='Buscar →';}setTimeout(()=>document.getElementById('resultados').scrollIntoView({behavior:'smooth'}),100);}

    async function sorprendeme(){
      const dado=document.querySelector('.sorpresa-btn');
      dado.classList.remove('rodando'); void dado.offsetWidth; dado.classList.add('rodando');
      const btn=document.getElementById('btnBuscar');btn.classList.add('loading');btn.textContent='Buscando...';
      let pool=[];
      try{
      const tipo=getTipo();const tipos=tipo==='ambos'?['movie','tv']:tipo==='pelicula'?['movie']:['tv'];
      const pagina=Math.floor(Math.random()*15)+1;let todos=[];
      for(const t of tipos){const campo=t==='movie'?'primary_release_date':'first_air_date';const excluir=t==='tv'?'16,10762':'16';
        const url=`${TMDB_PROXY}?path=/discover/${t}&language=es-ES&sort_by=popularity.desc&vote_count.gte=500&vote_average.gte=7.5&without_genres=${excluir}&${campo}.gte=1990-01-01&page=${pagina}`;
        try{const data=await(await fetch(url)).json();(data.results||[]).forEach(item=>todos.push({...item,_tipo:t,title:item.title||item.name,release_date:item.release_date||item.first_air_date}));}catch(e){}
      }
      const candidatos=excluirVistos(todos);
      pool=candidatos.length?candidatos:todos.filter(it=>!esOculta(it.id,it._tipo));
      }finally{ btn.classList.remove('loading');btn.textContent='Buscar →'; }
      let poolPonderado = pool;
      const perfil = _cargarPerfilGustoCache();
      if(perfil && perfil.generosPeso){
        poolPonderado = pool.flatMap(p=>{
          const candidato = { genre_ids: p.genre_ids||[], release_date: p.release_date, vote_average: p.vote_average };
          const score = _puntuarPorGustoEstable(candidato, perfil);
          const boletos = Math.max(1, Math.min(5, 1 + Math.round(score*4))); // más encaje con tu gusto = más papeletas, nunca cero
          return Array(boletos).fill(p);
        });
      }
      if(poolPonderado.length)await lanzarRuleta(poolPonderado);
    }

    async function lanzarRuleta(pool){
      const conPoster = pool.filter(p=>p.poster_path);
      const usados = conPoster.length ? conPoster : pool;
      const ganador = usados[Math.floor(Math.random()*usados.length)];
      const overlay=document.getElementById('ruleta-overlay');
      const track=document.getElementById('ruleta-track');
      const ITEM_W=130, REPES=4;
      let tira=[];
      for(let i=0;i<REPES;i++){ tira=tira.concat(barajar(usados)); }
      tira.push(ganador);
      overlay.style.display='flex';
      document.body.style.overflow='hidden';
      track.style.transition='none';
      track.style.transform='translateX(0)';
      track.innerHTML=tira.map(p=>`<div class="ruleta-item"><img src="${p.poster_path?'https://image.tmdb.org/t/p/w200'+p.poster_path:''}" alt=""></div>`).join('');
      void track.offsetWidth;
      const ventana=document.getElementById('ruleta-ventana');
      const offsetCentro=ventana.clientWidth/2-ITEM_W/2;
      const destino=-((tira.length-1)*ITEM_W-offsetCentro);
      requestAnimationFrame(()=>{
        track.style.transition='transform 3.2s cubic-bezier(0.12,0.85,0.15,1)';
        track.style.transform=`translateX(${destino}px)`;
      });
      await new Promise(res=>setTimeout(res,3300));
      overlay.style.display='none';
      document.body.style.overflow='';
      await abrirDetalle(ganador);
    }

    async function buscarPorTitulo(titulo,reset){
      const {q:_qTexto, anio:_qAnio}=_separarAnio(titulo);
      const personasP=_buscarPersonas(_qTexto);
      const resultados=[];
      await Promise.all(['movie','tv'].map(async t=>{
        try{const res=await fetch(`${TMDB_PROXY}?path=/search/${t}&language=es-ES&query=${encodeURIComponent(_qTexto)}${_qAnio?(t==='movie'?`&year=${_qAnio}`:`&first_air_date_year=${_qAnio}`):''}&page=1`);const data=await res.json();(data.results||[]).slice(0,12).forEach(item=>resultados.push({...item,_tipo:t,title:item.title||item.name,release_date:item.release_date||item.first_air_date}));}catch(e){}
      }));
      // Como las plataformas: primero lo que coincide con lo escrito (exacto → empieza por → palabra → contiene),
      // dentro de cada nivel lo más popular y votado, y fuera lo que casi nadie ha visto
      const qn=normalizarTitulo(_qTexto);
      const nivel=x=>Math.min(...[x.title,x.name,x.original_title,x.original_name].filter(Boolean).map(t=>{const n=normalizarTitulo(t);return n===qn?0:n.startsWith(qn)?1:n.split(/\s+/).some(w=>w.startsWith(qn))?2:n.includes(qn)?3:4;}),4);
      const peso=x=>Math.log((x.vote_count||0)+1)*2+Math.log((x.popularity||0)+1)*3;
      const ordenados=resultados.filter(x=>x.poster_path && !((nivel(x)>=3 && (x.vote_count||0)<30 && (x.popularity||0)<4) || ((x.vote_count||0)<3 && (x.popularity||0)<1.5)))
        .sort((a,b)=>nivel(a)-nivel(b) || peso(b)-peso(a));
      // Si lo escrito es una persona conocida («tom hanks»), antes que nada sus títulos más famosos
      const personas=await personasP, estrella=personas.find(x=>normalizarTitulo(x.name)===qn && (x.popularity||0)>=3);
      if(estrella){
        try{
          const cc=await _tmdbJson(`/person/${estrella.id}/combined_credits&language=es-ES`), dir=estrella.known_for_department==='Directing';
          const suyas=(dir?(cc.crew||[]).filter(c=>c.job==='Director'):(cc.cast||[])).filter(c=>c.poster_path && (c.vote_count||0)>=50 && !(c.media_type==='tv' && (c.episode_count||0)<3))
            .sort((a,b)=>(b.vote_count||0)-(a.vote_count||0)).slice(0,15).map(c=>({...c,_tipo:c.media_type,title:c.title||c.name,release_date:c.release_date||c.first_air_date}));
          const ya=new Set(suyas.map(c=>`${c._tipo}-${c.id}`));
          ordenados.splice(0,0,...suyas.filter((c,i,a)=>a.findIndex(o=>o._tipo===c._tipo&&o.id===c.id)===i)); for(let i=ordenados.length-1;i>=suyas.length;i--) if(ya.has(`${ordenados[i]._tipo}-${ordenados[i].id}`)) ordenados.splice(i,1);
        }catch(e){}
      }
      const idsVistos=new Set(ordenados.map(r=>`${r._tipo}-${r.id}`));const original=ordenados[0];
      if(original){
        let det=original;
        try{const r=await fetch(`${TMDB_PROXY}?path=/${original._tipo}/${original.id}&language=es-ES`);det={...(await r.json()),_tipo:original._tipo};det.title=det.title||det.name;}catch(e){}
        const gOrig=(det.genres||[]).map(g=>g.id);const esAnim=gOrig.includes(16);
        const fecha=det.release_date||det.first_air_date||'';const ano=fecha?parseInt(fecha.substring(0,4)):2000;
        const gStr=gOrig.slice(0,2).join(',');
        const tipos2=original._tipo==='movie'?['movie']:['tv','movie'];
        // todas las páginas a la vez; se procesan en el orden de siempre (tipo, página)
        const pedidas=tipos2.flatMap(t=>[1,2,3].map(p=>({t,p})));
        const respuestas=await Promise.all(pedidas.map(async({t,p})=>{const campo=t==='movie'?'primary_release_date':'first_air_date';
            try{let url=`${TMDB_PROXY}?path=/discover/${t}&language=es-ES&sort_by=vote_average.desc&vote_count.gte=100&vote_average.gte=6&with_genres=${gStr}&${campo}.gte=${Math.max(1990,ano-15)}-01-01&${campo}.lte=${Math.min(ANIO_ACTUAL,ano+15)}-12-31&page=${p}`;
              if(!esAnim)url+=`&without_genres=16${t==='tv'?',10762':''}`;else if(t==='tv')url+=`&without_genres=10762`;
              return (await(await fetch(url)).json()).results||[];
            }catch(e){return [];}
        }));
        respuestas.forEach((res,k)=>{const t=pedidas[k].t;res.filter(s=>s.poster_path&&!idsVistos.has(`${t}-${s.id}`)).forEach(item=>{idsVistos.add(`${t}-${item.id}`);ordenados.push({...item,_tipo:t,title:item.title||item.name,release_date:item.release_date||item.first_air_date});});});
      }
      mostrarResultados(ordenados.slice(0,24),reset,`Resultados para «${titulo}» y parecidas`);
      _pintarPersonasBuscadas(personas);
    }


    // ══ ¿Qué te apetece sentir?: tarjetas bajo la portada de Inicio → hoja inferior con resultados al momento ══
    // El buscador de siempre (#inicio-animo, con sus filtros y su «Buscar») vive dentro de la hoja; así no se duplica nada.
    (function(){
      const bloque = document.getElementById('inicio-animo'); if(!bloque) return;
      const f = document.createElement('div'); f.id = 'animo-hoja-fondo'; f.className = 'd-hoja-fondo'; f.hidden = true; f.onclick = ()=>animoCerrar();
      const h = document.createElement('div'); h.id = 'animo-hoja'; h.className = 'd-hoja animo-hoja'; h.hidden = true;
      h.setAttribute('role','dialog'); h.setAttribute('aria-modal','true'); h.setAttribute('aria-label','¿Qué te apetece sentir?');
      h.innerHTML = '<div class="d-hoja-asa" aria-hidden="true"></div>';
      h.appendChild(bloque);
      document.body.append(f, h);
      let y0 = null;
      h.addEventListener('touchstart', e=>{ y0 = h.scrollTop<=0 ? e.touches[0].clientY : null; }, {passive:true});
      // la hoja tiene su propio scroll: al bajar, se calcula tu nota para los pósters que van apareciendo
      h.addEventListener('scroll', ()=>{ if(typeof _prevProgramarObservar==='function') _prevProgramarObservar(); }, {passive:true});
      h.addEventListener('touchmove', e=>{ if(y0!==null && e.touches[0].clientY - y0 > 70){ y0 = null; animoCerrar(); } }, {passive:true});
      document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !h.hidden) animoCerrar(); });
      // dentro de la hoja, cambiar de ánimo o de tipo busca solo (los filtros de «Más filtros» siguen con su botón)
      bloque.addEventListener('click', e=>{ if(e.target.closest('.mood-btn, .tipo-btn')) setTimeout(()=>_animoBuscar(), 0); });
      // al abrir una ficha (o cualquier otra pantalla) desde la hoja, la hoja se cierra
      document.querySelectorAll('.pantalla').forEach(pt=>new MutationObserver(()=>{ if(pt.classList.contains('activa') && pt.id!=='p-inicio') animoCerrar(); }).observe(pt, {attributes:true, attributeFilter:['class']}));
    })();
    function _animoPintarChips(){
      const act = new Set([...document.querySelectorAll('#inicio-animo .mood-btn.active')].map(b=>b.dataset.mood));
      document.querySelectorAll('#inicio-animo-fila .ia-chip[data-mood]').forEach(c=>c.classList.toggle('on', act.has(c.dataset.mood)));
    }
    function _animoBuscar(){
      const r = document.getElementById('resultados');
      if(r) r.innerHTML = '<div class="ia-esq">' + '<i></i>'.repeat(6) + '</div>';
      _animoPintarChips();
      return buscar(true);
    }
    function animoAbrir(mood){
      const f = document.getElementById('animo-hoja-fondo'), h = document.getElementById('animo-hoja'); if(!h) return;
      if(mood){
        document.querySelectorAll('#inicio-animo .mood-btn').forEach(b=>b.classList.toggle('active', b.dataset.mood===mood));
        document.querySelectorAll('#inicio-animo .genre-chip.active').forEach(c=>c.classList.remove('active'));
        actualizarContador();
      }
      window._animoFoco = document.activeElement;
      f.hidden = false; h.hidden = false; h.scrollTop = 0;
      requestAnimationFrame(()=>{ f.classList.add('abierta'); h.classList.add('abierta');
        const act = h.querySelector('.mood-btn.active'), g = act && act.parentElement; if(g) g.scrollLeft = Math.max(0, act.offsetLeft - g.offsetLeft - 20); });
      _animoBuscar();
    }
    function animoCerrar(){
      const f = document.getElementById('animo-hoja-fondo'), h = document.getElementById('animo-hoja'); if(!h || h.hidden) return;
      h.classList.remove('abierta'); f.classList.remove('abierta');
      setTimeout(()=>{ h.hidden = true; f.hidden = true; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220);
      if(window._animoFoco && window._animoFoco.focus) window._animoFoco.focus({preventScroll:true});
    }
