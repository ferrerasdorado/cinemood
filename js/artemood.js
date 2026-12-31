// CineMood · ArteMood: los cuadros de los grandes museos del mundo, con su imagen en alta resolución.
// (Parte de index.html; se carga como script clásico, después de js/audio-casa.js: todo comparte el mismo ámbito global.)
//
// Datos: datos/arte/obras.json y datos/arte/fichas-<n>.json (python herramientas/arte.py, de Wikidata, CC0).
// Imágenes: Wikimedia Commons, al tamaño que hace falta (las miniaturas de upload.wikimedia.org). Textos: Wikipedia (CC BY-SA).
// Solo obras libres: pintores muertos hace más de 80 años. Favoritos: en este aparato y en tu cuenta (auSubir, clave «a»).

    // ══ SU CASA ══════════════════════════════════════════════════════════
    Object.assign(_AUI, {
      cuadro:'<rect x="3" y="4" width="18" height="16" rx="1.500"/><rect x="6" y="7" width="12" height="10"/><path d="M6 15l3.500-3.500 2.500 2.500 2-2 4 3.500"/>',
      museo:'<path d="M3 9l9-5 9 5M5 9v9M9 9v9M15 9v9M19 9v9M3 20h18"/>', pincel:'<path d="M14 4l6 6-8.500 8.500a3 3 0 01-4.200 0l-1.800-1.800a3 3 0 010-4.200z"/><path d="M5.500 14.500L3 21l6.500-2.500"/>',
      ampliar:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', cine:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9.500h4M3 14.500h4M17 9.500h4M17 14.500h4"/>',
      regla:'<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l1.500 1.500M13 7l2 2"/>', libro1001:'<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M5 17a3 3 0 013-3h11"/>'
    });
    _CASA_ICO.museos = _AUI.museo; _CASA_ICO.mios = _CASA_ICO.mios || '<path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0112 7.200 4.300 4.300 0 0119.500 10c0 5.400-7.500 10-7.500 10z"/>';
    _CASA.arte = {inicio:'p-arte', museos:'p-arte-museos', explora:'p-arte-explora', mios:'p-arte-mios'};
    const _AR_P = {'p-arte':'inicio', 'p-arte-museos':'museos', 'p-arte-explora':'explora', 'p-arte-mios':'mios', 'p-arte-lista':'explora', 'p-arte-obra':'inicio', 'p-arte-pintor':'explora'};
    Object.keys(_AR_P).forEach(k=>{ _CASA_DE[k] = 'arte'; _CASA_TAB[k] = _AR_P[k]; _TAB_DE_PANTALLA[k] = 'cuenta'; });
    ['p-arte-lista','p-arte-obra','p-arte-pintor'].forEach(k=>_CASA_DETALLE.add(k));
    _CASA_BARRA.arte = ['ArteMood', [['inicio','Inicio'],['museos','Museos'],['explora','Explorar'],['mios','Mis obras']]];
    Object.assign(_CASA_PINTA, {'p-arte':()=>_arPintar(), 'p-arte-museos':()=>arMuseosAbrir(), 'p-arte-explora':()=>_arExplora(), 'p-arte-mios':()=>arMiosPintar()});
    { const antes = _tabActualizar; window._tabActualizar = _tabActualizar = function(id){
        const r = antes(id), de = _CASA_DE[id]; document.body.classList.toggle('en-arte', de==='arte' || (de==='*' && _casa==='arte'));
        if(id!=='p-arte-museos') _arGloboParar();
        return r; }; }
    function abrirArteMood(){ _casa = 'arte'; irA('p-arte'); _arPintar(); auBajar().then(c=>{ if(c) _arPintarMios(); }); }

    // ══ ESTADOS DE ÁNIMO (los bits los pone herramientas/arte.py) ══════════
    const AR_ANIMOS = [
      {k:'calma', n:'Calma', s:'Paisajes, jardines y ríos', c:'#5fc48a', i:'<path d="M3 18c3-4 5-6 9-6s6 2 9 6M3 18h18"/><circle cx="16" cy="7" r="2.500"/>'},
      {k:'mar', n:'El mar', s:'Barcos, olas y tormentas', c:'#3fa4ff', i:'<path d="M3 15c2 0 2-1.500 4.500-1.500S9.500 15 12 15s2.500-1.500 4.500-1.500S19 15 21 15M3 19c2 0 2-1.500 4.500-1.500S9.500 19 12 19s2.500-1.500 4.500-1.500S19 19 21 19"/><path d="M8 12V4l6 6H8"/>'},
      {k:'noche', n:'De noche', s:'Lunas, velas y estrellas', c:'#8f8cff', i:'<path d="M20 14.500A8 8 0 019.500 4a8 8 0 1010.500 10.500z"/>'},
      {k:'amor', n:'Amor', s:'Besos, parejas y Cupido', c:'#ff5f8f', i:'<path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0112 7.200 4.300 4.300 0 0119.500 10c0 5.400-7.500 10-7.500 10z"/>'},
      {k:'mitos', n:'Dioses y mitos', s:'Venus, Apolo, Baco…', c:'#e6b54a', i:'<path d="M5 21h14M7 21V9M12 21V9M17 21V9M4 9h16L12 3z"/>'},
      {k:'retratos', n:'Miradas', s:'Retratos que te miran', c:'#ff9a5a', i:'<circle cx="12" cy="9" r="4"/><path d="M4.500 21a7.500 7.500 0 0115 0"/>'},
      {k:'bodegones', n:'Flores y bodegones', s:'Fruta, jarrones y flores', c:'#ff7ad1', i:'<path d="M12 21v-7M12 14c-4 0-6-3-6-6 3 0 6 2 6 6zM12 14c4 0 6-3 6-6-3 0-6 2-6 6z"/><circle cx="12" cy="6" r="2.500"/>'},
      {k:'cotidiano', n:'La vida de antes', s:'Mercados, cocinas y fiestas', c:'#c9a46b', i:'<path d="M4 10h16l-1.500 10h-13zM8 10V7a4 4 0 018 0v3"/>'},
      {k:'ciudades', n:'Ciudades', s:'Calles, plazas y canales', c:'#4fd1d9', i:'<path d="M3 21V9l5-3v15M8 21V4l6 3v14M14 21v-9l7-2v11M3 21h18"/>'},
      {k:'batallas', n:'Historia y batallas', s:'Guerras, héroes y reyes', c:'#ff5a3c', i:'<path d="M14.500 4.500l5 5L9 20H4v-5z"/><path d="M12 7l5 5"/>'},
      {k:'oscuro', n:'El lado oscuro', s:'Muerte, brujas y vanitas', c:'#b06bff', i:'<path d="M12 3a7 7 0 00-7 7c0 2.500 1.200 4 2.500 5v3h9v-3c1.300-1 2.500-2.500 2.500-5a7 7 0 00-7-7z"/><path d="M9.500 11h.01M14.500 11h.01M10 21h4"/>'},
      {k:'animales', n:'Animales', s:'Perros, caballos y cacerías', c:'#9bd34a', i:'<path d="M5 13c0-3 2-5 4-5l2-3 1 3h2a5 5 0 015 5v3h-3l-1 4H9l-1-4H5z"/>'},
      {k:'fe', n:'Lo sagrado', s:'Vírgenes, ángeles y santos', c:'#f2d16b', i:'<path d="M12 3v18M7 8h10"/>'}
    ];
    // Los grandes movimientos, en orden de la historia (el nombre es el de Wikidata)
    const AR_MOVS = ['Primitivo flamenco','Primer Renacimiento','Alto Renacimiento','Renacimiento italiano','escuela veneciana','Renacimiento alemán','manierismo','barroco','pintura del Siglo de oro neerlandés','pintura barroca de Flandes','Rococó','neoclasicismo','romanticismo','academicismo','Hermandad Prerrafaelita','realismo','pintura del Realismo','orientalismo','impresionismo','posimpresionismo','simbolismo','modernismo','expresionismo','Arte naíf'];
    const AR_SIGLOS = [[1200,1399,'Gótico','Siglos XIII y XIV'],[1400,1499,'Siglo XV','Van Eyck, Botticelli, El Bosco'],[1500,1599,'Siglo XVI','Leonardo, Rafael, Tiziano'],[1600,1699,'Siglo XVII','Velázquez, Rembrandt, Vermeer'],[1700,1799,'Siglo XVIII','Goya joven, Canaletto, Watteau'],[1800,1869,'Siglo XIX','Goya, Turner, Friedrich'],[1870,1945,'De 1870 en adelante','Monet, Van Gogh, Klimt']];
    const AR_REGION = {es:'España', eu:'Europa', am:'América', as:'Asia', ot:'Otras colecciones'};

    // ══ DATOS ════════════════════════════════════════════════════════════
    let _arP = null;
    const _AR_OBRAS = 'datos/arte/obras.json?v=f63edc12', _AR_V = _AR_OBRAS.split('v=')[1];   // las fichas salen a la vez que obras.json: misma huella
    function arDatos(){
      return _arP || (_arP = fetch(_AR_OBRAS).then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(J=>{
        const P = J.pintores.map((p,i)=>({i, q:p[0], n:p[1], na:p[2], mu:p[3], wiki:p[4], img:p[5], pais:p[6], pelis:p[7]||[], obras:[]}));
        const M = J.museos.map((m,i)=>({...m, i, obras:[]}));
        const O = J.o.map(o=>({id:'a'+o[0], q:o[0], n:o[1], a:o[2], y:o[3], m:o[4], f:o[5], h:o[6], sl:o[7], mov:o[8], gen:o[9], b:o[10], t:o[11], mil:o[12]}));
        O.forEach(x=>{ if(x.a>=0) P[x.a].obras.push(x); M[x.m].obras.push(x); });
        const D = {O, P, M, movs:J.movs, gens:J.gens, temas:J.temas, animos:J.animos, cine:J.cine||[], porId:new Map(O.map(x=>[x.id, x]))};
        D.bit = k=>1<<J.animos.indexOf(k);
        return D;
      }).catch(e=>{ _arP = null; throw e; }));
    }
    async function artePorIds(ids){ const D = await (ids.some(i=>!String(i).startsWith('a')) ? arObjetos().catch(()=>arDatos()) : arDatos()); return ids.map(id=>D.porId.get(String(id))).filter(Boolean).map(_arMin); }
    const _arMin = x=>({id:x.id, n:x.n});
    // Lo que hace falta en la ficha, en trozos (cada cuadro va al trozo q % 32)
    const _arFichaP = new Map();
    function _arFicha(q){ const k = q % 32; if(!_arFichaP.has(k)) _arFichaP.set(k, fetch(`datos/arte/fichas-${k}.json?v=${_AR_V}`).then(r=>r.ok ? r.json() : {}).catch(()=>{ _arFichaP.delete(k); return {}; })); return _arFichaP.get(k).then(F=>F[q] || {}); }

    // ── Piezas que no son cuadros (Antiguo Egipto, esculturas, vikingos): otro archivo, que se carga cuando hace falta ──
    const _AR_OBJ = 'datos/arte/objetos.json?v=428779aa', _AR_OBJV = _AR_OBJ.split('v=')[1];
    let _arOP = null;
    function arObjetos(){
      return _arOP || (_arOP = Promise.all([arDatos(), fetch(_AR_OBJ).then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })]).then(([D, J])=>{
        if(D.OB) return D;
        const Mi = J.museos.map(m=>{ let k = D.M.findIndex(z=>z.q===m.q); if(k<0){ k = D.M.length; D.M.push({...m, i:k, obras:[]}); } return k; });
        const nom = s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
        const porQ = new Map(D.P.map(p=>['Q'+p.q, p])), porN = new Map(D.P.map(p=>[nom(p.n), p]));
        // Un escultor que ya está como pintor (Miguel Ángel, Degas…) junta sus piezas con sus cuadros
        const Ai = J.autores.map(([q, n, na, mu])=>{ let p = porQ.get(q) || porN.get(nom(n)); if(!p){ p = {i:D.P.length, q:/^Q\d+$/.test(q) ? +q.slice(1) : 0, n, na:na||0, mu:mu||0, wiki:'', img:'', pais:'', pelis:[], obras:[]}; D.P.push(p); porN.set(nom(n), p); if(p.q) porQ.set(q, p); } return p.i; });
        const O = J.o.map(o=>{ const x = {id:o[0], n:o[1], a:o[2]>=0 ? Ai[o[2]] : -1, y:o[3]==='x' ? 0 : o[3], m:Mi[o[4]], sl:o[6], col:o[7], tipo:o[8], ep:o[9], b:o[10], al:o[11], mov:[], gen:[], t:[], mil:0, obj:1};
          if(o[5].startsWith('c:')){ const r = o[5].slice(2), i = r.indexOf('/'); x.h = r.slice(0,i); x.f = r.slice(i+1); } else x.u = o[5]; return x; });
        O.forEach(x=>{ if(x.a>=0) D.P[x.a].obras.push(x); D.M[x.m].obras.push(x); D.porId.set(x.id, x); });
        D.O.push(...O); D.OB = O; D.cols = J.cols; D.tipos = J.tipos; D.epocas = J.epocas;
        return D;
      }).catch(e=>{ _arOP = null; throw e; }));
    }
    const arDe = id=>String(id).startsWith('a') ? arDatos() : arObjetos();
    const _arTrozo = i=>{ let h = 0; for(const c of String(i)) h = (Math.imul(h, 31) + c.charCodeAt(0))>>>0; return h % 16; };   // igual que trozo() en herramientas/arte-objetos.py
    const _arFichaOP = new Map();
    function _arFichaOb(id){ const k = _arTrozo(id); if(!_arFichaOP.has(k)) _arFichaOP.set(k, fetch(`datos/arte/objetos-fichas-${k}.json?v=${_AR_OBJV}`).then(r=>r.ok ? r.json() : {}).catch(()=>{ _arFichaOP.delete(k); return {}; })); return _arFichaOP.get(k).then(F=>F[id] || {}); }
    const _arAno = y=>!y ? '' : y<0 ? `${(-y).toLocaleString('es')} a. C.` : String(y);

    // ── Imágenes de Commons, al ancho justo (Commons solo sirve ciertos anchos: 330, 960, 1280, 1920, 3840) ──
    const _arRuta = (h, f)=>`${h[0]}/${h}/${encodeURIComponent(f)}`;
    function arImg(x, w){
      // Met y Cleveland: su tamaño web (unos 1000 px) o el grande
      if(x.u){ const k = x.u[0], r = x.u.slice(2);
        if(k==='m'){ const i = r.indexOf('/'); return `https://images.metmuseum.org/CRDImages/${r.slice(0,i)}/${w && w<=1280 ? 'web-large' : 'original'}/${r.slice(i+1).split('/').map(encodeURIComponent).join('/')}`; }
        if(k==='v') return 'https://openaccess-cdn.clevelandart.org/' + (w && w<=1280 ? r : r.replace(/_web\.jpg$/, '_print.jpg')); }
      const r = _arRuta(x.h, x.f); if(!w) return `https://upload.wikimedia.org/wikipedia/commons/${r}`;
      return `https://upload.wikimedia.org/wikipedia/commons/thumb/${r}/${w}px-${encodeURIComponent(x.f)}${/\.webp$/i.test(x.f) ? '.png' : ''}`;
    }
    // Si Commons no da ese tamaño (el original es más pequeño), el original
    function _arImgMal(im){ const o = im.dataset.orig; if(o && im.src!==o){ im.src = o; delete im.dataset.orig; return; } im.classList.add('mal'); }
    const _arImgTag = (x, w, extra)=>`<img src="${_escHtml(arImg(x, w))}" data-orig="${_escHtml(arImg(x))}" alt="${_escHtml(x.n)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="this.classList.add('ok')" onerror="_arImgMal(this)"${extra||''}>`;
    const _arRetrato = p=>{ if(!p || !p.img) return ''; const [h, ...f] = p.img.split('/'); return `https://upload.wikimedia.org/wikipedia/commons/thumb/${_arRuta(h, f.join('/'))}/330px-${encodeURIComponent(f.join('/'))}`; };

    // ── Registro de grupos (como en las otras casas): para abrir la ficha desde cualquier fila ──
    const _arGrupos = {};
    function arGrupo(k, l){ _arGrupos[k] = l; return l; }
    function _arPintorTxt(D, x){ const p = D.P[x.a]; return p ? p.n : x.obj ? (x.col===1 ? 'Anónimo' : (D.epocas && D.epocas[x.ep]) || D.cols[x.col]) : 'Anónimo'; }
    function _arSub(D, x){ const a = _arPintorTxt(D, x); return [a, x.obj && x.col===0 && D.epocas[x.ep]===a ? '' : _arAno(x.y)].filter(Boolean).join(' · '); }

    // Tarjeta de un cuadro: marco y su imagen, sin recortar en la ficha; en las filas, llena el hueco
    function arCard(D, x, grupo){
      return `<button type="button" class="ar-card" onclick="arObra('${x.id}','${grupo}')"><span class="ar-marco">${_arImgTag(x, 330)}${x.mil ? '<i class="ar-1001" title="De las 1001 pinturas">1001</i>' : ''}</span><b>${_escHtml(x.n)}</b><small>${_escHtml(_arSub(D, x))}</small></button>`;
    }
    function _arFila(D, el, t, sub, l, grupo, accion, txt){
      if(typeof el==='string') el = document.getElementById(el); if(!el) return;
      if(!l.length){ el.innerHTML = ''; return; } arGrupo(grupo, l);
      el.innerHTML = `<div class="desc-fila">${auFilaCab(t, sub, accion, txt)}<div class="desc-scroll ar-scroll">${l.slice(0,30).map(x=>arCard(D, x, grupo)).join('')}</div></div>`;
    }
    // Un número que cambia cada día: la obra del día y el orden del dial son los mismos todo el día
    function _arDia(){ const d = new Date(); return d.getFullYear()*1000 + Math.floor((d - new Date(d.getFullYear(),0,0))/864e5); }
    function _arBarajar(l, semilla){ let s = semilla>>>0 || 1; const r = ()=>(s = (s*1664525 + 1013904223)>>>0)/4294967296; const o = [...l]; for(let i=o.length-1;i>0;i--){ const j = Math.floor(r()*(i+1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }

    // ══ INICIO ═══════════════════════════════════════════════════════════
    async function _arPintar(){
      const d = document.getElementById('ar-dial'), c = document.getElementById('ar-cuerpo'); _casaPerfil(d, 'ar-cuerpo');
      if(!d.childElementCount) d.innerHTML = `<div class="dial-bg" aria-hidden="true"><i></i><i></i></div>
        <header class="casa-cab"><button type="button" class="casa-salir" onclick="casaSalir()" aria-label="Salir">${_auIco('atras')}</button><h1>Arte<em>Mood</em></h1><button type="button" onclick="arAzar()">${_auIco('azar')}Sorpréndeme</button></header>
        <p class="dial-sal" id="ar-dial-sal"></p>
        <div class="dial-caja ar-dial-caja"><button type="button" class="dial-f izq" onclick="document.getElementById('ar-dial')._mueve(-1)" aria-label="Anterior">${_auIco('atras')}</button><div class="dial-pista"></div><button type="button" class="dial-f der" onclick="document.getElementById('ar-dial')._mueve(1)" aria-label="Siguiente">${_auIco('atras')}</button></div>
        <div class="dial-info" id="ar-dial-info"></div>`;
      document.getElementById('ar-dial-sal').textContent = _saludo()+'. Hoy, en los museos del mundo…';
      if(!c.childElementCount){
        c.innerHTML = `<div id="ar-dia"></div>
          <div class="desc-fila">${auFilaCab('¿Qué te apetece ver?')}<div class="animos" id="ar-animos"></div></div>
          <div id="ar-masalla"></div>
          <div id="ar-360"></div>
          <div id="ar-1001"></div><div id="ar-maestros"></div><div id="ar-prado"></div><div id="ar-favs"></div><div id="ar-rec"></div>
          <button type="button" class="mundo-tarj ar-mundo-tarj" onclick="casaIr('museos')"><span class="ar-museo-ani" aria-hidden="true"><i></i><i></i><i></i></span><span><b>La vuelta al mundo en museos</b><small>Gira el globo y entra en el Prado, el Louvre, el Met o el Hermitage</small><em>Abrir el globo</em></span></button>
          <div id="ar-cine"></div><div id="ar-siglos"></div><div id="ar-movs"></div><div id="ar-es"></div>
          <p class="au-pie">Datos de <a href="https://www.wikidata.org" target="_blank" rel="noopener">Wikidata</a> (CC0). Imágenes de <a href="https://commons.wikimedia.org" target="_blank" rel="noopener">Wikimedia Commons</a>: obras de dominio público, cada una con su página y su licencia. Textos de Wikipedia (CC BY-SA). Las piezas del Met y del Museo de Arte de Cleveland, con sus fotos, son de dominio público (CC0). Solo están los artistas que murieron hace más de 80 años: Picasso, Dalí o Miró aún tienen derechos de autor.</p>`;
      }
      _arPintarMios();
      let D; try{ D = await arDatos(); }catch(e){ document.getElementById('ar-dia').innerHTML = `<p class="rk-ayuda">No se han podido cargar los cuadros. <button type="button" class="au-todo" onclick="_arP=null;_arPintar()">Reintentar</button></p>`; return; }
      document.getElementById('ar-animos').innerHTML = AR_ANIMOS.map(m=>_animo(m,'arAnimo')).join('');
      const top = D.O.filter(x=>!x.obj && (x.sl>=8 || x.mil)), hoy = _arDia();
      if(!d.dataset.k){ d.dataset.k = '1'; const L = arGrupo('dial', _arBarajar(top, hoy).slice(0,24));
        auDial(d, L.map(x=>({...x, l:arImg(x, 330)})), {i:0, arte:x=>`<span class="ar-dial-c"><span class="ar-dial-m">${_arImgTag(x, 960, ' loading="eager"')}</span></span>`, centro:x=>_arInfo(D, x), toca:x=>arObra(x.id,'dial')}); }
      _arDiaPintar(D, _arBarajar(D.O.filter(x=>!x.obj && x.sl>=15), hoy+7)[0]);
      _arFila(D, 'ar-1001', 'Las 1001 imprescindibles', 'Del libro «1001 pinturas que hay que ver antes de morir»', D.O.filter(x=>x.mil), '1001', "arLista('1001')", 'Todas');
      _arMaestros(D);
      const prado = D.M.find(m=>m.q==='Q160112'); if(prado) _arFila(D, 'ar-prado', 'Del Museo del Prado', prado.obras.length.toLocaleString('es')+' obras en ArteMood', prado.obras, 'prado', `arLista('m:${prado.i}')`, 'Todas');
      auPerezosa(document.getElementById('ar-masalla'), el=>arObjetos().then(D=>_arMasAlla(D, el, true)).catch(()=>{}));
      _ar360Fila(D, document.getElementById('ar-360'), null, true);
      auPerezosa(document.getElementById('ar-cine'), el=>_arCine(D, el));
      auPerezosa(document.getElementById('ar-siglos'), el=>_arSiglos(D, el));
      auPerezosa(document.getElementById('ar-movs'), el=>_arMovsFila(D, el));
      auPerezosa(document.getElementById('ar-es'), el=>_arMuseosFila(D, el, 'es', 'Museos de España'));
    }
    function _arInfo(D, x){
      const e = document.getElementById('ar-dial-info'), f = arEsFav(x.id), m = D.M[x.m];
      e.innerHTML = `<h2>${_escHtml(x.n)}</h2><p><b>${_escHtml(_arPintorTxt(D, x))}</b>${x.y ? ' · '+_arAno(x.y) : ''} · ${_escHtml(m.n)}</p>
        <div class="dial-bot"><button type="button" class="au-ico au-fav${f ? ' on' : ''}" data-arfav="${x.id}" aria-pressed="${f}" aria-label="Favorito: ${_escHtml(x.n)}" onclick="arFav('${x.id}')">${_auIco('corazon')}</button><button type="button" class="dial-play ar-ver" onclick="arObra('${x.id}','dial')"><span>${_auIco('cuadro')}Ver la obra</span></button><button type="button" class="au-ico" aria-label="Ampliar ${_escHtml(x.n)}" onclick="arZoom('${x.id}')">${_auIco('ampliar')}</button></div>`;
    }
    function _arDiaPintar(D, x){
      const el = document.getElementById('ar-dia'); if(!el || !x) return; arGrupo('dia', [x]); const m = D.M[x.m];
      el.innerHTML = `<button type="button" class="ar-dia" onclick="arObra('${x.id}','dia')"><span class="ar-dia-img">${_arImgTag(x, 960, ' loading="eager"')}</span><span class="ar-dia-t"><small>La obra del día</small><b>${_escHtml(x.n)}</b><em>${_escHtml(_arSub(D, x))} · ${_escHtml(m.n)}</em><span class="ar-dia-txt" id="ar-dia-txt"></span></span></button>`;
      _arFicha(x.q).then(F=>F.wiki || F.wen ? _arWiki(F.wiki ? 'es' : 'en', F.wiki || F.wen) : null).then(w=>{ const t = document.getElementById('ar-dia-txt'); if(t && w && w.extract) t.textContent = w.extract.length>190 ? w.extract.slice(0,190).replace(/\s+\S*$/,'')+'…' : w.extract; });
    }
    function _arMaestros(D){
      const el = document.getElementById('ar-maestros'), L = D.P.filter(p=>p.obras.length>=8).slice(0,30);
      el.innerHTML = `<div class="desc-fila">${auFilaCab('Los grandes maestros', 'Toda su obra, de todos los museos', "arPintores()", 'Todos')}<div class="desc-scroll ar-scroll">${L.map(p=>_arPintorCard(D, p)).join('')}</div></div>`;
    }
    function _arPintorCard(D, p){
      const x = p.obras[0], r = _arRetrato(p);
      return `<button type="button" class="ar-pint" onclick="arPintor(${p.i})"><span class="ar-pint-f">${x ? _arImgTag(x, 330) : ''}${r ? `<img class="ar-pint-r" src="${_escHtml(r)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span><b>${_escHtml(p.n)}</b><small>${p.obras.length} ${p.obras.length===1 ? 'obra' : 'obras'}${p.na || p.mu ? ' · '+[p.na||'?', p.mu||'?'].join('–') : ''}</small></button>`;
    }
    function _arCine(D, el){ _arFila(D, el, 'Cuadros de película', 'Salen en el cine o lo inspiraron', D.cine.map(q=>D.porId.get('a'+q)).filter(Boolean), 'cine'); }
    function _arSiglos(D, el){
      el.innerHTML = `<div class="desc-fila">${auFilaCab('Un paseo por los siglos', 'De los primitivos a las vanguardias')}<div class="desc-scroll ar-scroll">${AR_SIGLOS.map((s,i)=>{ const l = D.O.filter(x=>x.y>=s[0] && x.y<=s[1]); const x = l[0]; return x ? `<button type="button" class="ar-tema" onclick="arLista('s:${i}')"><span class="ar-marco">${_arImgTag(x, 330)}</span><b>${s[2]}</b><small>${s[3]} · ${l.length.toLocaleString('es')}</small></button>` : ''; }).join('')}</div></div>`;
    }
    function _arMovsFila(D, el){
      const L = AR_MOVS.map(n=>D.movs.indexOf(n)).filter(i=>i>=0).map(i=>({i, l:D.O.filter(x=>x.mov.includes(i))})).filter(o=>o.l.length>=12);
      el.innerHTML = `<div class="desc-fila">${auFilaCab('Movimientos', 'Del gótico al expresionismo')}<div class="desc-scroll ar-scroll">${L.map(o=>`<button type="button" class="ar-tema" onclick="arLista('v:${o.i}')"><span class="ar-marco">${_arImgTag(o.l[0], 330)}</span><b>${_escHtml(_arMay(D.movs[o.i]))}</b><small>${o.l.length.toLocaleString('es')} obras</small></button>`).join('')}</div></div>`;
    }
    function _arMuseosFila(D, el, r, t){
      const L = D.M.filter(m=>m.r===r && m.obras.length && !String(m.q).startsWith('lugar:')).sort((a,b)=>b.obras.length-a.obras.length);
      el.innerHTML = `<div class="desc-fila">${auFilaCab(t, '', "casaIr('museos')", 'Todos')}<div class="desc-scroll ar-scroll">${L.map(m=>_arMuseoCard(m)).join('')}</div></div>`;
    }
    const _arMuseoCard = m=>`<button type="button" class="ar-tema ar-museo" onclick="arLista('m:${m.i}')"><span class="ar-marco">${_arImgTag(m.obras[0], 330)}</span><b>${_escHtml(m.n)}</b><small>${_escHtml(m.ciudad || m.pais || '')} · ${m.obras.length.toLocaleString('es')}</small></button>`;
    const _arMay = s=>String(s||'').charAt(0).toUpperCase()+String(s||'').slice(1);
    function _arPintarMios(){
      ([...arIds('artefav'), ...arIds('arterec')].some(i=>!i.startsWith('a')) ? arObjetos().catch(()=>arDatos()) : arDatos()).then(D=>{
        const fav = arIds('artefav').map(id=>D.porId.get(id)).filter(Boolean), rec = arIds('arterec').map(id=>D.porId.get(id)).filter(Boolean);
        _arFila(D, 'ar-favs', 'Tus obras favoritas', '', fav, 'favs', "casaIr('mios')");
        _arFila(D, 'ar-rec', 'Vistas hace poco', '', rec, 'rec');
      }).catch(()=>{});
    }
    async function arAzar(){ const D = await arDatos(); const l = D.O.filter(x=>x.sl>=3); const x = l[Math.floor(Math.random()*l.length)]; arGrupo('azar', [x]); arObra(x.id, 'azar'); }
    function arAnimo(k){ arLista('b:'+k); }

    // ══ FAVORITOS Y VISTAS ═══════════════════════════════════════════════
    const arIds = k=>auLeer(k, []).map(x=>String(x.id));
    const arEsFav = id=>arIds('artefav').includes(String(id));
    async function arFav(id){
      const D = await arDe(id), x = D.porId.get(id); if(!x) return; let l = auLeer('artefav', []); const ya = l.some(y=>y.id===id);
      l = ya ? l.filter(y=>y.id!==id) : [_arMin(x), ...l].slice(0, 500); auGuardar('artefav', l); auSubir();
      document.querySelectorAll(`[data-arfav="${id}"]`).forEach(b=>{ b.classList.toggle('on', !ya); b.setAttribute('aria-pressed', String(!ya)); });
      _aviso(ya ? 'Quitada de tus favoritas' : 'Guardada en tus favoritas'); _arPintarMios();
    }
    function _arVista(x){ const l = auLeer('arterec', []).filter(y=>y.id!==x.id); auGuardar('arterec', [_arMin(x), ...l].slice(0, 60)); }

    // ══ LISTAS: ánimo, museo, pintor, movimiento, tema, siglo, las 1001 ═══
    const RTL_AR = {k:'', orden:'fama', l:[], n:0};
    async function arLista(k, op){
      const D = await (k.startsWith('c:') ? arObjetos() : arDatos()); let l = [], t = '', sub = '';
      const [tipo, v] = [k.split(':')[0], k.slice(k.indexOf(':')+1)];
      if(k==='1001'){ l = D.O.filter(x=>x.mil); t = 'Las 1001 imprescindibles'; sub = 'Del libro «1001 pinturas que hay que ver antes de morir»'; }
      else if(tipo==='b'){ const m = AR_ANIMOS.find(a=>a.k===v), b = D.bit(v); l = D.O.filter(x=>x.b & b); t = m.n; sub = m.s; }
      else if(tipo==='m'){ const m = D.M[+v]; l = m.obras; t = m.n; sub = [m.ciudad, m.pais].filter(Boolean).join(', '); }
      else if(tipo==='v'){ l = D.O.filter(x=>x.mov.includes(+v)); t = _arMay(D.movs[+v]); sub = 'Movimiento'; }
      else if(tipo==='g'){ l = D.O.filter(x=>x.gen.includes(+v)); t = _arMay(D.gens[+v]); sub = 'Género'; }
      else if(tipo==='t'){ l = D.O.filter(x=>x.t.includes(+v)); t = _arMay(D.temas[+v]); sub = 'Cuadros donde aparece'; }
      else if(tipo==='s'){ const s = AR_SIGLOS[+v]; l = D.O.filter(x=>x.y>=s[0] && x.y<=s[1]); t = s[2]; sub = s[3]; }
      else if(tipo==='c'){ l = D.OB.filter(x=>x.col===+v); t = D.cols[+v]; sub = AR_COL_SUB[+v]; }
      Object.assign(RTL_AR, {k, l, orden:'fama', n:0, museo:-1, tipo:op && op.tipo!=null ? op.tipo : -1, ep:op && op.ep!=null ? op.ep : -1}); document.getElementById('arl-tit').textContent = t; document.getElementById('arl-sub').textContent = sub;
      irA('p-arte-lista'); scrollTo({top:0}); _arListaPintar(D);
    }
    function arListaOrden(o){ RTL_AR.orden = o; RTL_AR.n = 0; arDatos().then(D=>_arListaPintar(D)); }
    function arListaMuseo(i){ RTL_AR.museo = +i; RTL_AR.n = 0; arDatos().then(D=>_arListaPintar(D)); }
    function arListaTipo(i){ RTL_AR.tipo = +i; RTL_AR.n = 0; arDatos().then(D=>_arListaPintar(D)); }
    function arListaEpoca(i){ RTL_AR.ep = +i; RTL_AR.n = 0; arDatos().then(D=>_arListaPintar(D)); }
    function _arListaPintar(D){
      let l = RTL_AR.museo>=0 ? RTL_AR.l.filter(x=>x.m===RTL_AR.museo) : [...RTL_AR.l];
      if(RTL_AR.tipo>=0) l = l.filter(x=>x.tipo===RTL_AR.tipo); if(RTL_AR.ep>=0) l = l.filter(x=>x.ep===RTL_AR.ep);
      const esCol = RTL_AR.k.startsWith('c:'), cuenta = f=>Object.entries(RTL_AR.l.reduce((o,x)=>{ const k = f(x); if(k>=0) o[k] = (o[k]||0)+1; return o; }, {}));
      const tipos = esCol ? cuenta(x=>x.tipo).filter(([,n])=>n>=3).sort((a,b)=>b[1]-a[1]) : [], eps = esCol ? cuenta(x=>x.ep).filter(([,n])=>n>=2).sort((a,b)=>a[0]-b[0]) : [];
      if(RTL_AR.orden==='antiguas') l = l.filter(x=>x.y).sort((a,b)=>a.y-b.y); else if(RTL_AR.orden==='recientes') l = l.filter(x=>x.y).sort((a,b)=>b.y-a.y); else if(RTL_AR.orden==='azar') l = _arBarajar(l, Date.now()&0xffff);
      const mus = RTL_AR.k.startsWith('m:') ? [] : Object.entries(RTL_AR.l.reduce((o,x)=>(o[x.m] = (o[x.m]||0)+1, o), {})).sort((a,b)=>b[1]-a[1]).slice(0,12);
      document.getElementById('arl-modos').innerHTML = `<div class="au-atajos rt-chips ar-chips">${[['fama','Más conocidas'],['antiguas','Más antiguas'],['recientes','Más recientes'],['azar','Al azar']].map(([k,n])=>`<button type="button" class="${RTL_AR.orden===k ? 'on' : ''}" onclick="arListaOrden('${k}')">${n}</button>`).join('')}</div>
        ${mus.length>1 ? `<div class="au-atajos rt-chips ar-chips"><button type="button" class="${RTL_AR.museo<0 ? 'on' : ''}" onclick="arListaMuseo(-1)">Todos los museos</button>${mus.map(([i,n])=>`<button type="button" class="${RTL_AR.museo===+i ? 'on' : ''}" onclick="arListaMuseo(${i})">${_escHtml(D.M[i].n)} <small>${n}</small></button>`).join('')}</div>` : ''}
        ${eps.length>1 ? `<div class="au-atajos rt-chips ar-chips ar-linea"><button type="button" class="${RTL_AR.ep<0 ? 'on' : ''}" onclick="arListaEpoca(-1)">Todas las épocas</button>${eps.map(([i,n])=>`<button type="button" class="${RTL_AR.ep===+i ? 'on' : ''}" onclick="arListaEpoca(${i})">${_escHtml(D.epocas[i])} <small>${n}</small></button>`).join('')}</div>` : ''}
        ${tipos.length>1 ? `<div class="au-atajos rt-chips ar-chips"><button type="button" class="${RTL_AR.tipo<0 ? 'on' : ''}" onclick="arListaTipo(-1)">Todo</button>${tipos.map(([i,n])=>`<button type="button" class="${RTL_AR.tipo===+i ? 'on' : ''}" onclick="arListaTipo(${i})">${_escHtml(D.tipos[i])} <small>${n}</small></button>`).join('')}</div>` : ''}
        ${RTL_AR.k.startsWith('m:') ? _ar360Fila(D, null, D.M[+RTL_AR.k.slice(2)].q) : ''}
        <p class="ar-cuenta">${l.length.toLocaleString('es')} ${esCol ? (l.length===1 ? 'pieza' : 'piezas') : (l.length===1 ? 'obra' : 'obras')}. Toca una para verla en grande.</p>`;
      arGrupo('lista', l); const el = document.getElementById('arl-lista'); el.innerHTML = '<div class="ar-rejilla"></div>'; RTL_AR.n = 0; RTL_AR.vis = l;
      const rej = el.firstElementChild, pedir = ()=>{ const a = RTL_AR.n, b = Math.min(l.length, a+40); rej.insertAdjacentHTML('beforeend', l.slice(a,b).map(x=>arCard(D, x, 'lista')).join('')); RTL_AR.n = b; return b>=l.length; };
      if(!pedir()) auMas(el, pedir); else auMasFin(el);
    }

    // ══ PINTORES ═════════════════════════════════════════════════════════
    async function arPintores(){
      const D = await arDatos(); arGrupo('pintores', []); RTL_AR.k = 'pintores'; document.getElementById('arl-tit').textContent = 'Pintores'; document.getElementById('arl-sub').textContent = 'Los más conocidos primero';
      document.getElementById('arl-modos').innerHTML = `<p class="ar-cuenta">${D.P.filter(p=>p.obras.length).length.toLocaleString('es')} pintores con obras en ArteMood.</p>`;
      const L = D.P.filter(p=>p.obras.length), el = document.getElementById('arl-lista'); el.innerHTML = '<div class="ar-rejilla pint"></div>'; let n = 0;
      const rej = el.firstElementChild, pedir = ()=>{ const b = Math.min(L.length, n+40); rej.insertAdjacentHTML('beforeend', L.slice(n,b).map(p=>_arPintorCard(D, p)).join('')); n = b; return b>=L.length; };
      irA('p-arte-lista'); scrollTo({top:0}); if(!pedir()) auMas(el, pedir); else auMasFin(el);
    }
    async function arPintor(i){
      const D = await arDatos(), p = D.P[+i]; if(!p) return; const r = _arRetrato(p), el = document.getElementById('arp-cuerpo');
      const mus = Object.entries(p.obras.reduce((o,x)=>(o[x.m] = (o[x.m]||0)+1, o), {})).sort((a,b)=>b[1]-a[1]);
      const movs = Object.entries(p.obras.flatMap(x=>x.mov).reduce((o,v)=>(o[v] = (o[v]||0)+1, o), {})).sort((a,b)=>b[1]-a[1]).slice(0,3).map(e=>+e[0]);
      el.innerHTML = `<div class="arp-cab">${r ? `<img class="arp-r" src="${_escHtml(r)}" alt="Retrato de ${_escHtml(p.n)}" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<div><h1>${_escHtml(p.n)}</h1><p>${_escHtml([p.na || p.mu ? [p.na||'?', p.mu||'?'].join('–') : '', p.pais].filter(Boolean).join(' · '))}</p>
          <div class="rtj-chips">${movs.map(v=>`<button type="button" class="rtj-chip" onclick="arLista('v:${v}')">${_escHtml(_arMay(D.movs[v]))}</button>`).join('')}<span class="rtj-chip">${p.obras.length} ${p.obras.length===1 ? 'obra' : 'obras'}</span></div></div></div>
        <div class="desc-fila ar-p-obras">${auFilaCab('Sus obras', 'Las más conocidas primero')}<div class="ar-rejilla" id="arp-obras"></div></div>
        <div id="arp-wiki"></div>
        ${p.pelis.length ? `<div class="ar-sec"><h3>${_auIco('cine')}Películas sobre ${_escHtml(p.n)}</h3><div class="ar-pelis">${p.pelis.map(f=>_arPeliBtn(f)).join('')}</div></div>` : ''}
        <div class="ar-sec"><h3>${_auIco('museo')}Dónde ver su obra</h3><div class="ar-mus">${mus.map(([m,n], k)=>`<button type="button"${k>=6 ? ' hidden' : ''} onclick="arPintorMuseo(${p.i},${m})"><b>${_escHtml(D.M[m].n)}</b><small>${_escHtml(D.M[m].ciudad || D.M[m].pais || '')} · ${n} ${n===1 ? 'obra' : 'obras'}</small></button>`).join('')}${mus.length>6 ? `<button type="button" class="au-todo ar-mus-mas" onclick="this.parentElement.querySelectorAll('[hidden]').forEach(b=>b.hidden=false);this.remove()">Ver los ${mus.length} museos ›</button>` : ''}</div></div>
        <div id="arp-par"></div>`;
      arGrupo('pintor', p.obras); document.getElementById('arp-obras').innerHTML = p.obras.slice(0,12).map(x=>arCard(D, x, 'pintor')).join('');
      if(p.obras.length>12) document.getElementById('arp-obras').insertAdjacentHTML('afterend', `<button type="button" class="au-todo ar-mas" onclick="arPintorTodas(${p.i})">Ver sus ${p.obras.length} obras ›</button>`);
      irA('p-arte-pintor'); scrollTo({top:0});
      if(p.wiki) _arWiki('es', p.wiki).then(w=>_arWikiPintar('arp-wiki', w, 'es', p.wiki));
      // Pintores parecidos: mismo movimiento y época
      const cerca = D.P.filter(o=>o!==p && o.obras.length>=3 && (!p.na || !o.na || Math.abs(o.na-p.na)<40) && o.obras.some(x=>x.mov.some(v=>movs.includes(v)))).slice(0,20);
      document.getElementById('arp-par').innerHTML = cerca.length ? `<div class="desc-fila">${auFilaCab('Si te gusta '+p.n, 'Pintores de su época y su estilo')}<div class="desc-scroll ar-scroll">${cerca.map(o=>_arPintorCard(D, o)).join('')}</div></div>` : '';
    }
    async function arPintorTodas(i){ const D = await arDatos(), p = D.P[+i]; Object.assign(RTL_AR, {k:'p:'+i, l:p.obras, orden:'fama', museo:-1}); document.getElementById('arl-tit').textContent = p.n; document.getElementById('arl-sub').textContent = 'Toda su obra'; irA('p-arte-lista'); scrollTo({top:0}); _arListaPintar(D); }
    async function arPintorMuseo(i, m){ await arPintorTodas(i); arListaMuseo(m); }

    // ══ LA FICHA DEL CUADRO ══════════════════════════════════════════════
    async function arObra(id, grupo){
      if(!String(id).startsWith('a')) return arPieza(id, grupo);
      const D = await arDatos(), x = D.porId.get(id); if(!x) return; _arVista(x);
      const m = D.M[x.m], p = D.P[x.a], f = arEsFav(id), el = document.getElementById('aro-cuerpo');
      el.innerHTML = `<div class="aro-hero"><div class="aro-pared" id="aro-pared"></div><button type="button" class="aro-cuadro" onclick="arZoom('${id}')" aria-label="Ampliar ${_escHtml(x.n)}">${_arImgTag(x, 1280, ' loading="eager" id="aro-img" crossorigin="anonymous"')}<span class="aro-lupa">${_auIco('ampliar')}Ampliar</span></button></div>
        <div class="aro-info"><h1>${_escHtml(x.n)}</h1>
          <p class="aro-meta">${p ? `<button type="button" onclick="arPintor(${p.i})">${_escHtml(p.n)}</button>` : 'Anónimo'}${x.y ? ' · '+x.y : ''}</p>
          <p class="aro-museo"><button type="button" onclick="arLista('m:${m.i}')">${_auIco('museo')}${_escHtml(m.n)}</button>${m.ciudad ? ' · '+_escHtml(m.ciudad) : ''}</p>
          <div class="rtj-chips">${x.mil ? `<button type="button" class="rtj-chip c ar-c1001" onclick="arLista('1001')">${_auIco('libro1001')}De las 1001 imprescindibles</button>` : ''}${x.mov.map(v=>`<button type="button" class="rtj-chip" onclick="arLista('v:${v}')">${_escHtml(_arMay(D.movs[v]))}</button>`).join('')}${x.gen.map(v=>`<button type="button" class="rtj-chip" onclick="arLista('g:${v}')">${_escHtml(_arMay(D.gens[v]))}</button>`).join('')}</div>
          <div class="rtj-bot"><button type="button" class="rt-jugar grande ar-btn" onclick="arZoom('${id}')">${_auIco('ampliar')}Verlo a pantalla completa</button><button type="button" class="au-ico au-fav${f ? ' on' : ''}" data-arfav="${id}" aria-pressed="${f}" aria-label="Favorito" onclick="arFav('${id}')">${_auIco('corazon')}</button><button type="button" class="au-ico" aria-label="Compartir" onclick="arCompartir('${id}')">${_auIco('compartir')}</button></div>
          <div id="aro-wiki"></div><div id="aro-datos"></div><div id="aro-tam"></div><div id="aro-aparece"></div><div id="aro-color"></div><div id="aro-cine"></div>
          <p class="ar-cred">Imagen: <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(x.f)}" target="_blank" rel="noopener">Wikimedia Commons</a> · Datos: <a href="https://www.wikidata.org/wiki/Q${x.q}" target="_blank" rel="noopener">Wikidata</a></p>
        </div><div id="aro-mas"></div><div id="aro-par"></div><div id="aro-mus"></div><div id="aro-epoca"></div>`;
      irA('p-arte-obra'); scrollTo({top:0});
      const img = document.getElementById('aro-img'); if(img.complete && img.naturalWidth) _arColores(img, x); else img.addEventListener('load', ()=>_arColores(img, x), {once:true});
      document.getElementById('aro-pared').style.backgroundImage = `url("${arImg(x, 330).replace(/"/g, '%22')}")`;
      const F = await _arFicha(x.q); if(document.getElementById('aro-cuerpo')!==el || !el.contains(img)) return;
      // Datos
      const dat = [x.y ? ['Año', x.y] : null, F.mat ? ['Técnica', F.mat.map(_arMay).join(', ')] : null, F.al ? ['Medidas', `${_arCm(F.al)} × ${_arCm(F.an)} cm`] : null, ['Museo', m.n + (m.ciudad ? ', '+m.ciudad : '')],
        F.m ? ['También en', F.m.map(i=>D.M[i].n).join(', ')] : null, F.en ? ['Título en inglés', F.en] : null, F.tema ? ['Tema', F.tema.map(_arMay).join(', ')] : null].filter(Boolean);
      document.getElementById('aro-datos').innerHTML = `<div class="rtj-datos">${dat.map(([k,v])=>`<span><b>${k}</b>${_escHtml(String(v))}</span>`).join('')}</div>`;
      if(F.al && F.an) _arTamano(F.al, F.an, x);
      if(F.d) document.getElementById('aro-aparece').innerHTML = `<div class="ar-sec"><h3>${_auIco('lupa')}Qué aparece</h3><div class="ar-aparece">${F.d.map(t=>{ const i = D.temas.indexOf(t); return i>=0 ? `<button type="button" onclick="arLista('t:${i}')">${_escHtml(_arMay(t))}</button>` : `<span>${_escHtml(_arMay(t))}</span>`; }).join('')}</div></div>`;
      const pelis = [...(F.pelis||[]).map(f=>[...f, 'obra']), ...(p ? p.pelis.map(f=>[...f, 'pintor']) : [])];
      if(pelis.length) document.getElementById('aro-cine').innerHTML = `<div class="ar-sec"><h3>${_auIco('cine')}En el cine</h3>${F.pelis ? `<div class="ar-pelis">${F.pelis.map(f=>_arPeliBtn(f)).join('')}</div>` : ''}${p && p.pelis.length ? `<p class="ar-cine-sub">Películas sobre ${_escHtml(p.n)}</p><div class="ar-pelis">${p.pelis.map(f=>_arPeliBtn(f)).join('')}</div>` : ''}</div>`;
      if(F.wiki || F.wen) _arWiki(F.wiki ? 'es' : 'en', F.wiki || F.wen).then(w=>_arWikiPintar('aro-wiki', w, F.wiki ? 'es' : 'en', F.wiki || F.wen));
      // Filas: más del pintor, parecidos de cualquier museo, del mismo museo y de su época
      if(p && p.obras.length>1) _arFila(D, 'aro-mas', 'Más de '+p.n, p.obras.length+' obras en ArteMood', p.obras.filter(y=>y!==x), 'mas', `arPintor(${p.i})`, 'Ver su obra');
      _arFila(D, 'aro-par', 'Si te gusta este cuadro…', 'Parecidos, de cualquier museo del mundo', _arParecidos(D, x), 'par');
      _arFila(D, 'aro-mus', 'Más obras en '+m.n, '', m.obras.filter(y=>y!==x && y.a!==x.a && !y.obj).slice(0,30), 'mus', `arLista('m:${m.i}')`, 'Todo el museo');
      if(x.y) _arFila(D, 'aro-epoca', 'Pintados por las mismas fechas', `Hacia ${Math.round(x.y/10)*10}`, D.O.filter(y=>y!==x && y.a!==x.a && !y.obj && y.y && Math.abs(y.y-x.y)<=8 && y.sl>=2).slice(0,30), 'epoca');
    }
    // ══ VISITAS EN 360°: vídeos de los propios museos en YouTube (comprobado que dejan verse dentro de otra web) ══
    const AR_360 = [
      ['Q160112', 'uqeRqHQ_gfQ', 'Sala de exposiciones temporales'], ['Q160112', 'ChcFo_pMXkQ', 'El claustro de los Jerónimos'], ['Q160112', '7yycY_bf9dk', 'Taller de restauración de pintura'],
      ['Q160112', 'YXpnF_p1dHY', 'Taller de restauración de escultura'], ['Q160112', 'hDuI3NCjyqM', 'Taller de restauración de soporte en madera'], ['Q160112', 'U1UJbb-dhNg', 'Gabinete técnico: laboratorio de análisis'],
      ['Q160112', 'j595aqMVqP4', 'Gabinete técnico: recinto blindado'], ['Q160112', 'jb63t2YsszI', 'Gabinete de dibujos y estampas'], ['Q160112', 'CBLadscKhew', 'Los almacenes'], ['Q160112', 'l5b9jw9GjNM', 'El edificio Jerónimos por fuera'],
      ['Q182955', '7jHygRhvHss', 'La Capilla Sixtina'], ['Q182955', 'T5NEnQs8Da4', 'Estancia de la Signatura (Rafael)'], ['Q182955', 'FqPwOAU_9BU', 'Estancia de Heliodoro (Rafael)'],
      ['Q182955', 'MjWbolawCPE', 'La escalera de caracol'], ['Q182955', 'ak1moV6TRLc', 'Museo Etnológico Anima Mundi'], ['Q182955', 'dGy_WsCWa2g', 'Laboratorio de investigación científica'],
      ['Q160236', 'h9OTCFAmbmA', 'El templo de Dendur'], ['Q160236', 'OTsqUNGFYlM', 'El Gran Vestíbulo'], ['Q160236', 'JydrKFwSFkE', 'Las salas de armas y armaduras'],
      ['Q160236', 'lH10Nv2lniw', 'The Met Cloisters, el arte medieval'], ['Q160236', '79DmmD6ukYU', 'El patio Charles Engelhard'],
      ['Q148554', 'VV91AInSTgU', 'La rotonda del elefante'],
    ];
    function _ar360Fila(D, el, q, inicio){
      const L = AR_360.filter(v=>!q || v[0]===q).map(v=>({v, m:D.M.find(m=>m.q===v[0])})).filter(o=>o.m);
      // En Inicio, uno de cada museo primero (Capilla Sixtina, Dendur, el claustro del Prado…)
      if(inicio) L.sort((a,b)=>L.filter(o=>o.m===a.m).indexOf(a) - L.filter(o=>o.m===b.m).indexOf(b));
      const h = L.length ? `<div class="desc-fila">${auFilaCab(q ? 'Visítalo en 360°' : 'Pasea por los museos en 360°', q ? 'Vídeos del propio museo: mueve el móvil o arrastra para mirar alrededor' : 'El Prado, los Museos Vaticanos, el Met… Vídeos de los propios museos para mirar a tu alrededor')}<div class="desc-scroll ar-scroll">${L.map(({v, m})=>`<button type="button" class="ar-360" onclick="ar360('${v[1]}')"><span class="ar-360-img"><img src="https://i.ytimg.com/vi/${v[1]}/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer" onload="this.classList.add('ok')"><i>360°</i></span><b>${_escHtml(v[2])}</b><small>${_escHtml(m.n)}</small></button>`).join('')}</div></div>` : '';
      if(el) el.innerHTML = h; return h;
    }
    async function ar360(id){
      const v = AR_360.find(x=>x[1]===id); if(!v) return; const m = (await arDatos().catch(()=>({M:[]}))).M.find(z=>z.q===v[0]);
      let z = document.getElementById('ar-zoom');
      if(!z){ z = document.createElement('div'); z.id = 'ar-zoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); document.body.appendChild(z); }
      z.innerHTML = `<div class="ar-360-ver"><iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1" title="${_escHtml(v[2])}" allow="autoplay; encrypted-media; fullscreen; gyroscope; accelerometer; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
        <div class="arz-cab"><div><b>${_escHtml(v[2])}</b><small>${m ? _escHtml(m.n)+' · ' : ''}vídeo en 360°</small></div><button type="button" class="au-ico" onclick="arZoomCerrar()" aria-label="Cerrar">${_auIco('x')}</button></div>
        <p class="ar-360-pista">Arrastra el vídeo para mirar a tu alrededor. ¿No gira? <a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Ábrelo en YouTube</a>, que en el iPhone sigue el movimiento del móvil.</p>`;
      z.classList.add('on'); document.body.classList.add('en-arz'); z.setAttribute('aria-label', v[2]);
      Object.assign(ARZ, {el:null, cv:null, img:null, anim:null});
      history.pushState({...(history.state||{}), arz:1}, '');
    }

    // ══ MÁS ALLÁ DE LA PINTURA: Antiguo Egipto, esculturas y vikingos ═════
    const AR_COL_SUB = ['Del Predinástico al Egipto romano: estatuas, sarcófagos, amuletos y joyas', 'De la Grecia antigua a Rodin', 'Piedras rúnicas, barcos, armas y tesoros del Norte'];
    const AR_COL_ICO = ['M12 3l9 17H3z M9 14h6', 'M12 3a3 3 0 110 6 3 3 0 010-6zM9 10h6l1 5h-2l-1 6h-2l-1-6H8z', 'M4 16c3 2 13 2 16 0l-2 4H6zM12 4v11M12 4l6 7h-6'];
    function _arMasAlla(D, el, filas){
      if(!el || !D.OB) return; const cols = D.cols.map((t,i)=>({t, i, l:D.OB.filter(x=>x.col===i)})).filter(c=>c.l.length);
      el.innerHTML = `<div class="desc-fila">${auFilaCab('Más allá de la pintura', 'Esculturas, el Antiguo Egipto y el mundo vikingo')}<div class="ar-cols">${cols.map(c=>`<button type="button" class="ar-col" onclick="arLista('c:${c.i}')"><span class="ar-col-img">${_arImgTag(c.l[0], 960)}</span><span class="ar-col-t"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${AR_COL_ICO[c.i]}"/></svg><b>${_escHtml(c.t)}</b><small>${c.l.length.toLocaleString('es')} piezas</small></span></button>`).join('')}</div></div>`
        + (filas ? cols.map(c=>`<div id="ar-col-${c.i}"></div>`).join('') : '');
      if(filas) cols.forEach(c=>_arFila(D, 'ar-col-'+c.i, ['Tesoros del Antiguo Egipto', 'Esculturas célebres', 'Vikingos y mundo nórdico'][c.i], AR_COL_SUB[c.i], c.l.slice(0,30), 'col'+c.i, `arLista('c:${c.i}')`, 'Todo'));
    }
    // Fechas y medidas de los museos (en inglés) a español: solo las palabras fijas
    const _arFechaEs = s=>String(s||'').replace(/\bca\.\s*/g, 'h. ').replace(/\bB\.?C\.?E\.?\b|\bB\.C\./g, 'a. C.').replace(/\bA\.?D\.?\b|\bC\.?E\.?\b/g, 'd. C.').replace(/\bor later\b/g, 'o después').replace(/\bor earlier\b/g, 'o antes').replace(/\bcentury\b/g, 'siglo').replace(/\bmid-/g, 'mediados del ').replace(/\blate\b/g, 'finales del').replace(/\bearly\b/g, 'principios del');
    const _arMedEs = s=>String(s||'').replace(/\s*\([^)]*in\.?\)/g, '').replace(/\bH\.\s*/g, 'Alto ').replace(/\bW\.\s*/g, 'Ancho ').replace(/\bD\.\s*/g, 'Fondo ').replace(/\bL\.\s*/g, 'Largo ').replace(/\bDiam\.\s*/g, 'Diámetro ').replace(/\bOverall:\s*/g, '').replace(/\bTh\.\s*/g, 'Grosor ').replace(/(\d)\.(\d)/g, '$1,$2');
    async function arPieza(id, grupo){
      const D = await arObjetos(), x = D.porId.get(id); if(!x) return; _arVista(x);
      const m = D.M[x.m], p = D.P[x.a], f = arEsFav(id), el = document.getElementById('aro-cuerpo'), cors = !x.u;   // el Met redirige sus fotos y la redirección no da permiso para leer los colores
      const lug = String(m.q).startsWith('lugar:');
      el.innerHTML = `<div class="aro-hero"><div class="aro-pared" id="aro-pared"></div><button type="button" class="aro-cuadro aro-pieza" onclick="arZoom('${id}')" aria-label="Ampliar ${_escHtml(x.n)}">${_arImgTag(x, 1280, ' loading="eager" id="aro-img"'+(cors ? ' crossorigin="anonymous"' : ''))}<span class="aro-lupa">${_auIco('ampliar')}Ampliar</span></button></div>
        <div class="aro-info"><h1>${_escHtml(x.n)}</h1>
          <p class="aro-meta">${p ? `<button type="button" onclick="arPintor(${p.i})">${_escHtml(p.n)}</button>` : _escHtml(_arPintorTxt(D, x))}<span id="aro-fecha">${x.y ? ' · '+_arAno(x.y) : ''}</span></p>
          <p class="aro-museo">${lug ? `${_auIco('mundo')}${_escHtml(m.n)}${m.pais ? ' · '+_escHtml(m.pais) : ''}` : `<button type="button" onclick="arLista('m:${m.i}')">${_auIco('museo')}${_escHtml(m.n)}</button>${m.ciudad ? ' · '+_escHtml(m.ciudad) : ''}`}</p>
          <div class="rtj-chips"><button type="button" class="rtj-chip c" onclick="arLista('c:${x.col}')">${_escHtml(D.cols[x.col])}</button>${x.ep>=0 ? `<button type="button" class="rtj-chip" onclick="arLista('c:${x.col}',{ep:${x.ep}})">${_escHtml(D.epocas[x.ep])}</button>` : ''}${x.tipo>=0 ? `<button type="button" class="rtj-chip" onclick="arLista('c:${x.col}',{tipo:${x.tipo}})">${_escHtml(D.tipos[x.tipo])}</button>` : ''}</div>
          <div class="rtj-bot"><button type="button" class="rt-jugar grande ar-btn" onclick="arZoom('${id}')">${_auIco('ampliar')}Verla a pantalla completa</button><button type="button" class="au-ico au-fav${f ? ' on' : ''}" data-arfav="${id}" aria-pressed="${f}" aria-label="Favorito" onclick="arFav('${id}')">${_auIco('corazon')}</button><button type="button" class="au-ico" aria-label="Compartir" onclick="arCompartir('${id}')">${_auIco('compartir')}</button></div>
          <div id="aro-fotos"></div><div id="aro-wiki"></div><div id="aro-datos"></div><div id="aro-tam"></div><div id="aro-color"></div>
          <p class="ar-cred" id="aro-cred">${!x.u ? '' : x.u[0]==='m' ? `Foto: <a href="https://www.metmuseum.org/art/collection/search/${id.slice(1)}" target="_blank" rel="noopener">The Metropolitan Museum of Art</a>, de dominio público (CC0)` : `Foto: <a href="https://www.clevelandart.org/art/${_escHtml(x.u.slice(2).split('/')[0])}" target="_blank" rel="noopener">Cleveland Museum of Art</a>, de dominio público (CC0)`}</p>
        </div><div id="aro-mas"></div><div id="aro-par"></div><div id="aro-mus"></div><div id="aro-epoca"></div>`;
      irA('p-arte-obra'); scrollTo({top:0});
      const img = document.getElementById('aro-img');
      const conImg = fn=>{ if(img.complete && img.naturalWidth) fn(); else img.addEventListener('load', fn, {once:true}); };
      if(cors) conImg(()=>_arColores(img, x));
      document.getElementById('aro-pared').style.backgroundImage = `url("${arImg(x, 330).replace(/"/g, '%22')}")`;
      const F = await _arFichaOb(id); if(document.getElementById('aro-cuerpo')!==el || !el.contains(img)) return;
      if(F.fecha) document.getElementById('aro-fecha').textContent = ' · '+_arFechaEs(F.fecha);
      // Más fotos de la misma pieza (el Met suele tener varias: de frente, de lado, por detrás)
      if(F.fotos && F.fotos.length) document.getElementById('aro-fotos').innerHTML = `<div class="ar-sec"><h3>${_auIco('cuadro')}Más fotos</h3><div class="ar-fotos">${F.fotos.map((u,i)=>`<button type="button" onclick="arZoom('${id}',${i})" aria-label="Ver la foto ${i+2} a pantalla completa">${_arImgTag({u:'m:'+u, n:x.n}, 330)}</button>`).join('')}</div></div>`;
      const dat = [F.fecha ? ['Fecha', _arFechaEs(F.fecha)] : null, x.ep>=0 ? ['Época', D.epocas[x.ep]] : null, F.per && F.per!==D.epocas[x.ep] && x.col===0 ? ['Periodo', F.per] : null, F.din ? ['Dinastía', F.din] : null,
        F.mat ? ['Material', F.mat, 'en'] : null, F.med ? ['Medidas', _arMedEs(F.med), 'en'] : null, x.tipo>=0 ? ['Tipo', D.tipos[x.tipo]] : (F.nom ? ['Tipo', F.nom, 'en'] : null), F.cult ? ['Cultura', F.cult, 'en'] : null,
        F.lugar ? [lug ? 'Dónde está' : 'Procede de', F.lugar] : null, !lug ? ['Museo', m.n + (m.ciudad ? ', '+m.ciudad : '') + (F.sala ? ' · sala '+F.sala : '')] : null].filter(Boolean);
      document.getElementById('aro-datos').innerHTML = `<div class="rtj-datos">${dat.map(([k,v,l])=>`<span><b>${k}</b><span${l ? ` lang="${l}"` : ''}>${_escHtml(String(v))}</span></span>`).join('')}</div>`;
      if(x.al>0) conImg(()=>{ if(img.naturalWidth) _arTamano(x.al, x.al*img.naturalWidth/img.naturalHeight, x, 'La pieza'); });
      if(F.wiki || F.wen) _arWiki(F.wiki ? 'es' : 'en', F.wiki || F.wen).then(w=>_arWikiPintar('aro-wiki', w, F.wiki ? 'es' : 'en', F.wiki || F.wen));
      else if(F.texto) document.getElementById('aro-wiki').innerHTML = `<div class="ar-wiki"><p class="ar-wiki-en">Lo que cuenta el museo, en inglés</p><p lang="en">${_escHtml(F.texto)}</p></div>`;
      // Fotos de Commons: su autor y su licencia
      if(F.foto) fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=extmetadata&titles=File:${encodeURIComponent(F.foto)}`).then(r=>r.json()).then(j=>{
        const ii = Object.values(j.query.pages)[0].imageinfo?.[0]?.extmetadata || {}, txt = h=>{ const d = document.createElement('div'); d.innerHTML = h||''; return d.textContent.trim(); };
        const c = document.getElementById('aro-cred'); if(!c) return;
        c.innerHTML = `Foto: ${_escHtml(txt(ii.Artist?.value) || 'Wikimedia Commons')}${ii.LicenseShortName ? ' · '+_escHtml(txt(ii.LicenseShortName.value)) : ''} · <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(F.foto)}" target="_blank" rel="noopener">Wikimedia Commons</a>${F.wd ? ` · Datos: <a href="https://www.wikidata.org/wiki/${F.wd}" target="_blank" rel="noopener">Wikidata</a>` : ''}`;
      }).catch(()=>{});
      if(p && p.obras.length>1) _arFila(D, 'aro-mas', 'Más de '+p.n, p.obras.length+' obras en ArteMood', p.obras.filter(y=>y!==x), 'mas', `arPintor(${p.i})`, 'Ver su obra');
      _arFila(D, 'aro-par', 'Si te gusta esta pieza…', 'Parecidas, de cualquier museo del mundo', _arParecidosOb(D, x), 'par');
      if(!lug) _arFila(D, 'aro-mus', 'Más piezas en '+m.n, '', m.obras.filter(y=>y!==x && y.obj && y.col===x.col).slice(0,30), 'mus', `arLista('m:${m.i}')`, 'Todo el museo');
      if(x.ep>=0) _arFila(D, 'aro-epoca', D.epocas[x.ep], 'De la misma época', D.OB.filter(y=>y!==x && y.ep===x.ep && y.col===x.col).slice(0,30), 'epoca', `arLista('c:${x.col}',{ep:${x.ep}})`, 'Toda la época');
    }
    // Piezas parecidas: misma colección, mismo tipo y época, mismo ánimo; de cualquier museo (como mucho 3 del mismo)
    function _arParecidosOb(D, x){
      const pop = Math.log2(1+x.sl), cuenta = {};
      return D.OB.filter(y=>y!==x && y.col===x.col).map(y=>{
        const tp = y.tipo>=0 && y.tipo===x.tipo, ep = y.ep>=0 && y.ep===x.ep, bt = x.b & y.b ? _arBits(x.b & y.b) : 0;
        if(!tp && !ep && !bt) return null;
        return {y, s:(tp ? 3 : 0) + (ep ? 2 : 0) + bt*1.5 + (y.m!==x.m ? .6 : 0) + Math.log2(1+y.sl)*.8 - Math.abs(Math.log2(1+y.sl)-pop)*.1};
      }).filter(Boolean).sort((a,b)=>b.s-a.s).filter(o=>(cuenta[o.y.m] = (cuenta[o.y.m]||0)+1)<=3).slice(0,24).map(o=>o.y);
    }
    const _arCm = v=>Number(v).toLocaleString('es', {maximumFractionDigits:1});
    function _arParecidos(D, x){
      const tem = new Set(x.t), pop = Math.log2(1+x.sl);
      return D.O.filter(y=>y!==x && y.a!==x.a && !y.obj).map(y=>{
        const mv = y.mov.filter(v=>x.mov.includes(v)).length, gn = y.gen.filter(v=>x.gen.includes(v)).length, tm = y.t.filter(v=>tem.has(v)).length, bt = x.b & y.b ? _arBits(x.b & y.b) : 0;
        if(!mv && !gn && !tm && !bt) return null;
        return {y, s:mv*3 + gn*2 + tm*1.2 + bt + Math.log2(1+y.sl)*.9 - Math.abs((y.y||x.y||0)-(x.y||y.y||0))/45 - Math.abs(Math.log2(1+y.sl)-pop)*.15};
      }).filter(Boolean).sort((a,b)=>b.s-a.s).slice(0,40).filter((o,i,l)=>l.findIndex(z=>z.y.a===o.y.a)>=i-0 && l.slice(0,i).filter(z=>z.y.a===o.y.a).length<2).slice(0,24).map(o=>o.y);
    }
    const _arBits = n=>{ let c = 0; while(n){ c += n&1; n >>>= 1; } return c; };

    // Tamaño real: el cuadro junto a una persona de 1,70 m
    function _arTamano(al, an, x, que){
      const alto = Math.max(al, 170), esc = 150/alto, w = an*esc, h = al*esc, ph = 170*esc, pw = ph/2, ancho = w + pw + 30;
      document.getElementById('aro-tam').innerHTML = `<div class="ar-sec"><h3>${_auIco('regla')}Su tamaño de verdad</h3><div class="ar-tam"><svg viewBox="0 0 ${ancho.toFixed(1)} 172" role="img" aria-label="${que || 'El cuadro'} mide ${_arCm(al)} por ${_arCm(an)} centímetros; al lado, una persona de 1,70 metros">
        <path transform="translate(0 ${(156-ph).toFixed(1)}) scale(${(ph/48).toFixed(4)})" fill="currentColor" opacity=".5" d="M12 0a5 5 0 110 10 5 5 0 010-10zM6 12h12a3 3 0 013 3v13h-3.500v20h-4V31h-3v17h-4V28H3V15a3 3 0 013-3z"/>
        <image href="${_escHtml(arImg(x, 330))}" x="${(pw+30).toFixed(1)}" y="${(156-h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="none"/><rect x="${(pw+30).toFixed(1)}" y="${(156-h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="none" stroke="#c9a24a" stroke-width="1.500"/>
        <path d="M0 156.5H${ancho.toFixed(1)}" stroke="currentColor" opacity=".3"/><text x="${(pw/2).toFixed(1)}" y="169" text-anchor="middle" fill="currentColor" opacity=".7" font-size="10" font-weight="700" font-family="system-ui,sans-serif">1,70 m</text></svg><p>${_arCm(al)} × ${_arCm(an)} cm${al>=200 || an>=300 ? '. Enorme: más alto que una persona.' : al<=40 && an<=40 ? '. Cabe en las manos.' : ''}</p></div></div>`;
    }
    // Sus colores, sacados de la propia imagen (Commons deja leerla)
    function _arColores(img, x){
      try{
        const c = document.createElement('canvas'), w = 48, h = Math.max(1, Math.round(48*img.naturalHeight/img.naturalWidth)); c.width = w; c.height = h; const g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(img, 0, 0, w, h);
        const d = g.getImageData(0, 0, w, h).data, cajas = new Map();
        for(let i=0;i<d.length;i+=4){ const k = (d[i]>>5)<<6 | (d[i+1]>>5)<<3 | (d[i+2]>>5); const o = cajas.get(k) || {n:0, r:0, g:0, b:0}; o.n++; o.r += d[i]; o.g += d[i+1]; o.b += d[i+2]; cajas.set(k, o); }
        const L = [...cajas.values()].sort((a,b)=>b.n-a.n).map(o=>[o.r/o.n, o.g/o.n, o.b/o.n]), P = [];
        for(const c1 of L){ if(P.every(c2=>Math.hypot(c1[0]-c2[0], c1[1]-c2[1], c1[2]-c2[2])>48)) P.push(c1); if(P.length>=6) break; }
        const hex = c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
        const el = document.getElementById('aro-color'); if(!el || !P.length) return;
        el.innerHTML = `<div class="ar-sec"><h3>${_auIco('pincel')}Su paleta</h3><div class="ar-paleta">${P.map(c=>`<span style="--c:${hex(c)}"><i></i><small>${hex(c)}</small></span>`).join('')}</div></div>`;
        document.getElementById('aro-pared').style.setProperty('--pared', hex(P[0]));
      }catch(e){}
    }
    // Películas: se buscan en TMDB por título y año; si coincide, se abre su ficha de CineMood
    const _arPeliBtn = f=>`<button type="button" class="ar-peli" onclick="arPeli(this)" data-t="${_escHtml(f[0])}" data-y="${f[1]||''}">${_auIco('cine')}<b>${_escHtml(f[0])}</b>${f[1] ? `<small>${f[1]}</small>` : ''}</button>`;
    async function arPeli(b){
      const t = b.dataset.t, y = +b.dataset.y||0; b.disabled = true;
      try{
        const j = await _tmdbJson('/search/movie&query='+encodeURIComponent(t)+'&language=es-ES'), n = s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
        const l = (j.results||[]).filter(r=>[r.title, r.original_title].some(z=>n(z)===n(t)) || (y && String(r.release_date||'').startsWith(String(y)))).sort((a,b)=>(y && String(b.release_date||'').startsWith(String(y))) - (y && String(a.release_date||'').startsWith(String(y))) || (b.vote_count||0)-(a.vote_count||0));
        if(l[0]) abrirDetalle({...l[0], _tipo:'movie'}); else _aviso('No encuentro «'+t+'» en CineMood');
      }catch(e){ _aviso('No se ha podido buscar la película', true); }
      b.disabled = false;
    }
    async function arCompartir(id){
      const D = await arDe(id), x = D.porId.get(id); if(!x) return; const t = `${x.n} · ${_arPintorTxt(D, x)}`;
      const u = !x.u ? 'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(x.f) : x.u[0]==='m' ? 'https://www.metmuseum.org/art/collection/search/'+id.slice(1) : 'https://www.clevelandart.org/art/'+x.u.slice(2).split('/')[0];
      try{ if(navigator.share){ await navigator.share({title:t, text:t+' (ArteMood)', url:u}); return; } await navigator.clipboard.writeText(t+' '+u); _aviso('Enlace copiado'); }catch(e){}
    }

    // ── Wikipedia: el resumen del artículo (en español; si no hay, el inglés) ──
    const _arWikiC = new Map();
    function _arWiki(lang, titulo){
      const k = lang+':'+titulo; if(_arWikiC.has(k)) return _arWikiC.get(k);
      const p = fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titulo)}`).then(r=>r.ok ? r.json() : null).catch(()=>null);
      _arWikiC.set(k, p); return p;
    }
    function _arWikiPintar(elId, w, lang, titulo){
      const el = document.getElementById(elId); if(!el || !w || !w.extract) return;
      el.innerHTML = `<div class="ar-wiki">${lang==='en' ? '<p class="ar-wiki-en">Solo hay artículo en la Wikipedia en inglés</p>' : ''}<p lang="${lang}"${w.extract.length>420 ? ' class="corto"' : ''}>${_escHtml(w.extract)}</p>${w.extract.length>420 ? '<button type="button" class="ar-leer" onclick="this.previousElementSibling.classList.remove(\'corto\');this.remove()">Leer más</button>' : ''}<a href="https://${lang}.wikipedia.org/wiki/${encodeURIComponent(titulo)}" target="_blank" rel="noopener">${_auIco('mundo')}Leer el artículo completo${lang==='en' ? ' (en inglés)' : ''}</a><small>Texto de Wikipedia (CC BY-SA)</small></div>`;
    }

    // ══ A PANTALLA COMPLETA, CON ZOOM ════════════════════════════════════
    // El cuadro se pinta en un lienzo del tamaño de la pantalla y solo se dibuja la parte que se ve. Antes era una imagen
    // ampliada con CSS: en el iPhone, a mucho zoom, Safari necesitaba capas enormes y se cerraba por falta de memoria.
    const ARZ = {s:1, x:0, y:0, p:new Map(), el:null, cv:null, img:null, raf:0, anim:null};
    const _ARZ_MAX_PX = 20e6;   // como mucho unos 20 megapíxeles decodificados (≈80 MB)
    async function arZoom(id, foto){
      const D = await arDe(id); let x = D.porId.get(id); if(!x) return;
      if(foto!=null){ const F = await _arFichaOb(id); if(F.fotos && F.fotos[foto]) x = {...x, u:'m:'+F.fotos[foto]}; }
      let z = document.getElementById('ar-zoom');
      if(!z){ z = document.createElement('div'); z.id = 'ar-zoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); document.body.appendChild(z); }
      z.innerHTML = `<div class="arz-lienzo" id="arz-lienzo"><canvas id="arz-cv" role="img" aria-label="${_escHtml(x.n)}"></canvas></div>
        <div class="arz-cab"><div><b>${_escHtml(x.n)}</b><small>${_escHtml(_arSub(D, x))}</small></div><button type="button" class="au-ico" onclick="arZoomCerrar()" aria-label="Cerrar">${_auIco('x')}</button></div>
        <p class="arz-pista" id="arz-pista">Pellizca o toca dos veces para acercarte</p><span class="arz-carga" id="arz-carga">Cargando a toda resolución…</span>`;
      z.classList.add('on'); document.body.classList.add('en-arz'); z.setAttribute('aria-label', x.n);
      Object.assign(ARZ, {s:1, x:0, y:0, el:document.getElementById('arz-lienzo'), cv:document.getElementById('arz-cv'), img:null, anim:null}); ARZ.p.clear(); _arzMedir();
      const fin = ()=>document.getElementById('arz-carga')?.remove();
      const cargar = (src, ok, mal)=>{ const im = new Image(); im.referrerPolicy = 'no-referrer'; im.decoding = 'async'; im.onload = ()=>{ if(ARZ.cv && ARZ.cv.isConnected) ok(im); }; im.onerror = mal; im.src = src; return im; };
      // Primero la de 960 (suele estar en caché); con su forma se elige la grande: 3840 si no pasa de ~20 Mpx, si no 1920
      cargar(arImg(x, 960), im=>{ if(!ARZ.img) { ARZ.img = im; _arzPintar(); }
        const r = im.naturalHeight / im.naturalWidth;
        // Met: su original puede pasar de 40 Mpx y cerrar Safari, así que se queda en su tamaño web; Cleveland: su «print» (unos 3.400 px)
        const anchos = x.u ? (x.u[0]==='v' ? [1920] : []) : (3840*3840*r <= _ARZ_MAX_PX ? [3840, 1920] : [1920]); let k = 0;
        const sig = ()=>{ if(k < anchos.length) cargar(arImg(x, anchos[k++]), g=>{ ARZ.img = g; _arzPintar(); fin(); }, sig);
          else if(im.naturalWidth >= 960 || (x.u && x.u[0]==='m')) fin();   // ya es el original o casi; del Met no se baja el original
          else cargar(arImg(x), g=>{ if(g.naturalWidth*g.naturalHeight <= _ARZ_MAX_PX){ ARZ.img = g; _arzPintar(); } fin(); }, fin); };
        sig();
      }, ()=>cargar(arImg(x), g=>{ if(g.naturalWidth*g.naturalHeight <= _ARZ_MAX_PX){ ARZ.img = g; _arzPintar(); } fin(); }, fin));
      _arzManos(ARZ.el); history.pushState({...(history.state||{}), arz:1}, ''); setTimeout(()=>document.getElementById('arz-pista')?.classList.add('fuera'), 2600);
    }
    function arZoomCerrar(atras){ const z = document.getElementById('ar-zoom'); if(!z || !z.classList.contains('on')) return; z.classList.remove('on'); document.body.classList.remove('en-arz'); z.innerHTML = ''; ARZ.img = null; ARZ.cv = null; cancelAnimationFrame(ARZ.raf); if(!atras && history.state?.arz) history.back(); }
    addEventListener('popstate', ()=>{ if(document.getElementById('ar-zoom')?.classList.contains('on')) arZoomCerrar(true); });
    addEventListener('keydown', e=>{ if(e.key==='Escape') arZoomCerrar(); });
    addEventListener('resize', ()=>{ if(ARZ.cv && ARZ.cv.isConnected){ _arzMedir(); _arzLimitar(); _arzPintar(); } });
    // El lienzo, a la densidad de la pantalla (como mucho 2×: a 3× ocupa más del doble y no se nota)
    function _arzMedir(){ const c = ARZ.cv; if(!c) return; const r = ARZ.el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio||1); ARZ.W = r.width; ARZ.H = r.height; ARZ.d = d; c.width = Math.round(r.width*d); c.height = Math.round(r.height*d); c.style.width = r.width+'px'; c.style.height = r.height+'px'; }
    // Tamaño del cuadro en pantalla con zoom 1 (encajado, con un margen para la cabecera)
    function _arzBase(){ const im = ARZ.img; if(!im) return [0, 0]; const f = Math.min(ARZ.W/im.naturalWidth, (ARZ.H-8)/im.naturalHeight); return [im.naturalWidth*f, im.naturalHeight*f]; }
    function _arzPintar(){ cancelAnimationFrame(ARZ.raf); ARZ.raf = requestAnimationFrame(()=>{
      const c = ARZ.cv, im = ARZ.img; if(!c || !im) return; const g = c.getContext('2d'), [bw, bh] = _arzBase(), w = bw*ARZ.s, h = bh*ARZ.s;
      g.setTransform(ARZ.d, 0, 0, ARZ.d, 0, 0); g.clearRect(0, 0, ARZ.W, ARZ.H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(im, ARZ.W/2 - w/2 + ARZ.x, ARZ.H/2 - h/2 + ARZ.y, w, h); }); }
    function _arzLimitar(){ const [bw, bh] = _arzBase(), mx = Math.max(0, (bw*ARZ.s - ARZ.W)/2), my = Math.max(0, (bh*ARZ.s - ARZ.H)/2); ARZ.x = Math.max(-mx, Math.min(mx, ARZ.x)); ARZ.y = Math.max(-my, Math.min(my, ARZ.y)); }
    function _arzZoom(k, cx, cy){ const r = ARZ.el.getBoundingClientRect(), s0 = ARZ.s, s1 = Math.max(1, Math.min(8, s0*k)), ox = cx - r.left - r.width/2, oy = cy - r.top - r.height/2;
      ARZ.x = ox - (ox - ARZ.x)*s1/s0; ARZ.y = oy - (oy - ARZ.y)*s1/s0; ARZ.s = s1; _arzLimitar(); _arzPintar(); }
    // Doble toque: acercar ×3 donde se toca, o volver a encajar; con una transición corta
    function _arzIr(s, x, y){ const a = {s:ARZ.s, x:ARZ.x, y:ARZ.y}, t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 240;
      const paso = t=>{ const k = dur ? Math.min(1, (t-t0)/dur) : 1, e = 1 - Math.pow(1-k, 3); ARZ.s = a.s + (s-a.s)*e; ARZ.x = a.x + (x-a.x)*e; ARZ.y = a.y + (y-a.y)*e; _arzPintar(); if(k<1 && ARZ.cv) ARZ.anim = requestAnimationFrame(paso); };
      cancelAnimationFrame(ARZ.anim); ARZ.anim = requestAnimationFrame(paso); }
    function _arzManos(el){
      let ult = 0, d0 = 0, prev = null;
      el.onpointerdown = e=>{ try{ el.setPointerCapture(e.pointerId); }catch(_){} cancelAnimationFrame(ARZ.anim); ARZ.p.set(e.pointerId, [e.clientX, e.clientY]); if(ARZ.p.size===2){ const [a,b] = [...ARZ.p.values()]; d0 = Math.hypot(a[0]-b[0], a[1]-b[1]); } prev = [e.clientX, e.clientY];
        const t = Date.now(); if(ARZ.p.size===1 && t-ult<300){
          if(ARZ.s>1.2) _arzIr(1, 0, 0);
          else { const r = el.getBoundingClientRect(), ox = e.clientX - r.left - r.width/2, oy = e.clientY - r.top - r.height/2, s1 = 3, [bw, bh] = _arzBase();
            let nx = ox - ox*s1, ny = oy - oy*s1; const mx = Math.max(0, (bw*s1 - ARZ.W)/2), my = Math.max(0, (bh*s1 - ARZ.H)/2); nx = Math.max(-mx, Math.min(mx, nx)); ny = Math.max(-my, Math.min(my, ny)); _arzIr(s1, nx, ny); }
          ult = 0; } else ult = t; };
      el.onpointermove = e=>{ if(!ARZ.p.has(e.pointerId)) return; ARZ.p.set(e.pointerId, [e.clientX, e.clientY]);
        if(ARZ.p.size===2){ const [a,b] = [...ARZ.p.values()], d = Math.hypot(a[0]-b[0], a[1]-b[1]); if(d0>0) _arzZoom(d/d0, (a[0]+b[0])/2, (a[1]+b[1])/2); d0 = d; }
        else if(ARZ.p.size===1 && prev){ ARZ.x += e.clientX-prev[0]; ARZ.y += e.clientY-prev[1]; _arzLimitar(); _arzPintar(); }
        prev = [e.clientX, e.clientY]; };
      el.onpointerup = el.onpointercancel = e=>{ ARZ.p.delete(e.pointerId); d0 = 0; const q = [...ARZ.p.values()][0]; prev = q ? [...q] : null; };
      el.onwheel = e=>{ e.preventDefault(); _arzZoom(e.deltaY<0 ? 1.15 : 1/1.15, e.clientX, e.clientY); };
    }

    // ══ MUSEOS: EL GLOBO Y LA LISTA ══════════════════════════════════════
    const _arM = {g:null, n:0};
    const GLOBO_ORO = {halo:['rgba(230,180,80,.34)','rgba(220,170,70,.10)','rgba(217,164,65,0)'], pts:['rgba(240,195,100,.85)','rgba(255,215,130,1)','rgba(170,150,120,.55)','rgba(220,200,160,.8)'], brillo:['rgba(230,170,60,.14)','rgba(200,140,255,.08)']};
    let GloboArte = null;
    async function _globoArte(){
      if(GloboArte) return GloboArte; if(typeof Globo==='undefined') await cargarModulo('radiomundo');
      GloboArte = class extends Globo {
        constructor(cv, op){ super(cv, {pal:GLOBO_ORO, ...op}); }
        async empezar(){ if(this.vivo) return; this.vivo = true; const [W, D] = await Promise.all([_mundoDatos(), arObjetos().catch(()=>arDatos())]);
          const L = D.M.filter(m=>m.obras.length && (m.la || m.lo)), n = L.length, G = {n, P:new Float32Array(n*3), N:new Uint16Array(n), G:new Float32Array(n*2), K:L.map(m=>m.i)};
          L.forEach((m,i)=>{ const a = m.la*Math.PI/180, b = m.lo*Math.PI/180; G.P.set([Math.cos(a)*Math.cos(b), Math.cos(a)*Math.sin(b), Math.sin(a)], i*3); G.G[i*2] = m.la; G.G[i*2+1] = m.lo; G.N[i] = Math.min(65000, 40+m.obras.length); });
          this.D = {...G, tierra:W.tierra}; this.sol = _solAhora(); this.medir(); this.pedir(); }
        museo(p){ const D = this.D; for(let i=0;i<D.n;i++) if(D.G[i*2]===p.la && D.G[i*2+1]===p.lo) return D.K[i]; return -1; }
      };
      return GloboArte;
    }
    async function arMuseosAbrir(){
      _arMuseosLista();
      if(!_arM.g){ try{ _arM.g = new (await _globoArte())(document.getElementById('arm-cv'), {z:1, r:.47, alParar:_arMuseoParado, alTocar:()=>document.getElementById('p-arte-museos').classList.add('tocado')}); }catch(e){ return; } }
      const primera = !_arM.g.D; try{ await _arM.g.empezar(); }catch(e){ document.getElementById('arm-sitio').textContent = 'No se ha podido cargar el globo'; return; }
      if(primera){ _arM.g.la = .3; _arM.g.lo = -1; _arM.g.a(40.41, -3.69, 1500); }
    }
    function _arGloboParar(){ if(_arM.g) _arM.g.parar(); }
    function arMuseoAzar(){ if(_arM.g){ document.getElementById('p-arte-museos').classList.add('tocado'); _arM.g.azar(); } }
    async function _arMuseoParado(p){
      const n = ++_arM.n, t = document.getElementById('arm-sitio'), s = document.getElementById('arm-sub'), l = document.getElementById('arm-obras');
      if(!p){ t.textContent = 'Mar abierto'; s.textContent = 'Aquí no hay ningún museo. Sigue girando.'; l.innerHTML = ''; return; }
      const D = await arDatos(), m = D.M[_arM.g.museo(p)]; if(!m || n!==_arM.n) return; _arM.ult = m.i;
      t.textContent = m.n; s.textContent = [m.ciudad, m.pais].filter(Boolean).join(', ') + ' · ' + m.obras.length.toLocaleString('es') + ' obras';
      _arFila(D, l, 'Lo más conocido', '', m.obras.slice(0,24), 'globo', `arLista('m:${m.i}')`, 'Todo el museo');
      l.insertAdjacentHTML('beforeend', _ar360Fila(D, null, m.q));
    }
    function arMuseoEntrar(){ if(_arM.ult>=0 && _arM.ult!=null) arLista('m:'+_arM.ult); }
    async function _arMuseosLista(){
      const el = document.getElementById('arm-lista'); if(el.dataset.ok) return; let D; try{ D = await arObjetos().catch(()=>arDatos()); }catch(e){ return; } el.dataset.ok = '1';
      el.innerHTML = _ar360Fila(D, null, null) + Object.entries(AR_REGION).map(([r, nom])=>{ const L = D.M.filter(m=>m.r===r && m.obras.length && !String(m.q).startsWith('lugar:')).sort((a,b)=>b.obras.length-a.obras.length); if(!L.length) return '';
        return `<div class="desc-fila">${auFilaCab(nom, L.length+' '+(L.length===1 ? 'museo' : 'museos'))}<div class="ar-mus grande">${L.map(m=>`<button type="button" onclick="arLista('m:${m.i}')"><span class="ar-mus-img">${_arImgTag(m.obras[0], 330)}</span><span><b>${_escHtml(m.n)}</b><small>${_escHtml([m.ciudad, m.pais].filter(Boolean).join(', '))} · ${m.obras.length.toLocaleString('es')} obras</small></span></button>`).join('')}</div></div>`; }).join('');
    }

    // ══ EXPLORAR ═════════════════════════════════════════════════════════
    async function _arExplora(){
      const el = document.getElementById('are-resto'); if(el.dataset.ok) return; let D; try{ D = await arDatos(); }catch(e){ el.innerHTML = '<p class="rk-ayuda">No se han podido cargar los cuadros.</p>'; return; } el.dataset.ok = '1';
      const temas = D.temas.map((t,i)=>({t, i, n:D.O.filter(x=>x.t.includes(i)).length})).filter(o=>o.n>=25 && !/^(retrato|pintura|de pie|sentado|varón|mujer|hombre)$/i.test(o.t)).slice(0,80);
      const gens = D.gens.map((g,i)=>({g, i, n:D.O.filter(x=>x.gen.includes(i)).length})).filter(o=>o.n>=20).slice(0,24);
      el.innerHTML = `<div id="are-masalla"></div><div class="desc-fila">${auFilaCab('Pintores', '', 'arPintores()', 'Todos')}<div class="desc-scroll ar-scroll">${D.P.filter(p=>p.obras.length>=5).slice(0,24).map(p=>_arPintorCard(D, p)).join('')}</div></div>
        <div class="desc-fila">${auFilaCab('Por estado de ánimo')}<div class="animos">${AR_ANIMOS.map(m=>_animo(m,'arAnimo')).join('')}</div></div>
        <div class="desc-fila">${auFilaCab('Géneros')}<div class="ar-aparece">${gens.map(o=>`<button type="button" onclick="arLista('g:${o.i}')">${_escHtml(_arMay(o.g))} <small>${o.n}</small></button>`).join('')}</div></div>
        <div class="desc-fila">${auFilaCab('Movimientos')}<div class="ar-aparece">${AR_MOVS.map(n=>D.movs.indexOf(n)).filter(i=>i>=0).map(i=>`<button type="button" onclick="arLista('v:${i}')">${_escHtml(_arMay(D.movs[i]))}</button>`).join('')}</div></div>
        <div class="desc-fila">${auFilaCab('Qué aparece en el cuadro', 'Cuadros con perros, con barcos, con la Luna…')}<div class="ar-aparece">${temas.map(o=>`<button type="button" onclick="arLista('t:${o.i}')">${_escHtml(_arMay(o.t))} <small>${o.n}</small></button>`).join('')}</div></div>
        <div class="desc-fila">${auFilaCab('Por siglos')}<div class="ar-aparece">${AR_SIGLOS.map((s,i)=>`<button type="button" onclick="arLista('s:${i}')">${s[2]}</button>`).join('')}</div></div>`;
      arObjetos().then(D=>_arMasAlla(D, document.getElementById('are-masalla'), false)).catch(()=>{});
    }
    let _arBT = 0;
    function arBuscar(q){
      clearTimeout(_arBT); _arBT = setTimeout(async ()=>{
        const res = document.getElementById('are-res'), resto = document.getElementById('are-resto'), n = s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
        const t = n(q).trim(); if(t.length<2){ res.innerHTML = ''; resto.hidden = false; return; } resto.hidden = true;
        const D = await arObjetos().catch(()=>arDatos()), pal = t.split(/\s+/);
        const P = D.P.filter(p=>p.obras.length && pal.every(w=>n(p.n).includes(w))).slice(0,12);
        const M = D.M.filter(m=>m.obras.length && pal.every(w=>n(m.n+' '+m.ciudad).includes(w)));
        const O = D.O.filter(x=>{ const s = n(x.n+' '+_arPintorTxt(D, x)); return pal.every(w=>s.includes(w)); }).slice(0,200);
        arGrupo('buscar', O);
        res.innerHTML = (P.length ? `<div class="desc-fila">${auFilaCab('Artistas')}<div class="desc-scroll ar-scroll">${P.map(p=>_arPintorCard(D, p)).join('')}</div></div>` : '')
          + (M.length ? `<div class="desc-fila">${auFilaCab('Museos')}<div class="desc-scroll ar-scroll">${M.map(_arMuseoCard).join('')}</div></div>` : '')
          + (O.length ? `<div class="desc-fila">${auFilaCab('Obras', O.length>=200 ? 'Las 200 más conocidas' : O.length+' encontradas')}<div class="ar-rejilla">${O.slice(0,80).map(x=>arCard(D, x, 'buscar')).join('')}</div></div>` : '')
          || '<p class="au-vacio">No hay ninguna obra, artista ni museo con ese nombre.</p>';
      }, 180);
    }

    // ══ MIS OBRAS ════════════════════════════════════════════════════════
    let _arMiTab = 'fav';
    function arMiosTab(t){ _arMiTab = t; arMiosPintar(); }
    async function arMiosPintar(){
      document.getElementById('armi-tabs').innerHTML = [['fav','Favoritas'],['rec','Vistas hace poco']].map(([k,n])=>`<button type="button" class="${_arMiTab===k ? 'on' : ''}" onclick="arMiosTab('${k}')">${n}</button>`).join('');
      const el = document.getElementById('armi-lista'); let D; try{ D = await (arIds(_arMiTab==='fav' ? 'artefav' : 'arterec').some(i=>!i.startsWith('a')) ? arObjetos().catch(()=>arDatos()) : arDatos()); }catch(e){ el.innerHTML = '<p class="rk-ayuda">No se han podido cargar los cuadros.</p>'; return; }
      const l = arIds(_arMiTab==='fav' ? 'artefav' : 'arterec').map(id=>D.porId.get(id)).filter(Boolean); arGrupo('mios', l);
      el.innerHTML = l.length ? `<div class="ar-rejilla">${l.map(x=>arCard(D, x, 'mios')).join('')}</div>` : `<p class="au-vacio">${_arMiTab==='fav' ? 'Aún no tienes obras favoritas. Toca el corazón de cualquier cuadro y aparecerá aquí, en todos tus aparatos.' : 'Aún no has abierto ningún cuadro.'}</p>`;
    }
