// CineMood · Modo tele: la interfaz de la app de Android TV dentro de la web
// (Se carga como script clásico: todo comparte el mismo ámbito global.)
//
// Pensado para usarlo en el móvil en horizontal (o en el ordenador, la tablet o una tele con navegador):
// portada grande con tráiler, filas de carteles con tu nota prevista y una ficha como la de la tele.
// «Ver» empieza solo con la mejor fuente que se puede ver en este aparato (verDirecto, en js/fuentes.js);
// «Fuentes» abre la lista de siempre. Todo lo demás (lista, notas, «Seguir viendo», addons) es lo mismo de la app.
// Se activa con el botón «Modo TV» y se queda puesto (cm:modoTele) hasta que pulsas «Modo normal».

    const MT_LS = 'cm:modoTele';
    const MT = {on:false, vista:'inicio', turno:0, hero:null, ficha:null, items:new Map(), cache:new Map(), logos:new Map(),
      pelAntes:null, listaTab:'pend', plat:'8', autoHecho:false, fichaTurno:0};
    const _mtE = (...a)=>_fEl(...a);
    const _MT_IMG = 'https://image.tmdb.org/t/p/';
    // Iconos de línea, los mismos de la app de Android TV
    const _MT_IC = {
      play:'<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>',
      info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
      mas:'<path d="M12 5v14M5 12h14"/>', ok:'<path d="M5 12l5 5L19 7"/>',
      reinicio:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
      estrella:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
      corazon:'<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
      video:'<rect x="2" y="5" width="15" height="14" rx="2"/><path d="m17 10 5-3v10l-5-3"/>',
      luna:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
      azar:'<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4"/><path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/><path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/>',
    };
    function _mtIc(n){
      const s = document.createElementNS('http://www.w3.org/2000/svg','svg');
      s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('class','mt-ic'); s.setAttribute('aria-hidden','true');
      s.innerHTML = _MT_IC[n] || ''; return s;
    }
    const _mtMovil = ()=>matchMedia('(pointer:coarse)').matches;
    const _mtFondoTam = ()=>Math.max(screen.width||0, screen.height||0) * (devicePixelRatio||1) > 1700 ? 'w1280' : 'w780';

    // ── Catálogo ──
    function _mtJ(ruta){
      if(MT.cache.has(ruta)) return MT.cache.get(ruta);
      // Por plataforma: solo lo que su ficha tiene de verdad en esa plataforma en España (ver _provVerificar en descubre.js)
      const prov = (ruta.match(/with_watch_providers=(\d+)(?:&|$)/)||[])[1], tipo = (ruta.match(/^\/discover\/(movie|tv)/)||[])[1];
      const p = _tmdbJson(ruta).then(async d=>{
        if(!prov || !tipo || typeof _provVerificar!=='function') return d;
        const ok = await _provVerificar((d.results||[]).map(x=>({...x, _tipo:tipo})), prov);
        return {...d, results: ok};
      }).catch(e=>{ MT.cache.delete(ruta); throw e; });
      MT.cache.set(ruta, p); return p;
    }
    const _mtGen = (()=>{
      const m = {};
      [...GENEROS_PELI, ...GENEROS_SERIE].forEach(g=>{ if(/^\d+$/.test(g.id)) m[g.id] = g.n; });
      return id => m[id] || (typeof _NOTA_GEN!=='undefined' && _NOTA_GEN[id] ? _NOTA_GEN[id][0].toUpperCase()+_NOTA_GEN[id].slice(1) : '');
    })();
    function _mtItem(r, tipo){
      tipo = tipo || r.media_type || r._tipo;
      if(!r || !r.id || (tipo!=='movie' && tipo!=='tv')) return null;
      const f = r.release_date || r.first_air_date || '';
      const it = {id:r.id, tipo, titulo:r.title||r.name||'', fecha:f, anio:f?f.slice(0,4):'', poster:r.poster_path||'', fondo:r.backdrop_path||'',
        voto:r.vote_average||0, generos:r.genre_ids || (r.genres||[]).map(g=>g.id), resumen:r.overview||'', raw:r};
      MT.items.set(`${it.id}-${tipo}`, it);
      return it;
    }
    const _mtLista = (d, tipo)=>((d && d.results) || []).map(r=>_mtItem(r, tipo)).filter(Boolean);
    const _mtVisto = it => (window.idsVistosSet || new Set()).has(`${it.id}-${it.tipo}`);
    // Tu nota prevista («Para ti 8,7»), la misma que en la ficha de la web y en la tele
    function _mtPrevista(it){
      if(!it || _mtVisto(it) || typeof _notaRapida!=='function') return null;
      const r = it.raw || {};
      return _notaRapida({...r, id:it.id, _tipo:it.tipo, genre_ids:it.generos, release_date:it.fecha, vote_average:it.voto});
    }

    // ── Entrar y salir ──
    function mtActivar(desdeBoton){
      if(!sesionActual){ _aviso('Entra con tu cuenta para usar el modo TV.'); return; }
      _mtConstruir();
      _mtVivoConstruir();
      _mtKidsAplicar();
      MT.on = true;
      try{ localStorage.setItem(MT_LS, '1'); }catch(e){}
      document.documentElement.classList.add('mt-on');
      document.getElementById('mt').hidden = false;
      MT.pelAntes = typeof peliculaActual!=='undefined' ? peliculaActual : null;
      _mtPasoHistorial();   // un paso de historial: así «atrás» cierra el modo TV y no deja la app a medias
      // En el móvil (Android): pantalla completa y en horizontal. En el iPhone no se puede: se pide girarlo.
      if(desdeBoton && _mtMovil()){
        const de = document.documentElement;
        try{
          const p = de.requestFullscreen ? de.requestFullscreen({navigationUI:'hide'}) : null;
          // Solo bloquear la orientación si SIGUES en modo TV cuando se resuelve (evita que se active tras salir)
          if(p && p.then) p.then(()=>{ if(MT.on && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(()=>{}); }).catch(()=>{});
        }catch(e){}
      }
      if(typeof _modeloNotaObtener==='function') _modeloNotaObtener().then(()=>_mtPonerBadges()).catch(()=>{});
      if(typeof refrescarIdsVistos==='function' && !window.idsVistosSet) refrescarIdsVistos().catch(()=>{});
      mtIr('inicio');
      _mtCortinilla();
      _mtEstrenosCargar().catch(()=>{});
    }
    function mtSalir(conPin){
      if(!MT.on) return;
      // Del perfil infantil solo se sale con el PIN
      if(conPin!==true && _mtInfantil()){ _mtPedirPin(()=>{ MT.kidsLibre = true; mtSalir(true); }); return; }
      // Quitar la interfaz de TV SIEMPRE y lo primero: aunque algo falle después, la app normal vuelve
      // y nunca queda una capa negra tapándola.
      document.documentElement.classList.remove('mt-on', 'mt-vertical');
      const mt = document.getElementById('mt'); if(mt) mt.hidden = true;
      try{ cancelarVerDirecto(); }catch(e){}
      try{ _mtParaHero(); }catch(e){}
      try{ mtCerrarFicha(true); }catch(e){}
      MT.on = false;
      try{ localStorage.removeItem(MT_LS); }catch(e){}
      try{ if(screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); }catch(e){}
      try{ if(document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(()=>{}); }catch(e){}
      try{ if(typeof cargarSeguirViendo==='function') cargarSeguirViendo(); }catch(e){}
    }
    // Si lo dejaste puesto, al abrir la app vuelve a entrar en el modo tele (en cuanto hay sesión)
    const _mtArranque = setInterval(()=>{
      let quiere = false; try{ quiere = localStorage.getItem(MT_LS)==='1'; }catch(e){}
      if(!quiere){ clearInterval(_mtArranque); return; }
      // Espera a saber el perfil: si no, Seguir viendo sale vacío y el perfil infantil vería lo de todos
      const perfilListo = typeof perfilesListo==='undefined' || perfilesListo;
      if(sesionActual && perfilListo && !MT.on && !MT.autoHecho){ MT.autoHecho = true; clearInterval(_mtArranque); mtActivar(false); }
    }, 500);

    function _mtConstruir(){
      if(document.getElementById('mt')) return;
      const nav = [['buscar','Buscar'],['inicio','Inicio'],['descubre','Descubre'],['tv','Series'],['movie','Películas'],['lista','Mi lista']];
      const raiz = _mtE('div',{id:'mt',class:'mt',hidden:true,role:'application','aria-label':'CineMood, modo TV'},
        _mtE('header',{class:'mt-barra'},
          (()=>{ const l = _mtE('div',{class:'mt-logo','aria-label':'CineMood'}); l.innerHTML = '<svg viewBox="0 0 512 512" aria-hidden="true"><use href="#cm-logo"/></svg>'; return l; })(),
          _mtE('nav',{class:'mt-nav'}, nav.map(([v,t,l])=>_mtE('button',{type:'button',class:'mt-nav-b'+(v==='buscar'?' mt-nav-lupa':''),'data-v':v,'aria-label':l||t,onclick:()=>mtIr(v)},t))),
          _mtE('button',{type:'button',class:'mt-salir',onclick:mtSalir,title:'Volver al modo normal'}, _mtE('span',{class:'mt-salir-t'},'Modo normal'))),
        _mtE('main',{class:'mt-vista',id:'mt-vista'}),
        _mtE('section',{class:'mt-ficha',id:'mt-ficha',hidden:true,role:'dialog','aria-modal':'true'}),
        _mtE('div',{class:'mt-cargando',id:'mt-cargando',hidden:true,role:'status','aria-live':'polite'},
          _mtE('div',{class:'mt-cargando-caja'},
            _mtE('span',{class:'mt-spin','aria-hidden':'true'}),
            _mtE('div',{class:'mt-cargando-tit',id:'mt-cargando-tit'}),
            _mtE('div',{class:'mt-cargando-txt',id:'mt-cargando-txt'},'Buscando la mejor fuente…'),
            _mtE('button',{type:'button',class:'mt-btn',onclick:()=>{ cancelarVerDirecto(); _mtCargando(false); }},'Cancelar'))),
        _mtE('div',{class:'mt-girar'},
          _mtE('p',{class:'mt-girar-t'},'Gira el móvil'),
          _mtE('p',{class:'mt-girar-s'},'El modo TV está pensado para verse en horizontal, como en una pantalla de televisión.'),
          _mtE('div',{class:'mt-girar-acc'},
            _mtE('button',{type:'button',class:'mt-btn',onclick:()=>document.documentElement.classList.add('mt-vertical')},'Seguir en vertical'),
            _mtE('button',{type:'button',class:'mt-btn',onclick:mtSalir},'Salir del modo TV'))));
      document.body.appendChild(raiz);
      document.addEventListener('keydown', e=>{
        if(!MT.on || e.key!=='Escape') return;
        if(document.getElementById('visor')?.classList.contains('activo') || document.getElementById('fuentes-modal')?.classList.contains('activo')) return;
        if(!document.getElementById('mt-cargando').hidden){ cancelarVerDirecto(); _mtCargando(false); return; }
        if(MT.ficha){ mtCerrarFicha(); e.preventDefault(); }
      });
      // Al volver del reproductor, se pone al día por dónde vas
      const cv = window.cerrarVisor;
      if(typeof cv==='function' && !cv._mt){
        window.cerrarVisor = function(){ const r = cv.apply(this, arguments); if(MT.on){ try{ _mtVisorCerrado(); }catch(e){} setTimeout(_mtTrasVer, 900); } return r; };
        window.cerrarVisor._mt = true;
      }
    }
    function _mtTrasVer(){
      if(!MT.on) return;
      if(MT.ficha) _mtPintarProgresoFicha(MT.ficha);
      const sv = document.getElementById('mt-fila-seguir'); if(sv && MT.vista==='inicio') _mtRellenarSeguir(sv);
    }

    // Botón atrás del móvil / gesto: cierra la ficha y, si no, vuelve a Inicio (lo usa js/navegacion.js)
    function _mtCapaAtras(){
      if(!MT.on) return null;
      const mt = document.getElementById('mt');
      if(!document.getElementById('mt-cargando').hidden) return {el:mt, cerrar:()=>{ cancelarVerDirecto(); _mtCargando(false); }};
      if(MT.ficha) return {el:document.getElementById('mt-ficha'), cerrar:()=>mtCerrarFicha()};
      if(MT.vista!=='inicio') return {el:mt, cerrar:()=>mtIr('inicio')};
      return {el:mt, cerrar:()=>mtSalir()};   // en el inicio, «atrás» sale del modo TV (nunca lo deja a medias; en KIDS pide el PIN)
    }

    // ── Vistas ──
    // Un paso en el historial del navegador para que «atrás» (botón de Android, gesto) cierre lo abierto y no salga de la app
    function _mtPasoHistorial(){ try{ const n = window._nav, cur = n && n.pila[n.i]; if(cur) history.pushState({cm:1, p:cur.p, f:cur.f, i:n.i}, ''); }catch(e){} }
    function mtIr(v){
      if(v==='descubre' && _mtInfantil()) v = 'inicio';
      _mtKidsAplicar();
      if(v!=='inicio' && MT.vista==='inicio' && MT.on) _mtPasoHistorial();
      const turno = ++MT.turno;
      MT.vista = v;
      _mtParaHero();
      if(MT.ficha) mtCerrarFicha(true);
      document.querySelectorAll('#mt .mt-nav-b').forEach(b=>b.classList.toggle('on', b.dataset.v===v));
      const vista = document.getElementById('mt-vista');
      vista.replaceChildren(); vista.scrollTop = 0; document.getElementById('mt').scrollTop = 0;
      vista.classList.remove('mt-vista-escena', 'mt-funde'); void vista.offsetWidth; vista.classList.add('mt-funde');
      document.getElementById('mt').classList.remove('mt-modo-escena', 'mt-barra-oculta');
      const vivo = ()=>turno===MT.turno && MT.on;
      if(_mtInfantil() && (v==='inicio' || v==='tv' || v==='movie')) _mtVistaKids(vista, vivo, v);
      else if(v==='inicio') _mtVistaInicio(vista, vivo);
      else if(v==='tv' || v==='movie') _mtVistaTipo(vista, vivo, v);
      else if(v==='descubre') _mtVistaDescubre(vista, vivo);
      else if(v==='lista') _mtVistaLista(vista, vivo);
      else if(v==='buscar') _mtVistaBuscar(vista, vivo);
    }

    function _mtVistaInicio(vistaRaiz, vivo){
      const vista = _mtVistaEscena(vistaRaiz, vivo, _mtJ('/trending/all/week&language=es-ES').then(d=>_mtLista(d)),
        i=>i===0 ? 'Nº 1 esta semana' : `Top ${i+1} esta semana`);
      const seguir = _mtE('section',{class:'mt-fila',id:'mt-fila-seguir',hidden:true});
      vista.append(seguir); _mtRellenarSeguir(seguir);
      // Especial de temporada (Navidad, Halloween…), solo mientras dura (js/temporadas.js)
      const temp = typeof temporadaActiva==='function' ? temporadaActiva() : null;
      if(temp && typeof _temporadaPelis==='function')
        vista.append(_mtFilaAsync(`Especial ${temp.t.titulo} · Hasta el ${_fechaTemporada(temp.fin)}`, _temporadaPelis(temp.t).then(l=>l.map(r=>_mtItem(r,'movie')))));
      vista.append(_mtAnimo());
      vista.append(_mtFilaAsync('Te va a encantar', _mtTeVaAEncantar(), {prevista:true}));
      vista.append(_mtFilaAsync('Top 10 de hoy', _mtJ('/trending/all/day&language=es-ES').then(d=>_mtLista(d).slice(0,10)), {top:true}));
      vista.append(_mtFilaAsync('Tendencias en películas', _mtJ('/trending/movie/week&language=es-ES').then(d=>_mtLista(d,'movie'))));
      vista.append(_mtFilaAsync('Tendencias en series', _mtJ('/trending/tv/week&language=es-ES').then(d=>_mtLista(d,'tv'))));
      vista.append(_mtFilaAsync('Lo más popular en Netflix', _mtJ('/discover/tv&language=es-ES&watch_region=ES&with_watch_providers=8&with_watch_monetization_types=flatrate&sort_by=popularity.desc').then(d=>_mtLista(d,'tv'))));
      vista.append(_mtFilaAsync('Joyas mejor valoradas', _mtJ('/movie/top_rated&language=es-ES').then(d=>_mtLista(d,'movie'))));
    }
    // «¿Cómo te sientes hoy?»: cada ánimo abre una fila con lo que mejor le va (y tu nota prevista delante)
    const _MT_ANIMOS = [['Aburrido',{movie:'28|12',tv:'10759'}],['Triste',{movie:'35|10751',tv:'35'}],['Contento',{movie:'35|12|14',tv:'35|10765'}],
      ['Estresado',{movie:'35|10402',tv:'35'}],['Romántico',{movie:'10749',tv:'18'}],['Pensativo',{movie:'18|9648',tv:'9648|18'}],['Con miedo',{movie:'27|53',tv:'9648'}]];
    function _mtAnimo(){
      const caja = _mtE('section',{class:'mt-fila mt-animo'});
      const filaRes = _mtE('div',{class:'mt-animo-res'});
      const chips = _mtE('div',{class:'mt-chips'},
        _mtE('button',{type:'button',class:'mt-chip mt-chip-prim',onclick:ev=>{
          chips.querySelectorAll('.mt-chip').forEach(c=>c.classList.toggle('on', c===ev.currentTarget));
          // Las mismas propuestas que «¿Qué vemos esta noche?» de la web: tus plataformas, tu tiempo y tu nota prevista
          if(typeof _nocheMazo==='function') _mtNocheCartas(filaRes);
        }},_mtIc('luna'), '¿Qué vemos esta noche?'),
        _mtE('button',{type:'button',class:'mt-chip',onclick:_mtSorprendeme}, _mtIc('azar'), 'Sorpréndeme'),
        _MT_ANIMOS.map(([n,g])=>_mtE('button',{type:'button',class:'mt-chip',onclick:ev=>{
          chips.querySelectorAll('.mt-chip').forEach(c=>c.classList.toggle('on', c===ev.currentTarget));
          const q = t=>_mtJ(`/discover/${t}&language=es-ES&with_genres=${g[t]}&without_genres=16,10762&sort_by=popularity.desc&vote_average.gte=6.8&vote_count.gte=300`).then(d=>_mtLista(d,t));
          const prom = Promise.all([q('movie'), q('tv')]).then(([a,b])=>_mtOrdenarPorGusto([...a,...b]).slice(0,24));
          filaRes.replaceChildren(_mtFilaAsync(`Para cuando estás ${n.toLowerCase()}`, prom, {prevista:true}));
        }}, n)));
      caja.append(_mtE('h2',{class:'mt-fila-tit'},'¿Cómo te sientes hoy?'), chips, filaRes);
      return caja;
    }
    function _mtOrdenarPorGusto(items){
      const vistos = new Set();
      // lo que se te propone: sin lo que ya has visto y sin dibujos animados
      return items.filter(x=>{ const k = x.id+'-'+x.tipo; if(vistos.has(k) || _mtVisto(x) || (x.generos||[]).some(g=>g===16||g===10762)) return false; vistos.add(k); return true; })
        .map(x=>({x, v:_mtPrevista(x) ?? x.voto*0.9})).sort((a,b)=>b.v-a.v).map(o=>o.x);
    }
    async function _mtSorprendeme(){
      const t = Math.random()<0.5 ? 'movie' : 'tv', pg = 1 + Math.floor(Math.random()*5);
      try{
        const d = await _mtJ(`/discover/${t}&language=es-ES&sort_by=vote_count.desc&vote_average.gte=7.2&without_genres=16,10762&page=${pg}`);
        const lista = _mtOrdenarPorGusto(_mtLista(d, t)).slice(0, 8);
        if(lista.length) mtAbrirFicha(lista[Math.floor(Math.random()*lista.length)]);
      }catch(e){ _aviso('No se pudo consultar el catálogo.', true); }
    }
    async function _mtTeVaAEncantar(){
      if(typeof _modeloNotaObtener==='function'){ try{ await _modeloNotaObtener(); }catch(e){} }
      if(!window._modeloNota) return [];
      const rutas = ['/trending/movie/week&language=es-ES','/trending/tv/week&language=es-ES','/trending/movie/week&language=es-ES&page=2',
        '/movie/top_rated&language=es-ES','/tv/top_rated&language=es-ES','/movie/popular&language=es-ES','/tv/popular&language=es-ES'];
      const listas = await Promise.all(rutas.map(r=>_mtJ(r).then(d=>_mtLista(d, r.includes('/tv/') ? 'tv' : 'movie')).catch(()=>[])));
      return _mtOrdenarPorGusto(listas.flat()).filter(x=>_mtPrevista(x)!=null).slice(0, 20);
    }

    function _mtVistaTipo(vistaRaiz, vivo, t){
      const n = t==='tv' ? 'series' : 'películas';
      const vista = _mtVistaEscena(vistaRaiz, vivo, _mtJ(`/trending/${t}/week&language=es-ES`).then(d=>_mtLista(d, t)),
        i=>i===0 ? 'Nº 1 esta semana' : `Top ${i+1} esta semana`);
      const F = (tit, ruta, o)=>vista.append(_mtFilaAsync(tit, _mtJ(ruta).then(d=>_mtLista(d, t)), o));
      F(`Tendencias en ${n}`, `/trending/${t}/week&language=es-ES&page=2`);
      F(t==='tv' ? 'En emisión' : 'En cines ahora', t==='tv' ? '/tv/on_the_air&language=es-ES' : '/movie/now_playing&language=es-ES&region=ES');
      F('Las mejor valoradas', `/${t}/top_rated&language=es-ES`);
      const generos = t==='tv' ? [['80','Crimen'],['10765','Ciencia ficción y fantasía'],['35','Comedia'],['18','Drama'],['16','Animación'],['9648','Misterio']]
        : [['28','Acción'],['878','Ciencia ficción'],['35','Comedia'],['53','Thriller'],['27','Terror'],['16','Animación'],['10749','Romance']];
      generos.forEach(([g,gn])=>F(gn, `/discover/${t}&language=es-ES&with_genres=${g}&sort_by=popularity.desc&vote_count.gte=200`));
    }

    function _mtVistaDescubre(vista, vivo){
      const plats = (typeof DESC_PLATAFORMAS!=='undefined' ? DESC_PLATAFORMAS : [['8','Netflix'],['119','Prime Video'],['337','Disney+']]).filter(([id])=>id);
      const filas = _mtE('div',{});
      const pintar = ()=>{
        const [id, n] = plats.find(p=>p[0]===MT.plat) || plats[0];
        chips.querySelectorAll('.mt-chip').forEach(c=>c.classList.toggle('on', c.dataset.id===id));
        const base = t=>`/discover/${t}&language=es-ES&watch_region=ES&with_watch_providers=${id}&with_watch_monetization_types=flatrate`;
        filas.replaceChildren(
          _mtFilaAsync(`Lo más visto en ${n}`, Promise.all(['movie','tv'].map(t=>_mtJ(base(t)+'&sort_by=popularity.desc').then(d=>_mtLista(d,t)))).then(([a,b])=>_mtIntercalar(a,b))),
          _mtFilaAsync(`Te va a encantar de ${n}`, Promise.all(['movie','tv'].map(t=>_mtJ(base(t)+'&sort_by=popularity.desc&vote_count.gte=150&page=2').then(d=>_mtLista(d,t)))).then(([a,b])=>_mtOrdenarPorGusto([...a,...b]).slice(0,20)), {prevista:true}),
          _mtFilaAsync(`Series en ${n}`, _mtJ(base('tv')+'&sort_by=popularity.desc&page=2').then(d=>_mtLista(d,'tv'))),
          _mtFilaAsync(`Películas en ${n}`, _mtJ(base('movie')+'&sort_by=popularity.desc&page=2').then(d=>_mtLista(d,'movie'))),
          _mtFilaAsync(`Las mejor valoradas de ${n}`, _mtJ(base('movie')+'&sort_by=vote_average.desc&vote_count.gte=800').then(d=>_mtLista(d,'movie'))));
      };
      const chips = _mtE('div',{class:'mt-chips'}, plats.map(([id,n])=>_mtE('button',{type:'button',class:'mt-chip','data-id':id,onclick:()=>{ MT.plat = id; pintar(); }}, n)));
      vista.append(_mtE('section',{class:'mt-fila mt-cab-vista'}, _mtE('h2',{class:'mt-fila-tit'},'Por plataforma'), chips), filas);
      pintar();
    }
    const _mtIntercalar = (a,b)=>{ const r = []; for(let i=0;i<Math.max(a.length,b.length);i++){ if(a[i]) r.push(a[i]); if(b[i]) r.push(b[i]); } return r; };

    async function _mtVistaLista(vista, vivo){
      const estado = _mtE('p',{class:'mt-sub'},'Cargando tu lista…');
      const tabs = [['pend','Pendientes'],['vistas','Vistas'],['series','Series'],['todo','Todo']];
      const chips = _mtE('div',{class:'mt-chips'});
      const rejilla = _mtE('div',{class:'mt-rejilla'});
      const estrenos = _mtE('section',{class:'mt-fila',hidden:true});
      vista.append(_mtE('section',{class:'mt-fila mt-cab-vista'}, _mtE('div',{class:'mt-lista-cab'}, _mtE('div',{role:'heading','aria-level':'1',class:'mt-h1'},'Mi lista'), chips), estado), estrenos, rejilla);
      _mtEstrenosVisitado();
      _mtEstrenosCargar().then(l=>{ if(vivo()){ _mtPintarEstrenos(estrenos, l); _mtEstrenosVisitado(); } }).catch(()=>{});
      let filas = [];
      try{ filas = await _mlLeerTodo(sesionActual.user.id); }catch(e){ if(vivo()) estado.textContent = 'No se pudo cargar tu lista.'; return; }
      if(!vivo()) return;
      filas.sort((a,b)=>(b.id||0)-(a.id||0));
      const pintar = ()=>{
        chips.replaceChildren(...tabs.map(([v,n])=>_mtE('button',{type:'button',class:'mt-chip'+(MT.listaTab===v?' on':''),onclick:()=>{ MT.listaTab = v; pintar(); }}, n)));
        const f = filas.filter(x=>MT.listaTab==='pend' ? x.pendiente && !x.visto : MT.listaTab==='vistas' ? x.visto : MT.listaTab==='series' ? x.tipo==='tv' : true);
        estado.textContent = `${f.length} ${f.length===1?'título':'títulos'} · sincronizada con la web, el móvil y Android TV`;
        rejilla.replaceChildren(...f.slice(0,240).map(x=>{
          const it = _mtItem({id:x.tmdb_id, title:x.titulo, poster_path:x.poster_path, release_date:x.anio ? x.anio+'-01-01' : ''}, x.tipo);
          const c = _mtTarjeta(it);
          if(x.puntuacion) c.querySelector('.mt-poster').append(_mtE('span',{class:'mt-badge mt-badge-nota'},'★ '+x.puntuacion));
          return c;
        }));
      };
      pintar();
    }

    // ── Estrenos: capítulos de los últimos y próximos 30 días de tus series (Mi lista y «Seguir viendo») ──
    const MT_EST = {perfil:null, t:0, lista:null, prom:null, nuevos:0};
    const _mtEstClave = ()=>'cm:estrenosVisto:'+(perfilActivo||'x');
    function _mtEstrenosCargar(){
      if(!sesionActual) return Promise.resolve([]);
      if(MT_EST.perfil===perfilActivo && MT_EST.lista && Date.now()-MT_EST.t < 6*3600e3) return Promise.resolve(MT_EST.lista);
      if(MT_EST.prom && MT_EST.perfil===perfilActivo) return MT_EST.prom;
      MT_EST.perfil = perfilActivo;
      return (MT_EST.prom = (async ()=>{
        const uid = sesionActual.user.id;
        let filas = []; try{ filas = await _mlLeerTodo(uid); }catch(e){}
        const {data} = await sb.from('mi_progreso').select('tmdb_id,tipo').eq('user_id', uid).eq('perfil_id', perfilActivo).eq('tipo','tv').order('actualizado',{ascending:false}).limit(40).then(r=>r, ()=>({}));
        const ids = [...new Set([...filas.filter(x=>x.tipo==='tv' && (x.pendiente || x.visto)).map(x=>x.tmdb_id), ...(data||[]).map(x=>x.tmdb_id)])].slice(0,60);
        const hoy = new Date(); hoy.setHours(0,0,0,0);
        const dias = f => Math.round((new Date(f+'T00:00:00') - hoy)/864e5);
        const todos = [];
        for(let i=0;i<ids.length;i+=6){
          await Promise.all(ids.slice(i,i+6).map(async id=>{
            try{
              const d = await _tmdbJson(`/tv/${id}`);
              ['last_episode_to_air','next_episode_to_air'].forEach(k=>{
                const e = d && d[k]; if(!e || !e.air_date) return;
                const n = dias(e.air_date); if(Math.abs(n) > 30) return;
                todos.push({id, titulo:d.name||'', poster:d.poster_path||'', fondo:d.backdrop_path||'', img:e.still_path||d.backdrop_path||'',
                  season:e.season_number, episode:e.episode_number, nombre:e.name||'', fecha:e.air_date, dias:n});
              });
            }catch(e){}
          }));
        }
        const l = [...todos.filter(x=>x.dias<=0).sort((a,b)=>b.dias-a.dias), ...todos.filter(x=>x.dias>0).sort((a,b)=>a.dias-b.dias)];
        MT_EST.lista = l; MT_EST.t = Date.now(); MT_EST.prom = null;
        const ultima = Number(localStorage.getItem(_mtEstClave())||0);
        MT_EST.nuevos = l.filter(x=>x.dias<=0 && new Date(x.fecha+'T00:00:00').getTime() > ultima).length;
        _mtEstrenosPunto();
        return l;
      })().catch(e=>{ MT_EST.prom = null; throw e; }));
    }
    function _mtEstrenosVisitado(){ try{ localStorage.setItem(_mtEstClave(), String(Date.now())); }catch(e){} MT_EST.nuevos = 0; _mtEstrenosPunto(); }
    function _mtEstrenosPunto(){ document.querySelector('#mt .mt-nav-b[data-v="lista"]')?.classList.toggle('mt-punto', MT_EST.nuevos > 0); }
    function _mtCuando(n, f){
      if(n===0) return 'Hoy'; if(n===-1) return 'Ayer'; if(n<0) return `Hace ${-n} días`; if(n===1) return 'Mañana';
      return new Date(f+'T00:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short'}).replace('.','');
    }
    function _mtPintarEstrenos(sec, l){
      if(!l || !l.length){ sec.hidden = true; return; }
      const scroller = _mtE('div',{class:'mt-scroller mt-anchas'}, l.map(x=>{
        const it = _mtItem({id:x.id, name:x.titulo, poster_path:x.poster, backdrop_path:x.fondo}, 'tv');
        return _mtE('button',{type:'button',class:'mt-ancha',onclick:()=>{
            if(x.dias<=0) mtVer({tipo:'tv', tmdbId:x.id, titulo:x.titulo, season:x.season, episode:x.episode, temporadas:[{n:x.season, count:Math.max(x.episode, 1)}]});
            else mtAbrirFicha(it);
          }},
          _mtE('div',{class:'mt-ancha-img'}, x.img ? _mtE('img',{loading:'lazy',src:_MT_IMG+'w500'+x.img,alt:''}) : null,
            x.dias>0 ? _mtE('span',{class:'mt-badge'},'Próximo') : null),
          _mtE('span',{class:'mt-t-tit'}, x.titulo),
          _mtE('span',{class:'mt-t-sub'}, `T${x.season} · E${x.episode} · ${_mtCuando(x.dias, x.fecha)}`));
      }));
      sec.replaceChildren(_mtE('h2',{class:'mt-fila-tit'},'Estrenos'), _mtScrollConFlechas(scroller));
      sec.hidden = false;
    }

    function _mtVistaBuscar(vista, vivo){
      const input = _mtE('input',{type:'search',class:'mt-buscar-in',placeholder:'Película, serie…',enterkeyhint:'search','aria-label':'Buscar',autocomplete:'off'});
      const tit = _mtE('h2',{class:'mt-fila-tit'},'Lo más visto hoy');
      const rejilla = _mtE('div',{class:'mt-rejilla'});
      vista.append(_mtE('section',{class:'mt-fila mt-cab-vista'}, _mtE('div',{class:'mt-buscar'}, input), tit), rejilla);
      const pintar = items=>rejilla.replaceChildren(...(_mtInfantil() ? items.filter(_mtKidsApto) : items).map(it=>_mtTarjeta(it)));
      const inicial = ()=>(_mtInfantil() ? _MT_K_FILAS.pixar[1]().then(a=>_MT_K_FILAS.series[1]().then(b=>_mtIntercalar(a,b))) : _mtJ('/trending/all/day&language=es-ES').then(d=>_mtLista(d)))
        .then(l=>{ if(vivo() && !input.value.trim()){ tit.textContent = 'Lo más visto hoy'; pintar(l.filter(x=>x.poster)); } }).catch(()=>{});
      let tm = null, n = 0;
      input.addEventListener('input', ()=>{
        clearTimeout(tm);
        const q = input.value.trim();
        if(!q){ inicial(); return; }
        tm = setTimeout(async ()=>{
          const mi = ++n;
          try{
            const d = await _tmdbJson(`/search/multi&language=es-ES&include_adult=false&query=${encodeURIComponent(q)}`);
            if(mi!==n || !vivo()) return;
            const items = _mtLista(d).filter(x=>x.poster && (!_mtInfantil() || _mtKidsApto(x))).sort((a,b)=>(b.raw.popularity||0)-(a.raw.popularity||0));
            tit.textContent = items.length ? `Resultados para «${q}»` : `Sin resultados para «${q}»`;
            pintar(items);
          }catch(e){ if(mi===n) tit.textContent = 'No se pudo buscar. Revisa la conexión.'; }
        }, 320);
      });
      inicial();
      if(!_mtMovil()) setTimeout(()=>input.focus(), 50);
    }

    // ── Portada grande (carrusel con tráiler mudo) ──
    function _mtParaHero(){ if(MT.hero){ MT.hero.parar(); MT.hero = null; } if(MT.dest){ _mtDestParar(MT.dest); MT.dest = null; } }
    function _mtHero(items, etiqueta){
      if(!items.length) return _mtE('div',{});
      let i = 0, tmPasar = null, tmTrailer = null, x0 = null;
      const fondo = _mtE('div',{class:'mt-hero-fondo'});
      const video = _mtE('div',{class:'mt-hero-video'});
      const info = _mtE('div',{class:'mt-hero-info'});
      const puntos = _mtE('div',{class:'mt-hero-puntos'}, items.map((_,k)=>_mtE('span',{class:'mt-punto'})));
      const hero = _mtE('section',{class:'mt-hero',tabindex:'0',role:'button'},
        fondo, video, _mtE('div',{class:'mt-hero-velo'}), info, puntos,
        _mtE('button',{type:'button',class:'mt-hero-flecha izq','aria-label':'Anterior',onclick:e=>{ e.stopPropagation(); ir(i-1); }},'‹'),
        _mtE('button',{type:'button',class:'mt-hero-flecha der','aria-label':'Siguiente',onclick:e=>{ e.stopPropagation(); ir(i+1); }},'›'));
      hero.addEventListener('click', ()=>mtAbrirFicha(items[i]));
      hero.addEventListener('keydown', e=>{ if(e.key==='Enter'){ mtAbrirFicha(items[i]); } else if(e.key==='ArrowRight'){ ir(i+1); } else if(e.key==='ArrowLeft'){ ir(i-1); } });
      hero.addEventListener('touchstart', e=>{ x0 = e.touches[0].clientX; }, {passive:true});
      hero.addEventListener('touchend', e=>{ if(x0==null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if(Math.abs(dx)>45){ e.preventDefault(); ir(i + (dx<0 ? 1 : -1)); } });
      const quitarVideo = ()=>{ clearTimeout(tmTrailer); video.classList.remove('on'); video.replaceChildren(); };
      function ir(k){
        i = (k + items.length) % items.length;
        const it = items[i];
        quitarVideo();
        const img = new Image(); img.alt = ''; img.className = 'mt-hero-img';
        img.src = _MT_IMG + _mtFondoTam() + it.fondo;
        img.onload = ()=>{ fondo.replaceChildren(img); requestAnimationFrame(()=>img.classList.add('on')); };
        const pct = Math.round(it.voto*10), hoy = new Date().toISOString().slice(0,10);
        const lbl = it.fecha > hoy ? 'Próximamente' : etiqueta(i);
        const tituloEl = _mtE('h2',{class:'mt-hero-titulo'}, it.titulo);
        info.replaceChildren(
          tituloEl,
          _mtE('span',{class:'mt-tag'+(i===0 && it.fecha<=hoy ? ' mt-tag-rojo' : '')}, lbl),
          _mtE('div',{class:'mt-meta'},
            [it.tipo==='tv' ? 'Serie' : 'Película', _mtGen(it.generos[0]), it.anio].filter(Boolean).join('  ·  '),
            pct ? _mtE('span',{class:'mt-pct'+(pct>=70?' alta':'')}, ` ${pct} %`) : null),
          _mtE('p',{class:'mt-hero-resumen'}, it.resumen),
          _mtE('div',{class:'mt-hero-acc'},
            _mtE('button',{type:'button',class:'mt-btn mt-btn-prim',onclick:e=>{ e.stopPropagation(); mtVerItem(it); }}, _mtIc('play'), 'Ver'),
            _mtE('button',{type:'button',class:'mt-btn',onclick:e=>{ e.stopPropagation(); mtAbrirFicha(it); }}, _mtIc('info'), 'Más info')));
        _mtLogo(it).then(src=>{ if(src && items[i]===it) tituloEl.replaceChildren(_mtE('img',{class:'mt-logo-img',src,alt:it.titulo})); });
        puntos.querySelectorAll('.mt-punto').forEach((p,k)=>p.classList.toggle('on', k===i));
        clearTimeout(tmPasar); tmPasar = setTimeout(()=>ir(i+1), 14000);
        // Tráiler mudo de fondo a los 3 s (no con «ahorro de datos»)
        if(!(navigator.connection && navigator.connection.saveData)){
          tmTrailer = setTimeout(async ()=>{
            const key = await _mtTrailer(it);
            if(!key || items[i]!==it || !MT.hero || MT.hero.el!==hero) return;
            const p = new URLSearchParams({autoplay:'1', mute:'1', controls:'0', loop:'1', playlist:key, playsinline:'1', rel:'0', modestbranding:'1', iv_load_policy:'3', disablekb:'1', fs:'0'});
            video.replaceChildren(_mtE('iframe',{src:`https://www.youtube-nocookie.com/embed/${encodeURIComponent(key)}?${p}`,allow:'autoplay; encrypted-media',tabindex:'-1','aria-hidden':'true',title:'Tráiler'}));
            setTimeout(()=>{ if(items[i]===it) { video.classList.add('on'); clearTimeout(tmPasar); tmPasar = setTimeout(()=>ir(i+1), 40000); } }, 4200);   // tras los botones que YouTube enseña al empezar
          }, 3000);
        }
      }
      MT.hero = {el:hero, parar:()=>{ clearTimeout(tmPasar); quitarVideo(); }};
      ir(0);
      return hero;
    }
    async function _mtLogo(it){
      const k = it.tipo+':'+it.id;
      if(!MT.logos.has(k)) MT.logos.set(k, _mtJ(`/${it.tipo}/${it.id}/images&include_image_language=es,en,null`).then(d=>{
        const l = d.logos||[]; const e = l.find(x=>x.iso_639_1==='es') || l.find(x=>x.iso_639_1==='en') || l.find(x=>x.iso_639_1===null) || l[0];
        return e ? _MT_IMG+'w500'+e.file_path : null;
      }).catch(()=>null));
      return MT.logos.get(k);
    }
    async function _mtTrailer(it){
      try{
        const d = await _mtJ(`/${it.tipo}/${it.id}/videos&include_video_language=es,en`);
        const v = (d.results||[]).filter(x=>x.site==='YouTube' && x.key && /Trailer|Teaser/.test(x.type))
          .sort((a,b)=>((b.type==='Trailer')-(a.type==='Trailer')) || ((b.iso_639_1==='es')-(a.iso_639_1==='es')))[0];
        return v ? v.key : null;
      }catch(e){ return null; }
    }

    // ── Filas y tarjetas ──
    function _mtFilaAsync(titulo, promesa, opc={}){
      const scroller = _mtE('div',{class:'mt-scroller'+(opc.top?' mt-top':'')}, Array.from({length:7},()=>_mtE('div',{class:'mt-tarjeta mt-esqueleto'}, _mtE('div',{class:'mt-poster'}))));
      const sec = _mtE('section',{class:'mt-fila'}, _mtE('h2',{class:'mt-fila-tit'}, titulo), _mtScrollConFlechas(scroller));
      Promise.resolve(promesa).then(items=>{
        items = (items||[]).filter(x=>x && x.poster);
        if(!items.length){ sec.remove(); return; }
        scroller.replaceChildren(...items.map((it,k)=>_mtTarjeta(it, {...opc, n:k+1})));
      }).catch(()=>sec.remove());
      return sec;
    }
    function _mtScrollConFlechas(scroller){
      const caja = _mtE('div',{class:'mt-scroll-caja'}, scroller);
      if(!_mtMovil()){
        const mover = d=>scroller.scrollBy({left:d*scroller.clientWidth*0.8, behavior:'smooth'});
        caja.append(_mtE('button',{type:'button',class:'mt-sflecha izq','aria-label':'Anteriores',onclick:()=>mover(-1)},'‹'),
          _mtE('button',{type:'button',class:'mt-sflecha der','aria-label':'Siguientes',onclick:()=>mover(1)},'›'));
      }
      return caja;
    }
    function _mtTarjeta(it, opc={}){
      const poster = _mtE('div',{class:'mt-poster'},
        _mtE('img',{loading:'lazy',src:_MT_IMG+'w342'+it.poster,alt:''}),
        it.tipo==='tv' ? _mtE('span',{class:'mt-cinta'},'SERIE') : null);
      const sub = _mtE('span',{class:'mt-t-sub'}, it.anio ? _mtE('span',{}, it.anio) : null,
        it.voto>0 ? _mtE('span',{class:'mt-t-nota'}, _mtIc('estrella'), _notaFmt(it.voto)) : null);
      _mtPonerPrevista(sub, it);
      const info = _mtE('span',{class:'mt-t-info'}, _mtE('span',{class:'mt-t-tit'}, it.titulo), sub);
      return _mtE('button',{type:'button',class:'mt-tarjeta','data-k':`${it.id}-${it.tipo}`,onclick:e=>{ MT.origen = e.currentTarget.querySelector('.mt-poster') || e.currentTarget; mtAbrirFicha(it); }},
        opc.top ? _mtE('span',{class:'mt-num'+(opc.n<=3?' mt-num-podio':''),'aria-hidden':'true'}, String(opc.n)) : null,
        opc.top ? _mtE('span',{class:'mt-top-col'}, poster, info) : poster,
        opc.top ? null : info);
    }
    // Tu nota prevista, con un corazón rojo junto a la nota del público
    function _mtPonerPrevista(sub, it){
      if(!sub || sub.querySelector('.mt-t-prev')) return;
      const v = _mtPrevista(it);
      if(v!=null) sub.append(_mtE('span',{class:'mt-t-prev'}, _mtIc('corazon'), _notaFmt(v)));
    }
    // Cuando llega el modelo de tu nota prevista, se añade a los carteles ya pintados
    function _mtPonerBadges(){
      document.querySelectorAll('#mt .mt-tarjeta[data-k]').forEach(c=>_mtPonerPrevista(c.querySelector('.mt-t-sub'), MT.items.get(c.dataset.k)));
    }
    // «Seguir viendo» (el mismo de la tele y el móvil): toca para seguir justo donde lo dejaste
    async function _mtRellenarSeguir(sec){
      if(!sesionActual) return;
      const {data} = await sb.from('mi_progreso').select('*').eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).order('actualizado',{ascending:false}).limit(40).then(r=>r, ()=>({}));
      const vistos = new Set();
      const filas = (data||[]).filter(r=>{ const k = r.tipo+'-'+r.tmdb_id; if(vistos.has(k) || !(r.pos_seg>5)) return false; vistos.add(k); return true; }).slice(0,15);
      if(!filas.length){ sec.hidden = true; return; }
      const scroller = _mtE('div',{class:'mt-scroller mt-anchas'}, filas.map(r=>{
        const pct = r.dur_seg>0 ? Math.min(100, Math.max(2, r.pos_seg/r.dur_seg*100)) : 5;
        const quedan = r.dur_seg>0 ? Math.max(1, Math.round((r.dur_seg-r.pos_seg)/60)) : null;
        const img = r.fondo ? _MT_IMG+'w500'+r.fondo : r.poster ? _MT_IMG+'w342'+r.poster : '';
        const it = _mtItem({id:r.tmdb_id, title:r.titulo, poster_path:r.poster, backdrop_path:r.fondo}, r.tipo);
        return _mtE('button',{type:'button',class:'mt-ancha','data-k':`${it.id}-${it.tipo}`,onclick:e=>{ MT.origen = e.currentTarget.querySelector('.mt-ancha-img') || e.currentTarget; mtAbrirFicha(it); }},
          _mtE('div',{class:'mt-ancha-img'}, img ? _mtE('img',{loading:'lazy',src:img,alt:''}) : null, _mtE('div',{class:'mt-barra-prog'}, _mtE('i',{style:`width:${pct}%`}))),
          _mtE('span',{class:'mt-t-tit'}, r.titulo||''),
          _mtE('span',{class:'mt-t-sub'}, [r.tipo==='tv' ? `T${r.temporada} · E${r.episodio}` : 'Película', quedan ? `quedan ${quedan} min` : ''].filter(Boolean).join(' · ')));
      }));
      sec.replaceChildren(_mtE('h2',{class:'mt-fila-tit'},'Seguir viendo'), _mtScrollConFlechas(scroller));
      sec.hidden = false;
    }

    // ── Ficha ──
    async function mtAbrirFicha(it){
      if(!it) return;
      const turno = ++MT.fichaTurno;
      const box = document.getElementById('mt-ficha');
      if(!MT.ficha){ MT.scrollAntes = document.getElementById('mt').scrollTop; _mtPasoHistorial(); }
      MT.ficha = {it, d:null};
      if(MT.hero) MT.hero.parar();
      if(MT.dest) _mtDestParar(MT.dest);
      const nueva = box.hidden;
      box.hidden = false; box.scrollTop = 0; box.classList.remove('mt-f-abajo');
      if(nueva) _mtCrecerDesde(box); else MT.origen = null;
      document.documentElement.classList.add('mt-con-ficha');
      box.replaceChildren(
        it.fondo ? _mtE('div',{class:'mt-f-fondo'}, _mtE('img',{src:_MT_IMG+_mtFondoTam()+it.fondo,alt:''})) : _mtE('div',{class:'mt-f-fondo'}),
        _mtE('div',{class:'mt-f-velo'}),
        _mtE('button',{type:'button',class:'mt-f-cerrar','aria-label':'Volver',onclick:()=>mtCerrarFicha()},'‹'),
        _mtE('div',{class:'mt-f-cuerpo'}, _mtE('div',{role:'heading','aria-level':'1',class:'mt-f-titulo'}, it.titulo), _mtE('div',{class:'mt-f-cargando'}, _mtE('span',{class:'mt-spin'}))));
      let d;
      try{
        d = await _mtJ(`/${it.tipo}/${it.id}&language=es-ES&append_to_response=credits,recommendations,${it.tipo==='tv'?'content_ratings':'release_dates'}`);
      }catch(e){ if(turno===MT.fichaTurno){ _aviso('No se pudo abrir la ficha.', true); mtCerrarFicha(); } return; }
      if(turno!==MT.fichaTurno || !MT.ficha) return;
      if(_mtInfantil() && !_mtKidsAptoFicha(d, it.tipo)){ _aviso('No disponible en este perfil.'); mtCerrarFicha(); return; }
      MT.ficha.d = d;
      const f = MT.ficha;
      f.titulo = d.title || d.name || it.titulo;
      // Lo mismo que la ficha normal: así «Seguir viendo» guarda el cartel y la tele sabe qué estás viendo
      try{ peliculaActual = {...d, title:f.titulo, release_date:d.release_date||d.first_air_date, _tipo:it.tipo}; }catch(e){}
      if(it.tipo==='tv') f.temporadas = (d.seasons||[]).filter(s=>s.season_number>0 && s.episode_count>0).map(s=>({n:s.season_number, count:s.episode_count, nombre:s.name}));
      _mtPintarFicha(f, turno);
    }
    function mtCerrarFicha(sinScroll){
      if(!MT.ficha) return;
      MT.fichaTurno++;
      try{ MT.ficha.pararVideo && MT.ficha.pararVideo(); }catch(e){}
      MT.ficha = null;
      const box = document.getElementById('mt-ficha');
      box.hidden = true; box.replaceChildren();
      document.documentElement.classList.remove('mt-con-ficha');
      try{ peliculaActual = MT.pelAntes; }catch(e){}
      if(!sinScroll && MT.scrollAntes!=null) document.getElementById('mt').scrollTop = MT.scrollAntes;
    }
    function _mtPintarFicha(f, turno){
      const d = f.d, it = f.it, tv = it.tipo==='tv';
      const box = document.getElementById('mt-ficha');
      const fondo = d.backdrop_path || it.fondo;
      const anio = (d.release_date||d.first_air_date||'').slice(0,4);
      const dur = !tv && d.runtime ? `${Math.floor(d.runtime/60)} h ${d.runtime%60} min` : '';
      const edad = _mtEdad(d, tv);
      const tituloEl = _mtE('div',{role:'heading','aria-level':'1',class:'mt-f-titulo'}, f.titulo);
      f.botones = _mtE('div',{class:'mt-f-botones'});
      f.prog = _mtE('div',{class:'mt-f-prog',hidden:true});
      f.nota = _mtE('div',{class:'mt-f-notas'});
      const quien = tv ? (d.created_by||[]).map(c=>c.name).slice(0,3) : (d.credits && d.credits.crew || []).filter(c=>c.job==='Director').map(c=>c.name).slice(0,3);
      box.replaceChildren(
        _mtE('div',{class:'mt-f-fondo'}, fondo ? _mtE('img',{src:_MT_IMG+_mtFondoTam()+fondo,alt:''}) : null),
        _mtE('div',{class:'mt-f-velo'}), _mtE('div',{class:'mt-f-tinte'}),
        _mtE('button',{type:'button',class:'mt-f-cerrar','aria-label':'Volver',onclick:()=>mtCerrarFicha()},'‹'),
        _mtE('div',{class:'mt-f-cuerpo'},
          tituloEl,
          _mtE('div',{class:'mt-f-meta'},
            d.vote_average ? _mtE('span',{class:'mt-f-estrella'}, '★ '+d.vote_average.toFixed(1).replace('.',',')) : null,
            anio ? _mtE('span',{}, anio) : null,
            dur ? _mtE('span',{}, dur) : null,
            tv && d.number_of_seasons ? _mtE('span',{}, d.number_of_seasons+(d.number_of_seasons===1?' temporada':' temporadas')) : null,
            edad ? _mtE('span',{class:'mt-f-edad'}, edad) : null,
            tv && /Ended|Canceled/.test(d.status||'') ? _mtE('span',{class:'mt-f-estado'}, d.status==='Ended' ? 'Finalizada' : 'Cancelada') : null),
          _mtE('div',{class:'mt-f-generos'}, (d.genres||[]).slice(0,3).map(g=>g.name).join('  ·  ')),
          f.nota,
          d.tagline ? _mtE('p',{class:'mt-f-frase'}, `«${d.tagline}»`) : null,
          d.overview ? _mtE('p',{class:'mt-f-resumen'}, d.overview) : null,
          f.botones, f.prog,
          quien.length ? _mtE('p',{class:'mt-f-quien'}, (tv ? 'Creada por: ' : 'Dirección: ') + quien.join(', ')) : null),
        _mtE('div',{class:'mt-f-mas',id:'mt-f-mas'}));
      _mtLogo({tipo:it.tipo, id:it.id}).then(src=>{ if(src && MT.ficha===f) tituloEl.replaceChildren(_mtE('img',{class:'mt-logo-img',src,alt:f.titulo})); });
      box.style.removeProperty('--mt-tinte');
      const poster = d.poster_path || it.poster;
      if(poster && typeof _extraerColorPoster==='function') _extraerColorPoster(_MT_IMG+'w92'+poster).then(c=>{ if(c && MT.ficha===f) box.style.setProperty('--mt-tinte', `${c.r},${c.g},${c.b}`); });
      _mtPintarProgresoFicha(f);
      _mtNotasFicha(f);
      _mtFichaVivo(f, box);
      const mas = document.getElementById('mt-f-mas');
      if(tv && f.temporadas && f.temporadas.length) mas.append(_mtTemporadas(f));
      const reparto = (d.credits && d.credits.cast || []).filter(p=>p.profile_path).slice(0,16);
      if(reparto.length && !_mtInfantil()) mas.append(_mtE('section',{class:'mt-fila'}, _mtE('h2',{class:'mt-fila-tit'},'Reparto'),
        _mtScrollConFlechas(_mtE('div',{class:'mt-scroller mt-reparto'}, reparto.map(p=>_mtE('div',{class:'mt-persona'},
          _mtE('img',{loading:'lazy',src:_MT_IMG+'w185'+p.profile_path,alt:''}), _mtE('span',{class:'mt-t-tit'}, p.name), _mtE('span',{class:'mt-t-sub'}, p.character||'')))))));
      if(!tv && d.belongs_to_collection){
        const col = d.belongs_to_collection;
        mas.append(_mtFilaAsync(col.name, _mtJ(`/collection/${col.id}&language=es-ES`).then(c=>(c.parts||[]).sort((a,b)=>(a.release_date||'9').localeCompare(b.release_date||'9')).map(r=>_mtItem(r,'movie')).filter(x=>!_mtInfantil() || _mtKidsApto(x)))));
      }
      const recs = _mtLista(d.recommendations).filter(x=>!_mtInfantil() || _mtKidsApto(x));
      if(recs.length) mas.append(_mtFilaAsync(tv ? 'Más series como esta' : 'Más como esta', Promise.resolve(recs), {prevista:true}));
    }
    function _mtEdad(d, tv){
      try{
        if(tv){ const r = (d.content_ratings && d.content_ratings.results || []); const x = r.find(c=>c.iso_3166_1==='ES') || r.find(c=>c.iso_3166_1==='US'); return x && x.rating ? (/^\d+$/.test(x.rating) ? x.rating+'+' : x.rating) : ''; }
        const r = (d.release_dates && d.release_dates.results || []).find(c=>c.iso_3166_1==='ES');
        const c = r && (r.release_dates||[]).map(x=>x.certification).find(Boolean);
        return c ? (/^\d+$/.test(c) ? c+'+' : c) : '';
      }catch(e){ return ''; }
    }
    // Tu nota (si ya la has visto) o la que le pondrías, y si está en tu lista
    async function _mtNotasFicha(f){
      const it = f.it;
      let fila = null;
      try{ const {data} = await sb.from('mi_biblioteca').select('visto,pendiente,puntuacion').eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).eq('tmdb_id', it.id).eq('tipo', it.tipo).maybeSingle(); fila = data; }catch(e){}
      if(MT.ficha!==f) return;
      f.enLista = !!(fila && fila.pendiente);
      f.visto = !!(fila && fila.visto);
      f.miNota = fila && fila.puntuacion;
      if(f.miNota) f.nota.replaceChildren(_mtE('span',{class:'mt-f-minota'}, 'Tu nota ', _mtE('b',{}, String(f.miNota))));
      else {
        const v = _mtPrevista({...it, generos:(f.d.genres||[]).map(g=>g.id), voto:f.d.vote_average, fecha:f.d.release_date||f.d.first_air_date||'', raw:f.d});
        if(v!=null) f.nota.replaceChildren(_mtE('span',{class:'mt-f-prevista'}, 'Para ti ', _mtE('b',{}, _notaFmt(v))));
      }
      _mtBotonesFicha(f);
    }
    // Por dónde vas: en películas, el minuto; en series, el capítulo
    async function _mtPintarProgresoFicha(f){
      const it = f.it;
      let pos = 0, dur = 0, season = null, episode = null;
      try{
        if(it.tipo==='movie'){
          const local = _progLocalLeer(_progKey({tipo:'movie', tmdbId:it.id})); pos = local.s;
          const {data} = await sb.from('mi_progreso').select('pos_seg,dur_seg,actualizado').eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).eq('clave','movie-'+it.id).maybeSingle();
          if(data){ if((Date.parse(data.actualizado||'')||0) > local.t) pos = data.pos_seg; dur = data.dur_seg||0; }   // manda lo último que viste
        }else{
          const {data} = await sb.from('mi_progreso').select('temporada,episodio,pos_seg,dur_seg').eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).eq('tmdb_id', it.id).eq('tipo','tv').order('actualizado',{ascending:false}).limit(1);
          const r = data && data[0];
          if(r){ season = r.temporada; episode = r.episodio; pos = r.pos_seg||0; dur = r.dur_seg||0; f.empezada = true; }
        }
      }catch(e){}
      if(MT.ficha!==f) return;
      f.pos = pos; f.dur = dur;
      if(it.tipo==='tv'){
        const t0 = (f.temporadas||[])[0];
        f.season = season || (t0 ? t0.n : 1); f.episode = episode || 1;
      }
      const pct = dur>0 ? Math.min(100, pos/dur*100) : 0;
      if(pos>60 && (!dur || pct<95)){
        const quedan = dur ? Math.max(1, Math.round((dur-pos)/60)) : null;
        f.prog.replaceChildren(_mtE('div',{class:'mt-barra-prog'}, _mtE('i',{style:`width:${Math.max(2,pct)}%`})),
          _mtE('span',{}, [it.tipo==='tv' ? `T${f.season} · E${f.episode}` : '', quedan ? `quedan ${quedan} min` : 'empezada'].filter(Boolean).join(' · ')));
        f.prog.hidden = false;
      }else f.prog.hidden = true;
      _mtBotonesFicha(f);
    }
    function _mtCtx(f, season, episode){
      const it = f.it, ctx = {tipo:it.tipo, tmdbId:it.id, titulo:f.titulo || it.titulo};
      if(it.tipo==='tv'){
        ctx.temporadas = (f.temporadas && f.temporadas.length) ? f.temporadas.map(t=>({n:t.n, count:t.count})) : [{n:1, count:30}];
        ctx.season = season ?? f.season ?? ctx.temporadas[0].n;
        ctx.episode = episode ?? f.episode ?? 1;
      }
      return ctx;
    }
    function _mtBotonesFicha(f){
      if(MT.ficha!==f || !f.botones || f.pos==null) return;
      const tv = f.it.tipo==='tv', empezado = f.pos>60 && !(f.dur && f.pos/f.dur>0.95);
      const cap = tv ? ` T${f.season} · E${f.episode}` : '';
      const d = f.d, o = {id:f.it.id, tipo:f.it.tipo, t:f.titulo, poster:d.poster_path, f:d.release_date||d.first_air_date};
      const lista = _mtE('button',{type:'button',class:'mt-btn'+(f.enLista?' on':''),onclick:async ev=>{
        const b = ev.currentTarget; b.disabled = true;
        const ok = await _lpGuardar(o, {pendiente:!f.enLista}, null);
        b.disabled = false;
        if(ok){ f.enLista = !f.enLista; _aviso(f.enLista ? `«${f.titulo}» en tu lista` : `«${f.titulo}» fuera de tu lista`); _mtBotonesFicha(f); _mtFocoBoton(f, 'lista'); }
      },'data-b':'lista'}, _mtIc(f.enLista ? 'ok' : 'mas'), 'Mi lista');
      // Marcar vista y, una vez vista, tu nota
      const prevista = ()=>_mtPrevista({...f.it, generos:(d.genres||[]).map(g=>g.id), voto:d.vote_average, fecha:d.release_date||d.first_air_date||'', raw:d});
      const nota = ()=>_mtPanelNota(f.titulo, f.miNota ? null : prevista(), async n=>{
        const ok = await _mtGuardarNota(o, n);
        if(ok && MT.ficha===f){ f.miNota = n; f.visto = true; f.nota.replaceChildren(_mtE('span',{class:'mt-f-minota'}, 'Tu nota ', _mtE('b',{}, String(n)))); _mtBotonesFicha(f); }
        return ok;
      }, f.miNota || null);
      const vista = f.visto
        ? _mtE('button',{type:'button',class:'mt-btn','data-b':'vista',onclick:nota}, _mtIc('estrella'), f.miNota ? `Tu nota ${f.miNota}` : 'Tu nota')
        : _mtE('button',{type:'button',class:'mt-btn','data-b':'vista',onclick:async ev=>{
            const b = ev.currentTarget; b.disabled = true;
            const ok = await _lpGuardar(o, {visto:true}, null);
            b.disabled = false;
            if(ok && MT.ficha===f){ f.visto = true; f.enLista = false; _mtBotonesFicha(f); _mtFocoBoton(f, 'vista'); if(!tv) nota(); }
          }}, _mtIc('ok'), 'Marcar vista');
      const fuentes = _mtE('button',{type:'button',class:'mt-btn','data-b':'fuentes',onclick:()=>abrirFuentes(_mtCtx(f))},'Fuentes');
      const trailer = _mtE('button',{type:'button',class:'mt-btn mt-btn-ico',title:'Tráiler','aria-label':'Ver el tráiler','data-b':'trailer',onclick:()=>_mtVerTrailer(f)}, _mtIc('video'), _mtE('span',{class:'mt-btn-ico-t'},'Tráiler'));
      f.prog.hidden = true;
      if(empezado){
        const pct = f.dur>0 ? Math.min(100, Math.max(2, f.pos/f.dur*100)) : 0;
        const quedan = f.dur ? Math.max(1, Math.round((f.dur-f.pos)/60)) : null;
        f.botones.replaceChildren(
          _mtE('div',{class:'mt-f-fila1'},
            _mtE('button',{type:'button',class:'mt-btn mt-btn-prim mt-btn-ver mt-btn-ancho','data-b':'ver',onclick:()=>mtVer(_mtCtx(f))}, _mtIc('play'), 'Reanudar'+cap),
            _mtE('div',{class:'mt-f-reanudar'},
              pct ? _mtE('div',{class:'mt-barra-prog'}, _mtE('i',{style:`width:${pct}%`})) : null,
              _mtE('span',{}, quedan ? `Quedan ${_mtDur(quedan)}` : 'Empezada'))),
          _mtE('div',{class:'mt-f-fila2'},
            _mtE('button',{type:'button',class:'mt-btn','data-b':'cero',onclick:()=>mtVer({..._mtCtx(f), desdeCero:true})}, _mtIc('reinicio'), 'Desde el principio'),
            fuentes, lista, vista, trailer));
      }else{
        f.botones.replaceChildren(_mtE('div',{class:'mt-f-fila2'},
          _mtE('button',{type:'button',class:'mt-btn mt-btn-prim mt-btn-ver','data-b':'ver',onclick:()=>mtVer(_mtCtx(f))}, _mtIc('play'), 'Ver'+cap),
          fuentes, lista, vista, trailer));
      }
      if(!_mtMovil() && !f.enfocado){ f.enfocado = true; f.botones.querySelector('.mt-btn').focus({preventScroll:true}); }
    }
    function _mtFocoBoton(f, b){ if(!_mtMovil()) f.botones.querySelector(`[data-b="${b}"]`)?.focus({preventScroll:true}); }
    async function _mtVerTrailer(f){
      const key = await _mtTrailer(f.it);
      if(!key){ _aviso('No hay tráiler para este título.'); return; }
      window._videosFicha = [{key, idioma:'es', tipo:'Tráiler', nombre:f.titulo}];
      abrirVideo(0);
    }
    // Temporadas y capítulos: toca un capítulo y empieza (con la mejor fuente)
    function _mtTemporadas(f){
      const chips = _mtE('div',{class:'mt-chips'});
      const eps = _mtE('div',{class:'mt-scroller mt-anchas mt-eps'});
      const titEps = _mtE('h2',{class:'mt-fila-tit'});
      const sec = _mtE('section',{class:'mt-fila'}, _mtE('h2',{class:'mt-fila-tit'},'Temporadas'), chips, titEps, _mtScrollConFlechas(eps));
      const elegir = async n=>{
        chips.querySelectorAll('.mt-chip').forEach(c=>c.classList.toggle('on', +c.dataset.n===n));
        titEps.textContent = `Capítulos de la temporada ${n}`;
        eps.replaceChildren(...Array.from({length:4},()=>_mtE('div',{class:'mt-ancha mt-esqueleto'}, _mtE('div',{class:'mt-ancha-img'}))));
        let d; try{ d = await _mtJ(`/tv/${f.it.id}/season/${n}&language=es-ES`); }catch(e){ eps.replaceChildren(_mtE('p',{class:'mt-sub'},'No se pudieron cargar los capítulos.')); return; }
        if(MT.ficha!==f) return;
        const hoy = new Date().toISOString().slice(0,10);
        eps.replaceChildren(...(d.episodes||[]).map(ep=>{
          const futuro = ep.air_date && ep.air_date > hoy;
          const actual = !!f.empezada && f.season===n && f.episode===ep.episode_number;
          return _mtE('button',{type:'button',class:'mt-ancha'+(actual?' actual':''),disabled:futuro||null,
            onclick:()=>mtVer(_mtCtx(f, n, ep.episode_number))},
            _mtE('div',{class:'mt-ancha-img'}, ep.still_path ? _mtE('img',{loading:'lazy',src:_MT_IMG+'w300'+ep.still_path,alt:''}) : null,
              _mtE('span',{class:'mt-ep-play','aria-hidden':'true'},'▶'),
              actual && f.dur ? _mtE('div',{class:'mt-barra-prog'}, _mtE('i',{style:`width:${Math.min(100,Math.max(2,f.pos/f.dur*100))}%`})) : null),
            _mtE('span',{class:'mt-t-tit'}, `${ep.episode_number}. ${ep.name||''}`),
            _mtE('span',{class:'mt-t-sub'}, futuro ? 'Se estrena el '+new Date(ep.air_date).toLocaleDateString('es-ES',{day:'numeric',month:'long'}) : [ep.runtime ? ep.runtime+' min' : '', actual ? 'por aquí vas' : ''].filter(Boolean).join(' · ')));
        }));
        // el capítulo por el que vas, a la vista (solo en horizontal: la ficha no se mueve)
        const act = eps.querySelector('.actual'); if(act) eps.scrollLeft = Math.max(0, act.offsetLeft - eps.clientWidth/2 + act.offsetWidth/2);
      };
      chips.append(...f.temporadas.map(t=>_mtE('button',{type:'button',class:'mt-chip','data-n':t.n,onclick:()=>elegir(t.n)}, 'Temporada '+t.n)));
      // Se abre por la temporada en la que vas
      const esperar = setInterval(()=>{ if(MT.ficha!==f){ clearInterval(esperar); return; } if(f.season!=null){ clearInterval(esperar); elegir(f.season); } }, 150);
      return sec;
    }

    // ── Ver: busca la mejor fuente que se ve en este aparato y empieza ──
    function mtVer(ctx){
      _mtVisorPreparar();
      const alAddon = _mtCargaCine(ctx);
      _mtCargando(true, 'Buscando la mejor fuente…');
      verDirecto(ctx, t=>{ const x = document.getElementById('mt-cargando-txt'); if(x) x.textContent = t; }, alAddon)
        .then(()=>_mtCargando(false)).catch(e=>{ _mtCargando(false); _aviso('No se pudo empezar: '+(e && e.message || 'error'), true); });
    }
    // Desde la portada: hace falta la ficha (temporadas, por dónde vas) antes de elegir capítulo
    async function mtVerItem(it){
      if(it.tipo==='movie'){ mtVer({tipo:'movie', tmdbId:it.id, titulo:it.titulo}); return; }
      await mtAbrirFicha(it);
      const f = MT.ficha; if(!f) return;
      const t0 = Date.now();
      const esperar = setInterval(()=>{
        if(MT.ficha!==f){ clearInterval(esperar); return; }
        if(f.pos!=null && f.season!=null){ clearInterval(esperar); mtVer(_mtCtx(f)); }
        else if(Date.now()-t0>6000) clearInterval(esperar);
      }, 150);
    }
    function _mtCargando(on, txt){
      const c = document.getElementById('mt-cargando'); if(!c) return;
      if(txt) document.getElementById('mt-cargando-txt').textContent = txt;
      c.hidden = !on;
    }
