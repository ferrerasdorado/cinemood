// CineMood · VideoMood: videoclips, joyas, directos y sesiones de festival de YouTube, por ánimo, estilo, década, idioma y artista.
// (Parte de index.html; se carga como script clásico, después de js/audio-casa.js: todo comparte el mismo ámbito global.)
//
// Datos: datos/videomood.json (fiestamood/scripts/videomood.py): Wikidata (canciones con su vídeo de YouTube),
// vídeos oficiales de cada artista, joyas elegidas a mano y actuaciones de los canales oficiales de los festivales.
//   clips: [id, título, artista (índice), año, estilos (bits), ánimos (bits), idioma (0 otro, 1 es, 2 en, 3 it), peso 0-9]
//   joyas: [{t, v:[[id, título, artista, año]]}]
//   sets:  [{f, v:[[id, artista, título, duración, año, estilos, ánimos]]}]

    // ══ SU CASA ══════════════════════════════════════════════════════════
    Object.assign(_AUI, {
      video:'<rect x="2.500" y="5" width="19" height="14" rx="3"/><path d="M10 9.200v5.600l4.800-2.800z"/>',
      escenario:'<path d="M3 20h18M5 20V9l7-5 7 5v11"/><path d="M9 20v-5h6v5M12 4v3"/>'
    });
    _CASA_ICO.directos = _AUI.escenario; _CASA_ICO.mios = _CASA_ICO.mios || _CASA_ICO.lista;
    _CASA.video = {inicio:'p-video', directos:'p-video-directos', explora:'p-video-explora', mios:'p-video-mios'};
    const _VM_P = {'p-video':'inicio', 'p-video-directos':'directos', 'p-video-explora':'explora', 'p-video-mios':'mios', 'p-video-lista':'explora'};
    Object.keys(_VM_P).forEach(k=>{ _CASA_DE[k] = 'video'; _CASA_TAB[k] = _VM_P[k]; _TAB_DE_PANTALLA[k] = 'cuenta'; });
    _CASA_DETALLE.add('p-video-lista');
    _CASA_BARRA.video = ['VideoMood', [['inicio','Inicio'],['directos','Festivales'],['explora','Explorar'],['mios','Mis vídeos']]];
    Object.assign(_CASA_PINTA, {'p-video':()=>_vmPintar(), 'p-video-directos':()=>vmDirectos(), 'p-video-explora':()=>_vmExplora(), 'p-video-mios':()=>vmMios()});
    { const antes = _tabActualizar; window._tabActualizar = _tabActualizar = function(id){
        const r = antes(id), de = _CASA_DE[id]; document.body.classList.toggle('en-video', de==='video' || (de==='*' && _casa==='video'));
        return r; }; }
    function abrirVideoMood(){ _casa = 'video'; irA('p-video'); _vmPintar(); }

    const VM_ANIMOS = [
      {k:0, n:'Romántico', s:'Baladas, duetos y corazones', c:'#ff5c8a', i:_AUI.corazon},
      {k:1, n:'Subidón', s:'Para bailar y venirse arriba', c:'#ffb020', i:'<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>'},
      {k:2, n:'Caña', s:'Guitarras, metal y punk', c:'#ff4d3d', i:'<path d="M7 21l4-9M11 12l5-9 3 2-5 9M8 8l4 2"/>'},
      {k:3, n:'Melancólico', s:'Para mirar por la ventana', c:'#6c8cff', i:'<path d="M7 16a4 4 0 01-.500-8 5.500 5.500 0 0110.700 1.500A3.500 3.500 0 0117 16z"/><path d="M9 19l-1 2M13 19l-1 2M17 19l-1 2"/>'},
      {k:4, n:'Épico', s:'Himnos y estadios', c:'#c77dff', i:'<path d="M12 3l2.600 5.600 6 .700-4.500 4.100 1.300 6-5.400-3.100-5.400 3.100 1.300-6L3.400 9.300l6-.700z"/>'},
      {k:5, n:'Buen rollo', s:'Funk, reggae y sol', c:'#3ecf8e', i:'<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>'},
      {k:6, n:'Chill', s:'Para bajar revoluciones', c:'#5bd1e8', i:'<path d="M4 15c2.500 0 2.500-2 5-2s2.500 2 5 2 2.500-2 5-2M4 19c2.500 0 2.500-2 5-2s2.500 2 5 2 2.500-2 5-2"/><path d="M15 4a4 4 0 00-4 6"/>'},
      {k:7, n:'Navidad', s:'Villancicos, clásicos y especiales', c:'#e5484d', i:'<path d="M17 14l3 3.300a1 1 0 01-.700 1.700H4.700a1 1 0 01-.700-1.700L7 14h-.300a1 1 0 01-.700-1.700L9 9h-.200A1 1 0 018 7.300L12 3l4 4.300a1 1 0 01-.800 1.700H15l3 3.300a1 1 0 01-.700 1.700H17zM12 22v-3"/>'},
      {k:8, n:'Desamor', s:'Corazones rotos', c:'#9b5de5', i:'<path d="M19 14c1.490-1.460 3-3.210 3-5.500A5.500 5.500 0 0016.500 3c-1.760 0-3 .500-4.500 2-1.500-1.500-2.740-2-4.500-2A5.500 5.500 0 002 8.500c0 2.300 1.500 4.050 3 5.500l7 7zM12 5l-2 4 4 3-2 4"/>'},
      {k:9, n:'Motivación', s:'Para el gimnasio o para todo', c:'#ff7a1a', i:'<path d="M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12"/>'},
      {k:10, n:'Verano', s:'Playa, calor y canciones del verano', c:'#00c2a8', i:'<path d="M13 8c0-2.760-2.460-5-5.500-5S2 5.240 2 8h2l1-1 1 1h4M13 7.140A5.820 5.820 0 0116.500 6c3.040 0 5.500 2.240 5.500 5h-3l-1-1-1 1h-3M11 15.500c.500 2.500-.170 4.500-1 6.500h4c2-5.500-.500-12-1-14"/>'},
      {k:11, n:'Sensual', s:'R&B, lento y cerca', c:'#e0245e', i:'<path d="M12 22c4 0 7-3 7-7 0-3-2-5-3-7-1 2-2 3-3 3 0-3-1-6-3-8 0 3-2 5-3.500 7S5 13 5 15c0 4 3 7 7 7z"/>'},
      {k:12, n:'Carretera', s:'Para conducir con la ventanilla bajada', c:'#b08d57', i:'<path d="M5 17h14M6 17l1.500-5h9l1.500 5M7 20v-3M17 20v-3"/><circle cx="8" cy="14.500" r=".500"/><circle cx="16" cy="14.500" r=".500"/>'},
      {k:13, n:'Para cantar', s:'Las que te sabes enteras', c:'#ffd23f', i:'<path d="M12 2a3 3 0 00-3 3v7a3 3 0 006 0V5a3 3 0 00-3-3zM19 10v2a7 7 0 01-14 0v-2M12 19v3"/>'}
    ];
    // Del 1 de diciembre al 6 de enero, Navidad va la primera
    const vmEsNavidad = ()=>{ const d = new Date(); return d.getMonth()===11 || (d.getMonth()===0 && d.getDate()<=6); };
    const vmAnimosOrden = ()=>vmEsNavidad() ? [VM_ANIMOS[7], ...VM_ANIMOS.filter(m=>m.k!==7)] : [...VM_ANIMOS.filter(m=>m.k!==7), VM_ANIMOS[7]];
    const VM_ESTILOS = ['Rock','Metal','Pop','Indie','Electrónica','Hip hop','R&B y soul','Latino','Punk','Disco y funk','Folk y cantautor','Flamenco','K-pop'];
    const VM_DECADAS = [1960,1970,1980,1990,2000,2010,2020];
    const VM_IDIOMAS = [[1,'En español'],[2,'En inglés'],[3,'En italiano']];
    const _vmJs = s=>JSON.stringify(String(s||'')).replace(/"/g,'&quot;');

    // ══ DATOS ════════════════════════════════════════════════════════════
    let _vmP = null, _vmD = null;
    function vmDatos(){
      return _vmP || (_vmP = fetch('datos/videomood.json?v=81be67cd').then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(J=>{
        const C = J.clips.map(c=>({id:c[0], t:c[1], a:J.artistas[c[2]], ai:c[2], y:c[3], e:c[4], m:c[5], l:c[6], p:c[7], g:c[8]||0, s:c[9]||0}));
        const listas = (J.listas||[]).map(x=>({t:x.t, c:!!x.c, l:x.v.map(i=>C[i]).filter(Boolean)})).filter(x=>x.l.length>=12);
        const porId = new Map(C.map(x=>[x.id, x])), porArt = new Map();
        C.forEach(x=>{ if(!porArt.has(x.ai)) porArt.set(x.ai, []); porArt.get(x.ai).push(x); });
        const joyas = J.joyas.map(g=>({t:g.t, l:g.v.map(v=>porId.get(v[0]) || {id:v[0], t:v[1], a:v[2], y:v[3]||0, e:0, m:0, l:0, p:9})}));
        joyas.forEach(g=>g.l.forEach(x=>porId.set(x.id, x)));
        const sets = J.sets.map(f=>({f:f.f, l:f.v.map(v=>({id:v[0], a:v[1], t:v[2], dur:v[3], y:v[4], e:v[5]||0, m:v[6]||0, l:0, p:6, f:f.f, set:1}))}));
        const S = sets.flatMap(f=>f.l); S.forEach(x=>porId.set(x.id, x));
        const n1 = J.n1 ? ['es','uk','us'].flatMap((p,k)=>(J.n1[p]||[]).map(([d,i])=>({d, k, x:C[i]})).filter(z=>z.x)).sort((a,b)=>a.d-b.d) : [];
        return _vmD = {C, S, porId, porArt, joyas, sets, listas, n1, artistas:J.artistas, canal:J.canal||null, listasF:(J.listas||[]).map(x=>x.v), n1F:J.n1 ? ['es','uk','us'].flatMap(p=>J.n1[p]||[]) : []};
      }).catch(e=>{ _vmP = null; throw e; }));
    }
    const vmMini = id=>`https://i.ytimg.com/vi/${id}/mqdefault.jpg`, vmGrande = id=>`https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    const vmFavs = ()=>auLeer('vfav', []), vmNo = ()=>new Set(auLeer('vno', []));
    // Vídeos que no se ponen por un fallo técnico: solo mientras dura su penalización (au:vpen, js/videomood-control.js).
    // La lista antigua au:vrotos (para siempre y por cualquier error) se migra una vez; si se restaura, se respeta.
    try{ vmMigrarRotos(localStorage, Date.now()); }catch(e){}
    const vmRotos = ()=>{ const s = vmPenActivos(auLeer('vpen', null), Date.now()); if(auLeer('vmig', 0)==='r') auLeer('vrotos', []).forEach(id=>s.add(id)); return s; };
    const vmEsFav = id=>vmFavs().some(x=>x.id===id);
    function vmFav(id){
      let l = vmFavs(); const si = l.some(y=>y.id===id);
      l = si ? l.filter(y=>y.id!==id) : [{id, t:Date.now()}, ...l]; auGuardar('vfav', l.slice(0, 2000));
      document.querySelectorAll(`[data-vmfav="${id}"]`).forEach(b=>{ b.classList.toggle('on', !si); b.setAttribute('aria-pressed', !si); });
    }
    const _vmVale = (x, no, ro)=>!no.has(x.id) && !ro.has(x.id);
    const _vmFiltroVale = ()=>{ const no = vmNo(), ro = vmRotos(); return x=>_vmVale(x, no, ro); };
    // Gustos: artistas, estilos y ánimos de tus ♥
    function _vmGustos(D){
      const art = new Map(), est = new Array(13).fill(0), ani = new Array(7).fill(0);
      vmFavs().forEach(({id})=>{ const x = D.porId.get(id); if(!x) return; art.set(x.a, (art.get(x.a)||0)+1); for(let i=0;i<13;i++) if(x.e>>i&1) est[i]++; for(let i=0;i<7;i++) if(x.m>>i&1) ani[i]++; });
      return {art, est, ani};
    }
    // Mezcla por peso (y tus gustos) sin repetir artista seguido
    function vmMezclar(l, g){
      const o = l.map(x=>{ let n = (x.p||5) + Math.random()*6; if(g){ n += (g.art.get(x.a)||0)*3; for(let i=0;i<13;i++) if(x.e>>i&1) n += g.est[i]*.6; for(let i=0;i<7;i++) if(x.m>>i&1) n += g.ani[i]*.4; } return [n, x]; }).sort((a,b)=>b[0]-a[0]).map(z=>z[1]), r = [];
      while(o.length){ let i = o.findIndex(x=>!r.length || x.a!==r[r.length-1].a); if(i<0) i = 0; r.push(o.splice(i,1)[0]); }
      return r;
    }
    const _vmGusto = D=>vmFavs().length ? _vmGustos(D) : null;
    const _vmDia = ()=>{ const d = new Date(); return d.getFullYear()*1000 + Math.floor((d - new Date(d.getFullYear(),0,0))/864e5); };
    function _vmBarajar(l, s){ s = s>>>0 || 1; const r = ()=>(s = (s*1664525 + 1013904223)>>>0)/4294967296, o = [...l]; for(let i=o.length-1;i>0;i--){ const j = Math.floor(r()*(i+1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }

    // ── Tarjetas y filas ──
    const _vmGrupos = {}, _vmTitulos = {};
    function vmGrupo(k, l, t){ _vmGrupos[k] = l; if(t) _vmTitulos[k] = t; return l; }
    const _vmSub = x=>x.set ? [x.f, x.y].filter(Boolean).join(' · ') : [x.a, x.y || ''].filter(Boolean).join(' · ');
    const _vmTit = x=>x.set ? x.a : x.t;
    const _vmImg = id=>`<img src="${vmMini(id)}" alt="" loading="lazy" referrerpolicy="no-referrer" onload="this.classList.add('ok')">`;
    function vmCard(x, grupo, i){
      return `<button type="button" class="vm-card" onclick="vmVer('${grupo}',${i})"><span class="vm-img">${_vmImg(x.id)}${x.dur ? `<i>${_escHtml(x.dur)}</i>` : ''}</span><b>${_escHtml(_vmTit(x))}</b><small>${_escHtml(_vmSub(x))}</small></button>`;
    }
    function _vmFila(el, t, sub, l, grupo, accion, txt){
      if(typeof el==='string') el = document.getElementById(el); if(!el) return;
      if(!l.length){ el.innerHTML = ''; return; } vmGrupo(grupo, l, t);
      el.innerHTML = `<div class="desc-fila">${auFilaCab(t, sub, accion, txt)}<div class="desc-scroll vm-scroll">${l.slice(0,30).map((x,i)=>vmCard(x, grupo, i)).join('')}</div></div>`;
    }
    const _vmRejilla = (l, grupo, t)=>`<div class="vm-rejilla">${vmGrupo(grupo, l, t).slice(0, 300).map((x,i)=>vmCard(x, grupo, i)).join('')}</div>`;
    const _vmTodos = (n, grupo, palabra)=>`<div class="vm-cab-l"><span>${n.toLocaleString('es')} ${palabra || (n===1 ? 'vídeo' : 'vídeos')}</span>${n ? `<button type="button" class="dial-play vm-todos" onclick="vmVer('${grupo}',0)"><span>${_auIco('play')}Verlos seguidos</span></button>` : ''}</div>`;
    const _vmArtCard = (n, x, k, que)=>`<button type="button" class="vm-artista" onclick="vmArtista(${_vmJs(n)})"><span class="vm-avatar">${_vmImg(x.id)}</span><b>${_escHtml(n)}</b><small>${k} ${que}</small></button>`;

    // ══ INICIO ═══════════════════════════════════════════════════════════
    async function _vmPintar(){
      const d = document.getElementById('vm-dial'), c = document.getElementById('vm-cuerpo'); _casaPerfil(d, 'vm-cuerpo');
      if(!d.childElementCount) d.innerHTML = `<div class="dial-bg" aria-hidden="true"><i></i><i></i></div>
        <header class="casa-cab"><button type="button" class="casa-salir" onclick="casaSalir()" aria-label="Salir">${_auIco('atras')}</button><h1>Video<em>Mood</em></h1><button type="button" onclick="vmAzar()">${_auIco('azar')}Ponme algo</button></header>
        <p class="dial-sal" id="vm-dial-sal"></p>
        <div class="dial-caja vm-dial-caja"><button type="button" class="dial-f izq" onclick="document.getElementById('vm-dial')._mueve(-1)" aria-label="Anterior">${_auIco('atras')}</button><div class="dial-pista"></div><button type="button" class="dial-f der" onclick="document.getElementById('vm-dial')._mueve(1)" aria-label="Siguiente">${_auIco('delante')}</button></div>
        <div class="dial-info" id="vm-dial-info"></div>`;
      document.getElementById('vm-dial-sal').textContent = _saludo()+'. ¿Qué te apetece ver?';
      if(!c.childElementCount) c.innerHTML = `<div id="vm-canal"></div><div id="vm-ti"></div>
        <div class="desc-fila">${auFilaCab('¿Cómo estás?')}<div class="animos">${vmAnimosOrden().map(m=>_animo(m,'vmAnimo')).join('')}</div></div>
        <div id="vm-listas"></div><div id="vm-n1"></div><div id="vm-vistos"></div><div id="vm-joyas"></div><div id="vm-epocas"></div><div id="vm-fest"></div><div id="vm-art"></div><div id="vm-dec"></div><div id="vm-es"></div>
        <p class="au-pie">Vídeos de YouTube, con sus datos de <a href="https://www.wikidata.org" target="_blank" rel="noopener">Wikidata</a> (CC0). Los directos son de los canales oficiales de cada festival.</p>`;
      let D; try{ D = await vmDatos(); }catch(e){ document.getElementById('vm-ti').innerHTML = `<p class="rk-ayuda">No se han podido cargar los vídeos. <button type="button" class="au-todo" onclick="_vmP=null;_vmPintar()">Reintentar</button></p>`; return; }
      const vale = _vmFiltroVale(), hoy = _vmDia();
      if(!d.dataset.k){ d.dataset.k = '1';
        const L = vmGrupo('dial', _vmBarajar(D.joyas.flatMap(g=>g.l).filter(vale), hoy).filter((x,i,a)=>a.findIndex(y=>y.a===x.a)===i).slice(0, 24), 'Joyas');
        auDial(d, L.map(x=>({...x, n:x.t, l:vmGrande(x.id)})), {i:0, arte:x=>`<span class="vm-dial-c"><img src="${vmGrande(x.id)}" alt="" referrerpolicy="no-referrer" onload="this.classList.add('ok')"></span>`, centro:x=>_vmInfo(x), toca:x=>vmVer('dial', L.findIndex(y=>y.id===x.id))}); }
      if(vmFavs().length) _vmFila('vm-ti', 'Para ti', 'Por lo que has marcado con ♥', vmMezclar([...D.C, ...D.S].filter(vale), _vmGustos(D)).slice(0, 30), 'ti');
      _vmListas(D, document.getElementById('vm-listas'), true);
      if(typeof _vmJukeboxInicio==='function') _vmJukeboxInicio(D);
      auPerezosa(document.getElementById('vm-epocas'), el=>_vmListas(D, el, false));
      document.getElementById('vm-joyas').innerHTML = D.joyas.map((g,i)=>`<div id="vm-j${i}"></div>`).join('');
      D.joyas.forEach((g,i)=>_vmFila('vm-j'+i, g.t, '', _vmBarajar(g.l.filter(vale), hoy+i), 'j'+i, `vmLista('j:${i}')`, 'Todas'));
      _vmFestivales(D, document.getElementById('vm-fest'));
      auPerezosa(document.getElementById('vm-art'), el=>_vmArtistas(D, el));
      auPerezosa(document.getElementById('vm-dec'), el=>_vmDecadas(D, el));
      auPerezosa(document.getElementById('vm-es'), el=>_vmFila(el, 'En español', '', vmMezclar(D.C.filter(x=>vale(x) && x.l===1)).slice(0, 30), 'es', "vmLista('i:1')", 'Todos'));
    }
    function _vmInfo(x){
      const e = document.getElementById('vm-dial-info'), f = vmEsFav(x.id);
      e.innerHTML = `<h2>${_escHtml(x.t)}</h2><p><b>${_escHtml(x.a||'')}</b>${x.y ? ' · '+x.y : ''}</p>
        <div class="dial-bot"><button type="button" class="au-ico au-fav${f ? ' on' : ''}" data-vmfav="${x.id}" aria-pressed="${f}" aria-label="Me gusta: ${_escHtml(x.t)}" onclick="vmFav('${x.id}')">${_auIco('corazon')}</button><button type="button" class="dial-play" onclick="vmVerId('dial','${x.id}')"><span>${_auIco('play')}Ver el vídeo</span></button><button type="button" class="au-ico" aria-label="Más de ${_escHtml(x.a||'')}" onclick="vmArtista(${_vmJs(x.a)})">${_auIco('lista')}</button></div>`;
    }
    // Un póster por festival: entra en sus directos
    function _vmFestivales(D, el){
      const F = D.sets.filter(f=>f.l.length>=3).sort((a,b)=>b.l.length-a.l.length);
      if(!F.length){ el.innerHTML = ''; return; }
      el.innerHTML = `<div class="desc-fila">${auFilaCab('Festivales', 'Sets y conciertos enteros, de sus canales oficiales', "casaIr('directos')", 'Todos')}<div class="desc-scroll vm-scroll">${F.map(f=>{ const x = [...f.l].sort((a,b)=>b.y-a.y)[0]; return `<button type="button" class="vm-festi" onclick="vmDirectos(${_vmJs(f.f)});casaIr('directos')"><img src="${vmGrande(x.id)}" alt="" loading="lazy" referrerpolicy="no-referrer" onload="this.classList.add('ok')"><span><b>${_escHtml(f.f)}</b><small>${f.l.length} directos</small></span></button>`; }).join('')}</div></div>`;
    }
    function _vmArtistas(D, el){
      const vale = _vmFiltroVale();
      const L = _vmBarajar([...D.porArt.entries()].filter(([i,l])=>l.length>=5).map(([i,l])=>[i, l, l.reduce((n,x)=>n+x.p, 0)]).sort((a,b)=>b[2]-a[2]).slice(0, 120).map(([i,l])=>[i,l]), _vmDia()).slice(0, 24).map(([i,l])=>({n:D.artistas[i], x:l.filter(vale).sort((a,b)=>b.p-a.p)[0] || l[0], k:l.length}));
      el.innerHTML = `<div class="desc-fila">${auFilaCab('Artistas', '', "casaIr('explora')", 'Buscar')}<div class="desc-scroll vm-scroll">${L.map(o=>_vmArtCard(o.n, o.x, o.k, 'vídeos')).join('')}</div></div>`;
    }
    function _vmDecadas(D, el){
      el.innerHTML = `<div class="desc-fila">${auFilaCab('Por décadas')}<div class="desc-scroll vm-scroll">${VM_DECADAS.map(dc=>{ const x = _vmBarajar(D.C.filter(x=>x.y>=dc && x.y<dc+10 && x.p>=7), _vmDia()+dc)[0]; return x ? `<button type="button" class="vm-deca" onclick="vmLista('d:${dc}')"><span class="vm-img">${_vmImg(x.id)}</span><b>${dc===2020 ? 'Los 2020' : 'Los '+String(dc).slice(2)}</b></button>` : ''; }).join('')}</div></div>`;
    }
    // Listas: las depuradas (Glam de los 80, Movida…) y las de subgénero por década
    function _vmListas(D, el, dep){
      let L = D.listas.map((x,i)=>({...x, i})).filter(x=>x.c===dep);
      if(dep && !vmEsNavidad()) L = [...L.filter(x=>x.t!=='Navidad'), ...L.filter(x=>x.t==='Navidad')];
      if(!L.length){ el.innerHTML = ''; return; }
      el.innerHTML = `<div class="desc-fila">${auFilaCab(dep ? 'Listas' : 'Por épocas')}<div class="desc-scroll vm-scroll">${L.map(x=>{ const v = [...x.l].sort((a,b)=>b.p-a.p)[0]; return `<button type="button" class="vm-deca vm-lst" onclick="vmLista('l:${x.i}')"><span class="vm-img">${_vmImg(v.id)}</span><b>${_escHtml(x.t)}</b><small>${x.l.length} vídeos</small></button>`; }).join('')}</div></div>`;
    }
    // Varios ánimos: primero lo que los tiene todos; si sale poco, se completa con el ánimo más concreto
    function _vmPorAnimos(base, ks){
      const cuenta = k=>base.filter(x=>x.m>>k&1).length;
      const todos = base.filter(x=>ks.every(k=>x.m>>k&1));
      if(ks.length<2 || todos.length>=60) return {todos, resto:[]};
      const raro = [...ks].sort((a,b)=>cuenta(a)-cuenta(b))[0];
      const resto = base.filter(x=>!todos.includes(x) && ks.some(k=>x.m>>k&1));
      return {todos, resto:[...resto.filter(x=>x.m>>raro&1), ...resto.filter(x=>!(x.m>>raro&1))]};
    }
    function vmAnimo(k){ vmLista('m:'+k); }
    function vmArtista(n){ vmLista('a:'+n); }
    async function vmAzar(){ const D = await vmDatos(); vmPoner(vmMezclar(D.C.filter(_vmFiltroVale()), _vmGusto(D)).slice(0, 300), 0, 'Ponme algo'); }

    // ══ LISTAS: un ánimo, una joya, un artista, una década… ══════════════
    // En los ánimos y las décadas se afina con estilos (Romántico + Rock, Caña + Metal…)
    let _vmL = {k:'', est:new Set(), ani:new Set()};
    async function vmLista(k){
      if(k[0]==='n' && typeof _vmN1Lista==='function'){ if(!document.getElementById('p-video-lista').classList.contains('activa')) irA('p-video-lista'); return _vmN1Lista(k); }
      if(_vmL.k!==k) _vmL = {k, est:new Set(), ani:new Set()};
      if(!document.getElementById('p-video-lista').classList.contains('activa')) irA('p-video-lista');
      const D = await vmDatos(), vale = _vmFiltroVale(), tipo = k[0], v = k.slice(2), g = _vmGusto(D);
      let t = '', l = [], sets = [], refinar = false;
      const porEst = x=>!_vmL.est.size || [..._vmL.est].some(i=>x.e>>i&1);
      let resto = [];
      if(tipo==='m'){ const ks = [+v, ..._vmL.ani]; t = ks.map(i=>VM_ANIMOS[i].n).join(' + ');
        const a = _vmPorAnimos(D.C.filter(x=>vale(x) && porEst(x)), ks); l = a.todos; resto = a.resto;
        sets = _vmPorAnimos(D.S, ks).todos; refinar = true; }
      else if(tipo==='l'){ const x = D.listas[+v]; t = x.t; l = x.l; refinar = true; }
      else if(tipo==='j'){ const j = D.joyas[+v]; t = j.t; l = j.l; }
      else if(tipo==='a'){ t = v; l = D.C.filter(x=>x.a===v).sort((a,b)=>b.p-a.p); sets = D.S.filter(x=>x.a===v).sort((a,b)=>b.y-a.y); }
      else if(tipo==='d'){ t = +v===2020 ? 'Los 2020' : 'Los '+String(v).slice(2); l = D.C.filter(x=>x.y>=+v && x.y<+v+10); sets = D.S.filter(x=>x.y>=+v && x.y<+v+10); refinar = true; }
      else if(tipo==='i'){ t = VM_IDIOMAS.find(z=>z[0]===+v)[1]; l = D.C.filter(x=>x.l===+v); refinar = true; }
      l = l.filter(x=>vale(x) && porEst(x)); sets = sets.filter(x=>vale(x) && porEst(x));
      if(refinar){ l = [...vmMezclar(l, g), ...vmMezclar(resto.filter(x=>vale(x) && porEst(x)), g)].slice(0, 1500); sets = vmMezclar(sets, g); }
      document.getElementById('vml-tit').textContent = t;
      const m = tipo==='m' ? VM_ANIMOS[+v] : null;
      document.getElementById('vml-modos').innerHTML = (m ? `<div class="vm-banda" style="--dc:${m.c}"><svg viewBox="0 0 24 24" aria-hidden="true">${m.i}</svg><b>${m.n}</b><small>${m.s}</small></div>` : '')
        + (m ? `<div class="ar-aparece vm-chips vm-chips-ani">${vmAnimosOrden().filter(a=>a.k!==m.k).map(a=>`<button type="button" class="${_vmL.ani.has(a.k) ? 'on' : ''}" style="--dc:${a.c}" aria-pressed="${_vmL.ani.has(a.k)}" onclick="vmMezclarAnimo(${a.k})">+ ${a.n}</button>`).join('')}</div>` : '')
        + (refinar ? `<div class="ar-aparece vm-chips">${VM_ESTILOS.map((n,i)=>`<button type="button" class="${_vmL.est.has(i) ? 'on' : ''}" aria-pressed="${_vmL.est.has(i)}" onclick="vmRefinar(${i})">${n}</button>`).join('')}</div>` : '');
      const titulo = [t, ...[..._vmL.est].map(i=>VM_ESTILOS[i])].join(' + ');
      document.getElementById('vml-lista').innerHTML = (sets.length ? `<div id="vml-sets"></div>` : '') + _vmTodos(l.length, 'lista') + (l.length ? _vmRejilla(l, 'lista', titulo) : '<p class="rk-ayuda">Nada con esa mezcla.</p>');
      if(sets.length) _vmFila('vml-sets', tipo==='a' ? 'En directo' : 'En directo: sets y conciertos', '', sets, 'lsets', null);
      _vmTitulos.lsets = titulo+' · en directo';
    }
    function vmRefinar(i){ _vmL.est.has(i) ? _vmL.est.delete(i) : _vmL.est.add(i); vmLista(_vmL.k); }
    function vmMezclarAnimo(k){ _vmL.ani.has(k) ? _vmL.ani.delete(k) : _vmL.ani.add(k); vmLista(_vmL.k); }

    // ══ FESTIVALES: sets y conciertos enteros ════════════════════════════
    let _vmS = {f:'', y:0};
    async function vmDirectos(f, y){
      if(f!==undefined) _vmS = {f, y:0}; if(y!==undefined) _vmS.y = y;
      const el = document.getElementById('vmd-cuerpo'), D = await vmDatos(), F = D.sets.filter(z=>z.l.length>=3).sort((a,b)=>b.l.length-a.l.length), fe = F.find(z=>z.f===_vmS.f) || F[0]; if(!fe) return; _vmS.f = fe.f;
      const años = [...new Set(fe.l.map(x=>x.y).filter(Boolean))].sort((a,b)=>b-a), vale = _vmFiltroVale();
      const l = fe.l.filter(x=>vale(x) && (!_vmS.y || x.y===_vmS.y)).sort((a,b)=>b.y-a.y);
      const arts = new Map(); fe.l.forEach(x=>{ if(!arts.has(x.a)) arts.set(x.a, []); arts.get(x.a).push(x); });
      const top = [...arts.entries()].sort((a,b)=>b[1].length-a[1].length).slice(0, 40);
      el.innerHTML = `<div class="ar-aparece vm-chips">${F.map(z=>`<button type="button" class="${z===fe ? 'on' : ''}" aria-pressed="${z===fe}" onclick="vmDirectos(${_vmJs(z.f)})">${_escHtml(z.f)} <small>${z.l.length}</small></button>`).join('')}</div>
        <div class="desc-fila">${auFilaCab('Artistas', arts.size+' en '+fe.f)}<div class="desc-scroll vm-scroll">${top.map(([n, s])=>_vmArtCard(n, s[0], s.length, 'directos')).join('')}</div></div>
        <div class="desc-fila">${auFilaCab(_vmS.y ? fe.f+' '+_vmS.y : 'Todos los directos')}<div class="ar-aparece vm-chips vm-anos"><button type="button" class="${!_vmS.y ? 'on' : ''}" onclick="vmDirectos(undefined,0)">Todos</button>${años.map(a=>`<button type="button" class="${_vmS.y===a ? 'on' : ''}" onclick="vmDirectos(undefined,${a})">${a}</button>`).join('')}</div>${_vmTodos(l.length, 'dir', l.length===1 ? 'directo' : 'directos')}${_vmRejilla(l, 'dir', fe.f+(_vmS.y ? ' '+_vmS.y : ''))}</div>`;
    }

    // ══ EXPLORAR: buscar y mezclar filtros ═══════════════════════════════
    const _vmF = {m:new Set(), e:new Set(), d:new Set(), i:new Set()};
    function _vmExplora(){
      const c = (k, l)=>l.map(([v, n])=>`<button type="button" class="${_vmF[k].has(v) ? 'on' : ''}" aria-pressed="${_vmF[k].has(v)}" onclick="vmFiltro('${k}',${v})">${n}</button>`).join('');
      document.getElementById('vme-filtros').innerHTML = `<div class="vm-f"><h3>Ánimo</h3><div class="ar-aparece vm-chips">${c('m', VM_ANIMOS.map(m=>[m.k, m.n]))}</div></div>
        <div class="vm-f"><h3>Estilo</h3><div class="ar-aparece vm-chips">${c('e', VM_ESTILOS.map((n,i)=>[i, n]))}</div></div>
        <div class="vm-f"><h3>Década</h3><div class="ar-aparece vm-chips">${c('d', VM_DECADAS.map(d=>[d, d===2020 ? '2020s' : String(d).slice(2)+'s']))}</div></div>
        <div class="vm-f"><h3>Idioma</h3><div class="ar-aparece vm-chips">${c('i', VM_IDIOMAS)}</div></div>`;
      vmBuscar(document.getElementById('vm-q').value);
    }
    function vmFiltro(k, v){ _vmF[k].has(v) ? _vmF[k].delete(v) : _vmF[k].add(v); _vmExplora(); }
    let _vmBT;
    function vmBuscar(q){ clearTimeout(_vmBT); _vmBT = setTimeout(()=>_vmBuscar(q), 160); }
    const _vmPlano = s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
    async function _vmBuscar(q){
      const el = document.getElementById('vme-res'), D = await vmDatos(), Q = _vmPlano(q), hay = Object.values(_vmF).some(s=>s.size);
      if(!Q && !hay){ el.innerHTML = ''; return; }
      let l = (Q ? [...D.C, ...D.S].filter(x=>_vmPlano(x.t+' '+x.a+' '+(x.f||'')).includes(Q)) : [...D.C, ...D.S]).filter(_vmFiltroVale());
      if(_vmF.m.size) l = l.filter(x=>[..._vmF.m].some(i=>x.m>>i&1));
      if(_vmF.e.size) l = l.filter(x=>[..._vmF.e].some(i=>x.e>>i&1));
      if(_vmF.d.size) l = l.filter(x=>x.y && _vmF.d.has(Math.floor(x.y/10)*10));
      if(_vmF.i.size) l = l.filter(x=>_vmF.i.has(x.l));
      l = Q ? l.sort((a,b)=>(b.p||0)-(a.p||0)) : vmMezclar(l, _vmGusto(D));
      const arts = Q ? [...new Set(l.map(x=>x.a))].filter(a=>_vmPlano(a).includes(Q)).slice(0, 12) : [];
      const t = [q, ...VM_ANIMOS.filter(m=>_vmF.m.has(m.k)).map(m=>m.n), ...[..._vmF.e].map(i=>VM_ESTILOS[i])].filter(Boolean).join(' + ') || 'Tu mezcla';
      el.innerHTML = (arts.length ? `<div class="ar-aparece vm-chips vm-arts">${arts.map(a=>`<button type="button" onclick="vmArtista(${_vmJs(a)})">${_escHtml(a)}</button>`).join('')}</div>` : '')
        + _vmTodos(l.length, 'busca') + (l.length ? _vmRejilla(l, 'busca', t) : '<p class="rk-ayuda">Nada con esa mezcla.</p>');
    }

    // ══ MIS VÍDEOS ═══════════════════════════════════════════════════════
    async function vmMios(){
      const el = document.getElementById('vmm-cuerpo'), D = await vmDatos(), l = vmFavs().map(({id})=>D.porId.get(id)).filter(Boolean);
      el.innerHTML = l.length ? _vmTodos(l.length, 'mios') + _vmRejilla(l, 'mios', 'Mis vídeos') : '<p class="rk-ayuda">Marca con ♥ los vídeos que te gusten y aparecerán aquí.</p>';
    }

    // ══ EL REPRODUCTOR ═══════════════════════════════════════════════════
    // Un iframe de YouTube sin cookies; se habla con él por postMessage (la página no carga scripts de YouTube).
    // Cada intento tiene su propio iframe: al cambiar de vídeo se destruye el anterior, y solo cuentan los mensajes
    // de YouTube que llegan del iframe del intento activo. Qué hacer ante cada evento lo decide js/videomood-control.js.
    // La canción elegida es VM.cola[VM.i]; el vídeo que se intenta puede ser otra publicación de esa misma canción.
    const VM = {cola:[], i:0, t:'', fr:null, frI:0, _modo:null};
    const _VM_YT = new Set(['https://www.youtube-nocookie.com', 'https://www.youtube.com']);
    const _vmAhora = ()=>Date.now();
    function _vmCmd(func, args){ try{ VM.fr && VM.fr.contentWindow.postMessage(JSON.stringify({event:'command', func, args:args||[], id:1, channel:'widget'}), 'https://www.youtube-nocookie.com'); }catch(e){} }
    function _vmCrearFr(vid, intento, o){
      const pant = document.querySelector('#vm-ver .vmv-pant'), viejo = document.getElementById('vm-fr');
      const f = document.createElement('iframe'); f.title = 'Vídeo'; f.setAttribute('allow', 'autoplay; encrypted-media; fullscreen; picture-in-picture'); f.setAttribute('allowfullscreen', ''); f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      f.addEventListener('load', ()=>_vmEscuchar(f));
      if(viejo){ viejo.src = 'about:blank'; viejo.replaceWith(f); } else if(pant) pant.prepend(f);
      f.id = 'vm-fr'; VM.fr = f; VM.frI = intento;
      f.src = `https://www.youtube-nocookie.com/embed/${vid}?autoplay=1&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&enablejsapi=1${o && o.start ? '&start='+o.start : ''}&origin=${encodeURIComponent(location.origin)}`;
    }
    function _vmQuitarFr(){ const f = document.getElementById('vm-fr'); if(f) f.src = 'about:blank'; VM.frI = 0; }
    function _vmEscuchar(f){ let n = 0; const t = setInterval(()=>{ if(VM.fr!==f || f._listo || ++n>12) return clearInterval(t); try{ f.contentWindow.postMessage(JSON.stringify({event:'listening', id:1, channel:'widget'}), 'https://www.youtube-nocookie.com'); }catch(e){} }, 250); }
    function _vmMensaje(e){
      const f = VM.fr; if(!f || e.source!==f.contentWindow || !_VM_YT.has(e.origin)) return;
      let d; try{ d = typeof e.data==='string' ? JSON.parse(e.data) : e.data; }catch(x){ return; } if(!d || !d.event) return;
      const n = VM.frI, info = d.info;
      if(d.event==='onReady'){ f._listo = 1; ['onStateChange', 'onError', 'onAutoplayBlocked'].forEach(ev=>_vmCmd('addEventListener', [ev])); VMC.evento(n, 'listo'); }
      else if(d.event==='onStateChange') VMC.evento(n, 'estado', +info);
      else if(d.event==='onError') VMC.evento(n, 'error', +info);
      else if(d.event==='onAutoplayBlocked') VMC.evento(n, 'autoplay');
      else if((d.event==='infoDelivery' || d.event==='initialDelivery') && info){
        if(info.currentTime>0) VMC.evento(n, 'pos', info.currentTime);
        if(d.event==='infoDelivery' && 'playerState' in info) VMC.evento(n, 'estado', +info.playerState);
      }
    }
    const _vmMet = (t, d)=>{ try{ localStorage.setItem('cm:vmetricas', JSON.stringify(vmMetricaSumar(JSON.parse(localStorage.getItem('cm:vmetricas')||'null'), t, d))); }catch(e){} };
    function vmMetricas(){ try{ return vmMetricaResumen(JSON.parse(localStorage.getItem('cm:vmetricas')||'null')); }catch(e){ return null; } }
    const VMC = vmCrearControl({
      cargar:_vmCrearFr, destruir:_vmQuitarFr, reproducir:()=>_vmCmd('playVideo'),
      avanzar:()=>{ VM._modo = 'auto'; vmSiguiente(); },
      alternativas:x=>{ const D = _vmD; if(!D) return []; const no = vmNo(), pen = vmPenActivos(auLeer('vpen', null), _vmAhora()); return vmAlternativas(x, D.todos || (D.todos = [...D.C, ...D.S]), {has:id=>no.has(id) || pen.has(id)}); },
      penalizar:(id, m)=>auGuardar('vpen', vmPenPoner(auLeer('vpen', null), id, m, _vmAhora())),
      limpiar:id=>{ const P = auLeer('vpen', null); if(P && P.ids && P.ids[id]) auGuardar('vpen', vmPenQuitar(P, id)); },
      reportar:(id, c)=>{ if(typeof _vmReportarRoto==='function') _vmReportarRoto(id, c); },
      aviso:o=>_vmAviso(o), metrica:_vmMet,
      ahora:_vmAhora, poner:(f, ms)=>setTimeout(f, ms), quitar:h=>clearTimeout(h),
      visible:()=>document.visibilityState!=='hidden', online:()=>navigator.onLine!==false
    });
    // Aviso sobre el vídeo: qué ha pasado y qué se puede hacer (sin cambiar nunca de canción a escondidas)
    const _VM_MOTIVO = {'100':'Este vídeo ya no está en YouTube', '101':'YouTube no deja verlo fuera de su web', '150':'YouTube no deja verlo fuera de su web',
      '5':'El vídeo no carga en este aparato', '2':'YouTube no reconoce este vídeo', '153':'YouTube rechaza el reproductor (error 153)', tiempo:'YouTube no responde'};
    function _vmAviso(o){
      const pant = document.querySelector('#vm-ver .vmv-pant'); let a = document.getElementById('vmv-aviso');
      if(!o || o.tipo==='salto' || o.tipo==='alternativa'){
        if(a) a.remove();
        if(o && typeof _aviso==='function') _aviso(o.tipo==='salto' ? `${_VM_MOTIVO[o.motivo] || 'No se ha podido poner'} · «${_vmTit(o.x)}»` : `Otra publicación de «${_vmTit(o.x)}»`);
        return;
      }
      if(!pant) return;
      if(!a){ a = document.createElement('div'); a.id = 'vmv-aviso'; a.className = 'vmv-aviso'; a.setAttribute('role', 'alert'); pant.appendChild(a); }
      const bt = (acc, txt, cls)=>`<button type="button" class="${cls||'au-todo'}" onclick="vmAccion(${_vmJs(acc)})">${txt}</button>`;
      const txt = o.tipo==='gesto' ? '' : o.tipo==='sinred' ? 'Sin conexión' : o.tipo==='conred' ? 'Vuelve a haber conexión' : o.tipo==='detenido' ? 'Dos vídeos seguidos sin poder verse' : o.tipo==='vacio' ? 'No queda nada que poner con estos filtros' : (_VM_MOTIVO[o.motivo] || 'No se ha podido poner');
      const N = {reintentar:'Reintentar', youtube:'Abrir en YouTube', siguiente:'Siguiente'};
      const acc = (o.acciones||[]).map((k,i)=>k==='tocar' ? bt('tocar', `<span>${_auIco('play')}Toca para reproducir</span>`, 'dial-play') : N[k] ? bt(k, i ? N[k] : `<span>${N[k]}</span>`, i ? 'vmv-aviso-sec' : 'dial-play') : '').join('');
      const dud = (o.dudosas||[]).map(z=>bt('alt:'+z.id, 'Otra versión: '+_escHtml(z.t), 'vmv-aviso-sec')).join('');
      a.classList.toggle('gesto', o.tipo==='gesto');
      a.innerHTML = (txt ? `<b>${_escHtml(txt)}</b>` : '') + `<div class="vmv-aviso-bt">${acc}${dud}</div>`;
    }
    function vmAccion(k){
      const x = VM.cola[VM.i];
      if(k==='tocar') return VMC.tocar();
      if(k==='reintentar') return VMC.reintentar();
      if(k==='siguiente') return vmSiguienteManual();
      if(k==='youtube'){ const e = VMC.estado(); if(x) window.open('https://www.youtube.com/watch?v='+encodeURIComponent((e && e.vid) || x.id), '_blank', 'noopener'); return; }
      if(k.startsWith('alt:')) return VMC.elegir(k.slice(4));
    }
    function vmVer(grupo, i){ const l = _vmGrupos[grupo]; if(l && l.length) vmPoner(l, i, _vmTitulos[grupo]); }
    function vmVerId(grupo, id){ const l = _vmGrupos[grupo] || []; vmVer(grupo, Math.max(0, l.findIndex(x=>x.id===id))); }
    function vmPoner(l, i, t){
      VM.cola = l.slice(0, 400); VM.i = Math.max(0, i); VM.t = t || 'A continuación'; VM._modo = 'manual';
      try{ if(typeof AU!=='undefined' && AU.el && !AU.el.paused) AU.el.pause(); }catch(e){}
      let z = document.getElementById('vm-ver');
      if(!z){ z = document.createElement('div'); z.id = 'vm-ver'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); z.setAttribute('aria-label', 'VideoMood'); document.body.appendChild(z);
        z.innerHTML = `<div class="vmv-cab"><button type="button" class="au-ico" onclick="vmCerrar()" aria-label="Cerrar">${_auIco('abajo')}</button><b>Video<em>Mood</em></b><span></span></div>
          <div class="vmv-cuerpo"><div class="vmv-pant"></div>
          <div class="vmv-lado"><div class="vmv-info" id="vmv-info"></div><div class="vmv-cola-cab"><b id="vmv-t"></b><span id="vmv-n"></span></div><div class="vmv-cola" id="vmv-cola"></div></div></div>`;
        document.getElementById('vmv-cola').addEventListener('click', e=>{ const b = e.target.closest('[data-p]'); if(b){ VM.i = +b.dataset.p; VM._modo = 'manual'; _vmTocar(); } }); }
      if(!z.classList.contains('on')){ z.classList.add('on'); document.body.classList.add('en-vmv'); history.pushState({...(history.state||{}), vmv:1}, ''); }
      _vmTocar();
    }
    window.addEventListener('message', _vmMensaje);
    document.addEventListener('visibilitychange', ()=>VMC.visibilidad());
    window.addEventListener('online', ()=>VMC.red(true)); window.addEventListener('offline', ()=>VMC.red(false));
    function _vmTocar(){
      const x = VM.cola[VM.i]; if(!x) return;
      const modo = VM._modo || 'auto'; VM._modo = null;
      const f = vmEsFav(x.id), M = VM_ANIMOS.filter(m=>x.m>>m.k&1).map(m=>m.n), E = VM_ESTILOS.filter((n,i)=>x.e>>i&1);
      document.getElementById('vmv-info').innerHTML = `<h2>${_escHtml(_vmTit(x))}</h2><button type="button" class="vmv-art" onclick="vmCerrar();vmArtista(${_vmJs(x.a)})">${_escHtml(x.set ? x.t : x.a||'')}</button>
        <div class="vmv-et">${[x.set ? x.f : '', x.y, x.dur, ...M, ...E].filter(Boolean).slice(0, 6).map(s=>`<span>${_escHtml(s)}</span>`).join('')}</div>
        <div class="dial-bot vmv-bot"><button type="button" class="au-ico au-fav${f ? ' on' : ''}" data-vmfav="${x.id}" aria-pressed="${f}" aria-label="Me gusta" onclick="vmFav('${x.id}')">${_auIco('corazon')}</button><button type="button" class="au-ico" aria-label="No me pongas este" onclick="vmNoQuiero()">${_auIco('x')}</button><button type="button" class="dial-play" onclick="vmSiguienteManual()"><span>${_auIco('delante')}Siguiente</span></button></div>`;
      document.getElementById('vmv-t').textContent = VM.t; document.getElementById('vmv-n').textContent = `${VM.i+1} / ${VM.cola.length}`;
      document.getElementById('vmv-cola').innerHTML = VM.cola.slice(VM.i+1, VM.i+41).map((y,k)=>`<button type="button" class="vmv-fila" data-p="${VM.i+1+k}"><span class="vm-img">${_vmImg(y.id)}${y.dur ? `<i>${_escHtml(y.dur)}</i>` : ''}</span><span><b>${_escHtml(_vmTit(y))}</b><small>${_escHtml(_vmSub(y))}</small></span></button>`).join('');
      document.getElementById('vmv-cola').scrollTop = 0;
      const start = VM.desde || 0; VM.desde = 0;
      VMC.seleccionar(x, modo, {start});
    }
    // Siguiente: salta lo que ya no vale; al acabar la cola se vuelven a aplicar los filtros antes de mezclar
    function vmSiguiente(){
      const vale = _vmFiltroVale(); do{ VM.i++; }while(VM.i<VM.cola.length && !vale(VM.cola[VM.i]));
      if(VM.i>=VM.cola.length){ VM.cola = vmMezclar(VM.cola.filter(vale)); VM.i = 0;
        if(!VM.cola.length){ VMC.cancelar(); _vmAviso({tipo:'vacio'}); return; } }
      _vmTocar();
    }
    // Siguiente pulsado: responde al momento y sigue como reproducción continua (no es elegir una canción concreta)
    function vmSiguienteManual(){ VMC.reanudar(); VM._modo = 'auto'; vmSiguiente(); }
    function vmNoQuiero(){ const x = VM.cola[VM.i]; if(x) auGuardar('vno', [...vmNo(), x.id]); vmSiguienteManual(); }
    function vmCerrar(desdeAtras){
      const z = document.getElementById('vm-ver'); if(!z || !z.classList.contains('on')) return;
      z.classList.remove('on'); document.body.classList.remove('en-vmv'); VMC.cancelar();
      if(!desdeAtras && history.state && history.state.vmv) history.back();
    }
    window.addEventListener('popstate', ()=>{ if(!(history.state && history.state.vmv)) vmCerrar(true); });
    document.addEventListener('keydown', e=>{ if(e.key==='Escape' && document.body.classList.contains('en-vmv')) vmCerrar(); });
