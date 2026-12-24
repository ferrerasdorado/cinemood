    // ══ MÁQUINA DEL TIEMPO: la historia del mundo contada por el cine ══
    // Un globo de puntos que gira hasta donde pasa cada película mientras arrastras la barra del tiempo.
    // Al pasar de hoy, la Tierra se aleja y aparecen Marte y el espacio; al final de la barra, los mundos imaginarios.
    // Datos: datos/viaje.json (épocas y lugares de Wikidata, CC0, revisados a mano; tierra de Natural Earth, dominio público).
    (function(){
      'use strict';
      const PI = Math.PI, RAD = PI/180, HOY = new Date().getFullYear();
      const reduceMov = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

      // ── Escala del tiempo: tramos con más sitio donde hay más cine ──
      const SEGS = [[-100000,-10000,.03],[-10000,-3000,.03],[-3000,-500,.07],[-500,500,.09],[500,1400,.08],[1400,1700,.09],
                    [1700,1850,.09],[1850,1900,.08],[1900,1950,.13],[1950,2026,.12],[2026,2200,.08],[2200,4000,.06]];
      const X_MUNDOS = .95, ANCHO_BARRA = 6200; // píxeles virtuales de la barra entera
      const ACUM = []; { let s = 0; for(const g of SEGS){ ACUM.push(s); s += g[2]; } }
      function xDeAnio(y){
        if(y === Infinity) return .975;
        if(y <= SEGS[0][0]) return 0;
        for(let i=0;i<SEGS.length;i++){ const [a,b,w] = SEGS[i]; if(y <= b) return ACUM[i] + w*(y-a)/(b-a); }
        return X_MUNDOS - 1e-6;
      }
      function anioDeX(x){
        if(x >= X_MUNDOS) return Infinity;
        for(let i=SEGS.length-1;i>=0;i--) if(x >= ACUM[i]){ const [a,b,w] = SEGS[i]; return a + (b-a)*Math.min(1,(x-ACUM[i])/w); }
        return SEGS[0][0];
      }
      const ERAS = [[-100000,-3001,'Prehistoria'],[-3000,-1001,'Antiguo Egipto y Edad del Bronce'],[-1000,-501,'Edad del Hierro'],
        [-500,-31,'Grecia clásica y República romana'],[-30,475,'Imperio romano'],[476,1095,'Alta Edad Media'],[1096,1291,'Las cruzadas'],
        [1292,1452,'Baja Edad Media'],[1453,1491,'Renacimiento'],[1492,1599,'Descubrimiento de América'],[1600,1714,'El siglo XVII'],
        [1715,1788,'Siglo de las Luces'],[1789,1815,'Revolución y guerras napoleónicas'],[1816,1860,'Revolución industrial'],
        [1861,1865,'Guerra de Secesión'],[1866,1899,'Época victoriana y Viejo Oeste'],[1900,1913,'Belle Époque'],
        [1914,1918,'Primera Guerra Mundial'],[1919,1938,'Entreguerras'],[1939,1945,'Segunda Guerra Mundial'],
        [1946,1962,'Posguerra y Guerra Fría'],[1963,1975,'Años 60 y Vietnam'],[1976,1991,'Final de la Guerra Fría'],
        [1992,HOY,'Hasta hoy'],[HOY+1,2100,'Futuro cercano'],[2101,2500,'Futuro lejano'],[2501,1e9,'Futuro remoto']];
      const ERA_CORTA = {'Segunda Guerra Mundial':'2.ª Guerra Mundial','Primera Guerra Mundial':'1.ª Guerra Mundial','Guerra de Secesión':'Secesión',
        'Revolución y guerras napoleónicas':'Napoleón','Descubrimiento de América':'América','Antiguo Egipto y Edad del Bronce':'Edad del Bronce',
        'Grecia clásica y República romana':'Grecia y Roma','Época victoriana y Viejo Oeste':'Viejo Oeste','Posguerra y Guerra Fría':'Guerra Fría',
        'Final de la Guerra Fría':'Años 80','Años 60 y Vietnam':'Años 60','Revolución industrial':'Industria','Siglo de las Luces':'Ilustración'};
      function redondeo(y){
        if(y === Infinity) return y;
        const porPx = Math.abs(anioDeX(Math.min(X_MUNDOS-1e-6, S.x + 1/ANCHO_BARRA)) - y);
        for(const paso of [1, 5, 10, 25, 50, 100, 500, 1000]) if(paso >= porPx*1.5) return y <= 0 && paso > 1 ? -Math.round(-y/paso)*paso : Math.round(y/paso)*paso || 1;
        return Math.round(y/1000)*1000;
      }
      function eraDe(y){ if(y===Infinity) return 'Mundos imaginarios'; for(const e of ERAS) if(y>=e[0] && y<=e[1]) return e[2]; return ''; }
      const miles = n => Math.abs(Math.round(n)).toLocaleString('es-ES');
      function fmtAnio(y){
        if(y === Infinity) return '∞';
        y = Math.round(y);
        if(y <= -20000) return `Hace ${miles(y)} años`;
        if(y <= 0) return `${miles(y)} a. C.`;
        if(y < 1000) return `${y} d. C.`;
        return String(y);
      }

      // ── Paradas del viaje guiado (textos comprobados; el año es el que se enseña) ──
      const PARADAS = [
        {id:62204, y:-80000, t:'En busca del fuego', txt:'Una tribu lucha por no perder el fuego.'},
        {id:42564, y:-2560, t:'Tierra de faraones', txt:'Se levanta la Gran Pirámide de Keops.'},
        {id:24973, y:-1350, t:'Sinuhé, el egipcio', txt:'Un médico en la corte del faraón Akenatón.'},
        {id:652, y:-1190, t:'Troya', txt:'Aquiles, Héctor y la guerra que contó Homero.'},
        {id:1271, y:-480, t:'300', txt:'Leónidas y sus espartanos frente al ejército persa.'},
        {id:967, y:-73, t:'Espartaco', txt:'La rebelión de esclavos que desafió a Roma.'},
        {id:8095, y:-48, t:'Cleopatra', txt:'Cleopatra, Julio César y Marco Antonio.'},
        {id:615, y:30, t:'La pasión de Cristo', txt:'Las últimas horas de Jesús de Nazaret.'},
        {id:76649, y:79, t:'Pompeya', txt:'El Vesubio entra en erupción.'},
        {id:98, y:180, t:'Gladiator', txt:'Máximo, general de Marco Aurelio, cae en desgracia.'},
        {id:26428, y:415, t:'Ágora', txt:'Hipatia, astrónoma y filósofa de Alejandría.'},
        {id:16638, y:1094, t:'El Cid', txt:'Rodrigo Díaz de Vivar y la conquista de Valencia.'},
        {id:1495, y:1187, t:'El reino de los cielos', txt:'Saladino frente a las murallas de Jerusalén.'},
        {id:197, y:1297, t:'Braveheart', txt:'William Wallace se levanta contra Inglaterra.'},
        {id:192, y:1327, t:'El nombre de la rosa', txt:'Crímenes en una abadía benedictina.'},
        {id:780, y:1431, t:'La pasión de Juana de Arco', txt:'El juicio de Juana de Arco.'},
        {id:1492, y:1492, t:'1492: La conquista del paraíso', txt:'Colón llega a América.'},
        {id:346, y:1586, t:'Los siete samuráis', txt:'Siete samuráis defienden una aldea de los bandidos.'},
        {id:3635, y:1665, t:'La joven de la perla', txt:'Vermeer y la criada que inspiró su cuadro.'},
        {id:9361, y:1757, t:'El último mohicano', txt:'Franceses y británicos se disputan Norteamérica.'},
        {id:279, y:1781, t:'Amadeus', txt:'Mozart, visto a través de los celos de Salieri.'},
        {id:82695, y:1815, t:'Los miserables', txt:'Jean Valjean sale de presidio.'},
        {id:281957, y:1823, t:'El renacido', txt:'Hugh Glass sobrevive al ataque de un oso.'},
        {id:72976, y:1865, t:'Lincoln', txt:'Lincoln y la abolición de la esclavitud.'},
        {id:597, y:1912, t:'Titanic', txt:'El Titanic se hunde en su viaje inaugural.'},
        {id:530915, y:1917, t:'1917', txt:'Dos soldados cruzan la tierra de nadie.'},
        {id:423, y:1939, t:'El pianista', txt:'Alemania invade Polonia.'},
        {id:857, y:1944, t:'Salvar al soldado Ryan', txt:'El desembarco de Normandía.'},
        {id:872585, y:1945, t:'Oppenheimer', txt:'Nace la primera bomba atómica.'},
        {id:28, y:1969, t:'Apocalypse Now', txt:'Un río hacia el corazón de la guerra de Vietnam.'},
        {id:568, y:1970, t:'Apolo 13', txt:'«Houston, tenemos un problema».'},
        {id:78, y:2019, t:'Blade Runner', txt:'Así imaginaba el año 2019 una película de 1982.'},
        {id:286217, y:2035, t:'Marte', txt:'Un astronauta, solo en el planeta rojo.'},
        {id:157336, y:2067, t:'Interstellar', txt:'Un viaje más allá de Saturno para salvar a la humanidad.'},
        {id:19995, y:2154, t:'Avatar', txt:'Pandora, una luna muy lejos de la Tierra.'},
        {id:10681, y:2805, t:'WALL·E', txt:'Un pequeño robot en una Tierra abandonada.'},
        {mundo:'galaxia', id:11, y:Infinity, t:'La guerra de las galaxias', txt:'Hace mucho tiempo, en una galaxia muy lejana…'},
      ];

      // ── Datos ──
      let D = null, cargando = null, TIERRA = null, PEL = [], POR_ID = new Map(), MUNDOS = [], HIST = null;
      function vec(lat, lon){ const f = lat*RAD, l = lon*RAD, c = Math.cos(f); return [c*Math.cos(l), c*Math.sin(l), Math.sin(f)]; }
      function hash(n){ n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; }
      function cuerpoDe(p){
        if(p.c !== 'f') return 'tierra';
        if((p.x||[]).some(n => /marte|mars|acidalia|hellas|olympus/i.test(n)) || (p.id===861 && !p.s)) return 'marte';
        if(p.a > HOY && !p.l.length) return 'espacio';
        return p.l.length ? 'tierra' : 'espacio';
      }
      function cargar(){
        return cargando || (cargando = fetch('datos/viaje.json?v=230e81db').then(r => { if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(d => {
          D = d;
          const t = d.tierra; TIERRA = new Float32Array(t.length/2*3);
          for(let i=0, j=0; i<t.length; i+=2, j+=3){ const v = vec(t[i]/10, t[i+1]/10); TIERRA[j]=v[0]; TIERRA[j+1]=v[1]; TIERRA[j+2]=v[2]; }
          // cada título tiene una clave única («105» película, «tv1891» serie); si pasa en varias épocas,
          // cada época es una aparición más en el globo que comparte la clave y la lista «viajes»
          const preparar = (q, semilla) => {
            q.v = q.l.map(l => vec(l[1], l[2]));
            q.cuerpo = cuerpoDe(q);
            if(q.cuerpo === 'marte'){ const h1 = hash(semilla), h2 = hash(semilla*7+3); q.vm = vec(-40 + 80*h1, -180 + 360*h2); }
            if(q.cuerpo === 'espacio'){ q.ang = hash(semilla)*2*PI; q.rad = .55 + .4*hash(semilla*13+1); }
            return q;
          };
          PEL = [];
          for(const p of d.pel){
            const q = preparar(Object.assign({}, p), p.id + (p.s ? 7777 : 0));
            q.u = clave(p); q.n = _norm(p.t);
            const viajes = [q];
            (p.o || []).forEach((o, i) => {
              const r = preparar(Object.assign({}, q, {a:o[0], b:o[1], c:o[2], l:o[3], e:o[4] || '', x:undefined, o:undefined, alt:true}), p.id*31 + i + 1);
              viajes.push(r);
            });
            for(const v of viajes){ v.viajes = viajes; PEL.push(v); }
            POR_ID.set(q.u, q);
          }
          MUNDOS = d.mundos;
          for(const m of MUNDOS) for(const q of m.pel) q.u = clave(q);
          // densidad por tramos de 4 píxeles para dibujar la barra
          const nb = Math.ceil(ANCHO_BARRA/4); HIST = new Float32Array(nb);
          for(const p of PEL){
            const x0 = xDeAnio(p.a), x1 = xDeAnio(p.b);
            const b0 = Math.max(0, Math.floor(x0*nb)), b1 = Math.min(nb-1, Math.floor(x1*nb));
            const w = 1/(b1-b0+1);
            for(let b=b0; b<=b1; b++) HIST[b] += w * (1 + Math.min(p.k,120)/60);
          }
          for(const m of MUNDOS){ const b = Math.floor(xDeAnio(Infinity)*nb); HIST[b] += m.pel.length*1.5; }
          return d;
        }).catch(e => { cargando = null; throw e; }));
      }
      function clave(p){ return (p.s ? 'tv' : '') + p.id; }
      const esSerie = u => String(u).startsWith('tv');
      const tmdbId = u => +String(u).replace('tv', '');
      function vistoU(vistos, u){ return vistos.has(tmdbId(u) + (esSerie(u) ? '-tv' : '-movie')); }
      function _norm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim(); }

      // ── Información de TMDB (título en español y póster), con pocas peticiones a la vez ──
      const INFO = new Map(); const cola = []; let activas = 0;
      const haySesion = () => typeof sesionActual !== 'undefined' && !!sesionActual; // la sesión es un «let» global, no está en window
      function pedirInfo(us){
        if(typeof _tmdbJson !== 'function' || !haySesion()) return;
        for(const u of us){ if(INFO.has(u)) continue; INFO.set(u, null); cola.push(u); }
        bombear();
      }
      function bombear(){
        while(activas < 4 && cola.length){
          const u = cola.shift(); activas++;
          _tmdbJson(`/${esSerie(u) ? 'tv' : 'movie'}/${tmdbId(u)}&language=es-ES`).then(d => {
            INFO.set(u, {t: d.title || d.name || '', p: d.poster_path || '', f: d.release_date || d.first_air_date || ''});
            pintarInfoCarta(u);
          }).catch(() => {}).finally(() => { activas--; bombear(); });
        }
      }
      PARADAS.forEach(P => { P.u = String(P.id); });
      const T_PARADA = new Map(PARADAS.map(P => [P.u, P.t]));
      const titulo = p => (INFO.get(p.u) && INFO.get(p.u).t) || T_PARADA.get(p.u) || p.t;

      // ── Estado ──
      const S = {
        x: xDeAnio(1944), vx: 0, objetivoX: null,
        lon: -20, lat: 30, tLon: -20, tLat: 30, manualHasta: 0,
        intro: 0, sel: null, mundo: null, solo: false,
        tour: null, ventana: [], marcas: [], firma: '', ultimoT: 0, ancho: 0, alto: 0, dpr: 1,
        arrastre: null, planetasPos: [], visitante: null,
      };
      let EL = {}, ctx = null, dctx = null, rafId = 0, montado = false;

      // ── Pantalla ──
      window.abrirViaje = async function(opts){
        opts = opts || {};
        irA('p-viaje');
        montar();
        const primera = !localStorage.getItem('cm:viajeVisto');
        EL.cargando.hidden = false;
        try { await cargar(); }
        catch(e){ EL.cargando.innerHTML = '<p>No hemos podido cargar la máquina del tiempo. Comprueba tu conexión e inténtalo de nuevo.</p><button type="button" class="vj-btn" onclick="abrirViaje()">Reintentar</button>'; return; }
        EL.cargando.hidden = true;
        EL.total.textContent = String(POR_ID.size).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
        if(opts.anio != null){ S.x = xDeAnio(opts.anio); }
        recalcular(true);
        // desde otra pantalla (el calendario de la ficción): se abre con esa película elegida
        const u = opts.u && POR_ID.has(opts.u) ? opts.u : null;
        if(u){ if(opts.anio == null){ S.x = xDeAnio(centroDe(POR_ID.get(u))); recalcular(true); } seleccionar(u, true); }
        if(opts.guiado) empezarTour();
        else if(!u && (primera || opts.intro)){ mostrarIntro(); }
        arrancar();
      };

      function montar(){
        if(montado) return; montado = true;
        const $ = id => document.getElementById(id);
        EL = { raiz:$('p-viaje'), cielo:$('vj-cielo'), dial:$('vj-dial'), anio:$('vj-anio'), era:$('vj-era'), cuenta:$('vj-cuenta'),
               cartas:$('vj-cartas'), intro:$('vj-intro'), guia:$('vj-guia'), buscar:$('vj-buscar'), q:$('vj-q'), res:$('vj-res'),
               cargando:$('vj-cargando'), total:$('vj-total'), solo:$('vj-solo'), aviso:$('vj-aviso'), otras:$('vj-otras') };
        ctx = EL.cielo.getContext('2d'); dctx = EL.dial.getContext('2d');
        new ResizeObserver(medir).observe(EL.raiz);
        new MutationObserver(() => { if(EL.raiz.classList.contains('activa')) arrancar(); }).observe(EL.raiz, {attributes:true, attributeFilter:['class']});
        document.addEventListener('visibilitychange', () => { if(!document.hidden) arrancar(); });
        eventosDial(); eventosCielo();
        EL.cartas.addEventListener('click', e => {
          const b = e.target.closest('.vj-carta'); if(!b) return;
          const u = b.dataset.id;
          if(u === 'visitante' && S.visitante){ abrirFicha(S.visitante); return; }
          const p = POR_ID.get(u) || mundoTitulo(u) || {u, id: tmdbId(u), s: esSerie(u) ? 1 : 0, t: b.dataset.t};
          if(S.sel === u){ abrirFicha(p); return; }
          seleccionar(u, true);
        });
        EL.raiz.addEventListener('keydown', e => {
          if(e.target.closest('input')) return;
          if(e.key==='ArrowRight'){ S.vx = 0; irAX(S.x + 40/ANCHO_BARRA); e.preventDefault(); }
          else if(e.key==='ArrowLeft'){ S.vx = 0; irAX(S.x - 40/ANCHO_BARRA); e.preventDefault(); }
          else if(e.key==='Escape' && S.tour) pararTour();
        });
        EL.q.addEventListener('input', buscarPintar);
        EL.otras.addEventListener('click', e => {
          const b = e.target.closest('button[data-a]'); if(!b) return;
          const u = S.sel; irAX(xDeAnio(+b.dataset.a), () => seleccionar(u, true));
        });
        EL.q.addEventListener('keydown', e => { if(e.key==='Enter'){ const b = EL.res.querySelector('button'); if(b) b.click(); } if(e.key==='Escape') viajeCerrarBuscar(); });
        EL.res.addEventListener('click', e => {
          const b = e.target.closest('button'); if(!b) return;
          viajeCerrarBuscar();
          if(b.dataset.anio){ irAX(xDeAnio(+b.dataset.anio)); return; }
          if(b.dataset.fuera){ visitar(JSON.parse(b.dataset.fuera)); return; }
          const u = b.dataset.id;
          const mt = mundoTitulo(u);
          if(mt && !POR_ID.get(u)){ irAX(xDeAnio(Infinity), () => { S.mundo = mt.mundo; seleccionar(u, false); }); return; }
          const p = POR_ID.get(u); if(!p) return;
          irAEpoca(p);
        });
        medir();
      }

      function medir(){
        const r = EL.raiz.getBoundingClientRect();
        S.dpr = Math.min(window.devicePixelRatio || 1, 2);
        S.ancho = r.width; S.alto = r.height;
        for(const c of [EL.cielo, EL.dial]){
          const b = c.getBoundingClientRect();
          c.width = Math.max(1, Math.round(b.width*S.dpr)); c.height = Math.max(1, Math.round(b.height*S.dpr));
        }
        estrellas = null;
      }

      function arrancar(){
        if(rafId || !EL.raiz || !EL.raiz.classList.contains('activa') || document.hidden) return;
        S.ultimoT = performance.now();
        rafId = requestAnimationFrame(bucle);
      }
      function bucle(t){
        rafId = 0;
        if(!EL.raiz.classList.contains('activa') || document.hidden){ if(S.tour) S.tour.pausa = true; return; }
        const real = (t - S.ultimoT)/1000, dt = Math.min(.05, real); S.ultimoT = t;
        paso(dt, t, Math.min(.25, real));
        dibujarCielo(t);
        dibujarDial();
        rafId = requestAnimationFrame(bucle);
      }

      // ── Lógica de cada fotograma ──
      function paso(dt, t, dtReal){
        if(S.intro < 1) S.intro = Math.min(1, S.intro + dt/(reduceMov ? .01 : 1.8));
        if(S.tour) pasoTour(dtReal);
        else if(S.objetivoX != null){
          const d = S.objetivoX - S.x; S.x += d*Math.min(1, dt*5.5);
          if(Math.abs(d) < .00003){ S.x = S.objetivoX; S.objetivoX = null; if(S._alLlegar){ const f = S._alLlegar; S._alLlegar = null; f(); } }
        } else if(!S.arrastre && Math.abs(S.vx) > 1e-7){
          S.x += S.vx*dt; S.vx *= Math.pow(.06, dt);
          if(Math.abs(S.vx) < .00002) S.vx = 0;
        }
        S.x = Math.max(0, Math.min(.999, S.x));
        recalcular(false);
        // el globo sigue a las películas de la época salvo si lo acabas de girar con el dedo
        if(t > S.manualHasta){
          let dl = ((S.tLon - S.lon + 540) % 360) - 180;
          const k = Math.min(1, dt*(S.tour ? 3.2 : 2.4));
          S.lon += dl*k; S.lat += (S.tLat - S.lat)*k;
          if(!S.marcas.length && !reduceMov) S.tLon += dt*4;
        }
      }

      function recalcular(forzar){
        const y = anioDeX(S.x);
        // el año se redondea según lo comprimida que esté la barra en ese tramo; en una parada del viaje guiado, el año exacto
        const P = S.tour && S.tour.fase === 'parada' ? PARADAS[S.tour.i] : null;
        const txt = P ? fmtAnio(P.y) : fmtAnio(redondeo(y));
        if(EL.anio.textContent !== txt){ EL.anio.textContent = txt; EL.anio.classList.toggle('largo', txt.length > 8); }
        const firmaX = Math.round(S.x*ANCHO_BARRA/2) + (S.solo?'s':'') + (S.mundo||'');
        if(!forzar && firmaX === S._firmaX) return;
        S._firmaX = firmaX;
        const era = eraDe(y); if(EL.era.textContent !== era) EL.era.textContent = era;
        EL.raiz.classList.toggle('vj-futuro', y > HOY && y !== Infinity);
        EL.raiz.classList.toggle('vj-mundos', y === Infinity);
        if(y === Infinity){ S.marcas = []; S.ventana = []; if(!S.mundo) S.mundo = 'galaxia'; pintarMundosCartas(); return; }
        S.mundo = null;
        const vistos = window.idsVistosSet || new Set();
        const mitad = 34/ANCHO_BARRA, y0 = anioDeX(Math.max(0, S.x - mitad)), y1 = anioDeX(Math.min(X_MUNDOS-1e-6, S.x + mitad));
        const ancho = Math.max(1, y1 - y0);
        const ven = [];
        const mejor = new Map();
        for(const p of PEL){
          if(p.b < y0 || p.a > y1) continue;
          const visto = vistoU(vistos, p.u);
          if(S.solo && !visto) continue;
          const span = p.b - p.a;
          // épocas muy vagas («siglo XX»): solo cuando la aguja está en el centro de su periodo
          if(span > Math.max(60, ancho*4) && Math.abs((p.a+p.b)/2 - y) > Math.max(ancho, span*.06)) continue;
          const dentro = (p.a <= y && p.b >= y) ? 1 : .55;
          const s = (20 + Math.min(p.k, 150)) * dentro / (1 + span/Math.max(6, ancho*1.5));
          // si un título pasa en dos épocas cercanas, solo cuenta la que mejor encaja
          const ya = mejor.get(p.u); if(ya && ya.s >= s) continue;
          const m = {p, s, visto}; if(ya) ven[ven.indexOf(ya)] = m; else ven.push(m); mejor.set(p.u, m);
        }
        ven.sort((a,b) => b.s - a.s);
        S.ventana = ven;
        S.marcas = ven.slice(0, 70);
        EL.cuenta.textContent = ven.length ? cuentaTxt(ven) : (S.solo ? 'Ninguna que hayas visto' : 'Ninguna película aquí');
        // a dónde mira el globo: media de las más importantes
        let sx=0, sy=0, sz=0;
        for(const m of S.marcas.slice(0, 8)){
          const v = m.p.cuerpo==='tierra' ? m.p.v[0] : null; if(!v) continue;
          sx += v[0]*m.s; sy += v[1]*m.s; sz += v[2]*m.s;
        }
        if(!S.tour && (sx||sy||sz)){
          const n = Math.hypot(sx,sy,sz); S.tLat = Math.max(-35, Math.min(58, Math.asin(sz/n)/RAD - 6)); S.tLon = Math.atan2(sy, sx)/RAD;
        }
        pintarCartas();
      }

      // ── Tarjetas de películas ──
      function pintarCartas(){
        const top = S.ventana.slice(0, 24);
        const vis = visitanteAqui();
        const firma = top.map(m => m.p.u).join(',') + '|' + S.sel + '|' + (vis ? 'v' : '');
        if(firma === S.firma) return; S.firma = firma;
        EL.cartas.innerHTML = (vis ? visitanteHtml() : '') + (top.map(m => cartaHtml(m.p, m.visto)).join('') || (vis ? '' : `<p class="vj-vacio">${S.solo ? 'No has visto ninguna película de esta época todavía.' : 'Sigue moviendo la barra: aquí no pasa ninguna película.'}</p>`));
        pedirInfo(top.slice(0, 14).map(m => m.p.u));
        pintarOtras();
      }
      function lugarCorto(p){
        if(p.cuerpo === 'marte') return 'Marte';
        if(p.cuerpo === 'espacio') return (p.x && p.x[0]) ? p.x[0] : 'El espacio';
        return p.l[0] ? p.l[0][0] : '';
      }
      function anioCorto(p){
        const a = Math.round(p.a), b = Math.round(p.b);
        if(a === b) return fmtAnio(a);
        if(b <= 0) return a <= -20000 ? fmtAnio(a) : `${miles(a)}–${miles(b)} a. C.`;
        if(a > 0 && b < 1000) return `${a}–${b} d. C.`;
        if(a <= 0) return `${miles(a)} a. C.–${b} d. C.`;
        return `${a}–${b}`;
      }
      function cartaHtml(p, visto){
        const i = INFO.get(p.u), img = i && i.p ? ` style="background-image:url(https://image.tmdb.org/t/p/w185${i.p})"` : '';
        const fi = p.c==='f' && p.a <= HOY ? `<span class="vj-carta-fi">Futuro imaginado en ${p.y}</span>` : '';
        const n = p.viajes && p.viajes.length > 1 ? p.viajes.length : 0;
        const marcas = (p.s ? '<span class="vj-carta-serie">Serie</span>' : '') + (n ? `<span class="vj-carta-epocas">${n} épocas</span>` : '');
        return `<button type="button" class="vj-carta${S.sel===p.u?' sel':''}${visto?' vista':''}${p.c==='f'?' fut':''}" data-id="${p.u}" data-t="${_esc(p.t)}">
          <span class="vj-carta-img"${img}>${img?'':`<b>${_esc(titulo(p))}</b>`}${visto?'<i class="vj-check" aria-label="Vista"></i>':''}${fi}${marcas ? `<span class="vj-carta-marcas">${marcas}</span>` : ''}</span>
          <span class="vj-carta-t">${_esc(titulo(p))}</span>
          <span class="vj-carta-s">${_esc(anioCorto(p))}${lugarCorto(p)?' · '+_esc(lugarCorto(p)):''}</span>
          ${S.sel===p.u?'<span class="vj-carta-abrir">Abrir ficha ›</span>':''}
        </button>`;
      }
      function pintarInfoCarta(u){
        const b = EL.cartas && EL.cartas.querySelector(`.vj-carta[data-id="${u}"]`);
        if(b && (S.mundo || anioDeX(S.x) === Infinity)){ S.firma = ''; pintarMundosCartas(); }
        else if(b){
          // la tarjeta muestra la época que está a la vista, no siempre la principal
          const m = S.ventana.find(m => m.p.u === u), p = m ? m.p : POR_ID.get(u);
          if(p){ const tmp = document.createElement('div'); tmp.innerHTML = cartaHtml(p, b.classList.contains('vista')); b.replaceWith(tmp.firstElementChild); }
        }
        if(S.tour && S.tour.paradaId === u) pintarGuia();
      }
      function pintarMundosCartas(){
        const m = MUNDOS.find(x => x.id === S.mundo);
        const firma = 'mundos|' + (S.mundo||'') + '|' + S.sel;
        EL.cuenta.textContent = m ? `${m.n} · ${cuentaTxt(m.pel.map(q => ({p:q})))}` : 'Toca un mundo';
        if(firma === S.firma) return; S.firma = firma;
        if(!m){ EL.cartas.innerHTML = `<p class="vj-vacio">Fuera de la historia: ${MUNDOS.length} mundos que solo existen en el cine. Toca uno.</p>`; return; }
        const vistos = window.idsVistosSet || new Set();
        EL.cartas.innerHTML = m.pel.map(q => {
          const i = INFO.get(q.u), img = i && i.p ? ` style="background-image:url(https://image.tmdb.org/t/p/w185${i.p})"` : '';
          const visto = vistoU(vistos, q.u);
          return `<button type="button" class="vj-carta${S.sel===q.u?' sel':''}${visto?' vista':''}" data-id="${q.u}" data-t="${_esc(q.t)}">
            <span class="vj-carta-img"${img}>${img?'':`<b>${_esc((i&&i.t)||q.t)}</b>`}${visto?'<i class="vj-check" aria-label="Vista"></i>':''}${q.s?'<span class="vj-carta-marcas"><span class="vj-carta-serie">Serie</span></span>':''}</span>
            <span class="vj-carta-t">${_esc((i&&i.t)||q.t)}</span><span class="vj-carta-s">${_esc(m.n)}</span>
            ${S.sel===q.u?'<span class="vj-carta-abrir">Abrir ficha ›</span>':''}</button>`;
        }).join('');
        pedirInfo(m.pel.map(q => q.u));
        pintarOtras();
      }
      function seleccionar(u, centrar){
        S.sel = u; S.firma = '';
        const enVista = S.ventana.find(m => m.p.u === u), p = enVista ? enVista.p : POR_ID.get(u);
        if(p && centrar && p.cuerpo === 'tierra' && p.v[0]){ const v = p.v[0]; S.tLat = Math.max(-35, Math.min(58, Math.asin(v[2])/RAD - 4)); S.tLon = Math.atan2(v[1], v[0])/RAD; S.manualHasta = 0; }
        if(S.mundo || anioDeX(S.x) === Infinity) pintarMundosCartas(); else pintarCartas();
        const b = EL.cartas.querySelector('.vj-carta.sel');
        if(b) b.scrollIntoView({behavior: reduceMov ? 'auto' : 'smooth', inline:'center', block:'nearest'});
      }
      function abrirFicha(p){
        const u = p.u || clave(p), i = INFO.get(u) || {};
        if(S.tour) pararTour();
        const t = i.t || p.t, f = i.f || (p.y ? p.y+'-01-01' : '');
        if(esSerie(u)) abrirDetalle({id:tmdbId(u), _tipo:'tv', name:t, title:t, poster_path:i.p || p.poster || '', first_air_date:f, release_date:f});
        else abrirDetalle({id:tmdbId(u), _tipo:'movie', title:t, poster_path:i.p || p.poster || '', release_date:f});
      }
      // películas y series que viven en un mundo imaginario (no tienen año)
      function mundoTitulo(u){
        for(const m of MUNDOS){ const q = m.pel.find(q => q.u === u); if(q) return Object.assign({mundo: m.id}, q); }
        return null;
      }
      function centroDe(p){ return p.a === p.b ? p.a : Math.max(p.a, Math.min(p.b, (p.a+p.b)/2)); }
      function irAEpoca(p){ irAX(xDeAnio(centroDe(p)), () => seleccionar(p.u, true)); }
      function cuentaTxt(lista){
        const ns = lista.filter(m => m.p.s).length, np = lista.length - ns;
        const a = np ? `${np} ${np===1?'película':'películas'}` : '', b = ns ? `${ns} ${ns===1?'serie':'series'}` : '';
        return a && b ? `${a} · ${b}` : (a || b);
      }
      // Botones «También en…» para los títulos que pasan en varias épocas
      function pintarOtras(){
        const el = EL.otras; if(!el) return;
        const p = S.sel && POR_ID.get(S.sel);
        if(!p || !p.viajes || p.viajes.length < 2 || S.tour){ el.hidden = true; el.innerHTML = ''; return; }
        const y = anioDeX(S.x);
        const aqui = S.ventana.find(m => m.p.u === p.u);
        const otras = p.viajes.filter(v => !aqui || v !== aqui.p).sort((a,b) => a.a - b.a);
        el.innerHTML = `<span>${_esc(titulo(p))} también pasa en</span>` + otras.map(v => `<button type="button" data-a="${centroDe(v)}">${_esc(anioCorto(v))}</button>`).join('');
        el.hidden = false;
      }
      // Un título que no está en la máquina (casi siempre porque pasa en su propio presente): se viaja a su año de estreno
      function visitar(f){
        S.visitante = f; S.firma = '';
        irAX(xDeAnio(Math.max(-80000, Math.min(HOY, f.y))), () => { S.firma = ''; recalcular(true); });
        aviso(`«${f.t}» no está en la máquina del tiempo. Te llevo a ${f.y}, el año en que se estrenó.`);
      }
      function visitanteAqui(){
        const v = S.visitante; if(!v) return false;
        return Math.abs(anioDeX(S.x) - v.y) <= Math.max(1, (anioDeX(Math.min(X_MUNDOS-1e-6, S.x + 34/ANCHO_BARRA)) - anioDeX(Math.max(0, S.x - 34/ANCHO_BARRA)))/2);
      }
      function visitanteHtml(){
        const v = S.visitante, img = v.poster ? ` style="background-image:url(https://image.tmdb.org/t/p/w185${v.poster})"` : '';
        return `<button type="button" class="vj-carta visitante" data-id="visitante" data-t="${_esc(v.t)}">
          <span class="vj-carta-img"${img}>${img?'':`<b>${_esc(v.t)}</b>`}<span class="vj-carta-fi">Año de estreno</span></span>
          <span class="vj-carta-t">${_esc(v.t)}</span><span class="vj-carta-s">${v.y} · ${v.s ? 'Serie' : 'Película'}</span>
          <span class="vj-carta-abrir">Abrir ficha ›</span></button>`;
      }
      function irAX(x, alLlegar){ S.vx = 0; S.objetivoX = Math.max(0, Math.min(.999, x)); S._alLlegar = alLlegar || null; }

      // ── Dibujo del cielo: estrellas, globo, Marte, espacio y mundos ──
      let estrellas = null;
      const SPR = {};
      function sprite(col){
        if(SPR[col]) return SPR[col];
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const g = c.getContext('2d'), gr = g.createRadialGradient(32,32,0,32,32,32);
        gr.addColorStop(0, col); gr.addColorStop(.18, col); gr.addColorStop(.42, col.replace(/[\d.]+\)$/, '.28)')); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
        g.fillStyle = gr; g.fillRect(0,0,64,64);
        return (SPR[col] = c);
      }
      const COL = { pasado:'rgba(255,190,92,1)', visto:'rgba(255,226,120,1)', futuro:'rgba(110,228,255,1)', marte:'rgba(255,128,90,1)' };

      function geometria(){
        const W = EL.cielo.width, H = EL.cielo.height, d = S.dpr;
        const y = anioDeX(S.x);
        // f: cuánto se ha alejado la cámara al pasar de hoy (0 hoy, 1 nueve años después); g: cuánto en los mundos imaginarios
        const f = y === Infinity ? 1 : easeIO(Math.max(0, Math.min(1, (y - HOY)/9)));
        const g = Math.max(0, Math.min(1, (S.x - (X_MUNDOS - .012))/.012));
        const sup = EL.raiz.querySelector('.vj-cab').getBoundingClientRect().bottom * d;
        const inf = (EL.raiz.querySelector('.vj-abajo').getBoundingClientRect().top) * d;
        const zonaH = Math.max(120*d, inf - sup), cy0 = sup + zonaH*.5;
        const base = Math.min(W*.47, zonaH*.47);
        const intro = reduceMov ? 1 : easeOut(S.intro);
        const R = base * (.25 + .75*intro) * (1 - .5*f) * (1 - .85*g);
        const cx = W/2 - f*W*.2*(1-g) - g*W*.35, cy = cy0 + f*zonaH*.08 - g*zonaH*.3;
        return {W, H, d, y, f, g, R, cx, cy, cy0, base, zonaH, sup, inf};
      }
      const easeOut = t => 1 - Math.pow(1 - t, 3);
      const easeIO = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3)/2;

      function proyector(G){
        const cl = Math.cos(S.lon*RAD), sl = Math.sin(S.lon*RAD), cf = Math.cos(S.lat*RAD), sf = Math.sin(S.lat*RAD);
        return (v, alt) => {
          const x1 = v[0]*cl + v[1]*sl, y1 = -v[0]*sl + v[1]*cl, z = v[2];
          const x2 = x1*cf + z*sf, z2 = -x1*sf + z*cf, h = alt || 1;
          return [G.cx + G.R*y1*h, G.cy - G.R*z2*h, x2];
        };
      }

      function dibujarCielo(t){
        const G = geometria(), {W, H, d} = G;
        ctx.setTransform(1,0,0,1,0,0);
        ctx.clearRect(0,0,W,H);
        // estrellas con un leve paralaje al girar
        if(!estrellas){ estrellas = []; for(let i=0;i<240;i++) estrellas.push([hash(i*3+1), hash(i*7+2), .4 + 1.3*hash(i*11+5)**3, hash(i*5+9)*6.28]); }
        const par = S.lon*.6*d;
        for(const s of estrellas){
          const a = .25 + .55*(.5 + .5*Math.sin(t/1400 + s[3]));
          ctx.fillStyle = `rgba(220,230,255,${a*(.5+.5*s[2]/1.7)})`;
          const sx = ((s[0]*W - par) % W + W) % W;
          ctx.fillRect(sx, s[1]*H, s[2]*d, s[2]*d);
        }
        if(G.g < 1) dibujarTierra(G, t);
        if(G.f > .02 && G.g < 1) dibujarFuturo(G, t);
        if(G.g > .02) dibujarMundos(G, t);
      }

      function dibujarTierra(G, t){
        const {R, cx, cy, d} = G, alpha = 1 - G.g;
        if(R < 2) return;
        ctx.globalAlpha = alpha;
        // atmósfera
        const at = ctx.createRadialGradient(cx, cy, R*.92, cx, cy, R*1.32);
        at.addColorStop(0, 'rgba(80,150,255,.28)'); at.addColorStop(.35, 'rgba(80,150,255,.10)'); at.addColorStop(1, 'rgba(80,150,255,0)');
        ctx.fillStyle = at; ctx.beginPath(); ctx.arc(cx, cy, R*1.32, 0, 2*PI); ctx.fill();
        // esfera
        const es = ctx.createRadialGradient(cx - R*.4, cy - R*.45, R*.05, cx, cy, R);
        es.addColorStop(0, '#1b2b4d'); es.addColorStop(.7, '#0a1226'); es.addColorStop(1, '#050913');
        ctx.fillStyle = es; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2*PI); ctx.fill();
        // tierra en puntos, más brillante de cara al espectador
        const pr = proyector(G), cl = Math.cos(S.lon*RAD), sl = Math.sin(S.lon*RAD), cf = Math.cos(S.lat*RAD), sf = Math.sin(S.lat*RAD);
        const cubos = [[],[],[],[]], T = TIERRA;
        for(let j=0; j<T.length; j+=3){
          const x1 = T[j]*cl + T[j+1]*sl, y1 = -T[j]*sl + T[j+1]*cl, z = T[j+2];
          const x2 = x1*cf + z*sf; if(x2 <= .02) continue;
          const z2 = -x1*sf + z*cf;
          const k = x2 > .75 ? 3 : x2 > .5 ? 2 : x2 > .25 ? 1 : 0;
          cubos[k].push(cx + R*y1, cy - R*z2);
        }
        const tam = Math.max(.8, R/190) * d * .95;
        const tonos = ['rgba(120,160,230,.22)','rgba(140,180,240,.38)','rgba(165,200,250,.55)','rgba(190,215,255,.72)'];
        for(let k=0;k<4;k++){
          ctx.fillStyle = tonos[k]; const c = cubos[k], s = tam*(.75 + k*.12);
          for(let i=0;i<c.length;i+=2) ctx.fillRect(c[i]-s/2, c[i+1]-s/2, s, s);
        }
        // luz del borde
        const bo = ctx.createRadialGradient(cx, cy, R*.82, cx, cy, R);
        bo.addColorStop(0, 'rgba(120,180,255,0)'); bo.addColorStop(1, 'rgba(120,180,255,.22)');
        ctx.fillStyle = bo; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2*PI); ctx.fill();
        // todas las películas como luces lejanas
        ctx.globalCompositeOperation = 'lighter';
        if(G.f < .6){
          ctx.fillStyle = `rgba(255,190,100,${.20*(1-G.f)})`;
          const s = Math.max(1, R/260)*d;
          for(const p of PEL){ if(p.cuerpo!=='tierra') continue; for(const v of p.v){ const q = pr(v); if(q[2] > .05) ctx.fillRect(q[0]-s/2, q[1]-s/2, s, s); } }
        }
        // las de esta época
        const etiquetas = [];
        const pulso = .5 + .5*Math.sin(t/260);
        S.marcas.forEach((m, i) => {
          const p = m.p; if(p.cuerpo !== 'tierra') return;
          const col = m.visto ? COL.visto : p.c==='f' ? COL.futuro : COL.pasado;
          const imp = Math.min(1, m.s/120), sel = S.sel === p.u;
          p.v.forEach((v, j) => {
            const q = pr(v); if(q[2] <= 0) return;
            const tam = (sel ? 30 + 10*pulso : 12 + 16*imp) * d * Math.min(1, R/(G.base*.8)) * (j ? .7 : 1);
            ctx.globalAlpha = alpha * (.45 + .55*q[2]);
            ctx.drawImage(sprite(col), q[0]-tam/2, q[1]-tam/2, tam, tam);
            if(j===0 && (i < 4 || sel)) etiquetas.push({x:q[0], y:q[1], p, sel, z:q[2]});
            if(j===0) m._xy = q; 
          });
        });
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = alpha;
        // arco del viaje guiado
        if(S.tour && S.tour.arco) dibujarArco(pr, G, S.tour.arco);
        // anillo y etiquetas
        const seleccion = etiquetas.find(e => e.sel);
        if(seleccion){
          ctx.strokeStyle = `rgba(255,236,170,${.9 - .6*pulso})`; ctx.lineWidth = 1.5*d;
          ctx.beginPath(); ctx.arc(seleccion.x, seleccion.y, (14 + 16*pulso)*d, 0, 2*PI); ctx.stroke();
        }
        if(G.f < .5) dibujarEtiquetas(etiquetas, G);
        ctx.globalAlpha = 1;
      }

      function dibujarEtiquetas(et, G){
        const d = G.d, puestas = [];
        ctx.font = `600 ${12*d}px system-ui, -apple-system, "Segoe UI", sans-serif`;
        ctx.textBaseline = 'middle';
        et.sort((a,b) => (b.sel?1:0) - (a.sel?1:0));
        for(const e of et){
          if(e.z < .25) continue;
          const txt = titulo(e.p), w = ctx.measureText(txt).width + 14*d, h = 22*d;
          const izq = e.x > G.cx + G.R*.25;
          let x = izq ? e.x - 14*d - w : e.x + 14*d, y = e.y - h/2;
          const Wc = EL.cielo.width;
          if(x + w > Wc - 6*d) x = e.x - 14*d - w;
          if(x < 6*d) x = Math.min(Wc - 6*d - w, e.x + 14*d);
          if(x < 6*d) continue;
          if(puestas.some(r => x < r[0]+r[2] && x+w > r[0] && y < r[1]+r[3] && y+h > r[1])) continue;
          puestas.push([x,y,w,h]);
          ctx.fillStyle = e.sel ? 'rgba(255,224,140,.95)' : 'rgba(8,12,24,.72)';
          rr(ctx, x, y, w, h, h/2); ctx.fill();
          ctx.fillStyle = e.sel ? '#1a1306' : 'rgba(240,244,255,.95)';
          ctx.fillText(txt, x + 7*d, y + h/2 + .5*d);
        }
      }
      function rr(c, x, y, w, h, r){ c.beginPath(); c.moveTo(x+r, y); c.arcTo(x+w, y, x+w, y+h, r); c.arcTo(x+w, y+h, x, y+h, r); c.arcTo(x, y+h, x, y, r); c.arcTo(x, y, x+w, y, r); c.closePath(); }

      function slerp(a, b, t){
        const dot = Math.max(-1, Math.min(1, a[0]*b[0]+a[1]*b[1]+a[2]*b[2])), om = Math.acos(dot);
        if(om < 1e-4) return a.slice();
        const s = Math.sin(om), k1 = Math.sin((1-t)*om)/s, k2 = Math.sin(t*om)/s;
        return [a[0]*k1+b[0]*k2, a[1]*k1+b[1]*k2, a[2]*k1+b[2]*k2];
      }
      function dibujarArco(pr, G, arco){
        const {a, b, prog} = arco; if(!a || !b) return;
        const dot = a[0]*b[0]+a[1]*b[1]+a[2]*b[2], alto = .08 + .25*Math.acos(Math.max(-1,Math.min(1,dot)))/PI;
        const n = 48, fin = Math.max(.001, Math.min(1, prog));
        ctx.lineWidth = 2*G.d; ctx.lineCap = 'round';
        let prev = null;
        for(let i=0;i<=n;i++){
          const tt = i/n*fin, v = slerp(a, b, tt), h = 1 + alto*Math.sin(PI*tt), q = pr(v, h);
          const vis = q[2] > 0 || Math.hypot(q[0]-G.cx, q[1]-G.cy) > G.R;
          if(prev && vis && prev[3]){
            const a = .25 + .7*(i/n);
            ctx.lineWidth = 7*G.d; ctx.strokeStyle = `rgba(255,190,90,${a*.18})`;
            ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
            ctx.lineWidth = 2*G.d; ctx.strokeStyle = `rgba(255,224,160,${a})`;
            ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
          }
          prev = [q[0], q[1], q[2], vis];
        }
        if(prev && prev[3] && fin < 1){ ctx.globalCompositeOperation = 'lighter'; const s = 18*G.d; ctx.drawImage(sprite(COL.visto), prev[0]-s/2, prev[1]-s/2, s, s); ctx.globalCompositeOperation = 'source-over'; }
      }

      function esfera(c, x, y, r, claro, oscuro, brillo){
        const g = c.createRadialGradient(x - r*.4, y - r*.45, r*.05, x, y, r);
        g.addColorStop(0, claro); g.addColorStop(.75, oscuro); g.addColorStop(1, '#05060a');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 2*PI); c.fill();
        if(brillo){ const h = c.createRadialGradient(x, y, r*.9, x, y, r*1.35); h.addColorStop(0, brillo); h.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = h; c.beginPath(); c.arc(x, y, r*1.35, 0, 2*PI); c.fill(); }
      }

      function dibujarFuturo(G, t){
        const {W, d, f} = G, a = Math.min(1, f*1.6) * (1 - G.g);
        ctx.globalAlpha = a;
        // Luna junto a la Tierra y Marte a la derecha
        const mx = G.cx - G.R*1.05, my = G.cy - G.R*1.1, mr = Math.max(3, G.R*.2);
        esfera(ctx, mx, my, mr, '#d9d9df', '#5c5f69');
        const Mx = W*.74, My = G.cy0 - G.zonaH*.16, Mr = G.base*.36;
        esfera(ctx, Mx, My, Mr, '#ffab7a', '#8a3218', 'rgba(255,120,70,.25)');
        // manchas oscuras de Marte, girando despacio
        const rot = t/9000;
        ctx.fillStyle = 'rgba(90,25,10,.35)';
        for(let i=0;i<9;i++){
          const lo = hash(i*17+3)*2*PI + rot, la = (hash(i*31+7)-.5)*1.6, cx = Math.sin(lo)*Math.cos(la);
          if(Math.cos(lo) < 0) continue;
          ctx.beginPath(); ctx.ellipse(Mx + Mr*cx, My - Mr*Math.sin(la), Mr*(.12 + .1*hash(i)), Mr*.07, 0, 0, 2*PI); ctx.fill();
        }
        ctx.font = `600 ${11*d}px system-ui, -apple-system, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillStyle = 'rgba(255,190,160,.75)'; ctx.fillText('MARTE', Mx, My + Mr + 8*d);
        ctx.textAlign = 'start';
        // películas en Marte y en el espacio
        ctx.globalCompositeOperation = 'lighter';
        const pulso = .5 + .5*Math.sin(t/260), et = [];
        S.marcas.forEach((m, i) => {
          const p = m.p, sel = S.sel === p.u; let x, y;
          if(p.cuerpo === 'marte'){
            const lo = Math.atan2(p.vm[1], p.vm[0]) + rot, la = Math.asin(p.vm[2]);
            x = Mx + Mr*Math.sin(lo)*Math.cos(la); y = My - Mr*Math.sin(la);
            if(Math.cos(lo) < -.2) { x = Mx + Mr*.6*Math.sin(lo); }
          } else if(p.cuerpo === 'espacio'){
            x = W*(.12 + .76*((p.ang/(2*PI) + t/240000) % 1)); y = G.sup + G.zonaH*(.06 + .16*p.rad) + Math.sin(t/2000 + p.ang)*3*d;
          } else return;
          const tam = (sel ? 30 + 10*pulso : 14 + 12*Math.min(1, m.s/120)) * d;
          ctx.drawImage(sprite(p.cuerpo==='marte' ? COL.marte : (m.visto ? COL.visto : COL.futuro)), x-tam/2, y-tam/2, tam, tam);
          m._xy = [x, y, 1];
          if(i < 5 || sel) et.push({x, y, p, sel, z:1});
        });
        ctx.globalCompositeOperation = 'source-over';
        if(f > .45) dibujarEtiquetas(et, Object.assign({}, G, {cx: W*.5, R: W*.1}));
        ctx.globalAlpha = 1;
      }

      const ASPECTO = {
        galaxia: null,
        arrakis: ['#f3c98a', '#8a5221', 'rgba(240,170,90,.25)'],
        'tierra-media': ['#a9d69a', '#2e5a3a', 'rgba(140,210,140,.22)'],
        narnia: ['#ffffff', '#7d98b8', 'rgba(200,225,255,.3)'],
        oz: ['#9ff0bd', '#167a4a', 'rgba(90,230,150,.28)'],
        maravillas: ['#f1c3ff', '#6d2f8f', 'rgba(220,140,255,.28)'],
        'nunca-jamas': ['#ffd29a', '#a8521e', 'rgba(255,190,120,.28)'],
      };
      function dibujarMundos(G, t){
        const {W, d} = G, a = G.g, zonaTop = G.sup, zonaH = G.zonaH;
        ctx.globalAlpha = a;
        const pos = [];
        const radio = Math.min(W*.075, zonaH*.08);
        // la galaxia arriba, sola; los demás mundos en dos filas de tres
        MUNDOS.forEach((m, i) => {
          let x, y;
          if(i === 0){ x = W*.5; y = zonaTop + zonaH*.2; }
          else { const fila = i <= 3 ? 0 : 1, k = (i - 1) % 3; x = W*(.2 + .3*k); y = zonaTop + zonaH*(fila ? .8 : .52); }
          x += Math.sin(t/3000 + i)*4*d; y += Math.cos(t/2600 + i*1.7)*5*d;
          const sel = m.id === S.mundo, r = radio * (sel ? 1.2 : 1) * (m.id === 'galaxia' ? 1.9 : 1);
          if(m.id === 'galaxia') dibujarGalaxia(x, y, r, t);
          else { const c = ASPECTO[m.id] || ['#ddd','#444']; esfera(ctx, x, y, r, c[0], c[1], c[2]); if(m.id==='arrakis'){ ctx.strokeStyle='rgba(255,220,170,.35)'; ctx.lineWidth=1.2*d; ctx.beginPath(); ctx.ellipse(x, y, r*1.7, r*.32, -.3, 0, 2*PI); ctx.stroke(); } }
          if(sel){ ctx.strokeStyle = 'rgba(255,236,170,.85)'; ctx.lineWidth = 1.5*d; ctx.beginPath(); ctx.arc(x, y, r*(m.id==='galaxia' ? 1.1 : 1.45), 0, 2*PI); ctx.stroke(); }
          const yt = y + r*(m.id==='galaxia' ? .95 : 1.5) + 4*d;
          ctx.font = `700 ${12.5*d}px system-ui, -apple-system, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
          ctx.fillStyle = sel ? '#ffe3a3' : 'rgba(245,240,230,.95)'; ctx.fillText(m.n, x, yt);
          if(sel || m.id === 'galaxia'){ ctx.font = `400 ${11*d}px system-ui, -apple-system, sans-serif`; ctx.fillStyle = 'rgba(220,215,205,.65)'; ctx.fillText(m.s, x, yt + 17*d); }
          pos.push({id:m.id, x, y, r: r*(m.id==='galaxia' ? 1.2 : 1.7)});
        });
        ctx.textAlign = 'start';
        S.planetasPos = pos;
        ctx.globalAlpha = 1;
      }
      function dibujarGalaxia(x, y, r, t){
        ctx.globalCompositeOperation = 'lighter';
        const rot = t/7000;
        for(let i=0;i<420;i++){
          const brazo = i%2, u = hash(i*13+5), ang = u*4.6 + brazo*PI + rot, rad = r*1.25*Math.pow(u, .75);
          const jx = (hash(i*7)-.5)*r*.28, jy = (hash(i*3)-.5)*r*.28;
          const px = x + Math.cos(ang)*rad + jx, py = y + Math.sin(ang)*rad*.55 + jy;
          ctx.fillStyle = `rgba(${200+55*u|0},${210+30*u|0},255,${.35 + .5*(1-u)})`;
          const s = (1.2 + 1.4*(1-u)) * S.dpr; ctx.fillRect(px, py, s, s);
        }
        const c = ctx.createRadialGradient(x, y, 0, x, y, r*.6); c.addColorStop(0, 'rgba(255,240,210,.9)'); c.addColorStop(1, 'rgba(255,240,210,0)');
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r*.6, 0, 2*PI); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }

      // ── La barra del tiempo (un dial: la barra se mueve y la aguja se queda en el centro) ──
      function dibujarDial(){
        const c = dctx, W = EL.dial.width, H = EL.dial.height, d = S.dpr;
        c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,W,H);
        const px = S.x*ANCHO_BARRA*d, x0 = px - W/2; // píxel de la barra en el borde izquierdo
        const nb = HIST.length, binW = 4*d, base = H - 30*d, alto = H - 52*d;
        // fondo de las eras
        c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(0, base - alto, W, alto);
        // densidad
        const i0 = Math.max(0, Math.floor(x0/binW)), i1 = Math.min(nb-1, Math.ceil((x0+W)/binW));
        for(let i=i0;i<=i1;i++){
          const v = HIST[i]; if(!v) continue;
          const h = Math.min(1, Math.log1p(v)/3.6) * alto;
          const x = i*binW - x0, dist = Math.abs(x - W/2)/(W/2);
          const fut = (i/nb) > xDeAnio(HOY), mun = (i/nb) >= X_MUNDOS;
          c.fillStyle = mun ? `rgba(220,160,255,${.75 - .45*dist})` : fut ? `rgba(110,228,255,${.75 - .45*dist})` : `rgba(255,190,92,${.8 - .5*dist})`;
          c.fillRect(x, base - h, binW - 1*d, h);
        }
        // marcas de años
        c.font = `600 ${10.5*d}px system-ui, -apple-system, sans-serif`; c.textBaseline = 'top'; c.textAlign = 'center';
        let ultimo = -1e9;
        for(const a of MARCAS_ANIO){
          const x = xDeAnio(a)*ANCHO_BARRA*d - x0;
          if(x < -40*d || x > W + 40*d) continue;
          if(x - ultimo < 64*d) continue; ultimo = x;
          c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x, base + 2*d, 1*d, 6*d);
          c.fillStyle = a === HOY ? 'rgba(130,235,255,.95)' : 'rgba(235,235,245,.6)';
          c.fillText(a === HOY ? 'HOY' : etiquetaMarca(a), x, base + 10*d);
        }
        const xm = xDeAnio(Infinity)*ANCHO_BARRA*d - x0;
        if(xm > -60*d && xm < W + 60*d){ c.fillStyle = 'rgba(230,190,255,.85)'; c.fillText('MUNDOS', xm, base + 10*d); }
        // nombres de las eras, arriba
        c.font = `700 ${9.5*d}px system-ui, -apple-system, sans-serif`; c.textAlign = 'left';
        for(const e of ERAS){
          const xa = xDeAnio(Math.max(e[0], -100000))*ANCHO_BARRA*d - x0, xb = xDeAnio(Math.min(e[1], 3999))*ANCHO_BARRA*d - x0;
          if(xb < 0 || xa > W) continue;
          let txt = e[2].toUpperCase(), w = c.measureText(txt).width;
          if(xb - xa < w + 10*d && ERA_CORTA[e[2]]){ txt = ERA_CORTA[e[2]].toUpperCase(); w = c.measureText(txt).width; }
          if(xb - xa < w + 10*d) continue;
          const xt = Math.max(xa + 4*d, Math.min(xb - w - 4*d, 6*d));
          c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(xa, base - alto - 8*d, 1*d, alto + 8*d);
          c.fillStyle = 'rgba(255,255,255,.42)'; c.fillText(txt, xt, base - alto - 6*d);
        }
        // aguja
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,230,170,0)'); g.addColorStop(.25, 'rgba(255,230,170,1)'); g.addColorStop(1, 'rgba(255,230,170,.8)');
        c.fillStyle = g; c.fillRect(W/2 - 1*d, 4*d, 2*d, base - 2*d);
        c.fillStyle = '#ffe6aa'; c.beginPath(); c.moveTo(W/2 - 6*d, base + 1*d); c.lineTo(W/2 + 6*d, base + 1*d); c.lineTo(W/2, base - 7*d); c.closePath(); c.fill();
        // fundidos en los bordes
        const fi = c.createLinearGradient(0,0,W,0); fi.addColorStop(0,'rgba(5,7,14,1)'); fi.addColorStop(.12,'rgba(5,7,14,0)'); fi.addColorStop(.88,'rgba(5,7,14,0)'); fi.addColorStop(1,'rgba(5,7,14,1)');
        c.fillStyle = fi; c.fillRect(0,0,W,H);
      }
      const MARCAS_ANIO = (() => {
        const a = [-80000, -10000, -5000, -3000, -2000, -1500, -1000, -750, -500, -300, -200, -100, 1, 100, 200, 300, 400, 500, 600, 700, 800, 900];
        for(let y=1000;y<1800;y+=50) a.push(y);
        for(let y=1800;y<1900;y+=25) a.push(y);
        for(let y=1900;y<2030;y+=10) a.push(y);
        a.push(HOY);
        for(let y=2050;y<=2200;y+=50) a.push(y);
        a.push(2500, 3000, 3500, 4000);
        return a.sort((x,y) => x-y).filter((y, i, arr) => !(y !== HOY && Math.abs(y-HOY) < 6 && y > 2000));
      })();
      function etiquetaMarca(a){ if(a <= -20000) return 'Hace 80.000 a.'; if(a < 0) return `${miles(a)} a.C.`; return String(a); }

      function eventosDial(){
        const el = EL.dial;
        let ult = null, mov = 0;
        el.addEventListener('pointerdown', e => {
          try{ el.setPointerCapture(e.pointerId); }catch(_){} S.objetivoX = null; S.vx = 0; mov = 0;
          if(S.tour) pararTour();
          ult = {x: e.clientX, t: performance.now()}; S.arrastre = 'dial';
        });
        el.addEventListener('pointermove', e => {
          if(S.arrastre !== 'dial' || !ult) return;
          const dx = e.clientX - ult.x, now = performance.now(), dt = Math.max(1, now - ult.t)/1000;
          mov += Math.abs(dx);
          S.x = Math.max(0, Math.min(.999, S.x - dx/ANCHO_BARRA));
          S.vx = .8*S.vx + .2*(-dx/ANCHO_BARRA/dt);
          ult = {x: e.clientX, t: now};
        });
        const soltar = e => {
          if(S.arrastre !== 'dial') return;
          S.arrastre = null;
          if(mov < 5){ // toque: salta a ese punto de la barra
            const r = el.getBoundingClientRect(); S.vx = 0;
            irAX(S.x + (e.clientX - r.left - r.width/2)/ANCHO_BARRA);
          } else if(performance.now() - ult.t > 90) S.vx = 0;
          ult = null;
        };
        el.addEventListener('pointerup', soltar); el.addEventListener('pointercancel', soltar);
        el.addEventListener('wheel', e => { e.preventDefault(); if(S.tour) pararTour(); S.objetivoX = null; S.x = Math.max(0, Math.min(.999, S.x + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY)/ANCHO_BARRA)); }, {passive:false});
      }

      function eventosCielo(){
        const el = EL.cielo; let ini = null;
        el.addEventListener('pointerdown', e => { try{ el.setPointerCapture(e.pointerId); }catch(_){} ini = {x:e.clientX, y:e.clientY, lon:S.lon, lat:S.lat, mov:0}; });
        el.addEventListener('pointermove', e => {
          if(!ini) return;
          const dx = e.clientX - ini.x, dy = e.clientY - ini.y; ini.mov = Math.max(ini.mov, Math.hypot(dx, dy));
          if(ini.mov < 6) return;
          const G = geometria(), k = 180/PI/(G.R/S.dpr);
          S.lon = ini.lon - dx*k; S.lat = Math.max(-70, Math.min(70, ini.lat + dy*k));
          S.tLon = S.lon; S.tLat = S.lat; S.manualHasta = performance.now() + 6000;
        });
        const soltar = e => {
          if(!ini) return; const toque = ini.mov < 6; ini = null;
          if(!toque) return;
          const r = el.getBoundingClientRect(), x = (e.clientX - r.left)*S.dpr, y = (e.clientY - r.top)*S.dpr;
          if(anioDeX(S.x) === Infinity){
            const pl = S.planetasPos.find(p => Math.hypot(p.x - x, p.y - y) < p.r);
            if(pl){ S.mundo = pl.id; S.sel = null; S.firma = ''; pintarMundosCartas(); }
            return;
          }
          let mejor = null, md = 26*S.dpr;
          for(const m of S.marcas){ if(!m._xy || m._xy[2] <= 0) continue; const dd = Math.hypot(m._xy[0]-x, m._xy[1]-y); if(dd < md){ md = dd; mejor = m; } }
          if(mejor){ if(S.tour) pararTour(); seleccionar(mejor.p.u, false); }
        };
        el.addEventListener('pointerup', soltar); el.addEventListener('pointercancel', () => { ini = null; });
      }

      // ── Viaje guiado ──
      function empezarTour(){
        ocultarIntro();
        S.vx = 0; S.objetivoX = null; S.sel = null;
        S.tour = {i: -1, fase: 'viaje', t: 0, pausa: false, arco: null, desdeX: S.x, previo: null};
        EL.raiz.classList.add('vj-en-guia');
        siguienteParada(1);
        arrancar();
      }
      window.viajeGuiado = () => { if(D) empezarTour(); else abrirViaje({guiado:true}); };
      function siguienteParada(dir){
        const T = S.tour; if(!T) return;
        const ant = PARADAS[T.i];
        T.i += dir;
        if(T.i >= PARADAS.length){ finTour(); return; }
        if(T.i < 0) T.i = 0;
        const P = PARADAS[T.i], p = POR_ID.get(P.u);
        T.fase = 'viaje'; T.t = 0; T.desdeX = S.x; T.haciaX = xDeAnio(P.y); T.paradaId = P.u;
        T.dur = Math.min(2.1, Math.max(1.2, Math.abs(T.haciaX - T.desdeX)*14));
        const pa = ant && POR_ID.get(ant.u), vAnt = pa && pa.cuerpo==='tierra' ? pa.v[0] : null;
        const vNue = p && p.cuerpo === 'tierra' ? p.v[0] : null;
        T.arco = (vAnt && vNue && !P.mundo) ? {a: vAnt, b: vNue, prog: 0} : null;
        if(vNue){ S.tLat = Math.max(-35, Math.min(58, Math.asin(vNue[2])/RAD - 6)); S.tLon = Math.atan2(vNue[1], vNue[0])/RAD; S.manualHasta = 0; }
        S.sel = P.u; S.firma = '';
        if(P.mundo) S.mundo = P.mundo;
        pedirInfo([P.u]);
        pintarGuia();
      }
      function pasoTour(dt){
        const T = S.tour; if(T.pausa) return;
        T.t += dt;
        if(T.fase === 'viaje'){
          const k = Math.min(1, T.t/T.dur);
          S.x = T.desdeX + (T.haciaX - T.desdeX)*easeIO(k);
          if(T.arco) T.arco.prog = easeIO(k);
          if(k >= 1){ T.fase = 'parada'; T.t = 0; S.firma = ''; EL.guia.classList.add('llegado'); recalcular(true); }
        } else if(T.fase === 'parada' && T.t > 3.4){
          EL.guia.classList.remove('llegado');
          siguienteParada(1);
        }
        const P = PARADAS[T.i];
        if(P && P.y === Infinity && S.x >= X_MUNDOS){ S.mundo = P.mundo; }
      }
      function pintarGuia(){
        const T = S.tour; if(!T) return;
        const P = PARADAS[T.i], p = POR_ID.get(P.u), i = INFO.get(P.u);
        const img = i && i.p ? `<span class="vj-g-img" style="background-image:url(https://image.tmdb.org/t/p/w185${i.p})"></span>` : `<span class="vj-g-img vacio"><b>${_esc(P.t)}</b></span>`;
        const lugar = P.mundo ? 'Una galaxia muy lejana' : p ? lugarCorto(p) : '';
        EL.guia.querySelector('.vj-g-cuerpo').innerHTML = `${img}<span class="vj-g-txt">
          <span class="vj-g-cuando">${_esc(fmtAnio(P.y) === '∞' ? 'Fuera del tiempo' : fmtAnio(P.y))}${lugar?' · '+_esc(lugar):''}</span>
          <b class="vj-g-t">${_esc(P.t)}</b><span class="vj-g-frase">${_esc(P.txt)}</span></span>`;
        EL.guia.querySelector('.vj-g-prog').style.setProperty('--p', ((T.i+1)/PARADAS.length*100).toFixed(1)+'%');
        EL.guia.querySelector('.vj-g-num').textContent = `${T.i+1} / ${PARADAS.length}`;
        EL.guia.querySelector('.vj-g-pausa').classList.toggle('pausado', !!T.pausa);
        EL.guia.querySelector('.vj-g-pausa').setAttribute('aria-label', T.pausa ? 'Seguir' : 'Pausa');
      }
      function pararTour(){
        if(!S.tour) return;
        S.tour = null; EL.raiz.classList.remove('vj-en-guia'); EL.guia.classList.remove('llegado'); S.firma = ''; recalcular(true);
      }
      function finTour(){
        pararTour();
        aviso(`Fin del viaje: ${PARADAS.length} paradas, de la prehistoria a una galaxia muy lejana. Ahora explora tú: mueve la barra.`);
      }
      window.viajeGuiaPausa = () => { if(!S.tour) return; S.tour.pausa = !S.tour.pausa; pintarGuia(); };
      window.viajeGuiaSig = () => { if(!S.tour) return; S.tour.pausa = false; EL.guia.classList.remove('llegado'); siguienteParada(1); };
      window.viajeGuiaAnt = () => { if(!S.tour) return; S.tour.pausa = false; EL.guia.classList.remove('llegado'); siguienteParada(S.tour.i > 0 ? -1 : 0); };
      window.viajeGuiaSalir = () => pararTour();
      window.viajeGuiaFicha = () => { if(!S.tour) return; const P = PARADAS[S.tour.i], p = POR_ID.get(P.u) || {u:P.u, id:P.id, t:P.t}; abrirFicha(p); };

      // ── Intro, búsqueda, «Mis viajes» ──
      function mostrarIntro(){
        S.intro = 0; EL.intro.hidden = false;
        requestAnimationFrame(() => EL.intro.classList.add('visible'));
        const vistos = window.idsVistosSet || new Set();
        const mias = [...POR_ID.values()].filter(p => vistoU(vistos, p.u));
        const eras = new Set(mias.map(p => eraDe(p.a)));
        document.getElementById('vj-intro-tuyo').textContent = mias.length ? `Has visto ${mias.length} de estos títulos, repartidos por ${eras.size} ${eras.size===1?'época':'épocas'}.` : '';
      }
      function ocultarIntro(){
        localStorage.setItem('cm:viajeVisto', '1');
        EL.intro.classList.remove('visible');
        setTimeout(() => { EL.intro.hidden = true; }, 450);
      }
      window.viajeExplorar = () => { ocultarIntro(); aviso('Arrastra la barra de abajo para viajar en el tiempo. Toca una luz del globo para ver su película.'); };
      window.viajeIntro = () => mostrarIntro();
      window.viajeBuscar = () => { EL.buscar.hidden = false; EL.q.value = ''; buscarPintar(); setTimeout(() => EL.q.focus(), 30); };
      window.viajeCerrarBuscar = () => { EL.buscar.hidden = true; };
      let buscarT = 0, buscarN = 0;
      function buscarPintar(){
        const q = _norm(EL.q.value);
        clearTimeout(buscarT); buscarN++;
        if(!q){ EL.res.innerHTML = `<p class="vj-res-ayuda">Escribe una película o serie («Gladiator», «Vikingos») o un año («1492», «480 a. C.»).</p>`; return; }
        const out = [], puestos = new Set();
        const m = /^(\d{1,5})\s*(a\s*c|ac|antes)?$/.exec(q);
        if(m){ let y = +m[1]; if(m[2]) y = -y; if(y >= -80000 && y <= 4000 && y !== 0) out.push(`<button type="button" data-anio="${y}"><b>Viajar a ${_esc(fmtAnio(y))}</b><span>${_esc(eraDe(y))}</span></button>`); }
        const res = [...POR_ID.values()].filter(p => p.n.includes(q) || _norm(titulo(p)).includes(q)).sort((a,b) => b.k - a.k).slice(0, 12);
        for(const p of res){ out.push(filaRes(p)); puestos.add(p.u); }
        for(const mu of MUNDOS) for(const t of mu.pel){
          if(puestos.has(t.u) || !_norm(t.t).includes(q)) continue;
          out.push(`<button type="button" data-id="${t.u}"><b>${_esc(t.t)}${t.s?' · serie':''}</b><span>${_esc(mu.n)} · mundos imaginarios</span></button>`); puestos.add(t.u);
        }
        EL.res.innerHTML = out.join('') || '<p class="vj-res-ayuda" id="vj-res-espera">Buscando…</p>';
        // En el catálogo (TMDB): títulos de la máquina escritos de otra forma y los que no están porque pasan en su propia época
        if(q.length < 3 || !haySesion() || typeof _tmdbJson !== 'function'){
          if(!out.length) EL.res.innerHTML = '<p class="vj-res-ayuda">No está en la máquina del tiempo: solo aparecen títulos cuya época y lugar se conocen.</p>';
          return;
        }
        const n = buscarN, texto = EL.q.value.trim();
        buscarT = setTimeout(async () => {
          let d = null;
          try { d = await _tmdbJson(`/search/multi&language=es-ES&query=${encodeURIComponent(texto)}`); } catch(e){}
          if(n !== buscarN) return;
          const rs = ((d && d.results) || []).filter(r => r.media_type === 'movie' || r.media_type === 'tv');
          const dentro = [], fuera = [];
          for(const r of rs){
            const u = (r.media_type === 'tv' ? 'tv' : '') + r.id;
            if(puestos.has(u)) continue;
            const p = POR_ID.get(u), mt = !p && mundoTitulo(u);
            if(p){ dentro.push(filaRes(p)); puestos.add(u); continue; }
            if(mt){ dentro.push(`<button type="button" data-id="${u}"><b>${_esc(r.title || r.name)}${mt.s?' · serie':''}</b><span>Mundos imaginarios</span></button>`); puestos.add(u); continue; }
            const f = r.release_date || r.first_air_date || '', y = +f.slice(0, 4);
            if(!y || fuera.length >= 5) continue;
            const o = {id: r.id, s: r.media_type === 'tv' ? 1 : 0, t: r.title || r.name || '', y, poster: r.poster_path || ''}; o.u = clave(o);
            fuera.push(`<button type="button" class="fuera" data-fuera="${_esc(JSON.stringify(o))}"><b>${_esc(o.t)}</b><span>${o.s ? 'Serie' : 'Película'} de ${y} · ir a su año de estreno</span></button>`);
          }
          const espera = document.getElementById('vj-res-espera'); if(espera) espera.remove();
          let html = dentro.join('');
          if(fuera.length) html += `<p class="vj-res-sec">No están en la máquina: no tienen una época y un lugar comprobados</p>` + fuera.join('');
          if(!html && !out.length) html = '<p class="vj-res-ayuda">No hemos encontrado ese título.</p>';
          EL.res.insertAdjacentHTML('beforeend', html);
        }, 350);
      }
      function filaRes(p){
        const otras = p.viajes && p.viajes.length > 1 ? ` · y ${p.viajes.length - 1} ${p.viajes.length === 2 ? 'época' : 'épocas'} más` : '';
        return `<button type="button" data-id="${p.u}"><b>${_esc(titulo(p))}${p.s?' · serie':''}</b><span>${_esc(anioCorto(p))}${lugarCorto(p)?' · '+_esc(lugarCorto(p)):''}${otras}</span></button>`;
      }
      window.viajeSolo = () => {
        const vistos = window.idsVistosSet || new Set();
        if(!S.solo && !vistos.size){ aviso(haySesion() ? 'Todavía no has marcado películas como vistas.' : 'Inicia sesión para ver tus películas en el globo.'); return; }
        S.solo = !S.solo; EL.solo.classList.toggle('activo', S.solo); EL.solo.setAttribute('aria-pressed', S.solo);
        S.firma = ''; recalcular(true);
        if(S.solo){ const n = [...POR_ID.values()].filter(p => vistoU(vistos, p.u)).length; aviso(`Tus viajes: ${n} ${n===1?'título visto':'títulos vistos'} con época y lugar.`); }
      };
      let avisoT = 0;
      function aviso(txt){
        EL.aviso.textContent = txt; EL.aviso.classList.add('visible');
        clearTimeout(avisoT); avisoT = setTimeout(() => EL.aviso.classList.remove('visible'), 4200);
      }
      const _esc = s => String(s==null?'':s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

      // Tarjeta de Inicio: una parada al azar del viaje guiado, para descubrir la máquina del tiempo; se puede quitar
      function pintarInicio(){
        const el = document.getElementById('inicio-viaje'); if(!el) return;
        if(localStorage.getItem('cm:viajeInicioQuitado')){ el.innerHTML = ''; return; }
        if(el.dataset.hecho) return; el.dataset.hecho = '1';
        const opciones = PARADAS.filter(P => P.y !== Infinity && P.y > -5000);
        const P = opciones[Math.floor(Math.random()*opciones.length)];
        el.innerHTML = `<div class="ini-viaje">
          <button type="button" class="desc-viaje" onclick="abrirViaje({anio:${P.y}})">
            <span class="desc-viaje-txt"><span class="desc-viaje-sup">Máquina del tiempo</span><b class="desc-viaje-t">¿Viajamos a ${_esc(fmtAnio(P.y))}?</b>
            <span class="desc-viaje-s">${_esc(P.txt.replace(/[.…]$/, ''))}, en «${_esc(P.t)}». Y miles de películas y series más, cada una en el año y el lugar donde pasa.</span>
            <span class="ini-viaje-guiado" role="button" tabindex="0" onclick="event.stopPropagation(); viajeGuiado()">▶ Viaje guiado</span></span>
            <span class="desc-viaje-globo" aria-hidden="true"><i></i><i></i><i></i></span>
          </button>
          <button type="button" class="ini-viaje-x" onclick="viajeQuitarInicio()" aria-label="Quitar de Inicio"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        </div>`;
      }
      window.viajeQuitarInicio = () => {
        localStorage.setItem('cm:viajeInicioQuitado', '1');
        const el = document.getElementById('inicio-viaje'); if(el) el.innerHTML = '';
        if(typeof _avisoDeshacer === 'function') _avisoDeshacer('Quitada de Inicio. La tienes siempre en Descubre', () => {
          localStorage.removeItem('cm:viajeInicioQuitado'); if(el){ delete el.dataset.hecho; pintarInicio(); }
        });
      };
      (function(){
        const ini = document.getElementById('p-inicio'); if(!ini) return;
        const mirar = () => { if(ini.classList.contains('activa')) pintarInicio(); };
        new MutationObserver(mirar).observe(ini, {attributes:true, attributeFilter:['class']});
        if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mirar); else mirar();
      })();

      // Tarjeta de Descubre: el año va saltando por la historia mientras está a la vista
      (function(){
        const anios = [-480, 79, 1187, 1492, 1781, 1912, 1944, 1969, 2154, Infinity]; let i = 0;
        setInterval(() => {
          const el = document.getElementById('desc-viaje-anio'), pd = document.getElementById('p-descubre');
          if(!el || !pd || !pd.classList.contains('activa') || document.hidden || reduceMov) return;
          i = (i + 1) % anios.length; el.textContent = anios[i] === Infinity ? 'Mundos imaginarios' : fmtAnio(anios[i]);
        }, 1600);
      })();

      // Para las pruebas y la tarjeta de Descubre
      // avanzar(segundos): mueve la animación a mano (solo para pruebas con la ventana oculta)
      const avanzar = seg => { let t = performance.now(); for(let k=0; k<seg*30; k++){ t += 1000/30; paso(1/30, t, 1/30); } dibujarCielo(t); dibujarDial(); };
      window._viaje = { S, cargar, avanzar, xDeAnio, anioDeX, fmtAnio, eraDe, PARADAS, get PEL(){ return PEL; }, get MUNDOS(){ return MUNDOS; }, POR_ID };
    })();
