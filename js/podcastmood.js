// CineMood · PodcastMood: podcasts en español (directorio de Apple, sin clave), episodios de tus películas y «Mi lista» de audio
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    const POD_TEMAS = [['Cine y series','1309'],['Humor','1303'],['Historia','1487'],['Sucesos','1488'],['Noticias','1489'],['Sociedad y cultura','1324'],['Deportes','1545'],['Ciencia','1533'],['Tecnología','1318'],['Música','1310'],['Ficción','1483'],['Economía','1321'],['Salud','1512'],['Educación','1304'],['Arte y libros','1301'],['Ocio','1502'],['Infantil','1305'],['Religión','1314']];
    // Subtemas oficiales del directorio
    const POD_SUB = {
      1309:[['Críticas de cine',1563],['Historia del cine',1564],['Entrevistas de cine',1565],['Series y TV',1561],['Detrás de cámaras',1562]],
      1303:[['Entrevistas con humor',1496],['Improvisación',1495],['Comedia en vivo',1497]],
      1489:[['Diarias',1526],['Política',1527],['Tertulia',1530],['Deportivas',1529],['Tecnología',1528],['Economía',1490],['Famosos',1531]],
      1324:[['Documental',1543],['Relaciones',1544],['Filosofía',1443],['Viajes',1320],['Diarios personales',1302]],
      1545:[['Fútbol',1546],['Baloncesto',1548],['Running',1551],['Tenis',1556],['Aventura',1559],['Lucha libre',1555]],
      1533:[['Astronomía',1538],['Naturaleza',1537],['Física',1542],['Ciencias de la vida',1541],['Ciencias sociales',1535],['Matemáticas',1536]],
      1310:[['Historia de la música',1524],['Entrevistas',1525],['Comentando discos',1523]],
      1483:[['Drama',1484],['Ciencia ficción',1485],['Comedia',1486]],
      1321:[['Inversión',1412],['Emprender',1493],['Marketing',1492],['Profesiones',1410],['Gestión',1491]],
      1512:[['Salud mental',1517],['En forma',1514],['Nutrición',1515],['Medicina',1518],['Sexualidad',1516]],
      1304:[['Superación personal',1500],['Idiomas',1498],['Paso a paso',1499],['Cursos',1501]],
      1301:[['Libros',1482],['Gastronomía',1306],['Diseño',1402],['Moda y belleza',1459],['Artes escénicas',1405],['Artes visuales',1406]],
      1502:[['Videojuegos',1509],['Animación y manga',1510],['Juegos',1507],['Motor',1503],['Hogar y jardín',1508],['Aficiones',1505]],
      1305:[['Cuentos',1520],['Para padres y madres',1521],['Aprender',1519],['Mascotas',1522]],
      1314:[['Cristianismo',1439],['Espiritualidad',1444],['Budismo',1438],['Islam',1440],['Judaísmo',1441]]
    };
    // Según el ánimo: g son temas del directorio, b búsquedas
    const POD_ANIMOS = [
      {k:'reir', n:'Reírme', s:'Humor y charla', g:[1303,1496,1497], c:'#e7b44c', i:'<circle cx="12" cy="12" r="8.5"/><path d="M8 13.5a4.200 4.200 0 008 0M9 9.500h.01M15 9.500h.01"/>'},
      {k:'miedo', n:'Pasar miedo', s:'Terror y misterio', b:['relatos de terror','misterio'], c:'#b79cff', i:'<path d="M5.500 20V11a6.500 6.500 0 0113 0v9l-2.200-1.700L14.200 20 12 18.300 9.800 20l-2.100-1.700zM9.500 11h.01M14.500 11h.01"/>'},
      {k:'enganche', n:'Que enganche', s:'Crímenes y ficción', g:[1488,1483], c:'#ff3b30', i:'<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5.500 5.500"/>'},
      {k:'aprender', n:'Aprender algo', s:'Historia y ciencia', g:[1487,1533,1543], c:'#7cb4ff', i:'<path d="M12 6.500C10 5 7 4.700 4 5v13c3-.3 6 0 8 1.500 2-1.500 5-1.800 8-1.500V5c-3-.3-6 0-8 1.500zM12 6.500v13"/>'},
      {k:'animo', n:'Animarme', s:'Motivación', g:[1500], b:['motivación'], c:'#5be8a4', i:'<path d="M13 3L5 13.500h6L10 21l8.500-11h-6z"/>'},
      {k:'pensar', n:'Pensar', s:'Filosofía e ideas', g:[1443,1302], c:'#ff7a3d', i:'<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900V15h7v-1.100A6 6 0 0012 3z"/>'},
      {k:'calma', n:'Calmarme', s:'Meditación', b:['meditación guiada','mindfulness'], c:'#6fd3d0', i:'<path d="M12 19c-4 0-7-2-8-6 3 0 5 1 6 2-1-3 0-7 2-10 2 3 3 7 2 10 1-1 3-2 6-2-1 4-4 6-8 6z"/>'},
      {k:'dormir', n:'Dormir', s:'Se apaga en 30 min', b:['dormir','cuentos para dormir'], c:'#8f9bff', i:_AUI.luna, temp:30}
    ];
    const POD_PAISES = [['ES','España','Español'],['MX','México','Español'],['AR','Argentina','Español'],['CO','Colombia','Español'],['CL','Chile','Español'],['US','Estados Unidos','Inglés'],['GB','Reino Unido','Inglés'],['FR','Francia','Francés'],['IT','Italia','Italiano'],['PT','Portugal','Portugués'],['DE','Alemania','Alemán']];
    const podPais = ()=>auLeer('pais', 'ES');
    const _pN = s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');

    // ── Datos ──
    const _limpio = h=>{ const d = new DOMParser().parseFromString(String(h||'').replace(/<br\s*\/?>|<\/(p|li|div)>/gi,'\n'), 'text/html'); return d.body.textContent.replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n\n').trim(); };
    function _podItem(x){ return {id:String(x.collectionId||x.trackId), n:x.collectionName||x.trackName||'', a:x.artistName||'', l:x.artworkUrl600||x.artworkUrl100||'', feed:x.feedUrl||'', g:x.primaryGenreName||'', c:x.trackCount||0, gi:(x.genreIds||[]).join(',')}; }
    function _epItem(x){ return {t:'e', id:String(x.trackId), n:x.trackName||'', pod:x.collectionName||'', podId:String(x.collectionId||''), l:x.artworkUrl600||x.artworkUrl160||x.artworkUrl100||'', u:String(x.episodeUrl||x.previewUrl||'').replace(/^http:/,'https:'), d:Math.round((x.trackTimeMillis||0)/1000), f:x.releaseDate||'', desc:_limpio(x.description||x.shortDescription||''), web:x.trackViewUrl||'', gen:(x.genres||[]).map(g=>g.id||g).join(','), v:x.episodeContentType==='video' ? 1 : 0}; }
    const _epOk = x=>x.u && !x.v;
    async function podTop(tema, n){
      const j = await auApple(`https://itunes.apple.com/${podPais().toLowerCase()}/rss/toppodcasts/limit=${n||40}${tema ? '/genre='+tema : ''}/json`, null, 36e5), e = j.feed?.entry||[];
      return (Array.isArray(e) ? e : [e]).map(x=>({id:x.id.attributes['im:id'], n:x['im:name'].label, a:x['im:artist']?.label||'', l:String(x['im:image']?.slice(-1)[0]?.label||'').replace(/\/\d+x\d+bb/, '/300x300bb'), g:x.category?.attributes?.label||'', r:x.summary?.label||'', gi:x.category?.attributes?.['im:id']||''})).filter(_podEnIdioma);
    }
    // En los países de habla hispana se quitan los que son claramente de otro idioma
    function _podEnIdioma(p){
      if(!['ES','MX','AR','CO','CL'].includes(podPais())) return true;
      const t = p.n+' '+(p.r||''); if((t.match(/[\u0370-\u1fff\u3040-\u9fff\uac00-\ud7af]/g)||[]).length>3) return false;
      const w = _pN(t).split(/[^a-z]+/), n = l=>w.filter(x=>l.includes(x)).length;
      const es = n(['el','los','las','y','una','un','con','por','para','del','en','que','su','podcast','es','lo','mas']), ot = n(['the','and','of','with','to','is','this','your','you','for','from','our','und','der','die','das','ist','mit','les','des','et','est','dans','pour','avec','vous','um','uma','nao','com','voce','os','ao','il','che','di','gli','della','si','sau','cu']);
      return ot<2 || es>=ot;
    }
    async function podEpisodios(id, n){
      const j = await auApple('lookup', {id, entity:'podcastEpisode', limit:n||200, country:podPais()}, 9e5), r = j.results||[], p = r.find(x=>x.wrapperType==='track');
      return {pod: p ? _podItem(p) : null, eps: r.filter(x=>x.wrapperType==='podcastEpisode').map(_epItem).filter(_epOk)};
    }
    async function podPorIds(ids){ const out = []; for(let i=0;i<ids.length;i+=50){ const j = await auApple('lookup', {id:ids.slice(i,i+50).join(','), country:podPais()}, 36e5); out.push(...(j.results||[]).filter(x=>x.feedUrl||x.kind==='podcast').map(_podItem)); } return out; }
    // Una sola pregunta trae lo último de todos los que sigues
    async function podNovedades(){
      const ids = auLeer('podcasts', []).map(x=>x.id), eps = [];
      for(let i=0;i<ids.length;i+=30){ const j = await auApple('lookup', {id:ids.slice(i,i+30).join(','), entity:'podcastEpisode', limit:5, country:podPais()}, 18e5); eps.push(...(j.results||[]).filter(x=>x.wrapperType==='podcastEpisode').map(_epItem).filter(_epOk)); }
      return eps.sort((a,b)=>b.f.localeCompare(a.f));
    }
    // Capítulos: las marcas de tiempo que muchos podcasts escriben en la descripción
    function podCapitulos(d){
      const out = []; String(d||'').split('\n').forEach(l=>{ const m = /^[\s\-•*(\[]*((?:\d{1,2}:)?\d{1,2}:\d{2})[\s)\]\-–—:·.]*(.{2,110})$/.exec(l) || (x=>x && [x[0], x[2], x[1]])(/^[\s\-•*]*(.{2,90}?)[\s(\[\-–—:·]+((?:\d{1,2}:)?\d{1,2}:\d{2})[)\]\s]*$/.exec(l)); if(!m) return; const s = m[1].split(':').reduce((a,b)=>a*60+ +b, 0); out.push({s, t:m[2].trim()}); });
      return out.length>=2 && out.every((x,i)=>!i || x.s>=out[i-1].s) ? out.slice(0,80) : [];
    }

    // ── Seguir ──
    function podSigo(id){ return auLeer('podcasts', []).some(x=>String(x.id)===String(id)); }
    function podSeguir(p){
      const l = auLeer('podcasts', []), i = l.findIndex(x=>String(x.id)===String(p.id)); if(i>=0) l.splice(i,1); else l.unshift({id:String(p.id), n:p.n, a:p.a||'', l:p.l||''});
      auGuardar('podcasts', l); auSubir(); _aviso(i>=0 ? `Has dejado de seguir ${p.n}.` : `Sigues ${p.n}. Sus episodios nuevos saldrán en PodcastMood.`);
      document.querySelectorAll('.pod-seguir').forEach(b=>{ if(b.dataset.id===String(p.id)){ b.classList.toggle('on', i<0); b.textContent = i<0 ? 'Siguiendo' : 'Seguir'; } });
      { const nv = document.getElementById('pod-nov'); if(nv) nv.dataset.k = ''; } if(document.getElementById('p-podcasts').classList.contains('activa')) _podPintarMios(); _auPintar(); amlPintar();
    }
    function podSeguirActual(){ const it = AU.item; if(it?.t==='e') podSeguir({id:it.podId, n:it.pod, l:it.l}); }
    // ── Guardar un episodio para luego ──
    function podGuardado(id){ return auLeer('guardados', []).some(x=>x.id===id); }
    function podGuardar(id){
      const it = _auReg.get(String(id)); if(!it) return; const l = auLeer('guardados', []), i = l.findIndex(x=>x.id===it.id);
      if(i>=0) l.splice(i,1); else l.unshift({...it, desc:String(it.desc||'').slice(0,600)});
      auGuardar('guardados', l.slice(0,200)); _aviso(i>=0 ? 'Quitado de Mi lista.' : 'Guardado en Mi lista.');
      document.querySelectorAll(`[data-guardar="${CSS.escape(it.id)}"]`).forEach(b=>{ b.classList.toggle('on', i<0); b.setAttribute('aria-pressed', String(i<0)); const s = b.querySelector('span'); if(s) s.textContent = i<0 ? 'En Mi lista' : 'Mi lista'; }); amlPintar();
    }

    // ── Piezas ──
    function podCard(p, n){ return `<div class="au-card pod" role="button" tabindex="0" onclick="podAbrir('${_escHtml(String(p.id))}')" aria-label="${_escHtml(p.n)}">${auArte(p)}${n ? `<em>${n}</em>` : ''}<b>${_escHtml(p.n)}</b><small>${_escHtml(p.a||'')}</small></div>`; }
    function epFila(x, conPod){
      const g = auProg(x.id), p = g && !g.fin && g.d ? g.s/g.d : 0, id = _escHtml(x.id);
      const meta = [x.f ? auFecha(x.f) : '', g?.fin ? 'Escuchado' : p ? `Quedan ${auMin(g.d-g.s)||'1 min'}` : auMin(x.d)].filter(Boolean).join(' · ');
      return `<div class="au-fila ep${g?.fin ? ' oido' : ''}" data-au="${id}"><button type="button" class="au-fila-b" onclick="epAbrir('${id}')">${auArte(x)}<span class="au-fila-t"><b>${_escHtml(x.n)}</b><small>${conPod && x.pod ? _escHtml(x.pod)+' · ' : ''}${meta}</small>${p ? `<i class="au-pg"><i style="width:${(p*100).toFixed(1)}%"></i></i>` : ''}</span></button><button type="button" class="au-ico au-redondo" onclick="auTocar('${id}')" aria-label="Escuchar ${_escHtml(x.n)}"><span class="v-on">${_auIco('pausa')}</span><span class="v-off">${_auIco('play')}</span></button></div>`;
    }
    function epFilas(l, conPod){ auApuntar(l); return l.map(x=>epFila(x, conPod)).join(''); }
    function epAbrir(id){
      const x = _auReg.get(String(id)); if(!x) return; const caps = podCapitulos(x.desc), g = auProg(x.id), gu = podGuardado(x.id), i = _escHtml(x.id);
      _fhAbrir('au-hoja', `<div class="ep-h">${auArte(x)}<div><b>${_escHtml(x.n)}</b><small>${[x.pod, x.f ? auFecha(x.f) : '', auMin(x.d)].filter(Boolean).map(_escHtml).join(' · ')}</small></div></div>
        <button type="button" class="cta-btn ep-play" onclick="_fhCerrar('au-hoja');auPoner(_auReg.get('${i}'))">${g && !g.fin && g.s>5 ? `Seguir en ${auDur(g.s)}` : 'Escuchar'}</button>
        <div class="au-extras"><button type="button" data-guardar="${i}" aria-pressed="${gu}" class="${gu ? 'on' : ''}" onclick="podGuardar('${i}')">${_auIco('corazon')}<span>${gu ? 'En Mi lista' : 'Mi lista'}</span></button><button type="button" onclick="auEncolar(_auReg.get('${i}'))">${_auIco('cola')}<span>A la cola</span></button><button type="button" data-bajar="${i}" data-txt="1" onclick="auBajar1(_auReg.get('${i}'))"></button><button type="button" onclick="auMarcar(_auReg.get('${i}'),${!g?.fin});_fhCerrar('au-hoja');_aviso('${g?.fin ? 'Marcado como pendiente.' : 'Marcado como escuchado.'}')">${_auIco('hecho')}<span>${g?.fin ? 'Pendiente' : 'Escuchado'}</span></button></div>
        ${x.podId ? `<button type="button" class="au-op" onclick="_fhCerrar('au-hoja');podAbrir('${_escHtml(x.podId)}')">Ver el podcast<small>›</small></button>` : ''}
        ${caps.length ? `<h3 class="au-h">Capítulos</h3><div class="au-caps">${caps.map(c=>`<button type="button" onclick="_fhCerrar('au-hoja');auPoner(_auReg.get('${i}'),null,${c.s})"><span>${auDur(c.s)}</span>${_escHtml(c.t)}</button>`).join('')}</div>` : ''}
        ${x.desc ? `<p class="au-desc">${_escHtml(x.desc)}</p>` : ''}`, 'au-alta', {tit:'Episodio', ico:_AUI.micro, color:'#ff7a3d'});
      _auPintarBajada(x.id);
    }

    // ══ PANTALLA ═════════════════════════════════════════════════════════
    async function podPintarDescargas(){ const l = await auDescargas(), b = document.getElementById('pod-desc-n'); if(b) b.textContent = l.length ? `Descargas · ${l.length}` : 'Descargas'; amlPintar(); }
    function _podLista(tit, html){ if(document.getElementById('p-podcast-lista').classList.contains('activa')===false) irA('p-podcast-lista'); document.getElementById('pl-tit').textContent = tit; const e = document.getElementById('pl-lista'); e.innerHTML = html; return e; }
    function podNovTodo(){ _podLista('Episodios nuevos', epFilas(window._podNov||[], true)); _auPintar(); }
    // Pinta de 30 en 30 una lista ya descargada
    function _podPorTandas(el, l, fila, n){ let i = n||30; el.innerHTML = l.slice(0,i).map(fila).join(''); if(l.length>i) auMas(el, async ()=>{ el.insertAdjacentHTML('beforeend', l.slice(i,i+30).map((x,k)=>fila(x,i+k)).join('')); i += 30; return i>=l.length; }); }
    let _ptN = 0;
    async function podTema(g, sub){
      g = String(g); const t = ++_ptN, subs = POD_SUB[g]||[], n = (POD_TEMAS.find(x=>x[1]===g)||['Lo más escuchado'])[0], act = sub ? +sub : 0;
      const e = _podLista(n, `${subs.length ? `<div class="au-atajos pod-subs">${[['Todo',0],...subs].map(([m,id])=>`<button type="button" class="noche-chip${id===act ? ' on' : ''}" aria-pressed="${id===act}" onclick="podTema('${g}',${id})">${m}</button>`).join('')}</div>` : ''}<div class="au-rejilla" id="pl-r">${'<span class="au-hueco"></span>'.repeat(9)}</div>`);
      e.querySelector('.pod-subs .on')?.scrollIntoView({block:'nearest', inline:'center'});
      try{ const l = await podTop(act||g, 200); if(t!==_ptN) return; const r = document.getElementById('pl-r'); if(l.length) _podPorTandas(r, l, (p,i)=>podCard(p, i+1)); else r.outerHTML = '<p class="au-vacio">Aquí no hay podcasts en tu idioma.</p>'; }catch(x){ if(t===_ptN) document.getElementById('pl-r').outerHTML = _auFallo(x, `podTema('${g}',${act})`); }
    }
    async function _podDeAnimo(m){
      const r = await Promise.allSettled([...(m.g||[]).map(g=>podTop(g, 60)), ...(m.b||[]).map(term=>auApple('search', {media:'podcast', country:podPais(), lang:'es_es', term, limit:60}, 36e5).then(j=>(j.results||[]).map(_podItem).filter(_podEnIdioma)))]);
      if(r.every(x=>x.status==='rejected')) throw r[0].reason;
      const ls = r.map(x=>x.value||[]), v = new Set(), l = []; for(let i=0;i<60;i++) ls.forEach(y=>{ const p = y[i]; if(p && !v.has(p.id)){ v.add(p.id); l.push(p); } }); return l;
    }
    async function podAnimo(k, modo){
      const m = POD_ANIMOS.find(x=>x.k===k), t = ++_ptN, pods = modo==='p';
      const e = _podLista(m.n, `<div class="desc-modo">${[['e','Episodios'],['p','Podcasts']].map(([q,n])=>`<button type="button" class="${(q==='p')===pods ? 'on' : ''}" aria-pressed="${(q==='p')===pods}" onclick="podAnimo('${k}','${q}')">${n}</button>`).join('')}</div><div id="pl-r" class="${pods ? 'au-rejilla' : ''}">${(pods ? '<span class="au-hueco"></span>' : '<span class="au-hueco fila"></span>').repeat(8)}</div>`);
      if(m.temp && !modo){ auTemporizador(m.temp); _aviso(`Lo que pongas se apagará solo en ${m.temp} minutos.`); }
      try{
        const l = await _podDeAnimo(m); if(t!==_ptN) return; const r = document.getElementById('pl-r');
        if(pods){ _podPorTandas(r, l, p=>podCard(p)); return; }
        // Lo último de cada podcast, de 25 en 25 podcasts; sin lo que ya has oído
        let i = 0; const vis = new Set(), tanda = async ()=>{
          const ids = l.slice(i,i+25).map(x=>x.id); if(!ids.length) return ''; const j = await auApple('lookup', {id:ids.join(','), entity:'podcastEpisode', limit:2, country:podPais()}, 18e5); i += 25;
          const eps = (j.results||[]).filter(x=>x.wrapperType==='podcastEpisode').map(_epItem).filter(x=>_epOk(x) && x.d>180 && !auProg(x.id)?.fin && !vis.has(_pN(x.n)) && vis.add(_pN(x.n))), v = {};
          return epFilas(eps.map(x=>[v[x.podId]=(v[x.podId]||0)+1, ids.indexOf(x.podId), x]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]), true);
        };
        const h = await tanda(); if(t!==_ptN) return; r.innerHTML = h || '<p class="au-vacio">Nada nuevo por aquí. Mira en «Podcasts».</p>'; _auPintar();
        if(i<l.length) auMas(r, async ()=>{ const x = await tanda(); if(t!==_ptN) return true; r.insertAdjacentHTML('beforeend', x); return i>=l.length; });
      }catch(x){ if(t===_ptN) document.getElementById('pl-r').outerHTML = _auFallo(x, `podAnimo('${k}'${modo ? `,'${modo}'` : ''})`); }
    }
    function podBuscarTodos(){ const b = window._podBusca; if(!b) return; ++_ptN; _podLista(`«${b.q}»`, '<div class="au-rejilla" id="pl-r"></div>'); _podPorTandas(document.getElementById('pl-r'), b.ps, p=>podCard(p)); }
    function podIdioma(){
      const y = podPais(); _fhAbrir('au-hoja', `<div class="au-ops">${POD_PAISES.map(([c,n,i])=>`<button type="button" class="au-op${c===y ? ' on' : ''}" onclick="auGuardar('pais','${c}');_fhCerrar('au-hoja');podBuscar('');document.getElementById('pod-q').value='';_podExplora();_podPintar()">${n}<small>${i}</small></button>`).join('')}</div>`, 'au-alta', {tit:'Idioma y país', ico:_AUI.mundo, color:'#7cb4ff'});
    }

    // ── Ficha de un podcast ──
    let _paN = 0;
    async function podAbrir(id){
      const n = ++_paN, c = document.getElementById('pa-cuerpo'); document.getElementById('pa-tit').textContent = '';
      irA('p-podcast'); c.innerHTML = '<span class="au-hueco cab"></span>'+'<span class="au-hueco fila"></span>'.repeat(6);
      try{
        const {pod, eps} = await podEpisodios(id); if(n!==_paN) return; if(!pod) throw new Error('vacio');
        window._paAct = {pod, eps, orden:'nuevo', q:''}; const s = podSigo(pod.id), D = (window._paTodos = new Map()); eps.forEach(x=>D.set(x.id,x));
        document.getElementById('pa-tit').textContent = 'Podcast';
        c.innerHTML = `<div class="pa-cab"><img class="au-hero-f" src="${_escHtml(pod.l)}" alt="">${auArte(pod, 'media')}<div><h2>${_escHtml(pod.n)}</h2><p>${_escHtml(pod.a)}</p><small>${[pod.g, pod.c ? `${pod.c.toLocaleString('es-ES')} episodios` : ''].filter(Boolean).map(_escHtml).join(' · ')}</small></div></div>
          <div class="pa-acc"><button type="button" class="cta-btn pod-seguir${s ? ' on' : ''}" data-id="${_escHtml(pod.id)}" onclick="podSeguir(window._paAct.pod)">${s ? 'Siguiendo' : 'Seguir'}</button>${eps[0] ? `<button type="button" class="cta-btn cta-sec" onclick="auPoner(window._paAct.eps[0])">Escuchar el último</button>` : ''}</div>
          <div class="pa-filtros"><input class="auth-input" type="search" aria-label="Buscar en sus episodios" placeholder="Buscar en sus episodios" autocomplete="off" oninput="window._paAct.q=this.value;_paLista()"><button type="button" class="noche-chip" id="pa-orden" onclick="window._paAct.orden=window._paAct.orden==='nuevo'?'viejo':'nuevo';_paLista()"></button></div><div id="pa-lista"></div>`;
        _paLista();
      }catch(e){ if(n===_paN) c.innerHTML = _auFallo(e, `podAbrir('${_escHtml(String(id))}')`); }
    }
    function _paLista(){
      const a = window._paAct, q = _pN(a.q.trim()); let l = a.eps.filter(x=>!q || _pN(x.n+' '+x.desc).includes(q)); l = l.slice().sort((x,y)=>a.orden==='nuevo' ? y.f.localeCompare(x.f) : x.f.localeCompare(y.f));
      document.getElementById('pa-orden').textContent = a.orden==='nuevo' ? 'Más nuevos' : 'Más antiguos';
      document.getElementById('pa-lista').innerHTML = l.length ? epFilas(l) + (a.pod.c>a.eps.length && !q ? `<p class="au-pie">Se muestran los ${a.eps.length} más recientes.</p>` : '') : '<p class="au-vacio">Ningún episodio con eso.</p>'; _auPintar();
    }

    // ── Buscar ──
    let _pqT = 0, _pqN = 0;
    function podBuscar(q){
      clearTimeout(_pqT); q = q.trim(); const res = document.getElementById('pod-res'), resto = document.getElementById('pod-resto'); document.querySelectorAll('#pod-res .pod-eps').forEach(auMasFin);
      if(q.length<2){ _pqN++; res.innerHTML = ''; resto.hidden = false; return; }
      _pqT = setTimeout(async ()=>{
        const n = ++_pqN; resto.hidden = true; if(!res.childElementCount) res.innerHTML = '<span class="au-hueco fila"></span>'.repeat(5);
        try{
          const b = {media:'podcast', country:podPais(), lang:'es_es', term:q};
          const [p, e] = await Promise.all([auApple('search', {...b, limit:200}), auApple('search', {...b, entity:'podcastEpisode', limit:200})]); if(n!==_pqN) return;
          const ps = (p.results||[]).map(_podItem), es = (e.results||[]).map(_epItem).filter(_epOk);
          window._podBusca = {q, ps}; auApuntar(es);
          res.innerHTML = (ps.length ? `<div class="desc-fila">${auFilaCab('Podcasts', '', ps.length>12 ? 'podBuscarTodos()' : '', `Ver los ${ps.length}`)}<div class="desc-scroll">${ps.slice(0,12).map(x=>podCard(x)).join('')}</div></div>` : '') + (es.length ? `<div class="desc-fila">${auFilaCab('Episodios')}<div class="pod-eps"></div></div>` : '') || `<p class="au-vacio">Nada con «${_escHtml(q)}».</p>`; if(es.length) _podPorTandas(res.querySelector('.pod-eps'), es, x=>epFila(x, true)); _auPintar();
        }catch(x){ if(n===_pqN) res.innerHTML = `<p class="au-vacio">${auError(x)}</p>`; }
      }, 500);
    }

    // ══ CINE ↔ PODCASTS ══════════════════════════════════════════════════
    function _esEspanol(t){ const w = _pN(t).split(/[^a-zñ]+/), n = (l)=>w.filter(x=>l.includes(x)).length; const es = n(['de','la','el','que','y','los','las','una','con','por','para','del','en','su']), ot = n(['the','and','of','with','to','is','this','und','der','die','das','les','des','et','est','um','uma','nao','com','os','voce','une','dans','pour','qui','du','au','avec','sur','for','you','il','che','per','di']); return es>=2 && es>ot*1.3; }
    async function _cineDatos(p){
      try{ const d = await _fetchDetalleYCreditos(p._tipo==='tv' ? 'tv' : 'movie', p.id), x = d.detalle||d, cr = d.creditos||d.credits||x.credits||{}; const dir = (cr.crew||[]).filter(c=>c.job==='Director').map(c=>c.name); return {dir: dir.length ? dir : (x.created_by||[]).map(c=>c.name), orig: x.original_title||x.original_name||''}; }catch(e){ return {dir:[], orig:''}; }
    }
    // Episodios que hablan de esta película: el título tiene que estar, y algo más que confirme que es ella
    async function cineEpisodios(p){
      const serie = p._tipo==='tv', k = `cm:au:cine:${serie ? 'tv' : 'movie'}:${p.id}`;
      try{ const g = JSON.parse(localStorage.getItem(k)); if(g && Date.now()-g.t<14*864e5) return g.l; }catch(e){}
      const tit = p.title||p.name||'', {dir, orig} = await _cineDatos(p), anio = String(p.release_date||p.first_air_date||'').slice(0,4), or = orig||p.original_title||p.original_name||'';
      const corto = s=>_pN(s).replace(/[^a-z0-9ñ ]+/g,' ').replace(/\s+/g,' ').trim(), T = corto(tit), O = corto(or), ape = dir.map(d=>corto(d).split(' ').slice(-1)[0]).filter(x=>x.length>3);
      if(!T) return [];
      const b = {media:'podcast', entity:'podcastEpisode', country:'ES', lang:'es_es', limit:50};
      const qs = [`${tit} ${serie ? 'serie' : 'película'}`]; if(dir[0]) qs.push(`${tit} ${dir[0].split(' ').slice(-1)[0]}`);
      const rs = await Promise.allSettled(qs.map(term=>auApple('search', {...b, term}, 36e5))); if(rs.every(x=>x.status==='rejected')) throw rs[0].reason;
      const v = new Set(), pal = T.split(' ').length, l = [];
      const tiene = (h,n)=>n && (' '+h+' ').includes(' '+n+' ');
      rs.flatMap(r=>r.status==='fulfilled' ? r.value.results||[] : []).map(_epItem).forEach(x=>{
        if(!_epOk(x) || v.has(x.id) || (x.d && x.d<300)) return; v.add(x.id);
        const h = corto(x.n), dsc = corto(x.desc), en = h+' '+dsc;
        if(!tiene(h,T) && !tiene(h,O)) return; if(!_esEspanol(x.n+' '+x.desc+' '+x.pod)) return;
        let s = 0; if(ape.some(a=>tiene(en,a))) s += 3; if(anio && en.includes(anio)) s += 2; if(/\b1309\b/.test(x.gen)) s += 2; if((serie ? /\b(serie|temporada|capitulo)\b/ : /\b(pelicula|film|cine|peli|director|critica|spoilers?|estreno)\b/).test(en)) s += 2; if(O && O!==T && tiene(en,O)) s += 1;
        if(tiene(h,T)) s += 1; if(h.startsWith(T)) s += 1; if(new RegExp('\\b'+T+' (ii|iii|iv|v|2|3|4|5|parte|coda|vol)\\b').test(h) && !/\b(ii|iii|iv|2|3|4|5|parte|coda|vol)\b/.test(T)) s -= 3;   // la segunda parte no es esta if(x.d>1200) s += .5;
        // «Antes» solo si dice claramente que no destripa; ante la duda, «después»
        if(s<(pal===1 ? 5 : 3)) return;
        if(pal===1 && !h.startsWith(T) && !(O!==T && tiene(h,O)) && !ape.some(a=>tiene(en,a))) return;   // «Origen», «Dune»: una palabra sola aparece en cualquier sitio
        if(v.has(h)) return; v.add(h);
        x.antes = tiene(h,T) && /sin (ningun )?spoilers?|libre de spoilers?/.test(en) && !/\bcon spoilers?|\bfinal explicado/.test(en) ? 1 : 0; x.s = s; l.push(x);
      });
      const cuenta = {}, fin = l.sort((a,b2)=>b2.s-a.s || b2.f.localeCompare(a.f)).filter(x=>(cuenta[x.podId] = (cuenta[x.podId]||0)+1)<=2).slice(0,30).map(x=>({...x, desc:x.desc.slice(0,900)}));
      if(rs.every(x=>x.status==='fulfilled')) try{ const viejas = Object.keys(localStorage).filter(q=>q.startsWith('cm:au:cine:')); if(viejas.length>25) viejas.slice(0,10).forEach(q=>localStorage.removeItem(q)); localStorage.setItem(k, JSON.stringify({t:Date.now(), l:fin})); }catch(e){}
      return fin;
    }
    function cineEscucharFicha(p){
      const b = document.getElementById('d-escuchar'); if(!b) return; b.hidden = true; clearTimeout(window._ceT);
      window._ceT = setTimeout(async ()=>{
        if(peliculaActual!==p || !document.getElementById('p-detalle').classList.contains('activa')) return;
        let l; try{ l = await cineEpisodios(p); }catch(e){ return; }
        if(peliculaActual!==p || !l.length) return;
        window._ceL = l; const a = l.filter(x=>x.antes).slice(0,2), d = l.filter(x=>!x.antes).slice(0, a.length ? 3 : 4);
        b.innerHTML = `<div class="detalle-box-label">Para escuchar${l.length>a.length+d.length ? ` <button type="button" class="d-saga-link" onclick="cineEscucharTodo()">Ver los ${l.length} ›</button>` : ''}</div>${a.length ? `<h4 class="ce-h">Antes de verla</h4>${epFilas(a, true)}` : ''}${d.length ? `<h4 class="ce-h">Después de verla <small>puede haber spoilers</small></h4>${epFilas(d, true)}` : ''}`;
        b.hidden = false; _auPintar();
      }, 1600);
    }
    function cineEscucharTodo(){ const l = window._ceL||[], p = peliculaActual; _podLista(p ? p.title||p.name : 'Para escuchar', epFilas(l, true)); _auPintar(); }
    // En PodcastMood: episodios de lo último que has visto
    { const _abrirAntes = _abrirDetalleReal; window._abrirDetalleReal = _abrirDetalleReal = function(p){ cineEscucharFicha(p); return _abrirAntes.apply(this, arguments); }; }

    // ══ MI LISTA (de audio) ══════════════════════════════════════════════
    const _AML = [['emisoras','Emisoras'],['canciones','Canciones'],['podcasts','Podcasts'],['guardados','Episodios'],['descargas','Descargas']];
    const _amlDe = ()=>_casa==='pod' ? _AML.slice(2) : _AML.slice(0,2);   // cada app, lo suyo
    function abrirMiAudio(t){ if(t) _casa = _AML.findIndex(x=>x[0]===t)>1 ? 'pod' : 'radio'; window._amlT = t || _amlDe()[0][0]; irA('p-audio-lista'); amlPintar(); auBajar().then(c=>{ if(c) amlPintar(); }); }
    async function amlPintar(){
      const s = document.getElementById('p-audio-lista'); if(!s || !s.classList.contains('activa')) return; const t = window._amlT||'emisoras', c = document.getElementById('aml-lista');
      document.getElementById('aml-tabs').innerHTML = _amlDe().map(([k,n])=>`<button type="button" class="noche-chip${k===t ? ' activo' : ''}" aria-pressed="${k===t}" onclick="window._amlT='${k}';amlPintar()">${n}</button>`).join('');
      const vacio = (x,f,b)=>`<div class="au-fallo"><p>${x}</p><button type="button" class="ml-secundario" onclick="${f}">${b}</button></div>`;
      if(t==='emisoras'){ const l = auGrupo('aml', auLeer('emisoras', [])); c.innerHTML = l.length ? l.map(x=>radioFila(x,'aml')).join('') : vacio('Toca el corazón de una emisora y la tendrás aquí.', 'abrirRadioMood()', 'Ir a RadioMood'); }
      else if(t==='podcasts'){ const l = auLeer('podcasts', []); c.innerHTML = l.length ? `<div class="au-rejilla">${l.map(p=>podCard(p)).join('')}</div>` : vacio('Los podcasts que sigas saldrán aquí.', 'abrirPodcastMood()', 'Ir a PodcastMood'); }
      else if(t==='guardados'){ const l = auLeer('guardados', []); c.innerHTML = l.length ? epFilas(l, true) : vacio('Abre un episodio y toca «Mi lista» para dejarlo para luego.', 'abrirPodcastMood()', 'Ir a PodcastMood'); }
      else if(t==='canciones'){ const l = auLeer('canciones', []); c.innerHTML = l.length ? l.map((x,i)=>`<div class="au-fila"><a class="au-fila-b" href="https://open.spotify.com/search/${encodeURIComponent(x.a+' '+x.c)}" target="_blank" rel="noopener">${auArte({n:x.c, l:x.l})}<span class="au-fila-t"><b>${_escHtml(x.c)}</b><small>${_escHtml(x.a)} · ${_escHtml(x.e)}</small></span></a><button type="button" class="au-ico" aria-label="Quitar ${_escHtml(x.c)}" onclick="amlQuitarCancion(${i})">${_auIco('x')}</button></div>`).join('') : vacio('Cuando suene algo que te guste, toca «Guardar canción» en el reproductor.', 'abrirRadioMood()', 'Ir a RadioMood'); }
      else { const l = await auDescargas(); if(window._amlT!=='descargas') return; const mb = l.reduce((a,x)=>a+x.tam,0)/1048576; c.innerHTML = l.length ? `<p class="au-sub">${l.length} ${l.length===1 ? 'episodio' : 'episodios'} · ${mb<1024 ? Math.round(mb)+' MB' : (mb/1024).toFixed(1).replace('.',',')+' GB'} en este aparato</p>`+l.map(x=>{ auApuntar([x.item]); return epFila(x.item, true).replace(/<\/div>$/, `<button type="button" class="au-ico" data-bajar="${_escHtml(x.id)}" onclick="auBajar1(_auReg.get('${_escHtml(x.id)}'))">${auBajadaIco(x.id)}</button></div>`); }).join('') : vacio('Descarga un episodio y podrás oírlo sin conexión.', 'abrirPodcastMood()', 'Ir a PodcastMood'); }
      _auPintar();
    }
    function amlQuitarCancion(i){ const l = auLeer('canciones', []); l.splice(i,1); auGuardar('canciones', l); amlPintar(); }
    _TAB_DE_PANTALLA['p-audio-lista'] = 'cuenta';
