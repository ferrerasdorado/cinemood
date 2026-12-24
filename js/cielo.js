    // ══ EL CIELO DE TU CINE: cada película que has visto es una estrella ══
    // Las constelaciones son directores (datos/cielo.json, de Wikidata), Pixar y las sagas que has empezado (colecciones de TMDB).
    // Brillan más las que mejor nota tienen; las que te faltan se ven apagadas, y abajo salen las constelaciones que tienes más cerca de cerrar.
    (function(){
      'use strict';
      const RAD = Math.PI / 180, TAU = Math.PI * 2;
      const hashTxt = s => { let h = 2166136261; for(const ch of String(s)){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
      const azar = semilla => { let a = semilla >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
      const vec = (ra, dec) => [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
      const norm3 = v => { const n = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0]/n, v[1]/n, v[2]/n]; };
      const hoyISO = () => new Date().toISOString().slice(0, 10);

      // ── Datos ──
      let CONS = [], ESTR = [], SUELTAS = [], FONDO = [], VIA = [], BIB = new Map(), datos = null, cargando = null;
      const S = {yaw: 0, pitch: 14 * RAD, fov: 78 * RAD, vy: 0, vp: 0, sel: null, toque: null, giro: false, gYaw: 0, gPitch: 0, oYaw: 0, oPitch: 0, vuelo: null};
      async function cargarDatos(){
        if(datos) return datos;
        const r = await fetch('datos/cielo.json?v=152fc720'); if(!r.ok) throw new Error('red');
        return datos = await r.json();
      }
      async function cargarBiblioteca(){
        BIB = new Map();
        if(!XP.haySesion() || typeof sb === 'undefined') return BIB;
        const uid = sesionActual.user.id, perfil = typeof perfilActivo !== 'undefined' ? perfilActivo : null;
        for(let d = 0; ; d += 1000){
          let q = sb.from('mi_biblioteca').select('tmdb_id,tipo,titulo,poster_path,anio,puntuacion').eq('user_id', uid).eq('visto', true);
          if(perfil != null) q = q.eq('perfil_id', perfil);
          const {data, error} = await q.order('tmdb_id', {ascending: true}).range(d, d + 999);
          if(error) throw error;
          (data || []).forEach(f => BIB.set(f.tipo + ':' + f.tmdb_id, f));
          if(!data || data.length < 1000) break;
        }
        return BIB;
      }
      // Sagas que has empezado: las colecciones de TMDB de lo que has visto (se guardan una semana)
      const SAGAS_LS = 'cm:cieSagas1';
      async function sagasEmpezadas(){
        const pelis = [...BIB.values()].filter(f => f.tipo === 'movie').map(f => ({id: f.tmdb_id, tipo: 'movie'}));
        const info = await XP.infoVistos(pelis, 150), cuenta = new Map();
        info.forEach(i => { if(i.s && i.s.id) cuenta.set(i.s.id, (cuenta.get(i.s.id) || 0) + 1); });
        let cache = {}; try{ cache = JSON.parse(localStorage.getItem(SAGAS_LS) || '{}') || {}; }catch(e){}
        const ids = [...cuenta.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([id]) => id), semana = 7 * 864e5;
        await Promise.all(ids.map(async id => {
          if(cache[id] && Date.now() - cache[id].t < semana) return;
          try{
            const d = await _tmdbJson(`/collection/${id}&language=es-ES`), hoy = hoyISO();
            const p = (d.parts || []).filter(x => x.release_date && x.release_date <= hoy).sort((a, b) => a.release_date.localeCompare(b.release_date))
              .map(x => [x.id, +x.release_date.slice(0, 4), x.title || '', x.poster_path || '']);
            cache[id] = {t: Date.now(), n: String(d.name || '').replace(/\s*[-–:]\s*Colecci[oó]n$/i, '').replace(/^Colecci[oó]n\s+(de\s+)?/i, '').trim(), p};
          }catch(e){}
        }));
        try{ localStorage.setItem(SAGAS_LS, JSON.stringify(cache)); }catch(e){}
        return ids.map(id => cache[id] && cache[id].p.length >= 2 && cache[id].p.length <= 30 ? {id: 's' + id, n: cache[id].n, nl: cache[id].n, tipo: 'saga', p: cache[id].p} : null).filter(Boolean);
      }

      // ── Colocar el cielo ──
      // Huecos repartidos por la esfera (espiral de Fibonacci), ordenados de más cerca a más lejos de donde mira la cámara al entrar
      const HUECOS = (() => {
        const n = 150, out = [], c = vec(0, 14 * RAD);
        for(let i = 0; i < n; i++){
          const z = Math.sin(-55 * RAD) + (Math.sin(78 * RAD) - Math.sin(-55 * RAD)) * (i + .5) / n, ra = i * 2.39996323;
          const v = vec(ra, Math.asin(z)); out.push({v, d: Math.acos(Math.max(-1, Math.min(1, v[0]*c[0] + v[1]*c[1] + v[2]*c[2])))});
        }
        return out.sort((a, b) => a.d - b.d).map(h => h.v);
      })();
      let usados = 0;
      function base(c){   // ejes locales (este y norte) alrededor del centro
        const e = norm3([-c[1], c[0], 0]), n = [c[1]*e[2] - c[2]*e[1], c[2]*e[0] - c[0]*e[2], c[0]*e[1] - c[1]*e[0]];
        return [e, n];
      }
      function montarConstelacion(K){
        const c = HUECOS[usados++ % HUECOS.length], [e, nn] = base(c), n = K.p.length, rnd = azar(hashTxt(K.id));
        const radio = (2.4 + 1.2 * Math.sqrt(n)) * RAD, pts = [];
        for(let i = 0; i < n; i++){   // el mejor de 24 candidatos: estrellas bien repartidas
          let mejor = null, md = -1;
          for(let k = 0; k < 24; k++){
            const a = rnd() * TAU, r = Math.sqrt(rnd()) * radio, q = [Math.cos(a) * r, Math.sin(a) * r * .8];
            const dmin = pts.reduce((m, p) => Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1])), 9);
            if(dmin > md){ md = dmin; mejor = q; }
          }
          pts.push(mejor);
        }
        K.centro = c; K.radio = radio;
        K.estrellas = K.p.map((p, i) => {
          const [u, w] = pts[i], v = norm3([c[0] + e[0]*u + nn[0]*w, c[1] + e[1]*u + nn[1]*w, c[2] + e[2]*u + nn[2]*w]);
          const f = BIB.get('movie:' + p[0]);
          return {id: p[0], y: p[1], t: p[2], poster: (f && f.poster_path) || p[3] || '', v, visto: !!f, nota: f && f.puntuacion != null ? +f.puntuacion : null, K, fase: rnd() * TAU, oculta: XP.oculto(p[0], 'movie')};
        });
        // líneas: árbol de expansión mínima (Prim)
        const N = pts.length, en = [0], lineas = [], d = (a, b) => Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]);
        const fuera = new Set([...Array(N).keys()].slice(1));
        while(fuera.size){
          let m = 1e9, par = null;
          for(const a of en) for(const b of fuera){ const x = d(a, b); if(x < m){ m = x; par = [a, b]; } }
          lineas.push(par); en.push(par[1]); fuera.delete(par[1]);
        }
        K.lineas = lineas;
        const cuenta = K.estrellas.filter(s => !s.oculta);
        K.total = cuenta.length; K.vistas = cuenta.filter(s => s.visto).length; K.faltan = K.total - K.vistas;
        const notas = cuenta.filter(s => s.nota != null).map(s => s.nota); K.media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : 0;
      }
      function construir(sagas){
        usados = 0; S.sel = null; S.toque = null;
        const lista = (datos.c || []).map((c, i) => ({id: c.id, n: c.n, nl: c.nl, tipo: c.id === 'pixar' ? 'estudio' : 'dir', p: c.p, fama: i}));
        const vistasDe = K => K.p.reduce((s, p) => s + (BIB.has('movie:' + p[0]) ? 1 : 0), 0);
        const rel = K => vistasDe(K) * 10 + (K.tipo === 'saga' ? 3 : 0) - K.fama * .01;
        sagas.forEach((K, i) => { K.fama = i; lista.push(K); });
        lista.sort((a, b) => rel(b) - rel(a));
        CONS = lista; CONS.forEach(montarConstelacion);
        ESTR = CONS.flatMap(K => K.estrellas);
        // vistas que no son de ninguna constelación: estrellas sueltas
        const enCons = new Set(ESTR.filter(s => s.visto).map(s => s.id));
        SUELTAS = [...BIB.values()].filter(f => !(f.tipo === 'movie' && enCons.has(f.tmdb_id))).map(f => {
          const rnd = azar(hashTxt(f.tipo + f.tmdb_id)), ra = rnd() * TAU, dec = Math.asin(-.8 + rnd() * 1.75);
          return {id: f.tmdb_id, tipo: f.tipo, t: f.titulo || '', y: f.anio, poster: f.poster_path || '', v: vec(ra, dec), visto: true, nota: f.puntuacion != null ? +f.puntuacion : null, fase: rnd() * TAU};
        });
      }
      function construirFondo(){
        const rnd = azar(7);
        FONDO = Array.from({length: 1100}, () => { const ra = rnd() * TAU, dec = Math.asin(rnd() * 2 - 1); return [vec(ra, dec), .25 + rnd() * .55, .4 + rnd() * .9]; });
        // la Vía Láctea: una banda de polvo inclinada
        const inc = 62 * RAD; VIA = [];
        for(let i = 0; i < 2600; i++){
          const a = rnd() * TAU, b = (rnd() + rnd() + rnd() - 1.5) * 9 * RAD, v = vec(a, b);
          VIA.push([[v[0], v[1]*Math.cos(inc) - v[2]*Math.sin(inc), v[1]*Math.sin(inc) + v[2]*Math.cos(inc)], .05 + rnd() * .12]);
        }
      }

      // ── Dibujo ──
      let EL = null, ctx = null, W = 0, H = 0, DPR = 1, montado = false, raf = 0, sprite = null;
      function crearSprite(){
        sprite = document.createElement('canvas'); sprite.width = sprite.height = 64;
        const g = sprite.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, 'rgba(255,246,220,1)'); gr.addColorStop(.18, 'rgba(255,230,180,.85)'); gr.addColorStop(.45, 'rgba(255,200,120,.22)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      }
      let CAM = null;
      function camara(){
        const yaw = S.giro ? S.gYaw + S.oYaw : S.yaw, pitch = S.giro ? Math.max(-85*RAD, Math.min(85*RAD, S.gPitch + S.oPitch)) : S.pitch;
        const f = vec(yaw, pitch), r = norm3([Math.sin(yaw), -Math.cos(yaw), 0]), u = [r[1]*f[2] - r[2]*f[1], r[2]*f[0] - r[0]*f[2], r[0]*f[1] - r[1]*f[0]];
        CAM = {f, r, u, esc: (Math.min(W, H) / 2) / (2 * Math.tan(S.fov / 4)), cx: W / 2, cy: H * .45};
      }
      function proy(v){
        const Z = v[0]*CAM.f[0] + v[1]*CAM.f[1] + v[2]*CAM.f[2]; if(Z < .02) return null;
        const X = v[0]*CAM.r[0] + v[1]*CAM.r[1] + v[2]*CAM.r[2], Y = v[0]*CAM.u[0] + v[1]*CAM.u[1] + v[2]*CAM.u[2], k = 2 / (1 + Z) * CAM.esc;
        const x = CAM.cx + X * k, y = CAM.cy - Y * k;
        return (x < -60 || x > W + 60 || y < -60 || y > H + 60) ? null : [x, y];
      }
      const tamNota = n => n == null ? 2.5 : 1.6 + Math.max(0, Math.min(10, n)) / 10 * 3.2;
      function dibujar(t){
        if(!W) return;
        camara();
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#04050d'); g.addColorStop(1, '#0a0b1c');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(150,160,255,1)';
        for(const [v, a] of VIA){ const p = proy(v); if(!p) continue; ctx.globalAlpha = a * .5; ctx.fillRect(p[0], p[1], 1.6, 1.6); }
        ctx.fillStyle = '#dfe6ff';
        for(const [v, a, s] of FONDO){ const p = proy(v); if(!p) continue; ctx.globalAlpha = a * (XP.reduceMov ? 1 : .75 + .25 * Math.sin(t / 1300 + s * 9)); ctx.fillRect(p[0], p[1], s, s); }
        ctx.globalAlpha = 1;
        // sueltas
        for(const s of SUELTAS){ const p = proy(s.v); if(!p) continue; s.p = p; estrella(p, s, t, .8); }
        // constelaciones
        const etiquetas = [];
        for(const K of CONS){
          const pc = proy(K.centro); K.pc = pc;
          if(!pc){ K.estrellas.forEach(s => s.p = null); continue; }
          const sel = S.sel === K, completa = K.total > 0 && K.faltan === 0, empezada = K.vistas > 0;
          K.estrellas.forEach(s => s.p = proy(s.v));
          ctx.globalCompositeOperation = 'source-over';
          for(const [a, b] of K.lineas){
            const A = K.estrellas[a], B = K.estrellas[b]; if(!A.p || !B.p) continue;
            const ambas = A.visto && B.visto;
            ctx.setLineDash(ambas ? [] : [2, 4]);
            ctx.strokeStyle = ambas ? (completa ? 'rgba(255,214,140,.85)' : 'rgba(255,207,125,.55)') : (sel ? 'rgba(175,195,255,.6)' : empezada ? 'rgba(160,180,255,.34)' : 'rgba(150,170,255,.2)');
            ctx.lineWidth = ambas ? (completa || sel ? 1.5 : 1.1) : 1;
            ctx.beginPath(); ctx.moveTo(A.p[0], A.p[1]); ctx.lineTo(B.p[0], B.p[1]); ctx.stroke();
          }
          ctx.setLineDash([]);
          ctx.globalCompositeOperation = 'lighter';
          for(const s of K.estrellas){ if(!s.p) continue; if(s.visto) estrella(s.p, s, t, 1); else apagada(s.p, s, t, sel, empezada); }
          etiquetas.push([K, completa, empezada, sel]);
        }
        ctx.globalCompositeOperation = 'source-over';
        // nombres
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        for(const [K, completa, empezada, sel] of etiquetas){
          const ys = K.estrellas.filter(s => s.p).map(s => s.p[1]); if(!ys.length) continue;
          const x = K.pc[0], y = Math.max(...ys) + 12;
          ctx.font = `${sel ? 800 : 700} ${sel ? 13 : 12}px system-ui, -apple-system, sans-serif`;
          ctx.fillStyle = completa ? 'rgba(255,214,140,.95)' : empezada || sel ? 'rgba(240,236,226,.82)' : 'rgba(200,210,255,.38)';
          ctx.fillText(K.n, x, y);
          if(empezada || sel){ ctx.font = '600 10.5px system-ui, -apple-system, sans-serif'; ctx.fillStyle = completa ? 'rgba(255,214,140,.7)' : 'rgba(240,236,226,.5)'; ctx.fillText(completa ? 'Completa' : `${K.vistas} de ${K.total}`, x, y + 15); }
          K.caja = [x - 50, y - 4, x + 50, y + 28];
        }
        if(S.toque && S.toque.p){ const p = S.toque.p; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(p[0], p[1], 11, 0, TAU); ctx.stroke(); }
      }
      function estrella(p, s, t, f){
        const r = tamNota(s.nota) * f * (XP.reduceMov ? 1 : .9 + .1 * Math.sin(t / 700 + s.fase)), d = r * 5.2;
        ctx.drawImage(sprite, p[0] - d/2, p[1] - d/2, d, d);
      }
      function apagada(p, s, t, sel, empezada){
        if(s.oculta) return;
        ctx.strokeStyle = sel ? `rgba(190,205,255,${.55 + (XP.reduceMov ? 0 : .3 * Math.sin(t / 500 + s.fase))})` : empezada ? 'rgba(175,195,255,.62)' : 'rgba(160,180,255,.42)';
        ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p[0], p[1], sel ? 2.8 : empezada ? 2.3 : 1.9, 0, TAU); ctx.stroke();
      }
      function bucle(){
        cancelAnimationFrame(raf);
        const paso = t => {
          if(!activa()) return;
          if(S.vuelo){ const v = S.vuelo, k = Math.min(1, (t - v.t0) / v.dur), e = k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3) / 2;
            S.yaw = v.y0 + v.dy * e; S.pitch = v.p0 + v.dp * e; S.fov = v.f0 + (v.f1 - v.f0) * e; if(k >= 1) S.vuelo = null; }
          else if(!S.giro && (Math.abs(S.vy) > 1e-5 || Math.abs(S.vp) > 1e-5)){ S.yaw += S.vy; S.pitch = Math.max(-80*RAD, Math.min(85*RAD, S.pitch + S.vp)); S.vy *= .93; S.vp *= .93; }
          dibujar(t);
          raf = requestAnimationFrame(paso);
        };
        raf = requestAnimationFrame(paso);
      }
      const activa = () => EL && EL.raiz.classList.contains('activa') && !document.hidden;
      function medir(){
        if(!EL) return;
        const r = EL.raiz.getBoundingClientRect(); if(!r.width) return;
        DPR = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height;
        EL.lienzo.width = Math.round(W * DPR); EL.lienzo.height = Math.round(H * DPR);
      }
      function volarA(K){
        const c = K.centro, ra = Math.atan2(c[1], c[0]), dec = Math.asin(c[2]);
        if(S.giro){ S.oYaw += ra - (S.gYaw + S.oYaw); S.oPitch += dec - (S.gPitch + S.oPitch); return; }
        let dy = ra - S.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        S.vy = S.vp = 0;
        S.vuelo = {t0: performance.now(), dur: XP.reduceMov ? 1 : 1000, y0: S.yaw, dy, p0: S.pitch, dp: dec + 3 * RAD - S.pitch, f0: S.fov, f1: Math.max(40 * RAD, Math.min(70 * RAD, K.radio * 5.5))};
      }

      // ── Tocar y arrastrar ──
      function eventos(){
        const c = EL.lienzo, punteros = new Map(); let ab = null, pellizco = null;
        c.addEventListener('pointerdown', e => {
          if(e.button) return;
          punteros.set(e.pointerId, [e.clientX, e.clientY]); try{ c.setPointerCapture(e.pointerId); }catch(er){}
          S.vuelo = null; S.vy = S.vp = 0;
          if(punteros.size === 2){ const [a, b] = [...punteros.values()]; pellizco = {d: Math.hypot(a[0]-b[0], a[1]-b[1]), fov: S.fov}; ab = null; return; }
          ab = {x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), mov: false};
        });
        c.addEventListener('pointermove', e => {
          if(!punteros.has(e.pointerId)) return;
          punteros.set(e.pointerId, [e.clientX, e.clientY]);
          if(pellizco && punteros.size === 2){ const [a, b] = [...punteros.values()], d = Math.hypot(a[0]-b[0], a[1]-b[1]); S.fov = Math.max(30*RAD, Math.min(115*RAD, pellizco.fov * pellizco.d / Math.max(20, d))); return; }
          if(!ab) return;
          const dx = e.clientX - ab.lx, dy = e.clientY - ab.ly; ab.lx = e.clientX; ab.ly = e.clientY;
          if(Math.hypot(e.clientX - ab.x, e.clientY - ab.y) > 6) ab.mov = true;
          const g = S.fov / Math.min(W, H) * 1.05;
          if(S.giro){ S.oYaw += dx * g; S.oPitch += dy * g; }
          else { S.yaw += dx * g; S.pitch = Math.max(-80*RAD, Math.min(85*RAD, S.pitch + dy * g)); S.vy = dx * g; S.vp = dy * g; }
        });
        const fin = e => {
          punteros.delete(e.pointerId);
          if(punteros.size < 2) pellizco = null;
          if(!ab) return; const a = ab; ab = null;
          if(XP.reduceMov){ S.vy = S.vp = 0; }
          if(!a.mov && e.type === 'pointerup') tocar(e.clientX - c.getBoundingClientRect().left, e.clientY - c.getBoundingClientRect().top);
        };
        c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
        c.addEventListener('wheel', e => { e.preventDefault(); S.fov = Math.max(30*RAD, Math.min(115*RAD, S.fov * Math.exp(e.deltaY * .0012))); }, {passive: false});
        EL.raiz.addEventListener('keydown', e => {
          if(e.target.closest('input')) return;
          const g = 5 * RAD; let ok = true;
          if(e.key === 'ArrowLeft') S.yaw += g; else if(e.key === 'ArrowRight') S.yaw -= g;
          else if(e.key === 'ArrowUp') S.pitch = Math.min(85*RAD, S.pitch + g); else if(e.key === 'ArrowDown') S.pitch = Math.max(-80*RAD, S.pitch - g);
          else if(e.key === '+' || e.key === '=') S.fov = Math.max(30*RAD, S.fov * .88); else if(e.key === '-') S.fov = Math.min(115*RAD, S.fov / .88);
          else if(e.key === 'Escape' && !EL.ficha.hidden) cerrarFicha(); else ok = false;
          if(ok) e.preventDefault();
        });
        EL.ficha.addEventListener('click', e => {
          if(e.target.closest('.cie-ficha-x')){ cerrarFicha(); return; }
          const s = S.toque; if(!s) return;
          const v = XP.infoYa(s.tipo || 'movie', s.id) || {};
          XP.ficha(s.id, s.tipo || 'movie', v.t || s.t, v.p || s.poster, s.y);
        });
        EL.recos.addEventListener('click', e => {
          const f = e.target.closest('.cie-falta');
          if(f){ e.stopPropagation(); const s = ESTR.find(x => x.K.id === f.dataset.c && String(x.id) === f.dataset.id); if(s){ const v = XP.infoYa('movie', s.id) || {}; XP.ficha(s.id, 'movie', v.t || s.t, v.p || s.poster, s.y); } return; }
          const b = e.target.closest('.cie-reco'); if(!b) return;
          const K = CONS.find(k => k.id === b.dataset.c); if(K) elegir(K, true);
        });
      }
      function tocar(x, y){
        // un nombre de constelación
        for(const K of CONS){ if(K.pc && K.caja && x >= K.caja[0] && x <= K.caja[2] && y >= K.caja[1] && y <= K.caja[3]){ elegir(K, true); return; } }
        let mejor = null, md = 22 * 22;
        for(const s of ESTR.concat(SUELTAS)){ if(!s.p || s.oculta) continue; const d = (s.p[0] - x) ** 2 + (s.p[1] - y) ** 2; if(d < md){ md = d; mejor = s; } }
        if(mejor){ mostrarFicha(mejor); if(mejor.K && S.sel !== mejor.K) elegir(mejor.K, false); }
        else { cerrarFicha(); if(S.sel){ S.sel = null; pintarRecos(); } }
      }
      function mostrarFicha(s){
        S.toque = s;
        const v = XP.infoYa(s.tipo || 'movie', s.id) || {}, t = v.t || s.t, p = v.p || s.poster;
        const k = s.K ? `${XP.esc(s.K.n)} · ${s.K.vistas} de ${s.K.total}` : 'Estrella suelta';
        const sub = s.visto ? (s.nota != null ? `Tu nota: ${String(s.nota).replace('.', ',')}` : 'Vista, sin nota') : 'Te falta por ver';
        EL.ficha.innerHTML = `<span class="cie-ficha-p"${p ? ` style="background-image:url(${XP.poster(p, 'w154')})"` : ''}></span>
          <span class="cie-ficha-txt"><span class="cie-ficha-k">${k}</span><span class="cie-ficha-t">${XP.esc(t)}</span><span class="cie-ficha-s">${sub}${s.y ? ' · ' + s.y : ''} · Toca para abrir la ficha</span></span>
          <button type="button" class="cie-ficha-x" aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
        EL.ficha.setAttribute('role', 'button'); EL.ficha.setAttribute('aria-label', `${t}. ${sub}. Abrir la ficha`);
        EL.ficha.hidden = false;
        if(!XP.infoYa(s.tipo || 'movie', s.id)) XP.info(s.tipo || 'movie', s.id).then(r => { if(r && S.toque === s) mostrarFicha(s); });
      }
      function cerrarFicha(){ EL.ficha.hidden = true; S.toque = null; }
      function elegir(K, volar){
        S.sel = K; if(volar) volarA(K);
        pintarRecos();
        const b = EL.recos.querySelector(`.cie-reco[data-c="${CSS.escape(K.id)}"]`);
        if(b) b.scrollIntoView({behavior: XP.reduceMov ? 'auto' : 'smooth', inline: 'center', block: 'nearest'});
      }

      // ── Lo que te falta para cerrar constelaciones ──
      function candidatas(){
        return CONS.filter(K => K.vistas > 0 && K.faltan > 0).sort((a, b) => a.faltan - b.faltan || b.vistas - a.vistas || b.media - a.media);
      }
      function pintarRecos(){
        let lista = candidatas().slice(0, 8);
        if(S.sel && !lista.includes(S.sel)) lista = [S.sel].concat(lista).slice(0, 9);
        if(!lista.length){ EL.abajo.classList.add('vacio'); EL.recos.innerHTML = ''; EL.recosT.textContent = ''; return; }
        EL.abajo.classList.remove('vacio');
        EL.recosT.textContent = 'Para cerrar constelaciones';
        EL.recos.innerHTML = lista.map(K => {
          const faltan = K.estrellas.filter(s => !s.visto && !s.oculta), completa = !faltan.length;
          const tit = completa ? `${K.nl}: completa` : K.vistas ? `Te ${faltan.length === 1 ? 'falta 1' : `faltan ${faltan.length}`} para cerrar ${K.n}` : `${K.nl}: ${K.total} películas`;
          const ver = faltan.slice(0, 4);
          return `<div class="cie-reco${S.sel === K ? ' on' : ''}" data-c="${XP.esc(K.id)}">
            <button type="button" class="cie-reco-abrir" aria-label="${XP.esc(tit)}: ver en el cielo"></button>
            <span class="cie-reco-k">${K.tipo === 'saga' ? 'Saga' : K.tipo === 'estudio' ? 'Estudio' : 'Director'} · ${K.vistas} de ${K.total}</span>
            <span class="cie-reco-t">${XP.esc(tit)}</span>
            <span class="cie-reco-b"><i style="width:${K.total ? Math.round(K.vistas / K.total * 100) : 0}%"></i></span>
            ${ver.length ? `<span class="cie-reco-f">${ver.map(s => { const v = XP.infoYa('movie', s.id) || {}, p = v.p || s.poster;
              return `<button type="button" class="cie-falta" data-c="${XP.esc(K.id)}" data-id="${s.id}" aria-label="${XP.esc(v.t || s.t)}, ${s.y}: abrir la ficha"><span class="cie-falta-p${p ? ' con' : ''}"${p ? ` style="background-image:url(${XP.poster(p, 'w154')})"` : ''}>${p ? '' : XP.esc(v.t || s.t)}</span><span class="cie-falta-y">${s.y}</span></button>`; }).join('')}
              ${faltan.length > ver.length ? `<span class="cie-reco-mas">y ${faltan.length - ver.length} más</span>` : ''}</span>` : ''}
          </div>`;
        }).join('');
        // pósters y títulos que aún no tenemos
        lista.forEach(K => K.estrellas.filter(s => !s.visto && !s.oculta).slice(0, 4).forEach(s => {
          if(XP.infoYa('movie', s.id)) return;
          XP.info('movie', s.id).then(v => {
            if(!v) return;
            const el = EL.recos.querySelector(`.cie-falta[data-c="${CSS.escape(K.id)}"][data-id="${s.id}"] .cie-falta-p`); if(!el) return;
            if(v.p){ el.classList.add('con'); el.style.backgroundImage = `url(${XP.poster(v.p, 'w154')})`; el.textContent = ''; }
            el.parentNode.setAttribute('aria-label', `${v.t || s.t}, ${s.y}: abrir la ficha`);
          });
        }));
      }
      function pintarResumen(){
        const n = BIB.size, comp = CONS.filter(K => K.total && K.faltan === 0).length, emp = CONS.filter(K => K.vistas > 0).length;
        EL.resumen.textContent = !n ? 'Todavía a oscuras' : `${XP.miles(n)} ${n === 1 ? 'estrella' : 'estrellas'} · ${comp ? `${comp} ${comp === 1 ? 'constelación completa' : 'constelaciones completas'}` : `${emp} ${emp === 1 ? 'constelación empezada' : 'constelaciones empezadas'}`}`;
      }

      // ── Mover el cielo con el móvil ──
      function alGirar(e){
        if(e.alpha == null || e.beta == null) return;
        S.ultimoGiro = performance.now();
        const a = e.alpha * RAD, b = e.beta * RAD, g = (e.gamma || 0) * RAD;
        // hacia dónde mira la parte de atrás del móvil
        const vx = -Math.sin(g) * Math.cos(a) - Math.cos(g) * Math.sin(b) * Math.sin(a), vy = -Math.sin(g) * Math.sin(a) + Math.cos(g) * Math.sin(b) * Math.cos(a), vz = -Math.cos(g) * Math.cos(b);
        const yaw = -Math.atan2(vx, vy), pitch = Math.asin(Math.max(-1, Math.min(1, vz)));
        if(!S.giroListo){ S.gYaw = yaw; S.gPitch = pitch; S.giroListo = true; return; }
        let dy = yaw - S.gYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        S.gYaw += dy * .25; S.gPitch += (pitch - S.gPitch) * .25;
      }
      async function activarGiro(){
        if(typeof DeviceOrientationEvent === 'undefined'){ avisar('Este aparato no tiene sensor de movimiento.'); return; }
        if(typeof DeviceOrientationEvent.requestPermission === 'function'){
          let r = 'denied'; try{ r = await DeviceOrientationEvent.requestPermission(); }catch(e){}
          if(r !== 'granted'){ avisar('Sin permiso para usar el movimiento. Puedes mover el cielo con el dedo.'); return; }
        }
        S.giroListo = false; S.ultimoGiro = 0;
        window.addEventListener('deviceorientation', alGirar);
        // se empieza mirando a lo mismo que se veía
        const antesYaw = S.yaw, antesPitch = S.pitch;
        S.giro = true; S.oYaw = 0; S.oPitch = 0; EL.mov.setAttribute('aria-pressed', 'true');
        setTimeout(() => {
          if(!S.giro) return;
          if(!S.ultimoGiro){ desactivarGiro(); avisar('Aquí no llegan datos del sensor de movimiento. Mueve el cielo con el dedo.'); return; }
          S.oYaw = antesYaw - S.gYaw; S.oPitch = antesPitch - S.gPitch;
        }, 1200);
        avisar('Levanta el móvil y muévelo: el cielo te sigue.');
      }
      function desactivarGiro(){
        if(S.giro){ S.yaw = S.gYaw + S.oYaw; S.pitch = Math.max(-80*RAD, Math.min(85*RAD, S.gPitch + S.oPitch)); }
        S.giro = false; window.removeEventListener('deviceorientation', alGirar); EL.mov.setAttribute('aria-pressed', 'false');
      }
      const avisar = t => { if(typeof _aviso === 'function') _aviso(t); };
      window.cieloMovimiento = () => { if(S.giro) desactivarGiro(); else activarGiro(); };

      function montar(){
        if(montado) return; montado = true;
        const $ = id => document.getElementById(id);
        EL = {raiz: $('p-cielo'), lienzo: $('cie-lienzo'), resumen: $('cie-resumen'), mov: $('cie-mov'), ficha: $('cie-ficha'), abajo: $('cie-abajo'),
              recosT: $('cie-recos-t'), recos: $('cie-recos'), vacio: $('cie-vacio'), cargando: $('cie-cargando')};
        ctx = EL.lienzo.getContext('2d'); crearSprite(); construirFondo();
        // el botón del movimiento solo tiene sentido en móvil o tableta
        EL.mov.hidden = typeof DeviceOrientationEvent === 'undefined' || !matchMedia('(pointer: coarse)').matches;
        new ResizeObserver(medir).observe(EL.raiz);
        new MutationObserver(() => { if(activa()){ medir(); bucle(); } else if(S.giro) desactivarGiro(); }).observe(EL.raiz, {attributes: true, attributeFilter: ['class']});
        document.addEventListener('visibilitychange', () => { if(!document.hidden && activa()) bucle(); });
        eventos();
      }
      window.cieloCerrarVacio = () => { EL.vacio.hidden = true; };
      window.abrirCielo = async function(){
        irA('p-cielo'); montar(); medir(); bucle();
        cerrarFicha(); EL.vacio.hidden = true;
        if(cargando) return cargando;
        cargando = (async () => {
          if(!CONS.length){ EL.cargando.hidden = false; EL.cargando.innerHTML = '<p>Encendiendo tu cielo…</p>'; }
          try{
            await Promise.all([cargarDatos(), cargarBiblioteca()]);
            // las sagas tardan un poco la primera vez: se espera como mucho 2,5 s y, si no, se añaden después
            const sagasP = XP.haySesion() ? sagasEmpezadas().catch(() => []) : Promise.resolve([]);
            const pronto = await Promise.race([sagasP, new Promise(ok => setTimeout(() => ok(null), 2500))]);
            construir(pronto || []);
            if(!pronto) sagasP.then(sagas => { const nuevas = sagas.filter(K => !CONS.some(c => c.id === K.id)); if(!nuevas.length) return; nuevas.forEach(montarConstelacion); CONS.push(...nuevas); ESTR = CONS.flatMap(K => K.estrellas); pintarRecos(); pintarResumen(); });
          }catch(e){
            EL.cargando.hidden = false;
            EL.cargando.innerHTML = '<div><p>No hemos podido encender el cielo. Comprueba tu conexión.</p><button type="button" class="xp-btn" onclick="abrirCielo()">Reintentar</button></div>';
            return;
          }finally{ cargando = null; }
          EL.cargando.hidden = true;
          pintarResumen(); pintarRecos();
          if(!XP.haySesion()){
            EL.vacio.innerHTML = '<h2>Tu cielo</h2><p>Cada película que marques como vista será una estrella, y las de un mismo director o saga formarán constelaciones.</p><p>Inicia sesión para encender el tuyo.</p><button type="button" class="xp-btn" onclick="mostrarCuenta()">Iniciar sesión</button> <button type="button" class="xp-btn sec" onclick="cieloCerrarVacio()">Ver el cielo</button>';
            EL.vacio.hidden = false;
          } else if(!BIB.size){
            EL.vacio.innerHTML = '<h2>Tu cielo está a oscuras</h2><p>Cada película que marques como vista se encenderá aquí, más brillante cuanto mejor nota le pongas. Las de un mismo director o saga forman constelaciones.</p><button type="button" class="xp-btn" onclick="cieloCerrarVacio()">Ver el cielo</button>';
            EL.vacio.hidden = false;
          } else if(!localStorage.getItem('cm:cieVisto')){
            try{ localStorage.setItem('cm:cieVisto', '1'); }catch(e){}
            const K = candidatas()[0];
            if(K) setTimeout(() => elegir(K, true), 600);
          }
        })();
        return cargando;
      };
      window._cielo = {S, get CONS(){ return CONS; }, get ESTR(){ return ESTR; }, get SUELTAS(){ return SUELTAS; }, get BIB(){ return BIB; }, candidatas, alGirar, dibujar: t => dibujar(t || 0), proy: v => (camara(), proy(v)), elegir, tocar};
    })();
