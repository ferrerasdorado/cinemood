// CineMood · Colecciones inteligentes (bloques 1–4) y «Tú → Mis colecciones»
// (Parte de index.html; script clásico. El motor de reglas está en js/ci-motor.js y la fusión con la nube en js/ci-sync.js.)
//
// · Editor progresivo en 5 pasos: identidad · origen · reglas (Todas / Alguna / Excepto) · vista previa · guardar.
//   El borrador se guarda en el dispositivo a cada cambio: si sales y vuelves, sigue ahí.
// · Orígenes verificables: catálogo (TMDB), Mi lista, Vistas y otra colección (manual o inteligente, sin ciclos).
// · Biblioteca de 20 plantillas con sus requisitos de datos: solo se activan las que tienen datos suficientes.
// · Se guardan en este dispositivo, por cuenta y perfil (cm:ci:v2:<cuenta>:<perfil>), y con sesión se sincronizan con la
//   tabla colecciones_inteligentes (bloque 4; supabase/colecciones_inteligentes.sql). mis_listas (las manuales) no se toca.
//   La copia del dispositivo manda en el uso diario (sin conexión sigue funcionando); la fusión está en js/ci-sync.js.
//   Lo guardado en el bloque 1 (cm:ci:v1:…) se convierte al leer; la copia v1 se deja intacta.
// · Modo de prueba de la nube: ?ci-prueba&ci-nube simula la tabla en el dispositivo (cm:ci:nube-prueba), con su misma regla de revisión.
// · Modo de prueba: ?ci-prueba usa la muestra ficticia (ids 99000x), con su propio espacio (cm:ci:v2:prueba).

    const CI_EMOJIS = ['✨','🔪','🎬','🍿','🔥','🌙','👻','🚀','🧠','⭐','🏆','💎','🎃','🛋️','🔁','🇪🇸'];
    const CI_COLOR_HEX = {rojo:'#E5484D', ambar:'#F5A524', verde:'#3FB950', turquesa:'#2EC4B6', azul:'#4C8DFF', violeta:'#9B6BFF', rosa:'#FF5FA2', gris:'#8B8F98'};
    const _ciPrueba = () => { try{ return new URLSearchParams(location.search).has('ci-prueba'); }catch(e){ return false; } };
    function _ciIdent(){
      if(_ciPrueba()) return 'prueba';
      const uid = (typeof sesionActual!=='undefined' && sesionActual && sesionActual.user && sesionActual.user.id) || '';
      if(!uid) return 'invitado';
      return `${uid}:${(typeof perfilActivo!=='undefined' && perfilActivo) || 'sin-perfil'}`;
    }
    const _ciLsClave = () => `cm:ci:v2:${_ciIdent()}`;
    function ciLeer(){
      try{
        let crudo = localStorage.getItem(_ciLsClave());
        if(crudo==null){
          // primera vez con el bloque 2: se convierten las del bloque 1 (la clave v1 no se toca)
          const v1 = localStorage.getItem(`cm:ci:v1:${_ciIdent()}`);
          if(v1){ crudo = v1; try{ const l = JSON.parse(v1); if(Array.isArray(l)) localStorage.setItem(_ciLsClave(), JSON.stringify(l.map(d=>ciValidar(d).def).filter(d=>d.id))); }catch(e){} }
        }
        const l = JSON.parse(crudo||'[]');
        return Array.isArray(l) ? l.map(d=>ciValidar(d).def).filter(d=>d.id) : [];
      }catch(e){ return []; }
    }
    // Escribe la lista del dispositivo. marcar=false lo usa la propia sincronización (lo que baja de la nube no es un cambio local).
    function _ciEscribir(l, marcar){
      try{
        if(marcar!==false) _ciMetaEscribir(ciMarcarCambios(ciLeer(), l, _ciMetaLeer()));
        localStorage.setItem(_ciLsClave(), JSON.stringify(l));
        if(marcar!==false) _ciSyncPronto();
        return true;
      }catch(e){ _aviso('No se pudo guardar en este dispositivo', true); return false; }
    }

    // ── Nube (bloque 4): tabla colecciones_inteligentes, por cuenta y perfil, con revisión estricta (rev + 1) ──
    const _ciMetaLs = () => `cm:ci:meta:${_ciIdent()}`;
    function _ciMetaLeer(){ try{ const m = JSON.parse(localStorage.getItem(_ciMetaLs())||'{}'); return m && typeof m==='object' ? m : {}; }catch(e){ return {}; } }
    function _ciMetaEscribir(m){ try{ localStorage.setItem(_ciMetaLs(), JSON.stringify(m)); }catch(e){} }
    const _ciNubePrueba = () => { try{ return _ciPrueba() && new URLSearchParams(location.search).has('ci-nube'); }catch(e){ return false; } };
    const _CI_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    // Lo que se sube: la definición sin el contador local ni nada que no sea regla, nombre o identificador de TMDB
    const _ciParaNube = d => { const c = JSON.parse(JSON.stringify(d)); delete c.rev; delete c.id; return c; };
    // Adaptador: Supabase con sesión, o la tabla simulada del modo de prueba (misma regla: solo se acepta rev + 1)
    function _ciNube(){
      if(_ciNubePrueba()){
        const K = 'cm:ci:nube-prueba', leer = () => { try{ return JSON.parse(localStorage.getItem(K)||'[]'); }catch(e){ return []; } }, guardar = t => localStorage.setItem(K, JSON.stringify(t));
        return {
          async listar(){ return {filas: leer()}; },
          async insertar(id, def){ const t = leer(); if(t.some(r=>r.id===id)) return {error:'existe'}; t.push({id, def, rev:1, borrada:false, version:def.version||2}); guardar(t); return {rev:1}; },
          async cambiar(id, base, campos){ const t = leer(), r = t.find(x=>x.id===id); if(!r || r.rev!==base) return {conflicto:true}; Object.assign(r, campos, {rev:base+1}); guardar(t); return {rev:base+1}; },
          async publicar(id, fila){ if(!leer().some(r=>r.id===id && !r.borrada)) return {error:'sin-coleccion'}; const K2 = 'cm:ci:nube-res-prueba', m = JSON.parse(localStorage.getItem(K2)||'{}'); m[id] = fila; localStorage.setItem(K2, JSON.stringify(m)); return {}; },
        };
      }
      if(_ciPrueba() || typeof sb==='undefined' || !sb || typeof sesionActual==='undefined' || !sesionActual || typeof perfilActivo==='undefined' || !_CI_UUID.test(String(perfilActivo||''))) return null;
      const perfil = perfilActivo, T = () => sb.from('colecciones_inteligentes');
      return {
        async listar(){
          const {data, error} = await T().select('id,def,rev,borrada,version').eq('perfil_id', perfil);
          if(error) return {error, sinTabla: error.code==='42P01' || error.code==='PGRST205' || /does not exist|schema cache/i.test(error.message||'')};
          return {filas: data||[]};
        },
        async insertar(id, def){
          const {error} = await T().insert({perfil_id:perfil, id, def, version:def.version||2});
          return error ? {error, conflicto: error.code==='23505'} : {rev:1};
        },
        async cambiar(id, base, campos){
          const {data, error} = await T().update({...campos, rev:base+1}).eq('id', id).eq('rev', base).select('rev');
          if(error) return {error, conflicto: error.code==='40001'};
          return data && data.length ? {rev:base+1} : {conflicto:true};
        },
        // Bloque 7: resultado ya ordenado para la TV (tabla colecciones_resultados; sin ella, no se publica y no pasa nada)
        async publicar(id, fila){
          const {error} = await sb.from('colecciones_resultados').upsert({perfil_id:perfil, id, ...fila}, {onConflict:'user_id,id'});
          return error ? {error, sinTabla: error.code==='42P01' || error.code==='PGRST205' || /does not exist|schema cache/i.test(error.message||'')} : {};
        },
      };
    }
    // Estado visible en «Mis colecciones»: nube · subiendo · local (sin tabla o invitado) · sinred · error
    window._ciSyncEstado = window._ciSyncEstado || {k:'local'};
    let _ciSyncT = null, _ciSyncEnCurso = null, _ciSyncOtraVez = false;
    function _ciSyncPronto(ms){ clearTimeout(_ciSyncT); _ciSyncT = setTimeout(()=>ciSincronizar(), ms==null ? 1200 : ms); }
    function _ciSyncPintar(){
      const el = document.getElementById('ci-sync'); if(!el) return;
      const e = window._ciSyncEstado, t = {nube:'☁︎ En la nube', subiendo:'☁︎ Sincronizando…', local:'Solo en este dispositivo', sinred:'Sin conexión · se subirá luego', error:'No se pudo sincronizar'}[e.k] || '';
      el.textContent = t; el.className = `ci-sync ${e.k}`;
      el.hidden = !t || (_ciIdent()==='invitado');
      el.onclick = e.k==='error' || e.k==='sinred' ? ()=>ciSincronizar() : null;
    }
    function _ciSyncFijar(k){ window._ciSyncEstado = {k, t:Date.now()}; _ciSyncPintar(); }
    async function ciSincronizar(){
      if(_ciSyncEnCurso){ _ciSyncOtraVez = true; return _ciSyncEnCurso; }
      _ciSyncEnCurso = (async ()=>{
        try{ await _ciSincronizarUnaVez(); }
        catch(e){ _ciSyncFijar(navigator.onLine===false ? 'sinred' : 'error'); }
        finally{ _ciSyncEnCurso = null; }
        if(_ciSyncOtraVez && (window._ciSyncVueltas = (window._ciSyncVueltas||0)+1) <= 2){ _ciSyncOtraVez = false; _ciSyncPronto(300); }
        else { _ciSyncOtraVez = false; window._ciSyncVueltas = 0; }
      })();
      return _ciSyncEnCurso;
    }
    async function _ciSincronizarUnaVez(){
      const nube = _ciNube(); if(!nube){ _ciSyncFijar('local'); return; }
      if(navigator.onLine===false){ _ciSyncFijar('sinred'); return; }
      const ident = _ciIdent(), antes = localStorage.getItem(_ciLsClave());
      _ciSyncFijar('subiendo');
      const r = await nube.listar();
      if(r.sinTabla){ _ciSyncFijar('local'); return; }   // migración sin aplicar: todo sigue en el dispositivo
      if(r.error) throw r.error;
      // si mientras tanto cambiaste de perfil o guardaste algo, se repite con lo nuevo
      if(_ciIdent()!==ident || localStorage.getItem(_ciLsClave())!==antes){ _ciSyncOtraVez = true; return; }
      const f = ciFusionar(ciLeer(), _ciMetaLeer(), r.filas, {version:2, nuevoId:_ciNuevoId});
      _ciMetaEscribir(f.meta);
      const actual = ciLeer();
      if(f.lista.length!==actual.length || f.lista.some((x, i)=>x.id!==actual[i].id || (x.rev||0)!==(actual[i].rev||0) || !ciIgual(x, actual[i]))){ _ciEscribir(f.lista, false); _ciReevaluar(); }
      let fallo = false;
      for(const op of f.ops){
        if(_ciIdent()!==ident) return;
        const d = op.def ? _ciParaNube(op.def) : null;
        const res = op.tipo==='insertar' ? await nube.insertar(op.id, d)
          : op.tipo==='borrar' ? await nube.cambiar(op.id, op.base, {borrada:true})
          : await nube.cambiar(op.id, op.base, {def:d, version:d.version||2, borrada:false});
        if(res.conflicto){ _ciSyncOtraVez = true; continue; }   // otro dispositivo se adelantó: la siguiente vuelta lo resuelve (gana la nube y lo tuyo queda como copia)
        if(res.error){ fallo = true; continue; }
        // la revisión nueva es la base; sigue «sucio» solo si la cambiaste otra vez mientras subía
        const m = _ciMetaLeer(), ahora = ciLeer().find(x=>x.id===op.id);
        if(op.tipo==='borrar') m[op.id] = {base:res.rev, sucio:false, borrada:true};
        else m[op.id] = {base:res.rev, sucio: !!ahora && !ciIgual(ahora, d), borrada:false};
        _ciMetaEscribir(m);
      }
      f.avisos.forEach(a=>{
        const n = a.nombre ? `«${a.nombre}»` : 'Una colección';
        if(a.tipo==='conflicto') _aviso(`${n} cambió en otro dispositivo: tu versión se guarda como copia`);
        else if(a.tipo==='borrada') _aviso(`${n} se eliminó en otro dispositivo`);
        else if(a.tipo==='cambiada-fuera') _aviso(`${n} cambió en otro dispositivo y se ha recuperado`);
        else if(a.tipo==='restaurada') _aviso(`${n} se eliminó en otro dispositivo y se ha recuperado con tus cambios`);
        else if(a.tipo==='version' && !(window._ciAvisoVersion||(window._ciAvisoVersion=new Set())).has(a.id)){ window._ciAvisoVersion.add(a.id); _aviso(`${n} es de una versión más nueva: actualiza la app para verla`); }
      });
      _ciSyncFijar(fallo ? 'error' : 'nube');
    }
    const _ciPorId = id => ciLeer().find(d=>d.id===id) || null;
    const _ciNuevoId = () => 'ci-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const _ciNomGen = g => { const n = (typeof _NOTA_GEN!=='undefined' && _NOTA_GEN[g]) || ''; return n ? n.charAt(0).toUpperCase() + n.slice(1) : ''; };
    const _ciNombres = def => ({
      genero: _ciNomGen,
      idioma: k => ((typeof EXP_IDIOMAS!=='undefined' && EXP_IDIOMAS.find(([x])=>x===k))||[])[1] || k,
      pais: k => ((typeof EXP_PAISES!=='undefined' && EXP_PAISES.find(([x])=>x===k))||[])[1] || k,
      persona: id => (def && def.nombres && def.nombres[id]) || null
    });
    const _ciResumen = def => ciResumen(def, _ciNomGen, _ciNombres(def));
    const _ciNf = v => v==null ? '' : Number(v).toFixed(1).replace('.', ',');
    const _ciCondsDe = def => [...def.all, ...def.any, ...def.except];
    const _ciUsa = (def, campo) => _ciCondsDe(def).some(c=>c.field===campo) || def.sort.some(s=>s.field===campo);
    const _ciUsaBib = def => def.fuente.tipo==='pendientes' || def.fuente.tipo==='historial' || _ciCondsDe(def).some(c=>CI_CAMPOS[c.field].bib) || def.sort.some(s=>CI_CAMPOS[s.field] && CI_CAMPOS[s.field].bib);

    // ── Tu biblioteca (mi_biblioteca + mi_progreso) para los orígenes Mi lista / Vistas y los campos de actividad ──
    let _ciBib = null;
    async function _ciCargarBib(forzar){
      const ident = _ciIdent();
      if(_ciBib && _ciBib.ident===ident && !forzar && (_ciBib.listo || _ciBib.cargando)) return _ciBib.cargando || _ciBib;
      const B = _ciBib = {ident, filas:[], prog:[], mapa:new Map(), listo:false, error:null, historial:false, progreso:false};
      B.cargando = (async()=>{
        if(_ciPrueba()){ const m = ciMuestraPrueba(); B.filas = m.biblioteca; B.prog = m.progreso; B.historial = B.progreso = true; }
        else if(!sesionActual){ B.error = 'sesion'; return B; }
        else {
          const uid = sesionActual.user.id, perfil = perfilActivo;
          const leer = async campos => { const out = []; for(let d=0;;d+=1000){ const {data, error} = await sb.from('mi_biblioteca').select(campos).eq('user_id', uid).eq('perfil_id', perfil).order('id', {ascending:true}).range(d, d+999); if(error) throw error; out.push(...(data||[])); if(!data || data.length<1000) return out; } };
          const base = 'tmdb_id,tipo,titulo,poster_path,anio,visto,pendiente,puntuacion,episodios_vistos,creado_en,actualizado_en';
          try{ B.filas = await leer(base + ',historial'); B.historial = true; }
          catch(e){ try{ B.filas = await leer(base); }catch(e2){ B.error = 'red'; return B; } }
          try{ const {data, error} = await sb.from('mi_progreso').select('tmdb_id,tipo,pos_seg,actualizado').eq('user_id', uid).eq('perfil_id', perfil).order('actualizado', {ascending:false}).limit(1000); if(!error){ B.prog = data||[]; B.progreso = true; } }catch(e){}
          if(_ciIdent()!==ident) return B;
        }
        B.mapa = ciBiblioteca(B.filas, B.prog);
        B.historialFechas = B.filas.some(f=>f.historial && Array.isArray(f.historial.v) && f.historial.v.some(x=>x && x.f));
        B.listo = true;
        return B;
      })().finally(()=>{ B.cargando = null; });
      return B.cargando;
    }
    const _ciInfoDe = (tipo, id) => _ciPrueba() ? (ciMuestraPrueba().infos[`${tipo}:${id}`] || null) : (typeof _infoCompleta==='function' ? _infoCompleta(tipo, id) : null);
    let _ciDirCache = null;
    function _ciDirFiables(){
      if(!_ciBib || !_ciBib.listo) return new Map();
      if(_ciDirCache && _ciDirCache.b===_ciBib) return _ciDirCache.m;
      _ciDirCache = {b:_ciBib, m:ciDirectoresFiables(_ciBib.filas, _ciInfoDe)};
      return _ciDirCache.m;
    }
    // ¿Hay modelo «Para ti» para este perfil?
    const _ciHayModelo = () => _ciPrueba() || !!(window._modeloNota && window._modeloNota.fit && window._modeloNota.uid===sesionActual?.user?.id && window._modeloNota.perfil===perfilActivo);
    // Datos disponibles para las plantillas (requisitos)
    async function _ciDisponibles(){
      const prueba = _ciPrueba(), sesion = prueba || !!sesionActual;
      if(sesion && !prueba){ try{ await _modeloNotaObtener(); }catch(e){} }
      const B = sesion ? await _ciCargarBib() : null, ok = !!(B && B.listo);
      return {sesion, modelo:_ciHayModelo(), biblioteca:ok, progreso: ok && B.progreso, historialFechas: ok && !!B.historialFechas, directores: ok && _ciDirFiables().size>0};
    }

    // ── Datos: candidatos y su caché en memoria ──
    // La caché va por cuenta+perfil, colección y reglas: un cambio de perfil nunca enseña lo del anterior.
    // Las excepciones manuales no forman parte de la clave: incluir o excluir se reevalúa sin red.
    const _ciCache = new Map();
    const _ciTv = {};   // 'tv:id' → {dur (capítulo), estado, temporadas, total}
    // cuenta+perfil | región | colección | reglas (la «revisión» que decide el resultado; las excepciones se reevalúan sin red)
    const _ciClaveCache = def => `${_ciIdent()}|ES|${def.id||'borrador'}|${JSON.stringify([def.all, def.any, def.except, def.fuente, def.sort])}`;
    const _CI_CACHE_MAX = 40;
    const _ciRutaRama = (rama, pg) => `/discover/${rama.tipo}&language=es-ES&${Object.entries(rama.params).map(([k,v])=>`${k}=${v}`).join('&')}&page=${pg}`;
    function _ciCandidato(x, tipo, pos){
      const f = x.release_date || x.first_air_date || '';
      return {tipo, id:x.id, titulo:x.title||x.name||'', poster:x.poster_path||null, fecha:f, anio: f ? Number(f.slice(0,4)) : null,
        generos: Array.isArray(x.genre_ids) ? x.genre_ids : null, notaPublica: x.vote_average!=null ? x.vote_average : null,
        votos: x.vote_count!=null ? x.vote_count : null, idioma: x.original_language || null,
        paises: Array.isArray(x.origin_country) && x.origin_country.length ? x.origin_country : null, pos, _raw:x};
    }
    const _ciCandidatoBib = (f, pos) => ({tipo:f.tipo, id:Number(f.tmdb_id), titulo:f.titulo||'', poster:f.poster_path||null, anio:f.anio||null, fecha:f.anio ? `${f.anio}-01-01` : '', pos});
    const _ciTvDeDetalle = d => {
      const cap = (d.episode_run_time||[])[0] || (d.last_episode_to_air||{}).runtime || null;
      const estado = {'Ended':'ended', 'Returning Series':'returning', 'Canceled':'canceled', 'In Production':'production', 'Planned':'production'}[d.status] || null;
      return {dur:cap, estado, temporadas:d.number_of_seasons||null, total: cap && d.number_of_episodes ? cap * d.number_of_episodes : null};
    };
    function _ciContexto(){
      const bib = k => _ciBib && _ciBib.listo ? _ciBib.mapa.get(k) : undefined;
      const valorBib = (campo, c) => {
        if(campo==='abandoned') return c.tipo==='tv' && !_ciPrueba() && typeof esAbandonada==='function' ? esAbandonada(c.id) : false;
        if(!_ciBib || !_ciBib.listo) return null;
        const b = bib(ciClave(c));
        if(!b) return campo==='started' ? false : null;
        return b[campo] ?? null;
      };
      if(_ciPrueba()){
        const m = ciMuestraPrueba(), v = window._ciPruebaVistos || (window._ciPruebaVistos = new Set());
        const dirs = _ciDirFiables();
        return {valor:(campo, c)=>{
          const k = ciClave(c);
          if(campo==='watched'){ const b = bib(k); return v.has(k) || !!(b && b.visto); }
          if(campo==='dismissed') return false;
          if(campo==='inWatchlist'){ const b = bib(k); return !!(b && b.pendiente); }
          if(campo==='predicted') return m.prevista[k] ?? null;
          if(campo==='runtimeMinutes') return m.duracion[k] ?? null;
          if(campo==='favoriteDirector') return Array.isArray(c.directores) ? c.directores.some(id=>dirs.has(id)) : null;
          if(CI_CAMPOS[campo] && CI_CAMPOS[campo].bib) return valorBib(campo, c);
          return ciValorBasico(campo, c);
        }};
      }
      const info = c => typeof _infoCompleta==='function' ? _infoCompleta(c.tipo, c.id) : null;
      return {
        // restricciones del perfil: lo que ocultaste no sale nunca (ni incluido a mano)
        permitido: c => !(typeof esOculta==='function' && esOculta(c.id, c.tipo)),
        valor: (campo, c) => {
          if(CI_CAMPOS[campo] && CI_CAMPOS[campo].bib) return valorBib(campo, c);
          const b = ciValorBasico(campo, c);
          switch(campo){
            case 'watched': return (window.idsVistosSet||new Set()).has(`${c.id}-${c.tipo}`);
            case 'inWatchlist': return window._descPend ? window._descPend.has(`${c.id}-${c.tipo}`) : null;
            case 'dismissed': return typeof esOculta==='function' ? esOculta(c.id, c.tipo) : false;
            // solo la nota exacta (con los datos completos del título), sin redondear; si falta, queda pendiente
            case 'predicted': return typeof _notaExacta==='function' ? _notaExacta({id:c.id, _tipo:c.tipo}) : null;
            case 'runtimeMinutes': { if(c.tipo==='tv') return (_ciTv[`tv:${c.id}`]||{}).dur ?? null; const i = info(c); return i && i.r ? i.r : null; }
            case 'totalMinutes': { if(c.tipo==='tv') return (_ciTv[`tv:${c.id}`]||{}).total ?? null; const i = info(c); return i && i.r ? i.r : null; }
            case 'seriesStatus': return c.tipo==='tv' ? ((_ciTv[`tv:${c.id}`]||{}).estado ?? null) : 'movie';
            case 'seasons': { if(c.tipo!=='tv') return 0; const t = _ciTv[`tv:${c.id}`]; if(t && t.temporadas) return t.temporadas; const i = info(c); return i && i.ns ? i.ns : null; }
            case 'directorIds': { const i = info(c); return i ? (i.d ? [i.d.id] : []) : null; }
            case 'favoriteDirector': { const i = info(c); if(!i) return null; return !!(i.d && _ciDirFiables().has(i.d.id)); }
            case 'castIds': { const i = info(c); return i && i.v ? (i.a||[]).map(a=>a.id) : null; }
            case 'originCountry': { const i = info(c); return i && Array.isArray(i.p) && i.p.length ? i.p : b; }
            case 'genreIds': { if(b) return b; const i = info(c); return i && Array.isArray(i.g) ? i.g : null; }
            case 'year': { if(b!=null) return b; const i = info(c); return i && i.y ? i.y : null; }
            case 'voteAverage': { if(b!=null) return b; const i = info(c); return i && i.vc ? i.va : null; }
            case 'voteCount': { if(b!=null) return b; const i = info(c); return i ? i.vc : null; }
            case 'originalLanguage': { if(b) return b; const i = info(c); return i ? i.l : null; }
          }
          return b;
        }
      };
    }
    // Campos que solo se resuelven con la ficha completa (los demás no se arreglan pidiéndola)
    const _CI_CON_FICHA = new Set(['runtimeMinutes','totalMinutes','seriesStatus','seasons','directorIds','castIds','originCountry','genreIds','year','voteAverage','voteCount','originalLanguage','favoriteDirector','predicted']);
    // Pide la ficha de los siguientes pendientes (60 por tanda, 6 a la vez). Devuelve cuántos pidió.
    async function _ciCompletar(def, S){
      const ev = ciEvaluar(def, S.candidatos, _ciContexto());
      const faltan = ev.pendientes.filter(p=>p.faltan.some(f=>_CI_CON_FICHA.has(f)) && !S.pedidos.has(ciClave(p.c))).map(p=>p.c).slice(0, 60);
      if(!faltan.length || _ciPrueba()) return 0;
      faltan.forEach(c=>S.pedidos.add(ciClave(c)));
      await _fetchEnLotes(faltan, async c=>{
        try{
          const pak = await _fetchDetalleYCreditos(c.tipo, c.id);
          const info = _infoDesdePak(c.tipo, pak); if(info) _piGuardar(c.tipo, c.id, info);
          if(c.tipo==='tv' && pak && pak.detalle) _ciTv[`tv:${c.id}`] = _ciTvDeDetalle(pak.detalle);
        }catch(e){}
      }, 6);
      return faltan.length;
    }
    const _ciQuedanPorCompletar = (def, S, ev) => !_ciPrueba() && ev.pendientes.some(p=>p.faltan.some(f=>_CI_CON_FICHA.has(f)) && !S.pedidos.has(ciClave(p.c)));

    // Candidatos de otra colección (manual o inteligente)
    async function _ciCandidatosColeccion(def, pila){
      const ref = def.fuente.ref || '';
      if(ref.startsWith('manual:')){
        const col = (window.misColecciones||[]).find(c=>String(c.id)===ref.slice(7));
        if(!col) return {error:'origen-falta'};
        return {candidatos: col.items.filter(x=>x && x.id!=null && (x.tipo==='movie'||x.tipo==='tv')).map((x,i)=>({tipo:x.tipo, id:Number(x.id), titulo:x.t||'', poster:x.poster||null, anio:x.y||null, fecha:x.f||'', pos:i}))};
      }
      const id = ref.slice(6), todas = ciLeer(), mapa = new Map(todas.map(d=>[d.id, d]));
      if(def.id) mapa.set(def.id, def);
      if((def.id && ciHayCiclo(mapa, def.id)) || (pila||[]).includes(id)) return {error:'ciclo'};
      const otra = mapa.get(id); if(!otra) return {error:'origen-falta'};
      const S2 = await _ciCargar(otra, false, [...(pila||[]), def.id||'borrador']);
      if(S2.error) return {error:S2.error};
      const ev = ciEvaluar(otra, S2.candidatos, _ciContexto());
      return {candidatos: ev.entran.map((x,i)=>({...x, _manual:undefined, _k:undefined, _pos:undefined, _prevista:undefined, pos:i})), fin:S2.fin};
    }

    // Trae (más) candidatos y completa los datos de los que lo necesitan. Devuelve el estado en caché.
    async function _ciCargar(def, mas, pila){
      const ck = _ciClaveCache(def), ident = _ciIdent();
      let S = _ciCache.get(ck);
      if(S && S.cargando) return S.cargando;
      if(S && !mas && S.candidatos.length) return S;   // un error no se queda guardado: al volver se reintenta
      if(!S){
        S = {ramas:null, candidatos:[], ya:new Set(), pedidos:new Set(), fin:false, error:null, fallos:0, t:0}; _ciCache.set(ck, S);
        // memoria acotada: se suelta lo más antiguo (nunca lo que se está cargando)
        if(_ciCache.size > _CI_CACHE_MAX) for(const [k, v] of _ciCache){ if(_ciCache.size <= _CI_CACHE_MAX) break; if(k!==ck && !v.cargando) _ciCache.delete(k); }
      }
      S.cargando = (async()=>{
        if(!_ciPrueba() && !sesionActual){ S.error = 'sesion'; return S; }
        if(_ciUsaBib(def) || _ciUsa(def, 'favoriteDirector')) await _ciCargarBib();
        if(_ciUsa(def, 'predicted') && !_ciPrueba()){ try{ await _modeloNotaObtener(); }catch(e){} }
        if(_ciUsa(def, 'inWatchlist') && !_ciPrueba() && typeof _descCargarPendientes==='function'){ try{ await _descCargarPendientes(); }catch(e){} }
        if(_ciIdent()!==ident) return S;
        const tipoF = def.fuente.tipo;
        // ── orígenes sin consultas al catálogo ──
        if(tipoF==='pendientes' || tipoF==='historial'){
          if(!_ciBib || !_ciBib.listo){ S.error = (_ciBib && _ciBib.error) || 'red'; return S; }
          if(!S.candidatos.length) S.candidatos = _ciBib.filas.filter(f=>tipoF==='pendientes' ? (f.pendiente && !f.visto) : f.visto).map((f,i)=>_ciCandidatoBib(f, i));
          S.fin = true; S.error = null;
          await _ciCompletar(def, S); S.t = Date.now(); return S;
        }
        if(tipoF==='coleccion'){
          const r = await _ciCandidatosColeccion(def, pila);
          if(r.error){ S.error = r.error; return S; }
          S.candidatos = r.candidatos; S.fin = true; S.error = null;
          await _ciCompletar(def, S); S.t = Date.now(); return S;
        }
        // ── catálogo ──
        if(_ciPrueba()){ const m = ciMuestraPrueba(); S.candidatos = m.candidatos; S.fin = true; S.error = null; S.t = Date.now(); return S; }
        if(!S.ramas) S.ramas = ciPlanConsultas(def).ramas.map(r=>({...r, pg:0, paginas:0, fin:false}));
        const vivas = S.ramas.filter(r=>!r.fin);
        if(!vivas.length){ S.fin = true; if(mas) await _ciCompletar(def, S); S.t = Date.now(); return S; }
        // primera tanda ~5 páginas en total; después 3; como mucho 10 peticiones a la vez
        const porRama = Math.max(1, Math.ceil((S.candidatos.length ? 3 : 5) / vivas.length));
        const tareas = [];
        vivas.forEach(r=>{ const n = !r.paginas && vivas.length>1 ? Math.min(porRama, 2) : porRama;   // sin saber cuántas páginas hay, pocas
          const hasta = Math.min(r.pg + n, r.paginas || r.pg + n, 40); for(let p=r.pg+1; p<=hasta && tareas.length<10; p++) tareas.push({r, p}); });
        let fallos = 0;
        const res = await Promise.all(tareas.map(t=>_tmdbJson(_ciRutaRama(t.r, t.p)).then(d=>({t, d}), ()=>{ fallos++; return {t, d:null}; })));
        if(_ciIdent()!==ident) return S;
        S.fallos = fallos;
        const ok = res.filter(x=>x.d);
        if(!ok.length){ S.error = 'red'; return S; }
        S.error = null;
        // en orden de rama y página: las ramas O se unen antes de filtrar
        ok.sort((a,b)=>(S.ramas.indexOf(a.t.r)-S.ramas.indexOf(b.t.r)) || (a.t.p-b.t.p)).forEach(({t, d})=>{
          t.r.pg = Math.max(t.r.pg, t.p);
          if(d.total_pages!=null) t.r.paginas = d.total_pages;
          (d.results||[]).forEach(x=>{
            const k = `${t.r.tipo}:${x.id}`;
            if(!x.poster_path || S.ya.has(k)) return;   // el mismo título en dos páginas o dos ramas: una sola tarjeta
            S.ya.add(k); S.candidatos.push(_ciCandidato(x, t.r.tipo, S.candidatos.length));
          });
        });
        S.ramas.forEach(r=>{ if(r.paginas && r.pg >= Math.min(r.paginas, 40)) r.fin = true; if(r.paginas===0 && r.pg>0) r.fin = true; });
        S.fin = S.ramas.every(r=>r.fin);
        await _ciCompletar(def, S);   // solo los que siguen en juego (lo descartado no pide nada)
        S.t = Date.now();
        return S;
      })().finally(()=>{ S.cargando = null; });
      return S.cargando;
    }
    // Evaluación local (sin red) con lo que hay en caché
    function _ciEvaluarCache(def){
      const S = _ciCache.get(_ciClaveCache(def)); if(!S) return null;
      return {S, ev: ciEvaluar(def, S.candidatos, _ciContexto())};
    }

    // ── Estado y textos de la evaluación ──
    function _ciEstadoTexto(def, S, ev){
      if(!S) return {clase:'', txt:'Cargando…'};
      if(S.error==='sesion') return {clase:'insuf', txt:'Inicia sesión para consultar el catálogo.'};
      if(S.error==='ciclo') return {clase:'error', txt:'El origen vuelve a esta misma colección.'};
      if(S.error==='origen-falta') return {clase:'error', txt:'La colección de origen ya no existe.'};
      if(S.error==='red' && !S.candidatos.length) return {clase:'error', txt:'Sin conexión.', reintentar:true};
      if(_ciUsa(def, 'predicted') && !_ciHayModelo()) return {clase:'insuf', txt:'Datos insuficientes: «Para ti» necesita más valoraciones en este perfil.'};
      const n = ev.entran.length + ev.recortadas, p = ev.pendientes.length, man = ev.entran.filter(x=>x._manual==='incluida').length;
      const completar = S.fin && _ciQuedanPorCompletar(def, S, ev);
      const partes = [];
      if(!S.fin) partes.push(`${n} ${n===1?'coincidencia':'coincidencias'} entre ${ev.revisados} títulos revisados`);
      else partes.push(n ? `${n} ${n===1?'coincidencia':'coincidencias'}` : (p ? 'Ninguna confirmada todavía' : 'Ninguna coincidencia'));
      if(man) partes.push(`${man} incluida${man===1?'':'s'} a mano`);
      if(p) partes.push(`${p} pendiente${p===1?'':'s'} de evaluar`);
      if(ev.recortadas) partes.push(`se muestran ${ev.entran.length}`);
      if(S.error==='red') partes.push(`sin conexión: copia de las ${new Date(S.t).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}`);
      else if(S.fallos) partes.push('alguna página no respondió');
      return {clase: !S.fin ? 'parcial' : n ? '' : 'vacio', txt: partes.join(' · '), mas: !S.fin, completar};
    }
    const _ciMotivo = {runtimeMinutes:'duración', totalMinutes:'duración total', seriesStatus:'estado de emisión', seasons:'temporadas', predicted:'nota «Para ti»', genreIds:'géneros', year:'año',
      voteAverage:'nota pública', voteCount:'votos', directorIds:'director', castIds:'reparto', originCountry:'país', originalLanguage:'idioma', inWatchlist:'Mi lista',
      favoriteDirector:'director', personalRating:'tu nota', addedDaysAgo:'fecha en tu lista', lastWatchedDaysAgo:'fecha de visionado', daysSinceActivity:'última actividad'};

    // Tarjeta. modo: 'dentro' (se puede excluir) · 'pend' (se puede incluir) · 'excl' (se puede restablecer) · 'prev' (vista previa)
    function _ciTarjeta(c, i, lista, modo, pie){
      const prueba = _ciPrueba(), k = ciClave(c);
      const prev = c._prevista!=null ? `<span class="prev-badge${c._prevista>=8?' alta':''}" title="Nota «Para ti» ${_ciNf(c._prevista)}">${_ciNf(c._prevista)}</span>` : '';
      const img = c.poster ? `<img loading="lazy" src="https://image.tmdb.org/t/p/w342${c.poster}" alt="">` : `<span class="ci-sin-poster">${_escHtml(c.titulo||k)}</span>`;
      const marca = (c._manual==='incluida' ? '<span class="ci-manual">Incluida</span>' : c._manual==='excluida' ? '<span class="ci-manual excl">Excluida</span>' : '')
        + (modo==='dentro' && window._ciNuevasVista && window._ciNuevasVista.has(k) ? '<span class="ci-marca-nueva">Nueva</span>' : '');
      const accs = [`<button type="button" class="ci-por-que" onclick="event.stopPropagation();ciPorQue('${lista}',${i})" aria-label="Por qué aparece aquí">?</button>`];
      if(prueba && modo!=='excl' && modo!=='prev') accs.push(`<button type="button" onclick="event.stopPropagation();ciPruebaVisto('${k}')">Marcar vista</button>`);
      if(modo==='dentro') accs.push(c._manual==='incluida'
        ? `<button type="button" onclick="event.stopPropagation();ciExcepcion('${k}','reset')">Restablecer</button>`
        : `<button type="button" onclick="event.stopPropagation();ciExcepcion('${k}','excluir')" aria-label="Excluir de esta colección">Excluir</button>`);
      if(modo==='pend') accs.push(`<button type="button" onclick="event.stopPropagation();ciExcepcion('${k}','incluir')">Incluir siempre</button>`);
      if(modo==='excl') accs.push(`<button type="button" onclick="event.stopPropagation();ciExcepcion('${k}','reset')">Restablecer</button>`);
      if(modo==='prev' && window._ciBorrador && window._ciBorrador.paso===1) accs.push(`<button type="button" onclick="event.stopPropagation();ciEdPortada('${k}')">${window._ciBorrador.def.portada && window._ciBorrador.def.portada.k===k ? 'Portada ✓' : 'Portada'}</button>`);
      return `<div class="desc-card ci-card" data-ci="${_escHtml(k)}" onclick="ciAbrirTitulo('${lista}', ${i})">
        <div class="desc-poster">${img}${prev}${marca}${c.tipo==='tv' ? '<span class="cinta-serie">Serie</span>' : ''}</div>
        <div class="desc-t">${_escHtml(c.titulo||'')}</div>
        <div class="desc-m">${[c.anio, c.notaPublica ? `★ ${Number(c.notaPublica).toFixed(1)}` : ''].filter(Boolean).join(' · ')}</div>${pie||''}<div class="ci-card-acc">${accs.join('')}</div></div>`;
    }
    function ciAbrirTitulo(lista, i){
      const c = (window[lista]||[])[i]; if(!c) return;
      if(_ciPrueba()){ _aviso('Título de prueba: no tiene ficha'); return; }
      abrirDetalle({...(c._raw||{}), id:c.id, _tipo:c.tipo, title:c.titulo, poster_path:c.poster, release_date:c.fecha || (c.anio ? `${c.anio}-01-01` : '')});
    }
    function _ciPintarResultado(cont, def, S, ev, max){
      const e = _ciEstadoTexto(def, S, ev);
      const entran = max ? ev.entran.slice(0, max) : ev.entran;
      const listaVar = max ? '_ciPrevLista' : '_ciLista';
      window[listaVar] = entran; window[listaVar+'Def'] = def;
      const pend = ev ? ev.pendientes : [], excl = ev ? ev.excluidas : [];
      window[listaVar+'Pend'] = pend.map(p=>p.c); window[listaVar+'PendDef'] = def;
      window[listaVar+'Excl'] = excl; window[listaVar+'ExclDef'] = def;
      const otra = max ? 'ciEditorPrevisualizar(true)' : 'ciRecargar()';
      cont.innerHTML = `
        <div class="ci-estado ${e.clase}" role="status">${_escHtml(e.txt)}${e.reintentar ? ` <button type="button" class="ci-link" onclick="${otra}">Reintentar</button>` : ''}</div>
        ${entran.length ? `<div class="desc-rejilla ci-rejilla">${entran.map((c,i)=>_ciTarjeta(c, i, listaVar, max ? 'prev' : 'dentro')).join('')}</div>` : ''}
        ${max && ev && ev.entran.length>max ? `<div class="ci-mas-n">+${ev.entran.length-max} más</div>` : ''}
        ${pend.length && !max ? `<details class="ci-pend"><summary>Pendientes de evaluar · ${pend.length}</summary>
          <div class="desc-rejilla ci-rejilla">${pend.map((p,i)=>_ciTarjeta(p.c, i, listaVar+'Pend', 'pend', `<div class="ci-falta">Falta: ${p.faltan.map(f=>_ciMotivo[f]||f).join(', ')}</div>`)).join('')}</div></details>` : ''}
        ${excl.length && !max ? `<details class="ci-pend"><summary>Excluidas a mano · ${excl.length}</summary>
          <div class="desc-rejilla ci-rejilla">${excl.map((c,i)=>_ciTarjeta(c, i, listaVar+'Excl', 'excl')).join('')}</div></details>` : ''}
        ${e.mas && !max ? `<button type="button" class="cta-btn cta-sec ci-btn-mas" onclick="ciRevisarMas()">Revisar más títulos</button>` : ''}
        ${e.completar && !max ? `<button type="button" class="cta-btn cta-sec ci-btn-mas" onclick="ciRevisarMas()">Completar datos</button>` : ''}`;
    }

    // ── «Por qué aparece aquí» ──
    function ciPorQue(lista, i){
      const c = (window[lista]||[])[i], def = window[lista+'Def']; if(!c || !def) return;
      const x = ciExplicar(def, c, _ciContexto()), ns = _ciNombres(def), k = ciClave(c);
      const marca = r => r===true ? '<b class="si" aria-label="Sí">✓</b>' : r===false ? '<b class="no" aria-label="No">✕</b>' : '<b class="nd" aria-label="Sin dato">?</b>';
      // en «Excepto», no cumplirse es lo bueno: verde «no», rojo «sí → fuera»
      const marcaExc = r => r===true ? '<b class="no" aria-label="Se cumple: fuera">sí</b>' : r===false ? '<b class="si" aria-label="No se cumple">no</b>' : '<b class="nd" aria-label="Sin dato">?</b>';
      const sec = (g, titulo) => { const f = x.grupos.filter(r=>r.grupo===g); return f.length ? `<div class="ci-pq-g"><span class="ci-ed-k">${titulo}</span>${f.map(r=>`<div class="ci-pq-f">${g==='except' ? marcaExc(r.r) : marca(r.r)}<span>${_escHtml(ciDescribir(r.cond, ns))}</span></div>`).join('')}</div>` : ''; };
      const manual = def.include.some(z=>z.k===k) ? 'Incluida a mano' : def.exclude.some(z=>z.k===k) ? 'Excluida a mano' : '';
      const veredicto = manual || (x.r===true ? 'Cumple las reglas' : x.r===false ? 'No cumple las reglas' : `Falta: ${x.faltan.map(f=>_ciMotivo[f]||f).join(', ')}`);
      _ciHoja(`<h3>${_escHtml(c.titulo||k)}</h3><div class="ci-pq-v ${manual ? 'man' : x.r===true ? 'si' : x.r===false ? 'no' : 'nd'}">${_escHtml(veredicto)}</div>
        ${sec('all','Todas')}${sec('any','Alguna')}${sec('except','Excepto · si se cumple, fuera')}`);
    }
    function _ciHoja(html){
      let h = document.getElementById('ci-hoja');
      if(!h){ h = document.createElement('div'); h.id = 'ci-hoja'; h.className = 'ci-hoja-fondo'; h.addEventListener('click', e=>{ if(e.target===h) ciCerrarHoja(); }); document.body.appendChild(h); }
      h.innerHTML = `<div class="ci-hoja" role="dialog" aria-modal="true">${html}<button type="button" class="cta-btn cta-sec ci-hoja-cerrar" onclick="ciCerrarHoja()">Cerrar</button></div>`;
      h.classList.add('abierta');
      const b = h.querySelector('.ci-hoja-cerrar'); if(b) b.focus();
      document.addEventListener('keydown', _ciHojaEsc);
    }
    const _ciHojaEsc = e => { if(e.key==='Escape') ciCerrarHoja(); };
    function ciCerrarHoja(){ const h = document.getElementById('ci-hoja'); if(h) h.classList.remove('abierta'); document.removeEventListener('keydown', _ciHojaEsc); }

    // ── Excepciones manuales: incluir siempre · excluir de esta colección · restablecer regla automática ──
    function _ciAplicarExcepcion(id, k, accion, datos){
      const l = ciLeer(), d = l.find(x=>x.id===id); if(!d) return null;
      const antes = {include:d.include.slice(), exclude:d.exclude.slice()};
      d.include = d.include.filter(x=>x.k!==k); d.exclude = d.exclude.filter(x=>x.k!==k);
      const meta = datos || {};
      if(accion==='incluir') d.include.push({k, t:meta.t||'', y:meta.y||null, poster:meta.poster||null});
      if(accion==='excluir') d.exclude.push({k, t:meta.t||'', poster:meta.poster||null});
      d.editada = Date.now();
      return _ciEscribir(l) ? {d, antes} : null;
    }
    function ciExcepcion(k, accion){
      const id = window._ciActual; if(!id) return;
      const todas = [...(window._ciLista||[]), ...(window._ciListaPend||[]), ...(window._ciListaExcl||[])];
      const c = todas.find(x=>ciClave(x)===k) || {};
      const r = _ciAplicarExcepcion(id, k, accion, {t:c.titulo, y:c.anio, poster:c.poster}); if(!r) return;
      _ciReevaluar();
      const txt = {incluir:'Incluida siempre', excluir:'Excluida de esta colección', reset:'Vuelve a decidir la regla'}[accion];
      _avisoDeshacer(`${txt}${c.titulo ? ': «'+c.titulo+'»' : ''}`, async ()=>{
        const l = ciLeer(), d = l.find(x=>x.id===id); if(!d) return;
        d.include = r.antes.include; d.exclude = r.antes.exclude; _ciEscribir(l); _ciReevaluar();
      });
    }
    // Desde la ficha (ventana «Colección»): filas de las inteligentes
    function ciFilasFicha(){
      const p = typeof peliculaActual!=='undefined' ? peliculaActual : null; if(!p) return '';
      const l = ciLeer(); if(!l.length) return '';
      const k = `${p._tipo}:${p.id}`;
      return `<div class="col-ov-sec">Inteligentes</div>` + l.map(d=>{
        const inc = d.include.some(x=>x.k===k), exc = d.exclude.some(x=>x.k===k);
        return `<div class="col-ov-fila ci-ov-fila"><span class="col-ov-emoji">${_escHtml(d.emoji)}</span><span class="col-ov-nombre">${_escHtml(d.nombre)}<small>${inc ? 'Incluida siempre' : exc ? 'Excluida' : 'La regla decide'}</small></span>
          <span class="ci-ov-acc">${inc||exc ? `<button type="button" onclick="ciExcepcionFicha('${d.id}','reset')">Restablecer</button>` : `<button type="button" onclick="ciExcepcionFicha('${d.id}','incluir')">Incluir</button><button type="button" onclick="ciExcepcionFicha('${d.id}','excluir')">Excluir</button>`}</span></div>`;
      }).join('');
    }
    function ciExcepcionFicha(id, accion){
      const p = peliculaActual; if(!p) return;
      _ciAplicarExcepcion(id, `${p._tipo}:${p.id}`, accion, {t:p.title||p.name||'', y:Number((p.release_date||p.first_air_date||'').slice(0,4))||null, poster:p.poster_path||null});
      if(typeof _colPintarLista==='function') _colPintarLista();
    }

    // ── Vista de una colección inteligente ──
    async function ciAbrir(id){
      const def = _ciPorId(id); if(!def){ _aviso('Esa colección ya no existe', true); abrirMisColecciones(); return; }
      // lo que llegó desde la última vez se marca «Nueva» en esta visita
      if(window._ciActual!==def.id || !document.getElementById('p-ci').classList.contains('activa')) window._ciNuevasVista = new Set(_ciNuevasDe(def.id));
      window._ciActual = def.id;
      irA('p-ci');
      _ciPintarCabecera(def);
      const cont = document.getElementById('ci-res');
      if(!def.activa){ cont.innerHTML = `<div class="ci-estado vacio" role="status">Desactivada</div><button type="button" class="cta-btn ci-btn-mas" onclick="ciActivar('${def.id}', true)">Activar</button>`; return; }
      const cache = _ciEvaluarCache(def);
      if(cache) _ciPintarResultado(cont, def, cache.S, cache.ev);   // la última copia válida mientras se actualiza
      else cont.innerHTML = `<div class="ci-estado" role="status">Cargando…</div><div class="desc-rejilla ci-rejilla">${Array(6).fill('<div class="desc-card"><div class="desc-poster skeleton"></div></div>').join('')}</div>`;
      await _ciRefrescarVista(def, false);
    }
    async function _ciRefrescarVista(def, mas){
      const ident = _ciIdent(), id = def.id;
      try{
        const S = await _ciCargar(def, mas);
        if(mas && S && S.fin && !S.ramas) await _ciCompletar(def, S);   // Mi lista, Vistas, otra colección: completar datos
      }catch(e){}
      // si cambió el perfil, la colección o la pantalla mientras se cargaba, no se pinta nada
      if(_ciIdent()!==ident || window._ciActual!==id || !document.getElementById('p-ci').classList.contains('activa')) return;
      const d = _ciPorId(id) || def, c = _ciEvaluarCache(d);
      if(c){
        _ciRegistrar(d, c.S, c.ev, true);
        _ciPintarResultado(document.getElementById('ci-res'), d, c.S, c.ev);
        if(!c.S.error){ _ciMarcarVista(d, c.ev); _ciNuevasLimpiar(d.id); }
      }
    }
    const _ciOrigenTxt = def => def.origen && def.origen.tipo==='frase' ? `«${def.origen.nombre}»` : def.origen && def.origen.tipo==='busqueda' ? `Búsqueda «${def.origen.nombre}»` : def.origen && def.origen.tipo==='plantilla' ? (def.origen.nombre || 'Plantilla') : '';
    const _ciIcono = d => `<span class="ci-cab-emoji"${d.portada && d.portada.poster ? ` style="background-image:url(https://image.tmdb.org/t/p/w185${d.portada.poster})"` : ''}>${d.portada && d.portada.poster ? '' : _escHtml(d.emoji)}</span>`;
    function _ciPintarCabecera(def){
      document.getElementById('ci-titulo-header').textContent = def.nombre;
      const origen = _ciOrigenTxt(def);
      const cab = document.getElementById('ci-cab');
      cab.style.setProperty('--ci-color', CI_COLOR_HEX[def.color] || CI_COLOR_HEX.rojo);
      cab.innerHTML = `
        <div class="ci-cab-fila">${_ciIcono(def)}<div class="ci-cab-t"><div class="ci-cab-k">Inteligente${origen ? ' · '+_escHtml(origen) : ''}${_ciPrueba() ? ' · <b class="ci-prueba-tag">Datos de prueba</b>' : ''}</div><h3>${_escHtml(def.nombre)}</h3>${def.descripcion ? `<p class="ci-cab-d">${_escHtml(def.descripcion)}</p>` : ''}</div></div>
        <div class="ci-reglas">${_ciResumen(def).map(t=>`<span>${_escHtml(t)}</span>`).join('')}${_ciExtraChips(def).map(t=>`<span class="ci-prov">${_escHtml(t)}</span>`).join('')}</div>
        <div class="ci-acc">
          <button type="button" onclick="ciEditar('${def.id}')"><svg viewBox="0 0 24 24"><path d="M4 20l1-4 11-11 3 3-11 11-4 1Z"/></svg>Editar</button>
          <button type="button" class="${def.inicio.fijada ? 'on' : ''}" aria-pressed="${def.inicio.fijada}" onclick="ciFijarInicio('${def.id}', ${!def.inicio.fijada})"><svg viewBox="0 0 24 24"><path d="M9 4h6l-1 5 3 3v2H7v-2l3-3zM12 14v6"/></svg>${def.inicio.fijada ? 'En Inicio' : 'Fijar en Inicio'}</button>
          <button type="button" onclick="ciDuplicar('${def.id}')"><svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>Duplicar</button>
          <button type="button" onclick="ciEliminar('${def.id}')"><svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>Eliminar</button>
        </div>`;
    }
    // Filtros que solo resuelve el catálogo (no se comprueban en el dispositivo)
    function _ciExtraChips(def){
      const x = def.fuente.filtros, out = [];
      if(x.plats && x.plats.length) out.push(x.plats.map(id=>id==='gratis' ? 'Gratis' : ((typeof DESC_PLATAFORMAS!=='undefined' && DESC_PLATAFORMAS.find(([p])=>p===id))||[])[1] || `Plataforma ${id}`).join(', '));
      if(x.pop) out.push({conocidas:'Muy conocidas', indie:'Menos conocidas', ocultas:'Casi ocultas'}[x.pop]);
      if(x.estado) out.push({sincancel:'Sin canceladas', final:'Terminadas', emision:'En emisión', cancel:'Canceladas'}[x.estado]);
      if(x.mini) out.push('Miniseries');
      return out;
    }
    function ciRevisarMas(){ const def = _ciPorId(window._ciActual); if(def){ document.querySelectorAll('#ci-res .ci-btn-mas').forEach(b=>{ b.disabled = true; b.textContent = 'Revisando…'; }); _ciRefrescarVista(def, true); } }
    function ciRecargar(){ const def = _ciPorId(window._ciActual); if(def){ _ciCache.delete(_ciClaveCache(def)); ciAbrir(def.id); } }
    function ciActivar(id, si){
      const l = ciLeer(), d = l.find(x=>x.id===id); if(!d) return;
      d.activa = !!si; d.editada = Date.now();
      if(!_ciEscribir(l)) return;
      if(document.getElementById('p-ci').classList.contains('activa')) ciAbrir(id); else _ciPintarLista();
      _avisoDeshacer(si ? `«${d.nombre}» activada` : `«${d.nombre}» desactivada`, async ()=>ciActivar(id, !si));
    }
    // Reevaluar sin red (al volver de una ficha, al cambiar «visto», una excepción o el perfil)
    function _ciReevaluar(){
      const p = document.getElementById('p-ci');
      if(p && p.classList.contains('activa') && window._ciActual){
        const def = _ciPorId(window._ciActual);
        if(!def){ abrirMisColecciones(); return; }
        if(!def.activa){ ciAbrir(def.id); return; }
        const c = _ciEvaluarCache(def);
        if(c) _ciPintarResultado(document.getElementById('ci-res'), def, c.S, c.ev); else ciAbrir(def.id);
      }
      const l = document.getElementById('p-colecciones'); if(l && l.classList.contains('activa')) _ciPintarLista();
      const ed = document.getElementById('p-ci-editor'); if(ed && ed.classList.contains('activa') && window._ciBorrador && window._ciBorrador.paso===4) ciEditorPrevisualizar();
      _ciIniRepintar();
      const pd = document.getElementById('p-descubre'); if(pd && pd.classList.contains('activa')) ciPintarDescubre();
    }
    function ciPruebaVisto(k){
      const v = window._ciPruebaVistos || (window._ciPruebaVistos = new Set());
      const m = ciMuestraPrueba(), titulo = (m.candidatos.find(c=>ciClave(c)===k) || m.biblioteca.map(f=>({tipo:f.tipo, id:f.tmdb_id, titulo:f.titulo})).find(c=>ciClave(c)===k) || {}).titulo || k;
      v.add(k); _ciReevaluar();
      _avisoDeshacer(`«${titulo}» marcada como vista`, async ()=>{ v.delete(k); _ciReevaluar(); });
    }

    // ══ Editor progresivo ══
    // window._ciBorrador = {modo, def, paso 1–5, clave, avisoVisto, cond:{grupo, i, field, op, value} | null, elegir:grupo | null, personas:[]}
    const CI_PASOS = ['Identidad', 'Origen', 'Reglas', 'Vista previa', 'Guardar'];
    const _ciBorrLs = () => `cm:ci:borrador:${_ciIdent()}`;
    function _ciBorrGuardar(){
      const B = window._ciBorrador; if(!B) return;
      try{ localStorage.setItem(_ciBorrLs(), JSON.stringify({clave:B.clave, modo:B.modo, def:B.def, paso:B.paso, avisoVisto:B.avisoVisto, t:Date.now()})); }catch(e){}
    }
    const _ciBorrLeer = () => { try{ return JSON.parse(localStorage.getItem(_ciBorrLs())||'null'); }catch(e){ return null; } };
    const _ciBorrBorrar = () => { try{ localStorage.removeItem(_ciBorrLs()); }catch(e){} };

    function ciCrearDesdeBusqueda(idBusqueda){
      const g = (typeof _expGuardadasLeer==='function' ? _expGuardadasLeer() : []).find(x=>x.id===idBusqueda);
      if(!g){ _aviso('No encuentro esa búsqueda guardada', true); return; }
      const t = ciDesdeBusqueda(JSON.parse(JSON.stringify(g.o)));   // copia: la búsqueda no se modifica
      _ciAbrirEditor({modo:'crear', clave:`busqueda:${g.id}`, def:{nombre:g.n, emoji:'✨', origen:{tipo:'busqueda', id:g.id, nombre:g.n}, ...t}});
    }
    function ciCrearPlantilla(n){
      const d = ciDesdePlantilla(n); if(!d) return;
      _ciAbrirEditor({modo:'crear', clave:`plantilla:${n}`, def:d, paso:3});
    }
    function ciCrearPlantillaThrillers(){ ciCrearPlantilla(6); }
    function ciCrearEjemploContrato(){ _ciAbrirEditor({modo:'crear', clave:'plantilla:contrato', def:ciEjemploContrato(), paso:3}); }
    function ciCrearVacia(){ _ciAbrirEditor({modo:'crear', clave:'nueva', def:{nombre:'', emoji:'✨', origen:{tipo:'', id:'', nombre:''}, fuente:{tipo:'catalogo', filtros:{}}, all:[], any:[], except:[{field:'dismissed', op:'eq', value:true}]}}); }
    function ciEditar(id){ const d = _ciPorId(id); if(d) _ciAbrirEditor({modo:'editar', clave:`editar:${id}`, def:JSON.parse(JSON.stringify(d))}); }
    function _ciAbrirEditor(b){
      // borrador pendiente del mismo origen: se recupera (conserva lo hecho al retroceder)
      const prev = _ciBorrLeer(), recuperado = !!(prev && prev.clave===b.clave && prev.def);
      const def = ciValidar(recuperado ? prev.def : b.def).def;
      const orig = b.modo==='editar' ? {include:b.def.include.map(x=>x.k), exclude:b.def.exclude.map(x=>x.k)} : null;
      window._ciBorrador = {modo:b.modo, clave:b.clave, def, orig, paso: recuperado ? (prev.paso||1) : (b.paso||1), avisoVisto: recuperado ? !!prev.avisoVisto : false, cond:null, elegir:null, personas:[]};
      irA('p-ci-editor');
      document.getElementById('ci-ed-header').textContent = b.modo==='editar' ? 'Editar colección' : 'Colección inteligente';
      _ciPintarEditor();
      _ciBorrGuardar();
      if(recuperado) _avisoDeshacer('Borrador recuperado', async ()=>{ _ciBorrBorrar(); window._ciBorrador = null; _ciAbrirEditor(b); });
    }
    function ciEdPaso(n){
      const B = window._ciBorrador; if(!B) return;
      if(n>1 && B.paso===1 && !B.def.nombre.trim()){ const e = document.getElementById('ci-ed-err'); if(e) e.textContent = 'Falta el nombre.'; const i = document.getElementById('ci-ed-nombre'); if(i) i.focus(); return; }
      B.paso = Math.max(1, Math.min(5, n)); B.cond = null; B.elegir = null;
      _ciPintarEditor(); _ciBorrGuardar();
      const ed = document.getElementById('ci-ed'); if(ed && ed.getBoundingClientRect().top<0) ed.scrollIntoView({block:'start'});
    }
    function _ciPintarEditor(){
      const B = window._ciBorrador; if(!B) return;
      const pasos = `<ol class="ci-pasos" aria-label="Pasos">${CI_PASOS.map((t,i)=>`<li><button type="button" class="${B.paso===i+1 ? 'on' : B.paso>i+1 ? 'hecho' : ''}" ${B.paso===i+1 ? 'aria-current="step"' : ''} onclick="ciEdPaso(${i+1})"><b>${i+1}</b><span>${t}</span></button></li>`).join('')}</ol>`;
      const cuerpo = [_ciEdIdentidad, _ciEdOrigen, _ciEdReglas, _ciEdPrevia, _ciEdGuardar][B.paso-1](B);
      const ant = B.paso>1 ? `<button type="button" class="cta-btn cta-sec" onclick="ciEdPaso(${B.paso-1})">Atrás</button>` : `<button type="button" class="cta-btn cta-sec" onclick="ciEditorCancelar()">Cancelar</button>`;
      const sig = B.paso<5 ? `<button type="button" class="cta-btn" onclick="ciEdPaso(${B.paso+1})">Siguiente</button>` : `<button type="button" class="cta-btn" onclick="ciEditorGuardar()">${B.modo==='editar' ? 'Guardar cambios' : 'Guardar colección'}</button>`;
      const ed = document.getElementById('ci-ed');
      ed.style.setProperty('--ci-color', CI_COLOR_HEX[B.def.color] || CI_COLOR_HEX.rojo);
      ed.innerHTML = `${pasos}<div class="ci-ed-cuerpo">${cuerpo}</div><div class="ci-ed-err" id="ci-ed-err" role="alert"></div>${B.cond || B.elegir ? '' : `<div class="ci-ed-bot">${ant}${sig}</div>`}`;
      if((B.paso===1 || B.paso===4) && !B.cond && !B.elegir) ciEditorPrevisualizar();
    }
    // Paso 1 · identidad
    function _ciEdIdentidad(B){
      const d = B.def;
      return `<div class="ci-ed-sec"><label class="exp-campo ci-nombre"><span>Nombre</span><input id="ci-ed-nombre" type="text" maxlength="60" value="${_escHtml(d.nombre)}" oninput="ciEd('nombre', this.value)" placeholder="Thrillers que me van a encantar"></label></div>
        <div class="ci-ed-sec"><label class="exp-campo"><span>Descripción</span><textarea id="ci-ed-desc" maxlength="200" rows="2" oninput="ciEd('descripcion', this.value)" placeholder="Opcional">${_escHtml(d.descripcion)}</textarea></label></div>
        <div class="ci-ed-sec"><span class="ci-ed-k">Icono</span><div class="ci-emojis">${CI_EMOJIS.map(e=>`<button type="button" class="col-emoji${e===d.emoji?' activo':''}" aria-pressed="${e===d.emoji}" onclick="ciEd('emoji','${e}', true)" aria-label="Icono ${e}">${e}</button>`).join('')}</div></div>
        <div class="ci-ed-sec"><span class="ci-ed-k">Color</span><div class="ci-colores">${CI_COLORES.map(c=>`<button type="button" class="ci-color${c===d.color?' on':''}" style="--c:${CI_COLOR_HEX[c]}" aria-pressed="${c===d.color}" aria-label="Color ${c}" onclick="ciEd('color','${c}', true)"></button>`).join('')}</div></div>
        <div class="ci-ed-sec"><span class="ci-ed-k">Portada</span><span class="ci-seg" role="group"><button type="button" class="${d.portada ? '' : 'on'}" aria-pressed="${!d.portada}" onclick="ciEdPortada('')">Automática</button><button type="button" class="${d.portada ? 'on' : ''}" aria-pressed="${!!d.portada}" disabled>Elegida</button></span><div id="ci-ed-prev"></div></div>`;
    }
    function ciEdPortada(k){
      const B = window._ciBorrador; if(!B) return;
      if(!k){ B.def.portada = null; }
      else { const c = (window._ciPrevLista||[]).find(x=>ciClave(x)===k); B.def.portada = {k, poster: c ? c.poster : null}; }
      _ciPintarEditor(); _ciBorrGuardar();
    }
    // Paso 2 · origen
    function _ciEdOrigen(B){
      const f = B.def.fuente, todas = ciLeer(), manuales = _ciPrueba() ? [] : (window.misColecciones||[]);
      const mapa = new Map(todas.map(d=>[d.id, d]));
      const posible = d => { const m = new Map(mapa); const yoId = B.def.id || '__borrador'; m.set(yoId, {...B.def, id:yoId, fuente:{tipo:'coleccion', ref:'smart:'+d.id}}); return !ciHayCiclo(m, yoId); };
      const opcion = o => `<button type="button" class="ci-origen${f.tipo===o.id ? ' on' : ''}" ${o.ok ? `onclick="ciEdOrigen('${o.id}')"` : 'disabled'} aria-pressed="${f.tipo===o.id}"><b>${_escHtml(o.nombre)}</b>${o.ok ? '' : `<small>${_escHtml(o.motivo)}</small>`}</button>`;
      let detalle = '';
      if(f.tipo==='catalogo'){
        const plats = (typeof DESC_PLATAFORMAS!=='undefined' ? DESC_PLATAFORMAS : []).filter(([id])=>id);
        detalle = `<div class="ci-ed-sec"><span class="ci-ed-k">Plataformas · España</span><div class="exp-chips wrap">${[['gratis','Gratis'], ...plats].map(([id,n])=>`<button type="button" class="noche-chip${f.filtros.plats.includes(id) ? ' activo' : ''}" aria-pressed="${f.filtros.plats.includes(id)}" onclick="ciEdPlat('${id}')">${_escHtml(n)}</button>`).join('')}</div></div>
          <div class="ci-ed-sec"><span class="ci-ed-k">Popularidad</span><span class="ci-seg" role="group">${[['','Todas'],['conocidas','Muy conocidas'],['indie','Menos conocidas'],['ocultas','Casi ocultas']].map(([v,t])=>`<button type="button" class="${f.filtros.pop===v ? 'on' : ''}" aria-pressed="${f.filtros.pop===v}" onclick="ciEdPop('${v}')">${t}</button>`).join('')}</span></div>
          <div class="ci-ed-sec"><span class="ci-ed-k">Series</span><span class="ci-seg" role="group">${[[false,'Todas'],[true,'Solo miniseries']].map(([v,t])=>`<button type="button" class="${!!f.filtros.mini===v ? 'on' : ''}" aria-pressed="${!!f.filtros.mini===v}" onclick="ciEdMini(${v})">${t}</button>`).join('')}</span></div>`;
      }
      if(f.tipo==='coleccion'){
        const ops = [...manuales.map(c=>({ref:'manual:'+c.id, n:c.nombre, e:c.emoji||'🎬', tag:'Manual', ok:true})), ...todas.filter(d=>d.id!==B.def.id).map(d=>({ref:'smart:'+d.id, n:d.nombre, e:d.emoji, tag:'Inteligente', ok:posible(d)}))];
        detalle = `<div class="ci-ed-sec"><span class="ci-ed-k">Colección</span>${ops.length ? `<div class="ci-filas">${ops.map(o=>`<button type="button" class="ci-origen-col${f.ref===o.ref ? ' on' : ''}" ${o.ok ? `onclick="ciEdOrigenRef('${o.ref}')"` : 'disabled'} aria-pressed="${f.ref===o.ref}"><span>${_escHtml(o.e)}</span><b>${_escHtml(o.n)}</b><i class="ci-tag ${o.tag==='Manual' ? 'manual' : 'smart'}">${o.tag}</i>${o.ok ? '' : '<small>Haría un ciclo</small>'}</button>`).join('')}</div>` : '<div class="ci-vacio">Sin colecciones</div>'}</div>`;
      }
      return `<div class="ci-origenes">${CI_ORIGENES.map(opcion).join('')}</div>${detalle}`;
    }
    function ciEdOrigen(t){
      const B = window._ciBorrador; if(!B) return;
      const filtros = t==='catalogo' ? B.def.fuente.filtros : {plats:[], pop:'', estado:'', mini:false};
      B.def.fuente = {tipo:t, ref: t==='coleccion' ? (B.def.fuente.ref||'') : undefined, filtros};
      // «Vistas»: «Sin ver» no tiene sentido; con el catálogo u otra colección, los campos de tu biblioteca tampoco
      if(t==='historial') B.def.all = B.def.all.filter(c=>c.field!=='watched');
      if(t==='catalogo' || t==='coleccion') ['all','any','except'].forEach(g=>{ B.def[g] = B.def[g].filter(c=>!CI_CAMPOS[c.field].bib || c.field==='abandoned'); });
      _ciPintarEditor(); _ciBorrGuardar();
    }
    function ciEdOrigenRef(ref){ const B = window._ciBorrador; if(!B) return; B.def.fuente = {...B.def.fuente, tipo:'coleccion', ref}; _ciPintarEditor(); _ciBorrGuardar(); }
    function ciEdPlat(id){ const f = window._ciBorrador.def.fuente.filtros; f.plats = f.plats.includes(id) ? f.plats.filter(x=>x!==id) : [...f.plats, id]; _ciPintarEditor(); _ciBorrGuardar(); }
    function ciEdPop(v){ window._ciBorrador.def.fuente.filtros.pop = v; _ciPintarEditor(); _ciBorrGuardar(); }
    function ciEdMini(v){ window._ciBorrador.def.fuente.filtros.mini = !!v; _ciPintarEditor(); _ciBorrGuardar(); }

    // Paso 3 · reglas en grupos
    const CI_GRUPOS_CAMPOS = [
      ['Título', ['type','genreIds','year','runtimeMinutes','originalLanguage','originCountry']],
      ['Público', ['voteAverage','voteCount']],
      ['Personas', ['directorIds','castIds','favoriteDirector']],
      ['Series', ['seriesStatus','seasons','totalMinutes']],
      ['Para ti', ['predicted']],
      ['Tu actividad', ['watched','inWatchlist','dismissed','personalRating','addedDaysAgo','lastWatchedDaysAgo','daysSinceActivity','started','abandoned']],
      ['Calendario', ['currentMonth']]
    ];
    const CI_GRUPO_TXT = {all:['Todas', 'Tiene que cumplir todas'], any:['Alguna', 'Basta con una'], except:['Excepto', 'Si cumple una, fuera']};
    function _ciEdReglas(B){
      if(B.cond) return _ciEdCondicion(B);
      if(B.elegir) return _ciEdElegirCampo(B);
      const ns = _ciNombres(B.def);
      const grupo = g => {
        const conds = B.def[g].map((c,i)=>({c,i})).filter(({c})=>!(g==='except' && c.field==='dismissed' && c.value===true));
        return `<section class="ci-grupo" data-g="${g}"><header><b>${CI_GRUPO_TXT[g][0]}</b><span>${CI_GRUPO_TXT[g][1]}</span></header>
          ${conds.map(({c,i})=>`<div class="ci-cond"><button type="button" class="ci-cond-t" onclick="ciEdCond('${g}',${i})">${_escHtml(ciDescribir(c, ns))}</button><button type="button" class="ci-cond-x" onclick="ciEdQuitar('${g}',${i})" aria-label="Quitar ${_escHtml(ciDescribir(c, ns))}">✕</button></div>`).join('')}
          <button type="button" class="ci-cond-mas" onclick="ciEdAnadir('${g}')">＋ Añadir</button></section>`;
      };
      const descartadas = B.def.except.some(c=>c.field==='dismissed' && c.value===true);
      return `${grupo('all')}${grupo('any')}${grupo('except')}
        <div class="ci-ed-sec"><span class="ci-ed-k">Títulos que ocultaste</span><span class="ci-seg" role="group"><button type="button" class="${descartadas ? 'on' : ''}" aria-pressed="${descartadas}" onclick="ciEdDescartadas(true)">Fuera</button><button type="button" class="${descartadas ? '' : 'on'}" aria-pressed="${!descartadas}" onclick="ciEdDescartadas(false)">Dentro</button></span></div>`;
    }
    function ciEdDescartadas(si){ const B = window._ciBorrador; B.def.except = B.def.except.filter(c=>!(c.field==='dismissed' && c.value===true)); if(si) B.def.except.push({field:'dismissed', op:'eq', value:true}); _ciPintarEditor(); _ciBorrGuardar(); }
    function _ciCampoEstado(campo, B){
      const f = CI_CAMPOS[campo], bibOrigen = B.def.fuente.tipo==='pendientes' || B.def.fuente.tipo==='historial';
      if(f.bib && campo!=='abandoned' && !bibOrigen) return {ok:false, tag:'Con origen Mi lista o Vistas'};
      if(campo==='watched' && B.def.fuente.tipo==='historial') return {ok:false, tag:'Ya son vistas'};
      if(campo==='predicted' && !_ciHayModelo()) return {ok:true, tag:'Sin modelo en este perfil'};
      if(campo==='favoriteDirector' && _ciBib && _ciBib.listo && !_ciDirFiables().size) return {ok:true, tag:'Ningún director cumple aún'};
      return {ok:true, tag:''};
    }
    function _ciEdElegirCampo(B){
      return `<div class="ci-ed-sec"><span class="ci-ed-k">${CI_GRUPO_TXT[B.elegir][0]} · elige un dato</span>
        ${CI_GRUPOS_CAMPOS.map(([t, campos])=>`<div class="ci-campos"><span class="ci-campos-t">${t}</span>${campos.map(k=>{ const e = _ciCampoEstado(k, B); return `<button type="button" class="ci-campo" ${e.ok ? `onclick="ciEdCampo('${k}')"` : 'disabled'}><b>${_escHtml(CI_CAMPOS[k].nombre)}</b>${e.tag ? `<small>${_escHtml(e.tag)}</small>` : ''}</button>`; }).join('')}</div>`).join('')}
        <div class="ci-ed-bot"><button type="button" class="cta-btn cta-sec" onclick="ciEdCancelarCond()">Cancelar</button></div></div>`;
    }
    const _ciAnio = () => new Date().getFullYear();
    const CI_DEF_VALOR = () => ({type:['eq','movie'], watched:['eq',false], inWatchlist:['eq',true], dismissed:['eq',true], year:['gte',_ciAnio()-10], genreIds:['contains',53],
      voteAverage:['gte',7], voteCount:['gte',1000], originalLanguage:['eq','es'], originCountry:['contains','ES'], runtimeMinutes:['lt',120], directorIds:['contains',null], castIds:['contains',null],
      predicted:['gte',8], seriesStatus:['eq','ended'], seasons:['eq',1], totalMinutes:['lt',480], favoriteDirector:['eq',true], personalRating:['gte',8], addedDaysAgo:['gt',180],
      lastWatchedDaysAgo:['gt',365], daysSinceActivity:['gt',30], started:['eq',false], abandoned:['eq',false], currentMonth:['eq',new Date().getMonth()+1]});
    function ciEdAnadir(g){ const B = window._ciBorrador; B.elegir = g; _ciPintarEditor(); }
    function ciEdCampo(k){ const B = window._ciBorrador, [op, value] = CI_DEF_VALOR()[k]; B.cond = {grupo:B.elegir, i:-1, field:k, op, value}; B.elegir = null; B.personas = []; _ciPintarEditor(); }
    function ciEdCond(g, i){ const B = window._ciBorrador, c = B.def[g][i]; if(!c) return; B.cond = {grupo:g, i, ...c}; B.personas = []; _ciPintarEditor(); }
    function ciEdQuitar(g, i){
      const B = window._ciBorrador, c = B.def[g][i]; if(!c) return;
      B.def[g].splice(i, 1); _ciPintarEditor(); _ciBorrGuardar();
      _avisoDeshacer(`Quitada: ${ciDescribir(c, _ciNombres(B.def))}`, async ()=>{ if(window._ciBorrador!==B) return; B.def[g].splice(i, 0, c); _ciPintarEditor(); _ciBorrGuardar(); });
    }
    function ciEdCancelarCond(){ const B = window._ciBorrador; B.cond = null; B.elegir = null; _ciPintarEditor(); }
    const CI_OP_TXT = {eq:'=', ne:'≠', gt:'>', gte:'≥', lt:'<', lte:'≤', contains:'Incluye', notContains:'No incluye'};
    function _ciEdCondicion(B){
      const c = B.cond, f = CI_CAMPOS[c.field];
      const seg = (ops, val, fn) => `<span class="ci-seg" role="group">${ops.map(([v,t])=>`<button type="button" class="${String(val)===String(v)?'on':''}" aria-pressed="${String(val)===String(v)}" onclick="${fn}('${v}')">${_escHtml(t)}</button>`).join('')}</span>`;
      const opsTxt = f.tipo==='enum' || f.tipo==='lang' ? f.ops.map(o=>[o, o==='eq' ? 'Es' : 'No es']) : f.ops.map(o=>[o, CI_OP_TXT[o]]);
      let control = '';
      if(f.tipo==='bool') control = seg([['true','Sí'],['false','No']], String(c.value), 'ciEdValorBool');
      else if(c.field==='type') control = seg([['movie','Película'],['tv','Serie']], c.value, 'ciEdValor');
      else if(c.field==='seriesStatus') control = seg([['ended','Finalizada'],['returning','En emisión'],['canceled','Cancelada'],['production','En producción']], c.value, 'ciEdValor');
      else if(c.field==='genreIds'){ const gens = [...new Set([...(EXP_GEN.movie||[]), ...(EXP_GEN.tv||[])])]; control = `<div class="exp-chips wrap">${gens.map(g=>`<button type="button" class="noche-chip${c.value===g ? ' activo' : ''}" aria-pressed="${c.value===g}" onclick="ciEdValorNumero(${g})">${_escHtml(_ciNomGen(g) || 'Género '+g)}</button>`).join('')}</div>`; }
      else if(c.field==='originalLanguage') control = `<select class="ci-sel" aria-label="Idioma" onchange="ciEdValor(this.value)">${EXP_IDIOMAS.filter(([k])=>k).map(([k,n])=>`<option value="${k}"${c.value===k?' selected':''}>${_escHtml(n)}</option>`).join('')}</select>`;
      else if(c.field==='originCountry') control = `<select class="ci-sel" aria-label="País" onchange="ciEdValor(this.value)">${EXP_PAISES.filter(([k])=>k).map(([k,n])=>`<option value="${k}"${c.value===k?' selected':''}>${_escHtml(n)}</option>`).join('')}</select>`;
      else if(c.field==='currentMonth') control = `<select class="ci-sel" aria-label="Mes" onchange="ciEdValorNumero(Number(this.value))">${['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'].map((m,i)=>`<option value="${i+1}"${c.value===i+1?' selected':''}>${m}</option>`).join('')}</select>`;
      else if(f.tipo==='ids'){
        const nombre = c.value ? (B.def.nombres[c.value] || `Persona ${c.value}`) : '';
        control = `${nombre ? `<div class="ci-persona-sel">${_escHtml(nombre)}</div>` : ''}<label class="exp-campo"><span>Buscar persona</span><input id="ci-ed-persona" type="search" autocomplete="off" placeholder="Nombre" oninput="ciEdBuscarPersona(this.value)"></label>
          <div class="ci-personas" id="ci-ed-personas">${_ciPersonasHtml(B)}</div>`;
      }
      else {
        const unidad = {runtimeMinutes:'min', totalMinutes:'min', addedDaysAgo:'días', lastWatchedDaysAgo:'días', daysSinceActivity:'días'}[c.field] || '';
        control = `<label class="exp-campo ci-num"><span>${_escHtml(f.nombre)}${unidad ? ' ('+unidad+')' : ''}</span><input id="ci-ed-valor" type="number" inputmode="decimal" min="${f.min}" max="${f.max}" step="${f.tipo==='int' ? 1 : 0.1}" value="${c.value??''}" oninput="ciEdValorNum(this.value)"></label>`;
      }
      return `<div class="ci-ed-sec"><span class="ci-ed-k">${CI_GRUPO_TXT[c.grupo][0]} · ${_escHtml(f.nombre)}</span></div>${f.tipo==='bool' ? '' : `<div class="ci-ed-sec">${seg(opsTxt, c.op, 'ciEdOp')}</div>`}<div class="ci-ed-sec">${control}</div>
        <div class="ci-ed-err" id="ci-ed-cond-err" role="alert"></div>
        <div class="ci-ed-bot"><button type="button" class="cta-btn cta-sec" onclick="ciEdCancelarCond()">Cancelar</button><button type="button" class="cta-btn" onclick="ciEdAceptarCond()">${c.i<0 ? 'Añadir' : 'Aplicar'}</button></div>`;
    }
    function ciEdOp(o){ window._ciBorrador.cond.op = o; _ciPintarEditor(); }
    function ciEdValor(v){ window._ciBorrador.cond.value = v; _ciPintarEditor(); }
    function ciEdValorNumero(v){ window._ciBorrador.cond.value = Number(v); _ciPintarEditor(); }
    function ciEdValorBool(v){ window._ciBorrador.cond.value = v==='true'; _ciPintarEditor(); }
    function ciEdValorNum(v){ const n = String(v).replace(',', '.'); window._ciBorrador.cond.value = n==='' ? null : Number(n); }
    function ciEdAceptarCond(){
      const B = window._ciBorrador, c = B.cond; if(!c) return;
      const r = ciValidarCond({field:c.field, op:c.op, value:c.value});
      if(r.error){ const e = document.getElementById('ci-ed-cond-err'); if(e) e.textContent = r.error; return; }
      if(c.i<0) B.def[c.grupo].push(r.cond); else B.def[c.grupo][c.i] = r.cond;
      B.cond = null; _ciPintarEditor(); _ciBorrGuardar();
    }
    // Personas por identificador verificado: búsqueda en TMDB (o en la muestra de prueba)
    let _ciPersonaT = null;
    function _ciPersonasHtml(B){
      return (B.personas||[]).map((p,i)=>`<button type="button" class="ci-persona" onclick="ciEdPersona(${i})">${p.foto ? `<img src="https://image.tmdb.org/t/p/w92${p.foto}" alt="">` : '<span></span>'}<b>${_escHtml(p.n)}</b><small>${_escHtml(p.dpto==='Directing' ? 'Dirección' : p.dpto==='Acting' ? 'Interpretación' : p.dpto||'')}</small></button>`).join('');
    }
    function ciEdBuscarPersona(q){
      clearTimeout(_ciPersonaT);
      _ciPersonaT = setTimeout(async ()=>{
        const B = window._ciBorrador; if(!B || !B.cond) return;
        const t = String(q||'').trim(); if(t.length<2){ B.personas = []; const box = document.getElementById('ci-ed-personas'); if(box) box.innerHTML = ''; return; }
        let res = [];
        if(_ciPrueba()) res = ciMuestraPrueba().personas.filter(p=>p.n.toLowerCase().includes(t.toLowerCase()));
        else if(!sesionActual){ const e = document.getElementById('ci-ed-cond-err'); if(e) e.textContent = 'Inicia sesión para buscar personas.'; return; }
        else { try{ const d = await _tmdbJson(`/search/person&language=es-ES&query=${encodeURIComponent(t)}`); res = (d.results||[]).slice(0, 8).map(p=>({id:p.id, n:p.name, dpto:p.known_for_department, foto:p.profile_path})); }catch(e){ const er = document.getElementById('ci-ed-cond-err'); if(er) er.textContent = 'Sin conexión.'; return; } }
        if(window._ciBorrador!==B || !B.cond) return;
        B.personas = res;
        const box = document.getElementById('ci-ed-personas'); if(box) box.innerHTML = res.length ? _ciPersonasHtml(B) : '<div class="ci-vacio">Sin resultados</div>';
      }, 350);
    }
    function ciEdPersona(i){ const B = window._ciBorrador, p = (B.personas||[])[i]; if(!p) return; B.cond.value = p.id; B.def.nombres = {...B.def.nombres, [p.id]:p.n}; B.personas = []; _ciPintarEditor(); }

    // Paso 4 · vista previa, orden, límite y excepciones
    const CI_ORDEN_TXT = {predicted:'Para ti', voteAverage:'Nota pública', voteCount:'Votos', year:'Año', runtimeMinutes:'Duración', totalMinutes:'Duración total', personalRating:'Tu nota', addedDaysAgo:'Días en tu lista', lastWatchedDaysAgo:'Días desde que la viste', title:'Título', provider:'Orden del origen'};
    function _ciEdPrevia(B){
      const d = B.def, bibOrigen = d.fuente.tipo==='pendientes' || d.fuente.tipo==='historial';
      const campos = CI_ORDEN_CAMPOS.filter(k=>!(CI_CAMPOS[k] && CI_CAMPOS[k].bib) || bibOrigen);
      const filaOrden = (s, i) => `<div class="ci-orden"><select class="ci-sel" onchange="ciEdOrden(${i}, this.value)" aria-label="Criterio ${i+1}">${campos.map(k=>`<option value="${k}"${s.field===k?' selected':''}>${CI_ORDEN_TXT[k]}</option>`).join('')}</select>
        <span class="ci-seg" role="group"><button type="button" class="${s.direction==='desc'?'on':''}" aria-pressed="${s.direction==='desc'}" onclick="ciEdDir(${i},'desc')">↓ Mayor</button><button type="button" class="${s.direction==='asc'?'on':''}" aria-pressed="${s.direction==='asc'}" onclick="ciEdDir(${i},'asc')">↑ Menor</button></span>
        ${d.sort.length>1 ? `<button type="button" class="ci-cond-x" onclick="ciEdQuitarOrden(${i})" aria-label="Quitar criterio">✕</button>` : ''}</div>`;
      const exc = [...d.include.map(x=>({...x, a:'incluida'})), ...d.exclude.map(x=>({...x, a:'excluida'}))];
      return `<div class="ci-reglas">${_ciResumen(d).map(t=>`<span>${_escHtml(t)}</span>`).join('')}${_ciExtraChips(d).map(t=>`<span class="ci-prov">${_escHtml(t)}</span>`).join('')}</div>
        <div id="ci-ed-prev"></div>
        <div class="ci-ed-sec"><span class="ci-ed-k">Orden</span>${d.sort.map(filaOrden).join('')}${d.sort.length<3 ? `<button type="button" class="ci-cond-mas" onclick="ciEdAnadirOrden()">＋ Desempate</button>` : ''}</div>
        <div class="ci-ed-sec"><label class="exp-campo ci-num"><span>Máximo de títulos</span><input type="number" inputmode="numeric" min="1" max="${CI_LIMITE_MAX}" value="${d.limit}" onchange="ciEdLimite(this.value)"></label></div>
        ${exc.length ? `<div class="ci-ed-sec"><span class="ci-ed-k">Excepciones manuales</span>${exc.map(x=>`<div class="ci-cond"><span class="ci-cond-t"><i class="ci-tag ${x.a==='incluida' ? 'smart' : 'manual'}">${x.a==='incluida' ? 'Incluida' : 'Excluida'}</i>${_escHtml(x.t || x.k)}</span><button type="button" class="ci-cond-x ancho" onclick="ciEdQuitarExc('${x.k}')">Restablecer</button></div>`).join('')}</div>` : ''}`;
    }
    function ciEdOrden(i, k){ window._ciBorrador.def.sort[i].field = k; _ciPintarEditor(); _ciBorrGuardar(); }
    function ciEdDir(i, dir){ window._ciBorrador.def.sort[i].direction = dir; _ciPintarEditor(); _ciBorrGuardar(); }
    function ciEdAnadirOrden(){ const s = window._ciBorrador.def.sort; s.push({field: s.some(x=>x.field==='voteAverage') ? 'year' : 'voteAverage', direction:'desc'}); _ciPintarEditor(); _ciBorrGuardar(); }
    function ciEdQuitarOrden(i){ window._ciBorrador.def.sort.splice(i, 1); _ciPintarEditor(); _ciBorrGuardar(); }
    function ciEdLimite(v){ const n = Math.round(Number(v)); window._ciBorrador.def.limit = Math.max(1, Math.min(CI_LIMITE_MAX, isNaN(n) ? CI_LIMITE : n)); _ciPintarEditor(); _ciBorrGuardar(); }
    function ciEdQuitarExc(k){ const d = window._ciBorrador.def; d.include = d.include.filter(x=>x.k!==k); d.exclude = d.exclude.filter(x=>x.k!==k); _ciPintarEditor(); _ciBorrGuardar(); }

    // Paso 5 · guardar
    function _ciEdGuardar(B){
      const d = B.def;
      return `${d.noTrasladados.length ? `<div class="ci-aviso" role="note"><b>${d.origen && d.origen.tipo==='frase' ? 'No se puede filtrar' : 'No se trasladan de la búsqueda'}</b><ul>${d.noTrasladados.map(t=>`<li>${_escHtml(t)}</li>`).join('')}</ul></div>` : ''}
        <div class="ci-final">${_ciIcono(d)}<div><h3>${_escHtml(d.nombre || 'Sin nombre')}</h3>${d.descripcion ? `<p class="ci-cab-d">${_escHtml(d.descripcion)}</p>` : ''}</div></div>
        <div class="ci-reglas">${_ciResumen(d).map(t=>`<span>${_escHtml(t)}</span>`).join('')}</div>
        <div class="ci-ed-sec"><span class="ci-ed-k">Estado</span><span class="ci-seg" role="group"><button type="button" class="${d.activa ? 'on' : ''}" aria-pressed="${d.activa}" onclick="ciEd('activa', true, true)">Activa</button><button type="button" class="${d.activa ? '' : 'on'}" aria-pressed="${!d.activa}" onclick="ciEd('activa', false, true)">Desactivada</button></span></div>
        ${_ciEdInicio(d)}
        ${_ciEdAvisos(d)}`;
    }
    // Paso 5 · avisos de novedades
    function _ciEdAvisos(d){
      const v = d.avisos || 'no', ops = [['no','No'],['indicador','Marca en la app'],['semanal','Resumen semanal'],['inmediato','Al momento']];
      const permiso = typeof Notification==='undefined' ? 'no' : Notification.permission;
      return `<div class="ci-ed-sec"><span class="ci-ed-k">Avisos de novedades</span><span class="ci-seg ci-seg-env" role="group">${ops.map(([k,t])=>`<button type="button" class="${v===k?'on':''}" aria-pressed="${v===k}" onclick="ciEdAvisos('${k}')">${t}</button>`).join('')}</span>
        ${v!=='no' ? `<div class="ci-aviso-modo"><span class="ci-tag">Con la app abierta</span>${v==='inmediato' && permiso==='denied' ? '<span class="ci-tag aviso">Notificaciones bloqueadas en este navegador</span>' : ''}</div>` : ''}</div>`;
    }
    async function ciEdAvisos(v){
      const B = window._ciBorrador; if(!B) return;
      B.def.avisos = v;
      // el permiso del sistema solo se pide al elegir «Al momento» (con tu toque)
      if(v==='inmediato' && typeof Notification!=='undefined' && Notification.permission==='default'){ try{ await Notification.requestPermission(); }catch(e){} }
      _ciPintarEditor(); _ciBorrGuardar();
    }
    // Paso 5 · fila en Inicio
    const _CI_DIAS = [[1,'L'],[2,'M'],[3,'X'],[4,'J'],[5,'V'],[6,'S'],[0,'D']];
    function _ciEdInicio(d){
      const i = ciValidarInicio(d.inicio);
      const seg = (k, ops, val) => `<span class="ci-seg" role="group">${ops.map(([v,t])=>`<button type="button" class="${val===v?'on':''}" aria-pressed="${val===v}" onclick="ciEdInicio('${k}', ${JSON.stringify(v).replace(/"/g,"'")})">${t}</button>`).join('')}</span>`;
      const chip = (k, v, t, on, lbl) => `<button type="button" class="noche-chip${on?' activo':''}" aria-pressed="${on}"${lbl ? ` aria-label="${lbl}"` : ''} onclick="ciEdInicio('${k}', ${JSON.stringify(v).replace(/"/g,"'")})">${t}</button>`;
      const nomDia = {0:'domingo',1:'lunes',2:'martes',3:'miércoles',4:'jueves',5:'viernes',6:'sábado'};
      if(!i.fijada) return `<div class="ci-ed-sec"><span class="ci-ed-k">Inicio</span>${seg('fijada', [[false,'No'],[true,'Fijar en Inicio']], false)}</div>`;
      return `<div class="ci-ed-sec"><span class="ci-ed-k">Inicio</span>${seg('fijada', [[false,'No'],[true,'Fijar en Inicio']], true)}</div>
        <div class="ci-ed-sec"><span class="ci-ed-k">Posición</span>${seg('pos', [['arriba','Tras «Seguir viendo»'],['medio','En medio'],['abajo','Al final']], i.pos)}</div>
        <div class="ci-ed-sec"><span class="ci-ed-k">Días</span><div class="exp-chips wrap ci-dias">${_CI_DIAS.map(([n,t])=>chip('dia', n, t, !i.dias.length || i.dias.includes(n), nomDia[n])).join('')}</div></div>
        <div class="ci-ed-sec"><span class="ci-ed-k">Horas</span>${seg('franjaOn', [[false,'Todo el día'],[true,'Franja']], !!i.franja)}
          ${i.franja ? `<div class="ci-franja"><label>Desde <input type="time" value="${i.franja.desde}" onchange="ciEdInicio('desde', this.value)"></label><label>Hasta <input type="time" value="${i.franja.hasta}" onchange="ciEdInicio('hasta', this.value)"></label>${i.franja.desde > i.franja.hasta ? '<small>Cruza medianoche</small>' : ''}</div>` : ''}</div>
        <div class="ci-ed-sec"><span class="ci-ed-k">Dispositivos</span><div class="exp-chips wrap">${[['movil','Móvil'],['ordenador','Ordenador'],['tv','Tele']].map(([v,t])=>chip('disp', v, t, !i.disp.length || i.disp.includes(v))).join('')}</div></div>
        <div class="ci-ed-sec"><span class="ci-ed-k">Si está vacía</span>${seg('vacia', [['ocultar','Ocultar'],['mostrar','Mostrar']], i.vacia)}</div>
        <div class="ci-ed-sec"><span class="ci-ed-k">Cuándo sale</span>${seg('novedades', [[false,'Siempre'],[true,'Solo con novedades']], i.novedades)}</div>`;
    }
    function ciEdInicio(k, v){
      const B = window._ciBorrador; if(!B) return;
      const i = ciValidarInicio(B.def.inicio);
      const alternar = (lista, todos, x) => { const base = lista.length ? lista : todos.slice(); const n = base.includes(x) ? base.filter(y=>y!==x) : [...base, x]; return n.length ? n : base; };   // nunca se queda en «ninguno»
      if(k==='dia') i.dias = alternar(i.dias, [0,1,2,3,4,5,6], v);
      else if(k==='disp') i.disp = alternar(i.disp, ['movil','ordenador','tv'], v);
      else if(k==='franjaOn') i.franja = v ? {desde:'21:00', hasta:'01:00'} : null;
      else if(k==='desde' || k==='hasta'){ const f = i.franja || {desde:'21:00', hasta:'01:00'}; f[k] = v; i.franja = f.desde===f.hasta ? i.franja : f; }
      else i[k] = v;
      B.def.inicio = ciValidarInicio(i);
      _ciPintarEditor(); _ciBorrGuardar();
    }

    // Cambios del editor. «repintar» solo cuando no es un campo de texto (para no perder el foco)
    function ciEd(k, v, repintar){
      const B = window._ciBorrador; if(!B) return;
      if(k==='nombre') B.def.nombre = String(v).slice(0, 60);
      else if(k==='descripcion') B.def.descripcion = String(v).slice(0, 200);
      else B.def[k] = v;
      if(k==='nombre'){ const e = document.getElementById('ci-ed-err'); if(e) e.textContent = ''; }
      if(repintar) _ciPintarEditor();
      _ciBorrGuardar();
    }
    let _ciPrevT = null;
    function ciEditorPrevisualizar(ya){
      clearTimeout(_ciPrevT);
      _ciPrevT = setTimeout(async ()=>{
        const B = window._ciBorrador, cont = document.getElementById('ci-ed-prev'); if(!B || !cont) return;
        const {def, errores} = ciValidar({...B.def, nombre: B.def.nombre || 'x'});
        if(errores.length){ cont.innerHTML = `<div class="ci-estado error">${_escHtml(errores.join(' '))}</div>`; return; }
        if(def.fuente.tipo==='coleccion' && !def.fuente.ref){ cont.innerHTML = '<div class="ci-estado insuf">Elige la colección de origen.</div>'; return; }
        // la vista previa usa su propia entrada de caché (el borrador nunca pisa la colección guardada)
        const borr = {...def, id:'borrador', rev:0}, ident = _ciIdent(), turno = (window._ciPrevTurno = (window._ciPrevTurno||0)+1);
        if(def.id && def.fuente.tipo==='coleccion') borr.fuente = def.fuente;
        const max = B.paso===1 ? 6 : 12;
        const c0 = _ciEvaluarCache(borr);
        if(c0) _ciPintarResultado(cont, borr, c0.S, c0.ev, max);
        else cont.innerHTML = `<div class="ci-estado">Cargando…</div><div class="desc-rejilla ci-rejilla">${Array(Math.min(6, max)).fill('<div class="desc-card"><div class="desc-poster skeleton"></div></div>').join('')}</div>`;
        if(c0 && !ya) return;
        try{ await _ciCargar(borr, false); }catch(e){}
        // respuestas antiguas (otro filtro, otro perfil) se descartan
        if(turno!==window._ciPrevTurno || _ciIdent()!==ident || !document.getElementById('ci-ed-prev')) return;
        const c = _ciEvaluarCache(borr); if(c) _ciPintarResultado(document.getElementById('ci-ed-prev'), borr, c.S, c.ev, max);
      }, ya ? 0 : 300);
    }
    function ciEditorCancelar(){
      const B = window._ciBorrador; window._ciBorrador = null; _ciBorrBorrar();
      if(_navEstado().i>0) history.back(); else if(B && B.modo==='editar') ciAbrir(B.def.id); else abrirMisColecciones();
    }
    async function ciEditorGuardar(){
      const B = window._ciBorrador; if(!B) return;
      const {def, errores} = ciValidar(B.def);
      const err = document.getElementById('ci-ed-err');
      if(errores.length){ err.textContent = errores.join(' '); return; }
      if(def.fuente.tipo==='coleccion' && !def.fuente.ref){ err.textContent = 'Elige la colección de origen.'; return; }
      if(B.modo==='crear' && def.noTrasladados.length && !B.avisoVisto){
        const frase = def.origen && def.origen.tipo==='frase';
        const ok = await _confirmar(`${frase ? 'No se puede filtrar' : 'No se trasladan de la búsqueda'}. ${def.noTrasladados.join(' ')}`, {titulo:'Antes de guardar', aceptar: frase ? 'Guardar sin eso' : 'Guardar sin ellos', cancelar:'Cancelar'});
        if(!ok) return;
        B.avisoVisto = true;
      }
      const l = ciLeer(), ahora = Date.now();
      let guardada, comoCopia = false;
      if(B.modo==='editar'){
        const i = l.findIndex(x=>x.id===def.id); if(i<0){ err.textContent = 'Esa colección ya no existe.'; return; }
        if((l[i].rev||0)!==(B.def.rev||0)){
          // la colección cambió mientras editabas (otra pestaña): no se pisa, se guarda tu versión como copia
          comoCopia = true;
          guardada = {...def, include:l[i].include, exclude:l[i].exclude, id:_ciNuevoId(), nombre:`${def.nombre} (mi edición)`.slice(0,60), creada:ahora, editada:ahora, rev:1};
          l.splice(i+1, 0, guardada);
        } else {
          // excepciones: las que restableciste en el paso 4 se quitan; las añadidas desde la ficha mientras editabas se conservan
          const o = B.orig || {include:[], exclude:[]};
          const sigue = (x, lista, mias) => !o[lista].includes(x.k) || mias.some(y=>y.k===x.k);
          const incl = l[i].include.filter(x=>sigue(x, 'include', B.def.include)), excl = l[i].exclude.filter(x=>sigue(x, 'exclude', B.def.exclude));
          guardada = {...def, include:incl, exclude:excl, creada:l[i].creada, rev:(l[i].rev||0)+1, editada:ahora};
          l[i] = guardada;
        }
      } else {
        guardada = {...def, id:_ciNuevoId(), creada:ahora, editada:ahora, rev:1};
        l.push(guardada);
      }
      if(!_ciEscribir(l)) return;
      window._ciBorrador = null; _ciBorrBorrar();
      _aviso(comoCopia ? 'La colección cambió mientras editabas: tu versión se guarda como copia' : B.modo==='editar' ? 'Cambios guardados' : `Colección «${guardada.nombre}» guardada`);
      window._sinAnim = true;
      ciAbrir(guardada.id);
    }
    function ciDuplicar(id){
      const l = ciLeer(), d = l.find(x=>x.id===id); if(!d) return;
      const ahora = Date.now(), copia = {...JSON.parse(JSON.stringify(d)), id:_ciNuevoId(), nombre:`${d.nombre} (copia)`.slice(0,60), creada:ahora, editada:ahora, rev:1};
      l.splice(l.indexOf(d)+1, 0, copia);
      if(!_ciEscribir(l)) return;
      _aviso(`Duplicada como «${copia.nombre}»`);
      if(document.getElementById('p-colecciones').classList.contains('activa')) _ciPintarLista(); else ciAbrir(copia.id);
    }
    async function ciEliminar(id){
      const l = ciLeer(), d = l.find(x=>x.id===id); if(!d) return;
      const usan = l.filter(x=>x.fuente.tipo==='coleccion' && x.fuente.ref==='smart:'+id).map(x=>`«${x.nombre}»`);
      if(!(await _confirmar(`¿Eliminar «${d.nombre}»? Solo se borra la regla; los títulos no cambian.${usan.length ? ` La usa${usan.length>1?'n':''} como origen: ${usan.join(', ')}.` : ''}`, {aceptar:'Eliminar', peligro:true}))) return;
      const pos = l.indexOf(d);
      if(!_ciEscribir(l.filter(x=>x.id!==id))) return;
      if(document.getElementById('p-ci').classList.contains('activa')) abrirMisColecciones(); else _ciPintarLista();
      _avisoDeshacer(`«${d.nombre}» eliminada`, async ()=>{ const a = ciLeer(); a.splice(Math.min(pos, a.length), 0, d); _ciEscribir(a); _ciReevaluar(); });
    }

    // ── Tú → Mis colecciones: manuales e inteligentes, y plantillas ──
    function abrirMisColecciones(){
      irA('p-colecciones');
      _ciPintarLista();
      if(Date.now()-((window._ciSyncEstado||{}).t||0) > 10000) _ciSyncPronto(0);
    }
    function ciFiltro(f){ window._ciFiltro = f; _ciPintarLista(); }
    function ciVerPlantillas(si){ window._ciVerPlantillas = !!si; _ciPintarLista(); }
    function _ciPintarLista(){
      const f = window._ciFiltro || 'todas', box = document.getElementById('cols-lista'); if(!box) return;
      const manuales = _ciPrueba() ? [] : (window.misColecciones||[]), inteligentes = ciLeer();
      const seg = `<span class="ci-seg" role="group">${[['todas','Todas'],['manual','Manuales'],['smart','Inteligentes']].map(([k,t])=>`<button type="button" class="${f===k?'on':''}" aria-pressed="${f===k}" onclick="ciFiltro('${k}')">${t}</button>`).join('')}</span>`;
      const ico = {
        editar:'<svg viewBox="0 0 24 24"><path d="M4 20l1-4 11-11 3 3-11 11-4 1Z"/></svg>',
        dup:'<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
        borrar:'<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'
      };
      const filaManual = col => { const n = col.items.length, p = (col.items.find(x=>x.poster)||{}).poster;
        return `<div class="ci-fila"><button type="button" class="ci-fila-abrir" onclick="abrirEspecial('col-${col.id}')">
          <span class="ci-fila-img"${p ? ` style="background-image:url(https://image.tmdb.org/t/p/w185${p})"` : ''}>${p ? '' : _escHtml(col.emoji||'🎬')}</span>
          <span class="ci-fila-t"><b>${_escHtml(col.nombre)}</b><span><i class="ci-tag manual">Manual</i>${n} ${n===1?'título':'títulos'}</span></span></button>
          <span class="ci-fila-acc"><button type="button" onclick="abrirColOverlay('editar','${col.id}')" aria-label="Editar ${_escHtml(col.nombre)}">${ico.editar}</button></span></div>`; };
      const filaSmart = d => { const c = d.activa ? _ciEvaluarCache(d) : null, n = c ? c.ev.entran.length + c.ev.recortadas : null;
        const p = (d.portada && d.portada.poster) || (c && c.ev.entran[0] && c.ev.entran[0].poster);
        const sub = !d.activa ? 'Desactivada' : n!=null ? (c.S.fin ? `${n} ${n===1?'título':'títulos'}` : `${n} entre ${c.ev.revisados} revisados`) : _ciResumen(d).slice(0, 3).join(' · ');
        return `<div class="ci-fila${d.activa ? '' : ' off'}" style="--ci-color:${CI_COLOR_HEX[d.color]}"><button type="button" class="ci-fila-abrir" onclick="ciAbrir('${d.id}')">
          <span class="ci-fila-img smart"${p ? ` style="background-image:url(https://image.tmdb.org/t/p/w185${p})"` : ''}>${p ? '' : _escHtml(d.emoji)}</span>
          <span class="ci-fila-t"><b>${_escHtml(d.nombre)}</b><span><i class="ci-tag smart">Inteligente</i>${d.inicio && d.inicio.fijada ? '<i class="ci-tag ini">Inicio</i>' : ''}${d.avisos!=='no' && _ciNuevasTxt(d.id) ? `<i class="ci-tag nuevas">${_ciNuevasTxt(d.id)}</i>` : ''}${_escHtml(sub)}</span></span></button>
          <span class="ci-fila-acc"><button type="button" onclick="ciEditar('${d.id}')" aria-label="Editar ${_escHtml(d.nombre)}">${ico.editar}</button><button type="button" onclick="ciDuplicar('${d.id}')" aria-label="Duplicar ${_escHtml(d.nombre)}">${ico.dup}</button><button type="button" onclick="ciEliminar('${d.id}')" aria-label="Eliminar ${_escHtml(d.nombre)}">${ico.borrar}</button></span></div>`; };
      const filas = [...(f!=='smart' ? manuales.map(filaManual) : []), ...(f!=='manual' ? inteligentes.map(filaSmart) : [])];
      const verTodas = !!window._ciVerPlantillas, sinSmart = !inteligentes.length;
      // la lista se repinta sola (requisitos, sincronización…): si estás escribiendo la frase, no se pierde el foco ni el cursor
      const fi = document.activeElement && document.activeElement.id==='ci-frase-in' ? document.activeElement : null;
      const selFrase = fi ? [fi.selectionStart, fi.selectionEnd] : null;
      box.innerHTML = `${_ciPrueba() ? '<div class="ci-aviso"><b class="ci-prueba-tag">Datos de prueba</b> Espacio aparte con la muestra del documento.</div>' : ''}
        <div class="ci-lista-cab">${seg}<button type="button" id="ci-sync" class="ci-sync" hidden></button></div>
        ${filas.length ? `<div class="ci-filas">${filas.join('')}</div>` : `<div class="ci-vacio">${f==='manual' ? 'Sin colecciones manuales' : f==='smart' ? 'Sin colecciones inteligentes' : 'Sin colecciones'}</div>`}
        ${f!=='manual' ? _ciFraseHtml() : ''}
        <div class="ci-nuevas">
          ${f!=='smart' && !_ciPrueba() ? `<button type="button" class="ci-nueva" onclick="abrirColOverlay('crear')"><span>＋</span><b>Nueva colección manual</b></button>` : ''}
          ${f!=='manual' ? `<button type="button" class="ci-nueva" onclick="ciCrearVacia()"><span>✨</span><b>Nueva colección inteligente</b></button>` : ''}
          ${f!=='manual' && !_ciPrueba() ? `<button type="button" class="ci-nueva" onclick="abrirExploradorParaColeccion()"><span>🔎</span><b>Inteligente desde una búsqueda</b></button>` : ''}
          ${f!=='manual' && _ciPrueba() && !inteligentes.some(d=>d.origen && d.origen.id==='contrato') ? `<button type="button" class="ci-nueva plantilla" onclick="ciCrearEjemploContrato()"><span>🚀</span><b>Ciencia ficción imprescindible</b><small>Ejemplo del contrato</small></button>` : ''}
        </div>
        ${f!=='manual' ? `<section class="ci-plantillas" id="ci-plantillas"><div class="ci-plantillas-cab"><h3>${verTodas || !sinSmart ? 'Plantillas' : 'Para empezar'}</h3><button type="button" class="ci-link" onclick="ciVerPlantillas(${!verTodas})">${verTodas ? 'Ver menos' : 'Las 20'}</button></div>
          <div class="ci-pl-lista" id="ci-pl-lista">${CI_PLANTILLAS.slice(0, verTodas ? 20 : 5).map(p=>_ciPlantillaHtml(p, window._ciDispUltimo || null)).join('')}</div></section>` : ''}`;
      if(selFrase){ const n = document.getElementById('ci-frase-in'); if(n){ n.focus({preventScroll:true}); try{ n.setSelectionRange(selFrase[0], selFrase[1]); }catch(e){} } }
      if(f!=='manual') _ciPintarRequisitos();
      _ciSyncPintar();
    }
    // ── Bloque 9: crear escribiendo («Miniseries terminadas que pueda ver en seis horas») ──
    // Se interpreta en el dispositivo con reglas locales (ciInterpretar); no se manda la frase a ningún servicio.
    // Nada se guarda aquí: «Revisar» abre el editor con las reglas y, si algo no se entendió, el editor lo enseña y lo pregunta.
    let _ciFraseT = null;
    function _ciFraseHtml(){
      const v = window._ciFraseTexto || '';
      return `<section class="ci-frase" aria-label="Crear escribiendo">
        <form class="ci-frase-form" onsubmit="event.preventDefault(); ciFraseRevisar()">
          <span aria-hidden="true">💬</span>
          <input id="ci-frase-in" type="text" maxlength="200" autocomplete="off" enterkeyhint="go" placeholder="Miniseries terminadas que pueda ver en seis horas" value="${_escHtml(v)}" oninput="ciFraseEscribir(this.value)" aria-label="Describe la colección">
          <button type="submit" class="cta-btn" id="ci-frase-ok" ${_ciFraseLectura(v).vacia ? 'disabled' : ''}>Revisar</button>
        </form>
        <div id="ci-frase-res" aria-live="polite">${_ciFraseResHtml(v)}</div>
      </section>`;
    }
    const _ciFraseLectura = v => (v||'').trim().length < 3 ? {vacia:true, entendido:[], noResuelto:[], avisos:[]} : ciInterpretar(v);
    function _ciFraseResHtml(v){
      if(!(v||'').trim()) return '';
      const r = _ciFraseLectura(v);
      if(r.vacia) return (v||'').trim().length < 3 ? '' : `<div class="ci-frase-no"><b>Sin reglas reconocibles</b></div>`;
      return `<div class="ci-reglas">${r.entendido.map(e=>`<span title="«${_escHtml(e.frag)}»">${_escHtml(e.txt)}</span>`).join('')}</div>
        ${r.noResuelto.length ? `<div class="ci-frase-no"><b>No se puede filtrar</b><ul>${r.noResuelto.map(x=>`<li><q>${_escHtml(x.frag)}</q> ${_escHtml(x.motivo)}</li>`).join('')}</ul></div>` : ''}
        ${r.avisos.length ? `<ul class="ci-frase-avisos">${r.avisos.map(a=>`<li>${_escHtml(a)}</li>`).join('')}</ul>` : ''}`;
    }
    function ciFraseEscribir(v){
      window._ciFraseTexto = v;
      clearTimeout(_ciFraseT);
      _ciFraseT = setTimeout(()=>{
        const res = document.getElementById('ci-frase-res'), ok = document.getElementById('ci-frase-ok');
        if(res) res.innerHTML = _ciFraseResHtml(v);
        if(ok) ok.disabled = !!_ciFraseLectura(v).vacia;
      }, 200);
    }
    function ciFraseRevisar(){
      const v = (document.getElementById('ci-frase-in') || {}).value || window._ciFraseTexto || '';
      const r = _ciFraseLectura(v); if(r.vacia) return;
      // borrador propio por frase: si vuelves atrás y escribes la misma, se recupera lo que cambiaste
      const clave = 'frase:' + _sinTildesUi(r.texto).replace(/[^a-z0-9]+/g, '-').slice(0, 60);
      _ciAbrirEditor({modo:'crear', clave, def:r.def, paso:3});
    }
    const _sinTildesUi = s => String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    function _ciPlantillaHtml(p, disp){
      const r = disp ? ciRequisitos(p, disp) : (p.motivo ? ciRequisitos(p, {}) : null);
      const usada = ciLeer().some(d=>d.origen && d.origen.tipo==='plantilla' && d.origen.id===String(p.n));
      const prev = p.def ? ciResumen(ciDesdePlantilla(p.n), _ciNomGen, _ciNombres(null)).join(' · ') : '';
      const estado = !r ? '<small class="ci-pl-est">Comprobando datos…</small>'
        : r.motivo ? `<small class="ci-pl-est no">${_escHtml(r.motivo)}</small>`
        : r.ok ? `<small class="ci-pl-est si">${usada ? 'Ya la tienes' : 'Datos suficientes'}</small>`
        : `<small class="ci-pl-est no">Falta: ${_escHtml(r.faltan.join(' · '))}</small>`;
      const puede = r && r.ok;
      return `<div class="ci-pl${puede ? '' : ' off'}"><span class="ci-pl-e">${p.emoji}</span><div class="ci-pl-t"><b>${p.n}. ${_escHtml(p.nombre)}</b>${prev ? `<span>${_escHtml(prev)}</span>` : ''}${estado}</div>
        <button type="button" class="ci-pl-b" ${puede ? `onclick="ciCrearPlantilla(${p.n})"` : 'disabled'} aria-label="Crear ${_escHtml(p.nombre)}">Crear</button></div>`;
    }
    async function _ciPintarRequisitos(){
      const turno = (window._ciReqTurno = (window._ciReqTurno||0)+1), ident = _ciIdent();
      let disp; try{ disp = await _ciDisponibles(); }catch(e){ disp = {}; }
      if(turno!==window._ciReqTurno || ident!==_ciIdent()) return;
      window._ciDispUltimo = disp;
      const box = document.getElementById('ci-pl-lista'); if(!box) return;
      box.innerHTML = CI_PLANTILLAS.slice(0, window._ciVerPlantillas ? 20 : 5).map(p=>_ciPlantillaHtml(p, disp)).join('');
    }
    function abrirExploradorParaColeccion(){
      const n = typeof _expGuardadasLeer==='function' ? _expGuardadasLeer().length : 0;
      abrirExplorador();
      if(!n) setTimeout(()=>_aviso('Guarda una búsqueda y pulsa «Crear colección inteligente»'), 300);
    }

    // ══ Bloque 5 · filas en Inicio y acceso desde Descubre ══
    // Nada se fija solo: cada colección decide en «Guardar → Inicio» si sale, dónde (debajo de «Seguir viendo», en medio o abajo),
    // qué días, en qué franja (puede cruzar medianoche), en qué dispositivos, si se oculta vacía y si sale solo con novedades.
    // Última copia válida por cuenta+perfil, región, colección y revisión (cm:ci:inicio:<ident>): se pinta al momento y luego se actualiza.
    const _CI_REGION = 'ES';
    const _ciIniLs = () => `cm:ci:inicio:${_ciIdent()}`, _ciVistasLs = () => `cm:ci:vistas:${_ciIdent()}`;
    const _ciLsJson = (k, def) => { try{ const v = JSON.parse(localStorage.getItem(k)||'null'); return v && typeof v==='object' ? v : def; }catch(e){ return def; } };
    const _ciLsPoner = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };
    const _ciIniClave = def => `${_CI_REGION}|${def.rev||0}|${_ciClaveCache(def)}`;
    const _ciDisp = () => document.documentElement.classList.contains('mt-on') ? 'tv' : (window.matchMedia && matchMedia('(min-width: 900px)').matches ? 'ordenador' : 'movil');
    function _ciZona(){
      try{ const p = typeof perfiles!=='undefined' && Array.isArray(perfiles) ? perfiles.find(x=>x.id===perfilActivo) : null; if(p && p.zona_horaria) return p.zona_horaria; }catch(e){}
      try{ return Intl.DateTimeFormat().resolvedOptions().timeZone; }catch(e){ return undefined; }
    }
    const _ciMini = c => ({tipo:c.tipo, id:c.id, titulo:c.titulo, poster:c.poster, anio:c.anio, notaPublica:c.notaPublica, _prevista:c._prevista, _manual:c._manual});
    // Al abrir una colección se guarda lo que había: es la referencia de «novedades»
    function _ciMarcarVista(def, ev){
      if(!ev) return; const v = _ciLsJson(_ciVistasLs(), {});
      v[def.id] = ev.entran.map(ciClave).slice(0, 300); _ciLsPoner(_ciVistasLs(), v);
    }
    function _ciIniTarjeta(c, lista, i, nueva){
      const k = ciClave(c), t = _escHtml(c.titulo||'');
      return `<div class="similar-card ci-ini-card" role="button" tabindex="0" data-ci="${_escHtml(k)}" onclick="ciAbrirTitulo('${lista}', ${i})" onkeydown="if(event.key==='Enter'){event.preventDefault();ciAbrirTitulo('${lista}', ${i})}"${c.tipo && c.id && typeof _lp==='function' && !_ciPrueba() ? ' '+_lp({id:c.id, tipo:c.tipo, t:c.titulo, poster:c.poster}) : ''}>
        ${c.poster ? `<img loading="lazy" src="https://image.tmdb.org/t/p/w200${c.poster}" alt="${t}">` : `<span class="ci-sin-poster">${t}</span>`}${nueva ? '<span class="ci-marca-nueva">Nueva</span>' : ''}
        <div class="similar-titulo">${t}</div>
        <div class="similar-meta">${[c.anio, c._prevista!=null ? `Para ti ${_ciNf(c._prevista)}` : c.notaPublica ? `★${Number(c.notaPublica).toFixed(1)}` : ''].filter(Boolean).join(' · ')}</div>
      </div>`;
    }
    // Pinta (o actualiza) una fila. items = copia válida; estado: 'carga' | 'ok' | 'red' | 'vacia'
    function _ciIniFila(def, items, estado, nuevas){
      const sec = document.querySelector(`[data-ci-ini="${def.id}"]`); if(!sec) return;
      const cfg = def.inicio, nov = new Set(nuevas||[]);
      let lista = items || [];
      if(cfg.novedades) lista = [...lista.filter(c=>nov.has(ciClave(c))), ...lista.filter(c=>!nov.has(ciClave(c)))];
      const ocultar = (estado==='vacia' || (estado==='ok' && !lista.length)) && cfg.vacia==='ocultar' || (cfg.novedades && estado!=='carga' && !nov.size);
      sec.hidden = ocultar;
      if(ocultar) return;
      const var_ = `_ciIni_${def.id}`; window[var_] = lista;
      // conservar foco (mando / teclado) y desplazamiento al actualizar
      const act = document.activeElement, foco = act && sec.contains(act) && act.dataset ? act.dataset.ci : null;
      const sc = sec.querySelector('.similares-scroll'), izq = sc ? sc.scrollLeft : 0;
      const cuerpo = !lista.length && estado==='carga' ? Array(6).fill('<div class="similar-card"><div class="ci-ini-esq skeleton"></div></div>').join('')
        : !lista.length ? `<div class="ci-ini-vacia">${estado==='red' ? 'Sin conexión' : 'Ninguna coincidencia'}</div>`
        : lista.slice(0, 20).map((c, i)=>_ciIniTarjeta(c, var_, i, nov.has(ciClave(c)))).join('');
      const scId = `ci-ini-sc-${def.id}`;
      sec.innerHTML = `<div class="ci-ini-cab"><h3 class="ci-ini-t"><span aria-hidden="true">${_escHtml(def.emoji)}</span> ${_escHtml(def.nombre)}${nov.size ? `<span class="ci-ini-nov">${nov.size} ${nov.size===1?'nueva':'nuevas'}</span>` : ''}${estado==='red' && lista.length ? '<span class="ci-ini-off">Sin conexión</span>' : ''}</h3><button type="button" class="desc-todo" onclick="ciAbrir('${def.id}')">Ver todo ›</button></div>
        <div class="scroll-wrap">
          <div class="scroll-arrow left" aria-label="Desplazar hacia la izquierda" onclick="scrollCarrusel('${scId}',-1)">‹</div>
          <div class="similares-scroll" id="${scId}">${cuerpo}</div>
          <div class="scroll-arrow right" aria-label="Desplazar hacia la derecha" onclick="scrollCarrusel('${scId}',1)">›</div>
        </div>`;
      const sc2 = document.getElementById(scId);
      if(sc2){ sc2.scrollLeft = izq; if(typeof habilitarDragScroll==='function') habilitarDragScroll(scId); }
      if(foco){ const el = sec.querySelector(`[data-ci="${CSS.escape(foco)}"]`) || sec.querySelector('.ci-ini-card'); if(el) el.focus({preventScroll:true}); }
    }
    function _ciIniVisibles(){ return ciFilasInicio(ciLeer(), ciAhora(new Date(), _ciZona()), _ciDisp()); }
    // Estado de una fila a partir de la caché (sin red)
    function _ciIniDeCache(def){
      const c = _ciEvaluarCache(def); if(!c || c.S.cargando && !c.S.candidatos.length) return null;
      if(c.S.error==='sesion' || c.S.error==='ciclo' || c.S.error==='origen-falta') return {items:[], estado:'vacia', ev:c.ev};
      if(c.S.error==='red' && !c.S.candidatos.length) return null;
      return {items: c.ev.entran.slice(0, 20).map(_ciMini), estado: c.S.error==='red' ? 'red' : 'ok', ev:c.ev};
    }
    function _ciIniNuevas(def, ev){
      if(!def.inicio.novedades || !ev) return [];
      const v = _ciLsJson(_ciVistasLs(), {}), claves = ev.entran.map(ciClave);
      if(!Array.isArray(v[def.id])){ v[def.id] = claves.slice(0, 300); _ciLsPoner(_ciVistasLs(), v); return []; }   // primera vez: solo referencia
      return ciNovedades(claves, v[def.id]);
    }
    let _ciIniTurno = 0;
    async function ciPintarInicio(){
      const turno = ++_ciIniTurno, ident = _ciIdent();
      const pos = {arriba: document.getElementById('inicio-ci-arriba'), medio: document.getElementById('inicio-ci-medio'), abajo: document.getElementById('inicio-ci-abajo')};
      if(!pos.arriba) return;
      const defs = _ciIdent()==='invitado' ? [] : _ciIniVisibles();
      window._ciIniIds = defs.map(d=>d.id).join(',');
      // estructura: solo se rehace si cambian las filas (así no se pierde el foco ni el desplazamiento)
      Object.entries(pos).forEach(([k, el])=>{
        const ids = defs.filter(d=>d.inicio.pos===k).map(d=>d.id);
        if(el.dataset.ids===ids.join(',')) return;
        el.dataset.ids = ids.join(',');
        el.innerHTML = ids.map(id=>{ const d = defs.find(x=>x.id===id); return `<section class="ci-ini" data-ci-ini="${id}" style="--ci-color:${CI_COLOR_HEX[d.color]||CI_COLOR_HEX.rojo}" aria-label="${_escHtml(d.nombre)}"></section>`; }).join('');
      });
      const copia = _ciLsJson(_ciIniLs(), {});
      // 1) al momento: caché en memoria o última copia válida guardada (o esqueleto)
      defs.forEach(def=>{
        const m = _ciIniDeCache(def), g = copia[def.id];
        if(m) _ciIniFila(def, m.items, m.estado, _ciIniNuevas(def, m.ev));
        else if(g && g.k===_ciIniClave(def)) _ciIniFila(def, g.items, 'ok', g.nuevas);
        else _ciIniFila(def, [], 'carga');
      });
      // 2) actualizar de una en una (sin ráfagas de consultas al abrir Inicio; nunca OMDb)
      for(const def of defs){
        if(turno!==_ciIniTurno || _ciIdent()!==ident) return;
        try{ await _ciCargar(def); }catch(e){}
        if(turno!==_ciIniTurno || _ciIdent()!==ident) return;   // otra pintura o cambio de perfil: esta respuesta ya no vale
        const m = _ciIniDeCache(def);
        if(!m){ const g = copia[def.id]; _ciIniFila(def, g && g.k===_ciIniClave(def) ? g.items : [], g ? 'red' : 'vacia'); continue; }
        const c0 = _ciEvaluarCache(def); if(c0) _ciRegistrar(def, c0.S, c0.ev);
        const nuevas = _ciIniNuevas(def, m.ev);
        if(m.estado==='ok'){ const c = _ciLsJson(_ciIniLs(), {}); c[def.id] = {k:_ciIniClave(def), t:Date.now(), items:m.items, nuevas}; _ciLsPoner(_ciIniLs(), c); }
        _ciIniFila(def, m.items, m.estado, nuevas);
      }
      _ciAvisarDetectadas();
      // las copias de colecciones que ya no existen se quitan
      const c = _ciLsJson(_ciIniLs(), {}), vivos = new Set(ciLeer().map(d=>d.id));
      let quitado = false; Object.keys(c).forEach(id=>{ if(!vivos.has(id)){ delete c[id]; quitado = true; } });
      if(quitado) _ciLsPoner(_ciIniLs(), c);
    }
    // Sin red: repintar lo que ya está (al marcar vista, una excepción, al sincronizar)
    function _ciIniRepintar(){
      const p = document.getElementById('p-inicio'); if(!p || !p.classList.contains('activa')) return;
      if(window._ciIniIds!==_ciIniVisibles().map(d=>d.id).join(',')){ ciPintarInicio(); return; }
      _ciIniVisibles().forEach(def=>{ const m = _ciIniDeCache(def); if(m) _ciIniFila(def, m.items, m.estado, _ciIniNuevas(def, m.ev)); });
    }
    function ciFijarInicio(id, si){
      const l = ciLeer(), d = l.find(x=>x.id===id); if(!d) return;
      d.inicio = {...ciValidarInicio(d.inicio), fijada: !!si}; d.editada = Date.now();
      if(!_ciEscribir(l)) return;
      if(document.getElementById('p-ci').classList.contains('activa')) _ciPintarCabecera(d); else _ciPintarLista();
      _avisoDeshacer(si ? `«${d.nombre}» fijada en Inicio` : `«${d.nombre}» quitada de Inicio`, async ()=>ciFijarInicio(id, !si));
    }
    // Descubre: tus colecciones inteligentes en una fila de accesos
    function ciPintarDescubre(){
      const box = document.getElementById('desc-colecciones'); if(!box) return;
      const l = _ciIdent()==='invitado' ? [] : ciLeer().filter(d=>d.activa);
      if(!l.length){ box.innerHTML = ''; return; }
      const copia = _ciLsJson(_ciIniLs(), {});
      box.innerHTML = `<div class="desc-fila-cab"><h3>Tus colecciones</h3><button type="button" class="desc-todo" onclick="abrirMisColecciones()">Todas ›</button></div>
        <div class="ci-desc-l">${l.map(d=>{
          const c = _ciEvaluarCache(d), g = copia[d.id];
          const n = c && c.S.fin ? c.ev.entran.length + c.ev.recortadas : g ? g.items.length : null;
          return `<button type="button" class="ci-desc-b" style="--ci-color:${CI_COLOR_HEX[d.color]||CI_COLOR_HEX.rojo}" onclick="ciAbrir('${d.id}')">${_ciIcono(d)}<span class="ci-desc-t"><b>${_escHtml(d.nombre)}</b>${d.avisos!=='no' && _ciNuevasTxt(d.id) ? `<small class="ci-desc-nov">${_ciNuevasTxt(d.id)}</small>` : ''}${n!=null ? `<small>${n}${c && c.S.fin ? '' : n>=20 ? '+' : ''} ${n===1?'título':'títulos'}</small>` : ''}</span></button>`;
        }).join('')}</div>`;
    }

    // ══ Bloque 6 · novedades fiables y avisos (con la app abierta) ══
    // Instantáneas por cuenta+perfil (cm:ci:inst:<ident>): solo se guardan evaluaciones correctas; se compara con la última correcta.
    // Novedades acumuladas (cm:ci:nuevas:<ident>) para el indicador; cola del resumen semanal (cm:ci:resumen:<ident>).
    // Con la app cerrada no hay comprobación: eso necesitaría el servidor (ver docs, «Bloque 6»).
    const _ciInstLs = () => `cm:ci:inst:${_ciIdent()}`, _ciNuevasLs = () => `cm:ci:nuevas:${_ciIdent()}`, _ciResumenLs = () => `cm:ci:resumen:${_ciIdent()}`;
    const _ciNuevasDe = id => { const n = _ciLsJson(_ciNuevasLs(), {})[id]; return Array.isArray(n) ? n : []; };
    function _ciNuevasLimpiar(id){
      const n = _ciLsJson(_ciNuevasLs(), {}); if(n[id]){ delete n[id]; _ciLsPoner(_ciNuevasLs(), n); }
      const r = _ciLsJson(_ciResumenLs(), {}); if(r.items && r.items[id]){ delete r.items[id]; _ciLsPoner(_ciResumenLs(), r); }
      _ciIndicador();
    }
    window._ciDetectadas = window._ciDetectadas || [];   // inmediatos pendientes de mostrar en esta comprobación
    // Registra una evaluación: compara con la anterior, guarda la instantánea y reparte las novedades según el modo de aviso.
    // vista=true: la estás mirando ahora mismo (no hace falta avisar de lo que ya ves)
    function _ciRegistrar(def, S, ev, vista){
      if(!def || !def.id || def.id==='borrador' || !S || S.cargando && !S.candidatos.length) return [];
      const act = ciInstantanea(def, S, ev, Date.now(), _CI_REGION);
      const inst = _ciLsJson(_ciInstLs(), {}), prev = inst[def.id] || null;
      const r = ciCompararInstantaneas(prev, act);
      if(r.tipo==='invalida') return [];
      inst[def.id] = act; _ciLsPoner(_ciInstLs(), inst);
      _ciPublicarPronto(def, S, ev);
      const modo = def.avisos || 'no';
      if(modo==='no' || vista || !r.entran.length){
        // las que ya no están dejan de contar
        if(modo!=='no' && !vista){ const n = _ciLsJson(_ciNuevasLs(), {}); if(n[def.id]){ n[def.id] = ciAcumular(n[def.id], [], act.claves); _ciLsPoner(_ciNuevasLs(), n); } }
        return [];
      }
      const n = _ciLsJson(_ciNuevasLs(), {}); n[def.id] = ciAcumular(n[def.id], r.entran, act.claves); _ciLsPoner(_ciNuevasLs(), n);
      if(modo==='semanal'){ const q = _ciLsJson(_ciResumenLs(), {}); q.items = q.items || {}; q.items[def.id] = ciAcumular(q.items[def.id], r.entran, act.claves); _ciLsPoner(_ciResumenLs(), q); }
      if(modo==='inmediato') window._ciDetectadas.push({id:def.id, nombre:def.nombre, n:r.entran.length});
      _ciIndicador();
      return r.entran;
    }
    // ── Bloque 7: publicar el resultado para Android TV (solo si cambió; una vez subida la colección) ──
    const _ciPubLs = () => `cm:ci:pub:${_ciIdent()}`;
    const _ciPubCola = new Map();
    let _ciPubT = null, _ciPubSinTabla = false;
    function _ciPublicarPronto(def, S, ev){
      if(_ciPubSinTabla || _ciIdent()==='invitado') return;
      const res = ciResultadoPublicable(def, S, ev, Date.now(), _CI_REGION); if(!res) return;
      _ciPubCola.set(def.id, res);
      clearTimeout(_ciPubT); _ciPubT = setTimeout(_ciPublicarCola, 1500);
    }
    async function _ciPublicarCola(){
      const nube = _ciNube(); if(!nube || !nube.publicar){ _ciPubCola.clear(); return; }
      const ident = _ciIdent(), meta = _ciMetaLeer(), pub = _ciLsJson(_ciPubLs(), {});
      for(const [id, res] of [..._ciPubCola]){
        _ciPubCola.delete(id);
        if(_ciIdent()!==ident) return;
        if(!meta[id] || meta[id].base==null) continue;   // la colección aún no está en la nube: se publicará en la siguiente evaluación
        const firma = JSON.stringify([res.huella, res.items.map(x=>[x.t, x.i, x.pr]), res.total, res.sinVer]);
        if(pub[id]===firma) continue;
        const r = await nube.publicar(id, {v:res.v, huella:res.huella, completa:res.completa, total:res.total, sin_ver:res.sinVer, items:res.items, calculado:new Date(res.t).toISOString()});
        if(r.sinTabla){ _ciPubSinTabla = true; return; }
        if(!r.error){ pub[id] = firma; _ciLsPoner(_ciPubLs(), pub); }
      }
    }
    // Indicador: «N nuevas» en Tú → Mis colecciones (y en cada fila de la lista, que lo pinta _ciPintarLista)
    function _ciIndicador(){
      const b = document.getElementById('tu-colecciones'); if(!b) return;
      const defs = new Map(ciLeer().filter(d=>d.activa && d.avisos!=='no').map(d=>[d.id, d]));
      const n = Object.entries(_ciLsJson(_ciNuevasLs(), {})).reduce((t, [id, l])=>t + (defs.has(id) && Array.isArray(l) ? l.length : 0), 0);
      let e = b.querySelector('.ci-ind');
      if(!n){ if(e) e.remove(); return; }
      if(!e){ e = document.createElement('span'); e.className = 'ci-ind'; b.querySelector('.tu-milista-t b')?.append(e); }
      e.textContent = n > 99 ? '99+' : String(n); e.setAttribute('aria-label', `${n} ${n===1?'novedad':'novedades'}`);
    }
    function _ciNuevasTxt(id){ const n = _ciNuevasDe(id).length; return n ? `${n} ${n===1?'nueva':'nuevas'}` : ''; }
    // Comprobación en segundo plano: de una en una, solo las que avisan o salen en Inicio «con novedades», cada 6 h como mucho
    let _ciComprobando = false;
    async function ciComprobarNovedades(forzar){
      if(_ciComprobando || _ciIdent()==='invitado' || (!_ciPrueba() && (typeof sesionActual==='undefined' || !sesionActual))) return;
      if(!forzar && navigator.onLine===false) return;
      _ciComprobando = true; window._ciComprobado = Date.now();
      const ident = _ciIdent();
      try{
        // las que avisan, las de Inicio «con novedades» y las fijadas que puede ver la tele (su resultado se publica para la TV)
        const paraTele = d => d.inicio && d.inicio.fijada && (!d.inicio.disp.length || d.inicio.disp.includes('tv'));
        const defs = ciLeer().filter(d=>d.activa && (d.avisos!=='no' || (d.inicio && d.inicio.fijada && d.inicio.novedades) || paraTele(d)));
        for(const def of defs){
          if(_ciIdent()!==ident) return;
          const prev = _ciLsJson(_ciInstLs(), {})[def.id];
          if(!forzar && !ciTocaComprobar(prev, def, Date.now(), 6, _CI_REGION)) continue;
          // la copia en memoria de hace más de 6 h no vale para comparar: se vuelve a pedir
          const ck = _ciClaveCache(def), S0 = _ciCache.get(ck);
          if(S0 && !S0.cargando && (forzar || Date.now()-(S0.t||0) > 6*3600000)) _ciCache.delete(ck);
          let S = null; try{ S = await _ciCargar(def); }catch(e){}
          if(_ciIdent()!==ident) return;
          // Mi lista, Vistas, otra colección: completar los datos que falten (una tanda) para que la evaluación sea completa
          if(S && S.fin && !S.ramas){ const c = _ciEvaluarCache(def); if(c && c.ev.pendientes.length){ try{ await _ciCompletar(def, S); }catch(e){} } }
          if(_ciIdent()!==ident) return;
          const c = _ciEvaluarCache(def); if(c) _ciRegistrar(def, c.S, c.ev);
        }
        _ciAvisarDetectadas();
        _ciResumenSemanal();
        _ciIniRepintar();
        const pl = document.getElementById('p-colecciones'); if(pl && pl.classList.contains('activa')) _ciPintarLista();
      } finally { _ciComprobando = false; }
    }
    // «Al momento»: un único aviso por comprobación (nunca uno por título). Con la pestaña oculta, notificación del sistema si la diste permiso.
    async function _ciAvisarDetectadas(){
      const d = window._ciDetectadas.splice(0); if(!d.length) return;
      const txt = d.length===1 ? `«${d[0].nombre}»: ${d[0].n} ${d[0].n===1?'nueva':'nuevas'}` : `${d.length} colecciones con novedades`;
      const url = d.length===1 ? `./?ci-abrir=${encodeURIComponent(d[0].id)}` : './?ci-abrir=lista';
      if(document.visibilityState==='hidden' && typeof Notification!=='undefined' && Notification.permission==='granted'){
        try{ const reg = await navigator.serviceWorker.getRegistration(); if(reg){ await reg.showNotification('CineMood', {body:txt, icon:'icon-192.png', badge:'icon-192.png', tag:'ci-novedades', data:{url}}); return; } }catch(e){}
      }
      _ciAvisoAccion(txt, 'Ver', ()=> d.length===1 ? ciAbrir(d[0].id) : abrirMisColecciones());
    }
    // Aviso con un botón (sin depender del de «Deshacer»)
    function _ciAvisoAccion(txt, accion, fn){
      let a = document.getElementById('ci-aviso-acc');
      if(!a){ a = document.createElement('div'); a.id = 'ci-aviso-acc'; a.className = 'ci-aviso-acc'; a.setAttribute('role', 'status'); document.body.appendChild(a); }
      a.innerHTML = `<span>${_escHtml(txt)}</span><button type="button">${_escHtml(accion)}</button><button type="button" class="x" aria-label="Cerrar">✕</button>`;
      const [b, x] = a.querySelectorAll('button');
      b.onclick = ()=>{ a.classList.remove('visible'); fn(); }; x.onclick = ()=>a.classList.remove('visible');
      a.classList.add('visible'); clearTimeout(a._t); a._t = setTimeout(()=>a.classList.remove('visible'), 9000);
    }
    // Resumen semanal: al abrir, si han pasado 7 días y hay algo; la primera vez solo empieza a contar
    function _ciResumenSemanal(){
      const semanales = ciLeer().filter(d=>d.activa && d.avisos==='semanal'); if(!semanales.length) return;
      const q = _ciLsJson(_ciResumenLs(), {}), r = ciTocaResumen(q.ultimo, Date.now());
      if(!q.ultimo){ q.ultimo = r.ultimo; _ciLsPoner(_ciResumenLs(), q); return; }
      if(!r.toca) return;
      const filas = semanales.map(d=>({d, n:((q.items||{})[d.id]||[]).length})).filter(x=>x.n);
      q.ultimo = Date.now(); q.items = {}; _ciLsPoner(_ciResumenLs(), q);
      if(!filas.length) return;
      _ciHoja(`<h3 class="ci-pq-h">Esta semana en tus colecciones</h3>
        <div class="ci-resumen">${filas.map(({d, n})=>`<button type="button" class="ci-resumen-f" style="--ci-color:${CI_COLOR_HEX[d.color]||CI_COLOR_HEX.rojo}" onclick="ciCerrarHoja();ciAbrir('${d.id}')">${_ciIcono(d)}<b>${_escHtml(d.nombre)}</b><span>${n} ${n===1?'nueva':'nuevas'}</span></button>`).join('')}</div>`);
    }
    // Enlace de la notificación: ./?ci-abrir=<id> | lista
    function _ciAbrirDesdeEnlace(){
      let v = null; try{ v = new URLSearchParams(location.search).get('ci-abrir'); }catch(e){}
      if(!v) return;
      // se quita solo ese parámetro, sin reescribir los demás (?ci-prueba sigue igual)
      try{ const q = location.search.replace(/([?&])ci-abrir=[^&]*(&|$)/, (m, a, b)=>b ? a : '').replace(/[?&]$/, ''); history.replaceState(history.state, '', location.pathname + q + location.hash); }catch(e){}
      setTimeout(()=>{ if(v==='lista') abrirMisColecciones(); else ciAbrir(v); }, 300);
    }

    // ── Enganches: reevaluar al cambiar «visto», al volver a la pantalla y al cambiar de perfil ──
    (function(){
      if(typeof window.refrescarIdsVistos==='function'){
        const orig = window.refrescarIdsVistos;
        // al cambiar tu historial se vuelve a leer la biblioteca la próxima vez que haga falta
        window.refrescarIdsVistos = async function(){ const r = await orig.apply(this, arguments); try{ if(_ciBib && !_ciPrueba()) _ciBib = null; _ciReevaluar(); }catch(e){} return r; };
      }
      const obs = new MutationObserver(ms=>ms.forEach(m=>{
        if(!m.target.classList.contains('activa') || m.oldValue?.includes('activa')) return;
        if(m.target.id==='p-inicio') setTimeout(ciPintarInicio, 0);
        else if(m.target.id==='p-descubre') setTimeout(ciPintarDescubre, 0);
        else setTimeout(_ciReevaluar, 0);
      }));
      const observar = ()=>{
        ['p-ci','p-colecciones','p-inicio','p-descubre'].forEach(id=>{ const el = document.getElementById(id); if(el) obs.observe(el, {attributes:true, attributeFilter:['class'], attributeOldValue:true}); });
        if(document.getElementById('p-inicio')?.classList.contains('activa')) setTimeout(ciPintarInicio, 600);
      };
      if(document.getElementById('p-ci')) observar(); else document.addEventListener('DOMContentLoaded', observar);
      let ident = null;
      setInterval(()=>{
        const a = _ciIdent();
        if(ident!==null && a!==ident){ window._ciBorrador = null; window._ciDispUltimo = null; _ciBib = null; _ciSyncFijar('local'); _ciReevaluar(); }
        // con sesión y perfil elegido (o al cambiarlos) se sincroniza una vez
        if(a!==ident && a!=='invitado'){ _ciSyncPronto(800); setTimeout(()=>{ if(_ciIdent()===a){ _ciIndicador(); ciComprobarNovedades(); } }, 8000); }
        if(a!==ident && ident===null && a!=='invitado') _ciAbrirDesdeEnlace();
        if(a!==ident && ident!==null){ const pi = document.getElementById('p-inicio'); if(pi && pi.classList.contains('activa')) ciPintarInicio(); }
        ident = a;
        // cambio de franja u hora: si cambian las filas que tocan, se repinta Inicio
        const pi = document.getElementById('p-inicio');
        if(pi && pi.classList.contains('activa') && window._ciIniIds!=null && Date.now()-(window._ciIniMin||0) > 30000){
          window._ciIniMin = Date.now();
          if(window._ciIniIds!==_ciIniVisibles().map(d=>d.id).join(',')) ciPintarInicio();
        }
      }, 1500);
      window.addEventListener('online', ()=>_ciSyncPronto(500));
      document.addEventListener('visibilitychange', ()=>{
        if(document.visibilityState!=='visible') return;
        if(Date.now()-((window._ciSyncEstado||{}).t||0) > 30000) _ciSyncPronto(500);
        if(Date.now()-(window._ciComprobado||0) > 30*60000) setTimeout(()=>ciComprobarNovedades(), 3000);
      });
    })();
