    // ══ CINE A TU ALREDEDOR: dónde se rodaron las películas y series, con un mapa centrado en ti ══
    // Datos: datos/rodajes.json (lugar de rodaje de Wikidata, P915; continentes de Natural Earth).
    // Tres clases de lugar: sitio exacto (calle, edificio, estación…), ciudad o pueblo, y zona (región, isla, montaña…).
    // El mapa es una proyección azimutal equidistante centrada en el punto elegido: de cerca es un radar con anillos
    // de distancia y, al alejarse del todo, la Tierra entera cabe en un círculo.
    (function(){
      'use strict';
      const RAD = Math.PI / 180, RT = 6371;
      const MIN_R = .6, MAX_R = 20000;                 // radio visible, en km
      const INICIO = {lat: 40.4168, lon: -3.7038, r: 650, n: 'España'};   // sin ubicación: España entera
      const CLASE = ['Sitio exacto', 'Ciudad o pueblo', 'Zona'];
      const ZONA_R = 80;   // por debajo de este radio (km) no se pintan las zonas (regiones, islas, sierras…)

      // ── Datos ──
      let D = null, LUG = [], TIT = [], PAIS = [], COSTA = [], cargando = null;
      async function cargar(){
        if(D) return D;
        const r = await fetch('datos/rodajes.json?v=7b8ba2d1'); if(!r.ok) throw new Error('red');
        D = await r.json();
        PAIS = D.p;
        TIT = D.t.map((t, i) => ({i, id: t[0], tipo: t[1] ? 'tv' : 'movie', y: t[2], t: t[3], paises: (t[4] || []).map(k => PAIS[k]), lug: [], k: XP.norm(t[3])}));
        LUG = D.l.map((l, i) => {
          const la = l[0] * RAD, lo = l[1] * RAD;
          const o = {i, lat: l[0], lon: l[1], la, lo, cla: Math.cos(la), sla: Math.sin(la), n: l[2] ? l[2][0].toUpperCase() + l[2].slice(1) : '', c: l[3], pais: l[4] >= 0 ? PAIS[l[4]] : '', tipo: l[5] || '', tit: l[6], k: XP.norm(l[2])};
          o.tit.forEach(t => TIT[t].lug.push(i));
          return o;
        });
        // contornos de tierra: [lat, lon] en décimas de grado → radianes, con seno y coseno ya calculados
        COSTA = (D.costa || []).map(r => {
          const n = r.length / 2, la = new Float32Array(n), lo = new Float32Array(n), c = new Float32Array(n), sn = new Float32Array(n);
          for(let i = 0; i < n; i++){ la[i] = r[2 * i] / 10 * RAD; lo[i] = r[2 * i + 1] / 10 * RAD; c[i] = Math.cos(la[i]); sn[i] = Math.sin(la[i]); }
          return {n, la, lo, c, sn};
        });
        return D;
      }

      // ── Geometría ──
      const S = {lat: INICIO.lat, lon: INICIO.lon, r: INICIO.r, yo: null, sel: null, lista: null, titulo: null, quiere: null, nombre: ''};
      let C = null;   // centro en radianes y escala de la vista actual
      // el centro de la vista va en la parte del mapa que deja libre la lista (abajo en el móvil, a la derecha en grande)
      const ancha = () => W >= 900;
      const fyObjetivo = () => ancha() ? .5 : EL && EL.raiz.classList.contains('rd-plegada') ? .47 : .40;
      function vista(){
        const la = S.lat * RAD, lo = S.lon * RAD, wl = ancha() ? W - 432 : W;
        if(S.fy == null) S.fy = fyObjetivo();
        C = {la, lo, cla: Math.cos(la), sla: Math.sin(la), esc: (Math.min(wl, H * .62) / 2) / (S.r / RT), cx: wl / 2, cy: H * S.fy};
      }
      // distancia angular (rad) y rumbo desde el centro
      function proy(la, lo, cla, sla){
        const dl = lo - C.lo, cdl = Math.cos(dl);
        const cc = C.sla * sla + C.cla * cla * cdl;
        const c = Math.acos(Math.max(-1, Math.min(1, cc)));
        if(c > Math.PI - .02) return null;
        const az = Math.atan2(Math.sin(dl) * cla, C.cla * sla - C.sla * cla * cdl);
        const d = c * C.esc;
        return [C.cx + d * Math.sin(az), C.cy - d * Math.cos(az), c];
      }
      // el punto que está a distancia c (rad) y rumbo az desde (la, lo)
      function destino(la, lo, c, az){
        const la2 = Math.asin(Math.sin(la) * Math.cos(c) + Math.cos(la) * Math.sin(c) * Math.cos(az));
        const lo2 = lo + Math.atan2(Math.sin(az) * Math.sin(c) * Math.cos(la), Math.cos(c) - Math.sin(la) * Math.sin(la2));
        return [la2, ((lo2 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI];
      }
      function km(a, b){   // distancia en km entre dos lugares {la, lo}
        const x = Math.sin((b.la - a.la) / 2) ** 2 + Math.cos(a.la) * Math.cos(b.la) * Math.sin((b.lo - a.lo) / 2) ** 2;
        return 2 * RT * Math.asin(Math.min(1, Math.sqrt(x)));
      }
      const dist = (o, d) => o.c === 1 && d < 5 ? 'estás aquí' : fmtKm(d);   // a una ciudad en la que ya estás no se le pone distancia
      const fmtKm = d => d < 1 ? `a ${Math.max(50, Math.round(d * 1000 / 50) * 50)} m` : d < 10 ? `a ${d.toFixed(1).replace('.', ',')} km` : `a ${XP.miles(Math.round(d))} km`;
      const centro = () => ({la: S.lat * RAD, lo: S.lon * RAD});

      // ── Mapa de fondo: teselas oscuras de Esri (base con calles y, encima, capa de nombres) ──
      // Cada tesela se coloca por sus tres esquinas en la proyección del radar, así encaja aunque no sea Mercator.
      const TES = new Map(), TES_LADO = 256;
      const TES_CAPAS = ['World_Dark_Gray_Base', 'World_Dark_Gray_Reference'], TES_ZMAX = 16;
      const tesUrl = (c, z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${TES_CAPAS[c]}/MapServer/tile/${z}/${y}/${x}`;
      function tesela(c, z, x, y, pedir){
        const k = c + '/' + z + '/' + x + '/' + y; let t = TES.get(k);
        if(t){ TES.delete(k); TES.set(k, t); return t; }   // la más usada pasa al final: se borran antes las viejas
        if(!pedir) return null;
        if(TES.size > 600){ let n = TES.size - 460; for(const kk of TES.keys()){ TES.delete(kk); if(--n <= 0) break; } }
        const img = new Image(); t = {img, ok: false};
        img.decoding = 'async'; img.onload = () => { t.ok = true; sucio = true; }; img.src = tesUrl(c, z, x, y);
        TES.set(k, t); return t;
      }
      const yLat = (y, n) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n)));
      const latY = (la, n) => (1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2 * n;
      function pintarTeselas(alfa){
        const z = Math.max(2, Math.min(TES_ZMAX, Math.round(Math.log2((C.esc / RT) * 40075 * Math.cos(C.la) / TES_LADO))));
        const n = 2 ** z;
        // lo que cabe en pantalla: se recorre un círculo que la abarca
        const dMax = Math.min(Math.PI * .45, Math.hypot(Math.max(C.cx, W - C.cx), Math.max(C.cy, H - C.cy)) / C.esc);
        let la0 = C.la, la1 = C.la, dl0 = 0, dl1 = 0;
        for(let k = 0; k < 24; k++){
          const [la, lo] = destino(C.la, C.lo, dMax, k * Math.PI / 12);
          let dl = lo - C.lo; dl = ((dl + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
          la0 = Math.min(la0, la); la1 = Math.max(la1, la); dl0 = Math.min(dl0, dl); dl1 = Math.max(dl1, dl);
        }
        const lim = 85.05 * RAD; la0 = Math.max(-lim, la0); la1 = Math.min(lim, la1);
        const x0 = Math.floor((C.lo + dl0 + Math.PI) / (2 * Math.PI) * n), x1 = Math.floor((C.lo + dl1 + Math.PI) / (2 * Math.PI) * n);
        const y0 = Math.max(0, Math.floor(latY(la1, n))), y1 = Math.min(n - 1, Math.floor(latY(la0, n)));
        if((x1 - x0 + 1) * (y1 - y0 + 1) > 120) return false;
        const P = (y, x) => { const la = yLat(y, n), lo = x / n * 2 * Math.PI - Math.PI; return proy(la, lo, Math.cos(la), Math.sin(la)); };
        // las teselas grandes (vista lejana) se parten en trozos para que sigan la curva de la proyección sin dejar rendijas
        const m = z <= 5 ? 6 : z <= 7 ? 4 : z <= 10 ? 2 : 1, L = TES_LADO / m;
        ctx.save(); ctx.globalAlpha = alfa; ctx.imageSmoothingQuality = 'high';
        for(let c = 0; c < TES_CAPAS.length; c++) for(let y = y0; y <= y1; y++) for(let xx = x0; xx <= x1; xx++){
          const x = ((xx % n) + n) % n;
          // si la tesela aún no ha llegado, se estira la de un nivel más alejado que ya esté
          let t = tesela(c, z, x, y, true), img = null, sx = 0, sy = 0, sl = 0;
          if(t.ok){ img = t.img; sl = img.naturalWidth; }
          else for(let dz = 1; dz <= 5 && z - dz >= 0; dz++){
            const a = tesela(c, z - dz, x >> dz, y >> dz, false); if(!a || !a.ok) continue;
            const m = 1 << dz; sl = a.img.naturalWidth / m; sx = (x - ((x >> dz) << dz)) * sl; sy = (y - ((y >> dz) << dz)) * sl; img = a.img; break;
          }
          if(!img) continue;
          const q = sl / m;
          for(let i = 0; i < m; i++) for(let j = 0; j < m; j++){
            const p0 = P(y + i / m, xx + j / m), p1 = P(y + i / m, xx + (j + 1) / m), p2 = P(y + (i + 1) / m, xx + j / m); if(!p0 || !p1 || !p2) continue;
            ctx.setTransform(DPR * (p1[0] - p0[0]) / L, DPR * (p1[1] - p0[1]) / L, DPR * (p2[0] - p0[0]) / L, DPR * (p2[1] - p0[1]) / L, DPR * p0[0], DPR * p0[1]);
            ctx.drawImage(img, sx + j * q, sy + i * q, q, q, 0, 0, L * 1.012 + .6, L * 1.012 + .6);   // un pelo más grande: sin rayas entre trozos
          }
        }
        ctx.restore(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        return true;
      }

      // ── Pantalla ──
      let EL = null, ctx = null, W = 0, H = 0, DPR = 1, montado = false, raf = 0, sucio = true, PUNTOS = [], ultimoT = 0;
      const activa = () => EL && EL.raiz.classList.contains('activa') && !document.hidden;
      function medir(){
        const r = EL.raiz.getBoundingClientRect(); if(!r.width) return;
        DPR = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height;
        EL.lienzo.width = Math.round(W * DPR); EL.lienzo.height = Math.round(H * DPR); sucio = true;
      }
      function enPoligono(x, y, pts){
        let d = false;
        for(let i = 0, j = pts.length - 1; i < pts.length; j = i++){
          const a = pts[i], b = pts[j];
          if((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d;
        }
        return d;
      }
      const ANILLOS = [.5, 1, 2, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000];
      function dibujar(t){
        if(!W || !D) return;
        vista();
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.fillStyle = '#0a0c12'; ctx.fillRect(0, 0, W, H);
        const rMax = Math.PI * C.esc;    // el borde del mundo
        // el mundo entero: un disco
        if(rMax < Math.hypot(W, H)){
          ctx.fillStyle = '#0e1220'; ctx.beginPath(); ctx.arc(C.cx, C.cy, rMax, 0, 7); ctx.fill();
          ctx.strokeStyle = 'rgba(120,150,220,.25)'; ctx.lineWidth = 1; ctx.stroke();
        }
        // mapa de verdad de cerca; de lejos se va apagando y quedan los continentes
        const aTes = S.r <= 350 ? 1 : S.r >= 1100 ? 0 : 1 - (S.r - 350) / 750;
        const hayTes = aTes > 0 && pintarTeselas(aTes);
        // continentes: contornos de Natural Earth 110m. De cerca no se pintan, porque a esa escala la costa
        // simplificada se desvía varios km y pondría el mar donde no está.
        if(S.r > 150){
          const a = Math.min(1, (S.r - 150) / 250) * (hayTes ? 1 - aTes * .8 : 1);
          ctx.fillStyle = `rgba(96,116,168,${.2 * a})`; ctx.strokeStyle = `rgba(150,170,225,${.38 * a})`; ctx.lineWidth = 1; ctx.lineJoin = 'round';
          for(const r of COSTA){
            const pts = []; let entero = true, dentro = false;
            for(let i = 0; i < r.n; i++){
              const p = proy(r.la[i], r.lo[i], r.c[i], r.sn[i]);
              if(!p || p[2] > 2.8){ entero = false; pts.push(null); continue; }   // cerca del antípoda la proyección se rompe
              if(p[0] > -60 && p[0] < W + 60 && p[1] > -60 && p[1] < H + 60) dentro = true;
              pts.push(p);
            }
            if(!dentro && entero){
              // puede envolver la pantalla entera (estamos en medio de un continente)
              if(!enPoligono(C.cx, C.cy, pts)) continue;
            }
            ctx.beginPath(); let abierto = false;
            for(const p of pts){
              if(!p){ abierto = false; continue; }
              if(abierto) ctx.lineTo(p[0], p[1]); else { ctx.moveTo(p[0], p[1]); abierto = true; }
            }
            if(entero){ ctx.closePath(); ctx.fill(); }
            ctx.stroke();
          }
        }
        // anillos de distancia
        ctx.font = '600 10.5px system-ui, -apple-system, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        for(const a of ANILLOS){
          const rr = a / RT * C.esc;
          if(rr < 34 || rr > Math.max(W, H) * .9 || a / RT > Math.PI * .98) continue;
          ctx.strokeStyle = 'rgba(140,170,255,.2)'; ctx.setLineDash([3, 5]); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(C.cx, C.cy, rr, 0, 7); ctx.stroke(); ctx.setLineDash([]);
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,12,18,.7)'; ctx.strokeText(a < 1 ? `${a * 1000} m` : `${XP.miles(a)} km`, C.cx, C.cy - rr - 2);
          ctx.fillStyle = 'rgba(170,190,255,.7)'; ctx.fillText(a < 1 ? `${a * 1000} m` : `${XP.miles(a)} km`, C.cx, C.cy - rr - 2);
        }
        // lugares
        PUNTOS = [];
        const etiquetas = [];
        for(let pas = 2; pas >= 0; pas--){
          for(const o of LUG){
            if(o.c !== pas) continue;
            const p = proy(o.la, o.lo, o.cla, o.sla); if(!p || p[0] < -20 || p[0] > W + 20 || p[1] < -20 || p[1] > H + 20) continue;
            const n = o.tit.length, sel = S.sel === o, enLista = S.titulo && S.titulo.lug.includes(o.i);
            if(S.titulo && !enLista) continue;
            if(o.c === 2 && S.r < ZONA_R && !sel && !enLista) continue;   // una región entera no es un punto: solo se pinta de lejos
            PUNTOS.push([o, p[0], p[1]]);
            if(o.c === 2){
              const r = Math.min(26, 6 + Math.sqrt(n) * 3);
              ctx.fillStyle = sel ? 'rgba(130,200,255,.3)' : 'rgba(110,170,255,.12)'; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill();
            } else if(o.c === 1){
              const r = Math.min(13, 2.6 + Math.sqrt(n) * 1.15);
              ctx.fillStyle = sel ? '#ffe2a6' : 'rgba(255,207,125,.9)'; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill();
              ctx.strokeStyle = 'rgba(10,12,18,.8)'; ctx.lineWidth = 1.5; ctx.stroke();
            } else {
              const r = sel ? 6.5 : 5;
              ctx.fillStyle = sel ? '#ff8f84' : '#ff6b5e'; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill();
              ctx.strokeStyle = '#0a0c12'; ctx.lineWidth = 2; ctx.stroke();
              ctx.fillStyle = '#0a0c12'; ctx.beginPath(); ctx.arc(p[0], p[1], 1.6, 0, 7); ctx.fill();
            }
            if(sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p[0], p[1], o.c === 1 ? Math.min(13, 2.6 + Math.sqrt(n) * 1.15) + 5 : 11, 0, 7); ctx.stroke(); }
            etiquetas.push([o, p[0], p[1], (sel ? 1e6 : 0) + (S.titulo ? 1e5 : 0) + n * (o.c === 0 ? 4 : o.c === 1 ? 3 : 1)]);
          }
        }
        // nombres: primero los más importantes, sin pisarse
        etiquetas.sort((a, b) => b[3] - a[3]);
        const cajas = [], max = S.titulo ? 40 : 22;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        for(const [o, x, y] of etiquetas){
          if(cajas.length >= max) break;
          ctx.font = `${o.c === 2 ? 600 : 700} ${o.c === 0 ? 11.5 : 12}px system-ui, -apple-system, sans-serif`;
          const tx = o.n.length > 28 ? o.n.slice(0, 27) + '…' : o.n, w = ctx.measureText(tx).width, bx = x + 9, b = [bx - 2, y - 8, bx + w + 2, y + 8];
          if(bx + w > W - 4 || cajas.some(c => !(b[2] < c[0] || b[0] > c[2] || b[3] < c[1] || b[1] > c[3]))) continue;
          cajas.push(b);
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,12,18,.85)'; ctx.strokeText(tx, bx, y);
          ctx.fillStyle = o.c === 0 ? '#ffb4ac' : o.c === 1 ? '#ffe2a6' : 'rgba(170,205,255,.85)'; ctx.fillText(tx, bx, y);
        }
        // tú
        if(S.yo){
          const p = proy(S.yo.la, S.yo.lo, Math.cos(S.yo.la), Math.sin(S.yo.la));
          if(p){
            const pul = XP.reduceMov ? 0 : (t / 1600) % 1;
            if(pul){ ctx.strokeStyle = `rgba(90,160,255,${.6 * (1 - pul)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1], 8 + pul * 22, 0, 7); ctx.stroke(); }
            ctx.fillStyle = '#5aa0ff'; ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
          }
        }
        if(hayTes){
          const lt = ancha() ? H : Math.min(H, EL.lista.offsetTop || H);
          ctx.font = '500 9.5px system-ui, -apple-system, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
          ctx.fillStyle = `rgba(200,205,220,${.55 * aTes})`; ctx.fillText('Mapa © Esri', 8, lt - 6);
        }
        EL.lienzo.setAttribute('aria-label', `Mapa de rodajes alrededor de ${S.nombre || 'este punto'}: ${PUNTOS.length} lugares a la vista`);
      }
      function bucle(){
        cancelAnimationFrame(raf);
        const paso = t => {
          if(!activa()) return;
          const fy = fyObjetivo(); if(S.fy != null && Math.abs(S.fy - fy) > .001){ S.fy += (fy - S.fy) * (XP.reduceMov ? 1 : .2); sucio = true; }
          if(S.vuelo){ const v = S.vuelo, k = Math.min(1, (t - v.t0) / v.dur), e = k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3) / 2;
            S.lat = v.la0 + (v.la1 - v.la0) * e; S.lon = v.lo0 + v.dlo * e; S.r = Math.exp(Math.log(v.r0) + (Math.log(v.r1) - Math.log(v.r0)) * e); sucio = true; if(k >= 1){ S.vuelo = null; S.lon = ((S.lon + 540) % 360) - 180; programarLista(); } }
          else if(Math.abs(S.vx || 0) > .02 || Math.abs(S.vy || 0) > .02){ mover(S.vx, S.vy); S.vx *= .9; S.vy *= .9; }
          if(sucio || (S.yo && !XP.reduceMov && t - ultimoT > 33)){ dibujar(t); sucio = false; ultimoT = t; }
          raf = requestAnimationFrame(paso);
        };
        raf = requestAnimationFrame(paso);
      }
      function volarA(lat, lon, r, dur){
        let dlo = lon - S.lon; dlo = ((dlo + 540) % 360) - 180;
        S.vx = S.vy = 0;
        S.vuelo = {t0: performance.now(), dur: XP.reduceMov ? 1 : (dur || 1100), la0: S.lat, la1: lat, lo0: S.lon, dlo, r0: S.r, r1: Math.max(MIN_R, Math.min(MAX_R, r))};
        if(!raf || !activa()) bucle();
      }
      // arrastrar: el punto bajo el dedo se queda bajo el dedo
      function mover(dx, dy){
        if(!C) vista();
        const c = Math.hypot(dx, dy) / C.esc; if(!c) return;
        const az = Math.atan2(-dx, dy);   // el centro se va en sentido contrario al dedo
        const [la, lo] = destino(C.la, C.lo, c, az);
        S.lat = Math.max(-85, Math.min(85, la / RAD)); S.lon = lo / RAD; sucio = true;
        programarLista();
      }
      function zoom(f, px, py){
        const r1 = Math.max(MIN_R, Math.min(MAX_R, S.r * f)); if(r1 === S.r) return;
        // acercar hacia el punto que se toca
        if(px != null){ vista(); const k = 1 - r1 / S.r; mover(-(px - C.cx) * k, -(py - C.cy) * k); }
        S.r = r1; sucio = true; programarLista();
      }

      // ── Eventos ──
      function eventos(){
        const c = EL.lienzo, punteros = new Map(); let ab = null, pellizco = null;
        c.addEventListener('pointerdown', e => {
          if(e.button) return;
          punteros.set(e.pointerId, [e.clientX, e.clientY]); try{ c.setPointerCapture(e.pointerId); }catch(er){}
          S.vuelo = null; S.vx = S.vy = 0;
          if(punteros.size === 2){ const [a, b] = [...punteros.values()]; pellizco = {d: Math.hypot(a[0]-b[0], a[1]-b[1]), mx: (a[0]+b[0])/2, my: (a[1]+b[1])/2}; ab = null; return; }
          ab = {x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, mov: false, t: performance.now()};
        });
        c.addEventListener('pointermove', e => {
          if(!punteros.has(e.pointerId)) return;
          punteros.set(e.pointerId, [e.clientX, e.clientY]);
          if(pellizco && punteros.size === 2){
            // el mapa sigue a los dos dedos: se desplaza con su punto medio y crece hacia él
            const [a, b] = [...punteros.values()], d = Math.max(20, Math.hypot(a[0]-b[0], a[1]-b[1])), mx = (a[0]+b[0])/2, my = (a[1]+b[1])/2, r = c.getBoundingClientRect();
            mover(mx - pellizco.mx, my - pellizco.my); zoom(pellizco.d / d, mx - r.left, my - r.top);
            pellizco.d = d; pellizco.mx = mx; pellizco.my = my; return;
          }
          if(!ab) return;
          const dx = e.clientX - ab.lx, dy = e.clientY - ab.ly; ab.lx = e.clientX; ab.ly = e.clientY;
          if(Math.hypot(e.clientX - ab.x, e.clientY - ab.y) > 6) ab.mov = true;
          if(ab.mov){ mover(dx, dy); S.vx = dx; S.vy = dy; }
        });
        const fin = e => {
          punteros.delete(e.pointerId); if(punteros.size < 2) pellizco = null;
          if(!ab) return; const a = ab; ab = null;
          if(XP.reduceMov || performance.now() - a.t > 400 && Math.hypot(S.vx || 0, S.vy || 0) < 3){ S.vx = S.vy = 0; }
          if(!a.mov && e.type === 'pointerup'){ const r = c.getBoundingClientRect(); tocar(e.clientX - r.left, e.clientY - r.top); }
        };
        c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
        // rueda del ratón = acercar; dos dedos en el trackpad = mover; pellizco en el trackpad (llega con ctrl) = acercar
        c.addEventListener('wheel', e => {
          e.preventDefault(); S.vuelo = null; S.vx = S.vy = 0;
          const r = c.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
          const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1, dx = e.deltaX * k, dy = e.deltaY * k;
          if(e.ctrlKey) zoom(Math.exp(Math.max(-.5, Math.min(.5, dy * .012))), px, py);
          else if(e.deltaMode || (!dx && Math.abs(dy) >= 50)) zoom(Math.exp(Math.max(-.45, Math.min(.45, dy * .0025))), px, py);
          else mover(-dx, -dy);
        }, {passive: false});
        c.addEventListener('dblclick', e => { const r = c.getBoundingClientRect(); zoom(.5, e.clientX - r.left, e.clientY - r.top); });
        EL.raiz.addEventListener('keydown', e => {
          if(e.target.closest('input')) return;
          const p = 60; let ok = true;
          if(e.key === 'ArrowLeft') mover(-p, 0); else if(e.key === 'ArrowRight') mover(p, 0);
          else if(e.key === 'ArrowUp') mover(0, -p); else if(e.key === 'ArrowDown') mover(0, p);
          else if(e.key === '+' || e.key === '=') zoom(.6); else if(e.key === '-') zoom(1 / .6);
          else if(e.key === 'Escape'){ if(!EL.busca.hidden) rodajesBuscar(false); else if(S.sel || S.titulo) volverLista(); else ok = false; }
          else ok = false;
          if(ok) e.preventDefault();
        });
        let asa = null;
        const plegar = v => { EL.raiz.classList.toggle('rd-plegada', v); const b = EL.lista.querySelector('.rd-l-cab'); if(b) b.setAttribute('aria-expanded', String(!v)); };
        EL.lista.addEventListener('pointerdown', e => { asa = !ancha() && (e.target === EL.lista || e.target.closest('.rd-l-cab')) ? e.clientY : null; });
        EL.lista.addEventListener('pointerup', e => {
          if(asa == null) return; const dy = e.clientY - asa; asa = null;
          if(Math.abs(dy) > 24) plegar(dy > 0); else plegar(!EL.raiz.classList.contains('rd-plegada'));
        });
        EL.lista.addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('rd-l-cab')){ e.preventDefault(); plegar(!EL.raiz.classList.contains('rd-plegada')); } });
        EL.lista.addEventListener('click', e => {
          const t = e.target.closest('[data-tit]');
          if(t){ e.stopPropagation(); const o = TIT[+t.dataset.tit]; const v = XP.infoYa(o.tipo, o.id) || {}; XP.ficha(o.id, o.tipo, v.t || o.t, v.p, o.y); return; }
          const b = e.target.closest('[data-lug]'); if(b){ elegir(LUG[+b.dataset.lug], true); return; }
          if(e.target.closest('[data-volver]')) volverLista();
          const tt = e.target.closest('[data-vertit]'); if(tt) verTitulo(TIT[+tt.dataset.vertit]);
        });
        EL.q.addEventListener('input', pintarBusqueda);
        EL.res.addEventListener('click', e => {
          const b = e.target.closest('button'); if(!b) return;
          rodajesBuscar(false);
          if(b.dataset.lug != null){ const o = LUG[+b.dataset.lug]; S.titulo = null; elegir(o, true); }
          else if(b.dataset.tit != null) verTitulo(TIT[+b.dataset.tit]);
        });
      }
      function tocar(x, y){
        let mejor = null, md = 24 * 24;
        for(const [o, px, py] of PUNTOS){ const d = (px - x) ** 2 + (py - y) ** 2 - (o.c === 0 ? 40 : 0); if(d < md){ md = d; mejor = o; } }
        if(mejor) elegir(mejor, false);
        else if(S.sel){ S.sel = null; sucio = true; pintarLista(); }
      }

      // ── Lista de abajo ──
      let tLista = 0;
      function programarLista(){ if(S.sel) return; clearTimeout(tLista); tLista = setTimeout(pintarLista, 160); }
      const cercaDeMi = () => !!S.yo && km(S.yo, centro()) < Math.max(1, S.r * .15);
      function cercanos(){
        const c = centro(), lim = S.r * 1.05, cerca = cercaDeMi();
        const l = [];
        for(const o of LUG){
          if(o.c === 2 && S.r < ZONA_R) continue;
          const d = km(c, o); if(d > lim) continue;
          l.push([o, cerca ? km(S.yo, o) : -1]);
        }
        // cerca de ti: lo más cercano primero (las zonas grandes, al final); si no, lo más rodado de lo que se ve
        return l.sort(cerca ? (a, b) => (a[0].c === 2) - (b[0].c === 2) || a[1] - b[1]
                            : (a, b) => (a[0].c === 2) - (b[0].c === 2) || b[0].tit.length - a[0].tit.length).slice(0, 40);
      }
      const posters = (ids, n) => ids.slice(0, n).map(ti => {
        const o = TIT[ti], v = XP.infoYa(o.tipo, o.id) || {};
        return `<span class="rd-mini${v.p ? ' con' : ''}" data-pk="${o.tipo}:${o.id}"${v.p ? ` style="background-image:url(${XP.poster(v.p, 'w92')})"` : ''}>${v.p ? '' : XP.esc((v.t || o.t).slice(0, 18))}</span>`;
      }).join('');
      function pedirPosters(ids){
        ids.forEach(ti => {
          const o = TIT[ti]; if(XP.infoYa(o.tipo, o.id)) return;
          XP.info(o.tipo, o.id).then(v => {
            if(!v) return;
            EL.lista.querySelectorAll(`[data-pk="${o.tipo}:${o.id}"]`).forEach(el => {
              if(v.p){ el.classList.add('con'); el.style.backgroundImage = `url(${XP.poster(v.p, el.classList.contains('rd-mini') ? 'w92' : 'w154')})`; el.textContent = ''; }
            });
            EL.lista.querySelectorAll(`[data-tt="${o.tipo}:${o.id}"]`).forEach(el => { if(v.t) el.textContent = v.t; });
          });
        });
      }
      function pintarLista(){
        if(!D || S.sel || S.titulo) return;
        const l = cercanos(), c = centro();
        const cerca = cercaDeMi(), aqui = S.r <= 120 ? nombreCerca(S.lat, S.lon) : '';
        const quien = cerca ? 'Cerca de ti' : aqui ? `Alrededor de ${aqui}` : 'Lo más rodado de lo que ves';
        EL.titulo.textContent = quien;
        if(!l.length){
          EL.lista.innerHTML = `<div class="rd-l-cab" role="button" tabindex="0" aria-expanded="${!EL.raiz.classList.contains('rd-plegada')}"><b>${XP.esc(quien)}</b></div><p class="rd-nada">No tenemos rodajes en esta zona. Aléjate o busca otra ciudad.</p>`;
          return;
        }
        EL.lista.innerHTML = `<div class="rd-l-cab" role="button" tabindex="0" aria-expanded="${!EL.raiz.classList.contains('rd-plegada')}"><b>${XP.esc(quien)}</b><span>${l.length === 40 ? (cerca ? 'Los 40 más cercanos' : 'Los 40 con más rodajes') : `${l.length} ${l.length === 1 ? 'lugar' : 'lugares'}`}</span></div>
          <div class="rd-cartas">${l.map(([o, d]) => {
            const sub = o.c === 0 ? (o.tipo ? o.tipo[0].toUpperCase() + o.tipo.slice(1) : CLASE[0]) : CLASE[o.c];
            return `<button type="button" class="rd-lug rd-c${o.c}" data-lug="${o.i}">
              <span class="rd-lug-k">${XP.esc(sub)}${o.c < 2 && d >= 0 ? ' · ' + dist(o, d) : o.pais && !cerca ? ' · ' + XP.esc(o.pais) : ''}</span>
              <b class="rd-lug-n">${XP.esc(o.n)}</b>
              <span class="rd-lug-s">${o.tit.length === 1 ? 'Aquí se rodó 1 título' : `Aquí se rodaron ${XP.miles(o.tit.length)} títulos`}</span>
              <span class="rd-minis">${posters(o.tit, 4)}</span>
            </button>`; }).join('')}</div>`;
        pedirPosters(l.slice(0, 8).flatMap(([o]) => o.tit.slice(0, 4)));
      }
      function elegir(o, volar){
        S.sel = o; sucio = true; EL.titulo.textContent = o.n; EL.raiz.classList.remove('rd-plegada');
        if(volar){ const r = o.c === 0 ? Math.min(S.r, 3) : o.c === 1 ? Math.min(Math.max(S.r, 15), 60) : Math.max(S.r, 150); volarA(o.lat, o.lon, r); }
        const d = km(S.yo || centro(), o), desdeYo = !!S.yo;
        const sub = o.c === 0 ? (o.tipo ? o.tipo[0].toUpperCase() + o.tipo.slice(1) : CLASE[0]) : CLASE[o.c];
        const llegar = o.c < 2 ? `<a class="xp-btn sec rd-llegar" href="https://maps.apple.com/?daddr=${o.lat},${o.lon}&q=${encodeURIComponent(o.n)}" target="_blank" rel="noopener">Cómo llegar</a>` : '';
        const ord = o.tit.slice().sort((a, b) => a - b);   // de más a menos conocidos
        EL.lista.innerHTML = `<div class="rd-det">
          <div class="rd-det-cab">
            <button type="button" class="xp-ic rd-x" data-volver aria-label="Volver a la lista"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
            <div class="rd-det-t"><span class="rd-lug-k">${XP.esc(sub)}${o.pais ? ' · ' + XP.esc(o.pais) : ''}${o.c < 2 && desdeYo ? ' · ' + (o.c === 1 && d < 5 ? 'estás aquí' : fmtKm(d) + ' de ti') : ''}</span><b>${XP.esc(o.n)}</b></div>
            ${llegar}
          </div>
          <div class="rd-det-s">${o.tit.length === 1 ? 'Aquí se rodó' : `Aquí se rodaron ${XP.miles(o.tit.length)} títulos`}${o.c === 1 ? ' (en la ciudad o sus alrededores)' : ''}</div>
          <div class="rd-tits">${ord.slice(0, 60).map(ti => {
            const t = TIT[ti], v = XP.infoYa(t.tipo, t.id) || {}, vis = XP.visto(t.id, t.tipo);
            return `<button type="button" class="rd-tit" data-tit="${t.i}" aria-label="${XP.esc(v.t || t.t)}, ${t.y}: abrir la ficha">
              <span class="rd-tit-p${v.p ? ' con' : ''}" data-pk="${t.tipo}:${t.id}"${v.p ? ` style="background-image:url(${XP.poster(v.p, 'w154')})"` : ''}>${v.p ? '' : XP.esc((v.t || t.t).slice(0, 24))}${t.tipo === 'tv' ? '<em>Serie</em>' : ''}${vis ? '<i>Vista</i>' : ''}</span>
              <span class="rd-tit-t" data-tt="${t.tipo}:${t.id}">${XP.esc(v.t || t.t)}</span><span class="rd-tit-y">${t.y}</span></button>`; }).join('')}
            ${ord.length > 60 ? `<span class="rd-mas">y ${ord.length - 60} más</span>` : ''}</div>
        </div>`;
        pedirPosters(ord.slice(0, 24));
        EL.lista.scrollTop = 0;
      }
      function volverLista(){
        sucio = true;
        if(S.titulo && S.sel){ S.sel = null; verTitulo(S.titulo, true); return; }   // del lugar, vuelve al título
        S.sel = null;
        if(S.titulo){ S.titulo = null; EL.raiz.classList.remove('rd-modo-tit'); }
        pintarLista();
      }
      // dónde se rodó un título: solo sus lugares, encuadrados
      function verTitulo(t, sinVolar){
        S.titulo = t; S.sel = null; EL.raiz.classList.remove('rd-plegada'); EL.raiz.classList.add('rd-modo-tit'); sucio = true; EL.titulo.textContent = 'Dónde se rodó';
        const ls = t.lug.map(i => LUG[i]);
        if(ls.length && !sinVolar){
          // centro y radio que los abarcan
          let x = 0, y = 0, z = 0; ls.forEach(o => { x += o.cla * Math.cos(o.lo); y += o.cla * Math.sin(o.lo); z += o.sla; });
          const la = Math.atan2(z, Math.hypot(x, y)), lo = Math.atan2(y, x), c = {la, lo};
          const r = Math.max(3, ...ls.map(o => km(c, o))) * 1.35;
          volarA(la / RAD, lo / RAD, r);
        }
        const v = XP.infoYa(t.tipo, t.id) || {};
        const orden = ls.slice().sort((a, b) => a.c - b.c || b.tit.length - a.tit.length);
        EL.lista.innerHTML = `<div class="rd-det">
          <div class="rd-det-cab">
            <button type="button" class="xp-ic rd-x" data-volver aria-label="Volver a la lista"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
            <div class="rd-det-t"><span class="rd-lug-k">Dónde se rodó · ${t.tipo === 'tv' ? 'Serie' : 'Película'} de ${t.y}</span><b data-tt="${t.tipo}:${t.id}">${XP.esc(v.t || t.t)}</b></div>
            <button type="button" class="xp-btn sec rd-llegar" data-tit="${t.i}">Ficha</button>
          </div>
          <div class="rd-cartas rd-cartas-v">${orden.map(o => `<button type="button" class="rd-lug rd-c${o.c}" data-lug="${o.i}">
              <span class="rd-lug-k">${XP.esc(o.c === 0 ? (o.tipo ? o.tipo[0].toUpperCase() + o.tipo.slice(1) : CLASE[0]) : CLASE[o.c])}${o.pais ? ' · ' + XP.esc(o.pais) : ''}${S.yo && o.c < 2 ? ' · ' + dist(o, km(S.yo, o)) : ''}</span>
              <b class="rd-lug-n">${XP.esc(o.n)}</b></button>`).join('')}</div>
          ${t.paises.length ? `<div class="rd-det-s">También en: ${XP.esc(t.paises.join(', '))}</div>` : ''}
        </div>`;
        pedirPosters([t.i]);
      }

      // ── Buscar ciudad, sitio o título ──
      window.rodajesBuscar = abrir => {
        EL.busca.hidden = !abrir;
        if(abrir){ EL.q.value = ''; pintarBusqueda(); setTimeout(() => EL.q.focus(), 60); }
      };
      function pintarBusqueda(){
        const q = XP.norm(EL.q.value);
        if(q.length < 2){
          // sugerencias: las ciudades con más rodajes
          const top = LUG.filter(o => o.c === 1).sort((a, b) => b.tit.length - a.tit.length).slice(0, 12);
          EL.res.innerHTML = `<div class="rd-res-t">Ciudades con más rodajes</div>` + top.map(o => `<button type="button" data-lug="${o.i}"><b>${XP.esc(o.n)}</b><span>${XP.esc(o.pais)} · ${XP.miles(o.tit.length)} títulos</span></button>`).join('');
          return;
        }
        const ls = LUG.filter(o => o.k.includes(q)).sort((a, b) => (b.k.startsWith(q)) - (a.k.startsWith(q)) || a.c - b.c - 0 || b.tit.length - a.tit.length).slice(0, 8);
        const ts = TIT.filter(t => t.k.includes(q) && (t.lug.length || t.paises.length)).sort((a, b) => (b.k.startsWith(q)) - (a.k.startsWith(q)) || a.i - b.i).slice(0, 8);
        if(!ls.length && !ts.length){ EL.res.innerHTML = `<p class="rd-nada">No lo encontramos. Solo están las películas y series de las que se sabe dónde se rodaron.</p>`; return; }
        EL.res.innerHTML = (ls.length ? `<div class="rd-res-t">Lugares</div>` + ls.map(o => `<button type="button" data-lug="${o.i}"><b>${XP.esc(o.n)}</b><span>${XP.esc(o.c === 0 ? (o.tipo || CLASE[0]) : CLASE[o.c])}${o.pais ? ' · ' + XP.esc(o.pais) : ''} · ${o.tit.length} ${o.tit.length === 1 ? 'título' : 'títulos'}</span></button>`).join('') : '')
          + (ts.length ? `<div class="rd-res-t">Películas y series</div>` + ts.map(t => `<button type="button" data-tit="${t.i}"><b>${XP.esc(t.t)}</b><span>${t.tipo === 'tv' ? 'Serie' : 'Película'} de ${t.y} · ${t.lug.length ? `${t.lug.length} ${t.lug.length === 1 ? 'lugar' : 'lugares'}` : XP.esc(t.paises.join(', '))}</span></button>`).join('') : '');
      }

      // ── Tu ubicación (solo al tocar el botón; no se guarda) ──
      window.rodajesCercaDeMi = function(){
        if(!navigator.geolocation){ _aviso('Este aparato no da su ubicación.'); return; }
        EL.yo.setAttribute('aria-busy', 'true');
        navigator.geolocation.getCurrentPosition(pos => {
          EL.yo.removeAttribute('aria-busy');
          const la = pos.coords.latitude, lo = pos.coords.longitude;
          S.yo = {la: la * RAD, lo: lo * RAD}; S.titulo = null; S.sel = null; EL.raiz.classList.remove('rd-modo-tit');
          S.nombre = nombreCerca(la, lo);
          // radio: hasta que entren al menos 8 lugares (entre 3 y 300 km)
          const ds = LUG.map(o => km(S.yo, o)).sort((a, b) => a - b), r = Math.max(3, Math.min(300, (ds[7] || 300) * 1.25));
          volarA(la, lo, r);
          EL.yo.setAttribute('aria-pressed', 'true');
          setTimeout(pintarLista, XP.reduceMov ? 0 : 1150);
        }, err => {
          EL.yo.removeAttribute('aria-busy');
          _aviso(err && err.code === 1 ? 'Sin permiso para tu ubicación. Puedes buscar una ciudad con la lupa.' : 'No hemos podido saber dónde estás. Prueba a buscar una ciudad.');
        }, {enableHighAccuracy: false, timeout: 12000, maximumAge: 300000});
      };
      function nombreCerca(lat, lon){
        const p = {la: lat * RAD, lo: lon * RAD};
        let mejor = null, md = 40;
        for(const o of LUG){ if(o.c !== 1) continue; const d = km(p, o); if(d < md){ md = d; mejor = o; } }
        return mejor ? mejor.n : '';
      }

      function montar(){
        if(montado) return; montado = true;
        const $ = id => document.getElementById(id);
        EL = {raiz: $('p-rodajes'), lienzo: $('rd-lienzo'), titulo: $('rd-titulo'), lista: $('rd-lista'), yo: $('rd-yo'), busca: $('rd-busca'), q: $('rd-q'), res: $('rd-res'), cargando: $('rd-cargando')};
        ctx = EL.lienzo.getContext('2d');
        new ResizeObserver(medir).observe(EL.raiz);
        new MutationObserver(() => { if(activa()){ medir(); bucle(); } }).observe(EL.raiz, {attributes: true, attributeFilter: ['class']});
        document.addEventListener('visibilitychange', () => { if(!document.hidden && activa()) bucle(); });
        eventos();
      }
      // abrirRodajes({tit: {id, tipo}}) abre directamente «dónde se rodó» de un título
      window.abrirRodajes = async function(opts){
        opts = opts || {};
        irA('p-rodajes'); montar(); medir(); bucle();
        EL.busca.hidden = true;
        if(!D){
          EL.cargando.hidden = false; EL.cargando.innerHTML = '<p>Buscando rodajes…</p>';
          try{ cargando = cargando || cargar(); await cargando; }
          catch(e){ cargando = null; EL.cargando.innerHTML = '<div><p>No hemos podido cargar los rodajes. Comprueba tu conexión.</p><button type="button" class="xp-btn" onclick="abrirRodajes()">Reintentar</button></div>'; return; }
          EL.cargando.hidden = true;
          S.nombre = INICIO.n;
        }
        sucio = true;
        if(opts.tit){ const t = TIT.find(x => x.id === opts.tit.id && x.tipo === opts.tit.tipo); if(t){ verTitulo(t); return; } }
        if(S.titulo){ S.titulo = null; EL.raiz.classList.remove('rd-modo-tit'); }
        S.sel = null; pintarLista();
      };
      // Para la ficha: dónde se rodó este título (o null si no lo sabemos)
      window._rodajesDe = async function(id, tipo){
        try{ await (cargando = cargando || cargar()); }catch(e){ cargando = null; return null; }
        const t = TIT.find(x => x.id === id && x.tipo === tipo); if(!t || (!t.lug.length && !t.paises.length)) return null;
        const ls = t.lug.map(i => LUG[i]).sort((a, b) => a.c - b.c || b.tit.length - a.tit.length);
        return {n: ls.length, nombres: ls.map(o => o.n), paises: t.paises};
      };
      // En la ficha: «Se rodó en Dubrovnik, Belfast y 7 sitios más ›»
      window._pintarRodajesFicha = function(d, tipo, p){
        const el = document.getElementById('d-rodajes'); if(!el) return;
        el.style.display = 'none'; el.innerHTML = '';
        if(!d || !d.id) return;
        const tp = tipo === 'tv' ? 'tv' : 'movie';
        // los datos pesan: se cargan cuando la ficha ya está pintada
        setTimeout(() => _rodajesDe(d.id, tp).then(r => {
          if(!r || (typeof peliculaActual !== 'undefined' && peliculaActual !== p)) return;
          const nom = r.nombres.length ? r.nombres : r.paises, resto = nom.length - 2;
          const txt = nom.slice(0, 2).join(' · ') + (resto > 0 ? ` y ${resto} ${resto === 1 ? 'sitio' : 'sitios'} más` : '');   // con «·», porque hay nombres con comas
          el.innerHTML = `<span class="hom-k">Se rodó en</span><span class="hom-t">${XP.esc(txt)}</span><span class="hom-f" aria-hidden="true">›</span>`;
          el.setAttribute('aria-label', `Se rodó en ${nom.join('; ')}. Ver en el mapa de rodajes`);
          el.onclick = () => abrirRodajes({tit: {id: d.id, tipo: tp}});
          el.style.display = '';
        }), 700);
      };
      window._rodajes = {S, get LUG(){ return LUG; }, get TIT(){ return TIT; }, km, fmtKm, proy: (la, lo) => (vista(), proy(la * RAD, lo * RAD, Math.cos(la * RAD), Math.sin(la * RAD))), destino, mover, zoom, zoomSuave: f => volarA(S.lat, S.lon, S.r * f, 320), elegir: i => elegir(LUG[i], true), verTitulo: i => verTitulo(TIT[i]), cercanos, dibujar: t => dibujar(t || 0)};
    })();
