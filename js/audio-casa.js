// CineMood · Las casas de RadioMood y PodcastMood: barra propia, portadas, dial, recomendaciones, catas y sesión a medida
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    // ══ CADA UNA CON SU BARRA ════════════════════════════════════════════
    const _CASA = {
      radio:{ inicio:'p-radio', mundo:'p-mundo', explora:'p-radio-explora', lista:'p-audio-lista' },
      pod:{ inicio:'p-podcasts', catas:'p-catas', explora:'p-podcast-explora', lista:'p-audio-lista' }
    };
    const _CASA_DE = {'p-radio':'radio','p-mundo':'radio','p-radio-explora':'radio','p-radio-lista':'radio','p-podcasts':'pod','p-catas':'pod','p-podcast-explora':'pod','p-podcast':'pod','p-podcast-lista':'pod','p-audio-lista':'*'};
    const _CASA_TAB = {'p-radio':'inicio','p-podcasts':'inicio','p-mundo':'mundo','p-catas':'catas','p-radio-explora':'explora','p-radio-lista':'explora','p-podcast-explora':'explora','p-podcast':'explora','p-podcast-lista':'explora','p-audio-lista':'lista'};
    Object.keys(_CASA_DE).forEach(k=>{ _TAB_DE_PANTALLA[k] = 'cuenta'; });
    const _CASA_PINTA = {};   // pantallas de otras casas (js/libromood.js)
    const _CASA_DETALLE = new Set(['p-podcast','p-podcast-lista','p-radio-lista','p-libro','p-libros-lista']);
    const _CASA_BARRA = {
      radio:['RadioMood', [['inicio','Inicio'],['mundo','Mundo'],['explora','Explorar'],['lista','Mi lista']]],
      pod:['PodcastMood', [['inicio','Inicio'],['catas','Catas'],['explora','Explorar'],['lista','Mi lista']]],
      libro:['LibroMood', [['inicio','Inicio'],['ya','Al momento'],['explora','Explorar'],['lista','Mis libros']]]
    };
    let _casa = 'radio';
    const _CASA_ICO = {
      inicio:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.500v-6h-5v6H4a1 1 0 0 1-1-1z"/>', mundo:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.800 2.700 4 5.700 4 9s-1.200 6.300-4 9c-2.800-2.700-4-5.700-4-9s1.200-6.300 4-9z"/>',
      catas:'<rect x="6" y="3" width="12" height="18" rx="3"/><path d="M10.500 9.200v5.600l4.300-2.800z"/><path d="M3 7v10M21 7v10"/>', explora:'<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 21 21"/>', lista:'<path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0112 7.200 4.300 4.300 0 0119.500 10c0 5.400-7.500 10-7.500 10z"/>'
    };
    function _casaBarra(id){
      const de = _CASA_DE[id], b = document.body; if(de && de!=='*') _casa = de;
      b.classList.toggle('en-audio', !!de); b.classList.toggle('en-catas', id==='p-catas'); b.classList.toggle('en-pod', !!de && _casa==='pod'); b.classList.toggle('en-radio', !!de && _casa==='radio'); b.classList.toggle('en-libro', !!de && _casa==='libro');
      if(id!=='p-mundo') radioMundoCerrar(); if(id!=='p-catas') cataParar();
      _casaTeaser(id==='p-radio'); if(!de) return;
      const nav = document.getElementById('au-tabbar'), [nombre, T] = _CASA_BARRA[_casa];
      // Ficha y listas no son una pestaña: se queda encendida la de donde vienes (si es de esta misma app)
      const previa = nav.dataset.de===_casa ? nav.querySelector('.tab.activo')?.dataset.k : null;
      const act = _CASA_DETALLE.has(id) && previa ? previa : _CASA_TAB[id];
      nav.setAttribute('aria-label', nombre);
      if(nav.dataset.de!==_casa){ nav.dataset.de = _casa; nav.innerHTML = T.map(([k,n])=>`<button class="tab" type="button" data-k="${k}" onclick="casaIr('${k}')"><svg viewBox="0 0 24 24" aria-hidden="true">${_CASA_ICO[k]}</svg><span>${n}</span></button>`).join(''); }
      nav.querySelectorAll('.tab').forEach(x=>{ const si = x.dataset.k===act; x.classList.toggle('activo', si); if(si) x.setAttribute('aria-current','page'); else x.removeAttribute('aria-current'); });
    }
    { const antes = _tabActualizar; window._tabActualizar = _tabActualizar = function(id){ _casaBarra(id); return antes(id); }; }
    // Cambiar de pestaña no deja un paso en «atrás»: sustituye a la pestaña en la que estabas
    function casaIr(k){
      const id = _CASA[_casa][k], act = document.querySelector('.pantalla.activa')?.id; if(!id) return;
      if(act===id){ scrollTo({top:0, behavior:'smooth'}); if(k==='explora') document.querySelector('#'+id+' input')?.focus(); return; }
      const n = _navEstado(), casa = _CASA[_casa].inicio, raiz = act!==casa && Object.values(_CASA[_casa]).includes(act);
      // Desde cualquier pestaña, «atrás» vuelve a la portada de la app
      if(raiz && id===casa && n.pila[n.i-1]?.p===casa){ history.back(); setTimeout(()=>{ if(document.getElementById(casa).classList.contains('activa')) _casaPintar(casa); }, 120); return; }
      if(raiz && n.i>0){ window._animForzada = 'anim-fundido'; irA(id, true, true); n.pila.length = n.i+1; n.pila[n.i] = {p:id, f:''}; try{ history.replaceState({cm:1, p:id, f:'', i:n.i}, '', _navUrl(id, '')); }catch(e){} }
      else irA(id, true);
      _casaPintar(id);
    }
    // ── Saltar de una app Mood a otra: tocar el nombre de la cabecera abre las nueve (las mismas tarjetas de «Tú») ──
    function casaApps(){
      let f = document.getElementById('casa-apps');
      if(!f){
        f = document.createElement('div'); f.id = 'casa-apps'; f.className = 'casa-apps'; f.hidden = true;
        f.innerHTML = '<div class="casa-apps-fondo"></div><div class="casa-apps-hoja" role="dialog" aria-modal="true" aria-label="Apps Mood"><div class="tu-audio"></div></div>';
        document.body.appendChild(f);
        f.querySelector('.casa-apps-fondo').onclick = ()=>{ f.hidden = true; };
        f.querySelector('.tu-audio').addEventListener('click', e=>{ if(e.target.closest('button')) f.hidden = true; });
        document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !f.hidden) f.hidden = true; });
      }
      const src = [...document.querySelectorAll('.tu-audio')].find(x=>!f.contains(x));
      f.querySelector('.tu-audio').innerHTML = src ? src.innerHTML : '';
      f.hidden = false;
      const b = f.querySelector('.tu-audio button'); if(b) b.focus({preventScroll:true});
    }
    document.addEventListener('click', e=>{ const h = e.target.closest && e.target.closest('.casa-cab h1'); if(h) casaApps(); });
    document.addEventListener('keydown', e=>{ if((e.key==='Enter'||e.key===' ') && e.target.matches && e.target.matches('.casa-cab h1')){ e.preventDefault(); casaApps(); } });
    // el nombre de la cabecera se puede tocar y enfocar
    let _casaEtqT = 0;
    new MutationObserver(()=>{ if(_casaEtqT) return; _casaEtqT = setTimeout(()=>{ _casaEtqT = 0;   // agrupado: no se mira en cada cambio de la página
      document.querySelectorAll('.casa-cab h1:not([role])').forEach(h=>{ h.setAttribute('role','button'); h.tabIndex = 0; h.setAttribute('aria-label', h.textContent+': cambiar de app'); }); }, 400); })
      .observe(document.body, {childList:true, subtree:true});
    function casaSalir(){ const n = _navEstado(); if(n.pila[n.i-1]?.p==='p-cuenta') history.back(); else irA('p-cuenta', true); }
    function _casaPintar(id){
      if(id==='p-radio') _radioPintar(); else if(id==='p-podcasts') _podPintar(); else if(id==='p-mundo') radioMundoAbrir(); else if(id==='p-catas') cataAbrir();
      else if(id==='p-radio-explora') _radioExplora(); else if(id==='p-podcast-explora') _podExplora(); else if(id==='p-audio-lista'){ if(!_amlDe().some(x=>x[0]===window._amlT)) window._amlT = _amlDe()[0][0]; amlPintar(); }
      else if(_CASA_PINTA[id]) _CASA_PINTA[id]();
    }
    window.addEventListener('popstate', ()=>setTimeout(()=>{ const id = document.querySelector('.pantalla.activa')?.id; if(id==='p-mundo'||id==='p-catas') _casaPintar(id); }, 60));
    function abrirRadioMood(){ _casa = 'radio'; irA('p-radio'); _radioPintar(); auBajar().then(c=>{ if(c) _radioPintarMias(); }); }
    function abrirPodcastMood(){ _casa = 'pod'; irA('p-podcasts'); _podPintar(); auBajar().then(c=>{ if(c) _podPintarMios(); }); }
    function _saludo(){ const h = new Date().getHours(); return h<6 ? 'De madrugada' : h<13 ? 'Buenos días' : h<21 ? 'Buenas tardes' : 'Buenas noches'; }
    // Otro perfil: la portada se hace de nuevo
    function _casaPerfil(d, cuerpo){ const p = _lsPerfil(''); if(d.dataset.pf && d.dataset.pf!==p){ const c = document.getElementById(cuerpo); c.innerHTML = ''; delete c.dataset.ok; delete d.dataset.k; _gMini && _gMini.parar(); _gMini = null; } d.dataset.pf = p; }
    // Lo que queda lejos se carga al acercarse
    function auPerezosa(el, f){ if(!el || el._pz) return; el._pz = new IntersectionObserver(x=>{ if(x.some(y=>y.isIntersecting)){ el._pz.disconnect(); f(el); } }, {rootMargin:'500px 0px'}); el._pz.observe(el); }
    const _animo = (m, f)=>`<button type="button" class="animo" style="--dc:${m.c}" onclick="${f}('${m.k}')"><svg viewBox="0 0 24 24" aria-hidden="true">${m.i}</svg><b>${m.n}</b><small>${m.s}</small></button>`;

    // ══ EL DIAL ══════════════════════════════════════════════════════════
    // Carrusel que sigue al dedo; lo que queda en el centro es lo sintonizado.
    function auDial(raiz, l, op){
      const p = raiz.querySelector('.dial-pista'), regla = raiz.querySelector('.dial-regla i'); raiz._l = l; raiz._op = op; raiz._i = -1;
      p.innerHTML = l.map((x,i)=>`<button type="button" class="dial-c" data-i="${i}" aria-label="${_escHtml(x.n)}"><span class="dial-d">${op.arte ? op.arte(x) : auArte(x,'disco')}</span></button>`).join('');
      const cs = [...p.children], ds = cs.map(c=>c.firstElementChild); let raf = 0, sT = 0, mano = false;
      const paso = ()=>cs.length>1 ? cs[1].offsetLeft-cs[0].offsetLeft : 1;
      const pintar = ()=>{
        raf = 0; if(!p.clientWidth) return; const s = paso(), f = p.scrollLeft/s, i = Math.max(0, Math.min(l.length-1, Math.round(f)));
        for(let k=Math.max(0,i-3); k<=Math.min(l.length-1,i+3); k++){ const d = Math.max(-2, Math.min(2, k-f)), a = Math.abs(d); ds[k].style.transform = `perspective(900px) translateX(${(-d*9).toFixed(2)}%) rotateY(${(-d*26).toFixed(2)}deg) scale(${(1-a*.13).toFixed(3)})`; ds[k].style.opacity = (1-a*.32).toFixed(3); cs[k].style.zIndex = 10-Math.round(a*2); }
        if(regla) regla.style.transform = `translateX(${(-(p.scrollLeft*.55)%60).toFixed(1)}px)`;
        if(i!==raiz._i){ if(raiz._i>=0 && mano) try{ navigator.vibrate && navigator.vibrate(6); }catch(e){} raiz._i = i; _dialFondo(raiz, l[i]); op.centro(l[i], i); }
      };
      p.onscroll = ()=>{ if(!raf) raf = requestAnimationFrame(pintar); clearTimeout(sT); sT = setTimeout(()=>{ if(mano && op.posa) op.posa(l[raiz._i]); }, 420); };
      p.onpointerdown = p.onwheel = p.onkeydown = ()=>{ mano = true; };
      p.onclick = e=>{ const c = e.target.closest('.dial-c'); if(!c) return; const i = +c.dataset.i; if(i===raiz._i) op.toca(l[i]); else raiz._ir(i); };
      raiz._ir = (i, seco)=>{ mano = !seco; p.scrollTo({left:i*paso(), behavior:seco || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth'}); };
      raiz._mueve = d=>raiz._ir((raiz._i+d+l.length)%l.length);
      raiz._ir(op.i||0, true); pintar(); if(raiz._i<0) requestAnimationFrame(pintar);
      if(!raiz._ro){ raiz._ro = new ResizeObserver(()=>{ if(raiz._i>=0){ const i = raiz._i; raiz._ir(i, true); } }); raiz._ro.observe(p); }
    }
    function _dialFondo(raiz, x){
      const [a,b] = raiz.querySelectorAll('.dial-bg>i'), va = a.classList.contains('on') ? b : a, fu = va===a ? b : a; let h = 0; for(const c of String(x.n)) h = (h*31+c.charCodeAt(0))%360;
      if(raiz.id==='radio-dial') h = 352; // los logos blancos se tiñen con el rojo de CineMood
      const l = String(x.l||'').replace(/\/\d+x\d+bb/, '/300x300bb');
      va.style.backgroundImage = (/^https:/.test(l) ? `url("${l.replace(/["\\\n]/g, encodeURIComponent)}"),` : '')+`linear-gradient(145deg,hsl(${h} 55% 48%),hsl(${(h+45)%360} 50% 26%))`; va.classList.add('on'); fu.classList.remove('on');
    }
    const _dialHtml = (id, app)=>`<div class="dial-bg" aria-hidden="true"><i></i><i></i></div>
        <header class="casa-cab"><button type="button" class="casa-salir" onclick="casaSalir()" aria-label="Salir">${_auIco('atras')}</button><h1>${app==='radio' ? 'Radio' : app==='libro' ? 'Libro' : 'Podcast'}<em>Mood</em></h1><button type="button" onclick="${app==='pod' ? 'abrirRadioMood()' : 'abrirPodcastMood()'}">${_auIco(app==='pod' ? 'radio' : 'micro')}${app==='pod' ? 'Radio' : 'Podcasts'}</button></header>
        <p class="dial-sal" id="${id}-sal"></p>
        <div class="dial-caja"><button type="button" class="dial-f izq" onclick="document.getElementById('${id}')._mueve(-1)" aria-label="Anterior">${_auIco('atras')}</button><div class="dial-pista"></div><button type="button" class="dial-f der" onclick="document.getElementById('${id}')._mueve(1)" aria-label="Siguiente">${_auIco('delante')}</button></div>
        ${app==='radio' ? '<div class="dial-regla" aria-hidden="true"><i></i></div>' : ''}<div class="dial-info" id="${id}-info"></div>`;
    _AUI.atras = '<path d="M15 6l-6 6 6 6"/>'; _AUI.delante = '<path d="M9 6l6 6-6 6"/>'; _AUI.radio = _AUI.radio || '<rect x="3" y="8" width="18" height="12" rx="2.500"/><path d="M7 8l10-4.500"/><circle cx="8.500" cy="14" r="2.500"/><path d="M14.500 12.500h3.500M14.500 15.500h3.500"/>'; _AUI.dado = '<path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c1.600 0 2.700-1 3.600-2.300M13.400 9.300C14.300 8 15.400 7 17 7h3M17.500 4.500L20 7l-2.500 2.500M17.500 14.500L20 17l-2.500 2.500"/>';

    // ══ QUÉ SUENA EN CADA UNA ════════════════════════════════════════════
    const _queC = new Map();
    function auQue(it){
      if(window._auSinInfo || !it) return Promise.resolve(null); const c = _queC.get(it.id); if(c && Date.now()-c.t<45000) return c.p;
      const p = auInfo(it.tdt ? {tdt:it.tdt, ...(it.p ? {epg:it.p} : {})} : {rb:it.id.slice(3)}).then(d=>{ if(!d) return null; const s = auCancion(d.titulo, it.n), g = d.programa?.ahora, ya = Date.now()/1000; return s ? {t:s.cancion, s:s.artista, tipo:'cancion'} : g?.t ? {t:g.t, s:g.d||'', tipo:'programa', p:g.hf>g.hi ? Math.min(1, Math.max(0, (ya-g.hi)/(g.hf-g.hi))) : 0} : null; }).catch(()=>null);
      _queC.set(it.id, {t:Date.now(), p}); return p;
    }

    // ══ RADIOMOOD · PORTADA ══════════════════════════════════════════════
    async function _radioPintar(){
      const d = document.getElementById('radio-dial'); _casaPerfil(d, 'radio-cuerpo');
      if(!d.childElementCount) d.innerHTML = _dialHtml('radio-dial','radio');
      document.getElementById('radio-dial-sal').textContent = _saludo()+'. Gira el dial.';
      _radioPintarMias();
      const c = document.getElementById('radio-cuerpo'); if(c.dataset.ok) return; c.dataset.ok = '1';
      c.innerHTML = `<div class="desc-fila">${auFilaCab('¿Qué te apetece escuchar?')}<div class="animos">${RADIO_MOMENTOS.map(m=>_animo(m,'radioMomento')).join('')}</div></div>
        <div id="radio-ahora"></div>
        <button type="button" class="mundo-tarj" onclick="casaIr('mundo')"><canvas id="mundo-mini" aria-hidden="true"></canvas><span><b>La vuelta al mundo</b><small>Gira el globo y escucha qué suena en cada ciudad</small><em>Abrir el globo</em></span></button>
        <div id="radio-porque"></div><div id="radio-siempre"></div><div id="radio-musica"></div><div id="radio-porque2"></div><div id="radio-mundo"></div><div id="radio-rec"></div><div id="radio-oido"></div>
        <p class="au-pie">Emisoras de <a href="https://github.com/LaQuay/TDTChannels" target="_blank" rel="noopener">TDTChannels</a> y <a href="https://www.radio-browser.info" target="_blank" rel="noopener">Radio Browser</a>.</p>`;
      _casaTeaser(true);
      try{
        const l = await radiosEs(), pop = _radioPop(l);
        _radioRow('radio-siempre', 'Las de siempre', '', pop, "radioGrupo('Populares')"); _radioRow('radio-musica', 'Música en España', '', l.filter(x=>x.grupo==='Musicales'), "radioGrupo('Musicales')");
        _radioPintarMias(); auPerezosa(document.getElementById('radio-ahora'), _radioAhora);
      }catch(e){ delete c.dataset.ok; document.getElementById('radio-siempre').innerHTML = _auFallo(e, '_radioPintar()'); }
      auPerezosa(document.getElementById('radio-mundo'), ()=>radioMundo({limit:'60'}).then(l=>{ _radioRow('radio-mundo', 'Lo más escuchado del mundo', '', l, 'radioPaises()'); _auPintar(); }).catch(()=>{}));
      auPerezosa(document.getElementById('radio-porque'), _radioPorque);
    }
    function _radioPop(l){ const pop = l.filter(x=>x.grupo==='Populares'), es = pop.find(x=>x.n==='esRadio'); return [es, ..._RADIO_FIJAS, ...pop.filter(x=>x!==es)].filter(Boolean); }
    function _radioPintarMias(){
      const d = document.getElementById('radio-dial'); if(!d || !d.childElementCount) return;
      const fav = auLeer('emisoras', []), rec = auLeer('recientes', []); auApuntar([...fav, ...rec]); _radioRow('radio-rec', 'Escuchadas hace poco', '', rec);
      _oidoPintar('radio-oido', 'r');
      (_radioEsP ? radiosEs() : Promise.resolve([])).catch(()=>[]).then(l=>{
        const v = new Set(), L = [...fav, ..._radioPop(l), ...rec.slice(0,4)].filter(x=>x && !v.has(x.id) && v.add(x.id)).slice(0,28), k = L.map(x=>x.id).join(); if(!L.length || d.dataset.k===k) return; d.dataset.k = k; auApuntar(L);
        const act = AU.item?.t==='r' ? AU.item.id : rec[0]?.id;
        auDial(d, L, {i:Math.max(0, L.findIndex(x=>x.id===act)), centro:x=>_radioInfo(x), toca:x=>{ auPoner(x, L); }, posa:x=>{ if(AU.item?.t==='r' && _auSonando() && AU.item.id!==x.id) auPoner(x, L); }});
      });
    }
    let _riT = 0;
    function _radioInfo(x){
      const e = document.getElementById('radio-dial-info'), id = _escHtml(x.id), f = radioEsFav(x.id); auGrupo('dial', document.getElementById('radio-dial')._l);
      e.dataset.au = x.id; e.innerHTML = `<h2>${_escHtml(x.n)}</h2><p id="radio-dial-que">${_escHtml(x.g||'')}</p><div class="dial-bot"><button type="button" class="au-ico au-fav${f ? ' on' : ''}" data-fav="${id}" aria-pressed="${f}" aria-label="Favorita: ${_escHtml(x.n)}" onclick="radioFavTocar('${id}')">${_auIco('corazon')}</button><button type="button" class="dial-play" onclick="auTocar('${id}','dial')"><span class="v-on">${_auIco('pausa')}Pausar</span><span class="v-off">${_auIco('play')}Escuchar</span></button><button type="button" class="au-ico" id="radio-azar" aria-label="Sorpréndeme" onclick="radioSorpresa()">${_auIco('dado')}</button></div>`; _auPintar();
      clearTimeout(_riT); _riT = setTimeout(async ()=>{ const q = await auQue(x), p = document.getElementById('radio-dial-que'); if(q && p && e.dataset.au===x.id) p.innerHTML = `<b>${_escHtml(q.t)}</b>${q.s ? ' · '+_escHtml(q.s) : ''}`; }, 500);
    }
    async function _radioAhora(el){
      if(window._auSinInfo) return; const v = new Set(), l = [...auLeer('emisoras', []), ..._radioPop(await radiosEs().catch(()=>[]))].filter(x=>!v.has(x.id) && v.add(x.id)).slice(0,14);
      const r = (await Promise.all(l.map(async x=>[x, await auQue(x)]))).filter(x=>x[1]); if(!r.length) return;
      auGrupo('ahora', r.map(x=>x[0]));
      el.innerHTML = `<div class="desc-fila">${auFilaCab('Sonando ahora', 'Lo que hay en antena en este momento')}<div class="desc-scroll">${r.map(([x,q])=>`<div class="ahora-c" data-au="${_escHtml(x.id)}" role="button" tabindex="0" onclick="auTocar('${_escHtml(x.id)}','ahora')" aria-label="Escuchar ${_escHtml(x.n)}: ${_escHtml(q.t)}">${/^https:/.test(x.l||'') ? `<img class="ahora-f" src="${_escHtml(x.l)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span class="ahora-a">${auArte(x)}<small>${_escHtml(x.n)}</small>${auOnda}</span><b>${_escHtml(q.t)}</b><span class="ahora-s">${_escHtml(q.s||'')}</span>${q.p ? `<i class="au-pg"><i style="width:${(q.p*100).toFixed(0)}%"></i></i>` : ''}</div>`).join('')}</div></div>`; _auPintar();
    }
    // Las que sigues marcan el género; se propone lo más escuchado de ese género que aún no tienes
    async function _radioPorque(){
      const mias = [...auLeer('emisoras', []), ...auLeer('recientes', [])], ya = new Set(mias.map(x=>x.id)), vis = new Set(), sem = [];
      for(const x of mias){ const t = RADIO_GENEROS.find(g=>String(x.g||'').toLowerCase().endsWith(g[0].toLowerCase())) || (x.id===_RADIO_FIJAS[0].id ? ['Alternativo','alternative'] : null); if(t && !vis.has(t[1])){ vis.add(t[1]); sem.push([x,t[1]]); } }
      for(const [i,[x,tag]] of sem.slice(0,2).entries()){ try{ const l = (await radioMundo({tag, limit:'60'})).filter(y=>!ya.has(y.id)); _radioRow(i ? 'radio-porque2' : 'radio-porque', 'Porque escuchas '+x.n, '', l, `radioGenero('${tag}')`); _auPintar(); }catch(e){} }
    }
    let _gMini = null, _gIo = null;
    function _casaTeaser(si){
      const cv = document.getElementById('mundo-mini'); if(!si){ _gMini && _gMini.parar(); _gIo && _gIo.disconnect(); return; } if(!cv) return;
      if(!_gMini) _gMini = new Globo(cv, {auto:true, r:.47}); if(_gIo) _gIo.disconnect();
      _gIo = new IntersectionObserver(x=>{ if(x[x.length-1].isIntersecting) _gMini.empezar().catch(()=>{}); else _gMini.parar(); }); _gIo.observe(cv);
    }
    // ══ EXPLORAR: portadas y logos de verdad (datos/explora.json, de herramientas/explora.py) ══
    let _expP = null; const _exp = ()=>_expP || (_expP = fetch('datos/explora.json').then(r=>r.ok ? r.json() : {}).catch(()=>{ _expP = null; return {}; }));
    const _expImg = (u, c)=>`<img src="${_escHtml(u)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"${c ? ` class="${c}"` : ''} onload="this.classList.add('ok')" onerror="this.remove()">`;
    // Un tema: su color sale de las propias portadas
    function _tema(n, d, accion, i, extra){ const [h, s] = d?.c || [(i*47+8)%360, 50]; return `<button type="button" class="tema${extra ? ' '+extra : ''}" style="--h:${h};--s:${Math.min(72, Math.max(38, s))}%" onclick="${accion}"><b>${_escHtml(n)}</b><span class="tema-f" aria-hidden="true">${(d?.l||[]).slice(0,3).map(u=>_expImg(u)).join('')}</span></button>`; }
    async function _radioExplora(){
      const c = document.getElementById('radio-resto'); if(c.childElementCount || c.dataset.va) return; c.dataset.va = '1'; const X = await _exp(); delete c.dataset.va;
      const g = RADIO_GENEROS.filter(x=>!/^\d0s$/.test(x[1]));
      c.innerHTML = `<div class="desc-fila">${auFilaCab('Géneros')}<div class="temas">${g.map(([n,t],i)=>_tema(n, X.radio?.[t], `radioGenero('${t}')`, i, i===0 ? 'ancho' : '')).join('')}</div></div>
        <div class="desc-fila">${auFilaCab('Por décadas')}<div class="desc-scroll decadas">${['60s','70s','80s','90s','00s'].map((t,i)=>`<button type="button" style="--h:${[34,18,318,204,150][i]}" onclick="radioGenero('${t}')" aria-label="${_TAG_ES[t]}"><b>${t.slice(0,2)}</b>${(X.radio?.[t]?.l||[]).slice(0,2).map(u=>_expImg(u)).join('')}</button>`).join('')}</div></div>
        <div class="desc-fila">${auFilaCab('Países', '', 'radioPaises()', 'Todos')}<div class="desc-scroll paises">${['ES','MX','AR','CO','US','GB','FR','IT','DE','PT','BR','JP'].map(p=>`<button type="button" onclick="radioPais('${p}')">${_expImg(`datos/banderas/${p.toLowerCase()}.png`)}<b>${_paisNombre(p)}</b></button>`).join('')}</div></div>
        <div class="desc-fila">${auFilaCab('Cerca de casa', 'Las emisoras de cada comunidad')}<div class="comunidades">${_RADIO_COM.map(x=>`<button type="button" onclick="radioComunidad('${x}')"><span class="com-l" aria-hidden="true">${(X.com?.[x]?.l||[]).slice(0,3).map(u=>_expImg(u)).join('')}</span><b>${_comNombre(x)}</b>${_auIco('delante')}</button>`).join('')}</div></div>`;
    }

    // ══ LO QUE ESCUCHAS: tiempo y gustos (se queda en este aparato) ══════
    let _ctU = 0, _ctS = 0;
    function _auContar(){
      const a = AU.el, it = AU.item, ya = Date.now(); if(!a || !it || a.paused || a.muted){ _ctU = 0; return; } const d = (ya-_ctU)/1000; _ctU = ya; if(d<=0 || d>5) return; _ctS += d; if(_ctS<20) return;
      const s = Math.round(_ctS); _ctS = 0; const T = auLeer('tiempo', {}), id = it.t==='e' ? 'p'+it.podId : it.id, x = T[id] = T[id]||{n:it.t==='e' ? it.pod : it.n, l:it.l, k:it.t, s:0}; x.s += s; x.t = ya;
      const ks = Object.keys(T); if(ks.length>120) ks.sort((p,q)=>T[p].s-T[q].s).slice(0,30).forEach(k=>{ if(k!==id) delete T[k]; }); auGuardar('tiempo', T);
      const D = auLeer('dias', {}), h = _fechaLocal(new Date()); D[h] = D[h]||{r:0,e:0}; D[h][it.t] += s; Object.keys(D).sort().slice(0,-60).forEach(k=>delete D[k]); auGuardar('dias', D);
      if(it.t==='e') podGusto(it.gen, s/240);
    }
    function _oidoPintar(id, k){
      const el = document.getElementById(id); if(!el) return; const D = auLeer('dias', {}), dias = [...Array(7)].map((_,i)=>{ const d = new Date(); d.setDate(d.getDate()-6+i); return {d, s:(D[_fechaLocal(d)]||{})[k]||0}; }), tot = dias.reduce((a,x)=>a+x.s,0); if(tot<300){ el.innerHTML = ''; return; }
      const mx = Math.max(...dias.map(x=>x.s)), top = Object.values(auLeer('tiempo', {})).filter(x=>x.k===k).sort((a,b)=>b.s-a.s).slice(0,3);
      el.innerHTML = `<div class="desc-fila">${auFilaCab('Tu semana')}<div class="oido"><div class="oido-t"><b>${auMin(tot)}</b><small>en los últimos 7 días</small></div><div class="oido-b" aria-hidden="true">${dias.map(x=>`<span><i style="height:${Math.max(3, x.s/mx*100).toFixed(0)}%"></i><small>${'DLMXJVS'[x.d.getDay()]}</small></span>`).join('')}</div><div class="oido-m">${top.map(x=>`<span>${auArte(x)}<b>${_escHtml(x.n)}</b><small>${auMin(x.s)}</small></span>`).join('')}</div></div></div>`;
    }
    function podGusto(gen, peso){ const G = auLeer('gpod', {}); String(gen||'').split(',').map(x=>x.trim()).filter(x=>/^1\d{3}$/.test(x)).forEach(g=>{ G[g] = Math.max(-6, Math.min(80, (G[g]||0)+peso)); }); auGuardar('gpod', G); }
    function podTemaNombre(g){ g = +g; const t = POD_TEMAS.find(x=>+x[1]===g); if(t) return t[0]; for(const l of Object.values(POD_SUB)){ const s = l.find(x=>x[1]===g); if(s) return s[0]; } return ''; }
    const _podGustos = ()=>Object.entries(auLeer('gpod', {})).filter(x=>x[1]>1 && podTemaNombre(x[0])).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
    { const s0 = podSeguir, g0 = podGuardar;
      window.podSeguir = podSeguir = function(p){ const nuevo = !podSigo(p.id), r = s0(p); podGusto(p.gi, nuevo ? 5 : -5); return r; };
      window.podGuardar = podGuardar = function(id){ const x = _auReg.get(String(id)), nuevo = !podGuardado(id), r = g0(id); if(x) podGusto(x.gen, nuevo ? 2 : -2); return r; }; }

    // ══ PODCASTMOOD · PORTADA ════════════════════════════════════════════
    // Barajar igual durante todo el día: la portada cambia cada mañana, no a cada rato
    function _azarDia(s){ let h = 7; for(const c of _hoyISO()+s) h = (h*31+c.charCodeAt(0))>>>0; return ()=>{ h = (h*1664525+1013904223)>>>0; return h/4294967296; }; }
    async function podParaTi(n, sal){
      const gs = _podGustos().slice(0,3), T = gs.length ? gs : ['1309','1303','1487'], R = _azarDia(sal||''), mios = auLeer('podcasts', []), ya = new Set(mios.map(x=>String(x.id))), por = {};
      const tops = (await Promise.allSettled(T.map(g=>podTop(g,100)))).map((x,i)=>(x.value||[]).filter(p=>!ya.has(String(p.id))).map((p,k)=>({p, g:T[i], v:k*.5+R()*30})).sort((a,b)=>a.v-b.v));
      const cand = []; for(let i=0;i<n && cand.length<n*2;i++) tops.forEach(l=>{ const x = l[i]; if(x && !por[x.p.id]){ por[x.p.id] = x.g; cand.push(String(x.p.id)); } });
      const sig = sal ? [] : mios.slice(0,10).map(x=>String(x.id)), ids = [...sig, ...cand.slice(0,n)]; if(!ids.length) throw new Error('vacio');
      const j = await auApple('lookup', {id:ids.join(','), entity:'podcastEpisode', limit:1, country:podPais()}, 18e5), hace = Date.now()-6*864e5;
      const eps = (j.results||[]).filter(x=>x.wrapperType==='podcastEpisode').map(_epItem).filter(x=>_epOk(x) && x.d>240 && !auProg(x.id)?.fin);
      eps.forEach(x=>{ x.por = ya.has(x.podId) ? 'Nuevo de los que sigues' : gs.length ? 'Porque te va '+podTemaNombre(por[x.podId]).toLowerCase() : 'De lo mejor en '+podTemaNombre(por[x.podId]).toLowerCase(); x.o = ya.has(x.podId) ? (Date.parse(x.f)>hace ? -1 : 99) : ids.indexOf(x.podId); });
      return auApuntar(eps.filter(x=>x.o<99).sort((a,b)=>a.o-b.o).slice(0,n));
    }
    async function _podPintar(){
      const d = document.getElementById('pod-dial'), c = document.getElementById('pod-cuerpo'), k = podPais()+'|'+_podGustos().slice(0,3)+'|'+_hoyISO(); _casaPerfil(d, 'pod-cuerpo');
      if(!d.childElementCount) d.innerHTML = _dialHtml('pod-dial','pod');
      document.getElementById('pod-dial-sal').textContent = _saludo()+'. Esto es para ti.';
      if(!c.childElementCount){
        c.innerHTML = `<div id="pod-gustos"></div><div id="pod-seguir"></div>
          <div class="desc-fila">${auFilaCab('¿Cómo estás?', 'Episodios para ponerte ya')}<div class="animos">${POD_ANIMOS.map(m=>_animo(m,'podAnimo')).join('')}</div></div>
          <div id="pod-sesion"></div><div id="pod-nov"></div><div id="pod-pelis"></div>
          <button type="button" class="cata-tarj" onclick="casaIr('catas')"><span class="cata-abanico" id="cata-abanico" aria-hidden="true"></span><span><b>Catas</b><small>40 segundos de cada episodio. Si te engancha, te lo quedas.</small><em>Empezar a catar</em></span></button>
          <div id="pod-porque"></div><div id="pod-f0"></div><div id="pod-f1"></div><div id="pod-f2"></div><div id="pod-mios"></div><div id="pod-oido"></div>
          <p class="au-pie">Directorio de Apple Podcasts. Los audios se escuchan desde el servidor de cada podcast.</p>`;
        _sesionPintar();
      }
      _podPintarMios();
      if(d.dataset.k===k) return; d.dataset.k = k;
      document.getElementById('pod-gustos').innerHTML = _podGustos().length ? '' : `<div class="gustos"><h3>¿De qué te gusta que te hablen?</h3><p>Elige unos cuantos y la portada se hace a tu medida.</p><div class="au-chips">${POD_TEMAS.slice(0,14).map(([n,g])=>`<button type="button" class="noche-chip" aria-pressed="false" data-g="${g}" onclick="this.setAttribute('aria-pressed',this.classList.toggle('activo'));document.getElementById('gustos-ok').disabled=!document.querySelector('#pod-gustos .activo')">${n}</button>`).join('')}</div><button type="button" class="cta-btn" id="gustos-ok" disabled onclick="document.querySelectorAll('#pod-gustos .activo').forEach(b=>podGusto(b.dataset.g,8));_podPintar();scrollTo({top:0,behavior:'smooth'})">Hacer mi portada</button></div>`;
      const g0 = _podGustos(), filas = [['', 'Lo más escuchado'], [g0[0]||'1309', podTemaNombre(g0[0]||'1309')], [g0[1]||'1488', podTemaNombre(g0[1]||'1488')]];
      filas.forEach(([g,n],i)=>{ const el = document.getElementById('pod-f'+i); el._pz && el._pz.disconnect(); el._pz = null; el.innerHTML = `<div class="desc-fila">${auFilaCab(n)}${auHuecos(5)}</div>`; const ir = async ()=>{ try{ const l = await podTop(g, 60); el.innerHTML = `<div class="desc-fila">${auFilaCab(n, '', `podTema('${g}')`)}<div class="desc-scroll${i ? '' : ' rank'}">${l.slice(0, i ? 24 : 10).map((p,k)=>i ? podCard(p) : `<div class="rank-c"><i aria-hidden="true">${k+1}</i>${podCard(p)}</div>`).join('')}</div></div>`; }catch(e){ el.innerHTML = i ? '' : _auFallo(e, "document.getElementById('pod-dial').dataset.k='';_podPintar()"); } }; auPerezosa(el, ir); });
      try{
        const l = await podParaTi(14); if(d.dataset.k!==k) return; if(!l.length) throw new Error('vacio');
        auDial(d, l, {i:0, centro:x=>_podInfo(x), toca:x=>epAbrir(x.id)});
        const ab = document.getElementById('cata-abanico'); if(ab) ab.innerHTML = l.slice(-3).map(x=>auArte(x)).join('');
      }catch(e){ d.dataset.k = ''; document.getElementById('pod-dial-info').innerHTML = _auFallo(e, '_podPintar()'); }
    }
    function _podInfo(x){
      const e = document.getElementById('pod-dial-info'), id = _escHtml(x.id), g = podGuardado(x.id); e.dataset.au = x.id;
      e.innerHTML = `<small class="dial-por">${_escHtml(x.por||'')}</small><h2 onclick="epAbrir('${id}')">${_escHtml(x.n)}</h2><p>${_escHtml([x.pod, auMin(x.d), auFecha(x.f)].filter(Boolean).join(' · '))}</p><div class="dial-bot"><button type="button" class="au-ico au-fav${g ? ' on' : ''}" aria-pressed="${g}" aria-label="Guardar en Mi lista" onclick="podGuardar('${id}');const s=podGuardado('${id}');this.classList.toggle('on',s);this.setAttribute('aria-pressed',s)">${_auIco('corazon')}</button><button type="button" class="dial-play" onclick="auTocar('${id}')"><span class="v-on">${_auIco('pausa')}Pausar</span><span class="v-off">${_auIco('play')}Escuchar</span></button><button type="button" class="au-ico" aria-label="Detalles del episodio" onclick="epAbrir('${id}')">${_auIco('lista')}</button></div>`; _auPintar();
    }
    async function _podPintarMios(){
      const s = document.getElementById('pod-seguir'); if(!s) return;
      const seg = auLeer('oidos', []).filter(x=>{ const g = auProg(x.id); return g && !g.fin && g.s>20; }).slice(0,12); auApuntar(seg);
      s.innerHTML = seg.length ? `<div class="desc-fila">${auFilaCab('Seguir escuchando')}<div class="desc-scroll">${seg.map(x=>{ const g = auProg(x.id); return `<div class="au-seg" data-au="${_escHtml(x.id)}" role="button" tabindex="0" onclick="auTocar('${_escHtml(x.id)}')">${auArte(x)}<span class="au-fila-t"><b>${_escHtml(x.n)}</b><small>Quedan ${auMin(g.d-g.s)||'1 min'}</small><i class="au-pg"><i style="width:${(g.s/g.d*100).toFixed(1)}%"></i></i></span></div>`; }).join('')}</div></div>` : '';
      const misl = auLeer('podcasts', []); _oidoPintar('pod-oido', 'e');
      document.getElementById('pod-mios').innerHTML = misl.length ? `<div class="desc-fila">${auFilaCab('Tus podcasts', '', "abrirMiAudio('podcasts')")}<div class="desc-scroll">${misl.map(p=>podCard(p)).join('')}</div></div>` : '';
      const nv = document.getElementById('pod-nov'), k = misl.map(x=>x.id).join(',');
      if(!misl.length){ nv.innerHTML = ''; nv.dataset.k = ''; }
      else if(nv.dataset.k!==k){ nv.dataset.k = k; podNovedades().then(l=>{ if(nv.dataset.k!==k) return; window._podNov = l; const v = l.filter(x=>!auProg(x.id)?.fin).slice(0,4); nv.innerHTML = v.length ? `<div class="desc-fila">${auFilaCab('Episodios nuevos', '', l.length>4 ? 'podNovTodo()' : '')}${epFilas(v, true)}</div>` : ''; nv.insertAdjacentHTML('beforeend', _podAvisoHtml()); _auPintar(); }).catch(()=>{ nv.dataset.k = ''; }); }
      auPerezosa(document.getElementById('pod-pelis'), _podDeTusPelis); auPerezosa(document.getElementById('pod-porque'), _podPorque); _auPintar();
    }
    async function _podPorque(el){
      const u = auLeer('oidos', []).find(x=>x.podId), m = auLeer('podcasts', [])[0], n = u?.pod || m?.n, g = String(u?.gen||m?.gi||'').split(',').find(x=>podTemaNombre(x)); if(!n || !g) return;
      const ya = new Set([...auLeer('podcasts', []).map(x=>String(x.id)), String(u?.podId||'')]), l = (await podTop(g,60).catch(()=>[])).filter(p=>!ya.has(String(p.id))); if(l.length) el.innerHTML = `<div class="desc-fila">${auFilaCab('Porque escuchas '+n, '', `podTema('${g}')`)}<div class="desc-scroll">${l.slice(0,24).map(p=>podCard(p)).join('')}</div></div>`;
    }
    // Hasta tres películas de tu biblioteca, cada una con los episodios que hablan de ella
    async function _podDeTusPelis(el){
      if(!sesionActual) return;
      try{
        const {data} = await sb.from('mi_biblioteca').select('*').eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).eq('visto', true).eq('tipo', 'movie').order('creado_en', {ascending:false}).limit(8); const F = window._podPelis = [];
        for(const x of (data||[]).slice(0,6)){
          if(F.length>=3) break; const p = {id:x.tmdb_id, _tipo:'movie', title:x.titulo, poster_path:x.poster_path, release_date:x.anio ? x.anio+'-01-01' : ''}, l = await cineEpisodios(p).catch(()=>[]); if(l.length<2) continue;
          const i = F.push({p, l})-1, img = x.poster_path ? `https://image.tmdb.org/t/p/w342${_escHtml(x.poster_path)}` : '';
          if(!i) el.innerHTML = `<div class="desc-fila">${auFilaCab('De tus películas', 'Ya las has visto: sin miedo al spoiler')}<div class="desc-scroll" id="pod-pelis-s"></div></div>`;
          document.getElementById('pod-pelis-s').insertAdjacentHTML('beforeend', `<div class="peli-a">${img ? `<img class="peli-f" src="${img}" alt="" loading="lazy">` : ''}<button type="button" class="peli-c" onclick="abrirDetalle(window._podPelis[${i}].p)">${img ? `<img src="${img}" alt="" loading="lazy">` : ''}<span><small>Porque viste</small><b>${_escHtml(x.titulo)}</b></span></button>${epFilas(l.slice(0,3), true)}${l.length>3 ? `<button type="button" class="au-todo" onclick="_podLista(window._podPelis[${i}].p.title, epFilas(window._podPelis[${i}].l, true));_auPintar()">Ver los ${l.length} ›</button>` : ''}</div>`); _auPintar();
        }
      }catch(e){}
    }
    async function _podExplora(){
      const P = POD_PAISES.find(x=>x[0]===podPais())||POD_PAISES[0]; document.getElementById('pod-idioma').innerHTML = `${_auIco('mundo')}${P[2]} · ${P[1]}`;
      const c = document.getElementById('pod-resto'); if(c.childElementCount || c.dataset.va) return; c.dataset.va = '1'; const X = await _exp(); delete c.dataset.va;
      // Primero, los temas que más escuchas
      const G = _podGustos(), pos = g=>{ const i = G.indexOf(g); return i<0 ? 99 : i; }, T = POD_TEMAS.map((x,i)=>[...x,i]).sort((a,b)=>pos(a[1])-pos(b[1]) || a[2]-b[2]);
      c.innerHTML = `<div class="desc-fila">${auFilaCab('Temas', G.length ? 'Los tuyos, primero' : '')}<div class="temas">${T.map(([n,g],i)=>_tema(n, X.pod?.[g], `podTema('${g}')`, i, i===0 ? 'ancho' : '')).join('')}</div></div>
        ${[['Historias que enganchan',[1488,1484,1564,1543,1544,1532]],['Para aprender',[1538,1539,1540,1534,1412,1498]],['Para el día a día',[1526,1530,1493,1494,1500,1520]],['Aficiones',[1546,1509,1510,1482,1485,1306]]].map(([t,l])=>{ const v = l.filter(g=>podTemaNombre(g) && (X.sub?.[g]||X.pod?.[g])); return v.length>2 ? `<div class="desc-fila">${auFilaCab(t)}<div class="desc-scroll subtemas">${v.map(g=>`<button type="button" onclick="podSubtema(${g})">${_expImg((X.sub?.[g]||X.pod[g]).l[0])}<b>${_escHtml(podTemaNombre(g))}</b></button>`).join('')}</div></div>` : ''; }).join('')}`;
    }
    function podSubtema(g){ const t = Object.keys(POD_SUB).find(k=>POD_SUB[k].some(x=>x[1]===g)); podTema(t||g, t ? g : undefined); }
    // ══ AVISOS DE EPISODIOS NUEVOS ═══════════════════════════════════════
    const _podAvisosOn = ()=>{ try{ return _avisosOn() && localStorage.getItem('cm:avisosPod')==='1'; }catch(e){ return false; } };
    const _podAvisoHtml = ()=>_podAvisosOn() ? '' : `<button type="button" class="pod-aviso" onclick="podAvisar(this)">${_auIco('campana')}<span><b>Avísame de los nuevos</b><small>Un aviso al día con los episodios de los que sigues</small></span></button>`;
    async function podAvisar(b){
      if(!('Notification' in window) || !('PushManager' in window)){ _aviso(_esIOS() ? 'En el iPhone, abre CineMood desde su icono en la pantalla de inicio para recibir avisos.' : 'Este navegador no admite avisos.', true); return; }
      if(!_avisosOn()){ const falso = document.createElement('button'); b.disabled = true; await activarAvisos(falso); b.disabled = false; }
      if(!_avisosOn()){ if(Notification.permission==='denied') _aviso('Los avisos están bloqueados. Actívalos en Ajustes → Notificaciones → CineMood.', true); return; }
      await avisosTipo('podcasts', true); _aviso('Hecho. Te avisaré cuando haya episodios nuevos.'); document.querySelectorAll('.pod-aviso').forEach(x=>x.remove());
    }

    // ══ TU SESIÓN: episodios que suman justo el rato que tienes ══════════
    let _ses = {min:45, k:''};
    function _sesionPintar(){
      const e = document.getElementById('pod-sesion');
      e.innerHTML = `<div class="sesion"><h3>Tu sesión</h3><p>Dime cuánto rato tienes y te monto algo que encaje.</p><output id="ses-min">${auMin(_ses.min*60)}</output><input type="range" id="ses-r" min="15" max="180" step="5" value="${_ses.min}" aria-label="Minutos" style="--v:${((_ses.min-15)/1.65).toFixed(1)}%" oninput="_ses.min=+this.value;this.style.setProperty('--v',((this.value-15)/1.65).toFixed(1)+'%');document.getElementById('ses-min').textContent=auMin(this.value*60)"><div class="au-atajos">${[['','Lo mío'],...POD_ANIMOS.map(m=>[m.k,m.n])].map(([k,n])=>`<button type="button" class="noche-chip${k===_ses.k ? ' activo' : ''}" aria-pressed="${k===_ses.k}" onclick="_ses.k='${k}';this.parentNode.querySelectorAll('button').forEach(b=>{b.classList.toggle('activo',b===this);b.setAttribute('aria-pressed',b===this)})">${n}</button>`).join('')}</div><button type="button" class="cta-btn" onclick="podSesion()">Montar mi sesión</button></div>`;
    }
    async function podSesion(otra){
      const {min, k} = _ses, t = ++_ptN, e = _podLista('Tu sesión', '<div class="ses-hueco"></div>'+'<span class="au-hueco fila"></span>'.repeat(4));
      try{
        if(!otra || !_ses.c){
          let ids, c = [];
          if(k){ const m = POD_ANIMOS.find(x=>x.k===k); ids = (await _podDeAnimo(m)).slice(0,45).map(x=>x.id); }
          else { const nv = auLeer('podcasts', []).length ? await podNovedades() : []; c.push(...nv.map(x=>({x, v:3}))); const gs = _podGustos().slice(0,2); ids = (await Promise.all((gs.length ? gs : ['1309','1487']).map(g=>podTop(g,60)))).flatMap(l=>l.slice(0,20)).map(x=>x.id); }
          const j = await auApple('lookup', {id:[...new Set(ids)].slice(0,45).join(','), entity:'podcastEpisode', limit:4, country:podPais()}, 18e5);
          c.push(...(j.results||[]).filter(x=>x.wrapperType==='podcastEpisode').map(_epItem).map(x=>({x, v:1}))); const vis = new Set();
          _ses.c = c.filter(({x})=>_epOk(x) && x.d>150 && !auProg(x.id)?.fin && !vis.has(x.id) && vis.add(x.id));
        }
        if(t!==_ptN) return; const meta = min*60, C = _ses.c.filter(({x})=>x.d<=meta*1.08); let mejor = null;
        for(let i=0;i<500;i++){ const u = new Set(), l = []; let s = 0, v = 0; for(let n=0;n<14 && l.length<5;n++){ const q = C[Math.floor(Math.random()*C.length)]; if(!q || u.has(q.x.podId) || s+q.x.d>meta*1.06) continue; u.add(q.x.podId); l.push(q.x); s += q.x.d; v += q.v; if(s>meta*.94) break; } const nota = Math.abs(s-meta)/meta*20 - Math.min(v,6)*.25 + Math.random()*.4; if(l.length && (!mejor || nota<mejor.nota)) mejor = {l, s, nota}; }
        if(!mejor || mejor.s<meta*.5){ e.innerHTML = '<p class="au-vacio">No encuentro nada que encaje en ese rato. Prueba con más minutos o con otro ánimo.</p>'; return; }
        const col = ['#ff7a3d','#ff3b30','#e7b44c','#5be8a4','#7cb4ff']; _ses.l = auApuntar(mejor.l);
        e.innerHTML = `<div class="ses-r"><b>${auMin(mejor.s)}</b><small>${mejor.l.length===1 ? 'Un episodio' : mejor.l.length+' episodios'} · acabas a las ${new Date(Date.now()+mejor.s*1000).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}</small><div class="ses-b" aria-hidden="true">${mejor.l.map((x,i)=>`<i style="flex:${x.d};background:${col[i%5]}"></i>`).join('')}</div><div class="pa-acc"><button type="button" class="cta-btn" onclick="podSesionPoner()">Empezar</button><button type="button" class="cta-btn cta-sec" onclick="podSesion(1)">Otra mezcla</button></div></div>${epFilas(mejor.l, true)}`; _auPintar();
      }catch(x){ if(t===_ptN) e.innerHTML = _auFallo(x, 'podSesion()'); }
    }
    function podSesionPoner(){ const [a,...r] = _ses.l||[]; if(!a) return; auGuardar('cola', [...r.map(({desc,...c})=>c), ...auLeer('cola', []).filter(x=>!_ses.l.some(y=>y.id===x.id))]); auPoner(a, null); auAbrirGrande(); }

    // ══ CATAS: 40 segundos de cada episodio, a pantalla completa ═════════
    const CATA = {el:null, l:[], i:-1, ini:0, dura:40, n:0};
    async function cataAbrir(){
      const c = document.getElementById('cata-l'), n = ++CATA.n; auPausar();
      if(CATA.l.length && CATA.pais===podPais()){ CATA.i = -1; cataPoner(Math.max(0, Math.round(c.scrollTop/(c.clientHeight||1)))); return; }
      c.innerHTML = '<div class="cata"><span class="au-hueco cata-h"></span></div>';
      try{ const l = await podParaTi(40, 'cata'); if(n!==CATA.n) return; if(!l.length) throw new Error('vacio'); CATA.l = l; CATA.pais = podPais(); CATA.i = -1;
        c.innerHTML = l.map((x,i)=>{ const id = _escHtml(x.id), g = podGuardado(x.id), s = String(x.l||'').replace(/["\\\n<>]/g, encodeURIComponent); return `<section class="cata" data-i="${i}"><i class="cata-bg" style="background-image:url('${s.replace(/\/\d+x\d+bb/,'/300x300bb').replace(/'/g,'%27')}')"></i><button type="button" class="cata-art" onclick="cataAlternar()" aria-label="Pausar o seguir">${auArte(x,'disco')}<svg class="cata-ani" viewBox="0 0 100 100" aria-hidden="true"><rect x="1.500" y="1.500" width="97" height="97" rx="9" pathLength="100"/></svg><span class="cata-pp">${_auIco('play')}</span></button><div class="cata-t"><small>${_escHtml(x.por||'')}</small><h2>${_escHtml(x.n)}</h2><button type="button" class="au-pod-l" onclick="podAbrir('${_escHtml(x.podId)}')">${_escHtml(x.pod)} · ${auMin(x.d)} ›</button><p>${_escHtml(x.desc.slice(0,220))}</p></div><div class="cata-b"><button type="button" class="au-ico" aria-label="No me va" onclick="cataNo(${i})">${_auIco('x')}</button><button type="button" class="dial-play" onclick="cataSeguir(${i})">Seguir escuchando</button><button type="button" class="au-ico au-fav${g ? ' on' : ''}" aria-pressed="${g}" aria-label="Guardar en Mi lista" onclick="podGuardar('${id}');const s=podGuardado('${id}');this.classList.toggle('on',s);this.setAttribute('aria-pressed',s)">${_auIco('corazon')}</button></div></section>`; }).join('');
        c.scrollTop = 0; if(document.getElementById('p-catas').classList.contains('activa')) cataPoner(0);
      }catch(e){ if(n===CATA.n) c.innerHTML = `<div class="cata">${_auFallo(e, 'cataAbrir()')}</div>`; }
    }
    function _cataEl(){
      if(CATA.el) return CATA.el; const a = CATA.el = document.createElement('audio'); a.preload = 'auto'; a.hidden = true; document.body.appendChild(a);
      a.addEventListener('loadedmetadata', ()=>{ const d = isFinite(a.duration) ? a.duration : 0; CATA.ini = d>300 ? Math.floor(d*(.18+Math.random()*.25)) : 0; if(CATA.ini) try{ a.currentTime = CATA.ini; }catch(e){} });
      a.addEventListener('timeupdate', ()=>{ const s = document.querySelector('.cata.act'); if(!s) return; const p = Math.max(0, Math.min(1, (a.currentTime-CATA.ini)/CATA.dura)); s.style.setProperty('--p', (100-p*100).toFixed(1)); if(p>=1 && !a.paused){ a.pause(); cataMover(1); } });
      const est = ()=>document.querySelector('.cata.act')?.classList.toggle('para', a.paused); a.addEventListener('play', est); a.addEventListener('pause', est); a.addEventListener('playing', ()=>document.querySelector('.cata.act')?.classList.remove('espera'));
      a.addEventListener('error', ()=>{ if(a.getAttribute('src')) cataMover(1); }); return a;
    }
    function cataPoner(i){
      const x = CATA.l[i]; if(!x || i===CATA.i) return; CATA.i = i; const a = _cataEl(); document.querySelectorAll('.cata').forEach((s,k)=>{ s.classList.toggle('act', k===i); s.classList.remove('para'); if(k===i){ s.style.setProperty('--p', 100); s.classList.add('espera'); } });
      CATA.ini = 0; a.src = x.u; a.play().catch(e=>{ if(e.name!=='AbortError') document.querySelector('.cata.act')?.classList.add('para'); });
    }
    function cataMover(d){ const c = document.getElementById('cata-l'); c.scrollTo({top:(CATA.i+d)*c.clientHeight, behavior:'smooth'}); }
    function cataAlternar(){ const a = _cataEl(); if(a.paused) a.play().catch(()=>{}); else a.pause(); }
    function cataNo(i){ podGusto(CATA.l[i].gen, -1); cataMover(1); }
    function cataSeguir(i){ const x = CATA.l[i], s = CATA.el && isFinite(CATA.el.duration) ? Math.floor(CATA.el.currentTime) : 0; podGusto(x.gen, 2); cataParar(); auPoner(x, null, s||null); auAbrirGrande(); }
    function cataParar(){ const a = CATA.el; CATA.i = -1; if(a && a.getAttribute('src')){ a.pause(); a.removeAttribute('src'); a.load(); } }
    { const c = document.getElementById('cata-l'); let t = 0; c.addEventListener('scroll', ()=>{ clearTimeout(t); t = setTimeout(()=>{ if(CATA.l.length && document.getElementById('p-catas').classList.contains('activa')) cataPoner(Math.round(c.scrollTop/c.clientHeight)); }, 130); }, {passive:true}); }
    document.addEventListener('visibilitychange', ()=>{ if(document.hidden && CATA.el) CATA.el.pause(); });
