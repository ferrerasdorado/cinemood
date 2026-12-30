// CineMood · RetroMood: consolas de siempre en el móvil. Juegos homebrew gratis (Homebrew Hub) y tus propias copias.
// (Parte de index.html; se carga como script clásico, después de js/audio-casa.js: todo comparte el mismo ámbito global.)
//
// Datos: datos/retro.json (python herramientas/retro.py). Los archivos de los juegos y sus capturas se cargan desde
// Homebrew Hub, que deja leerlos desde la web. El emulador (EmulatorJS, GPL-3.0) va en retro-juego.html, dentro de un
// marco: así se apaga entero al salir y no toca nada de CineMood. Los botones los pone RetroMood y se los pasa al marco.
// Partidas guardadas y juegos propios: en este aparato (IndexedDB). Favoritos: también en tu cuenta (auSubir, clave «j»).

    // ══ SU CASA: barra y pantallas propias, como TVMood ═══════════════════
    Object.assign(_AUI, {
      mando:'<path d="M7 9h10a4.500 4.500 0 014.300 5.800l-1 3.300A2.300 2.300 0 0116 18.500l-1.600-2h-4.800L8 18.500a2.300 2.300 0 01-4.300-.4l-1-3.300A4.500 4.500 0 017 9z"/><path d="M7.500 12v3M6 13.500h3"/><circle cx="16" cy="12.500" r=".6" fill="currentColor"/><circle cx="17.500" cy="14.500" r=".6" fill="currentColor"/>',
      cartucho:'<path d="M6 3h9l3 3v15H6z"/><rect x="8.500" y="7" width="7" height="6" rx="1"/><path d="M9 17v2M12 17v2M15 17v2"/>',
      guardar:'<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>', cargar:'<path d="M4 12a8 8 0 108-8 8.500 8.500 0 00-6 2.500L4 8.500"/><path d="M4 4v4.500h4.500"/>',
      rapido:'<path d="M3 6l8 6-8 6zM12 6l8 6-8 6z"/>', pantalla:'<rect x="3" y="4.500" width="18" height="13" rx="2"/><path d="M3 9h18M3 13h18M9 21h6M12 17.500V21"/>',
      vol:'<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path d="M15.500 9a4.500 4.500 0 010 6M18 6.500a8 8 0 010 11"/>', mudo:'<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>',
      subir:'<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>', consola:'<rect x="6" y="2.500" width="12" height="19" rx="2.500"/><rect x="8.500" y="5" width="7" height="6" rx="1"/><path d="M9 15v3M7.500 16.500h3"/><circle cx="15" cy="16" r=".9"/>'
    });
    _CASA_ICO.consolas = _AUI.consola; _CASA_ICO.mios = _CASA_ICO.mios || '<path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0112 7.200 4.300 4.300 0 0119.500 10c0 5.400-7.500 10-7.500 10z"/>';
    _CASA.retro = {inicio:'p-retro', consolas:'p-retro-consolas', explora:'p-retro-explora', mios:'p-retro-mios'};
    const _RT_P = {'p-retro':'inicio', 'p-retro-consolas':'consolas', 'p-retro-explora':'explora', 'p-retro-mios':'mios', 'p-retro-lista':'explora', 'p-retro-juego':'inicio'};
    Object.keys(_RT_P).forEach(k=>{ _CASA_DE[k] = 'retro'; _CASA_TAB[k] = _RT_P[k]; _TAB_DE_PANTALLA[k] = 'cuenta'; });
    _CASA_DETALLE.add('p-retro-lista'); _CASA_DETALLE.add('p-retro-juego');
    _CASA_BARRA.retro = ['RetroMood', [['inicio','Inicio'],['consolas','Consolas'],['explora','Explorar'],['mios','Mis juegos']]];
    Object.assign(_CASA_PINTA, {'p-retro':()=>_rtPintar(), 'p-retro-consolas':()=>rtConsolasPintar(), 'p-retro-explora':()=>_rtExplora(), 'p-retro-mios':()=>rtMiosPintar()});
    { const antes = _tabActualizar; window._tabActualizar = _tabActualizar = function(id){
        const r = antes(id), de = _CASA_DE[id]; document.body.classList.toggle('en-retro', de==='retro' || (de==='*' && _casa==='retro'));
        if(id!=='p-retro-consolas') _rtConsPararTodo();
        return r; }; }
    function abrirRetroMood(){ _casa = 'retro'; irA('p-retro'); _rtPintar(); auBajar().then(c=>{ if(c) _rtPintarMios(); }); }

    // ══ CONSOLAS, GÉNEROS Y ÁNIMOS ═══════════════════════════════════════
    // core: el sistema de EmulatorJS · r: proporción de su pantalla · cara: botones de la derecha (nombre → número de RetroArch)
    const RT_CONS = {
      gb:  {n:'Game Boy', c:'#9bbc0f', core:'gb', r:160/144, cara:[['B',0],['A',8]], menu:[['Select',2],['Start',3]]},
      gbc: {n:'Game Boy Color', c:'#a35cff', core:'gb', r:160/144, cara:[['B',0],['A',8]], menu:[['Select',2],['Start',3]]},
      gba: {n:'Game Boy Advance', c:'#5b5bd6', core:'gba', r:240/160, cara:[['B',0],['A',8]], menu:[['Select',2],['Start',3]], hombros:[['L',10],['R',11]]},
      nes: {n:'NES', c:'#e0303b', core:'nes', r:4/3, cara:[['B',0],['A',8]], menu:[['Select',2],['Start',3]]},
      snes:{n:'Super Nintendo', c:'#7b6cf6', core:'snes', r:4/3, cara:[['Y',1],['X',9],['B',0],['A',8]], menu:[['Select',2],['Start',3]], hombros:[['L',10],['R',11]], rombo:true},
      md:  {n:'Mega Drive', c:'#2f6bff', core:'segaMD', r:4/3, cara:[['A',1],['B',0],['C',8]], menu:[['Start',3]]},
      sms: {n:'Master System', c:'#ff3b3b', core:'segaMS', r:4/3, cara:[['1',0],['2',8]], menu:[['Start',3]]},
      gg:  {n:'Game Gear', c:'#24c4a6', core:'segaGG', r:160/144, cara:[['1',0],['2',8]], menu:[['Start',3]]}
    };
    const RT_HOMEBREW = ['gb','gbc','gba','nes'];
    const RT_EXT = {gb:'gb', gbc:'gbc', cgb:'gbc', gba:'gba', agb:'gba', nes:'nes', unf:'nes', sfc:'snes', smc:'snes', fig:'snes', swc:'snes', md:'md', gen:'md', smd:'md', bin:'md', sms:'sms', gg:'gg'};
    const RETRO_GEN = [['accion','Acción'],['aventura','Aventura'],['puzle','Puzles'],['plataformas','Plataformas'],['rpg','Rol'],['arcade','Arcade'],['disparos','Disparos'],['historias','Historias'],['estrategia','Estrategia'],['carreras','Carreras'],['deportes','Deportes'],['ritmo','Ritmo y música'],['simulacion','Simulación'],['terror','Terror'],['roguelike','Roguelike'],['dos','Dos jugadores']];
    const _rtBit = k=>1<<RETRO_GEN.findIndex(x=>x[0]===k);
    const RT_ANIMOS = [
      {k:'rapida', n:'Una partida rápida', s:'Arcade y disparos', g:['arcade','disparos'], c:'#ff4f7b', i:'<path d="M13 2L4.500 13.500H11L10 22l8.500-11.500H12z"/>'},
      {k:'coco', n:'Darle al coco', s:'Puzles y estrategia', g:['puzle','estrategia'], c:'#3fb8ff', i:'<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900V15h7v-1.100A6 6 0 0012 3z"/>'},
      {k:'aventura', n:'Vivir una aventura', s:'Aventura y rol', g:['aventura','rpg'], c:'#ffaa1f', i:'<path d="M14.500 4.500l5 5L9 20H4v-5z"/><path d="M12 7l5 5"/>'},
      {k:'saltar', n:'Saltar y correr', s:'Plataformas y acción', g:['plataformas','accion'], c:'#43d662', i:'<path d="M4 20h16M7 16l3-6 3 2 3-6"/><circle cx="16" cy="5" r="1.500"/>'},
      {k:'historias', n:'Que me cuenten algo', s:'Historias y novelas visuales', g:['historias'], c:'#b783ff', i:'<path d="M4 5h11a4 4 0 014 4v10H8a4 4 0 01-4-4z"/><path d="M8 10h7M8 14h5"/>'},
      {k:'velocidad', n:'A toda velocidad', s:'Carreras y deportes', g:['carreras','deportes'], c:'#ffd23f', i:'<path d="M4 17a8 8 0 1116 0"/><path d="M12 17l4-6"/>'},
      {k:'reto', n:'Un buen reto', s:'Roguelikes y disparos sin piedad', g:['roguelike'], c:'#ff6ad5', i:'<path d="M12 3l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.400 6.800 19.200l1-5.900L3.500 9.200l5.900-.8z"/>'},
      {k:'miedo', n:'Pasar miedo', s:'Terror', g:['terror'], c:'#ff5a3c', i:'<path d="M5 20V10a7 7 0 0114 0v10l-2.300-1.500L14.300 20 12 18.500 9.700 20l-2.400-1.500z"/><path d="M9.500 11h.01M14.500 11h.01"/>'},
      {k:'ritmo', n:'Al ritmo', s:'Ritmo y música', g:['ritmo'], c:'#2fe6c3', i:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'},
      {k:'calma', n:'Algo tranquilo', s:'Simulación y cosas bonitas', g:['simulacion'], c:'#8f9bff', i:'<path d="M20 14.500A8 8 0 019.500 4a8 8 0 1010.500 10.500z"/>'}
    ];

    // ══ DATOS ════════════════════════════════════════════════════════════
    const _rtReg = new Map();   // id → juego (los botones solo llevan el id)
    const rtApuntar = l=>{ l.forEach(x=>_rtReg.set(x.id, x)); return l; };
    const rtGrupo = (k, l)=>{ (window._rtGrupos = window._rtGrupos||{})[k] = rtApuntar(l); return l; };
    let _rtP = null;
    function rtDatos(){
      return _rtP || (_rtP = fetch('datos/retro.json?v=6356d43a').then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(j=>{
        const seg = s=>String(s).split('/').map(encodeURIComponent).join('/');
        const L = j.juegos.map(g=>{ const dir = j.base+j.bases[g.b]+'/entries/'+seg(g.s)+'/', i = (g.i||[]).map(f=>dir+seg(f));
          return {id:'h:'+g.s, s:g.s, n:g.t, c:g.c, u:dir+seg(g.f), i, l:i[0]||'', d:g.d||'', y:g.y||0, g:g.g||0, a:g.a||'', w:g.w||'', lic:g.l||'', v:g.v||'', o:!!g.o, x:g.x||''}; });
        rtApuntar(L); return {L, dest:j.destacados.map(s=>_rtReg.get('h:'+s)).filter(Boolean)}; }).catch(e=>{ _rtP = null; throw e; }));
    }
    async function rtPorIds(ids){ const {L} = await rtDatos(); const s = new Set(ids); return L.filter(x=>s.has(x.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)); }
    const _rtGenTxt = x=>x.genero ? [x.genero] : RETRO_GEN.filter((g,i)=>x.g&(1<<i)).map(g=>g[1]);
    const _rtSub = x=>[RT_CONS[x.c]?.n, x.y||'', x.propio ? 'Tu copia' : ''].filter(Boolean).join(' · ');

    // ── Lo de este aparato: partidas guardadas y juegos propios (IndexedDB) ──
    let _rtDbP = null;
    function _rtDb(){
      return _rtDbP || (_rtDbP = new Promise((ok, mal)=>{ const r = indexedDB.open('cm-retro', 1);
        r.onupgradeneeded = ()=>{ const d = r.result; if(!d.objectStoreNames.contains('partidas')) d.createObjectStore('partidas', {keyPath:'k'}); if(!d.objectStoreNames.contains('propios')) d.createObjectStore('propios', {keyPath:'id'}); };
        r.onsuccess = ()=>ok(r.result); r.onerror = ()=>{ _rtDbP = null; mal(r.error); }; }));
    }
    async function _rtTx(almacen, modo, f){ const d = await _rtDb(); return new Promise((ok, mal)=>{ const t = d.transaction(almacen, modo), s = t.objectStore(almacen); let res; const r = f(s); if(r) r.onsuccess = ()=>{ res = r.result; }; t.oncomplete = ()=>ok(res); t.onerror = t.onabort = ()=>mal(t.error); }); }
    const rtPartida = k=>_rtTx('partidas', 'readonly', s=>s.get(k)).catch(()=>null);
    const rtPartidas = ()=>_rtTx('partidas', 'readonly', s=>s.getAll()).then(l=>(l||[]).sort((a,b)=>b.t-a.t)).catch(()=>[]);
    const _rtPartidaGuardar = p=>_rtTx('partidas', 'readwrite', s=>s.put(p));
    const _rtPartidaQuitar = k=>_rtTx('partidas', 'readwrite', s=>s.delete(k));
    const rtPropios = ()=>_rtTx('propios', 'readonly', s=>s.getAll()).then(l=>(l||[]).sort((a,b)=>b.t-a.t)).catch(()=>[]);
    const _rtPropioGuardar = p=>_rtTx('propios', 'readwrite', s=>s.put(p));
    const _rtPropioQuitar = id=>_rtTx('propios', 'readwrite', s=>s.delete(id));
    // Un juego propio como los demás (sin el archivo: ese se lee al jugar)
    const _rtDePropio = p=>({id:p.id, s:p.id, n:p.n, c:p.c, u:'', i:[], l:'', d:p.d||'', y:p.y||0, g:0, propio:true, caratula:p.car||'', genero:p.gen||'', crc:p.crc||'', completo:p.completo||'', cl:p.cl||''});
    const _rtImgs = new Map();   // capturas guardadas (Blob) → dirección para <img>
    function _rtBlobUrl(k, b){ if(!b) return ''; const v = _rtImgs.get(k); if(v && v.b===b) return v.u; if(v) URL.revokeObjectURL(v.u); const u = URL.createObjectURL(b); _rtImgs.set(k, {b, u}); return u; }

    // ══ EL CARTUCHO: cada juego es su cartucho, con su captura en la etiqueta ══
    function _rtTono(s){ let h = 0; for(const c of String(s||'')) h = (h*31+c.charCodeAt(0))%360; return h; }
    function rtCart(x, clase){
      const img = x.caratula || x.l || x.cap || '', h = _rtTono(x.n);
      return `<span class="rc rc-${x.c} ${clase||''}" style="--h:${h}"><span class="rc-et">${img ? `<img src="${_escHtml(img)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="this.classList.add('ok')" onerror="this.remove()">` : ''}<b>${_escHtml(x.n)}</b></span><i class="rc-marca" aria-hidden="true">${_escHtml((RT_CONS[x.c]?.n||'').replace('Game Boy ','GB ').replace('Super Nintendo','SNES'))}</i></span>`;
    }
    function rtCard(x, grupo){
      const id = _escHtml(x.id);
      return `<button type="button" class="rt-card" onclick="rtFicha('${id}','${grupo||''}')">${rtCart(x)}<b>${_escHtml(x.n)}</b><small>${_escHtml(_rtSub(x))}</small></button>`;
    }
    function _rtFila(el, t, sub, l, grupo, accion, txt){
      if(typeof el==='string') el = document.getElementById(el); if(!el) return;
      if(!l.length){ el.innerHTML = ''; return; } rtGrupo(grupo, l);
      el.innerHTML = `<div class="desc-fila">${auFilaCab(t, sub, accion, txt)}<div class="desc-scroll rt-scroll">${l.slice(0,30).map(x=>rtCard(x, grupo)).join('')}</div></div>`;
    }

    // ══ INICIO ═══════════════════════════════════════════════════════════
    async function _rtPintar(){
      const d = document.getElementById('rt-dial'), c = document.getElementById('rt-cuerpo'); _casaPerfil(d, 'rt-cuerpo');
      if(!d.childElementCount) d.innerHTML = `<div class="dial-bg" aria-hidden="true"><i></i><i></i></div>
        <header class="casa-cab"><button type="button" class="casa-salir" onclick="casaSalir()" aria-label="Salir">${_auIco('atras')}</button><h1>Retro<em>Mood</em></h1><button type="button" onclick="rtAzar()">${_auIco('azar')}Sorpréndeme</button></header>
        <p class="dial-sal" id="rt-dial-sal"></p>
        <div class="dial-caja"><button type="button" class="dial-f izq" onclick="document.getElementById('rt-dial')._mueve(-1)" aria-label="Anterior">${_auIco('atras')}</button><div class="dial-pista"></div><button type="button" class="dial-f der" onclick="document.getElementById('rt-dial')._mueve(1)" aria-label="Siguiente">${_auIco('atras')}</button></div>
        <div class="dial-info" id="rt-dial-info"></div>`;
      document.getElementById('rt-dial-sal').textContent = _saludo()+'. Elige cartucho y a jugar.';
      if(!c.childElementCount){
        c.innerHTML = `<div id="rt-seguir"></div>
          <div class="desc-fila" id="rt-animos-f">${auFilaCab('¿A qué te apetece jugar?')}<div class="animos" id="rt-animos"></div></div>
          <button type="button" class="cata-tarj rt-azar-tarj" onclick="rtAzar()"><span class="rt-tragaperras" aria-hidden="true"><i></i><i></i><i></i></span><span><b>¿No sabes a qué jugar?</b><small>Tira de la palanca y que decidan los cartuchos.</small><em>Sorpréndeme</em></span></button>
          <div id="rt-dest"></div><div id="rt-clasicos"></div><div id="rt-nuevos"></div><div id="rt-favs"></div><div id="rt-rec"></div>
          <div id="rt-c-gba"></div><div id="rt-c-gbc"></div><div id="rt-c-gb"></div><div id="rt-c-nes"></div>
          <button type="button" class="cata-tarj rt-tuyos-tarj" onclick="rtTuyos()"><span class="rt-tuyos-ani" aria-hidden="true"><i></i><i></i></span><span><b>Juega a los tuyos</b><small>Carga la copia de un juego que tengas (.zip, .gba, .sfc, .nes…). Se queda en este aparato.</small><em>Cargar un juego</em></span></button>
          <p class="au-pie">Juegos homebrew de <a href="https://hh.gbdev.io" target="_blank" rel="noopener">Homebrew Hub</a>: los publican sus autores para jugarlos gratis, y cada ficha lleva a su web. El emulador es <a href="https://github.com/EmulatorJS/EmulatorJS" target="_blank" rel="noopener">EmulatorJS</a> (GPL-3.0). Las partidas se guardan en este aparato.</p>`;
      }
      _rtPintarMios(); _rtSeguir();
      try{
        const {L, dest} = await rtDatos();
        document.getElementById('rt-animos').innerHTML = RT_ANIMOS.filter(m=>L.filter(x=>x.g & m.g.reduce((a,k)=>a|_rtBit(k),0)).length>=6).map(m=>_animo(m,'rtAnimo')).join('');
        if(!d.dataset.k){ d.dataset.k = '1'; const D = rtGrupo('dial', dest.slice(0,24));
          auDial(d, D, {i:0, arte:x=>`<span class="rt-disco">${rtCart(x,'grande')}</span>`, centro:x=>_rtInfo(x), toca:x=>rtFicha(x.id,'dial')}); }
        _rtFila('rt-dest', 'Destacados', 'Lo mejor del homebrew, para empezar', dest, 'dest', "rtLista('dest')", 'Todos');
        _rtFila('rt-nuevos', 'Recién llegados', 'Lo último que han publicado sus autores', [...L].sort((a,b)=>b.a.localeCompare(a.a)).slice(0,30), 'nuevos', "rtLista('nuevos')", 'Todos');
        _rtWiki().then(W=>_rtFila('rt-clasicos', 'Grandes clásicos', 'Los más conocidos de cada consola, con su ficha completa', W.L.slice(0,30).map(o=>_rtDeWiki(o, W)), 'clasicos', "rtLista('clasicos')", 'Todos')).catch(()=>{});
        for(const k of ['gba','gbc','gb','nes']){ const l = L.filter(x=>x.c===k); auPerezosa(document.getElementById('rt-c-'+k), el=>_rtFila(el, RT_CONS[k].n, l.length+' juegos', l, 'c-'+k, `rtLista('c:${k}')`, 'Todos')); }
      }catch(e){ document.getElementById('rt-dest').innerHTML = `<p class="rk-ayuda">No se ha podido cargar el catálogo. <button type="button" class="au-todo" onclick="_rtP=null;_rtPintar()">Reintentar</button></p>`; }
    }
    function _rtPintarMios(){
      const fav = auLeer('rtfav', []), rec = auLeer('rtrec', []); rtApuntar([...fav, ...rec].filter(x=>!x.propio));
      _rtFila('rt-favs', 'Tus juegos favoritos', '', fav, 'favs', "casaIr('mios')");
      _rtFila('rt-rec', 'Jugados hace poco', '', rec.filter(x=>!x.propio), 'rec');
    }
    function _rtInfo(x){
      const e = document.getElementById('rt-dial-info'), id = _escHtml(x.id), f = rtEsFav(x.id); e.dataset.rt = x.id;
      e.innerHTML = `<h2>${_escHtml(x.n)}</h2><p>${_escHtml([RT_CONS[x.c]?.n, ..._rtGenTxt(x).slice(0,2), x.y||''].filter(Boolean).join(' · '))}</p>
        <div class="dial-bot"><button type="button" class="au-ico au-fav${f ? ' on' : ''}" data-rtfav="${id}" aria-pressed="${f}" aria-label="Favorito: ${_escHtml(x.n)}" onclick="rtFav('${id}')">${_auIco('corazon')}</button><button type="button" class="rt-jugar" onclick="rtJugar('${id}')">${_auIco('play')}Jugar</button><button type="button" class="au-ico" aria-label="Ficha de ${_escHtml(x.n)}" onclick="rtFicha('${id}','dial')">${_AUI.cartucho ? `<svg viewBox="0 0 24 24" aria-hidden="true">${_AUI.cartucho}</svg>` : ''}</button></div>`;
    }
    async function _rtSeguir(){
      const el = document.getElementById('rt-seguir'); if(!el) return;
      const P = (await rtPartidas()).filter(p=>p.slot==='auto').slice(0,12); if(!P.length){ el.innerHTML = ''; return; }
      const L = P.map(p=>({...p.juego, cap:_rtBlobUrl(p.k, p.img), t:p.t})); rtGrupo('seguir', L);
      el.innerHTML = `<div class="desc-fila">${auFilaCab('Seguir jugando', 'Donde lo dejaste')}<div class="desc-scroll rt-scroll">${L.map(x=>`<button type="button" class="rt-seg" onclick="rtJugar('${_escHtml(x.id)}',{seguir:1})"><span class="rt-seg-p rc-${x.c}">${x.cap ? `<img src="${_escHtml(x.cap)}" alt="">` : rtCart(x)}<i>${_auIco('play')}</i></span><b>${_escHtml(x.n)}</b><small>${_escHtml(RT_CONS[x.c]?.n||'')} · ${_escHtml(_rtHace(x.t))}</small></button>`).join('')}</div></div>`;
    }
    function _rtHace(t){ const m = Math.round((Date.now()-t)/60000); return m<2 ? 'ahora mismo' : m<60 ? `hace ${m} min` : m<1440 ? `hace ${Math.round(m/60)} h` : m<2880 ? 'ayer' : `hace ${Math.round(m/1440)} días`; }

    // ── Ánimos y listas ──
    async function rtAnimo(k){ const m = RT_ANIMOS.find(x=>x.k===k); if(m) rtLista('g:'+m.g.join(','), m.n); }
    const RTL = {k:'', t:'', orden:'dest', c:'', L:[], n:0, tipo:'', H:[], W:[]};
    // Los estados de ánimo y los géneros enseñan los clásicos (con ficha, aunque no los tengas) y el homebrew que se juega ya
    async function rtLista(k, titulo){
      const {L, dest} = await rtDatos(); let l = L, t = titulo || '', w = [];
      if(k==='dest'){ l = dest; t = 'Destacados'; }
      else if(k==='nuevos'){ l = [...L].sort((a,b)=>b.a.localeCompare(a.a)); t = 'Recién llegados'; }
      else if(k==='clasicos'){ l = []; t = 'Grandes clásicos'; }
      else if(k.startsWith('c:')){ const c = k.slice(2); l = L.filter(x=>x.c===c); t = RT_CONS[c].n; }
      else if(k.startsWith('g:')){ const b = k.slice(2).split(',').reduce((a,g)=>a|_rtBit(g),0); l = L.filter(x=>x.g & b); t = t || RETRO_GEN.find(g=>g[0]===k.slice(2))?.[1] || 'Juegos'; }
      if(k==='clasicos' || k.startsWith('g:') || k.startsWith('c:')){
        try{ const W = await _rtWiki(), b = k.startsWith('g:') ? k.slice(2).split(',').reduce((a,g)=>a|_rtBit(g),0) : 0, c = k.startsWith('c:') ? k.slice(2) : '';
          w = W.L.filter(o=>c ? o.cs[c] : !b || (o.g & b)).map(o=>_rtDeWiki(o, W, c)); }catch(e){ w = []; } }
      const tipo = w.length && l.length ? (k.startsWith('c:') ? 'homebrew' : 'clasicos') : w.length ? 'clasicos' : '';
      Object.assign(RTL, {k, t, H:l, W:w, tipo, L:tipo==='clasicos' ? w : l, c:k.startsWith('c:') ? 'fija' : '', orden:k==='nuevos' ? 'nuevos' : 'dest', n:0});
      irA('p-retro-lista'); _rtListaPintar();
    }
    function rtListaTipo(t){ RTL.tipo = t; RTL.L = t==='clasicos' ? RTL.W : RTL.H; if(RTL.c!=='fija') RTL.c = ''; if(RTL.orden==='nuevos' && t==='clasicos') RTL.orden = 'dest'; _rtListaPintar(); scrollTo({top:0}); }
    function _rtListaPintar(){
      document.getElementById('rtl-tit').textContent = RTL.t;
      const cons = [...new Set(RTL.L.map(x=>x.c))].filter(c=>RT_CONS[c]), filtro = RTL.c==='fija' ? '' : RTL.c, cl = RTL.tipo==='clasicos';
      document.getElementById('rtl-modos').innerHTML = (RTL.H.length && RTL.W.length ? `<div class="au-atajos rt-chips rt-tipo" role="group" aria-label="Qué juegos">${[['clasicos','Clásicos', RTL.W.length],['homebrew','Para jugar ya', RTL.H.length]].map(([k,n,c])=>`<button type="button" class="${RTL.tipo===k ? 'on' : ''}" aria-pressed="${RTL.tipo===k}" onclick="rtListaTipo('${k}')">${n} <small>${c}</small></button>`).join('')}</div>` : '')
        + `<div class="au-atajos rt-chips" role="group" aria-label="Ordenar">${[['dest', cl ? 'Más conocidos' : 'Destacados'],['nuevos', cl ? 'Más recientes' : 'Más nuevos'],['az','De la A a la Z']].map(([k,n])=>`<button type="button" class="${RTL.orden===k ? 'on' : ''}" aria-pressed="${RTL.orden===k}" onclick="RTL.orden='${k}';RTL.n=0;_rtListaPintar()">${n}</button>`).join('')}</div>`
        + (RTL.c!=='fija' && cons.length>1 ? `<div class="au-atajos rt-chips" role="group" aria-label="Consola"><button type="button" class="${!filtro ? 'on' : ''}" onclick="RTL.c='';RTL.n=0;_rtListaPintar()">Todas</button>${cons.map(c=>`<button type="button" class="${filtro===c ? 'on' : ''}" onclick="RTL.c='${c}';RTL.n=0;_rtListaPintar()">${_escHtml(RT_CONS[c].n)}</button>`).join('')}</div>` : '');
      let l = RTL.L.filter(x=>!filtro || x.c===filtro);
      if(RTL.orden==='nuevos') l = [...l].sort((a,b)=>a.a && b.a ? b.a.localeCompare(a.a) : (b.y||0)-(a.y||0)); else if(RTL.orden==='az') l = [...l].sort((a,b)=>a.n.localeCompare(b.n, 'es'));
      rtGrupo('lista', l); RTL.vis = l; RTL.n = 0;
      const el = document.getElementById('rtl-lista'); el.innerHTML = `<p class="rt-cuenta">${l.length} ${l.length===1 ? 'juego' : 'juegos'}${cl ? ' · toca uno para ver su ficha; si tienes tu copia, se juega desde ahí' : ''}</p><div class="rt-rejilla" id="rtl-rej"></div><i id="rtl-mas" class="rt-mas"></i>`;
      _rtListaMas();
    }
    function _rtListaMas(){
      const rej = document.getElementById('rtl-rej'), mas = document.getElementById('rtl-mas'); if(!rej) return;
      const tramo = RTL.vis.slice(RTL.n, RTL.n+48); RTL.n += tramo.length; rej.insertAdjacentHTML('beforeend', tramo.map(x=>rtCard(x,'lista')).join(''));
      if(mas._io) mas._io.disconnect(); if(RTL.n<RTL.vis.length){ mas._io = new IntersectionObserver(e=>{ if(e.some(y=>y.isIntersecting)) _rtListaMas(); }, {rootMargin:'600px 0px'}); mas._io.observe(mas); }
    }

    // ══ CONSOLAS ═════════════════════════════════════════════════════════
    // Cada consola, dibujada, con sus juegos pasando por su pantalla
    let _rtConsT = [];
    function _rtConsPararTodo(){ _rtConsT.forEach(clearInterval); _rtConsT = []; }
    async function rtConsolasPintar(){
      const el = document.getElementById('rtc-lista'); _rtConsPararTodo();
      let L = []; try{ L = (await rtDatos()).L; }catch(e){}
      el.innerHTML = RT_HOMEBREW.map(k=>{ const l = L.filter(x=>x.c===k);
        return `<button type="button" class="rt-cons rt-cons-${k}" onclick="rtLista('c:${k}')" style="--cc:${RT_CONS[k].c}"><span class="rt-maq rt-maq-${k}" aria-hidden="true"><span class="rt-maq-p"><img alt="" data-k="${k}"></span><i class="rt-maq-x"></i><i class="rt-maq-b"></i></span><span class="rt-cons-t"><b>${RT_CONS[k].n}</b><small>${l.length} juegos homebrew</small><em>Ver los juegos</em></span></button>`; }).join('')
        + `<div class="rt-otras"><h3>Y con tus propios juegos</h3><p>Además de estas, RetroMood abre tus copias de Super Nintendo, Mega Drive, Master System y Game Gear.</p><div class="rt-otras-l">${['snes','md','sms','gg'].map(k=>`<span style="--cc:${RT_CONS[k].c}">${RT_CONS[k].n}</span>`).join('')}</div><button type="button" class="cta-btn" onclick="rtTuyos()">Cargar un juego</button></div>`;
      // la pantalla de cada consola va pasando capturas de sus juegos
      el.querySelectorAll('.rt-maq-p img').forEach(img=>{ const l = L.filter(x=>x.c===img.dataset.k && x.i.length); if(!l.length) return; let i = Math.floor(Math.random()*l.length);
        const poner = ()=>{ const x = l[i++ % l.length]; const t = new Image(); t.referrerPolicy = 'no-referrer'; t.onload = ()=>{ img.src = t.src; img.classList.add('ok'); }; t.src = x.i[x.i.length>1 ? 1 : 0]; };
        poner(); _rtConsT.push(setInterval(poner, 2600 + Math.random()*900)); });
    }

    // ══ EXPLORAR ═════════════════════════════════════════════════════════
    async function _rtExplora(){
      const r = document.getElementById('rte-resto'); if(r.dataset.ok) return;
      let L = []; try{ L = (await rtDatos()).L; }catch(e){ r.innerHTML = '<p class="rk-ayuda">No se ha podido cargar el catálogo.</p>'; return; }
      r.dataset.ok = '1';
      r.innerHTML = `<div class="desc-fila">${auFilaCab('Por género')}<div class="baldosas rt-gen">${RETRO_GEN.map(([k,n],i)=>{ const c = L.filter(x=>x.g&(1<<i)).length; return c<3 ? '' : `<button type="button" style="--dc:hsl(${(i*47)%360} 70% 52%)" onclick="rtLista('g:${k}')"><b>${n}</b><small>${c} juegos</small></button>`; }).join('')}</div></div>
        <div class="desc-fila">${auFilaCab('Por consola')}<div class="baldosas rt-gen">${RT_HOMEBREW.map(k=>`<button type="button" style="--dc:${RT_CONS[k].c}" onclick="rtLista('c:${k}')"><b>${RT_CONS[k].n}</b><small>${L.filter(x=>x.c===k).length} juegos</small></button>`).join('')}</div></div>
        <div id="rte-abiertos"></div>`;
      _rtFila('rte-abiertos', 'De código abierto', 'Su autor ha publicado también cómo están hechos', L.filter(x=>x.o), 'abiertos');
    }
    let _rtbT = 0;
    function rtBuscar(q){
      clearTimeout(_rtbT); _rtbT = setTimeout(async ()=>{
        const res = document.getElementById('rte-res'), resto = document.getElementById('rte-resto'), n = _tvNormRt(q);
        if(n.length<2){ res.innerHTML = ''; resto.hidden = false; return; } resto.hidden = true;
        const {L} = await rtDatos(), mios = (await rtPropios()).map(_rtDePropio);
        const l = [...mios, ...L].filter(x=>_tvNormRt(x.n+' '+x.d).includes(n)).slice(0,120); rtGrupo('buscar', l);
        res.innerHTML = l.length ? `<p class="rt-cuenta">${l.length===120 ? 'Más de 120' : l.length} ${l.length===1 ? 'juego' : 'juegos'}</p><div class="rt-rejilla">${l.map(x=>rtCard(x,'buscar')).join('')}</div>` : '<p class="rk-ayuda">No hay ningún juego con ese nombre.</p>';
      }, 220);
    }
    const _tvNormRt = s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();

    // ══ FICHA ════════════════════════════════════════════════════════════
    async function rtFicha(id, grupo){
      let x = _rtReg.get(id); if(!x) return;
      const P = x.wiki ? null : await rtPartida(id+'|auto');
      const conocido = x.propio || x.wiki, nom = x.completo || x.ni || '', lib = RT_LIBRETRO[x.cl || x.c];
      const tit = conocido && nom && lib ? [_rtMini(x.cl || x.c, nom, 'Named_Titles'), _rtMini(x.cl || x.c, nom, 'Named_Snaps')] : [];
      const caps = x.i.length ? x.i : tit, caja = conocido ? x.caratula : '';
      const el = document.getElementById('rtj-cuerpo'), f = rtEsFav(id), ide = _escHtml(id), ver = (x.completo||'').match(/\((.*)\)\s*$/);
      const mia = x.wiki ? await _rtCopiaDe(x.q) : null;
      el.innerHTML = `<div class="rtj-hero rc-${x.c}" style="--cc:${RT_CONS[x.c]?.c||'#888'}">
          <div class="rtj-marco"><div class="rtj-pant" id="rtj-pant">${caps.length ? caps.map((u,i)=>`<img src="${_escHtml(u)}" alt="Captura ${i+1} de ${_escHtml(x.n)}" class="${i ? '' : 'on'}" referrerpolicy="no-referrer" loading="${i ? 'lazy' : 'eager'}" onerror="_rtCapMal(this)">`).join('') : ''}${rtCart(x,'grande')}</div>${caps.length>1 ? `<div class="rtj-puntos">${caps.map((u,i)=>`<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}<i class="rtj-led" aria-hidden="true"></i><span class="rtj-marca">${_escHtml(RT_CONS[x.c]?.n||'')}</span></div>
        </div>
        <div class="rtj-info${caja ? ' con-caja' : ''}">${caja ? `<img class="rtj-caja" src="${_escHtml(caja)}" alt="Carátula de ${_escHtml(x.n)}" referrerpolicy="no-referrer" onerror="this.remove();this.parentElement.classList.remove('con-caja')">` : ''}<h1>${_escHtml(x.n)}</h1><p class="rtj-meta">${_escHtml([x.d, x.y||''].filter(Boolean).join(' · '))}</p>
          <div class="rtj-chips"><span class="rtj-chip c" style="--cc:${RT_CONS[x.c]?.c}">${_escHtml(RT_CONS[x.c]?.n||'')}</span>${_rtGenTxt(x).map(g=>`<span class="rtj-chip">${_escHtml(g)}</span>`).join('')}${x.o ? '<span class="rtj-chip">Código abierto</span>' : ''}${x.propio ? '<span class="rtj-chip">Tu copia</span>' : ''}</div>
          <div class="rtj-bot">${x.wiki ? (mia ? `<button type="button" class="rt-jugar grande" onclick="rtJugar('${_escHtml(mia.id)}')">${_auIco('play')}Jugar con tu copia</button>` : `<button type="button" class="rtj-sec" onclick="rtTuyos()">${_auIco('subir')}Cargar mi copia</button>`)
              : P ? `<button type="button" class="rt-jugar grande" onclick="rtJugar('${ide}',{seguir:1})">${_auIco('play')}Seguir donde lo dejé</button><button type="button" class="rtj-sec" onclick="rtJugar('${ide}')">Empezar de nuevo</button>` : `<button type="button" class="rt-jugar grande" onclick="rtJugar('${ide}')">${_auIco('play')}Jugar</button>`}
            <button type="button" class="au-ico au-fav${f ? ' on' : ''}" data-rtfav="${ide}" aria-pressed="${f}" aria-label="Favorito" onclick="rtFav('${ide}')">${_auIco('corazon')}</button></div>
          ${x.wiki && !mia ? '<p class="rtj-guardada otro">No lo tienes en este aparato. Si cargas tu copia, se reconoce sola.</p>' : ''}
          ${P ? `<p class="rtj-guardada">Partida guardada ${_escHtml(_rtHace(P.t))}</p>` : ''}
          ${x.x ? `<p class="rtj-desc">${_escHtml(x.x)}</p>` : ''}<div id="rtj-wiki"></div>
          <div class="rtj-datos">${x.lic ? `<span><b>Licencia</b>${_escHtml(x.lic)}</span>` : ''}${x.y ? `<span><b>Año</b>${x.y}</span>` : ''}${x.d ? `<span><b>${conocido ? 'Compañía' : 'Autor'}</b>${_escHtml(x.d)}</span>` : ''}${ver ? `<span><b>Tu versión</b>${_escHtml(ver[1])}</span>` : ''}</div>
          ${x.w ? `<a class="rtj-web" href="${_escHtml(x.w)}" target="_blank" rel="noopener">${_auIco('mundo')}La web de su autor</a>` : ''}
          ${x.v ? `<a class="rtj-web" href="https://www.youtube.com/watch?v=${_escHtml(x.v)}" target="_blank" rel="noopener">${_auIco('play')}Ver un vídeo del juego</a>` : ''}
          ${x.propio ? `<button type="button" class="rtj-web peligro" onclick="rtPropioBorrar('${ide}')">${_auIco('papelera')}Quitar de este aparato</button>` : ''}
        </div><div id="rtj-saga"></div><div id="rtj-par"></div><div id="rtj-mas"></div>`;
      irA('p-retro-juego'); scrollTo({top:0});
      _rtFichaPasar();
      if(conocido){ _rtFichaConocida(x); return; }
      const {L} = await rtDatos();
      if(x.d) _rtFila('rtj-mas', 'Más de '+x.d, '', L.filter(y=>y.d===x.d && y.id!==x.id), 'mas');
      const par = L.filter(y=>y.id!==x.id && y.d!==x.d && (y.g & x.g)).map(y=>({y, s:(y.c===x.c)*2 + _rtBits(y.g & x.g)})).sort((a,b)=>b.s-a.s).slice(0,24).map(o=>o.y);
      _rtFila('rtj-par', 'Si te gusta este', 'Del mismo estilo', par, 'par');
    }
    // Una captura que no existe se quita; si no queda ninguna, se ve el cartucho
    function _rtCapMal(im){ const p = im.parentElement; im.remove(); const l = p && p.querySelectorAll('img'); if(l && l.length && !p.querySelector('img.on')) l[0].classList.add('on'); }

    // ══ LA FICHA DE LOS JUEGOS CONOCIDOS: Wikidata + Wikipedia (python herramientas/retro-wiki.py) ══
    // Imágenes: libretro-thumbnails, por el nombre exacto del juego en las listas de libretro
    const RT_LIBRETRO = {gb:'Nintendo_-_Game_Boy', gbc:'Nintendo_-_Game_Boy_Color', gba:'Nintendo_-_Game_Boy_Advance', nes:'Nintendo_-_Nintendo_Entertainment_System',
      snes:'Nintendo_-_Super_Nintendo_Entertainment_System', md:'Sega_-_Mega_Drive_-_Genesis', sms:'Sega_-_Master_System_-_Mark_III', gg:'Sega_-_Game_Gear'};
    const _rtMini = (c, nombre, tipo)=>`https://raw.githubusercontent.com/libretro-thumbnails/${RT_LIBRETRO[c]}/master/${tipo}/${encodeURIComponent(nombre.replace(/[&*/:`<>?\\|"]/g, '_'))}.png`;
    const RT_GEN_WIKI = [['plataformas',/plataforma/], ['aventura',/aventura/], ['rpg',/\brol\b|rpg/], ['puzle',/puzle|logica|rompecabezas|juego de mesa|cartas|preguntas/],
      ['disparos',/disparos|shoot|matamarcianos|tirador/], ['arcade',/arcade|pinball|laberinto/], ['accion',/accion|lucha|beat|hack and slash|yo contra el barrio/], ['estrategia',/estrategia|tactic/],
      ['carreras',/carreras|conduccion|karts?\b/], ['deportes',/deporte|futbol|baloncesto|golf|tenis|beisbol|hockey|boxeo|lucha libre/], ['ritmo',/ritmo|musica|musical/],
      ['simulacion',/simulacion|simulador|crianza|mascota virtual/], ['terror',/terror|horror/], ['historias',/novela visual|aventura grafica|conversacional|point and click/], ['roguelike',/roguelike|roguelite/]];
    let _rtWikiP = null;
    function _rtWiki(){
      return _rtWikiP || (_rtWikiP = fetch('datos/retro-wiki.json?v=b336d8b3').then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(j=>{
        const gtxt = (j.gen||[]).map(t=>_tvNormRt(t));
        const porQ = new Map(), L = j.j.map(([q, n, wiki, y, sl, cs, gen, ser, fra, dev, lg])=>{ const o = {q, n, wiki, y, sl, cs, gen, ser, fra, dev, lg:lg||''};
          const txt = [_tvNormRt(lg), ...gen.map(i=>gtxt[i]||'')].join(' | '); o.g = RT_GEN_WIKI.reduce((a,[k,re])=>re.test(txt) ? a|_rtBit(k) : a, 0); porQ.set(q, o); return o; });
        return {L, porQ, sagas:j.sagas, devs:j.devs}; }).catch(e=>{ _rtWikiP = null; throw e; }));
    }
    // Un juego de Wikidata como los demás: id «w:<número>», con la consola desde la que se llega si salió para ella
    function _rtDeWiki(o, W, c){
      const cl = o.cs[c] ? c : (c==='gb' && o.cs.gbc) ? 'gbc' : (c==='gbc' && o.cs.gb) ? 'gb' : Object.keys(o.cs)[0], ni = o.cs[cl];
      return {id:'w:'+o.q, s:'w:'+o.q, q:o.q, n:o.n, c:cl, cl, ni, u:'', i:[], l:'', y:o.y||0, g:o.g||0, wiki:true, d:o.dev.slice(0,2).map(i=>W.devs[i]).filter(Boolean).join(', '),
        genero:o.lg, caratula:_rtMini(cl, ni, 'Named_Boxarts')};
    }
    // El número de Wikidata de tu copia: está en su huella (5.º campo de datos/retro-ids)
    async function _rtQde(x){
      if(x.q) return x.q; if(!x.crc) return 0;
      for(const c of x.c==='gb' ? ['gb','gbc'] : x.c==='gbc' ? ['gbc','gb'] : [x.c]){ const L = await _rtIds(c), m = L?.j?.[x.crc.toUpperCase()]; if(m && m[4]) return m[4]; }
      return 0;
    }
    async function _rtCopiaDe(q){ for(const p of await rtPropios()){ if(await _rtQde(_rtDePropio(p))===q) return p; } return null; }
    async function _rtFichaConocida(x){
      let W, q; try{ [W, q] = await Promise.all([_rtWiki(), _rtQde(x)]); }catch(e){ return; }
      const o = W.porQ.get(q); if(!o || !document.getElementById('rtj-cuerpo').contains(document.getElementById('rtj-wiki'))) return;
      if(o.wiki) _rtWikiTexto(o.wiki).then(t=>{ const el = document.getElementById('rtj-wiki'); if(!t || !el || _rtReg.get(x.id)!==x) return;
        el.innerHTML = `<p class="rtj-desc">${_escHtml(t.texto)}</p><p class="rtj-fuente">Texto de <a href="${_escHtml(t.url)}" target="_blank" rel="noopener">Wikipedia</a> (CC BY-SA)</p>`; });
      const sus = new Set([o.q]), aQ = l=>l.map(y=>{ sus.add(y.q); return _rtDeWiki(y, W, x.c); });
      // De la misma saga (si no tiene, de su franquicia), en cualquier consola, por orden de salida
      const tSaga = o.ser.length ? o.ser : o.fra, campo = o.ser.length ? 'ser' : 'fra';
      const saga = tSaga.length ? W.L.filter(y=>y.q!==o.q && y[campo].some(i=>tSaga.includes(i))).sort((a,b)=>(a.y||9999)-(b.y||9999)) : [];
      if(saga.length) _rtFila('rtj-saga', 'De la misma saga', [tSaga.map(i=>W.sagas[i]).find(Boolean), saga.length+(saga.length===1 ? ' juego' : ' juegos')].filter(Boolean).join(' · '), aQ(saga.slice(0,30)), 'saga');
      // Si te gustó: con algún género en común, de la misma consola o compañía, y que sean conocidos. Si salen pocos, se afloja.
      const fam = c=>c==='gbc' ? 'gb' : c==='gg' ? 'sms' : c, minimo = Math.max(6, o.sl*.25), vistos = new Set([_tvNormRt(o.n)]);
      const nota = y=>{ const g = y.gen.filter(i=>o.gen.includes(i)).length, lg = !!o.lg && y.lg===o.lg;
        return {g, lg, s:g*2 + (lg ? 1.5 : 0) + (y.dev.some(i=>o.dev.includes(i)) ? 1 : 0) + (Object.keys(y.cs).some(c=>fam(c)===fam(x.c)) ? 1.5 : 0) + Math.log2(1+y.sl)*1.6 - Math.abs((y.y||o.y)-(o.y||y.y))/5}; };
      const elegir = (vale, l)=>W.L.filter(y=>!sus.has(y.q)).map(y=>({y, n:nota(y)})).filter(p=>vale(p.y, p.n)).sort((a,b)=>b.n.s-a.n.s).forEach(p=>{ const k = _tvNormRt(p.y.n); if(l.length<24 && !vistos.has(k)){ vistos.add(k); l.push(p.y); } });
      const par = []; elegir((y, n)=>y.sl>=minimo && (o.gen.length && y.gen.length ? n.g>0 : n.lg), par);
      if(par.length<10) elegir((y, n)=>y.sl>=3 && (n.g>0 || n.lg), par);
      if(par.length) _rtFila('rtj-par', 'Si te gustó '+x.n, 'Del mismo estilo', aQ(par), 'par');
      const dv = o.dev.find(i=>W.devs[i]), mas = dv!=null ? W.L.filter(y=>!sus.has(y.q) && y.dev.includes(dv)).sort((a,b)=>b.sl-a.sl) : [];
      if(mas.length>1) _rtFila('rtj-mas', 'Más de '+W.devs[dv], '', aQ(mas.slice(0,24)), 'mas');
    }
    // La entradilla del artículo de la Wikipedia en español (se guarda en este aparato para no pedirla otra vez)
    const _rtWikiMem = new Map();
    async function _rtWikiTexto(titulo){
      if(_rtWikiMem.has(titulo)) return _rtWikiMem.get(titulo);
      const g = auLeer('rtwiki', {}); if(g[titulo]){ _rtWikiMem.set(titulo, g[titulo]); return g[titulo]; }
      try{ const r = await fetch('https://es.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(titulo.replace(/ /g, '_')), {headers:{'Accept':'application/json'}}); if(!r.ok) return null;
        const j = await r.json(), texto = String(j.extract||'').trim(); if(!texto || j.type==='disambiguation') return null;
        const t = {texto, url:j.content_urls?.mobile?.page || j.content_urls?.desktop?.page || 'https://es.wikipedia.org/wiki/'+encodeURIComponent(titulo)};
        _rtWikiMem.set(titulo, t); const k = Object.keys(g); if(k.length>=80) delete g[k[0]]; g[titulo] = t; auGuardar('rtwiki', g); return t;
      }catch(e){ return null; }
    }
    const _rtBits = n=>{ let c = 0; while(n){ c += n&1; n >>>= 1; } return c; };
    let _rtFpT = 0;
    function _rtFichaPasar(){
      clearInterval(_rtFpT); let i = 0;
      _rtFpT = setInterval(()=>{ const p = document.getElementById('rtj-pant'); if(!p || !document.getElementById('p-retro-juego').classList.contains('activa')){ clearInterval(_rtFpT); return; }
        const l = p.querySelectorAll('img'), d = p.parentElement.querySelectorAll('.rtj-puntos i'); if(l.length<2){ d.forEach(e=>e.remove()); return; }
        i = (i+1)%l.length; l.forEach((im,k)=>im.classList.toggle('on', k===i)); d.forEach((e,k)=>{ e.classList.toggle('on', k===i); e.hidden = k>=l.length; }); }, 2800);
    }

    // ── Favoritos y jugados (los favoritos también van a tu cuenta) ──
    const _rtMin = x=>({id:x.id, s:x.s, n:x.n, c:x.c, u:x.u, i:(x.i||[]).slice(0,2), l:x.l, d:x.d, y:x.y, g:x.g, a:x.a, w:x.w, lic:x.lic, v:x.v, o:x.o, x:x.x, propio:x.propio||undefined,
      wiki:x.wiki||undefined, q:x.q||undefined, cl:x.cl||undefined, ni:x.ni||undefined, caratula:x.caratula||undefined, genero:x.genero||undefined, crc:x.crc||undefined, completo:x.completo||undefined});
    const rtEsFav = id=>auLeer('rtfav', []).some(x=>x.id===id);
    function rtFav(id){
      const x = _rtReg.get(id); if(!x) return; let l = auLeer('rtfav', []); const si = !l.some(y=>y.id===id);
      l = si ? [_rtMin(x), ...l] : l.filter(y=>y.id!==id); auGuardar('rtfav', l.slice(0,300));
      document.querySelectorAll(`[data-rtfav="${CSS.escape(id)}"]`).forEach(b=>{ b.classList.toggle('on', si); b.setAttribute('aria-pressed', si); });
      _aviso(si ? 'Añadido a tus juegos favoritos' : 'Quitado de tus favoritos'); if(!x.propio) auSubir(); _rtPintarMios();
    }
    function _rtJugado(x){ const l = auLeer('rtrec', []).filter(y=>y.id!==x.id); l.unshift(_rtMin(x)); auGuardar('rtrec', l.slice(0,40)); }

    // ══ AL AZAR: la tragaperras de cartuchos ═════════════════════════════
    async function rtAzar(){
      let L; try{ L = (await rtDatos()).L.filter(x=>x.i.length); }catch(e){ return; }
      const el = document.getElementById('rt-azar') || _rtAzarCrear(), rod = el.querySelector('.rt-rodillo'), x = L[Math.floor(Math.random()*L.length)];
      const tira = [...Array(14)].map(()=>L[Math.floor(Math.random()*L.length)]).concat([x]);
      rod.innerHTML = tira.map(y=>rtCart(y,'grande')).join(''); rtApuntar([x]);
      el.querySelector('.rt-azar-t').innerHTML = ''; el.hidden = false; requestAnimationFrame(()=>el.classList.add('on'));
      rod.style.transition = 'none'; rod.style.transform = 'translateY(0)'; void rod.offsetHeight;
      const alto = rod.firstElementChild.getBoundingClientRect().height + 14;
      rod.style.transition = matchMedia('(prefers-reduced-motion:reduce)').matches ? 'none' : 'transform 1.9s cubic-bezier(.12,.75,.2,1)'; rod.style.transform = `translateY(${-alto*(tira.length-1)}px)`;
      clearTimeout(el._t); el._t = setTimeout(()=>{ const id = _escHtml(x.id);
        el.querySelector('.rt-azar-t').innerHTML = `<b>${_escHtml(x.n)}</b><small>${_escHtml(_rtSub(x))}</small><div><button type="button" class="rt-jugar" onclick="rtAzarCerrar();rtJugar('${id}')">${_auIco('play')}Jugar</button><button type="button" class="rtj-sec" onclick="rtAzarCerrar();rtFicha('${id}')">Ver ficha</button><button type="button" class="rtj-sec" onclick="rtAzar()">Otra vez</button></div>`; }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 50 : 1950);
    }
    function _rtAzarCrear(){
      const el = document.createElement('div'); el.id = 'rt-azar'; el.className = 'rt-azar'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Un juego al azar');
      el.innerHTML = `<button type="button" class="rt-azar-x au-ico" onclick="rtAzarCerrar()" aria-label="Cerrar">${_auIco('x')}</button><div class="rt-ventana"><div class="rt-rodillo"></div></div><div class="rt-azar-t" aria-live="polite"></div>`;
      el.addEventListener('click', e=>{ if(e.target===el) rtAzarCerrar(); }); document.body.appendChild(el); return el;
    }
    function rtAzarCerrar(){ const el = document.getElementById('rt-azar'); if(!el) return; clearTimeout(el._t); el.classList.remove('on'); setTimeout(()=>{ el.hidden = true; }, 220); }

    // ══ MIS JUEGOS ═══════════════════════════════════════════════════════
    let _rtMiTab = 'favs';
    async function rtMiosPintar(){
      const tabs = [['favs','Favoritos'],['partidas','Partidas'],['tuyos','Tus copias'],['rec','Jugados']];
      document.getElementById('rtmi-tabs').innerHTML = tabs.map(([k,n])=>`<button type="button" class="${_rtMiTab===k ? 'on' : ''}" aria-pressed="${_rtMiTab===k}" onclick="_rtMiTab='${k}';rtMiosPintar()">${n}</button>`).join('');
      const el = document.getElementById('rtmi-lista');
      if(_rtMiTab==='favs' || _rtMiTab==='rec'){ const l = auLeer(_rtMiTab==='favs' ? 'rtfav' : 'rtrec', []); rtGrupo('mios', l);
        el.innerHTML = l.length ? `<div class="rt-rejilla">${l.map(x=>rtCard(x,'mios')).join('')}</div>` : `<p class="rk-ayuda">${_rtMiTab==='favs' ? 'Toca el corazón de un juego y aparecerá aquí, también en tus otros aparatos.' : 'Aquí salen los juegos que abras.'}</p>`; return; }
      if(_rtMiTab==='partidas'){ const P = await rtPartidas();
        el.innerHTML = P.length ? `<div class="rt-partidas">${P.map(p=>{ const x = p.juego, cap = _rtBlobUrl(p.k, p.img); rtApuntar([x]); return `<div class="rt-partida"><button type="button" class="rt-partida-p rc-${x.c}" onclick="rtJugar('${_escHtml(x.id)}',{seguir:1,slot:'${p.slot}'})" aria-label="Seguir con ${_escHtml(x.n)}">${cap ? `<img src="${_escHtml(cap)}" alt="">` : rtCart(x)}</button><span><b>${_escHtml(x.n)}</b><small>${p.slot==='auto' ? 'Al salir' : 'Guardada a mano'} · ${_escHtml(_rtHace(p.t))}</small></span><button type="button" class="au-ico" aria-label="Borrar esta partida" onclick="rtPartidaBorrar('${_escHtml(p.k)}')">${_auIco('papelera')}</button></div>`; }).join('')}</div>` : '<p class="rk-ayuda">Cuando salgas de un juego, la partida se guarda aquí sola, con una foto de donde ibas.</p>';
        return; }
      const l = (await rtPropios()).map(_rtDePropio); rtGrupo('tuyos', rtApuntar(l));
      el.innerHTML = `<div class="rt-subir"><label class="cta-btn" for="rt-archivo">${_auIco('subir')}Cargar un juego</label><input type="file" id="rt-archivo" accept=".zip,.7z,.gb,.gbc,.cgb,.gba,.nes,.sfc,.smc,.md,.gen,.smd,.bin,.sms,.gg" onchange="rtSubir(this)" hidden>
          <p>Elige la copia de un juego tuyo: un .zip o el archivo tal cual (.gb, .gbc, .gba, .nes, .sfc, .smc, .md, .sms, .gg). Se guarda solo en este aparato y no se sube a ningún sitio.</p><div id="rt-subir-c"></div></div>
        ${l.length ? `<div class="rt-rejilla">${l.map(x=>rtCard(x,'tuyos')).join('')}</div>` : ''}`;
    }
    function rtTuyos(){ _rtMiTab = 'tuyos'; _casa = 'retro'; casaIr('mios'); setTimeout(()=>{ rtMiosPintar(); }, 0); }
    async function rtPartidaBorrar(k){ await _rtPartidaQuitar(k).catch(()=>{}); _aviso('Partida borrada'); rtMiosPintar(); _rtSeguir(); }
    async function rtPropioBorrar(id){ await _rtPropioQuitar(id).catch(()=>{}); for(const s of ['auto','1']) await _rtPartidaQuitar(id+'|'+s).catch(()=>{}); _aviso('Quitado de este aparato'); _rtMiTab = 'tuyos'; casaIr('mios'); rtMiosPintar(); }

    // ── Cargar una copia tuya ──
    async function rtSubir(inp){
      const f = inp.files && inp.files[0]; inp.value = ''; if(!f) return;
      const caja = document.getElementById('rt-subir-c');
      if(f.size>64*1024*1024){ caja.innerHTML = '<p class="rk-ayuda">Ese archivo es demasiado grande para estas consolas.</p>'; return; }
      caja.innerHTML = '<p class="rk-ayuda">Leyendo el juego…</p>';
      let r; try{ r = await rtLeerJuego(f); }catch(e){ r = null; }
      if(!r || !r.c){ // no se sabe de qué consola es (un .7z, por ejemplo): que lo diga quien lo carga
        caja.innerHTML = `<p class="rk-ayuda">¿De qué consola es <b>${_escHtml(f.name)}</b>?</p><div class="au-atajos rt-chips">${Object.keys(RT_CONS).map(k=>`<button type="button" onclick="_rtSubirCon('${k}')">${_escHtml(RT_CONS[k].n)}</button>`).join('')}</div>`;
        window._rtPendiente = {f, r}; return; }
      _rtSubirGuardar(f, r);
    }
    function _rtSubirCon(c){ const p = window._rtPendiente; if(!p) return; window._rtPendiente = null; _rtSubirGuardar(p.f, {...(p.r||{}), c}); }
    async function _rtSubirGuardar(f, r){
      const caja = document.getElementById('rt-subir-c'), id = 'p:'+(r.crc || (f.name+f.size).split('').reduce((h,ch)=>(h*31+ch.charCodeAt(0))>>>0, 7).toString(16));
      const n = r.titulo || f.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').replace(/\s*[\(\[].*?[\)\]]/g, '').trim() || f.name;
      const p = {id, n:n.slice(0,80), c:r.c, f, t:Date.now(), interno:r.interno||'', crc:r.crc||'', d:r.d||'', y:r.y||0, car:r.car||'', info:''};
      try{ await _rtPropioGuardar(p); }catch(e){ caja.innerHTML = '<p class="rk-ayuda">No se ha podido guardar en este aparato (puede que no quede espacio).</p>'; return; }
      caja.innerHTML = `<p class="rk-ayuda">Listo: <b>${_escHtml(p.n)}</b> (${_escHtml(RT_CONS[p.c].n)}).</p>`;
      rtApuntar([_rtDePropio(p)]); rtMiosPintar(); setTimeout(()=>rtFicha(id, 'tuyos'), 350);
      if(typeof rtIdentificar==='function') rtIdentificar(p).then(m=>{ if(m) rtMiosPintar(); }).catch(()=>{});
    }
    // ── Reconocer tu copia: su huella (CRC32) en las listas de juegos conocidos (python herramientas/retro-ids.py) ──
    const RT_IDS = {gb:'datos/retro-ids/gb.json?v=9589fc37', gbc:'datos/retro-ids/gbc.json?v=794e22a5', gba:'datos/retro-ids/gba.json?v=df30e71e', nes:'datos/retro-ids/nes.json?v=a557ccb4',
      snes:'datos/retro-ids/snes.json?v=f059eda9', md:'datos/retro-ids/md.json?v=a349a416', sms:'datos/retro-ids/sms.json?v=ff57c17c', gg:'datos/retro-ids/gg.json?v=2c1c5370'};
    const _rtIdsP = {};
    const _rtIds = c=>_rtIdsP[c] || (_rtIdsP[c] = fetch(RT_IDS[c]).then(r=>r.ok ? r.json() : null).catch(()=>{ delete _rtIdsP[c]; return null; }));
    async function rtIdentificar(p){
      if(!p.crc || !RT_IDS[p.c]) return false;
      const donde = p.c==='gb' ? ['gb','gbc'] : p.c==='gbc' ? ['gbc','gb'] : [p.c], k = p.crc.toUpperCase();
      for(const c of donde){
        const L = await _rtIds(c), m = L?.j?.[k]; if(!m) continue;
        const [nombre, y, d, gen] = m, repo = L.sistema.replace(/ /g, '_');
        const p2 = {...p, n:nombre.replace(/\s*\(.*$/, '').trim() || p.n, completo:nombre, y:y||p.y||0, d:String(d||'').replace(/\s*\?+$/, '').trim(), gen:gen||'',
          car:`https://raw.githubusercontent.com/libretro-thumbnails/${repo}/master/Named_Boxarts/${encodeURIComponent(nombre.replace(/[&*/:`<>?\\|"]/g, '_'))}.png`,
          cl:c};
        await _rtPropioGuardar(p2).catch(()=>{}); rtApuntar([_rtDePropio(p2)]);
        if(document.getElementById('p-retro-juego').classList.contains('activa') && document.querySelector('#rtj-cuerpo h1')) rtFicha(p2.id);
        return true;
      }
      return false;
    }
    // De qué consola es y qué nombre lleva grabado. Los .zip se abren aquí mismo (DecompressionStream) para mirar dentro.
    async function rtLeerJuego(f){
      const ext = (f.name.match(/\.([a-z0-9]+)$/i)||[])[1]?.toLowerCase() || '';
      let datos = null, nombre = f.name;
      if(ext==='zip'){ const z = await _rtZip(f); if(!z) return {}; datos = z.datos; nombre = z.nombre; }
      else if(ext==='7z') return {};
      else datos = new Uint8Array(await f.arrayBuffer());
      const e2 = (nombre.match(/\.([a-z0-9]+)$/i)||[])[1]?.toLowerCase() || '', c = RT_EXT[e2] || _rtAdivina(datos);
      return {c, interno:_rtCabecera(datos, c), crc:datos ? _rtCrc(c==='nes' && datos[0]===0x4E && datos[1]===0x45 ? datos.subarray(16) : c==='snes' && datos.length%1024===512 ? datos.subarray(512) : datos) : ''};
    }
    function _rtAdivina(d){
      if(!d || d.length<0x200) return '';
      if(d[0]===0x4E && d[1]===0x45 && d[2]===0x53 && d[3]===0x1A) return 'nes';
      if(d[0x104]===0xCE && d[0x105]===0xED) return d[0x143]===0x80 || d[0x143]===0xC0 ? 'gbc' : 'gb';
      if(d[0xB2]===0x96) return 'gba';
      if(String.fromCharCode(...d.subarray(0x100, 0x104))==='SEGA') return 'md';
      for(const o of [0x7FF0, 0x3FF0, 0x1FF0]) if(d.length>o+8 && String.fromCharCode(...d.subarray(o, o+8))==='TMR SEGA') return (d[o+15]>>4)>=5 ? 'gg' : 'sms';
      return '';
    }
    function _rtTexto(d, a, n){ if(!d || d.length<a+n) return ''; let s = ''; for(let i=a;i<a+n;i++){ const c = d[i]; if(c===0) break; s += c>=32 && c<127 ? String.fromCharCode(c) : ' '; } return s.replace(/\s+/g, ' ').trim(); }
    function _rtCabecera(d, c){
      if(c==='gb' || c==='gbc') return _rtTexto(d, 0x134, c==='gbc' ? 11 : 16);
      if(c==='gba') return _rtTexto(d, 0xA0, 12);
      if(c==='md') return _rtTexto(d, 0x150, 48) || _rtTexto(d, 0x120, 48);
      if(c==='snes'){ const o = d.length%1024===512 ? 512 : 0; for(const b of [0x7FC0, 0xFFC0]){ const t = _rtTexto(d, o+b, 21); if(t.length>2 && /^[\x20-\x7e]+$/.test(t)) return t; } }
      return '';
    }
    let _rtCrcT = null;
    function _rtCrc(d){
      if(!_rtCrcT){ _rtCrcT = new Uint32Array(256); for(let n=0;n<256;n++){ let c = n; for(let k=0;k<8;k++) c = c&1 ? 0xEDB88320^(c>>>1) : c>>>1; _rtCrcT[n] = c>>>0; } }
      let c = 0xFFFFFFFF; for(let i=0;i<d.length;i++) c = _rtCrcT[(c^d[i])&0xFF]^(c>>>8); return ((c^0xFFFFFFFF)>>>0).toString(16).padStart(8,'0');
    }
    // Lee el primer juego que haya dentro de un .zip (sin cifrar: guardado o comprimido con deflate)
    async function _rtZip(f){
      const b = new Uint8Array(await f.arrayBuffer()), v = new DataView(b.buffer);
      let e = -1; for(let i=b.length-22; i>=Math.max(0, b.length-65557); i--) if(v.getUint32(i, true)===0x06054b50){ e = i; break; } if(e<0) return null;
      let p = v.getUint32(e+16, true); const n = v.getUint16(e+10, true);
      for(let k=0;k<n;k++){
        if(v.getUint32(p, true)!==0x02014b50) break;
        const met = v.getUint16(p+10, true), tam = v.getUint32(p+20, true), ln = v.getUint16(p+28, true), lx = v.getUint16(p+30, true), lc = v.getUint16(p+32, true), off = v.getUint32(p+42, true);
        const nombre = new TextDecoder().decode(b.subarray(p+46, p+46+ln)); p += 46+ln+lx+lc;
        if(!RT_EXT[(nombre.match(/\.([a-z0-9]+)$/i)||[])[1]?.toLowerCase()]) continue;
        const ini = off+30+v.getUint16(off+26, true)+v.getUint16(off+28, true), trozo = b.subarray(ini, ini+tam);
        if(met===0) return {nombre, datos:trozo};
        if(met===8 && typeof DecompressionStream!=='undefined'){ const s = new Blob([trozo]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return {nombre, datos:new Uint8Array(await new Response(s).arrayBuffer())}; }
        return {nombre, datos:null};
      }
      return null;
    }

    // ══ LA CONSOLA: el emulador a pantalla completa con su mando ══════════
    const RTV = {el:null, frame:null, item:null, op:{}, empezado:false, t0:0, turno:0, rapido:false, mudo:false, pulsados:new Map(), activos:new Set(), desde:new Map(), suelta:new Map(), blob:''};
    function _rtvCrear(){
      if(RTV.el) return RTV.el;
      const el = document.createElement('div'); el.id = 'rt-ver'; el.className = 'rt-ver'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.tabIndex = -1;
      el.innerHTML = `<div class="rtv-barra"><button type="button" class="rtv-b" onclick="rtSalir()" aria-label="Salir del juego">${_auIco('abajo')}</button><div class="rtv-tit"><b id="rtv-n"></b><small id="rtv-c"></small></div>
          <button type="button" class="rtv-b" onclick="rtGuardar()" aria-label="Guardar partida">${_auIco('guardar')}</button><button type="button" class="rtv-b" onclick="rtCargar()" aria-label="Cargar la partida guardada">${_auIco('cargar')}</button>
          <button type="button" class="rtv-b" id="rtv-rap" onclick="rtRapido()" aria-label="Ir más rápido" aria-pressed="false">${_auIco('rapido')}</button><button type="button" class="rtv-b" id="rtv-vol" onclick="rtMudo()" aria-label="Quitar el sonido">${_auIco('vol')}</button><button type="button" class="rtv-b" onclick="rtFiltro()" aria-label="Cambiar el aspecto de la pantalla">${_auIco('pantalla')}</button></div>
        <div class="rtv-pant"><div class="rtv-marco" id="rtv-marco"><div class="rtv-cristal"><div class="rtv-juego" id="rtv-juego"></div><i class="rtv-filtro" aria-hidden="true"></i><div class="rtv-carga" id="rtv-carga"></div></div><i class="rtv-led" aria-hidden="true"></i><span class="rtv-marca" aria-hidden="true">RetroMood</span></div></div>
        <div class="rtv-mando" id="rtv-mando"></div><div class="rtv-msg" id="rtv-msg" aria-live="polite"></div>`;
      document.body.appendChild(el); RTV.el = el;
      _rtvToque(el.querySelector('#rtv-mando'));
      window.addEventListener('message', _rtvMensaje);
      el.addEventListener('keydown', e=>{ if(e.key==='Escape') rtSalir(); });
      window.addEventListener('gamepadconnected', ()=>el.classList.add('con-mando')); window.addEventListener('gamepaddisconnected', ()=>{ if(![...(navigator.getGamepads?.()||[])].some(Boolean)) el.classList.remove('con-mando'); });
      document.addEventListener('visibilitychange', ()=>{ if(document.hidden && RTV.empezado) _rtvAuto(); });
      return el;
    }
    async function rtJugar(id, op){
      const x = _rtReg.get(id); if(!x) return; op = op||{};
      // La consola (y los juegos del catálogo) vienen de internet: sin conexión, mejor avisar que esperar
      if(navigator.onLine===false){ _aviso('Para jugar hace falta conexión a internet', true); return; }
      const el = _rtvCrear(), cons = RT_CONS[x.c]; if(!cons) return;
      let u = x.u; if(RTV.blob){ URL.revokeObjectURL(RTV.blob); RTV.blob = ''; }
      if(x.propio){ const p = (await rtPropios()).find(y=>y.id===x.id); if(!p){ _aviso('Ese juego ya no está en este aparato', true); return; } u = RTV.blob = URL.createObjectURL(p.f); }
      if(typeof AU!=='undefined' && AU.item && AU.estado!=='pausa') try{ auPausar(); }catch(e){}
      const n = ++RTV.turno; Object.assign(RTV, {item:x, op, empezado:false, t0:0, rapido:false});
      el.dataset.c = x.c; el.style.setProperty('--cc', cons.c); el.style.setProperty('--ar', cons.r);
      el.querySelector('#rtv-n').textContent = x.n; el.querySelector('#rtv-c').textContent = cons.n;
      el.querySelector('#rtv-rap').setAttribute('aria-pressed', 'false'); el.querySelector('#rtv-rap').classList.remove('on');
      el.dataset.filtro = auLeer('rtfiltro', 'nitido');
      _rtvMando(cons); _rtvCarga(x);
      el.querySelector('#rtv-juego').innerHTML = `<iframe src="retro-juego.html?s=${encodeURIComponent(cons.core)}&id=${encodeURIComponent(x.id)}&u=${encodeURIComponent(u)}" title="${_escHtml(x.n)}" allow="autoplay; gamepad; fullscreen"></iframe>`;
      RTV.frame = el.querySelector('#rtv-juego iframe');
      el.classList.add('activo'); document.body.classList.add('en-rtv'); el.focus({preventScroll:true});
      try{ history.pushState({...(history.state||{}), rtv:1}, ''); }catch(e){}
      _rtJugado(x); _rtPintarMios();
      clearTimeout(RTV.vigia); RTV.vigia = setTimeout(()=>{ if(n===RTV.turno && !RTV.empezado) _rtvError('El juego tarda demasiado en arrancar. Comprueba la conexión e inténtalo de nuevo.'); }, 45000);
    }
    function _rtvCarga(x){
      const c = document.getElementById('rtv-carga'); c.hidden = false; c.classList.remove('fuera', 'error');
      c.innerHTML = `<div class="rtv-ranura">${rtCart(x,'grande')}</div><p class="rtv-pulsa">Cargando</p>`;
    }
    function _rtvError(t){ const c = document.getElementById('rtv-carga'); if(!c) return; c.hidden = false; c.classList.add('error'); c.innerHTML = `<p>${_escHtml(t)}</p><button type="button" class="rt-jugar" onclick="rtJugar('${_escHtml(RTV.item?.id||'')}', RTV.op)">Reintentar</button>`; }
    function _rtvMensaje(e){
      if(e.origin!==location.origin || !e.data || !e.data.retro || !RTV.frame || e.source!==RTV.frame.contentWindow) return;
      const m = e.data;
      if(m.retro==='empieza'){
        RTV.empezado = true; RTV.t0 = Date.now(); clearTimeout(RTV.vigia);
        const c = document.getElementById('rtv-carga'); c.classList.add('fuera'); setTimeout(()=>{ if(RTV.empezado) c.hidden = true; }, 700);
        const E = _rtvEmu(); try{ if(E && RTV.mudo) E.setVolume(0); }catch(er){}
        if(RTV.op.seguir) setTimeout(()=>_rtvCargarSlot(RTV.op.slot||'auto', true), 350);
        try{ RTV.frame.focus(); }catch(er){}
      }
      else if(m.retro==='error' && !RTV.empezado) _rtvError(m.m==='juego' ? 'No se ha podido abrir este juego.' : 'No se ha podido cargar el emulador. Comprueba la conexión e inténtalo de nuevo.');
    }
    const _rtvEmu = ()=>{ try{ return RTV.frame?.contentWindow?.EJS_emulator || null; }catch(e){ return null; } };
    const _rtvGm = ()=>{ const E = _rtvEmu(); return E && E.started ? E.gameManager : null; };
    function _rtvMsg(t){ const m = document.getElementById('rtv-msg'); if(!m) return; m.textContent = t; m.classList.add('on'); clearTimeout(m._t); m._t = setTimeout(()=>m.classList.remove('on'), 1800); }
    function _rtvSonido(){ const E = _rtvEmu(); try{ const ctx = E?.Module?.AL?.currentCtx?.audioCtx; if(ctx && ctx.state==='suspended') ctx.resume(); }catch(e){} }

    // ── El mando en pantalla ──
    function _rtvMando(cons){
      const m = document.getElementById('rtv-mando'), b = ([n,v], cl)=>`<button type="button" class="rtv-bt ${cl||''}" data-v="${v}" aria-label="${n}" tabindex="-1"><span>${n}</span></button>`;
      m.className = 'rtv-mando'+(cons.rombo ? ' rombo' : '')+(cons.cara.length===3 ? ' tres' : '')+(cons.hombros ? ' con-hombros' : '');
      m.innerHTML = `${cons.hombros ? `<div class="rtv-hombros">${b(cons.hombros[0],'hombro')}${b(cons.hombros[1],'hombro')}</div>` : ''}
        <div class="rtv-cruz" aria-label="Cruceta"><i class="u" data-d="4"></i><i class="d" data-d="5"></i><i class="l" data-d="6"></i><i class="r" data-d="7"></i><b aria-hidden="true"></b></div>
        <div class="rtv-cara">${cons.cara.map((x,i)=>b(x,'c'+i)).join('')}</div>
        <div class="rtv-menu">${cons.menu.map(x=>b(x,'menu')).join('')}</div>`;
    }
    // Varios dedos a la vez; se puede deslizar de un botón a otro sin levantar el dedo. La cruceta tiene 8 direcciones.
    function _rtvToque(m){
      const mira = (x, y)=>{
        const cruz = m.querySelector('.rtv-cruz'); if(cruz){ const r = cruz.getBoundingClientRect(), mx = r.width*.18;
          if(x>r.left-mx && x<r.right+mx && y>r.top-mx && y<r.bottom+mx){ const dx = x-(r.left+r.width/2), dy = y-(r.top+r.height/2), z = r.width*.14; if(Math.hypot(dx,dy)<z) return [];
            const a = Math.atan2(dy, dx)*180/Math.PI, s = []; if(a>-157.5 && a<-22.5) s.push(4); if(a>22.5 && a<157.5) s.push(5); if(a>112.5 || a<-112.5) s.push(6); if(a>-67.5 && a<67.5) s.push(7); return s; } }
        const t = document.elementFromPoint(x, y)?.closest('.rtv-bt'); return t && m.contains(t) ? [+t.dataset.v] : [];
      };
      const aplicar = ()=>{
        const ya = new Set(); RTV.pulsados.forEach(s=>s.forEach(v=>ya.add(v)));
        const gm = _rtvGm();
        // Un toque rápido se suelta antes de que el juego lo lea: cada pulsación dura al menos 80 ms
        const antes = RTV.activos; RTV.activos = ya;
        for(const v of ya) if(!antes.has(v)){ clearTimeout(RTV.suelta.get(v)); RTV.suelta.delete(v); RTV.desde.set(v, performance.now()); try{ gm && gm.simulateInput(0, v, 1); }catch(e){} }
        for(const v of antes) if(!ya.has(v)){ const queda = 80-(performance.now()-(RTV.desde.get(v)||0)), soltar = ()=>{ RTV.suelta.delete(v); if(!RTV.activos.has(v)) try{ const g = _rtvGm(); g && g.simulateInput(0, v, 0); }catch(e){} };
          if(queda>0) RTV.suelta.set(v, setTimeout(soltar, queda)); else soltar(); }
        m.querySelectorAll('.rtv-bt').forEach(b=>b.classList.toggle('on', ya.has(+b.dataset.v)));
        m.querySelectorAll('.rtv-cruz i').forEach(i=>i.classList.toggle('on', ya.has(+i.dataset.d)));
      };
      m.addEventListener('pointerdown', e=>{ e.preventDefault(); _rtvSonido(); try{ m.setPointerCapture(e.pointerId); }catch(er){} const s = mira(e.clientX, e.clientY); RTV.pulsados.set(e.pointerId, s); if(s.length) try{ navigator.vibrate && navigator.vibrate(8); }catch(er){} aplicar(); });
      m.addEventListener('pointermove', e=>{ if(!RTV.pulsados.has(e.pointerId)) return; const s = mira(e.clientX, e.clientY), a = RTV.pulsados.get(e.pointerId); if(s.join()!==a.join()){ RTV.pulsados.set(e.pointerId, s); aplicar(); } });
      const fin = e=>{ if(RTV.pulsados.delete(e.pointerId)) aplicar(); };
      m.addEventListener('pointerup', fin); m.addEventListener('pointercancel', fin); m.addEventListener('lostpointercapture', fin);
      m.addEventListener('contextmenu', e=>e.preventDefault());
    }
    function _rtvSoltarTodo(){ RTV.pulsados.clear(); const gm = _rtvGm(); RTV.activos.forEach(v=>{ try{ gm && gm.simulateInput(0, v, 0); }catch(e){} }); RTV.activos = new Set(); }

    // ── Partidas: «Guardar» y «Cargar» usan una ranura; al salir se guarda sola en otra («auto»), con su foto ──
    async function _rtvFoto(){
      const E = _rtvEmu(); if(!E) return null;
      try{ const r = await Promise.race([E.takeScreenshot(E.capture?.photo?.source || 'canvas', 'png', 1), new Promise(o=>setTimeout(()=>o(null), 1500))]); return r?.blob || null; }catch(e){ return null; }
    }
    async function _rtvGuardarSlot(slot){
      const gm = _rtvGm(), x = RTV.item; if(!gm || !x) return false;
      let estado; try{ estado = gm.getState(); }catch(e){ return false; } if(!estado || !estado.length) return false;
      const img = await _rtvFoto();
      try{ gm.saveSaveFiles && gm.saveSaveFiles(); }catch(e){}
      await _rtPartidaGuardar({k:x.id+'|'+slot, slot, t:Date.now(), estado:new Uint8Array(estado), img, juego:_rtMin(x)}).catch(()=>{});
      return true;
    }
    async function _rtvCargarSlot(slot, callado){
      const gm = _rtvGm(), x = RTV.item; if(!gm || !x) return;
      const p = await rtPartida(x.id+'|'+slot); if(!p){ if(!callado) _rtvMsg('Aún no hay ninguna partida guardada'); return; }
      try{ gm.loadState(p.estado); _rtvMsg(slot==='auto' ? 'Sigues donde lo dejaste' : 'Partida cargada'); }catch(e){ _rtvMsg('No se ha podido cargar la partida'); }
    }
    async function rtGuardar(){ if(await _rtvGuardarSlot('1')) _rtvMsg('Partida guardada'); else _rtvMsg('Espera a que arranque el juego'); }
    function rtCargar(){ _rtvCargarSlot('1'); }
    function rtRapido(){ const gm = _rtvGm(); if(!gm) return; RTV.rapido = !RTV.rapido; try{ gm.toggleFastForward(RTV.rapido ? 1 : 0); }catch(e){} const b = document.getElementById('rtv-rap'); b.classList.toggle('on', RTV.rapido); b.setAttribute('aria-pressed', RTV.rapido); _rtvMsg(RTV.rapido ? 'Más rápido' : 'Velocidad normal'); }
    function rtMudo(){ RTV.mudo = !RTV.mudo; const E = _rtvEmu(); try{ E && E.setVolume(RTV.mudo ? 0 : 1); }catch(e){} const b = document.getElementById('rtv-vol'); b.innerHTML = _auIco(RTV.mudo ? 'mudo' : 'vol'); b.setAttribute('aria-label', RTV.mudo ? 'Poner el sonido' : 'Quitar el sonido'); _rtvSonido(); }
    const RT_FILTROS = [['nitido','Píxeles nítidos'],['lcd','Pantalla de portátil'],['crt','Tele de tubo'],['suave','Imagen suavizada']];
    function rtFiltro(){ const el = RTV.el, i = RT_FILTROS.findIndex(f=>f[0]===el.dataset.filtro), f = RT_FILTROS[(i+1)%RT_FILTROS.length]; el.dataset.filtro = f[0]; auGuardar('rtfiltro', f[0]); try{ RTV.frame.contentDocument.body.classList.toggle('suave', f[0]==='suave'); }catch(e){} _rtvMsg(f[1]); }
    async function _rtvAuto(){ if(RTV.empezado && Date.now()-RTV.t0>15000) return _rtvGuardarSlot('auto'); }
    async function rtSalir(desdeAtras){
      const el = RTV.el; if(!el || !el.classList.contains('activo')) return;
      _rtvSoltarTodo(); clearTimeout(RTV.vigia);
      const guardo = RTV.empezado ? await _rtvAuto().catch(()=>false) : false;
      const x = RTV.item, seg = RTV.empezado ? Math.round((Date.now()-RTV.t0)/1000) : 0;
      if(x && seg>5){ const T = auLeer('rttiempo', {}); T[x.id] = (T[x.id]||0)+seg; auGuardar('rttiempo', T); }
      RTV.turno++; RTV.empezado = false; el.classList.remove('activo'); document.body.classList.remove('en-rtv');
      setTimeout(()=>{ if(!el.classList.contains('activo')){ el.querySelector('#rtv-juego').innerHTML = ''; RTV.frame = null; if(RTV.blob){ URL.revokeObjectURL(RTV.blob); RTV.blob = ''; } } }, 250);
      if(!desdeAtras && history.state?.rtv) try{ history.back(); }catch(e){}
      if(guardo) _aviso('Partida guardada: seguirás donde lo has dejado');
      _rtSeguir(); if(document.getElementById('p-retro-juego').classList.contains('activa') && x) rtFicha(x.id);
    }
    window.addEventListener('popstate', ()=>{ if(RTV.el && RTV.el.classList.contains('activo') && !history.state?.rtv) rtSalir(true); });
