    // ══ MAPA DE SENSACIONES: lo que no has visto de tus plataformas, colocado de la calma a la tensión y de la luz a la oscuridad ══
    // La posición sale de los géneros de TMDB (el primero pesa más). Pones el dedo y salen los títulos más cercanos.
    // El rastro dorado es «tu zona»: dónde caen las películas y series que has visto.
    (function(){
      'use strict';
      // [tensión, luz] de cada género (de -1 a 1)
      const V = {28:[.75,.15], 12:[.35,.55], 16:[-.3,.75], 35:[-.6,.8], 80:[.5,-.6], 18:[-.2,-.35], 10751:[-.65,.85], 14:[.1,.45], 36:[.05,-.35],
        27:[.9,-.9], 10402:[-.4,.6], 9648:[.45,-.5], 10749:[-.7,.45], 878:[.4,-.1], 53:[.8,-.55], 10752:[.6,-.75], 37:[.35,-.2],
        10759:[.6,.3], 10765:[.3,.05], 10768:[.45,-.6], 10762:[-.75,.9], 10764:[-.3,.5], 10766:[-.2,.15]};
      const PESO = [1, .55, .35, .25, .2];
      // Sensaciones de «¿Qué te apetece sentir?», en su sitio del mapa
      const SITIOS = {contento:[-.62,.78], romantico:[-.78,.42], triste:[-.32,.6], estresado:[-.6,.12], nostalgia:[-.15,.32], otromundo:[.22,.52],
        adrenalina:[.72,.22], aburrido:[.5,-.22], emocion:[-.45,-.3], pensativo:[-.18,-.6], miedo:[.78,-.78]};
      const FALLO_EXP = [['aburrido','Algo que enganche','#ff9f0a'],['contento','Reírme','#ffd60a'],['miedo','Pasar miedo','#8e8e93'],['emocion','Emocionarme','#64d2ff'],
        ['adrenalina','Sentir adrenalina','#ff453a'],['romantico','Enamorarme','#ff375f'],['otromundo','Viajar a otro mundo','#bf5af2'],['estresado','Desconectar','#30d158'],
        ['triste','Sentirme mejor','#ffcc66'],['pensativo','Darle vueltas','#5e9cff'],['nostalgia','Tirar de nostalgia','#d4a373']];
      const EXP = () => (typeof EXPERIENCIAS !== 'undefined' && Array.isArray(EXPERIENCIAS)) ? EXPERIENCIAS : FALLO_EXP;
      // Colores de las cuatro esquinas: calma y luz, tensión y luz, tensión y oscuridad, calma y oscuridad
      const ESQ = [[255,214,10], [255,140,40], [235,60,90], [90,140,255]];
      const hash = (n, s) => { let h = (n * 2654435761 + s * 40503) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h % 10000) / 10000; };
      const estirar = v => Math.sign(v) * Math.min(1, Math.pow(Math.abs(v) / .9, .78));

      function posicion(generos, id){
        let sx = 0, sy = 0, w = 0, k = 0;
        for(const g of generos || []){ const v = V[g]; if(!v) continue; const p = PESO[Math.min(k++, PESO.length - 1)]; sx += v[0]*p; sy += v[1]*p; w += p; }
        if(!w) return null;
        return [Math.max(-.97, Math.min(.97, estirar(sx/w) + (hash(id, 1) - .5) * .17)), Math.max(-.97, Math.min(.97, estirar(sy/w) + (hash(id, 2) - .5) * .17))];
      }
      function colorDe(x, y){
        const u = (x + 1) / 2, v = (1 - y) / 2, c = [0, 1, 2].map(i => ESQ[0][i]*(1-u)*(1-v) + ESQ[1][i]*u*(1-v) + ESQ[2][i]*u*v + ESQ[3][i]*(1-u)*v);
        return c.map(Math.round);
      }
      function zonaTxt(x, y){
        const a = x < -.5 ? 'muy tranquilo' : x < -.15 ? 'tranquilo' : x > .5 ? 'muy tenso' : x > .15 ? 'tenso' : '';
        const b = y > .5 ? 'muy luminoso' : y > .15 ? 'luminoso' : y < -.5 ? 'muy oscuro' : y < -.15 ? 'oscuro' : '';
        const t = [a, b].filter(Boolean).join(' y ') || 'en el término medio';
        return t[0].toUpperCase() + t.slice(1);
      }

      // ── Datos: lo que no has visto en tus plataformas (TMDB), guardado unas horas ──
      const CACHE = 'cm:msCache1', HORAS = 10;
      const F = {tipo: 'todo', corta: false, anim: false};
      let TODO = [], VIS = [], RASTRO = [], cargando = null;
      function plataformas(){ return typeof _descMisPlats === 'function' ? _descMisPlats() : []; }
      const claveCache = () => [plataformas().join('|'), F.corta ? 1 : 0, F.anim ? 1 : 0, typeof perfilActivo !== 'undefined' ? perfilActivo : ''].join(':');
      async function pedir(){
        const k = claveCache();
        try{ const c = JSON.parse(localStorage.getItem(CACHE) || 'null'); if(c && c.k === k && Date.now() - c.t < HORAS*36e5) return c.l; }catch(e){}
        const prov = plataformas().join('|'), pq = prov && typeof _descProvQ === 'function' ? _descProvQ(prov) : '';
        const fueraP = ['99', '10770'].concat(F.anim ? [] : ['16']).join(','), fueraS = ['99', '10763', '10764', '10766', '10767'].concat(F.anim ? [] : ['16']).join(',');
        const rutas = [];
        for(let p = 1; p <= 7; p++) rutas.push(['movie', `/discover/movie&language=es-ES&sort_by=popularity.desc&vote_count.gte=150&with_runtime.gte=60${F.corta ? '&with_runtime.lte=105' : ''}&without_genres=${fueraP}${pq}&page=${p}`]);
        if(!F.corta) for(let p = 1; p <= 5; p++) rutas.push(['tv', `/discover/tv&language=es-ES&sort_by=popularity.desc&vote_count.gte=80&without_genres=${fueraS}${pq}&page=${p}`]);
        const vistos = new Set(), l = [];
        const res = await Promise.all(rutas.map(([t, r]) => _tmdbJson(r).then(d => [t, d], () => [t, null])));
        if(res.every(([, d]) => !d)) throw new Error('red');
        res.forEach(([t, d]) => (d && d.results || []).forEach(x => {
          const k2 = t + x.id; if(vistos.has(k2)) return; vistos.add(k2);
          const f = x.release_date || x.first_air_date || '';
          if(!x.poster_path || !(x.genre_ids || []).length) return;
          l.push([x.id, t === 'tv' ? 1 : 0, (t === 'tv' ? x.name || x.title : x.title || x.name) || '', x.poster_path, f ? +f.slice(0, 4) : 0, x.genre_ids.slice(0, 5), x.vote_count || 0]);
        }));
        try{ localStorage.setItem(CACHE, JSON.stringify({k, t: Date.now(), l})); }catch(e){}
        return l;
      }
      function preparar(l){
        TODO = l.map(([id, s, t, p, y, g, vc]) => {
          const pos = posicion(g, id); if(!pos) return null;
          const tipo = s ? 'tv' : 'movie';
          return {id, tipo, t, p, y, g, vc, x: pos[0], y2: pos[1], c: colorDe(pos[0], pos[1]), r: 1.4 + Math.min(2.2, Math.log10(Math.max(10, vc)) - 1) * .8, fase: hash(id, 3) * 6.28};
        }).filter(Boolean);
        filtrar();
      }
      function filtrar(){
        VIS = TODO.filter(o => (F.tipo === 'todo' || o.tipo === F.tipo) && !XP.visto(o.id, o.tipo) && !XP.oculto(o.id, o.tipo));
      }
      async function cargarRastro(){
        const lista = await XP.vistos();
        const pintar = mapa => { RASTRO = []; mapa.forEach((i, k) => { const p = posicion(i.g, +k.split(':')[1]); if(p) RASTRO.push(p); }); fondoListo = false; };
        // primero lo que ya hay guardado; luego se completan hasta 80 que falten
        pintar(await XP.infoVistos(lista, 0));
        actualizarSalir();
        const completo = await XP.infoVistos(lista, 80);
        if(completo.size > RASTRO.length){ pintar(completo); actualizarSalir(); }
      }

      // ── Pantalla ──
      let EL = null, ctx = null, W = 0, H = 0, DPR = 1, AREA = null, fondo = null, fondoListo = false, montado = false, raf = 0;
      const L = {x: -.1, y: .25, tx: -.1, ty: .25, r: 52};   // el círculo (lupa), en coordenadas del mapa
      let sel = [], firma = '', elegido = null, tCartas = 0;
      function montar(){
        if(montado) return; montado = true;
        const $ = id => document.getElementById(id);
        EL = {raiz: $('p-sensaciones'), lienzo: $('ms-lienzo'), ets: $('ms-ets'), zona: $('ms-zona'), cuenta: $('ms-cuenta'), cartas: $('ms-cartas'),
              filtros: $('ms-filtros'), info: $('ms-info'), cargando: $('ms-cargando'), abajo: document.querySelector('#p-sensaciones .ms-abajo')};
        ctx = EL.lienzo.getContext('2d');
        new ResizeObserver(medir).observe(EL.raiz);
        document.addEventListener('visibilitychange', () => { if(!document.hidden && activa()) bucle(); });
        new MutationObserver(() => { if(activa()) { medir(); bucle(); } }).observe(EL.raiz, {attributes: true, attributeFilter: ['class']});
        EL.ets.innerHTML = EXP().filter(([k]) => SITIOS[k]).map(([k, t, c]) => `<button type="button" class="ms-et" data-k="${k}" style="--c:${c}">${XP.esc(t)}</button>`).join('');
        EL.ets.addEventListener('click', e => { const b = e.target.closest('.ms-et'); if(!b) return; const s = SITIOS[b.dataset.k]; moverA(s[0], s[1]); });
        EL.filtros.addEventListener('click', e => {
          const b = e.target.closest('button'); if(!b || b.disabled) return;
          if(b.dataset.tipo){ F.tipo = b.dataset.tipo; EL.filtros.querySelectorAll('[data-tipo]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); pintarFiltros(); filtrar(); refrescar(true); return; }
          if(b.dataset.f === 'corta'){ F.corta = !F.corta; if(F.corta && F.tipo === 'tv'){ F.tipo = 'todo'; } pintarFiltros(); recargar(); return; }
          if(b.dataset.f === 'anim'){ F.anim = !F.anim; pintarFiltros(); recargar(); return; }
          if(b.dataset.f === 'salir') salirDeZona();
        });
        EL.cartas.addEventListener('click', e => {
          const b = e.target.closest('.ms-carta'); if(!b) return;
          const o = sel.find(o => o.tipo + o.id === b.dataset.k); if(o) XP.ficha(o.id, o.tipo, o.t, o.p, o.y);
        });
        eventosLienzo();
        EL.raiz.addEventListener('keydown', e => {
          if(e.target.closest('input')) return;
          const d = .08; let dx = 0, dy = 0;
          if(e.key === 'ArrowLeft') dx = -d; else if(e.key === 'ArrowRight') dx = d; else if(e.key === 'ArrowUp') dy = d; else if(e.key === 'ArrowDown') dy = -d;
          else if(e.key === 'Escape' && !EL.info.hidden){ sensacionesInfo(false); return; } else return;
          e.preventDefault(); moverA(L.tx + dx, L.ty + dy);
        });
      }
      const activa = () => EL && EL.raiz.classList.contains('activa') && !document.hidden;
      function pintarFiltros(){
        EL.filtros.querySelectorAll('[data-tipo]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.tipo === F.tipo)));
        const c = EL.filtros.querySelector('[data-f="corta"]'), a = EL.filtros.querySelector('[data-f="anim"]');
        c.setAttribute('aria-pressed', String(F.corta)); a.setAttribute('aria-pressed', String(F.anim));
        c.title = F.corta ? 'Solo películas de menos de 1 h 45' : '';
        EL.filtros.querySelector('[data-tipo="tv"]').disabled = F.corta;
      }
      function actualizarSalir(){ const b = EL && EL.filtros.querySelector('[data-f="salir"]'); if(b) b.disabled = RASTRO.length < 3; }
      function medir(){
        if(!EL) return;
        const r = EL.raiz.getBoundingClientRect(); if(!r.width) return;
        DPR = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height;
        EL.lienzo.width = Math.round(W * DPR); EL.lienzo.height = Math.round(H * DPR);
        const arriba = (EL.filtros.getBoundingClientRect().bottom - r.top) + 26, abajo = EL.abajo ? EL.abajo.getBoundingClientRect().height - 20 : 220;
        EL.raiz.style.setProperty('--ms-abajo', Math.round(abajo) + 'px');
        const lado = 34;
        AREA = {x: lado, y: arriba, w: Math.max(100, W - lado*2), h: Math.max(140, H - arriba - abajo)};
        L.r = Math.max(42, Math.min(64, Math.min(AREA.w, AREA.h) * .13));
        fondoListo = false;
        colocarEtiquetas();
      }
      const aPx = (x, y) => [AREA.x + (x + 1) / 2 * AREA.w, AREA.y + (1 - y) / 2 * AREA.h];
      const deP = (px, py) => [Math.max(-1, Math.min(1, (px - AREA.x) / AREA.w * 2 - 1)), Math.max(-1, Math.min(1, 1 - (py - AREA.y) / AREA.h * 2))];
      function colocarEtiquetas(){
        if(!AREA) return;
        EL.ets.querySelectorAll('.ms-et').forEach(b => { const s = SITIOS[b.dataset.k], [px, py] = aPx(s[0], s[1]); b.style.left = px + 'px'; b.style.top = py + 'px'; });
      }
      // Fondo: nebulosa de colores + rastro dorado de tu zona (se dibuja una vez por tamaño)
      function dibujarFondo(){
        if(!fondo) fondo = document.createElement('canvas');
        fondo.width = EL.lienzo.width; fondo.height = EL.lienzo.height;
        const g = fondo.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0);
        g.fillStyle = '#07070b'; g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = 'lighter';
        [[-1, 1, 0], [1, 1, 1], [1, -1, 2], [-1, -1, 3]].forEach(([x, y, i]) => {
          const [px, py] = aPx(x * .8, y * .8), rr = Math.max(AREA.w, AREA.h) * .62, c = ESQ[i];
          const gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, `rgba(${c},.20)`); gr.addColorStop(1, `rgba(${c},0)`);
          g.fillStyle = gr; g.fillRect(0, 0, W, H);
        });
        // ejes muy suaves
        g.globalCompositeOperation = 'source-over';
        g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1; g.setLineDash([3, 6]);
        const [cx, cy] = aPx(0, 0); g.beginPath(); g.moveTo(AREA.x, cy); g.lineTo(AREA.x + AREA.w, cy); g.moveTo(cx, AREA.y); g.lineTo(cx, AREA.y + AREA.h); g.stroke(); g.setLineDash([]);
        if(RASTRO.length){
          g.globalCompositeOperation = 'lighter';
          const rr = Math.min(AREA.w, AREA.h) * .07, a = Math.max(.035, Math.min(.12, 2.4 / RASTRO.length));
          RASTRO.forEach(([x, y]) => { const [px, py] = aPx(x, y), gr = g.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, `rgba(255,200,90,${a})`); gr.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = gr; g.fillRect(px - rr, py - rr, rr*2, rr*2); });
          g.globalCompositeOperation = 'source-over';
        }
        fondoListo = true;
      }
      function dibujar(t){
        if(!AREA || !W) return;
        if(!fondoListo) dibujarFondo();
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(fondo, 0, 0); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        const [lx, ly] = aPx(L.x, L.y), r2 = L.r * L.r, cerca = new Set(sel.map(o => o.tipo + o.id));
        ctx.globalCompositeOperation = 'lighter';
        for(const o of VIS){
          const [px, py] = aPx(o.x, o.y2), dentro = cerca.has(o.tipo + o.id);
          const tw = XP.reduceMov ? 1 : .72 + .28 * Math.sin(t / 900 + o.fase);
          const r = dentro ? o.r + 1.3 : o.r;
          ctx.fillStyle = `rgba(${o.c},${(dentro ? .95 : .55) * tw})`;
          ctx.beginPath(); ctx.arc(px, py, r, 0, 6.2832); ctx.fill();
          if(dentro){ ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(px, py, r * .45, 0, 6.2832); ctx.fill(); }
        }
        ctx.globalCompositeOperation = 'source-over';
        if(elegido){ const [px, py] = aPx(elegido.x, elegido.y2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, py, elegido.r + 5, 0, 6.2832); ctx.stroke(); }
        // la lupa
        const gr = ctx.createRadialGradient(lx, ly, L.r * .6, lx, ly, L.r * 1.5); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.45, 'rgba(255,255,255,.07)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(lx, ly, L.r * 1.5, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(lx, ly, L.r, 0, 6.2832); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(lx - 5, ly); ctx.lineTo(lx + 5, ly); ctx.moveTo(lx, ly - 5); ctx.lineTo(lx, ly + 5); ctx.stroke();
      }
      function bucle(){
        cancelAnimationFrame(raf);
        let ultimo = 0;
        const paso = t => {
          if(!activa()) return;
          const k = XP.reduceMov ? 1 : .22;
          L.x += (L.tx - L.x) * k; L.y += (L.ty - L.y) * k;
          const mov = Math.abs(L.tx - L.x) + Math.abs(L.ty - L.y) > .0005;
          if(mov || t - ultimo > 50){ ultimo = t; elegirCerca(); dibujar(t); }
          raf = requestAnimationFrame(paso);
        };
        raf = requestAnimationFrame(paso);
      }
      // Los títulos dentro (o más cerca) de la lupa
      function elegirCerca(){
        if(!AREA) return;
        const [lx, ly] = aPx(L.x, L.y);
        const d = VIS.map(o => { const [px, py] = aPx(o.x, o.y2); return [o, (px - lx) ** 2 + (py - ly) ** 2]; }).sort((a, b) => a[1] - b[1]);
        const dentro = d.filter(([, dd]) => dd <= L.r * L.r);
        sel = (dentro.length >= 6 ? dentro.slice(0, 16) : d.slice(0, Math.max(6, dentro.length))).map(([o]) => o);
        const f = sel.map(o => o.tipo + o.id).join(',');
        if(f !== firma){ firma = f; clearTimeout(tCartas); tCartas = setTimeout(() => pintarCartas(dentro.length), 110); }
        const z = zonaTxt(L.tx, L.ty); if(EL.zona.textContent !== z) EL.zona.textContent = z;
        EL.ets.querySelectorAll('.ms-et').forEach(b => { const s = SITIOS[b.dataset.k]; b.classList.toggle('cerca', Math.hypot(s[0] - L.x, s[1] - L.y) < .28); });
      }
      function pintarCartas(nDentro){
        const nP = VIS.filter(o => o.tipo === 'movie').length, nS = VIS.length - nP;
        const donde = plataformas().length ? 'en tus plataformas' : 'en todo el catálogo';
        EL.cuenta.innerHTML = VIS.length ? `<b>${XP.cuenta(nP, nS)}</b> sin ver ${donde}${F.corta ? ', de menos de 1 h 45' : ''}`
          : `No queda nada sin ver ${donde} con estos filtros.`;
        if(!sel.length){ EL.cartas.innerHTML = ''; return; }
        EL.cartas.innerHTML = sel.map(o => `<button type="button" class="ms-carta${elegido === o ? ' sel' : ''}" data-k="${o.tipo}${o.id}" aria-label="${XP.esc(o.t)}${o.y ? ', ' + o.y : ''}">
          <span class="ms-carta-p" style="background-image:url(${XP.poster(o.p)});--c:rgb(${o.c})"><i></i>${o.tipo === 'tv' ? '<em>Serie</em>' : ''}</span>
          <span class="ms-carta-t">${XP.esc(o.t)}</span><span class="ms-carta-s">${o.y || ''}</span></button>`).join('');
        if(elegido){ const b = EL.cartas.querySelector('.sel'); if(b) b.scrollIntoView({block: 'nearest', inline: 'center', behavior: XP.reduceMov ? 'auto' : 'smooth'}); }
        else EL.cartas.scrollLeft = 0;
      }
      function moverA(x, y){ L.tx = Math.max(-1, Math.min(1, x)); L.ty = Math.max(-1, Math.min(1, y)); elegido = null; }
      function eventosLienzo(){
        const c = EL.lienzo; let ab = null;
        c.addEventListener('pointerdown', e => {
          if(e.button) return;
          const r = c.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
          ab = {x: px, y: py, mov: false};
          try{ c.setPointerCapture(e.pointerId); }catch(er){}
          const [x, y] = deP(px, py); moverA(x, y);
        });
        c.addEventListener('pointermove', e => {
          if(!ab) return;
          const r = c.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
          if(Math.hypot(px - ab.x, py - ab.y) > 5) ab.mov = true;
          const [x, y] = deP(px, py); moverA(x, y);
        });
        c.addEventListener('pointerup', e => {
          if(!ab) return; const a = ab; ab = null;
          if(a.mov) return;
          // un toque encima de un punto lo elige
          let mejor = null, md = 15 * 15;
          for(const o of VIS){ const [px, py] = aPx(o.x, o.y2), dd = (px - a.x) ** 2 + (py - a.y) ** 2; if(dd < md){ md = dd; mejor = o; } }
          if(mejor){ L.tx = mejor.x; L.ty = mejor.y2; elegido = mejor; firma = ''; }
        });
        c.addEventListener('pointercancel', () => { ab = null; });
      }
      function salirDeZona(){
        if(RASTRO.length < 3) return;
        const cx = RASTRO.reduce((s, p) => s + p[0], 0) / RASTRO.length, cy = RASTRO.reduce((s, p) => s + p[1], 0) / RASTRO.length;
        let tx = -cx, ty = -cy; const n = Math.hypot(tx, ty) || 1; tx = tx / n * .72; ty = ty / n * .72;
        if(Math.hypot(cx, cy) < .08){ tx = cx > 0 ? -.72 : .72; ty = cy > 0 ? -.6 : .6; }
        moverA(tx, ty);
        if(typeof _aviso === 'function') _aviso(`Sueles moverte por la zona «${zonaTxt(cx, cy).toLowerCase()}». Aquí, justo al otro lado, está lo que casi nunca ves.`);
      }
      function refrescar(forzarCartas){ fondoListo = false; if(forzarCartas) firma = null; elegirCerca(); }
      async function recargar(){
        EL.cargando.hidden = false; EL.cargando.innerHTML = '<p>Colocando títulos en el mapa…</p>';
        try{ preparar(await pedir()); EL.cargando.hidden = true; refrescar(true); }
        catch(e){ mostrarError(); }
      }
      function mostrarError(){
        EL.cargando.hidden = false;
        EL.cargando.innerHTML = XP.haySesion()
          ? '<div><p>No hemos podido traer los títulos. Comprueba tu conexión.</p><button type="button" class="xp-btn" onclick="abrirSensaciones()">Reintentar</button></div>'
          : '<div><p>Inicia sesión para ver el mapa con lo que tienes en tus plataformas.</p><button type="button" class="xp-btn" onclick="mostrarCuenta()">Iniciar sesión</button></div>';
      }
      window.sensacionesInfo = mostrar => { EL.info.hidden = mostrar === false; if(!EL.info.hidden) EL.info.querySelector('button').focus({preventScroll: true}); else try{ localStorage.setItem('cm:msInfoVisto', '1'); }catch(e){} };
      window.abrirSensaciones = async function(opts){
        opts = opts || {};
        irA('p-sensaciones'); montar(); pintarFiltros();
        requestAnimationFrame(() => { medir(); bucle(); });
        if(opts.mood && SITIOS[opts.mood]){ const s = SITIOS[opts.mood]; L.x = L.tx = s[0]; L.y = L.ty = s[1]; }
        if(!XP.haySesion()){ mostrarError(); return; }
        EL.cargando.hidden = false; EL.cargando.innerHTML = '<p>Colocando títulos en el mapa…</p>';
        if(cargando) return cargando;
        cargando = (async () => {
          try{ preparar(await pedir()); EL.cargando.hidden = true; refrescar(true); }
          catch(e){ mostrarError(); return; }
          finally{ cargando = null; }
          if(!localStorage.getItem('cm:msInfoVisto')) setTimeout(() => sensacionesInfo(true), 500);
          cargarRastro().catch(() => {});
        })();
        return cargando;
      };
      window._sensaciones = {posicion, zonaTxt, colorDe, F, L, get VIS(){ return VIS; }, get sel(){ return sel; }, get RASTRO(){ return RASTRO; }, elegirCerca, dibujar: t => dibujar(t || 0)};
    })();
