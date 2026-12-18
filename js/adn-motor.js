// CineMood · ADN: huella de cada título y similitud entre títulos con los datos de TMDB
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)
//
// La huella de un título sale de UNA petición a TMDB (detalle + palabras clave + créditos).
// La similitud combina palabras clave (las raras pesan más que las comunes), géneros, equipo creativo,
// época, país e idioma y duración. Si a uno de los dos le falta un dato, su peso se reparte entre el resto.
// Las funciones de cálculo (adnHuella, adnIdf, adnSimilitud) son puras: no tocan el DOM ni la red.

    const ADN_ACTIVO = true;   // false: los similares vuelven a salir como antes
    const ADN_VERSION = 1;
    const ADN_PESOS = {k:0.45, g:0.20, d:0.12, w:0.05, c:0.05, f:0.05, e:0.04, pl:0.02, r:0.02};
    // Palabras clave que dicen poco del argumento por sí solas: cuentan la mitad
    const ADN_KW_GENERICAS = new Set(['based on novel or book','family','friendship','love','murder','violence','revenge','death','police',
      'husband wife relationship','father son relationship','mother daughter relationship','new york city','los angeles, california','london, england',
      'based on true story','based on comic','biography','woman director','lgbt','sequel','remake','duringcreditsstinger','aftercreditsstinger',
      'romance','friends','money','sex','nudity','teenager','high school','small town']);
    const _adnFuera = n => typeof _TEMAS_FUERA!=='undefined' && _TEMAS_FUERA.has(n);

    // ── Huella de un título a partir del detalle de TMDB con append_to_response=keywords,credits ──
    function adnHuella(tipo, d){
      if(!d || !d.id) return null;
      const t = tipo==='tv' ? 'tv' : 'movie', cr = d.credits || {}, crew = cr.crew || [];
      const kwsRaw = ((d.keywords||{}).keywords || (d.keywords||{}).results || []);
      const kws = kwsRaw.filter(k=>k && k.id && k.name && !_adnFuera(String(k.name).toLowerCase())).slice(0, 30);
      const ids = xs => [...new Set(xs.filter(Boolean))];
      const fecha = d.release_date || d.first_air_date || '';
      return {
        v: ADN_VERSION, tipo: t, id: d.id, t: d.title || d.name || '',
        k: kws.map(k=>k.id),
        kn: Object.fromEntries(kws.map(k=>[k.id, String(k.name).toLowerCase()])),
        g: (d.genres||[]).map(x=>x.id),
        d: t==='movie' ? ids(crew.filter(c=>c.job==='Director').map(c=>c.id)) : ids((d.created_by||[]).map(c=>c.id)),
        dn: t==='movie' ? ((crew.find(c=>c.job==='Director')||{}).name || '') : (((d.created_by||[])[0]||{}).name || ''),
        w: t==='movie' ? ids(crew.filter(c=>c.department==='Writing').map(c=>c.id)).slice(0,4) : [],
        c: ids((cr.cast||[]).slice(0,4).map(c=>c.id)),
        f: ids(crew.filter(c=>c.job==='Director of Photography' || c.job==='Original Music Composer').map(c=>c.id)).slice(0,4),
        y: fecha ? Number(fecha.slice(0,4)) : null,
        l: d.original_language || null,
        p: ids([...(d.origin_country||[]), ...(d.production_countries||[]).map(c=>c.iso_3166_1)]).slice(0,3),
        r: t==='movie' ? (d.runtime||0) : ((d.episode_run_time||[])[0] || 0),
        va: d.vote_average || 0, vc: d.vote_count || 0
      };
    }

    // ── Rareza de cada palabra clave (IDF) a partir de un conjunto de huellas ──
    // Devuelve una función id → peso. Una palabra que tienen casi todos pesa poco; una rara, mucho.
    function adnIdf(huellas){
      const df = new Map(); let n = 0;
      (huellas||[]).forEach(h=>{ if(!h || !h.k || !h.k.length) return; n++; new Set(h.k).forEach(k=>df.set(k, (df.get(k)||0)+1)); });
      return (id, nombre) => {
        const base = Math.log(1 + (n+1) / ((df.get(id)||0) + 1));
        return ADN_KW_GENERICAS.has(nombre) ? base*0.5 : base;
      };
    }

    // Coincidencia de dos conjuntos con pesos (coseno de Ochiai): no favorece al que tiene más etiquetas
    function _adnOchiai(a, b, peso){
      if(!a.length || !b.length) return null;
      const sb = new Set(b); let comun = 0, sa = 0, sbb = 0;
      a.forEach(x=>{ const w = peso(x); sa += w*w; if(sb.has(x)) comun += w*w; });
      b.forEach(x=>{ const w = peso(x); sbb += w*w; });
      return sa && sbb ? comun / Math.sqrt(sa*sbb) : 0;
    }

    // ── Similitud entre dos huellas: {s: 0–1, k: palabras compartidas de más rara a más común, persona} ──
    function adnSimilitud(a, b, idf, pesos){
      if(!a || !b) return null;
      pesos = pesos || ADN_PESOS; idf = idf || adnIdf([a, b]);
      const nombre = id => (a.kn && a.kn[id]) || (b.kn && b.kn[id]) || '';
      const pk = id => idf(id, nombre(id));
      const gPeso = h => x => (h.g[0]===x ? 1.5 : 1);
      const comp = {
        k: _adnOchiai(a.k||[], b.k||[], pk),
        g: (a.g||[]).length && (b.g||[]).length ? (_adnOchiai(a.g, b.g, gPeso(a)) + _adnOchiai(b.g, a.g, gPeso(b))) / 2 : null,
        d: (a.d||[]).length && (b.d||[]).length ? (a.d.some(x=>b.d.includes(x)) ? 1 : 0) : null,
        w: (a.w||[]).length && (b.w||[]).length ? _adnOchiai(a.w, b.w, ()=>1) : null,
        c: (a.c||[]).length && (b.c||[]).length ? Math.min(1, a.c.filter(x=>b.c.includes(x)).length / 2) : null,
        f: (a.f||[]).length && (b.f||[]).length ? Math.min(1, a.f.filter(x=>b.f.includes(x)).length / 2) : null,
        e: a.y && b.y ? Math.max(0, 1 - Math.abs(a.y-b.y)/30) : null,
        pl: a.l && b.l ? 0.5*(a.l===b.l ? 1 : 0) + 0.5*((a.p||[]).some(x=>(b.p||[]).includes(x)) ? 1 : 0) : null,
        r: a.tipo==='movie' && b.tipo==='movie' && a.r && b.r ? Math.max(0, 1 - Math.abs(a.r-b.r)/90) : null
      };
      let s = 0, total = 0;
      Object.keys(pesos).forEach(k=>{ if(comp[k]==null) return; s += pesos[k]*comp[k]; total += pesos[k]; });
      const comunes = (a.k||[]).filter(x=>(b.k||[]).includes(x)).sort((x,y)=>pk(y)-pk(x));
      return {s: total ? s/total : 0, comp, k: comunes.map(id=>({id, n:nombre(id), w:pk(id)})),
        mismoDirector: comp.d===1 ? (b.dn || a.dn || '') : ''};
    }

    // ── Caché de huellas (en el dispositivo, 30 días, como mucho 400 títulos) ──
    const _ADN_LS = 'cm:adn:v1', _ADN_DIAS = 30, _ADN_MAX = 400;
    let _adnMem = null, _adnT = null;
    function _adnLeer(){
      if(_adnMem) return _adnMem;
      try{ _adnMem = JSON.parse(localStorage.getItem(_ADN_LS)||'null'); }catch(e){ _adnMem = null; }
      if(!_adnMem || typeof _adnMem!=='object') _adnMem = {};
      const lim = Date.now() - _ADN_DIAS*864e5;
      Object.keys(_adnMem).forEach(k=>{ const h = _adnMem[k]; if(!h || h.v!==ADN_VERSION || (h._t||0) < lim) delete _adnMem[k]; });
      return _adnMem;
    }
    function _adnGuardar(h){
      const m = _adnLeer(); m[`${h.tipo}:${h.id}`] = {...h, _t: Date.now()};
      const ks = Object.keys(m); if(ks.length > _ADN_MAX) ks.sort((a,b)=>(m[a]._t||0)-(m[b]._t||0)).slice(0, ks.length-(_ADN_MAX-100)).forEach(k=>delete m[k]);
      clearTimeout(_adnT); _adnT = setTimeout(()=>{ try{ localStorage.setItem(_ADN_LS, JSON.stringify(m)); }catch(e){} }, 900);
    }
    function adnHuellasGuardadas(){ return Object.values(_adnLeer()); }
    window._adnPeticiones = 0;   // peticiones a TMDB hechas por el ADN en esta sesión (para medir)
    const _adnEnCurso = new Map();
    // Huella de un título: de la caché o con una sola petición. Aprovecha la respuesta para la nota
    // «Para ti» (_piGuardar) y para los temas de la ficha (caché de /keywords), así no se pide dos veces.
    async function adnHuellaDe(tipo, id){
      const clave = `${tipo}:${id}`, m = _adnLeer();
      if(m[clave]) return m[clave];
      if(_adnEnCurso.has(clave)) return _adnEnCurso.get(clave);
      const p = (async()=>{
        window._adnPeticiones++;
        const d = await _tmdbJson(`/${tipo}/${id}&language=es-ES&append_to_response=keywords,credits`);
        const h = adnHuella(tipo, d); if(!h) return null;
        _adnGuardar(h);
        try{
          if(typeof _infoDesdePak==='function' && typeof _piGuardar==='function'){ const info = _infoDesdePak(tipo, {detalle:d, creditos:d.credits||{}}); if(info) _piGuardar(tipo, id, info); }
          window._cacheSeries = window._cacheSeries || {};
          const ruta = `/${tipo}/${id}/keywords`; if(!window._cacheSeries[ruta]) window._cacheSeries[ruta] = Promise.resolve({keywords: ((d.keywords||{}).keywords || (d.keywords||{}).results || [])});
        }catch(e){}
        return h;
      })().catch(()=>null).finally(()=>_adnEnCurso.delete(clave));
      _adnEnCurso.set(clave, p);
      return p;
    }

    // ── Ordena candidatas por parecido con un título ──
    // Devuelve [{x, sim, puntos}] de más a menos parecida; puntos mezcla el parecido (75 %) con lo bien
    // valorada que está (25 %), para que no suba algo muy parecido pero flojo.
    function adnOrdenar(base, cands){
      const conH = cands.filter(o=>o.h);
      if(!base || !conH.length) return [];
      const idf = adnIdf([base, ...conH.map(o=>o.h), ...adnHuellasGuardadas()]);
      const filas = conH.map(o=>({x:o.x, h:o.h, sim: adnSimilitud(base, o.h, idf)}));
      const max = Math.max(0.0001, ...filas.map(f=>f.sim.s));
      filas.forEach(f=>{
        const cal = Math.max(0, Math.min(1, ((f.h.va||0) - 5) / 3.5)) * Math.min(1, (f.h.vc||0) / 300);
        f.puntos = 0.75 * (f.sim.s / max) + 0.25 * cal;
      });
      return filas.sort((a,b)=>b.puntos-a.puntos);
    }

    // ── Mezcla de dos títulos: candidatas que se parecen a los dos ──
    // o = {wa: peso de A (0–1), quiero: Set de ids de temas obligatorios, evito: Set de ids de temas fuera}
    // Cada candidata puntúa por su parecido con A y con B (según el peso) y suma un extra por parecerse
    // a LOS DOS a la vez: así no ganan las que solo se parecen mucho a una. Sin huella no puntúa.
    function adnMezclar(hA, hB, cands, o){
      o = o || {}; const wa = o.wa==null ? 0.5 : Math.max(0, Math.min(1, o.wa)), wb = 1 - wa;
      const quiero = o.quiero || new Set(), evito = o.evito || new Set();
      let filas = (cands||[]).filter(c=>c.h && !(c.h.k||[]).some(k=>evito.has(k)) && [...quiero].every(k=>(c.h.k||[]).includes(k)));
      if(!hA || !hB || !filas.length) return [];
      const idf = adnIdf([hA, hB, ...filas.map(c=>c.h), ...(o.corpus||[])]);
      filas = filas.map(c=>({...c, a: adnSimilitud(hA, c.h, idf), b: adnSimilitud(hB, c.h, idf)}));
      const maxA = Math.max(0.0001, ...filas.map(f=>f.a.s)), maxB = Math.max(0.0001, ...filas.map(f=>f.b.s));
      filas.forEach(f=>{
        const na = f.a.s/maxA, nb = f.b.s/maxB;
        const cal = Math.max(0, Math.min(1, ((f.h.va||0) - 5) / 3.5)) * Math.min(1, (f.h.vc||0) / 300);
        f.puntos = 0.6*(wa*na + wb*nb) + 0.25*Math.min(na, nb) + 0.15*cal + (f.ambas ? 0.05 : 0);
      });
      return filas.sort((p,q)=>q.puntos-p.puntos);
    }

    // Para las pruebas automáticas (node --test pruebas/): en el navegador no hace nada
    if(typeof module!=='undefined' && module.exports) module.exports = {adnHuella, adnIdf, adnSimilitud, adnOrdenar, adnMezclar, ADN_PESOS, ADN_KW_GENERICAS};
