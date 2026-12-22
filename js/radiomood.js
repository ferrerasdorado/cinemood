// CineMood · RadioMood: emisoras de España (datos/radios-es.json, de TDTChannels) y del mundo (Radio Browser)
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    const _RB = ['https://de1.api.radio-browser.info', 'https://de2.api.radio-browser.info', 'https://all.api.radio-browser.info'];
    // Las que se ofrecen las primeras, además de las grandes cadenas
    const _RADIO_FIJAS = [{t:'r', id:'rb:960d5540-0601-11e8-ae97-52543be04c81', n:'Rock Antenne Alternative', l:'https://www.rockantenne.de/logos/rock-antenne/apple-touch-icon.png', u:'https://stream.rockantenne.de/alternative', g:'Alemania · Rock alternativo', w:'https://www.rockantenne.de'}];
    const RADIO_MOMENTOS = [
      {k:'cine', n:'Bandas sonoras', s:'Música de película', tags:['soundtrack','soundtracks','film music'], c:'#ff3b30', i:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 5v14M16 5v14M3 9.500h5M3 14.500h5M16 9.500h5M16 14.500h5"/>'},
      {k:'foco', n:'Concentrarme', s:'Sin voces', tags:['lofi','ambient','study'], c:'#7cb4ff', i:'<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01"/>'},
      {k:'cena', n:'Una cena', s:'Jazz y lounge', tags:['jazz','lounge','bossa nova'], c:'#e7b44c', i:'<path d="M7 3h10l-1 7a4 4 0 01-8 0zM12 14v6M8.500 20h7"/>'},
      {k:'dormir', n:'Dormir', s:'Se apaga en 30 min', tags:['sleep','relax','ambient'], c:'#b79cff', i:_AUI.luna, temp:30},
      {k:'pilas', n:'Ponerme las pilas', s:'Dance y éxitos', tags:['workout','dance','edm'], c:'#5be8a4', i:'<path d="M13 3L5 13.500h6L10 21l8.500-11h-6z"/>'},
      {k:'coche', n:'En la carretera', s:'Rock de siempre', tags:['classic rock','80s','rock'], c:'#ff7a3d', i:'<path d="M4 16v-3l2-5.500h12L20 13v3zM4 13h16M7 16v2M17 16v2"/>'}
    ];
    const RADIO_GENEROS = [['Rock','rock'],['Alternativo','alternative'],['Pop','pop'],['Indie','indie'],['Metal','metal'],['Años 80','80s'],['Años 90','90s'],['Electrónica','electronic'],['House','house'],['Techno','techno'],['Chill out','chillout'],['Jazz','jazz'],['Blues','blues'],['Soul y funk','soul'],['Hip hop','hip hop'],['Reggae','reggae'],['Reguetón','reggaeton'],['Latina','latin'],['Salsa','salsa'],['Flamenco','flamenco'],['Clásica','classical'],['Country','country'],['Noticias','news'],['Deportes','sports']];
    const _RADIO_COM = ['Andalucía','Aragón','P. de Asturias','Illes Balears','Canarias','Cantabria','Castilla-La Mancha','Castilla y León','Cataluña','C. Valenciana','Extremadura','Galicia','La Rioja','C. de Madrid','R. de Murcia','C. Foral de Navarra','País Vasco','Ceuta','Melilla'];
    const _comNombre = g => ({'P. de Asturias':'Asturias','Illes Balears':'Baleares','C. Valenciana':'Comunidad Valenciana','C. de Madrid':'Madrid','R. de Murcia':'Murcia','C. Foral de Navarra':'Navarra'}[g] || g);

    // ── Datos ──
    let _radioEsP = null;
    function radiosEs(){
      return _radioEsP || (_radioEsP = fetch('datos/radios-es.json').then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
        .then(j=>j.emisoras.map(e=>({t:'r', id:'es:'+e.i, n:e.n, l:e.l||'', u:e.u, h:e.h||0, g:_RADIO_COM.includes(e.g) ? _comNombre(e.g) : e.g==='Internacional' ? 'Internacional' : 'España', grupo:e.g, w:e.w||'', tdt:e.n, p:e.p||''})))
        .then(l=>{ window._radioLogos = new Map(l.filter(x=>x.l).map(x=>[_radioClave(x.n), x.l])); return l; })
        .catch(e=>{ _radioEsP = null; throw e; }));
    }
    const _rbCache = new Map();
    async function _rb(ruta){
      const c = _rbCache.get(ruta); if(c && Date.now()-c.t<18e5) return c.d;
      let err;
      for(const s of _RB){ try{ const r = await fetch(s+'/json/'+ruta, {signal:AbortSignal.timeout(9000)}); if(!r.ok) throw new Error('HTTP '+r.status); const d = await r.json(); _rbCache.set(ruta, {t:Date.now(), d}); return d; }catch(e){ err = e; } }
      throw err;
    }
    function _paisNombre(c){ try{ return new Intl.DisplayNames(['es'], {type:'region'}).of(c); }catch(e){ return c; } }
    const _TAG_ES = {...Object.fromEntries(RADIO_GENEROS.map(([n,t])=>[t,n])), '60s':'Años 60', '70s':'Años 70', '00s':'Años 2000'};
    function _rbItem(s){
      const tag = String(s.tags||'').split(',').map(x=>x.trim().toLowerCase()).map(x=>_TAG_ES[x]).find(Boolean);
      const n = String(s.name||'').replace(/^[\s_#\-.*|]+|[\s_|]+$/g,'').replace(/\s+/g,' ');
      const nuestro = s.countrycode==='ES' && window._radioLogos?.get(_radioClave(n));   // las españolas conocidas, con su logo bueno
      return {t:'r', id:'rb:'+s.stationuuid, n:n||'Emisora', l:nuestro || (/^https:/.test(s.favicon||'') ? s.favicon : ''), u:String(s.url_resolved||s.url||'').replace(/^http:/,'https:'), h:s.hls?1:0, g:[s.countrycode ? _paisNombre(s.countrycode) : '', tag].filter(Boolean).join(' · '), w:/^https?:/.test(s.homepage||'') ? s.homepage : ''};
    }
    const _radioClave = n => String(n).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'').replace(/(fm|radio|hd|128|192|320|kbps|mp3|aac)/g,'');
    function _radioUnicas(l){ const v = new Set(); return l.filter(x=>{ const k = _radioClave(x.n)||x.id; if(!x.u || v.has(k)) return false; v.add(k); return true; }); }
    async function radioMundo(p){
      const q = new URLSearchParams({hidebroken:'true', order:'clickcount', reverse:'true', limit:'120', is_https:'true', ...p}); if(!q.get('is_https')) q.delete('is_https');
      return _radioUnicas((await _rb('stations/search?'+q)).map(_rbItem));
    }
    // Recorre el directorio por páginas. Cada fuente es una consulta; se alternan para que ninguna tape a las demás.
    function radioPaginas(fuentes, porPag){
      const F = fuentes.map(p=>({p, o:0, fin:false})), ids = new Set(), nombres = new Set();
      return async ()=>{
        const vivas = F.filter(f=>!f.fin); if(!vivas.length) return {l:[], fin:true};
        const r = await Promise.allSettled(vivas.map(f=>{ const q = new URLSearchParams({hidebroken:'true', order:'clickcount', reverse:'true', is_https:'true', ...f.p, limit:porPag, offset:f.o}); if(!q.get('is_https')) q.delete('is_https'); return _rb('stations/search?'+q); }));
        if(r.every(x=>x.status==='rejected')) throw r[0].reason;
        const ls = r.map((x,i)=>{ if(x.status==='rejected') return []; vivas[i].o += porPag; if(x.value.length<porPag) vivas[i].fin = true; return x.value.map(_rbItem); }), l = [];
        for(let i=0;i<porPag;i++) ls.forEach(y=>{ const x = y[i]; if(!x || !x.u || ids.has(x.id)) return; ids.add(x.id); const k = _radioClave(x.n)||x.id; if(nombres.has(k)) return; nombres.add(k); l.push(x); });
        return {l, fin:F.every(f=>f.fin)};
      };
    }
    async function radioPorIds(ids){
      const fijas = _RADIO_FIJAS.filter(x=>ids.includes(x.id)), es = ids.filter(x=>x.startsWith('es:')), rb = ids.filter(x=>x.startsWith('rb:') && !fijas.some(f=>f.id===x));
      const a = es.length ? (await radiosEs()).filter(x=>es.includes(x.id)) : [];
      const b = rb.length ? (await _rb('stations/byuuid?uuids='+rb.map(x=>x.slice(3)).join(','))).map(_rbItem) : [];
      return [...a, ...fijas, ...b].sort((x,y)=>ids.indexOf(x.id)-ids.indexOf(y.id));
    }
    // Radio Browser ordena por escuchas: se le avisa de cada una (sin ningún dato tuyo)
    function radioContar(it){ if(it.id.startsWith('rb:')) fetch(_RB[0]+'/json/url/'+it.id.slice(3)).catch(()=>{}); }

    // ── Favoritas ──
    function radioEsFav(id){ return auLeer('emisoras', []).some(x=>x.id===id); }
    function radioFav(it){
      const l = auLeer('emisoras', []), i = l.findIndex(x=>x.id===it.id);
      if(i>=0) l.splice(i,1); else l.unshift(it);
      auGuardar('emisoras', l); auSubir();
      if(i>=0) _aviso(`${it.n} ya no está en tus favoritas.`); else _aviso(`${it.n}, en tus favoritas.`);
      document.querySelectorAll(`[data-fav="${CSS.escape(it.id)}"]`).forEach(b=>{ b.classList.toggle('on', i<0); b.setAttribute('aria-pressed', String(i<0)); });
      _radioPintarMias(); _auPintar(); if(typeof amlPintar==='function') amlPintar();
    }
    function radioFavTocar(id){ const it = _auReg.get(id); if(it) radioFav(it); }
    function radioFavActual(){ if(AU.item?.t==='r') radioFav(AU.item); }

    // ── Piezas ──
    function radioCard(x, grupo){ return `<div class="au-card" data-au="${_escHtml(x.id)}" role="button" tabindex="0" onclick="auTocar('${_escHtml(x.id)}','${grupo}')" aria-label="Escuchar ${_escHtml(x.n)}">${auArte(x)}${auOnda}<b>${_escHtml(x.n)}</b></div>`; }
    function radioFila(x, grupo){ const f = radioEsFav(x.id); return `<div class="au-fila" data-au="${_escHtml(x.id)}"><button type="button" class="au-fila-b" onclick="auTocar('${_escHtml(x.id)}','${grupo}')" aria-label="Escuchar ${_escHtml(x.n)}">${auArte(x)}<span class="au-fila-t"><b>${_escHtml(x.n)}</b><small>${_escHtml(x.g||'')}</small></span>${auOnda}</button><button type="button" class="au-ico au-fav${f ? ' on' : ''}" data-fav="${_escHtml(x.id)}" aria-pressed="${f}" aria-label="Favorita: ${_escHtml(x.n)}" onclick="radioFavTocar('${_escHtml(x.id)}')">${_auIco('corazon')}</button></div>`; }
    function _radioRow(id, tit, sub, l, accion){
      const el = document.getElementById(id); if(!el) return;
      if(!l || !l.length){ el.innerHTML = ''; return; }
      auGrupo(id, l); el.innerHTML = `<div class="desc-fila">${auFilaCab(tit, sub, accion)}<div class="desc-scroll">${l.slice(0,24).map(x=>radioCard(x, id)).join('')}</div></div>`;
    }

    // ══ PANTALLA ═════════════════════════════════════════════════════════
    function _auFallo(e, otra){ return `<div class="au-fallo"><p>${auError(e)}</p><button type="button" class="ml-secundario" onclick="${otra}">Volver a intentarlo</button></div>`; }
    // ── Listados (género, comunidad, país, momento) ──
    let _rlTurno = 0;
    async function radioLista(tit, modos, i){
      irA('p-radio-lista'); _radioListaPintar(tit, modos, i||0);
    }
    async function _radioListaPintar(tit, modos, i){
      const t = ++_rlTurno; window._rlAct = {tit, modos};
      document.getElementById('rl-tit').textContent = tit;
      document.getElementById('rl-modos').innerHTML = modos.length>1 ? `<div class="desc-modo">${modos.map((m,k)=>`<button type="button" class="${k===i ? 'on' : ''}" aria-pressed="${k===i}" onclick="_radioListaPintar(window._rlAct.tit, window._rlAct.modos, ${k})">${m.n}</button>`).join('')}</div>` : '';
      const el = document.getElementById('rl-lista'); auMasFin(el); el.innerHTML = '<span class="au-hueco fila"></span>'.repeat(7);
      try{
        const pag = modos[i].pag && modos[i].pag(), p1 = pag ? await pag() : null, pre = pag ? modos[i].pre||[] : [], ya = new Set(pre.map(x=>x.id));
        const l = pag ? [...pre, ...p1.l.filter(x=>!ya.has(x.id))] : await modos[i].f(); if(t!==_rlTurno) return;
        auGrupo('rl', l);
        el.innerHTML = l.length ? l.map(x=>radioFila(x,'rl')).join('') : `<p class="au-vacio">No hay emisoras aquí${modos.length>1 ? '. Prueba con «Todo el mundo».' : '.'}</p>`; _auPintar();
        if(pag && !p1.fin) auMas(el, async ()=>{ const r = await pag(); if(t!==_rlTurno) return true; const n = r.l.filter(x=>!ya.has(x.id)); l.push(...n); auGrupo('rl', l); el.insertAdjacentHTML('beforeend', n.map(x=>radioFila(x,'rl')).join('')); return r.fin; });
      }catch(e){ if(t===_rlTurno) el.innerHTML = _auFallo(e, `_radioListaPintar(window._rlAct.tit, window._rlAct.modos, ${i})`); }
    }
    function radioGrupo(g){ radioLista({Populares:'Las de siempre', Musicales:'Música en España'}[g]||g, [{n:'', f:async ()=>{ const l = (await radiosEs()).filter(x=>x.grupo===g); return g==='Populares' ? [..._RADIO_FIJAS, ...l] : l; }}]); }
    function radioComunidad(g){ radioLista(_comNombre(g), [{n:'', f:async ()=>(await radiosEs()).filter(x=>x.grupo===g).sort((a,b)=>a.n.localeCompare(b.n,'es'))}]); }
    function radioGenero(tag){
      radioLista(_TAG_ES[tag]||tag, [{n:'Todo el mundo', pre:tag==='alternative' ? _RADIO_FIJAS : [], pag:()=>radioPaginas([{tag}], 100)}, {n:'España', pag:()=>radioPaginas([{tag, countrycode:'ES'}], 100)}]);
    }
    function radioMomento(k){
      const m = RADIO_MOMENTOS.find(x=>x.k===k); radioLista(m.n, [{n:'', pag:()=>radioPaginas(m.tags.map(tag=>({tag})), 40)}]);
      if(m.temp){ auTemporizador(m.temp); _aviso(`Lo que pongas se apagará solo en ${m.temp} minutos.`); }
    }
    async function radioSorpresa(){
      const b = document.getElementById('radio-azar'); b.disabled = true;
      try{ const l = await radioMundo({limit:'120', offset:String(Math.floor(Math.random()*6)*120)}), x = l[Math.floor(Math.random()*l.length)]; if(x){ auPoner(x, l); auAbrirGrande(); } }catch(e){ _aviso(auError(e), true); }
      b.disabled = false;
    }
    async function radioPaises(){
      _fhAbrir('au-hoja', '<input class="auth-input" id="rp-q" type="search" aria-label="Buscar país" placeholder="Buscar país" autocomplete="off"><div id="rp-l" class="au-ops"><span class="au-hueco fila"></span></div>', 'au-alta', {tit:'Países', ico:_AUI.mundo, color:'#7cb4ff'});
      try{
        const l = (await _rb('countries?hidebroken=true')).filter(x=>x.iso_3166_1 && x.stationcount>2), m = new Map();
        l.forEach(x=>m.set(x.iso_3166_1, (m.get(x.iso_3166_1)||0)+x.stationcount));
        const ps = [...m].map(([c,n])=>({c, n, t:_paisNombre(c)})).sort((a,b)=>a.t.localeCompare(b.t,'es'));
        const N = s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
        const pintar = ()=>{ const q = N(document.getElementById('rp-q').value.trim()), v = ps.filter(p=>N(p.t).includes(q)); document.getElementById('rp-l').innerHTML = v.map(p=>`<button type="button" class="au-op" onclick="_fhCerrar('au-hoja');radioPais('${p.c}')">${_escHtml(p.t)}<small>${p.n.toLocaleString('es-ES')}</small></button>`).join('') || '<p class="au-vacio">Ningún país con ese nombre.</p>'; };
        document.getElementById('rp-q').addEventListener('input', pintar); pintar();
      }catch(e){ const x = document.getElementById('rp-l'); if(x) x.innerHTML = _auFallo(e, 'radioPaises()'); }
    }
    function radioPais(c){ radioLista(_paisNombre(c), [{n:'', pag:()=>radioPaginas([{countrycode:c}], 100)}]); }

    // ── Buscar ──
    let _rqT = 0, _rqN = 0;
    function radioBuscar(q){
      clearTimeout(_rqT); q = q.trim(); const res = document.getElementById('radio-res'), resto = document.getElementById('radio-resto'); auMasFin(res);
      if(q.length<2){ _rqN++; res.innerHTML = ''; resto.hidden = false; return; }
      _rqT = setTimeout(async ()=>{
        const n = ++_rqN; resto.hidden = true; if(!res.childElementCount) res.innerHTML = '<span class="au-hueco fila"></span>'.repeat(5);
        const N = s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
        const pag = radioPaginas([{name:q, is_https:''}, {tag:q.toLowerCase()}], 60);
        const [a, b] = await Promise.allSettled([radiosEs().then(l=>[..._RADIO_FIJAS, ...l].filter(x=>N(x.n).includes(N(q)))), pag()]);
        if(n!==_rqN) return;
        const l = _radioUnicas([...(a.value||[]), ...(b.value?.l||[])]);
        auGrupo('rq', l); res.innerHTML = l.length ? l.map(x=>radioFila(x,'rq')).join('') : a.status==='rejected' || b.status==='rejected' ? `<p class="au-vacio">${auError(b.reason)}</p>` : `<p class="au-vacio">Ninguna emisora con «${_escHtml(q)}».</p>`; _auPintar();
        if(b.value && !b.value.fin) auMas(res, async ()=>{ const r = await pag(); if(n!==_rqN) return true; const k = _radioUnicas([...l, ...r.l]).slice(l.length); l.push(...k); auGrupo('rq', l); res.insertAdjacentHTML('beforeend', k.map(x=>radioFila(x,'rq')).join('')); return r.fin; });
      }, 350);
    }
