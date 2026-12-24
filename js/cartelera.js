    // ══ LA CARTELERA DEL DÍA QUE NACISTE: lo que se estrenaba en España la semana de una fecha ══
    // Estrenos: TMDB (fechas de estreno en España, region=ES). Óscar a mejor película: datos/cartelera.json (Wikidata).
    // Si de esa semana hay pocos datos en España, se amplía a los días de alrededor y, si aún faltan, a los estrenos en
    // el mundo; la pantalla dice siempre de cuál se trata.
    (function(){
      'use strict';
      const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
      const LS_FECHA = 'cm:carteleraFecha', LS_CUMPLE = 'cm:carteleraCumple';
      const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const deIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
      const sumar = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
      const lunes = d => sumar(d, -((d.getDay() + 6) % 7));
      const fmt = d => `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
      function fmtSemana(a, b){
        if(a.getMonth() === b.getMonth()) return `del ${a.getDate()} al ${b.getDate()} de ${MESES[b.getMonth()]} de ${b.getFullYear()}`;
        if(a.getFullYear() === b.getFullYear()) return `del ${a.getDate()} de ${MESES[a.getMonth()]} al ${b.getDate()} de ${MESES[b.getMonth()]} de ${b.getFullYear()}`;
        return `del ${fmt(a)} al ${fmt(b)}`;
      }
      let OSCAR = null, EL = null, montado = false, pedida = 0;
      const memo = new Map();
      async function tmdb(ruta){
        if(memo.has(ruta)) return memo.get(ruta);
        const p = _tmdbJson(ruta).then(d => (d && d.results) || []);
        memo.set(ruta, p); p.catch(() => memo.delete(ruta));
        return p;
      }
      const limpiar = l => { const vistos = new Set(); return l.filter(x => x.poster_path && !x.adult && !vistos.has(x.id) && vistos.add(x.id)); };

      // Estrenos de la semana: España; si hay pocos, días de alrededor en España; si aún hay pocos, en el mundo
      async function estrenos(fecha){
        const a = lunes(fecha), b = sumar(a, 6);
        const base = '/discover/movie&language=es-ES&include_adult=false&sort_by=popularity.desc';
        const es = (x, y) => `${base}&region=ES&release_date.gte=${iso(x)}&release_date.lte=${iso(y)}&with_release_type=2|3`;
        let l = limpiar(await tmdb(es(a, b) + '&page=1'));
        if(l.length >= 4) return {l, como: 'es', a, b};
        const a2 = sumar(a, -7), b2 = sumar(b, 7);
        l = limpiar(await tmdb(es(a2, b2) + '&page=1'));
        if(l.length >= 4) return {l, como: 'es-cerca', a: a2, b: b2};
        const mundo = limpiar(await tmdb(`${base}&primary_release_date.gte=${iso(a)}&primary_release_date.lte=${iso(b)}&page=1`));
        return mundo.length > l.length ? {l: mundo, como: 'mundo', a, b} : {l, como: 'es-cerca', a: a2, b: b2};
      }
      async function delAnio(y){
        const [taq, osc] = await Promise.all([
          tmdb(`/discover/movie&language=es-ES&include_adult=false&primary_release_year=${y}&sort_by=revenue.desc&page=1`).then(l => limpiar(l)[0] || null, () => null),
          (async () => { if(!OSCAR){ try{ const r = await fetch('datos/cartelera.json?v=cdb99606'); OSCAR = (await r.json()).oscar; }catch(e){ OSCAR = {}; } } return OSCAR[String(y)] || null; })()
        ]);
        return {taq, osc};
      }

      // ── Pintar ──
      const titulo = x => x.title || x.name || '';
      function cartel(x, i){
        const vis = XP.visto(x.id, 'movie');
        return `<button type="button" class="ct-cartel" data-id="${x.id}" style="--i:${i}" aria-label="${XP.esc(titulo(x))}${vis ? ', vista' : ''}: abrir la ficha">
          <span class="ct-marco"><span class="ct-poster" style="background-image:url(${XP.poster(x.poster_path, 'w342')})"></span></span>
          <span class="ct-c-t">${XP.esc(titulo(x))}</span>${vis ? '<span class="ct-vista">Vista</span>' : ''}</button>`;
      }
      async function pintar(fecha){
        const n = ++pedida;
        try{ localStorage.setItem(LS_FECHA, iso(fecha)); }catch(e){}
        EL.fecha.value = iso(fecha);
        pintarAtajos(fecha);
        EL.marq.textContent = 'Estrenos';
        EL.sem.textContent = 'Buscando la cartelera…';
        EL.carteles.innerHTML = Array.from({length: 4}, () => '<span class="ct-cartel ct-hueco"><span class="ct-marco"><span class="ct-poster"></span></span></span>').join('');
        EL.anio.innerHTML = ''; EL.vistas.hidden = true; EL.nota.textContent = '';
        if(!XP.haySesion()){
          EL.sem.textContent = '';
          EL.carteles.innerHTML = '<div class="ct-sin"><p>Inicia sesión para ver la cartelera de cualquier fecha.</p><button type="button" class="xp-btn" onclick="mostrarCuenta()">Iniciar sesión</button></div>';
          return;
        }
        let r;
        try{ r = await estrenos(fecha); }
        catch(e){
          if(n !== pedida) return;
          EL.sem.textContent = '';
          EL.carteles.innerHTML = '<div class="ct-sin"><p>No hemos podido traer la cartelera. Comprueba tu conexión.</p><button type="button" class="xp-btn" onclick="carteleraIr()">Reintentar</button></div>';
          return;
        }
        if(n !== pedida) return;
        const l = r.l.slice(0, 12);
        EL.marq.textContent = r.como === 'mundo' ? 'Estrenos en el mundo' : 'Estrenos en España';
        EL.sem.textContent = (r.como === 'es-cerca' ? 'Semanas ' : 'Semana ') + fmtSemana(r.a, r.b);
        EL.nota.textContent = r.como === 'es-cerca' ? 'De esa semana hay pocos estrenos registrados en España: se muestran también los de la semana antes y la de después.'
          : r.como === 'mundo' ? 'De esos días casi no hay estrenos registrados en España: se muestran los que se estrenaron por primera vez en el mundo esa semana.' : '';
        if(!l.length){ EL.carteles.innerHTML = '<div class="ct-sin"><p>No hay estrenos registrados de esos días. Prueba con otra fecha.</p></div>'; }
        else EL.carteles.innerHTML = l.map(cartel).join('');
        EL.carteles.scrollLeft = 0;
        const vistas = l.filter(x => XP.visto(x.id, 'movie')).length;
        if(l.length){
          EL.vistas.hidden = false;
          EL.vistas.innerHTML = vistas === l.length ? `Las has visto <b>todas</b>. Tienes buena memoria de cine.`
            : `Has visto <b>${vistas} de ${l.length}</b>. ${l.length - vistas === 1 ? 'Te falta una' : `Te faltan ${l.length - vistas}`}, y esta vez con excusa.`;
        }
        // el año
        const y = fecha.getFullYear(), an = await delAnio(y);
        if(n !== pedida) return;
        const caja = (k, x, id, t) => `<button type="button" class="ct-anio" data-id="${id}"><span class="ct-anio-k">${k}</span>
          <span class="ct-anio-p"${x && x.poster_path ? ` style="background-image:url(${XP.poster(x.poster_path, 'w154')})"` : ''}></span><b>${XP.esc(t)}</b></button>`;
        let h = '';
        if(an.taq) h += caja(`La más taquillera de ${y}`, an.taq, an.taq.id, titulo(an.taq));
        if(an.osc){ const v = XP.infoYa('movie', an.osc[0]) || {}; h += caja(`Óscar a mejor película · gala de ${y + 1}`, v.p ? {poster_path: v.p} : null, an.osc[0], v.t || an.osc[1]); }
        EL.anio.innerHTML = h;
        if(an.osc && !XP.infoYa('movie', an.osc[0])) XP.info('movie', an.osc[0]).then(v => {
          if(!v || n !== pedida) return;
          const b = EL.anio.querySelector(`.ct-anio[data-id="${an.osc[0]}"]`); if(!b) return;
          if(v.p) b.querySelector('.ct-anio-p').style.backgroundImage = `url(${XP.poster(v.p, 'w154')})`;
          if(v.t) b.querySelector('b').textContent = v.t;
        });
        window._carteleraUltima = {fecha: iso(fecha), l, como: r.como, y};
      }
      function pintarAtajos(fecha){
        const hoy = new Date(), cumple = (() => { try{ return localStorage.getItem(LS_CUMPLE); }catch(e){ return null; } })();
        const chips = [];
        if(cumple) chips.push(`<button type="button" class="ms-chip" data-f="${cumple}"${cumple === iso(fecha) ? ' aria-pressed="true"' : ''}>Mi cumpleaños</button>`);
        [10, 25, 50].forEach(n => { const d = new Date(hoy.getFullYear() - n, hoy.getMonth(), hoy.getDate(), 12); chips.push(`<button type="button" class="ms-chip" data-f="${iso(d)}"${iso(d) === iso(fecha) ? ' aria-pressed="true"' : ''}>Hoy hace ${n} años</button>`); });
        if(cumple !== iso(fecha)) chips.push(`<button type="button" class="ms-chip ct-guardar" data-guardar="1">Es mi cumpleaños</button>`);
        chips.push(`<button type="button" class="ms-chip" data-compartir="1">Compartir</button>`);
        EL.atajos.innerHTML = chips.join('');
      }
      async function compartir(){
        const u = window._carteleraUltima; if(!u || !u.l.length) return;
        const f = deIso(u.fecha);
        const texto = `La cartelera del ${fmt(f)}: ${u.l.slice(0, 5).map(titulo).join(', ')}${u.l.length > 5 ? '…' : ''}. Visto en CineMood.`;
        try{ if(navigator.share){ await navigator.share({title: 'La cartelera del día que naciste', text: texto, url: 'https://cinemood.es'}); return; } }catch(e){ return; }
        try{ await navigator.clipboard.writeText(texto + ' https://cinemood.es'); _aviso('Copiado. Pégalo donde quieras.'); }catch(e){ _aviso('No se ha podido compartir.', true); }
      }

      function montar(){
        if(montado) return; montado = true;
        const $ = id => document.getElementById(id);
        EL = {raiz: $('p-cartelera'), fecha: $('ct-fecha'), marq: $('ct-marq'), sem: $('ct-sem'), carteles: $('ct-carteles'), anio: $('ct-anio'), vistas: $('ct-vistas'), nota: $('ct-nota'), atajos: $('ct-atajos')};
        const hoy = new Date();
        EL.fecha.max = iso(hoy); EL.fecha.min = '1920-01-01';
        EL.fecha.addEventListener('change', () => { if(EL.fecha.value && EL.fecha.value >= EL.fecha.min && EL.fecha.value <= EL.fecha.max) pintar(deIso(EL.fecha.value)); });
        const abrir = e => {
          const b = e.target.closest('[data-id]'); if(!b) return;
          const id = +b.dataset.id, v = XP.infoYa('movie', id) || {}, t = b.querySelector('.ct-c-t, b');
          XP.ficha(id, 'movie', v.t || (t && t.textContent) || '', v.p || '', null);
        };
        EL.carteles.addEventListener('click', abrir); EL.anio.addEventListener('click', abrir);
        EL.atajos.addEventListener('click', e => {
          const b = e.target.closest('button'); if(!b) return;
          if(b.dataset.f){ pintar(deIso(b.dataset.f)); return; }
          if(b.dataset.guardar){ try{ localStorage.setItem(LS_CUMPLE, EL.fecha.value); }catch(er){} pintarAtajos(deIso(EL.fecha.value)); _aviso('Guardado: «Mi cumpleaños» te traerá aquí.'); return; }
          if(b.dataset.compartir) compartir();
        });
      }
      window.carteleraIr = () => pintar(deIso(EL.fecha.value || iso(new Date())));
      window.abrirCartelera = function(opts){
        opts = opts || {};
        irA('p-cartelera'); montar();
        let f = opts.fecha;
        if(!f){ try{ f = localStorage.getItem(LS_CUMPLE) || localStorage.getItem(LS_FECHA); }catch(e){} }
        if(!f){ const h = new Date(); f = iso(new Date(h.getFullYear() - 25, h.getMonth(), h.getDate(), 12)); }
        pintar(deIso(f));
      };
      window._cartelera = {lunes, fmtSemana, iso, deIso, estrenos, delAnio};
    })();
