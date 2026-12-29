// CineMood · TVMood: la tele en directo, de España (TDTChannels) y del mundo (iptv-org), con guía, globo, zapping y tus listas M3U
// (Parte de index.html; se carga como script clásico, después de js/audio-casa.js y js/radiomundo.js: todo comparte el mismo ámbito global.)
//
// Datos: datos/tv-es.json (con Pluto TV y Plex España) y datos/tv-mundo.json (python herramientas/tv.py). La guía, las listas que no dejan leerse desde
// la web y las guías XMLTV pasan por la función supabase/functions/tv-guia. Las listas M3U de tu cuenta son las mismas de
// «Tú → Listas de TV» (tabla mis_listas_tv), así que también salen en la app de Android TV.

    // ══ SU CASA: barra y pantallas propias, como RadioMood, PodcastMood y LibroMood ══
    Object.assign(_AUI, {
      tele:'<rect x="2.500" y="6" width="19" height="13" rx="2.500"/><path d="M8 2.500l4 3.500 4-3.500M8.500 21.500h7"/>',
      guia:'<rect x="3" y="4" width="18" height="16" rx="2.500"/><path d="M3 9.500h18M9 9.500V20M15 9.500V20"/>',
      pip:'<rect x="2.500" y="4.500" width="19" height="15" rx="2.500"/><rect x="12" y="11.500" width="7" height="5.500" rx="1.200" fill="currentColor" stroke="none"/>',
      airplay:'<path d="M5 17H4a1.500 1.500 0 01-1.500-1.500v-10A1.500 1.500 0 014 4h16a1.500 1.500 0 011.500 1.500v10A1.500 1.500 0 0120 17h-1"/><path d="M12 15l5 6H7z"/>',
      vol:'<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path d="M15.500 9a4.500 4.500 0 010 6M18 6.500a8 8 0 010 11"/>',
      mudo:'<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>',
      grande:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', arriba:'<path d="M6 15l6-6 6 6"/>', calendario:'<rect x="3.500" y="5" width="17" height="15" rx="2.500"/><path d="M3.500 10h17M8 3v4M16 3v4"/>',
      zap:'<rect x="5" y="2.500" width="14" height="19" rx="3"/><path d="M12 6.500v4M9 9l3 3 3-3M9 15.500h6"/>', web:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'
    });
    _CASA_ICO.guia = _AUI.guia; _CASA_ICO.mios = '<path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0112 7.200 4.300 4.300 0 0119.500 10c0 5.400-7.500 10-7.500 10z"/>';
    _CASA.tv = {inicio:'p-tv', guia:'p-tv-guia', mundo:'p-tv-mundo', explora:'p-tv-explora', mios:'p-tv-mios'};
    const _TV_P = {'p-tv':'inicio', 'p-tv-guia':'guia', 'p-tv-mundo':'mundo', 'p-tv-explora':'explora', 'p-tv-mios':'mios', 'p-tv-lista':'explora', 'p-tv-zap':'inicio'};
    Object.keys(_TV_P).forEach(k=>{ _CASA_DE[k] = 'tv'; _CASA_TAB[k] = _TV_P[k]; _TAB_DE_PANTALLA[k] = 'cuenta'; });
    _CASA_DETALLE.add('p-tv-lista'); _CASA_DETALLE.add('p-tv-zap');
    _CASA_BARRA.tv = ['TVMood', [['inicio','Inicio'],['guia','Guía'],['mundo','Mundo'],['explora','Explorar'],['mios','Mis canales']]];
    Object.assign(_CASA_PINTA, {'p-tv':()=>_tvPintar(), 'p-tv-guia':()=>tvGuiaAbrir(), 'p-tv-mundo':()=>tvMundoAbrir(), 'p-tv-explora':()=>_tvExplora(), 'p-tv-mios':()=>tvMiosPintar()});
    // Al entrar y salir de cada pantalla: el color de la casa y lo que hay que apagar (globo, zapping, vistas previas)
    { const antes = _tabActualizar; window._tabActualizar = _tabActualizar = function(id){
        const r = antes(id), de = _CASA_DE[id]; document.body.classList.toggle('en-tv', de==='tv' || (de==='*' && _casa==='tv')); document.body.classList.toggle('en-zap', id==='p-tv-zap');
        if(id!=='p-tv-mundo') _tvMundoParar(); if(id!=='p-tv-zap') tvZapParar(); if(id!=='p-tv'){ _tvPrevQuitar('dial'); if(_tvMiniG) _tvMiniG.parar(); }
        return r; }; }
    window.addEventListener('popstate', ()=>setTimeout(()=>{ const id = document.querySelector('.pantalla.activa')?.id; if(id==='p-tv-mundo' || id==='p-tv-zap' || id==='p-tv-guia') _CASA_PINTA[id] ? _CASA_PINTA[id]() : id==='p-tv-zap' && tvZapAbrir(); }, 70));
    function abrirTVMood(){ _casa = 'tv'; irA('p-tv'); _tvPintar(); auBajar().then(c=>{ if(c) _tvPintarMios(); }); }
    // «En directo» (la pantalla de antes) lleva ahora a TVMood, que tiene sus canales y muchos más
    function abrirDirecto(){ abrirTVMood(); }

    // Estado de cada parte (arriba del todo: la barra puede preguntar por ellas nada más cargar la app)
    const TVG = {px:5, t0:0, hasta:0, datos:{}, cargando:false, filtro:'todas', abierto:''};
    const TVP = {v:null, hls:null, de:'', id:''};
    const TVV = {el:null, video:null, hls:null, item:null, lista:[], i:0, turno:0, abierto:false, uiT:0, vigia:0, guiaT:0, iframe:false};
    const ZAP = {l:[], i:-1, n:0};
    const _tvM = {g:null, n:0, mano:false, ult:null, L:[]};
    let _tvMiniG = null, _tvMiniIo = null;

    // ══ TEMAS Y ÁNIMOS ═══════════════════════════════════════════════════
    // El mismo orden que TEMAS en herramientas/tv.py: cada temática es un bit
    const TV_TEMAS = [['general','Generalistas'],['news','Noticias'],['movies','Cine'],['series','Series'],['sports','Deportes'],['kids','Infantil'],['animation','Animación'],['music','Música'],['documentary','Documentales'],['science','Ciencia'],['education','Educación'],['culture','Cultura'],['comedy','Comedia'],['entertainment','Entretenimiento'],['family','Familia'],['lifestyle','Estilo de vida'],['cooking','Cocina'],['travel','Viajes'],['outdoor','Naturaleza'],['relax','Relax'],['auto','Motor'],['business','Economía'],['classic','Clásicos'],['weather','El tiempo'],['religious','Religión'],['legislative','Parlamentos'],['shop','Compras'],['public','Públicas']];
    const _tvBit = k=>1<<TV_TEMAS.findIndex(x=>x[0]===k);
    const _TV_GEN = {FILM:'Cine', NEWS:'Noticias', SERIES:'Serie', SPORTS:'Deportes', KIDS:'Infantil', DOCUMENTARY:'Documental', MUSIC:'Música', CULTURE:'Cultura', ENTERTAINMENT:'Entretenimiento'};
    const TV_ANIMOS = [
      {k:'peli', n:'Ver una peli', s:'Cine que empieza ya', g:['FILM'], t:['movies','classic'], c:'#ff3b30', i:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 5v14M16 5v14M3 9.500h5M3 14.500h5M16 9.500h5M16 14.500h5"/>'},
      {k:'series', n:'Una serie', s:'Capítulos en emisión', g:['SERIES'], t:['series'], c:'#b06bff', i:'<rect x="2.500" y="6" width="19" height="13" rx="2.500"/><path d="M8 2.500l4 3.500 4-3.500"/>'},
      {k:'reir', n:'Reírme', s:'Comedia y humor', g:['ENTERTAINMENT'], t:['comedy','entertainment'], c:'#ff9f43', i:'<circle cx="12" cy="12" r="8.500"/><path d="M8 13.500a4.500 4.500 0 008 0M9 9.500h.01M15 9.500h.01"/>'},
      {k:'deporte', n:'Deporte', s:'En directo', g:['SPORTS'], t:['sports','auto','outdoor'], c:'#5be8a4', i:'<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500l3 5.500-3 4-3-4zM3.800 10l5.200-1M20.200 10L15 9M12 13v7.500M7 18.500l5-5.500 5 5.500"/>'},
      {k:'noticias', n:'Enterarme', s:'Lo que está pasando', g:['NEWS'], t:['news','weather','business'], c:'#7cb4ff', i:'<path d="M4 5h13v14H6a2 2 0 01-2-2zM17 9h3v8a2 2 0 01-2 2M7.500 9h6M7.500 12.500h6M7.500 16h4"/>'},
      {k:'peques', n:'Para los peques', s:'Dibujos y familia', g:['KIDS'], t:['kids','animation','family'], c:'#ffd54a', i:'<path d="M12 3l2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100-4.400-4.300 6.100-.9z"/>'},
      {k:'aprender', n:'Aprender algo', s:'Documentales y cultura', g:['DOCUMENTARY','CULTURE'], t:['documentary','science','education','culture'], c:'#6fd3d0', i:'<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900V15h7v-1.100A6 6 0 0012 3z"/>'},
      {k:'viajar', n:'Viajar sin moverme', s:'Viajes y cocina', g:[], t:['travel','cooking','lifestyle'], c:'#ff7ab8', i:'<path d="M21 15.500l-8-4.500V5.500a1.500 1.500 0 00-3 0V11l-8 4.500v2l8-2.500v3.500l-2.500 2v1.500L12 21l4.500 1v-1.500l-2.500-2V15l8 2.500z"/>'},
      {k:'musica', n:'Música', s:'Conciertos y videoclips', g:['MUSIC'], t:['music'], c:'#e7b44c', i:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'},
      {k:'relax', n:'Desconectar', s:'Paisajes y calma', g:[], t:['relax','outdoor'], c:'#8f9bff', i:'<path d="M20 14.500A8 8 0 019.500 4a8 8 0 1010.500 10.500z"/>'}
    ];
    // Las de siempre, en este orden, para el dial
    const _TV_PRINCIPALES = ['La 1','La 2','24h','Teledeporte','Clan','Canal Sur Andalucía','TV3','À Punt','TVG','ETB 1','TV Canaria (RTVC)','Canal Extremadura','IB3','7RM','TRECE','BOM Cine','Squirrel','Real Madrid TV','Euronews','El País'];
    const _TV_COM = {'Andalucía':[37.39,-5.98],'Aragón':[41.65,-.88],'Canarias':[28.29,-16.2],'Cantabria':[43.46,-3.8],'Castilla-La Mancha':[39.86,-4.02],'Castilla y León':[41.65,-4.72],'Cataluña':[41.39,2.17],'Ceuta':[35.89,-5.32],'C. de Madrid':[40.42,-3.7],'C. Foral de Navarra':[42.81,-1.64],'C. Valenciana':[39.47,-.38],'Extremadura':[38.92,-6.34],'Galicia':[42.88,-8.54],'Illes Balears':[39.57,2.65],'La Rioja':[42.46,-2.45],'Melilla':[35.29,-2.94],'País Vasco':[42.85,-2.67],'P. de Asturias':[43.36,-5.85],'R. de Murcia':[37.98,-1.13]};
    const _TV_NACIONAL = {Generalistas:'Generalistas', Informativos:'Noticias', Deportivos:'Deportes', Infantiles:'Infantiles', Streaming:'Streamers'};
    // Canales temáticos gratis de España (con su guía): van en sus propias filas, no entre las cadenas de siempre
    const _TV_GRATIS = {'Pluto TV':'pluto', Plex:'plex'};
    const _tvBandera = c=>/^[A-Z]{2}$/.test(c||'') ? String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0))) : '';
    const _tvNorm = s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\b(hd|fhd|uhd|4k|sd|tv|television|televisio|channel|canal)\b/g,'').replace(/[^a-z0-9]+/g,'');
    const _tvHora = t=>new Date(t*1000).toLocaleTimeString('es-ES',{hour:'2-digit', minute:'2-digit'});
    const _tvAhora = ()=>Date.now()/1000;

    // ══ DATOS ════════════════════════════════════════════════════════════
    const _tvReg = new Map();   // id → canal (los botones solo llevan el id)
    const tvApuntar = l=>{ l.forEach(x=>_tvReg.set(x.id, x)); return l; };
    const tvGrupo = (k, l)=>{ (window._tvGrupos = window._tvGrupos||{})[k] = tvApuntar(l); return l; };
    let _tvEsP = null, _tvMundoP = null;
    function tvEs(){
      return _tvEsP || (_tvEsP = fetch('datos/tv-es.json?v=6dde10d9').then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
        .then(j=>tvApuntar(j.canales.map(c=>({id:'es:'+c.i, n:c.n, l:c.l||'', u:c.u||'', x:c.x||'', w:c.w||'', p:c.p||'', ext:!!c.ext, geo:!!c.geo, nc:!!c.nc, gratis:!!_TV_GRATIS[c.g], grupo:c.g, pais:'ES',
          g:_TV_NACIONAL[c.g] ? _TV_NACIONAL[c.g] : _TV_COM[c.g] ? _comNombre(c.g) : c.g}))))
        .catch(e=>{ _tvEsP = null; throw e; }));
    }
    function tvMundo(){
      return _tvMundoP || (_tvMundoP = fetch('datos/tv-mundo.json?v=a5015bac').then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
        .then(j=>{ const l = tvApuntar(j.canales.map(([id,n,c,k,l,u,m,lg,q])=>({id:'w:'+id, n, pais:c, k, l, u, geo:!!(m&1), a24:!(m&2), nc:!!(m&4), lg, q, g:[_paisNombre(c), (TV_TEMAS.find((t,i)=>k&(1<<i))||[])[1]].filter(Boolean).join(' · ')}))); return {l, paises:j.paises}; })
        .catch(e=>{ _tvMundoP = null; throw e; }));
    }
    async function tvPorIds(ids){
      const es = ids.filter(x=>x.startsWith('es:')), w = ids.filter(x=>x.startsWith('w:'));
      const a = es.length ? (await tvEs()).filter(x=>es.includes(x.id)) : [], b = w.length ? (await tvMundo()).l.filter(x=>w.includes(x.id)) : [];
      return [...a, ...b].sort((x,y)=>ids.indexOf(x.id)-ids.indexOf(y.id));
    }

    // ── La guía (supabase/functions/tv-guia) ──
    async function _tvPedir(q){
      const cab = {}; if(!_AU_LOCAL){ const {data} = await sb.auth.getSession(); if(!data?.session) throw new Error('sesion'); cab.Authorization = 'Bearer '+data.session.access_token; cab.apikey = SUPABASE_KEY; }
      const r = await fetch((_AU_LOCAL ? '/tv-guia' : SUPABASE_URL+'/functions/v1/tv-guia')+'?'+new URLSearchParams(q), {headers:cab, signal:AbortSignal.timeout(30000)});
      if(r.status===404 && !(await r.clone().json().catch(()=>null))?.error) window._tvSinGuia = true;
      const j = await r.json().catch(()=>({})); if(!r.ok) throw new Error(j.error || 'HTTP '+r.status); return j;
    }
    const _tvGC = new Map();
    function _tvGuiaCache(k, ms, f){ const c = _tvGC.get(k); if(c && Date.now()-c.t<ms) return c.p; const p = f(); _tvGC.set(k, {t:Date.now(), p}); p.catch(()=>_tvGC.delete(k)); return p; }
    // Lo que echan ahora y lo siguiente: id de guía → [[inicio, fin, título, género, carátula], …]
    const tvAhoraGuia = ()=>window._tvSinGuia ? Promise.resolve({}) : _tvGuiaCache('ahora', 60e3, ()=>_tvPedir({ahora:1}).then(j=>j.c||{}));
    const tvFranja = (desde, horas)=>_tvGuiaCache('f'+desde+'-'+horas, 15*60e3, ()=>_tvPedir({desde, horas}).then(j=>j.c||{}));
    const tvDiaCanal = p=>_tvGuiaCache('c'+p, 10*60e3, ()=>_tvPedir({canal:p}).then(j=>j.l||[]));
    function _tvYa(ev){ if(!ev) return null; const t = _tvAhora(); return ev.find(e=>e[0]<=t && e[1]>t) || null; }
    const _tvProg = e=>e ? Math.min(1, Math.max(0, (_tvAhora()-e[0])/(e[1]-e[0]))) : 0;
    const _tvQueda = e=>{ const m = Math.max(1, Math.round((e[1]-_tvAhora())/60)); return m<60 ? `Quedan ${m} min` : `Quedan ${Math.floor(m/60)} h ${m%60 ? m%60+' min' : ''}`.trim(); };
    // Guía de un canal: la de España por su id, o la XMLTV de su lista
    async function tvGuiaDe(x){
      if(x.p){ const G = await tvAhoraGuia().catch(()=>({})); if(G[x.p]) return G[x.p]; }
      if(x.xg && x.tid){ const G = await _tvXmltv(x.xg, [x.tid]).catch(()=>({})); return G[x.tid] || null; }
      return null;
    }
    const _tvXmltv = (url, ids)=>_tvGuiaCache('x'+url+'|'+ids.join(','), 20*60e3, ()=>_tvPedir({xmltv:url, ids:ids.slice(0,400).join(',')}).then(j=>j.c||{}));

    // ── Tus listas M3U: las de tu cuenta (mis_listas_tv) y los archivos que importas en este aparato ──
    function tvM3u(txt, lid, nombre){
      const out = [], vis = new Set(), veces = new Map(); let info = null, op = {};
      const cab = (txt.match(/^#EXTM3U[^\n]*/i)||[''])[0], xg = ((cab.match(/(?:x-tvg-url|url-tvg|tvg-url)="([^"]+)"/i)||[])[1]||'').split(',')[0].trim();
      for(let l of txt.split(/\r?\n/)){
        l = l.trim(); if(!l) continue;
        if(/^#EXTINF/i.test(l)){ info = l; op = {}; continue; }
        if(/^#EXTVLCOPT:http-(user-agent|referrer)/i.test(l)){ op.cab = 1; continue; }
        if(l.startsWith('#') || !info) continue;
        const inf = info; info = null; const at = k=>(inf.match(new RegExp(k+'="([^"]*)"','i'))||[])[1] || '';
        const n = (inf.replace(/^#EXTINF[^,]*?(?:"[^"]*"[^,]*?)*,/i,'').trim() || at('tvg-name') || 'Canal '+(out.length+1)).slice(0,70);
        let u = l, x = '';
        const yt = u.match(/youtube\.com\/(?:channel\/(UC[\w-]{22})|(?:live\/|watch\?v=|embed\/)([\w-]{11}))/); if(yt) x = yt[1] ? 'yc:'+yt[1] : 'yv:'+yt[2];
        if(op.cab || (!x && !/^https?:\/\//i.test(u))) continue;
        let h = 0; for(const c of n+u) h = (h*31+c.charCodeAt(0))>>>0; let id = 'm:'+lid+':'+h.toString(36); while(vis.has(id)) id += 'x'; vis.add(id);
        const k = n.toLowerCase(), v = (veces.get(k)||0)+1; veces.set(k, v);   // la misma cadena con otra señal: se distingue
        const tid = at('tvg-id');
        out.push({id, n:v>1 ? n+' · señal '+v : n, l:/^https?:/.test(at('tvg-logo')) ? at('tvg-logo').replace(/^http:/,'https:') : '', u:x ? '' : u, x, g:(at('group-title')||nombre||'Canales').split(';')[0].trim().slice(0,40), lista:lid, tid, xg, http:/^http:/i.test(u)});
      }
      return out;
    }
    const _tvListaC = new Map();
    async function tvListaCanales(l){
      if(l.arch) return tvApuntar(l.canales||[]);
      const c = _tvListaC.get(l.id); if(c && Date.now()-c.t<15*60e3) return c.l;
      let txt = '';
      try{ const r = await fetch(l.url, {credentials:'omit', signal:AbortSignal.timeout(15000)}); if(!r.ok) throw 0; txt = await r.text(); if(!/#EXTINF/i.test(txt.slice(0,20000))) throw 0; }
      catch(e){ txt = (await _tvPedir({m3u:l.url})).m3u || ''; }   // no deja leerse desde la web: por la función
      const out = tvM3u(txt, l.id, l.nombre); _tvListaC.set(l.id, {t:Date.now(), l:out}); return tvApuntar(out);
    }
    function tvListas(){
      const cuenta = (typeof listasTvLeer==='function' ? listasTvLeer() : []).map(l=>({...l, arch:false}));
      return [...cuenta, ...auLeer('tvarch', []).map(l=>({...l, arch:true}))];
    }
    async function tvListasCanales(){ const r = await Promise.allSettled(tvListas().map(tvListaCanales)); return r.flatMap(x=>x.value||[]); }

    // ── Favoritos, recientes y tiempo (por perfil; los favoritos de España y del mundo van también a tu cuenta) ──
    const tvEsFav = id=>auLeer('tvfav', []).some(x=>x.id===id);
    const _tvLigero = x=>{ const {grupo, ...r} = x; return r; };
    function tvFav(id){
      const x = _tvReg.get(id); if(!x) return; const l = auLeer('tvfav', []), i = l.findIndex(y=>y.id===id);
      if(i>=0) l.splice(i,1); else l.unshift(_tvLigero(x));
      auGuardar('tvfav', l.slice(0,120)); auSubir(); _aviso(i>=0 ? `${x.n} ya no está en tus canales.` : `${x.n}, en tus canales.`);
      document.querySelectorAll(`[data-tvfav="${CSS.escape(id)}"]`).forEach(b=>{ b.classList.toggle('on', i<0); b.setAttribute('aria-pressed', String(i<0)); });
      _tvPintarMios(); if(document.getElementById('p-tv-mios').classList.contains('activa')) tvMiosPintar();
    }
    function _tvReciente(x){ const l = auLeer('tvrec', []).filter(y=>y.id!==x.id); l.unshift(_tvLigero(x)); auGuardar('tvrec', l.slice(0,40)); }
    let _tvCtU = 0, _tvCtS = 0;
    function _tvContar(){
      const v = TVV.video, x = TVV.item, ya = Date.now(); if(!x || !TVV.abierto || (v && (v.paused || !v.currentTime) && !TVV.iframe)){ _tvCtU = 0; return; }
      const d = (ya-_tvCtU)/1000; _tvCtU = ya; if(d<=0 || d>5) return; _tvCtS += d; if(_tvCtS<20) return;
      const s = Math.round(_tvCtS); _tvCtS = 0; const D = auLeer('tvdias', {}), h = _fechaLocal(new Date()); D[h] = (D[h]||0)+s; Object.keys(D).sort().slice(0,-60).forEach(k=>delete D[k]); auGuardar('tvdias', D);
      const T = auLeer('tvtiempo', {}), c = T[x.id] = T[x.id]||{n:x.n, l:x.l, s:0}; c.s += s; c.t = ya; const ks = Object.keys(T); if(ks.length>100) ks.sort((p,q)=>T[p].s-T[q].s).slice(0,25).forEach(k=>{ if(k!==x.id) delete T[k]; }); auGuardar('tvtiempo', T);
    }
    setInterval(_tvContar, 2000);
    const tvAjuste = (k, def)=>{ const a = auLeer('tvaj', {}); return k in a ? a[k] : def; };
    function tvAjustar(k, v){ const a = auLeer('tvaj', {}); a[k] = v; auGuardar('tvaj', a); }
    const _tvConPrevia = ()=>tvAjuste('previa', true) && !(navigator.connection && navigator.connection.saveData) && !matchMedia('(prefers-reduced-motion:reduce)').matches;

    // ══ PIEZAS ═══════════════════════════════════════════════════════════
    function tvLogo(x, c){
      let h = 0; for(const ch of String(x.n||'')) h = (h*31+ch.charCodeAt(0))%360;
      const ini = String(x.n||'').replace(/[^\p{L}\p{N} ]/gu,' ').split(/\s+/).filter(Boolean).slice(0,2).map(p=>p[0]).join('').toUpperCase();
      return `<span class="tv-logo ${c||''}${x.grupo==='Plex' ? ' oscuro' : ''}" style="--ah:${h}"><b aria-hidden="true">${_escHtml(ini)}</b>${/^https:/.test(x.l||'') ? `<img src="${_escHtml(x.l)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="this.classList.add('ok')" onerror="this.remove()">` : ''}</span>`;
    }
    // Carátula del programa: si es vertical, se pone entera a un lado sobre su propio fondo difuminado
    const _tvCarImg = u=>/^https:/.test(u||'') ? `<i class="tv-car-bg" style="background-image:url('${_escHtml(u).replace(/'/g,'%27')}')"></i><img class="tv-car-img" src="${_escHtml(u)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="this.classList.add('ok');if(this.naturalHeight>this.naturalWidth*1.1)this.parentNode.classList.add('vert')" onerror="this.remove()">` : '';
    const _tvSub = x=>x.ext ? 'En su web' : x.g || '';
    function tvFila(x, grupo, ev){
      const id = _escHtml(x.id), f = tvEsFav(x.id), e = ev || null;
      return `<div class="au-fila tv-fila" data-tv="${id}"><button type="button" class="au-fila-b" onclick="tvVer('${id}','${grupo}')" aria-label="Ver ${_escHtml(x.n)}">${tvLogo(x)}<span class="au-fila-t"><b>${_escHtml(x.n)}</b><small>${e ? `<i class="tv-vivo-p"></i>${_escHtml(e[2])}` : _escHtml(_tvSub(x))}</small>${e ? `<i class="au-pg"><i style="width:${(_tvProg(e)*100).toFixed(0)}%"></i></i>` : ''}</span></button><button type="button" class="au-ico au-fav${f ? ' on' : ''}" data-tvfav="${id}" aria-pressed="${f}" aria-label="En mis canales: ${_escHtml(x.n)}" onclick="tvFav('${id}')">${_auIco('corazon')}</button></div>`;
    }
    function tvCard(x, grupo){ return `<div class="tv-card" data-tv="${_escHtml(x.id)}" role="button" tabindex="0" onclick="tvVer('${_escHtml(x.id)}','${grupo}')" aria-label="Ver ${_escHtml(x.n)}">${tvLogo(x,'card')}<b>${_escHtml(x.n)}</b><small>${_escHtml(_tvSub(x))}</small></div>`; }
    // Un programa en emisión: carátula, cadena, título y cuánto lleva
    function tvProgCard(x, e, grupo){
      return `<div class="tv-prog" role="button" tabindex="0" onclick="tvVer('${_escHtml(x.id)}','${grupo}')" aria-label="Ver ${_escHtml(e[2])} en ${_escHtml(x.n)}"><span class="tv-car${e[4] ? '' : ' sin-car'}">${_tvCarImg(e[4])}${tvLogo(x,'mini')}<em class="tv-vivo">EN DIRECTO</em></span><b>${_escHtml(e[2])}</b><small>${_escHtml(x.n)} · ${_tvQueda(e)}</small><i class="au-pg"><i style="width:${(_tvProg(e)*100).toFixed(0)}%"></i></i></div>`;
    }
    function _tvRow(id, tit, sub, l, accion, pinta){
      const el = document.getElementById(id); if(!el) return; if(!l || !l.length){ el.innerHTML = ''; return; }
      tvGrupo(id, l.map(x=>x.c||x)); el.innerHTML = `<div class="desc-fila">${auFilaCab(tit, sub, accion)}<div class="desc-scroll">${l.slice(0,30).map(x=>pinta ? pinta(x, id) : tvCard(x, id)).join('')}</div></div>`;
    }
    const _tvFallo = (e, otra)=>`<div class="au-fallo"><p>${_escHtml(_tvError(e))}</p><button type="button" class="ml-secundario" onclick="${otra}">Volver a intentarlo</button></div>`;
    function _tvError(e){ const m = String(e?.message||e||''); return m==='sesion' ? 'Inicia sesión para ver la guía.' : /^HTTP 404/.test(m) || window._tvSinGuia ? 'La guía todavía no está activada en el servidor.' : navigator.onLine===false ? 'Sin conexión.' : /HTTP|fetch|Failed|timeout|abort/i.test(m) ? 'No se ha podido cargar. Prueba otra vez en un momento.' : m; }

    // ══ TVMOOD · PORTADA ═════════════════════════════════════════════════
    async function _tvPintar(){
      const d = document.getElementById('tv-dial'), c = document.getElementById('tv-cuerpo'); _casaPerfil(d, 'tv-cuerpo');
      if(!d.childElementCount) d.innerHTML = `<div class="dial-bg" aria-hidden="true"><i></i><i></i></div>
        <header class="casa-cab"><button type="button" class="casa-salir" onclick="casaSalir()" aria-label="Salir">${_auIco('atras')}</button><h1>TV<em>Mood</em></h1><button type="button" onclick="casaIr('guia')">${_auIco('guia')}Guía</button></header>
        <p class="dial-sal" id="tv-dial-sal"></p>
        <div class="dial-caja"><div class="dial-pista"></div></div><div class="dial-regla" aria-hidden="true"><i></i></div><div class="dial-info" id="tv-dial-info"></div>`;
      document.getElementById('tv-dial-sal').textContent = _saludo()+'. Gira el dial y cambia de canal.';
      if(!c.childElementCount){
        c.innerHTML = `<div class="desc-fila">${auFilaCab('¿Qué te apetece ver?')}<div class="animos">${TV_ANIMOS.map(m=>_animo(m,'tvAnimo')).join('')}</div></div>
          <div id="tv-ahora"></div>
          <div id="tv-noche"></div>
          <button type="button" class="cata-tarj tv-zap-tarj" onclick="tvZapIr()"><span class="tv-zap-tele" aria-hidden="true"><i></i><i></i><i></i></span><span><b>Zapping</b><small>Desliza hacia arriba y cambia de canal, como con el mando de toda la vida.</small><em>Empezar</em></span></button>
          <div id="tv-rec"></div><div id="tv-favs"></div>
          <button type="button" class="mundo-tarj tv-mundo-tarj" onclick="casaIr('mundo')"><canvas id="tv-mundo-mini" aria-hidden="true"></canvas><span><b>La tele del mundo</b><small>Gira el globo y mira qué echan en cada país, en directo</small><em>Abrir el globo</em></span></button>
          <div id="tv-nac"></div><div id="tv-g-pluto"></div><div id="tv-g-plex"></div><div id="tv-listas"></div><div id="tv-semana"></div>
          <p class="au-pie">Canales en abierto de <a href="https://github.com/LaQuay/TDTChannels" target="_blank" rel="noopener">TDTChannels</a> e <a href="https://github.com/iptv-org/iptv" target="_blank" rel="noopener">iptv-org</a>, y canales temáticos gratis de Pluto TV y Plex. La guía es de TDTChannels y de <a href="https://i.mjh.nz" target="_blank" rel="noopener">i.mjh.nz</a>. Cada canal se ve desde la web de su cadena.</p>`;
        _tvMiniGlobo();
      }
      _tvPintarMios();
      try{
        const l = await tvEs(); _tvPintarMios();
        _tvRow('tv-nac', 'Nacionales y autonómicas', '', _tvPrincipales(l).filter(x=>!x.ext), "tvListaGrupo('Generalistas')");
        auPerezosa(document.getElementById('tv-ahora'), _tvAhoraFila); auPerezosa(document.getElementById('tv-noche'), _tvNoche);
        for(const g in _TV_GRATIS) auPerezosa(document.getElementById('tv-g-'+_TV_GRATIS[g]), el=>_tvGratisFila(el, g));
      }catch(e){ document.getElementById('tv-nac').innerHTML = _tvFallo(e, '_tvPintar()'); }
      auPerezosa(document.getElementById('tv-listas'), _tvListasFila);
    }
    function _tvPrincipales(l){ return _TV_PRINCIPALES.map(n=>l.find(x=>x.n===n)).filter(Boolean); }
    function _tvPintarMios(){
      const d = document.getElementById('tv-dial'); if(!d || !d.childElementCount) return;
      const fav = auLeer('tvfav', []), rec = auLeer('tvrec', []); tvApuntar([...fav, ...rec]);
      _tvRow('tv-rec', 'Vistos hace poco', '', rec); _tvRow('tv-favs', 'Tus canales', '', fav, "casaIr('mios')"); _tvSemana();
      (_tvEsP ? tvEs() : Promise.resolve([])).catch(()=>[]).then(l=>{
        const v = new Set(), L = [...fav, ..._tvPrincipales(l).filter(x=>!x.ext), ...rec.slice(0,4)].filter(x=>x && !x.ext && !v.has(x.id) && v.add(x.id)).slice(0,30), k = L.map(x=>x.id).join(); if(!L.length || d.dataset.k===k) return; d.dataset.k = k; tvGrupo('dial', L);
        const act = TVV.item?.id || rec[0]?.id;
        auDial(d, L, {i:Math.max(0, L.findIndex(x=>x.id===act)), arte:x=>`<span class="tv-disco">${tvLogo(x,'disco')}<i class="tv-disco-v" aria-hidden="true"></i><em class="tv-vivo">EN DIRECTO</em></span>`, centro:x=>_tvInfo(x), toca:x=>tvVer(x.id, 'dial')});
      });
    }
    let _tiT = 0;
    function _tvInfo(x){
      const e = document.getElementById('tv-dial-info'), id = _escHtml(x.id), f = tvEsFav(x.id); e.dataset.tv = x.id;
      e.innerHTML = `<h2>${_escHtml(x.n)}</h2><p id="tv-dial-que">${_escHtml(x.g||'')}</p><i class="au-pg tv-dial-pg" id="tv-dial-pg" hidden><i></i></i><div class="dial-bot"><button type="button" class="au-ico au-fav${f ? ' on' : ''}" data-tvfav="${id}" aria-pressed="${f}" aria-label="En mis canales: ${_escHtml(x.n)}" onclick="tvFav('${id}')">${_auIco('corazon')}</button><button type="button" class="dial-play" onclick="tvVer('${id}','dial')">${_auIco('play')}Ver</button><button type="button" class="au-ico" aria-label="Zapping" onclick="tvZapIr()">${_auIco('zap')}</button></div>`;
      _tvPrevQuitar('dial'); clearTimeout(_tiT);
      _tiT = setTimeout(async ()=>{
        const ev = await tvGuiaDe(x).catch(()=>null), ya = _tvYa(ev), p = document.getElementById('tv-dial-que'), pg = document.getElementById('tv-dial-pg'); if(e.dataset.tv!==x.id) return;
        if(ya && p){ p.innerHTML = `<b>${_escHtml(ya[2])}</b> · ${_tvHora(ya[0])}–${_tvHora(ya[1])}`; pg.hidden = false; pg.firstChild.style.width = (_tvProg(ya)*100).toFixed(0)+'%';
          if(ya[4]){ const bg = document.querySelector('#tv-dial .dial-bg>i.on'); if(bg) bg.style.backgroundImage = `url("${ya[4].replace(/["\\\n]/g, encodeURIComponent)}")`; } }
        // la vista previa: el canal se ve sin sonido dentro del disco
        if(_tvConPrevia() && !TVV.abierto && document.getElementById('p-tv').classList.contains('activa')){ const c = document.querySelector(`#tv-dial .dial-c[data-i="${document.getElementById('tv-dial')._i}"] .tv-disco-v`); if(c) _tvPrevPoner(x, c, 'dial'); }
      }, 650);
    }
    async function _tvAhoraFila(el){
      const [l, G] = await Promise.all([tvEs(), tvAhoraGuia().catch(()=>({}))]), fav = new Set(auLeer('tvfav', []).map(x=>x.id)), pri = new Set(_TV_PRINCIPALES);
      const r = l.filter(x=>!x.ext && !x.gratis && x.p && _tvYa(G[x.p])).map(x=>({c:x, e:_tvYa(G[x.p])})).sort((a,b)=>(fav.has(b.c.id)-fav.has(a.c.id)) || (pri.has(b.c.n)-pri.has(a.c.n)) || (!!b.e[4]-!!a.e[4])).slice(0,24);
      if(!r.length) return; tvGrupo('tv-ahora', r.map(x=>x.c));
      el.innerHTML = `<div class="desc-fila">${auFilaCab('Ahora en la tele', 'Lo que se está emitiendo en este momento', "casaIr('guia')", 'Guía')}<div class="desc-scroll">${r.map(({c,e})=>tvProgCard(c, e, 'tv-ahora')).join('')}</div></div>`;
    }
    // Pluto TV o Plex: lo que echan ahora en sus canales temáticos (los que tienen carátula, primero)
    async function _tvGratisFila(el, g){
      const [l, G] = await Promise.all([tvEs(), tvAhoraGuia().catch(()=>({}))]), L = l.filter(x=>x.grupo===g); if(!L.length) return;
      const id = 'tv-g-'+_TV_GRATIS[g], cab = auFilaCab(g, `${L.length} canales temáticos gratis`, `tvListaGrupo('${g}')`, 'Todos');
      const r = L.map(x=>({c:x, e:_tvYa(G[x.p])})).filter(x=>x.e).sort((a,b)=>!!b.e[4]-!!a.e[4]).slice(0,24);
      if(r.length){ tvGrupo(id, r.map(x=>x.c)); el.innerHTML = `<div class="desc-fila">${cab}<div class="desc-scroll">${r.map(({c,e})=>tvProgCard(c, e, id)).join('')}</div></div>`; }
      else { tvGrupo(id, L); el.innerHTML = `<div class="desc-fila">${cab}<div class="desc-scroll">${L.slice(0,30).map(x=>tvCard(x, id)).join('')}</div></div>`; }
    }
    function _tvSemana(){
      const el = document.getElementById('tv-semana'); if(!el) return; const D = auLeer('tvdias', {}), dias = [...Array(7)].map((_,i)=>{ const d = new Date(); d.setDate(d.getDate()-6+i); return {d, s:D[_fechaLocal(d)]||0}; }), tot = dias.reduce((a,x)=>a+x.s,0);
      if(tot<300){ el.innerHTML = ''; return; } const mx = Math.max(...dias.map(x=>x.s)), top = Object.values(auLeer('tvtiempo', {})).sort((a,b)=>b.s-a.s).slice(0,3);
      el.innerHTML = `<div class="desc-fila">${auFilaCab('Tu semana viendo la tele')}<div class="oido"><div class="oido-t"><b>${auMin(tot)}</b><small>en los últimos 7 días</small></div><div class="oido-b" aria-hidden="true">${dias.map(x=>`<span><i style="height:${Math.max(3, x.s/mx*100).toFixed(0)}%"></i><small>${'DLMXJVS'[x.d.getDay()]}</small></span>`).join('')}</div><div class="oido-m">${top.map(x=>`<span>${tvLogo(x)}<b>${_escHtml(x.n)}</b><small>${auMin(x.s)}</small></span>`).join('')}</div></div></div>`;
    }
    async function _tvListasFila(el){
      const L = tvListas(); if(!L.length){ el.innerHTML = ''; return; }
      el.innerHTML = `<div class="desc-fila">${auFilaCab('Tus listas', '', "casaIr('mios');tvMiosTab('listas')")}<div class="tv-listas-c">${L.map(l=>`<button type="button" class="tv-lista-b" onclick="tvListaAbrir('${_escHtml(l.id)}')">${_auIco('lista')}<b>${_escHtml(l.nombre)}</b><small>${l.arch ? 'Archivo en este aparato' : _escHtml((()=>{ try{ return new URL(l.url).host; }catch(e){ return ''; } })())}</small></button>`).join('')}</div></div>`;
    }
    function _tvMiniGlobo(){
      const cv = document.getElementById('tv-mundo-mini'); if(!cv) return;
      if(_tvMiniIo) _tvMiniIo.disconnect(); _tvMiniIo = new IntersectionObserver(async x=>{ const si = x[x.length-1].isIntersecting && document.getElementById('p-tv').classList.contains('activa'); if(si && !_tvMiniG){ try{ _tvMiniG = new (await _globoTV())(cv, {auto:true, r:.47}); }catch(e){ return; } } if(!_tvMiniG) return; if(si) _tvMiniG.empezar().catch(()=>{}); else _tvMiniG.parar(); }); _tvMiniIo.observe(cv);
    }

    // ══ ESTA NOCHE, PARA TI: las películas de hoy en la tele con la nota que les pondrías (lo mejor de CineMood) ══
    const _tvLimpiaTit = t=>String(t||'').replace(/^(somos cine|cine|película|el cine de [^:]+|sesión de tarde|cine de barrio|historia de nuestro cine|días de cine clásico|la noche temática|versión española)\s*[-:–]\s*/i,'').replace(/\s*\((vos|vose|v\.o\.s\.?|estreno)\)\s*$/i,'').trim();
    const _tvTmdbC = new Map();
    async function _tvTmdb(t){
      const k = _tvNorm(t); if(_tvTmdbC.has(k)) return _tvTmdbC.get(k);
      const p = _tmdbJson('/search/movie&query='+encodeURIComponent(t)+'&language=es-ES').then(j=>{
        // Solo si el título coincide de verdad (en español o el original): mejor nada que otra película
        const l = (j.results||[]).filter(r=>[r.title, r.original_title].some(x=>_tvNorm(x)===k)).sort((a,b)=>(b.vote_count||0)-(a.vote_count||0));
        return l[0] ? {...l[0], _tipo:'movie'} : null;
      }).catch(()=>null);
      _tvTmdbC.set(k, p); return p;
    }
    async function _tvNoche(el){
      const ahora = _tvAhora(), hoy = new Date(); hoy.setHours(20,30,0,0); let desde = Math.floor(hoy.getTime()/1000);
      const tarde = ahora>desde+2.5*3600; if(tarde) desde = Math.floor(ahora/1800)*1800;
      el.innerHTML = `<div class="desc-fila">${auFilaCab(tarde ? 'Cine en la tele, ahora' : 'Esta noche en la tele, para ti')}${auHuecos(4,'tv-peli-h')}</div>`;
      try{
        const [G, l] = await Promise.all([tvFranja(desde, 6), tvEs()]), porP = new Map(l.filter(x=>x.p).map(x=>[x.p, x]));
        const cand = []; for(const p in G){ const c = porP.get(p); if(!c) continue; for(const e of G[p]) if(e[3]==='FILM' && e[1]-e[0]>=70*60 && e[0]>=desde-1800 && e[1]>ahora) cand.push({c, e, t:_tvLimpiaTit(e[2])}); }
        const vis = new Set(), L = cand.sort((a,b)=>a.e[0]-b.e[0]).filter(x=>!vis.has(_tvNorm(x.t)) && vis.add(_tvNorm(x.t))).slice(0,30);
        if(sesionActual && typeof _prevPrecargar==='function') _prevPrecargar();
        const r = (await Promise.all(L.map(async x=>({...x, m:await _tvTmdb(x.t)})))).filter(x=>x.m);
        if(!r.length){ el.innerHTML = ''; return; }
        for(let i=0;i<15 && sesionActual && !window._modeloNota;i++) await new Promise(o=>setTimeout(o,200));
        r.forEach(x=>{ x.nota = typeof _notaRapida==='function' ? _notaRapida(x.m) : null; x.visto = (window.idsVistosSet||new Set()).has(`${x.m.id}-movie`); });
        r.sort((a,b)=>(a.visto-b.visto) || ((b.nota??(b.m.vote_average||0)-1)-(a.nota??(a.m.vote_average||0)-1)));
        window._tvNoche = r; tvGrupo('tv-noche', r.map(x=>x.c));
        el.innerHTML = `<div class="desc-fila">${auFilaCab(tarde ? 'Cine en la tele, ahora' : 'Esta noche en la tele, para ti', r.some(x=>x.nota!=null) ? 'Ordenadas por la nota que les pondrías' : 'Las películas que echan hoy')}<div class="desc-scroll">${r.map((x,i)=>{
          const vivo = x.e[0]<=ahora, nota = x.nota!=null ? `<span class="tv-nota${x.nota>=8 ? ' alta' : ''}">${_notaFmt(x.nota)}</span>` : x.m.vote_average ? `<span class="tv-nota tmdb">★ ${x.m.vote_average.toFixed(1).replace('.',',')}</span>` : '';
          return `<div class="tv-peli"><button type="button" class="tv-peli-p" onclick="abrirDetalle(window._tvNoche[${i}].m)" aria-label="Ficha de ${_escHtml(x.m.title)}">${x.m.poster_path ? `<img src="https://image.tmdb.org/t/p/w342${_escHtml(x.m.poster_path)}" alt="" loading="lazy">` : ''}${nota}${x.visto ? '<em class="tv-visto">Vista</em>' : ''}</button><b>${_escHtml(x.m.title)}</b><small>${vivo ? '<i class="tv-vivo-p"></i>Ahora' : _tvHora(x.e[0])} · ${_escHtml(x.c.n)}</small>${vivo ? `<button type="button" class="tv-peli-ver" onclick="tvVer('${_escHtml(x.c.id)}','tv-noche')">${_auIco('play')}Ver</button>` : `<button type="button" class="tv-peli-ver sec" onclick="tvRecordar('${_escHtml(x.c.id)}',${x.e[0]},${x.e[1]},window._tvNoche[${i}].m.title)">${_auIco('calendario')}Recordar</button>`}</div>`; }).join('')}</div></div>`;
      }catch(e){ el.innerHTML = window._tvSinGuia ? '' : `<div class="desc-fila">${auFilaCab('Esta noche en la tele')}${_tvFallo(e, "_tvNoche(document.getElementById('tv-noche'))")}</div>`; }
    }
    // «Recordar»: una cita en el calendario del móvil, con aviso 5 minutos antes
    function tvRecordar(id, hi, hf, titulo){
      const x = _tvReg.get(id), f = t=>new Date(t*1000).toISOString().replace(/[-:]/g,'').replace(/\.\d+/,''), esc = s=>String(s||'').replace(/[\\;,]/g, m=>'\\'+m).replace(/\n/g,' ');
      const ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//CineMood//TVMood//ES','BEGIN:VEVENT','UID:'+id.replace(/\W/g,'')+hi+'@cinemood.es','DTSTAMP:'+f(_tvAhora()),'DTSTART:'+f(hi),'DTEND:'+f(hf),'SUMMARY:'+esc(titulo+' · '+(x?.n||'')),'DESCRIPTION:'+esc('En TVMood: '+location.origin+'/'),'BEGIN:VALARM','TRIGGER:-PT5M','ACTION:DISPLAY','DESCRIPTION:'+esc(titulo),'END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], {type:'text/calendar'})); a.download = 'tvmood.ics'; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    }

    // ══ ÁNIMOS Y LISTADOS ════════════════════════════════════════════════
    let _tlTurno = 0;
    function tvLista(tit, modos, i){ irA('p-tv-lista'); _tvListaPintar(tit, modos, i||0); }
    async function _tvListaPintar(tit, modos, i){
      const t = ++_tlTurno; window._tlAct = {tit, modos};
      document.getElementById('tl-tit').textContent = tit;
      document.getElementById('tl-modos').innerHTML = modos.length>1 ? `<div class="desc-modo">${modos.map((m,k)=>`<button type="button" class="${k===i ? 'on' : ''}" aria-pressed="${k===i}" onclick="_tvListaPintar(window._tlAct.tit, window._tlAct.modos, ${k})">${m.n}</button>`).join('')}</div>` : '';
      const el = document.getElementById('tl-lista'); auMasFin(el); el.innerHTML = '<span class="au-hueco fila"></span>'.repeat(7);
      try{
        const r = await modos[i].f(); if(t!==_tlTurno) return;
        if(r.html!==undefined){ el.innerHTML = r.html; return; }
        const l = r.l || r, G = r.g ? await tvAhoraGuia().catch(()=>({})) : {}; if(t!==_tlTurno) return;
        tvGrupo('tl', l); if(!l.length){ el.innerHTML = `<p class="au-vacio">${r.vacio || 'No hay canales aquí.'}</p>`; return; }
        const pinta = x=>tvFila(x, 'tl', x.p ? _tvYa(G[x.p]) : null), N = 80; el.innerHTML = l.slice(0,N).map(pinta).join(''); let n = N;
        if(l.length>N) auMas(el, async ()=>{ if(t!==_tlTurno) return true; el.insertAdjacentHTML('beforeend', l.slice(n, n+N).map(pinta).join('')); n += N; return n>=l.length; });
      }catch(e){ if(t===_tlTurno) el.innerHTML = _tvFallo(e, `_tvListaPintar(window._tlAct.tit, window._tlAct.modos, ${i})`); }
    }
    // Los programas de ese género que empiezan o están en emisión ahora en España
    async function _tvProgsDe(gen, titulo){
      const [l, G] = await Promise.all([tvEs(), tvAhoraGuia()]), porP = new Map(l.filter(x=>x.p && !x.ext).map(x=>[x.p, x])), r = [];
      for(const p in G){ const c = porP.get(p), e = _tvYa(G[p]); if(c && e && gen.includes(e[3])) r.push({c, e}); }
      r.sort((a,b)=>(a.c.gratis-b.c.gratis) || (!!b.e[4]-!!a.e[4]) || (a.e[1]-b.e[1])); tvGrupo('tlp', r.map(x=>x.c));
      return {html: r.length ? `<div class="tv-progs">${r.map(({c,e})=>tvProgCard(c, e, 'tlp')).join('')}</div>` : `<p class="au-vacio">Ahora mismo no hay ${titulo} en la tele española. Mira en «Del mundo».</p>`};
    }
    async function _tvMundoDe(temas, soloEs){
      const {l} = await tvMundo(), bits = temas.reduce((a,k)=>a|_tvBit(k), 0), hab = new Set(['ES','MX','AR','CO','CL','PE','VE','EC','UY','PY','BO','CR','DO','PR','GT','HN','SV','NI','PA','CU']);
      const r = l.filter(x=>(x.k & bits) && (!soloEs || x.lg==='spa' || hab.has(x.pais)));
      return r.sort((a,b)=>((b.lg==='spa')-(a.lg==='spa')) || (b.a24-a.a24) || ((b.q||0)-(a.q||0)));
    }
    function tvAnimo(k){
      const m = TV_ANIMOS.find(x=>x.k===k), modos = [];
      if(m.g.length) modos.push({n:'Ahora en España', f:()=>_tvProgsDe(m.g, m.n.toLowerCase())});
      modos.push({n:'En español', f:async ()=>({l:await _tvMundoDe(m.t, true), vacio:'No hay canales en español de esto.'})}, {n:'Todo el mundo', f:async ()=>({l:await _tvMundoDe(m.t, false)})});
      tvLista(m.n, modos);
    }
    function tvTema(k){ const t = TV_TEMAS.find(x=>x[0]===k); tvLista(t[1], [{n:'En español', f:async ()=>({l:await _tvMundoDe([k], true), vacio:'No hay canales en español de este tema. Mira en «Todo el mundo».'})}, {n:'Todo el mundo', f:async ()=>({l:await _tvMundoDe([k], false)})}]); }
    function tvListaGrupo(g){ tvLista(_TV_NACIONAL[g] || _comNombre(g), [{n:'', f:async ()=>({l:(await tvEs()).filter(x=>x.grupo===g).sort((a,b)=>(a.ext-b.ext)), g:1})}]); }
    function tvPais(c){
      if(c==='ES') return tvLista('España', [{n:'Nacionales', f:async ()=>({l:(await tvEs()).filter(x=>_TV_NACIONAL[x.grupo]).sort((a,b)=>a.ext-b.ext), g:1})}, {n:'Autonómicas', f:async ()=>({l:(await tvEs()).filter(x=>_TV_COM[x.grupo]).sort((a,b)=>a.ext-b.ext), g:1})}, {n:'Pluto TV y Plex', f:async ()=>({l:(await tvEs()).filter(x=>x.gratis), g:1})}, {n:'De iptv-org', f:async ()=>({l:(await tvMundo()).l.filter(x=>x.pais==='ES')})}]);
      tvLista(`${_tvBandera(c)} ${_paisNombre(c)}`, [{n:'', f:async ()=>({l:(await tvMundo()).l.filter(x=>x.pais===c).sort((a,b)=>(b.a24-a.a24))})}]);
    }
    async function tvListaAbrir(id){
      const l = tvListas().find(x=>x.id===id); if(!l) return;
      tvLista(l.nombre, [{n:'', f:async ()=>{
        const cs = await tvListaCanales(l); if(!cs.length) return {l:[], vacio:'Esta lista no tiene canales que se puedan ver aquí.'};
        // guía: la de España si el id coincide; si no, la XMLTV de la propia lista
        const G = await tvAhoraGuia().catch(()=>({})); cs.forEach(x=>{ if(x.tid && G[x.tid]) x.p = x.tid; });
        const xg = cs.find(x=>x.xg && x.tid && !x.p)?.xg;
        if(xg){ try{ const X = await _tvXmltv(xg, [...new Set(cs.filter(x=>x.tid && !x.p).map(x=>x.tid))]); cs.forEach(x=>{ if(!x.p && X[x.tid]){ x.p = 'x:'+x.tid; window._tvXG = window._tvXG||{}; window._tvXG[x.p] = X[x.tid]; } }); }catch(e){} }
        const gr = [...new Set(cs.map(x=>x.g))]; return {html: gr.map(g=>{ const v = cs.filter(x=>x.g===g); tvGrupo('tlm'+_tvNorm(g), v); return `<div class="desc-fila"><div class="desc-fila-cab"><div><h3>${_escHtml(g)}</h3><p class="au-sub">${v.length} ${v.length===1 ? 'canal' : 'canales'}</p></div></div>${v.map(x=>tvFila(x, 'tlm'+_tvNorm(g), x.p ? _tvYa(x.p.startsWith('x:') ? window._tvXG[x.p] : G[x.p]) : null)).join('')}</div>`; }).join('')};
      }}]);
    }

    // ══ EXPLORAR ═════════════════════════════════════════════════════════
    async function _tvExplora(){
      tvListasCanales().catch(()=>{});   // tus listas, ya bajadas para cuando busques
      const c = document.getElementById('tv-resto'); if(c.childElementCount || c.dataset.va) return; c.dataset.va = '1';
      c.innerHTML = '<span class="au-hueco fila"></span>'.repeat(4);
      try{
        const [es, M] = await Promise.all([tvEs(), tvMundo()]), logos = k=>M.l.filter(x=>(x.k & _tvBit(k)) && x.l && x.lg==='spa').slice(0,3).concat(M.l.filter(x=>(x.k & _tvBit(k)) && x.l).slice(0,3)).slice(0,3);
        const cuenta = {}; M.l.forEach(x=>{ cuenta[x.pais] = (cuenta[x.pais]||0)+1; });
        const temas = TV_TEMAS.filter(([k])=>!['public','legislative','shop','religious','general'].includes(k) && M.l.some(x=>x.k & _tvBit(k)));
        c.innerHTML = `<div class="desc-fila">${auFilaCab('España')}<div class="baldosas tv-nac-b">${Object.entries(_TV_NACIONAL).map(([g,n],i)=>`<button type="button" style="--h:${[208,0,140,48,280][i]}" onclick="tvListaGrupo('${g}')">${n}<small>${es.filter(x=>x.grupo===g).length}</small></button>`).join('')}</div></div>
          <div class="desc-fila">${auFilaCab('Temáticos gratis', 'Series, cine y programas las 24 horas')}<div class="baldosas tv-nac-b">${Object.keys(_TV_GRATIS).map((g,i)=>`<button type="button" style="--h:${[48,24][i]}" onclick="tvListaGrupo('${g}')">${g}<small>${es.filter(x=>x.grupo===g).length} canales</small></button>`).join('')}</div></div>
          <div class="desc-fila">${auFilaCab('Cerca de casa', 'Las teles de cada comunidad')}<div class="comunidades">${Object.keys(_TV_COM).filter(g=>es.some(x=>x.grupo===g)).map(g=>`<button type="button" onclick="tvListaGrupo('${g}')"><span class="com-l" aria-hidden="true">${es.filter(x=>x.grupo===g && x.l).slice(0,3).map(x=>tvLogo(x,'mini')).join('')}</span><b>${_comNombre(g)}</b>${_auIco('delante')}</button>`).join('')}</div></div>
          <div class="desc-fila">${auFilaCab('Temas', 'Canales de todo el mundo')}<div class="temas">${temas.map(([k,n],i)=>`<button type="button" class="tema${i===0 ? ' ancho' : ''}" style="--h:${(i*47+200)%360};--s:52%" onclick="tvTema('${k}')"><b>${_escHtml(n)}</b><span class="tema-f tv-tema-f" aria-hidden="true">${logos(k).map(x=>tvLogo(x,'mini')).join('')}</span></button>`).join('')}</div></div>
          <div class="desc-fila">${auFilaCab('Países', '', 'tvPaises()', 'Todos')}<div class="desc-scroll tv-paises">${['ES','MX','AR','US','GB','FR','IT','DE','PT','BR','JP','KR','IN','CA','AU'].filter(p=>p==='ES' || cuenta[p]).map(p=>`<button type="button" onclick="tvPais('${p}')"><span>${_tvBandera(p)}</span><b>${_escHtml(_paisNombre(p))}</b><small>${p==='ES' ? es.length+(cuenta.ES||0) : cuenta[p]} canales</small></button>`).join('')}</div></div>`;
      }catch(e){ c.innerHTML = _tvFallo(e, "document.getElementById('tv-resto').innerHTML='';_tvExplora()"); }
      delete c.dataset.va;
    }
    function tvPaises(){
      tvLista('Países', [{n:'', f:async ()=>{
        const {l} = await tvMundo(), k = {}; l.forEach(x=>{ k[x.pais] = (k[x.pais]||0)+1; });
        const ps = Object.keys(k).filter(Boolean).map(c=>({c, n:k[c], t:_paisNombre(c)})).sort((a,b)=>a.t.localeCompare(b.t,'es'));
        return {html:`<div class="au-buscar">${_auIco('lupa')}<input class="auth-input" type="search" aria-label="Buscar país" placeholder="Buscar país" autocomplete="off" oninput="const q=_tvNorm(this.value);this.parentNode.nextElementSibling.querySelectorAll('.au-op').forEach(b=>b.hidden=!_tvNorm(b.dataset.t).includes(q))"></div><div class="au-ops">${ps.map(p=>`<button type="button" class="au-op" data-t="${_escHtml(p.t)}" onclick="tvPais('${p.c}')"><span>${_tvBandera(p.c)} ${_escHtml(p.t)}</span><small>${p.n.toLocaleString('es-ES')}</small></button>`).join('')}</div>`};
      }}]);
    }
    let _tqT = 0, _tqN = 0;
    function tvBuscar(q){
      clearTimeout(_tqT); q = q.trim(); const res = document.getElementById('tv-res'), resto = document.getElementById('tv-resto'); auMasFin(res);
      if(q.length<2){ _tqN++; res.innerHTML = ''; resto.hidden = false; return; }
      _tqT = setTimeout(async ()=>{
        const n = ++_tqN, k = _tvNorm(q), kk = q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); resto.hidden = true; if(!res.childElementCount) res.innerHTML = '<span class="au-hueco fila"></span>'.repeat(5);
        // Primero los canales (están en el móvil); lo de la guía se añade debajo cuando llega, sin mover lo de arriba
        const guia = window._tvSinGuia ? Promise.resolve({l:[]}) : _tvPedir({buscar:q}).catch(()=>({l:[]}));
        const [es, M, mias] = await Promise.allSettled([tvEs(), tvMundo(), tvListasCanales()]); if(n!==_tqN) return;
        const casa = x=>_tvNorm(x.n).includes(k) || String(x.g||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(kk);
        const l = [...(mias.value||[]).filter(casa), ...(es.value||[]).filter(casa), ...(M.value?.l||[]).filter(casa)].slice(0,200);
        tvGrupo('tq', l);
        res.innerHTML = (l.length ? `<div class="desc-fila">${auFilaCab('Canales')}${l.slice(0,60).map(x=>tvFila(x,'tq')).join('')}</div>` : '')
          + `<div id="tv-res-guia">${l.length ? '' : '<span class="au-hueco fila"></span>'.repeat(3)}</div>`;
        const P = await guia; if(n!==_tqN) return;
        const porP = new Map((es.value||[]).filter(x=>x.p).map(x=>[x.p, x])), progs = (P.l||[]).map(([p,...e])=>({c:porP.get(p), e})).filter(x=>x.c).slice(0,20);
        window._tvQP = progs; tvGrupo('tqp', progs.map(x=>x.c));
        const g = document.getElementById('tv-res-guia'); if(!g) return;
        g.innerHTML = progs.length ? `<div class="desc-fila">${auFilaCab('En la guía')}${progs.map((x,i)=>_tvProgFilaGuia(x.c, x.e, i)).join('')}</div>`
          : l.length ? '' : `<p class="au-vacio">Nada con «${_escHtml(q)}».</p>`;
      }, 320);
    }
    // Un programa de la guía, en lista: hora, título y botón (ver si está en emisión, recordar si no)
    function _tvProgFilaGuia(c, e, i){
      const vivo = e[0]<=_tvAhora() && e[1]>_tvAhora(), d = new Date(e[0]*1000), hoy = new Date(), dia = d.toDateString()===hoy.toDateString() ? '' : d.toLocaleDateString('es-ES',{weekday:'short'})+' ';
      return `<div class="au-fila tv-fila"><button type="button" class="au-fila-b" onclick="${vivo ? `tvVer('${_escHtml(c.id)}','tqp')` : `tvRecordar('${_escHtml(c.id)}',${e[0]},${e[1]},window._tvQP[${i}].e[2])`}">${tvLogo(c)}<span class="au-fila-t"><b>${_escHtml(e[2])}</b><small>${vivo ? '<i class="tv-vivo-p"></i>Ahora' : dia+_tvHora(e[0])} · ${_escHtml(c.n)}</small></span><span class="tv-fila-acc">${_auIco(vivo ? 'play' : 'calendario')}</span></button></div>`;
    }

    // ══ MIS CANALES ══════════════════════════════════════════════════════
    window._tvMiosT = 'fav';
    function tvMiosTab(t){ window._tvMiosT = t; tvMiosPintar(); }
    async function tvMiosPintar(){
      const T = [['fav','Favoritos'],['rec','Recientes'],['listas','Mis listas'],['ajustes','Ajustes']], t = window._tvMiosT, el = document.getElementById('tvmi-lista');
      document.getElementById('tvmi-tabs').innerHTML = T.map(([k,n])=>`<button type="button" class="noche-chip${k===t ? ' activo' : ''}" aria-pressed="${k===t}" onclick="tvMiosTab('${k}')">${n}</button>`).join('');
      if(t==='fav' || t==='rec'){
        const l = tvApuntar(auLeer(t==='fav' ? 'tvfav' : 'tvrec', [])); tvGrupo('tvm', l);
        if(!l.length){ el.innerHTML = `<p class="au-vacio">${t==='fav' ? 'Toca el corazón de cualquier canal y lo tendrás aquí, y en el dial de la portada.' : 'Aquí salen los canales que vas viendo.'}</p>`; return; }
        const G = await tvAhoraGuia().catch(()=>({})); el.innerHTML = l.map(x=>tvFila(x, 'tvm', x.p ? _tvYa(G[x.p]) : null)).join(''); return;
      }
      if(t==='ajustes'){
        const sw = (k, n, s, def)=>`<label class="tv-aj"><span><b>${n}</b><small>${s}</small></span><input type="checkbox" role="switch"${tvAjuste(k, def) ? ' checked' : ''} onchange="tvAjustar('${k}',this.checked)"></label>`;
        el.innerHTML = `<div class="tv-ajs">${sw('previa','Vista previa en directo','En el dial, el globo y el zapping, el canal se ve sin sonido. Gasta datos.', true)}${sw('sonido','Zapping con sonido','Al cambiar de canal en el zapping, se oye.', false)}</div><p class="au-pie">Los canales son emisiones públicas y en abierto de cada cadena; TVMood no guarda ni retransmite nada. Si un canal deja de verse, es que la cadena ha cambiado su dirección: se actualizan cada mes.</p>`; return;
      }
      const L = tvListas(), host = u=>{ try{ return new URL(u).host; }catch(e){ return ''; } };
      el.innerHTML = `<div class="tv-listas-l">${L.length ? L.map(l=>`<div class="tv-lista-f"><button type="button" class="tv-lista-b" onclick="tvListaAbrir('${_escHtml(l.id)}')">${_auIco('lista')}<b>${_escHtml(l.nombre)}</b><small>${l.arch ? `${(l.canales||[]).length} canales · archivo de este aparato` : _escHtml(host(l.url))}</small></button><button type="button" class="au-ico" aria-label="Quitar ${_escHtml(l.nombre)}" onclick="tvListaQuitar('${_escHtml(l.id)}')">${_auIco('papelera')}</button></div>`).join('') : '<p class="au-vacio">Añade listas M3U de canales: la de TDTChannels, las de iptv-org o las que compartan en Reddit. Salen aquí, en el buscador y en la app de la tele.</p>'}</div>
        <div class="tv-anadir"><h3>Añadir una lista</h3>
          <input class="auth-input" id="tvl-nombre" type="text" maxlength="60" placeholder="Nombre (por ejemplo: TDT España)" aria-label="Nombre de la lista">
          <input class="auth-input" id="tvl-url" type="url" inputmode="url" autocomplete="off" placeholder="https://…/lista.m3u" aria-label="Dirección de la lista">
          <p class="auth-error" id="tvl-err" role="status"></p>
          <div class="pa-acc"><button type="button" class="cta-btn" id="tvl-btn" onclick="tvListaAnadir()">Añadir</button><label class="cta-btn cta-sec tv-arch">Importar archivo<input type="file" accept=".m3u,.m3u8,audio/x-mpegurl,application/vnd.apple.mpegurl,text/plain" onchange="tvListaArchivo(this)" hidden></label></div>
          <p class="tv-sug-t">Listas conocidas</p><div class="au-atajos">${[['TDTChannels','https://www.tdtchannels.com/lists/tv.m3u8'],['iptv-org · España','https://iptv-org.github.io/iptv/countries/es.m3u'],['iptv-org · En español','https://iptv-org.github.io/iptv/languages/spa.m3u'],['Free-TV','https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8']].map(([n,u])=>`<button type="button" class="noche-chip" onclick="document.getElementById('tvl-nombre').value='${n}';document.getElementById('tvl-url').value='${u}'">${n}</button>`).join('')}</div></div>`;
    }
    async function tvListaAnadir(){
      const err = document.getElementById('tvl-err'), b = document.getElementById('tvl-btn'), nombre = document.getElementById('tvl-nombre').value.trim().slice(0,60), url = document.getElementById('tvl-url').value.trim();
      err.className = 'auth-error'; err.textContent = '';
      try{
        if(!sesionActual) throw new Error('Inicia sesión para guardar la lista en tu cuenta.');
        let u; try{ u = new URL(url); }catch(e){ throw new Error('La dirección no es válida.'); }
        if(!/^https?:$/.test(u.protocol)) throw new Error('La dirección tiene que empezar por https://');
        if(tvListas().some(l=>l.url===u.href)) throw new Error('Esa lista ya está añadida.');
        b.disabled = true; b.textContent = 'Comprobando…';
        const prueba = await tvListaCanales({id:'prueba', url:u.href, nombre:nombre||'Lista'}).catch(()=>[]); _tvListaC.delete('prueba');
        if(!prueba.length) throw new Error('No encuentro canales en esa dirección. Comprueba que sea una lista M3U.');
        const fila = {id:crypto.randomUUID ? crypto.randomUUID() : 'l'+Date.now()+Math.random().toString(16).slice(2), user_id:sesionActual.user.id, nombre:nombre || u.hostname, url:u.href};
        const {error} = await sb.from('mis_listas_tv').insert(fila);
        if(error) throw new Error(/mis_listas_tv|42P01|PGRST205/.test(error.message+error.code) ? 'Falta crear la tabla mis_listas_tv en el servidor (supabase/listas_tv.sql).' : 'No se ha podido guardar: '+error.message);
        await listasTvSync(); _aviso(`«${fila.nombre}» añadida: ${prueba.length} canales.`); tvMiosPintar(); _tvListasFila(document.getElementById('tv-listas')||document.createElement('div'));
      }catch(e){ err.textContent = e.message; }
      b.disabled = false; b.textContent = 'Añadir';
    }
    async function tvListaArchivo(inp){
      const f = inp.files && inp.files[0]; inp.value = ''; if(!f) return;
      if(f.size>8*1024*1024){ _aviso('El archivo es demasiado grande (máximo 8 MB).', true); return; }
      const id = 'a'+Date.now().toString(36), nombre = f.name.replace(/\.(m3u8?|txt)$/i,'').slice(0,60) || 'Mi lista', canales = tvM3u(await f.text(), id, nombre).map(_tvLigero);
      if(!canales.length){ _aviso('No encuentro canales en ese archivo.', true); return; }
      const l = auLeer('tvarch', []); l.push({id, nombre, canales:canales.slice(0,4000)}); auGuardar('tvarch', l);
      if(!auLeer('tvarch', []).some(x=>x.id===id)){ _aviso('No cabe en este aparato: prueba con una lista más pequeña o añádela por su dirección.', true); return; }
      _aviso(`«${nombre}»: ${canales.length} canales.`); tvMiosPintar();
    }
    async function tvListaQuitar(id){
      const l = tvListas().find(x=>x.id===id); if(!l || !(await _confirmar(`¿Quitar la lista «${l.nombre}»?`, {aceptar:'Quitar', peligro:true}))) return;
      if(l.arch) auGuardar('tvarch', auLeer('tvarch', []).filter(x=>x.id!==id));
      else { try{ await sb.from('mis_listas_tv').delete().eq('user_id', sesionActual.user.id).eq('id', id); }catch(e){} await listasTvSync(); }
      _tvListaC.delete(id); tvMiosPintar();
    }

    // ══ LA GUÍA: parrilla de todas las cadenas, con la línea de «ahora» ══
    const _TVG_FILTROS = [['todas','Todas'],['nac','Nacionales'],['noticias','Noticias'],['deportes','Deportes'],['peques','Infantiles'],['auto','Autonómicas'],['pluto','Pluto TV'],['plex','Plex'],['cine','Solo cine']];
    async function tvGuiaAbrir(){
      const c = document.getElementById('tvg'); if(c.dataset.ok && TVG.t0 && _tvAhora()-TVG.t0<4*3600){ _tvgAhoraLinea(); return; }
      c.dataset.ok = '1'; TVG.t0 = Math.floor(_tvAhora()/1800)*1800-1800; TVG.hasta = TVG.t0; TVG.datos = {};
      document.getElementById('tvg-filtros').innerHTML = _TVG_FILTROS.map(([k,n])=>`<button type="button" class="noche-chip${k===TVG.filtro ? ' activo' : ''}" aria-pressed="${k===TVG.filtro}" onclick="tvgFiltro('${k}')">${n}</button>`).join('');
      c.innerHTML = '<div class="tvg-espera">'+'<span class="au-hueco fila"></span>'.repeat(8)+'</div>';
      try{ await _tvgCargar(8); _tvgPintar(); requestAnimationFrame(()=>tvgIr(_tvAhora()-1200, true)); }
      catch(e){ delete c.dataset.ok; c.innerHTML = _tvFallo(e, 'tvGuiaAbrir()'); }
    }
    async function _tvgCargar(horas){
      if(TVG.cargando || TVG.hasta>=TVG.t0+42*3600) return false; TVG.cargando = true;
      try{ const desde = TVG.hasta, G = await tvFranja(desde, horas); for(const p in G){ const a = TVG.datos[p] = TVG.datos[p]||[], ya = new Set(a.map(e=>e[0])); G[p].forEach(e=>{ if(!ya.has(e[0])) a.push(e); }); a.sort((x,y)=>x[0]-y[0]); } TVG.hasta = desde+horas*3600; return true; }
      finally{ TVG.cargando = false; }
    }
    function _tvgCanales(l){
      const f = TVG.filtro, en = x=>x.p && TVG.datos[x.p]?.length;
      const orden = ['Generalistas','Informativos','Deportivos','Infantiles'], pri = new Map(_TV_PRINCIPALES.map((n,i)=>[n,i]));
      const v = new Set(); return l.filter(en).filter(x=>{ if(v.has(x.p)) return false; v.add(x.p); return ((f==='todas' || f==='cine') && !x.gratis) || (f==='pluto' && x.grupo==='Pluto TV') || (f==='plex' && x.grupo==='Plex') || (f==='nac' && x.grupo==='Generalistas') || (f==='noticias' && x.grupo==='Informativos') || (f==='deportes' && x.grupo==='Deportivos') || (f==='peques' && x.grupo==='Infantiles') || (f==='auto' && _TV_COM[x.grupo]); })
        .filter(x=>f!=='cine' || TVG.datos[x.p].some(e=>e[3]==='FILM' && e[1]>_tvAhora()))
        .sort((a,b)=>((pri.has(a.n) ? pri.get(a.n) : 99)-(pri.has(b.n) ? pri.get(b.n) : 99)) || ((orden.indexOf(a.grupo)+1||9)-(orden.indexOf(b.grupo)+1||9)) || a.ext-b.ext);
    }
    async function _tvgPintar(){
      const c = document.getElementById('tvg'), l = _tvgCanales(await tvEs()), px = TVG.px, ancho = (TVG.hasta-TVG.t0)/60*px; tvGrupo('tvg', l);
      if(!l.length){ c.innerHTML = '<p class="au-vacio tvg-vacio">No hay programas con este filtro.</p>'; return; }
      const horas = []; for(let t=TVG.t0; t<TVG.hasta; t+=1800) horas.push(`<span style="left:${(t-TVG.t0)/60*px}px">${_tvHora(t)}</span>`);
      c.innerHTML = `<div class="tvg-in" style="--ancho:${ancho}px"><div class="tvg-horas"><span class="tvg-esq"></span><div>${horas.join('')}</div></div>${l.map(x=>_tvgFila(x)).join('')}<i class="tvg-linea" id="tvg-linea" aria-hidden="true"></i></div>`;
      _tvgAhoraLinea(); TVG.bloques = [...c.querySelectorAll('.tvg-p')].map(el=>[el, parseFloat(el.style.left), parseFloat(el.style.width), 0]); _tvgPegar();
      if(!c._sc){ c._sc = 1; c.addEventListener('scroll', ()=>{ if(!TVG.raf) TVG.raf = requestAnimationFrame(_tvgPegar); if(c.scrollLeft+c.clientWidth > c.scrollWidth-500 && !TVG.cargando) _tvgCargar(6).then(si=>{ if(si){ const x = c.scrollLeft, y = c.scrollTop; _tvgPintar().then(()=>{ c.scrollLeft = x; c.scrollTop = y; }); } }).catch(()=>{}); }, {passive:true}); }
    }
    function _tvgFila(x){
      const px = TVG.px, ya = _tvAhora(), cine = TVG.filtro==='cine';
      const ps = TVG.datos[x.p].filter(e=>e[1]>TVG.t0 && e[0]<TVG.hasta).map((e,i)=>{
        const a = Math.max(e[0], TVG.t0), w = (Math.min(e[1], TVG.hasta)-a)/60*px, vivo = e[0]<=ya && e[1]>ya, fin = e[1]<=ya;
        return `<button type="button" class="tvg-p${vivo ? ' vivo' : ''}${fin ? ' fin' : ''}${e[3]==='FILM' ? ' cine' : ''}${cine && e[3]!=='FILM' ? ' apaga' : ''}" style="left:${(a-TVG.t0)/60*px}px;width:${Math.max(4, w-3)}px" onclick="tvgPrograma(this,'${_escHtml(x.id)}',${e[0]})"><b>${_escHtml(e[2])}</b><small>${_tvHora(e[0])}${_TV_GEN[e[3]] ? ' · '+_TV_GEN[e[3]] : ''}</small>${vivo ? `<i class="tvg-pg" style="width:${(_tvProg(e)*100).toFixed(1)}%"></i>` : ''}</button>`;
      }).join('');
      return `<div class="tvg-fila" data-tv="${_escHtml(x.id)}"><button type="button" class="tvg-canal" onclick="tvVer('${_escHtml(x.id)}','tvg')" aria-label="Ver ${_escHtml(x.n)}">${tvLogo(x,'mini')}${x.ext ? '<small>web</small>' : ''}</button><div class="tvg-ps">${ps}</div></div>`;
    }
    // Lo que ya ha empezado deja su título a la vista, pegado al borde de los logos
    function _tvgPegar(){
      TVG.raf = 0; const x = document.getElementById('tvg')?.scrollLeft || 0;
      for(const b of TVG.bloques || []){ const d = x>b[1] && x<b[1]+b[2]-56 ? Math.round(x-b[1]) : 0; if(d!==b[3]){ b[3] = d; b[0].style.paddingLeft = d ? (d+10)+'px' : ''; } }
    }
    function _tvgAhoraLinea(){ const l = document.getElementById('tvg-linea'); if(l) l.style.left = `calc(var(--tvg-canal) + ${(_tvAhora()-TVG.t0)/60*TVG.px}px)`; }
    setInterval(()=>{ if(document.getElementById('p-tv-guia')?.classList.contains('activa')) _tvgAhoraLinea(); }, 30000);
    async function tvgIr(t, seco){
      const c = document.getElementById('tvg'); if(!c) return; while(t+3*3600>TVG.hasta && TVG.hasta<TVG.t0+42*3600){ if(!(await _tvgCargar(6).catch(()=>false))) break; await _tvgPintar(); }
      c.scrollTo({left:Math.max(0, (t-TVG.t0)/60*TVG.px - 8), behavior:seco ? 'instant' : 'smooth'});
    }
    function tvgSalto(k){ const d = new Date(); if(k==='noche'){ d.setHours(21,0,0,0); if(d.getTime()/1000<_tvAhora()-3600) d.setDate(d.getDate()+1); } if(k==='manana'){ d.setDate(d.getDate()+1); d.setHours(8,0,0,0); } tvgIr(k==='ahora' ? _tvAhora()-1200 : d.getTime()/1000); }
    function tvgFiltro(k){ TVG.filtro = k; document.querySelectorAll('#tvg-filtros .noche-chip').forEach((b,i)=>{ const si = _TVG_FILTROS[i][0]===k; b.classList.toggle('activo', si); b.setAttribute('aria-pressed', si); }); const c = document.getElementById('tvg'), x = c.scrollLeft; _tvgPintar().then(()=>{ c.scrollLeft = x; c.scrollTop = 0; }); }
    // Detalle de un programa: se abre justo debajo de su fila, sin mover lo que estás viendo
    async function tvgPrograma(b, id, hi){
      const fila = b.closest('.tvg-fila'), x = _tvReg.get(id), ya = document.querySelector('.tvg-det'), mismo = ya && ya.dataset.k===id+hi;
      document.querySelectorAll('.tvg-p.sel').forEach(y=>y.classList.remove('sel')); if(ya) ya.remove(); if(mismo || !x) return;
      b.classList.add('sel'); const e = TVG.datos[x.p].find(y=>y[0]===hi), vivo = e[0]<=_tvAhora() && e[1]>_tvAhora(), d = new Date(e[0]*1000);
      const det = document.createElement('div'); det.className = 'tvg-det'; det.dataset.k = id+hi;
      det.innerHTML = `<div class="tvg-det-c"><span class="tv-car">${_tvCarImg(e[4])}</span><div class="tvg-det-t"><small>${_escHtml(x.n)} · ${d.toDateString()===new Date().toDateString() ? 'Hoy' : _escHtml(d.toLocaleDateString('es-ES',{weekday:'long'}))} ${_tvHora(e[0])}–${_tvHora(e[1])}${_TV_GEN[e[3]] ? ' · '+_TV_GEN[e[3]] : ''}</small><h3>${_escHtml(e[2])}</h3><p class="tvg-sin">Cargando…</p><div class="pa-acc">${vivo ? `<button type="button" class="cta-btn" onclick="tvVer('${_escHtml(id)}','tvg')">${x.ext ? 'Ver en su web' : 'Ver ahora'}</button>` : e[1]>_tvAhora() ? `<button type="button" class="cta-btn" onclick="tvRecordar('${_escHtml(id)}',${e[0]},${e[1]},this.closest('.tvg-det').querySelector('h3').textContent)">Recordármelo</button>` : ''}<span class="tvg-cine"></span><button type="button" class="cta-btn cta-sec" onclick="this.closest('.tvg-det').remove();document.querySelectorAll('.tvg-p.sel').forEach(y=>y.classList.remove('sel'))">Cerrar</button></div></div></div>`;
      fila.after(det);
      const dia = await tvDiaCanal(x.p).catch(()=>[]), y = dia.find(z=>z[0]===hi), sin = det.querySelector('.tvg-sin'); if(sin) sin.textContent = y?.[5] || '';
      if(e[3]==='FILM'){ const m = await _tvTmdb(_tvLimpiaTit(e[2])); const s = det.querySelector('.tvg-cine'); if(m && s){ window._tvgPeli = m; const n = typeof _notaRapida==='function' ? _notaRapida(m) : null; s.outerHTML = `<button type="button" class="cta-btn cta-sec" onclick="abrirDetalle(window._tvgPeli)">Ficha en CineMood${n!=null ? ' · te gustaría un '+_notaFmt(n) : ''}</button>`; } }
    }

    // ══ VISTA PREVIA: un solo vídeo sin sonido que se mueve a donde haga falta (dial, globo, zapping) ══
    function _tvPrevVideo(){ if(TVP.v) return TVP.v; const v = TVP.v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline',''); v.setAttribute('muted',''); v.className = 'tv-prev'; v.addEventListener('playing', ()=>v.classList.add('on')); return v; }
    async function _tvPrevPoner(x, caja, de){
      if(!x || x.ext || (!x.u && !x.x) || TVV.abierto) return; const v = _tvPrevVideo(); _tvPrevSoltar(); TVP.de = de; TVP.id = x.id; v.classList.remove('on');
      if(x.x){ caja.innerHTML = `<iframe class="tv-prev on" src="${_escHtml(_tvEmbed(x.x, true))}" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" tabindex="-1" title="${_escHtml(x.n)}"></iframe>`; return; }
      caja.replaceChildren(v);
      await _tvHlsEn(v, x.u, h=>{ TVP.hls = h; }, ()=>TVP.id===x.id);
      if(TVP.id===x.id) v.play().catch(()=>{});
    }
    function _tvPrevSoltar(){ if(TVP.hls){ try{ TVP.hls.destroy(); }catch(e){} TVP.hls = null; } const v = TVP.v; if(v && v.getAttribute('src')){ v.pause(); v.removeAttribute('src'); v.load(); } document.querySelectorAll('iframe.tv-prev').forEach(f=>f.remove()); }
    function _tvPrevQuitar(de){ if(de && TVP.de!==de) return; _tvPrevSoltar(); TVP.v?.remove(); TVP.de = TVP.id = ''; }
    document.addEventListener('visibilitychange', ()=>{ if(document.hidden){ _tvPrevQuitar(); } });
    // HLS: nativo en Safari (iPhone); en el resto, hls.js (la misma versión que el visor de CineMood).
    // Si el HLS nativo de otro navegador (Chrome ya lo trae) no puede con un canal, se prueba con hls.js.
    const _tvWebkit = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|OPR|Firefox/.test(navigator.userAgent));
    async function _tvHlsEn(v, u, alHls, sigue, alError){
      if(/^https:\/\/jmp2\.uk\/plex-/.test(u)){ u = await _tvDirecto(u); if(!sigue()) return; }
      const conHls = async (y)=>{
        const ok = await _cargarLibStream('https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js', ()=>!!(window.Hls && window.Hls.isSupported));
        if(!sigue()) return true;
        if(!ok || !window.Hls.isSupported()){ if(y) return false; v.src = u; return true; }
        const h = new window.Hls({enableWorker:true, lowLatencyMode:false, backBufferLength:30, capLevelToPlayerSize:true}); alHls(h);
        h.on(window.Hls.Events.ERROR, (_, d)=>{ if(d.fatal){ if(d.type===window.Hls.ErrorTypes.MEDIA_ERROR) h.recoverMediaError(); else alError && alError(d); } });
        h.loadSource(u); h.attachMedia(v); if(y) v.play().catch(()=>{}); return true;
      };
      if(v.canPlayType('application/vnd.apple.mpegurl')){
        v.src = u;
        if(!_tvWebkit) v.addEventListener('error', async e=>{ if(v.getAttribute('src')!==u || !sigue()) return; e.stopImmediatePropagation(); v.removeAttribute('src'); v.load(); if(!(await conHls(true))) alError && alError({}); }, {once:true, capture:true});
        return;
      }
      await conHls(false);
    }
    // Plex: la redirección pública no deja leerse desde la web; la función da la dirección final
    const _tvDirC = new Map();
    async function _tvDirecto(u){
      const c = _tvDirC.get(u); if(c && Date.now()-c.t<20*60e3) return c.u;
      try{ const f = (await _tvPedir({directo:u})).u; if(/^https:/.test(f||'')){ _tvDirC.set(u, {t:Date.now(), u:f}); return f; } }catch(e){}
      return u;
    }
    // YouTube, Twitch y Dailymotion: su propio reproductor dentro de la app
    function _tvEmbed(x, mudo){
      const [t, id] = [x.slice(0,2), x.slice(3)], m = mudo ? 1 : 0, host = location.hostname || 'cinemood.es';
      if(t==='yc') return `https://www.youtube-nocookie.com/embed/live_stream?channel=${encodeURIComponent(id)}&autoplay=1&mute=${m}&playsinline=1&modestbranding=1&rel=0`;
      if(t==='yv') return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&mute=${m}&playsinline=1&modestbranding=1&rel=0`;
      if(t==='tw') return `https://player.twitch.tv/?channel=${encodeURIComponent(id)}&parent=${encodeURIComponent(host)}&autoplay=true&muted=${!!m}`;
      if(t==='dm') return `https://geo.dailymotion.com/player.html?video=${encodeURIComponent(id)}&mute=${!!m}`;
      return '';
    }

    // ══ EL REPRODUCTOR ═══════════════════════════════════════════════════
    function _tvvCrear(){
      if(TVV.el) return TVV.el;
      const el = TVV.el = document.createElement('div'); el.id = 'tv-ver'; el.className = 'tvv'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Reproductor de TVMood');
      el.innerHTML = `<div class="tvv-escena"><video class="tvv-video" playsinline webkit-playsinline x-webkit-airplay="allow" preload="auto"></video><div class="tvv-marco"></div></div>
        <div class="tvv-toque" aria-hidden="true"></div>
        <div class="tvv-osd" aria-live="polite"></div>
        <div class="tvv-carga" aria-hidden="true"><i></i></div>
        <div class="tvv-aviso" hidden></div>
        <div class="tvv-ui">
          <div class="tvv-arriba"><button type="button" class="au-ico" onclick="tvCerrar()" aria-label="Cerrar">${_auIco('abajo')}</button><div class="tvv-canal"></div><button type="button" class="au-ico tvv-air" hidden aria-label="AirPlay" onclick="TVV.video.webkitShowPlaybackTargetPicker&&TVV.video.webkitShowPlaybackTargetPicker()">${_auIco('airplay')}</button><button type="button" class="au-ico tvv-pip" hidden aria-label="Imagen dentro de imagen" onclick="tvPip()">${_auIco('pip')}</button><button type="button" class="au-ico tvv-fav" aria-label="En mis canales" onclick="TVV.item&&tvFav(TVV.item.id)">${_auIco('corazon')}</button></div>
          <div class="tvv-centro"><button type="button" class="au-ico tvv-cambio" aria-label="Canal anterior" onclick="tvCambiar(-1)">${_auIco('arriba')}</button><button type="button" class="au-ico tvv-pp" aria-label="Pausar" onclick="tvPausa()">${_auIco('pausa')}</button><button type="button" class="au-ico tvv-cambio abajo" aria-label="Canal siguiente" onclick="tvCambiar(1)">${_auIco('abajo')}</button></div>
          <div class="tvv-abajo"><div class="tvv-prog"></div><div class="tvv-bot"><button type="button" class="au-ico tvv-vol" aria-label="Quitar el sonido" onclick="tvMudo()">${_auIco('vol')}</button><button type="button" class="tvv-canales-b" onclick="tvCanales()">${_auIco('lista')}<span>Canales</span></button><button type="button" class="au-ico" aria-label="Pantalla completa" onclick="tvGrande()">${_auIco('grande')}</button></div><div class="tvv-tira" hidden></div></div>
        </div>`;
      document.body.appendChild(el);
      const v = TVV.video = el.querySelector('video');
      v.addEventListener('playing', ()=>{ el.classList.remove('cargando','error'); el.querySelector('.tvv-aviso').hidden = true; clearTimeout(TVV.vigia); _tvvPP(); });
      v.addEventListener('waiting', ()=>el.classList.add('cargando')); v.addEventListener('pause', _tvvPP); v.addEventListener('play', _tvvPP);
      v.addEventListener('error', ()=>{ if(v.getAttribute('src') && TVV.item && !TVV.iframe) _tvvFallo(); });
      if(window.WebKitPlaybackTargetAvailabilityEvent) v.addEventListener('webkitplaybacktargetavailabilitychanged', e=>{ el.querySelector('.tvv-air').hidden = e.availability!=='available'; });
      el.querySelector('.tvv-pip').hidden = !(document.pictureInPictureEnabled || v.webkitSupportsPresentationMode?.('picture-in-picture'));
      // Toques: uno enseña u oculta los mandos; deslizar arriba o abajo cambia de canal
      const t = el.querySelector('.tvv-toque'); let y0 = 0, x0 = 0, t0 = 0;
      t.addEventListener('pointerdown', e=>{ y0 = e.clientY; x0 = e.clientX; t0 = e.timeStamp; });
      t.addEventListener('pointerup', e=>{ const dy = e.clientY-y0, dx = e.clientX-x0; if(Math.abs(dy)>60 && Math.abs(dy)>Math.abs(dx)*1.4 && e.timeStamp-t0<700) tvCambiar(dy<0 ? 1 : -1); else if(Math.abs(dy)<10 && Math.abs(dx)<10) _tvvUI(!el.classList.contains('ui')); });
      el.addEventListener('keydown', e=>{ const k = {ArrowUp:()=>tvCambiar(-1), ArrowDown:()=>tvCambiar(1), Escape:tvCerrar, ' ':tvPausa, m:tvMudo, f:tvGrande}[e.key]; if(k && !e.target.closest('input')){ e.preventDefault(); k(); _tvvUI(true); } });
      el.tabIndex = -1; return el;
    }
    { const antes = _navCapaAbierta; window._navCapaAbierta = _navCapaAbierta = function(){ const el = document.getElementById('tv-ver'); return el && el.classList.contains('activo') ? {el, cerrar:tvCerrar} : antes(); }; }
    function tvVer(id, grupo){
      const x = _tvReg.get(id); if(!x) return; const el = _tvvCrear(), L = (grupo && window._tvGrupos?.[grupo]) || [x];
      TVV.lista = L.filter(y=>!y.ext || y.id===id); TVV.i = Math.max(0, TVV.lista.findIndex(y=>y.id===id));
      if(typeof AU!=='undefined' && AU.item && AU.estado!=='pausa') auPausar(); tvZapParar(); _tvPrevQuitar();
      if(!TVV.abierto){ TVV.abierto = true; el.classList.add('activo'); document.body.classList.add('en-tvv'); el.focus({preventScroll:true}); }
      _tvvPoner(x);
    }
    function _tvvSoltar(){
      clearTimeout(TVV.vigia); if(TVV.hls){ try{ TVV.hls.destroy(); }catch(e){} TVV.hls = null; }
      const v = TVV.video; if(v && v.getAttribute('src')){ v.pause(); v.removeAttribute('src'); v.load(); }
      TVV.el.querySelector('.tvv-marco').innerHTML = ''; TVV.iframe = false; TVV.el.classList.remove('marco');
    }
    function _tvvPoner(x){
      const n = ++TVV.turno, el = TVV.el; TVV.item = x; _tvvSoltar(); el.classList.add('cargando'); el.classList.remove('error'); el.querySelector('.tvv-aviso').hidden = true;
      _tvvCabecera(x); _tvvOsd(x); _tvvUI(true); _tvReciente(x); _tvvGuia(); el.querySelector('.tvv-tira').hidden = true;
      if(x.ext){ el.classList.remove('cargando'); _tvvAviso(`<b>${_escHtml(x.n)}</b> no deja verse fuera de su web.`, [['Abrir su web', `window.open(${_escHtml(JSON.stringify(x.w))},'_blank','noopener')`], ...(TVV.lista.length>1 ? [['Siguiente canal','tvCambiar(1)']] : [])]); return; }
      if(x.http && location.protocol==='https:'){ el.classList.remove('cargando'); _tvvAviso('Este canal emite sin cifrar (http) y el navegador no deja verlo dentro de una web segura. En la app de CineMood para la tele sí se ve.', [['Abrir en VLC', `location.href='vlc-x-callback://x-callback-url/stream?url='+encodeURIComponent(${_escHtml(JSON.stringify(x.u))})`], ['Siguiente canal','tvCambiar(1)']]); return; }
      if(x.x){ TVV.iframe = true; el.classList.add('marco'); el.classList.remove('cargando'); el.querySelector('.tvv-marco').innerHTML = `<iframe src="${_escHtml(_tvEmbed(x.x, false))}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="${_escHtml(x.n)}"></iframe>`; _tvvSesion(x); return; }
      const v = TVV.video; v.muted = !!tvAjuste('mudo', false);
      _tvHlsEn(v, x.u, h=>{ TVV.hls = h; }, ()=>n===TVV.turno, ()=>{ if(n===TVV.turno) _tvvFallo(); }).then(()=>{ if(n!==TVV.turno) return; v.play().catch(e=>{ if(e.name==='NotAllowedError'){ v.muted = true; v.play().catch(()=>{}); _aviso('Sin sonido: toca el altavoz para oírlo.'); } }); });
      _tvvSesion(x);
      TVV.vigia = setTimeout(()=>{ if(n===TVV.turno && !(v.currentTime>0.3)) _tvvFallo(); }, 13000);
    }
    function _tvvFallo(){
      const x = TVV.item; if(!x || TVV.el.classList.contains('error')) return; clearTimeout(TVV.vigia); TVV.el.classList.add('error'); TVV.el.classList.remove('cargando');
      _tvvAviso(x.nc && !_tvWebkit ? `<b>${_escHtml(x.n)}</b> solo se ve en Safari (iPhone, iPad o Mac) y en la app de la tele.` : x.geo ? `<b>${_escHtml(x.n)}</b> no responde. Puede que solo se vea desde su país.` : `<b>${_escHtml(x.n)}</b> no responde ahora mismo.`,
        [...(TVV.lista.length>1 ? [['Siguiente canal','tvCambiar(1)']] : []), ['Reintentar','_tvvPoner(TVV.item)'], ...(x.w ? [['Su web', `window.open(${_escHtml(JSON.stringify(x.w))},'_blank','noopener')`]] : [])]);
    }
    function _tvvAviso(html, botones){ const a = TVV.el.querySelector('.tvv-aviso'); a.innerHTML = `<p>${html}</p><div>${botones.map(([t,f],i)=>`<button type="button" class="${i ? 'cta-btn cta-sec' : 'cta-btn'}" onclick="${f}">${t}</button>`).join('')}</div>`; a.hidden = false; }
    function _tvvCabecera(x){
      const f = tvEsFav(x.id), b = TVV.el.querySelector('.tvv-fav'); b.classList.toggle('on', f); b.setAttribute('aria-pressed', f); b.dataset.tvfav = x.id;
      TVV.el.querySelector('.tvv-canal').innerHTML = `${tvLogo(x,'mini')}<span><b>${_escHtml(x.n)}</b><small>${_escHtml(x.g||'')}</small></span>`;
      TVV.el.querySelector('.tvv-cambio').disabled = TVV.el.querySelector('.tvv-cambio.abajo').disabled = TVV.lista.length<2;
    }
    // Como en la tele de verdad: al cambiar, el número y el nombre arriba a la izquierda unos segundos
    function _tvvOsd(x){ const o = TVV.el.querySelector('.tvv-osd'); o.innerHTML = `<b>${TVV.i+1}</b><span>${_escHtml(x.n)}</span>`; o.classList.remove('on'); void o.offsetWidth; o.classList.add('on'); clearTimeout(o._t); o._t = setTimeout(()=>o.classList.remove('on'), 2600); }
    function _tvvUI(si){ const el = TVV.el; el.classList.toggle('ui', si); clearTimeout(TVV.uiT); if(si) TVV.uiT = setTimeout(()=>{ if(!el.querySelector('.tvv-tira:not([hidden])') && !TVV.video.paused) el.classList.remove('ui'); }, 4200); }
    function _tvvPP(){ const p = TVV.video.paused, b = TVV.el.querySelector('.tvv-pp'); b.innerHTML = _auIco(p ? 'play' : 'pausa'); b.setAttribute('aria-label', p ? 'Seguir' : 'Pausar'); const m = TVV.el.querySelector('.tvv-vol'); m.innerHTML = _auIco(TVV.video.muted ? 'mudo' : 'vol'); m.setAttribute('aria-label', TVV.video.muted ? 'Poner el sonido' : 'Quitar el sonido'); }
    async function _tvvGuia(){
      clearTimeout(TVV.guiaT); const x = TVV.item, el = TVV.el.querySelector('.tvv-prog'); if(!x) return; el.innerHTML = '';
      const ev = x.p && x.p.startsWith('x:') ? window._tvXG?.[x.p] : await tvGuiaDe(x).catch(()=>null); if(TVV.item!==x) return;
      const ya = _tvYa(ev); if(ya){ const sig = ev[ev.indexOf(ya)+1];
        el.innerHTML = `<small><i class="tv-vivo-p"></i>${_tvHora(ya[0])} – ${_tvHora(ya[1])}${_TV_GEN[ya[3]] ? ' · '+_TV_GEN[ya[3]] : ''}</small><b>${_escHtml(ya[2])}</b><i class="au-pg"><i style="width:${(_tvProg(ya)*100).toFixed(1)}%"></i></i>${sig ? `<small class="tvv-luego">Luego, ${_tvHora(sig[0])}: ${_escHtml(sig[2])}</small>` : ''}`;
        if('mediaSession' in navigator) try{ navigator.mediaSession.metadata = new MediaMetadata({title:ya[2], artist:x.n, album:'TVMood', artwork:[ya[4], x.l].filter(u=>/^https:/.test(u||'')).map(src=>({src}))}); }catch(e){}
      }
      TVV.guiaT = setTimeout(_tvvGuia, 30000);
    }
    function _tvvSesion(x){
      if(!('mediaSession' in navigator)) return;
      try{ navigator.mediaSession.metadata = new MediaMetadata({title:x.n, artist:x.g||'', album:'TVMood', artwork:/^https:/.test(x.l||'') ? [{src:x.l}] : []});
        navigator.mediaSession.setActionHandler('nexttrack', ()=>tvCambiar(1)); navigator.mediaSession.setActionHandler('previoustrack', ()=>tvCambiar(-1)); }catch(e){}
    }
    function tvCambiar(d){ const L = TVV.lista; if(L.length<2) return; TVV.i = (TVV.i+d+L.length)%L.length; _tvvPoner(L[TVV.i]); try{ navigator.vibrate && navigator.vibrate(8); }catch(e){} }
    function tvPausa(){ const v = TVV.video; if(TVV.iframe) return; if(v.paused){ if(TVV.hls) try{ TVV.hls.startLoad(-1); }catch(e){} v.play().catch(()=>{}); } else v.pause(); _tvvUI(true); }
    function tvMudo(){ const v = TVV.video; v.muted = !v.muted; tvAjustar('mudo', v.muted); _tvvPP(); _tvvUI(true); }
    function tvGrande(){ const v = TVV.video, el = TVV.el; if(TVV.iframe || !v.webkitEnterFullscreen || el.requestFullscreen){ if(document.fullscreenElement) document.exitFullscreen().catch(()=>{}); else (el.requestFullscreen ? el.requestFullscreen() : Promise.reject()).catch(()=>{ try{ v.webkitEnterFullscreen(); }catch(e){} }); return; } try{ v.webkitEnterFullscreen(); }catch(e){} }
    async function tvPip(){ const v = TVV.video; try{ if(document.pictureInPictureElement) await document.exitPictureInPicture(); else if(v.requestPictureInPicture) await v.requestPictureInPicture(); else v.webkitSetPresentationMode(v.webkitPresentationMode==='picture-in-picture' ? 'inline' : 'picture-in-picture'); }catch(e){ _aviso('No se ha podido poner en una ventanita.', true); } }
    // La tira de canales: los del mismo grupo, con lo que echan ahora
    async function tvCanales(){
      const t = TVV.el.querySelector('.tvv-tira'); if(!t.hidden){ t.hidden = true; _tvvUI(true); return; }
      const G = await tvAhoraGuia().catch(()=>({})); t.hidden = false; clearTimeout(TVV.uiT);
      t.innerHTML = TVV.lista.map((x,i)=>{ const e = x.p ? _tvYa(G[x.p]) : null; return `<button type="button" class="${i===TVV.i ? 'on' : ''}" onclick="TVV.i=${i};_tvvPoner(TVV.lista[${i}])">${tvLogo(x,'mini')}<span><b>${_escHtml(x.n)}</b><small>${_escHtml(e ? e[2] : x.g||'')}</small></span></button>`; }).join('');
      t.children[TVV.i]?.scrollIntoView({inline:'center', block:'nearest'});
    }
    function tvCerrar(){
      if(!TVV.abierto) return; TVV.abierto = false; ++TVV.turno; _tvvSoltar(); clearTimeout(TVV.guiaT); TVV.el.classList.remove('activo','ui','cargando','error'); document.body.classList.remove('en-tvv');
      if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
      _tvPintarMios(); const id = document.querySelector('.pantalla.activa')?.id; if(id==='p-tv-zap') tvZapAbrir(); if(id==='p-tv-mundo' && _tvM.ult) _tvMundoPrevia();
    }

    // ══ ZAPPING: a pantalla completa, deslizando hacia arriba como con el mando ══
    function tvZapIr(){ irA('p-tv-zap'); tvZapAbrir(); }
    async function tvZapAbrir(){
      const c = document.getElementById('zap-l'), n = ++ZAP.n;
      if(ZAP.l.length){ ZAP.i = -1; _zapPoner(Math.max(0, Math.round(c.scrollTop/(c.clientHeight||1)))); return; }
      c.innerHTML = '<div class="zap"><span class="au-hueco cata-h"></span></div>';
      try{
        const [es, G] = await Promise.all([tvEs(), tvAhoraGuia().catch(()=>({}))]), fav = auLeer('tvfav', []).filter(x=>!x.ext && (x.u || x.x)), v = new Set();
        const conProg = es.filter(x=>!x.ext && x.u && x.p && _tvYa(G[x.p])), pri = _tvPrincipales(es).filter(x=>!x.ext && x.u);
        const L = [...fav, ...pri, ...conProg.sort(()=>Math.random()-.5)].filter(x=>!v.has(x.id) && v.add(x.id)).slice(0,45); if(n!==ZAP.n) return;
        ZAP.l = tvGrupo('zap', L); ZAP.i = -1; ZAP.G = G;
        c.innerHTML = L.map((x,i)=>{ const e = x.p ? _tvYa(G[x.p]) : null, f = tvEsFav(x.id); return `<section class="zap" data-i="${i}">${e?.[4] ? `<i class="cata-bg" style="background-image:url('${_escHtml(e[4]).replace(/'/g,'%27')}')"></i>` : ''}<div class="zap-pantalla" onclick="tvVer('${_escHtml(x.id)}','zap')"><span class="zap-v"></span>${tvLogo(x,'zap-logo')}<em class="tv-vivo">EN DIRECTO</em></div><div class="zap-t"><small><b class="zap-num">${i+1}</b>${_escHtml(x.n)}</small><h2>${_escHtml(e ? e[2] : x.g||'')}</h2>${e ? `<p>${_tvHora(e[0])}–${_tvHora(e[1])} · ${_tvQueda(e)}</p><i class="au-pg"><i style="width:${(_tvProg(e)*100).toFixed(0)}%"></i></i>` : ''}</div><div class="cata-b"><button type="button" class="au-ico" aria-label="Salir del zapping" onclick="auAtras()">${_auIco('x')}</button><button type="button" class="dial-play" onclick="tvVer('${_escHtml(x.id)}','zap')">${_auIco('play')}Verlo</button><button type="button" class="au-ico au-fav${f ? ' on' : ''}" data-tvfav="${_escHtml(x.id)}" aria-pressed="${f}" aria-label="En mis canales" onclick="tvFav('${_escHtml(x.id)}')">${_auIco('corazon')}</button></div>${i===0 ? '<p class="zap-pista">Desliza hacia arriba</p>' : ''}</section>`; }).join('');
        c.scrollTop = 0; if(document.getElementById('p-tv-zap').classList.contains('activa')) _zapPoner(0);
      }catch(e){ if(n===ZAP.n) c.innerHTML = `<div class="zap">${_tvFallo(e, 'tvZapAbrir()')}</div>`; }
    }
    function _zapPoner(i){
      const x = ZAP.l[i]; if(!x || i===ZAP.i) return; ZAP.i = i; document.querySelectorAll('.zap').forEach((s,k)=>s.classList.toggle('act', k===i));
      const caja = document.querySelector(`.zap[data-i="${i}"] .zap-v`); if(!caja) return;
      if(!tvAjuste('previa', true)){ return; }
      _tvPrevPoner(x, caja, 'zap').then(()=>{ if(tvAjuste('sonido', false) && TVP.v && TVP.id===x.id){ TVP.v.muted = false; TVP.v.play().catch(()=>{ TVP.v.muted = true; TVP.v.play().catch(()=>{}); }); } });
    }
    function tvZapParar(){ ZAP.i = -1; _tvPrevQuitar('zap'); if(TVP.v) TVP.v.muted = true; }
    { const c = document.getElementById('zap-l'); if(c){ let t = 0; c.addEventListener('scroll', ()=>{ clearTimeout(t); t = setTimeout(()=>{ if(ZAP.l.length && document.getElementById('p-tv-zap').classList.contains('activa')){ const i = Math.round(c.scrollTop/c.clientHeight); if(i!==ZAP.i) try{ navigator.vibrate && navigator.vibrate(6); }catch(e){} _zapPoner(i); } }, 140); }, {passive:true}); } }

    // ══ EL GLOBO DE LA TELE: un punto por país (y por comunidad en España); donde paras, se enciende la tele ══
    let _tvPuntosP = null;
    function _tvPuntos(){
      return _tvPuntosP || (_tvPuntosP = Promise.all([tvMundo(), tvEs()]).then(([M, es])=>{
        const P = [], cuenta = {}; M.l.forEach(x=>{ cuenta[x.pais] = (cuenta[x.pais]||0)+1; });
        for(const c in M.paises) if(cuenta[c] && c!=='ES') P.push({k:'p:'+c, la:M.paises[c][0], lo:M.paises[c][1], n:cuenta[c]});
        P.push({k:'p:ES', la:40.2, lo:-3.6, n:es.filter(x=>_TV_NACIONAL[x.grupo]).length});
        for(const g in _TV_COM){ const n = es.filter(x=>x.grupo===g).length; if(n) P.push({k:'c:'+g, la:_TV_COM[g][0], lo:_TV_COM[g][1], n}); }
        const n = P.length, D = {n, P:new Float32Array(n*3), N:new Uint16Array(n), G:new Float32Array(n*2), K:P.map(p=>p.k)};
        P.forEach((p,i)=>{ const a = p.la*Math.PI/180, b = p.lo*Math.PI/180; D.P.set([Math.cos(a)*Math.cos(b), Math.cos(a)*Math.sin(b), Math.sin(a)], i*3); D.G[i*2] = p.la; D.G[i*2+1] = p.lo; D.N[i] = Math.min(65000, p.n*3); });
        return D;
      }).catch(e=>{ _tvPuntosP = null; throw e; }));
    }
    const GLOBO_AZUL = {halo:['rgba(70,150,255,.34)','rgba(60,140,255,.10)','rgba(59,157,255,0)'], pts:['rgba(110,180,255,.85)','rgba(150,205,255,1)','rgba(120,130,200,.55)','rgba(170,180,245,.8)'], brillo:['rgba(70,150,255,.14)','rgba(140,130,255,.09)']};
    // El globo de RadioMood (js/radiomundo.js) se carga al entrar; la versión de la tele se monta encima
    let GloboTV = null;
    async function _globoTV(){
      if(GloboTV) return GloboTV; if(typeof Globo==='undefined') await cargarModulo('radiomundo');
      GloboTV = class extends Globo {
        constructor(cv, op){ super(cv, {pal:GLOBO_AZUL, ...op}); }
        async empezar(){ if(this.vivo) return; this.vivo = true; const [M, D] = await Promise.all([_mundoDatos(), _tvPuntos()]); this.D = {...D, tierra:M.tierra}; this.sol = _solAhora(); this.medir(); this.pedir(); }
        clave(p){ const D = this.D; for(let i=0;i<D.n;i++) if(D.G[i*2]===p.la && D.G[i*2+1]===p.lo) return D.K[i]; return ''; }
      };
      return GloboTV;
    }
    function _tvMundoTocado(){ _tvM.mano = true; document.getElementById('p-tv-mundo').classList.add('tocado'); }
    async function tvMundoAbrir(){
      if(!_tvM.g){ try{ _tvM.g = new (await _globoTV())(document.getElementById('tvm-cv'), {z:1, r:.47, alParar:_tvMundoLugar, alTocar:_tvMundoTocado}); }catch(e){ document.getElementById('tvm-lista').innerHTML = _tvFallo(e, 'tvMundoAbrir()'); return; } }
      const primera = !_tvM.g.D;
      try{ await _tvM.g.empezar(); }catch(e){ document.getElementById('tvm-lista').innerHTML = _tvFallo(e, '_tvM.g.vivo=false;tvMundoAbrir()'); return; }
      if(primera){ _tvM.g.la = .3; _tvM.g.lo = -1; _tvM.g.a(40.2, -3.6, 1500); } else if(_tvM.ult) _tvMundoPrevia();
    }
    function _tvMundoParar(){ if(_tvM.g) _tvM.g.parar(); _tvPrevQuitar('mundo'); }
    function tvMundoAzar(){ if(!_tvM.g) return; _tvMundoTocado(); _tvM.g.azar(); }
    async function _tvMundoLugar(p){
      const n = ++_tvM.n, t = document.getElementById('tvm-sitio'), s = document.getElementById('tvm-sub'), l = document.getElementById('tvm-lista');
      if(!p){ t.textContent = 'Mar abierto'; s.textContent = 'Aquí no hay ninguna tele. Sigue girando.'; l.innerHTML = ''; _tvPrevQuitar('mundo'); return; }
      const k = _tvM.g.clave(p); let L = [], nombre = '';
      try{
        if(k.startsWith('c:')){ const g = k.slice(2); L = (await tvEs()).filter(x=>x.grupo===g).sort((a,b)=>a.ext-b.ext); nombre = _comNombre(g); }
        else if(k==='p:ES'){ L = (await tvEs()).filter(x=>_TV_NACIONAL[x.grupo] && x.grupo!=='Streaming').sort((a,b)=>a.ext-b.ext); nombre = 'España'; }
        else { const c = k.slice(2); L = (await tvMundo()).l.filter(x=>x.pais===c).sort((a,b)=>(b.a24-a.a24) || ((b.k&_tvBit('general'))?1:0)-((a.k&_tvBit('general'))?1:0)); nombre = `${_tvBandera(c)} ${_paisNombre(c)}`; }
      }catch(e){ if(n===_tvM.n) l.innerHTML = _tvFallo(e, 'tvMundoAbrir()'); return; }
      if(n!==_tvM.n) return; _tvM.L = L; t.textContent = nombre; s.textContent = `${L.length} ${L.length===1 ? 'canal' : 'canales'}`;
      tvGrupo('tvm', L); const G = k.startsWith('c:') || k==='p:ES' ? await tvAhoraGuia().catch(()=>({})) : {}; if(n!==_tvM.n) return;
      l.innerHTML = L.slice(0,80).map(x=>tvFila(x, 'tvm', x.p ? _tvYa(G[x.p]) : null)).join('') || '<p class="au-vacio">Aquí no hay canales que se puedan ver.</p>';
      _tvM.ult = k; _tvMundoPrevia();
    }
    // Donde paras, se enciende la tele: el primer canal que responda, sin sonido, en la pantallita
    function _tvMundoPrevia(){
      const caja = document.getElementById('tvm-prev'), L = _tvM.L.filter(x=>!x.ext && (x.u || x.x)), n = _tvM.n; if(!caja) return;
      caja.hidden = !L.length || !_tvConPrevia(); if(caja.hidden) return; const prueba = i=>{ const x = L[i]; if(!x || n!==_tvM.n || i>3) { if(i>3) caja.hidden = true; return; }
        caja.dataset.tv = x.id; caja.querySelector('b').textContent = x.n; _tvPrevPoner(x, caja.querySelector('.tvm-prev-v'), 'mundo');
        setTimeout(()=>{ if(n===_tvM.n && TVP.id===x.id && TVP.v && !(TVP.v.currentTime>0.2) && !x.x) prueba(i+1); }, 7000); };
      prueba(0);
    }
    function tvMundoVer(){ const id = document.getElementById('tvm-prev').dataset.tv; if(id) tvVer(id, 'tvm'); }
    function tvMundoPlay(){ const L = (window._tvGrupos?.tvm||[]).filter(x=>!x.ext); if(L[0]) tvVer(L[0].id, 'tvm'); }
