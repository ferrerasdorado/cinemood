    // ══ CALENDARIO DE LA FICCIÓN: el día del año en que pasa cada historia ══
    // Una rueda con los 366 días; el elegido queda arriba y debajo salen las películas y series que pasan ese día.
    // Datos: datos/ficcion.json (fechas de la propia historia o del hecho real que cuenta, revisadas a mano; ids de Wikidata).
    (function(){
      'use strict';
      const RAD = Math.PI / 180, N = 366, PASO = 360 / N;
      const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
      const MES_C = ['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];
      const DIAS_MES = [31,29,31,30,31,30,31,31,30,31,30,31];
      const INI_MES = DIAS_MES.reduce((a, n, i) => (a.push(i ? a[i-1] + DIAS_MES[i-1] : 0), a), []);
      const NOMBRES = {'1-1':'Año Nuevo', '1-6':'Día de Reyes', '2-2':'Día de la Marmota', '2-14':'San Valentín', '7-4':'Día de la Independencia de EE. UU.',
        '10-31':'Halloween', '11-1':'Todos los Santos', '11-2':'Día de Muertos', '12-24':'Nochebuena', '12-25':'Navidad', '12-31':'Nochevieja'};
      const doy = (m, d) => INI_MES[m-1] + d - 1;
      const deDoy = i => { let m = 0; while(m < 11 && i >= INI_MES[m+1]) m++; return [m+1, i - INI_MES[m] + 1]; };
      const hoyDoy = () => { const h = new Date(); return doy(h.getMonth() + 1, h.getDate()); };
      const mod = (a, n) => ((a % n) + n) % n;
      const fmtDia = i => { const [m, d] = deDoy(i); return `${d} de ${MESES[m-1]}`; };
      const fmtAnio = y => y < 0 ? `del ${-y} a. C.` : `de ${y}`;
      const esc = s => XP.esc(s);

      // ── Datos ──
      let TITULOS = null, POR_DIA = null, POR_K = null, carga = null;
      function cargar(){
        if(carga) return carga;
        carga = fetch('datos/ficcion.json?v=e9f35461').then(r => { if(!r.ok) throw new Error('red'); return r.json(); }).then(d => {
          TITULOS = d.titulos; POR_DIA = Array.from({length: N}, () => []); POR_K = new Map();
          TITULOS.forEach(t => {
            t.k = (t.s ? 'tv' : '') + t.id; t.tipo = t.s ? 'tv' : 'movie'; POR_K.set(t.k, t);
            t.f.forEach((f, j) => { const y = f.length === 4 ? f[2] : null; POR_DIA[doy(f[0], f[1])].push({t, m: f[0], d: f[1], y, txt: f[f.length-1], j}); });
          });
          POR_DIA.forEach(L => L.sort((a, b) => (a.j > 0) - (b.j > 0)));   // primero las películas que pasan ese día; luego los saltos en el tiempo
          return d;
        }).catch(e => { carga = null; throw e; });
        return carga;
      }
      const tituloDe = t => { const v = XP.infoYa(t.tipo, t.id); return (v && v.t) || t.t; };
      // El día con historias más cercano a i (hacia delante: dir 1; hacia atrás: -1)
      function cercano(i, dir){ for(let k = 1; k <= N; k++){ const j = mod(i + dir*k, N); if(POR_DIA[j].length) return j; } return i; }

      // ── Pantalla ──
      const S = {sel: hoyDoy(), rot: 0, anim: 0, foco: null};
      let EL = null, montado = false, yaAbierto = false;
      function montar(){
        if(montado) return; montado = true;
        const $ = id => document.getElementById(id);
        EL = {raiz: $('p-ficcion'), svg: $('fc-rueda'), giro: $('fc-giro'), dia: $('fc-dia'), mes: $('fc-mes'), nombre: $('fc-nombre'), num: $('fc-num'),
              lista: $('fc-lista'), titLista: $('fc-tit-lista'), hoja: $('fc-hoja'), q: $('fc-q'), agenda: $('fc-agenda'), hoyBtn: $('fc-hoy')};
        eventosRueda();
        EL.lista.addEventListener('click', e => {
          const vj = e.target.closest('[data-vj]');
          if(vj){ e.stopPropagation(); abrirViaje({u: vj.dataset.vj, anio: +vj.dataset.a}); return; }
          const ir = e.target.closest('[data-ir]'); if(ir){ irADia(+ir.dataset.ir, true); return; }
          const c = e.target.closest('.fc-carta'); if(!c) return;
          const t = POR_K.get(c.dataset.k); if(t){ const v = XP.infoYa(t.tipo, t.id) || {}; XP.ficha(t.id, t.tipo, v.t || t.t, v.p, t.e); }
        });
        EL.q.addEventListener('input', pintarAgenda);
        EL.agenda.addEventListener('click', e => {
          const b = e.target.closest('button[data-dia]'); if(!b) return;
          ficcionCerrarTodas(); S.foco = b.dataset.k || null; irADia(+b.dataset.dia, true);
        });
        EL.hoja.addEventListener('keydown', e => { if(e.key === 'Escape') ficcionCerrarTodas(); });
      }

      // ── La rueda (SVG): 366 marcas, los meses, puntos dorados en los días con historias y hoy en coral ──
      const R = 158;
      function construirRueda(){
        let h = `<circle r="${R}" class="fc-aro"/>`;
        for(let i = 0; i < N; i++){
          const [m, d] = deDoy(i), a = i * PASO * RAD, s = Math.sin(a), c = -Math.cos(a);
          const largo = d === 1 ? 13 : (d % 5 === 0 ? 6 : 3.5);
          h += `<line class="fc-m${d === 1 ? ' fc-m1' : ''}" x1="${(R*s).toFixed(1)}" y1="${(R*c).toFixed(1)}" x2="${((R-largo)*s).toFixed(1)}" y2="${((R-largo)*c).toFixed(1)}"/>`;
          const n = POR_DIA[i].length;
          if(n){ const r = Math.min(5.2, 2.1 + Math.sqrt(n) * 1.05), rr = R + 11;
            h += `<circle class="fc-p" data-i="${i}" cx="${(rr*s).toFixed(1)}" cy="${(rr*c).toFixed(1)}" r="${r.toFixed(1)}"/>`; }
        }
        for(let m = 0; m < 12; m++){
          const a = (INI_MES[m] + DIAS_MES[m]/2) * PASO * RAD, rr = R - 27;
          h += `<text class="fc-mes-et" data-x="${(rr*Math.sin(a)).toFixed(1)}" data-y="${(-rr*Math.cos(a)).toFixed(1)}" x="${(rr*Math.sin(a)).toFixed(1)}" y="${(-rr*Math.cos(a)).toFixed(1)}">${MES_C[m]}</text>`;
        }
        const ah = hoyDoy() * PASO * RAD, rh = R - 7;
        h += `<circle class="fc-hoy-p" cx="${(rh*Math.sin(ah)).toFixed(1)}" cy="${(-rh*Math.cos(ah)).toFixed(1)}" r="3.4"/>`;
        EL.giro.innerHTML = h;
        EL.etiquetas = [...EL.giro.querySelectorAll('.fc-mes-et')];
      }
      function pintarGiro(){
        EL.giro.setAttribute('transform', `rotate(${S.rot.toFixed(3)})`);
        for(const t of EL.etiquetas) t.setAttribute('transform', `rotate(${(-S.rot).toFixed(2)} ${t.dataset.x} ${t.dataset.y})`);
      }
      const diaDeRot = rot => mod(Math.round(-rot / PASO), N);
      function pintarCentro(i){
        const [m, d] = deDoy(i), L = POR_DIA[i], hoy = i === hoyDoy();
        EL.dia.textContent = d; EL.mes.textContent = MESES[m-1];
        const nom = [hoy ? 'Hoy' : '', NOMBRES[m + '-' + d] || ''].filter(Boolean).join(' · ');
        EL.nombre.textContent = nom; EL.nombre.hidden = !nom;
        const nP = L.filter(e => !e.t.s).length, nS = L.length - nP;
        EL.num.textContent = L.length ? XP.cuenta(nP, nS) : 'Ninguna historia';
        EL.svg.setAttribute('aria-valuenow', String(i + 1));
        EL.svg.setAttribute('aria-valuetext', `${fmtDia(i)}${nom ? ', ' + nom : ''}: ${EL.num.textContent}`);
        EL.raiz.classList.toggle('fc-es-hoy', hoy);
      }
      function animarA(rotDestino, alAcabar){
        cancelAnimationFrame(S.anim);
        const r0 = S.rot, dr = rotDestino - r0, dur = XP.reduceMov ? 0 : Math.min(700, 260 + Math.abs(dr) * 2.2), t0 = performance.now();
        if(!dur){ S.rot = rotDestino; pintarGiro(); alAcabar && alAcabar(); return; }
        const paso = t => {
          const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
          S.rot = r0 + dr * e; pintarGiro(); pintarCentro(diaDeRot(S.rot));
          if(k < 1) S.anim = requestAnimationFrame(paso); else alAcabar && alAcabar();
        };
        S.anim = requestAnimationFrame(paso);
      }
      // Gira por el camino corto hasta el día i
      function irADia(i, animar){
        i = mod(i, N); S.sel = i;
        const base = -i * PASO, vueltas = Math.round((S.rot - base) / 360), destino = base + vueltas * 360;
        const fin = () => { pintarCentro(i); pintarLista(i); };
        if(animar) animarA(destino, fin); else { S.rot = destino; pintarGiro(); fin(); }
      }
      function eventosRueda(){
        const svg = EL.svg; let ab = null;
        svg.addEventListener('pointerdown', e => {
          if(e.button) return;
          cancelAnimationFrame(S.anim);
          ab = {x: e.clientX, y: e.clientY, rot: S.rot, t: performance.now(), mov: false, hist: [[performance.now(), e.clientX]]};
          try{ svg.setPointerCapture(e.pointerId); }catch(er){}
        });
        svg.addEventListener('pointermove', e => {
          if(!ab) return;
          const dx = e.clientX - ab.x;
          if(!ab.mov && Math.abs(dx) < 6) return;
          ab.mov = true;
          // arrastrar a la izquierda trae los días siguientes; la parte de arriba de la rueda sigue al dedo
          const escala = svg.getBoundingClientRect().width / 400, grados = dx / (R * escala * RAD);
          S.rot = ab.rot + grados; pintarGiro(); pintarCentro(diaDeRot(S.rot));
          ab.hist.push([performance.now(), e.clientX]); if(ab.hist.length > 6) ab.hist.shift();
        });
        const soltar = e => {
          if(!ab) return;
          const a = ab; ab = null;
          if(!a.mov){ tocar(e); return; }
          const h = a.hist, [t0, x0] = h[0], [t1, x1] = h[h.length-1];
          const escala = svg.getBoundingClientRect().width / 400, v = t1 > t0 ? (x1 - x0) / (t1 - t0) : 0;   // px/ms
          const empuje = XP.reduceMov || Math.abs(v) < .35 ? 0 : Math.max(-22, Math.min(22, v * 140 / (R * escala * RAD)));   // un poco de inercia si se lanza
          const dia = diaDeRot(S.rot + empuje);
          S.sel = dia; const base = -dia * PASO, destino = base + Math.round((S.rot + empuje - base) / 360) * 360;
          animarA(destino, () => { pintarCentro(dia); pintarLista(dia); });
        };
        svg.addEventListener('pointerup', soltar);
        svg.addEventListener('pointercancel', () => { if(ab && ab.mov){ ab.mov = true; soltar({}); } ab = null; });
        // tocar un punto dorado (o cerca del aro) lleva a ese día
        function tocar(e){
          if(e.clientX == null) return;
          const r = svg.getBoundingClientRect(), esc = r.width / 400;
          const x = (e.clientX - r.left - r.width/2) / esc, y = (e.clientY - r.top - r.height/2) / esc, dist = Math.hypot(x, y);
          if(dist < R - 40 || dist > R + 30) return;
          const ang = Math.atan2(x, -y) / RAD, i = mod(Math.round((ang - S.rot) / PASO), N);
          // si hay un día con historias a dos marcas o menos, se va a ese
          let mejor = i;
          if(!POR_DIA[i].length) for(const k of [1,-1,2,-2]) if(POR_DIA[mod(i+k, N)].length){ mejor = mod(i+k, N); break; }
          irADia(mejor, true);
        }
        svg.addEventListener('keydown', e => {
          const i = S.sel; let j = null;
          if(e.key === 'ArrowRight' || e.key === 'ArrowUp') j = i + 1;
          else if(e.key === 'ArrowLeft' || e.key === 'ArrowDown') j = i - 1;
          else if(e.key === 'PageUp') j = i + 30; else if(e.key === 'PageDown') j = i - 30;
          else if(e.key === 'Home') j = hoyDoy();
          if(j == null) return;
          e.preventDefault(); irADia(j, !e.repeat);
        });
      }

      // ── Lo que pasa ese día ──
      function cartaHtml(e){
        const t = e.t, v = XP.infoYa(t.tipo, t.id) || {}, titulo = v.t || t.t;
        const fecha = `${e.d} de ${MESES[e.m-1]}${e.y != null ? ' ' + fmtAnio(e.y) : ''}`;
        let vj = '';
        if(t.vr){ const dentro = e.y != null && t.vr.some(([a, b]) => e.y >= a && e.y <= b), [a, b] = t.vr[0];
          const anio = dentro ? e.y : (a === b ? a : Math.round((a + b) / 2));
          vj = `<button type="button" class="fc-chip fc-vj" data-vj="${t.k}" data-a="${anio}">Ver en la Máquina del tiempo ›</button>`; }
        const vis = XP.visto(t.id, t.tipo) ? `<span class="fc-chip fc-visto">Vista</span>` : '';
        const ini = esc((titulo.replace(/^[¡¿«"']+/, '')[0] || '').toUpperCase());
        return `<div class="fc-carta${S.foco === t.k ? ' fc-foco' : ''}" data-k="${t.k}">
          <button type="button" class="fc-abrir" aria-label="${esc(titulo)}: abrir la ficha"></button>
          <span class="fc-poster"${v.p ? ` style="background-image:url(${XP.poster(v.p)})"` : ''}>${v.p ? '' : ini}</span>
          <span class="fc-txt"><b class="fc-t">${esc(titulo)}</b>
            <span class="fc-fecha">${esc(fecha)}</span>
            <span class="fc-que">${esc(e.txt)}</span>
            <span class="fc-tipo">${t.s ? 'Serie' : 'Película'} de ${t.e}</span>
            ${vj || vis ? `<span class="fc-pie">${vis}${vj}</span>` : ''}</span>
        </div>`;
      }
      function pintarLista(i){
        const L = POR_DIA[i];
        EL.titLista.textContent = L.length ? `Pasa el ${fmtDia(i)}` : fmtDia(i);
        if(!L.length){
          const a = cercano(i, -1), b = cercano(i, 1), dist = j => { const n = mod(j - i, N); return n <= N/2 ? n : n - N; };
          const txt = j => { const n = dist(j); return `${fmtDia(j)} · ${n > 0 ? (n === 1 ? 'mañana' : `${n} días después`) : (n === -1 ? 'el día antes' : `${-n} días antes`)}`; };
          EL.lista.innerHTML = `<div class="fc-vacio"><p>Ninguna de las películas y series del calendario pasa este día.</p>
            <div class="fc-vacio-b"><button type="button" class="fc-ir" data-ir="${a}">‹ ${esc(txt(a))}</button><button type="button" class="fc-ir" data-ir="${b}">${esc(txt(b))} ›</button></div></div>`;
          return;
        }
        EL.lista.innerHTML = L.map(cartaHtml).join('');
        const foco = S.foco && EL.lista.querySelector('.fc-foco');
        if(foco){ setTimeout(() => foco.scrollIntoView({behavior: XP.reduceMov ? 'auto' : 'smooth', block: 'center'}), 120); S.foco = null; }
        // títulos en España y pósters de TMDB
        L.forEach(e => {
          if(XP.infoYa(e.t.tipo, e.t.id)) return;
          XP.info(e.t.tipo, e.t.id).then(v => {
            if(!v || S.sel !== i) return;
            const c = EL.lista.querySelector(`.fc-carta[data-k="${e.t.k}"]`); if(!c) return;
            if(v.t){ c.querySelector('.fc-t').textContent = v.t; c.querySelector('.fc-abrir').setAttribute('aria-label', `${v.t}: abrir la ficha`); }
            if(v.p){ const p = c.querySelector('.fc-poster'); p.style.backgroundImage = `url(${XP.poster(v.p)})`; p.textContent = ''; }
          });
        });
      }

      // ── Todas las fechas, con buscador ──
      function pintarAgenda(){
        const q = XP.norm(EL.q.value);
        if(q){
          const res = [];
          TITULOS.forEach(t => { if(XP.norm(tituloDe(t) + ' ' + t.t).includes(q)) t.f.forEach(f => res.push({t, i: doy(f[0], f[1]), y: f.length === 4 ? f[2] : null})); });
          res.sort((a, b) => a.i - b.i);
          EL.agenda.innerHTML = res.length ? res.map(r => `<button type="button" class="fc-ag-fila" data-dia="${r.i}" data-k="${r.t.k}">
              <span class="fc-ag-d">${esc(fmtDia(r.i))}${r.y != null ? ' ' + esc(fmtAnio(r.y)) : ''}</span><span class="fc-ag-t">${esc(tituloDe(r.t))}</span></button>`).join('')
            : `<p class="fc-ag-nada">No está en el calendario. Solo entran películas y series que pasan en un día concreto que se pueda comprobar.</p>`;
          return;
        }
        let h = '';
        for(let m = 0; m < 12; m++){
          let filas = '';
          for(let i = INI_MES[m]; i < INI_MES[m] + DIAS_MES[m]; i++){
            const L = POR_DIA[i]; if(!L.length) continue;
            const nombres = L.slice(0, 3).map(e => tituloDe(e.t)), mas = L.length - nombres.length;
            filas += `<button type="button" class="fc-ag-fila" data-dia="${i}"><span class="fc-ag-d">${deDoy(i)[1]}</span><span class="fc-ag-t">${esc(nombres.join(', '))}${mas > 0 ? ` <small>y ${mas} más</small>` : ''}</span></button>`;
          }
          if(filas) h += `<div class="fc-ag-mes">${MESES[m]}</div>${filas}`;
        }
        EL.agenda.innerHTML = h;
      }
      window.ficcionTodas = () => { EL.hoja.hidden = false; EL.q.value = ''; pintarAgenda(); setTimeout(() => EL.q.focus({preventScroll: true}), 60); };
      window.ficcionCerrarTodas = () => { EL.hoja.hidden = true; };
      window.ficcionHoy = () => irADia(hoyDoy(), true);
      window.ficcionPaso = dir => irADia(cercano(S.sel, dir), true);

      // abrirFiccion({m, d}) abre en ese día; {k} resalta esa película
      window.abrirFiccion = async function(opts){
        opts = opts || {};
        irA('p-ficcion'); montar();
        EL.lista.innerHTML = '<p class="fc-cargando">Abriendo el calendario…</p>';
        try{ await cargar(); }
        catch(e){ EL.lista.innerHTML = '<div class="fc-vacio"><p>No hemos podido cargar el calendario. Comprueba tu conexión.</p><div class="fc-vacio-b"><button type="button" class="fc-ir" onclick="abrirFiccion()">Reintentar</button></div></div>'; return; }
        if(!EL.giro.firstChild) construirRueda();
        S.foco = opts.k || null;
        const destino = opts.m ? doy(opts.m, opts.d) : (opts.hoy || !yaAbierto ? hoyDoy() : S.sel);
        yaAbierto = true;
        irADia(destino, false);
        EL.raiz.scrollTop = 0;
        setTimeout(() => { try{ EL.svg.focus({preventScroll: true}); }catch(e){} }, 50);
      };

      // ── En la ficha: «Pasa el 24 de diciembre» ──
      window._pintarFiccionFicha = function(d, tipo, p){
        const el = document.getElementById('d-ficcion'); if(!el) return;
        el.style.display = 'none'; el.innerHTML = '';
        if(!d || !d.id) return;
        cargar().then(() => {
          if(typeof peliculaActual !== 'undefined' && peliculaActual !== p) return;
          const t = POR_K.get((tipo === 'tv' ? 'tv' : '') + d.id); if(!t) return;
          const f = t.f[0], y = f.length === 4 ? f[2] : null;
          el.innerHTML = `<span class="hom-k">Calendario de la ficción</span><span class="hom-t">${esc(`${f[1]} de ${MESES[f[0]-1]}${y != null ? ' ' + fmtAnio(y) : ''}`)}</span><span class="hom-f" aria-hidden="true">›</span>`;
          el.setAttribute('aria-label', `Pasa el ${f[1]} de ${MESES[f[0]-1]}. Abrir el Calendario de la ficción en ese día`);
          el.onclick = () => abrirFiccion({m: f[0], d: f[1], k: t.k});
          el.style.display = '';
        }).catch(() => {});
      };

      // ── En Inicio: «Hoy en la ficción» (o el próximo día con historia) ──
      const QUITADO = 'cm:ficcionInicioQuitado';
      function pintarInicio(){
        const el = document.getElementById('inicio-ficcion'); if(!el) return;
        if(localStorage.getItem(QUITADO)){ el.innerHTML = ''; return; }
        const hoy = hoyDoy();
        if(el.dataset.dia === String(hoy) && el.firstChild) return;
        cargar().then(() => {
          const i = POR_DIA[hoy].length ? hoy : cercano(hoy, 1), L = POR_DIA[i], e = L[0], n = mod(i - hoy, N);
          const [m, d] = deDoy(i);
          const sup = n === 0 ? 'Hoy en la ficción' : `En la ficción · ${n === 1 ? 'mañana' : `dentro de ${n} días`}`;
          const resto = L.length - 1, titulo = tituloDe(e.t);
          el.dataset.dia = String(hoy);
          el.innerHTML = `<div class="ini-xp">
            <button type="button" class="xp-banner xp-b-fc" onclick="abrirFiccion({m:${m},d:${d},k:'${e.t.k}'})">
              <span class="xp-b-txt"><span class="xp-b-sup">${esc(sup)}</span><b class="xp-b-t">${esc(e.txt)}</b>
              <span class="xp-b-s">En «${esc(titulo)}»${resto > 0 ? `, y ${resto} ${resto === 1 ? 'historia más pasa' : 'historias más pasan'} ${n === 0 ? 'hoy' : 'ese día'}` : ''}.</span></span>
              <span class="xp-b-dia" aria-hidden="true"><b>${d}</b><small>${MES_C[m-1]}</small></span>
            </button>
            <button type="button" class="ini-viaje-x" onclick="ficcionQuitarInicio()" aria-label="Quitar de Inicio"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
          </div>`;
          if(!XP.infoYa(e.t.tipo, e.t.id)) XP.info(e.t.tipo, e.t.id).then(v => { const s = el.querySelector('.xp-b-s'); if(v && v.t && s) s.innerHTML = s.innerHTML.replace(`«${esc(titulo)}»`, `«${esc(v.t)}»`); });
        }).catch(() => {});
      }
      window.ficcionQuitarInicio = () => { const el = document.getElementById('inicio-ficcion'); XP.quitarInicio(QUITADO, el, () => { if(el){ delete el.dataset.dia; pintarInicio(); } }); };
      XP.alEntrar('p-inicio', pintarInicio);

      // ── Tarjeta de Descubre: el día de hoy ──
      function pintarDescubre(){
        const el = document.getElementById('desc-fc-hoy'); if(!el || el.dataset.hecho) return;
        cargar().then(() => {
          const hoy = hoyDoy(), i = POR_DIA[hoy].length ? hoy : cercano(hoy, 1), e = POR_DIA[i][0];
          el.dataset.hecho = '1';
          el.textContent = `${i === hoy ? 'Hoy' : 'El ' + fmtDia(i)}: ${e.txt.replace(/[.…]$/, '')}.`;
        }).catch(() => {});
      }
      XP.alEntrar('p-descubre', pintarDescubre);

      window._ficcion = {cargar, doy, deDoy, hoyDoy, get POR_DIA(){ return POR_DIA; }, get TITULOS(){ return TITULOS; }, S, irADia};
    })();
