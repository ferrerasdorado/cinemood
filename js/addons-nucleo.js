// CineMood · Núcleo de addons, sin DOM ni red: identidad, alias, pausa y fusión con la nube.
// Lo usan js/addons.js y js/fuentes.js, y también las pruebas de pruebas/addons-*.test.js (con node).
// Las mismas reglas están en android-tv/…/datos/Fuentes.kt (AddonsNucleo).
//
// Cada instalación tiene un id opaco y estable: el uuid de la fila de mis_addons (o uno creado aquí, que se usa
// al subirla). Nunca el nombre, la posición ni la dirección. Los buscadores integrados usan el espacio «int:».
(function(g){
  'use strict';
  const ALIAS_MAX = 40;
  const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function nuevoId(){
    const c = g.crypto;
    if(c && typeof c.randomUUID === 'function') return c.randomUUID();
    const b = new Uint8Array(16);
    if(c && typeof c.getRandomValues === 'function') c.getRandomValues(b); else for(let i=0;i<16;i++) b[i] = Math.floor(Math.random()*256);
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map(x=>x.toString(16).padStart(2,'0')).join('');
    return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
  }
  const esIdInstalacion = id => typeof id === 'string' && RE_UUID.test(id);
  // Buscadores integrados (TPB, Knaben, Nyaa… en la versión completa): «int:knaben»
  function idInterno(nombre){
    const s = String(nombre||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40);
    return 'int:' + (s || 'buscador');
  }
  const esInterno = id => typeof id === 'string' && id.startsWith('int:');

  // Alias: texto libre, sin saltos ni caracteres de control, hasta 40 caracteres. Vacío = sin alias.
  function aliasLimpio(s){
    if(s == null) return null;
    const t = [...String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028\u2029]/g,' ').replace(/\s+/g,' ').trim()].slice(0, ALIAS_MAX).join('').trim();
    return t || null;
  }
  const activo = a => !!a && a.activo !== false;
  const base = a => (a && (aliasLimpio(a.alias) || a.nombre)) || 'Addon';

  // Nombres que se ven: el alias o el nombre original; si dos se llaman igual, «PeLis 1» y «PeLis 2».
  // El número sale del orden de instalación (y del id a igualdad), no de la posición en la lista: es estable.
  function etiquetas(lista){
    const porNombre = new Map();
    (lista||[]).forEach(a=>{ const k = base(a).toLocaleLowerCase('es'); if(!porNombre.has(k)) porNombre.set(k, []); porNombre.get(k).push(a); });
    const res = new Map();
    for(const grupo of porNombre.values()){
      if(grupo.length === 1){ res.set(grupo[0].id, base(grupo[0])); continue; }
      [...grupo].sort((x,y)=>(Number(x.creado)||0)-(Number(y.creado)||0) || String(x.id).localeCompare(String(y.id)))
        .forEach((a,i)=>res.set(a.id, base(a)+' '+(i+1)));
    }
    return res;
  }

  // Solo los campos del manifiesto original: lo que se guarda en la columna manifest (sin alias, pausa ni ids)
  function manifiestoDe(a){
    return {nombre:a.nombre, version:a.version||'', descripcion:a.descripcion||'', resources:a.resources};
  }

  // Entradas antiguas de cm:addons (sin id, sin «creado»): se completan una vez y se guardan así
  function completar(lista, ahora){
    let cambio = false;
    const t0 = Number(ahora) || Date.now();
    const vistos = new Set();
    const out = (lista||[]).map((a,i)=>{
      const x = {...a};
      if(!esIdInstalacion(x.id) || vistos.has(x.id)){ x.id = nuevoId(); cambio = true; }
      vistos.add(x.id);
      if(!Number.isFinite(Number(x.creado)) || !x.creado){ x.creado = t0 + i; cambio = true; }   // conserva el orden en que estaban
      if(x.activo !== false && x.activo !== true){ x.activo = true; cambio = true; }
      const al = aliasLimpio(x.alias);
      if((x.alias||null) !== al){ x.alias = al; cambio = true; }
      return x;
    });
    return {lista: out, cambio};
  }

  // Cambio de alias o de pausa hecho aquí: queda pendiente de confirmar en la nube, con su hora
  function editarPrefs(lista, id, cambios, ahora){
    const t = Number(ahora) || Date.now();
    return (lista||[]).map(a=>{
      if(a.id !== id) return a;
      const x = {...a};
      if('alias' in cambios) x.alias = aliasLimpio(cambios.alias);
      if('activo' in cambios) x.activo = cambios.activo !== false;
      x.prefsT = Math.max(t, (Number(a.prefsT)||0) + 1);
      x.prefsPend = true;
      return x;
    });
  }

  const ms = v => { if(v == null) return 0; const n = typeof v === 'number' ? v : Date.parse(v); return Number.isFinite(n) ? n : 0; };

  // Fusión de lo guardado en este aparato con las filas de mis_addons de la cuenta.
  //  · duenio: la cuenta de la que es la lista local (null = nunca se ha sincronizado).
  //  · uid: la cuenta de ahora. Si es otra, lo local de la anterior no se mezcla ni se sube.
  //  · columnas: si la tabla ya tiene alias/activo/prefs_at (migración aplicada).
  // Devuelve la lista nueva, qué instalaciones hay que subir, qué preferencias hay que confirmar y cuántas se quitaron.
  function fusionar(local, remotas, {duenio=null, uid, columnas=false, limpiarManifiesto}={}){
    const otraCuenta = !!duenio && duenio !== uid;
    const propias = otraCuenta ? [] : (local||[]);
    const porId = new Map(), porUrl = new Map();
    propias.forEach(a=>{ if(a.id) porId.set(a.id, a); porUrl.set(a.url, a); });
    const lista = [], usadas = new Set(), prefsSubir = [];
    (remotas||[]).forEach(r=>{
      if(!r || typeof r.transport_url !== 'string') return;
      const man = typeof limpiarManifiesto === 'function' ? limpiarManifiesto(r.manifest) : r.manifest;
      if(!man) return;
      const l = (r.id && porId.get(r.id)) || porUrl.get(r.transport_url);
      if(l) usadas.add(l);
      const x = {url:r.transport_url, ...man, id: esIdInstalacion(r.id) ? r.id : (l && l.id) || nuevoId(),
        creado: ms(r.created_at) || (l && l.creado) || Date.now(), nube:true};
      const rT = columnas ? ms(r.prefs_at) : 0;
      const remAlias = columnas ? aliasLimpio(r.alias) : null, remActivo = columnas ? r.activo !== false : true;
      if(l && l.prefsPend && (!columnas || Number(l.prefsT||0) > rT)){
        // edición local sin confirmar y más nueva que la de la nube: se queda y se sube
        x.alias = aliasLimpio(l.alias); x.activo = l.activo !== false; x.prefsT = l.prefsT; x.prefsPend = true;
        if(columnas) prefsSubir.push({id:x.id, alias:x.alias, activo:x.activo, prefsT:x.prefsT});
      }else if(columnas){
        x.alias = remAlias; x.activo = remActivo; x.prefsT = rT; x.prefsPend = false;
      }else{
        // sin columnas en la nube: las preferencias siguen siendo solo de este aparato
        x.alias = l ? aliasLimpio(l.alias) : null; x.activo = l ? l.activo !== false : true;
        x.prefsT = l ? l.prefsT || 0 : 0; x.prefsPend = !!(l && (l.prefsPend || l.alias || l.activo === false));
      }
      lista.push(x);
    });
    const subir = [];
    let quitadas = 0;
    propias.forEach(a=>{
      if(usadas.has(a)) return;
      // Ya estuvo en la nube y ya no está: se quitó en otro aparato. No se resucita.
      if(a.nube === true){ quitadas++; return; }
      lista.push({...a, nube:false});
      subir.push(a);
    });
    lista.sort((x,y)=>(Number(x.creado)||0)-(Number(y.creado)||0) || String(x.id).localeCompare(String(y.id)));
    return {lista, subir, prefsSubir, quitadas, otraCuenta};
  }

  // Para consultar: solo las instalaciones activas que declaran ese recurso para ese tipo e id
  function maneja(a, recurso, tipo, id){
    return Array.isArray(a && a.resources) && a.resources.some(r=>r && r.name===recurso && Array.isArray(r.types) && r.types.includes(tipo) &&
      (!r.idPrefixes || !r.idPrefixes.length || r.idPrefixes.some(p=>String(id).startsWith(p))));
  }
  const activasPara = (lista, recurso, tipo, id) => (lista||[]).filter(a=>activo(a) && maneja(a, recurso, tipo, id));

  // ── Diagnóstico (fase 2): un intento por petición de red real, guardado solo en este aparato ──
  // Resultados: datos · vacio (respuesta válida sin nada) · timeout · http · red · formato · cancelada · incompatible
  const DIAG_DIAS = 30, DIAG_MAX = 500;
  const TECNICOS = new Set(['timeout','http','red','formato']);
  const RESULTADOS = new Set(['datos','vacio','timeout','http','red','formato','cancelada','incompatible']);
  // Error del fetch → tipo. Sin pruebas no se culpa a CORS: un fallo de red es «red».
  function tipoError(e){
    if(!e) return 'red';
    if(RESULTADOS.has(e.tipo)) return e.tipo;
    if(e.name === 'AbortError') return 'cancelada';
    if(e instanceof SyntaxError) return 'formato';
    return 'red';
  }
  // Retry-After: segundos o fecha HTTP → ms a esperar (máximo 10 min); 0 si no hay
  function esperaServidor(valor, ahora){
    if(valor == null || valor === '') return 0;
    const n = Number(valor);
    const msEsp = Number.isFinite(n) ? n * 1000 : Date.parse(valor) - (Number(ahora) || Date.now());
    return Number.isFinite(msEsp) && msEsp > 0 ? Math.min(msEsp, 10*60e3) : 0;
  }
  // Solo campos numéricos y cortos: nada de títulos, URL, claves, enlaces ni hashes
  function entradaDiag(x){
    const r = RESULTADOS.has(x.r) ? x.r : 'red';
    return {t: Math.round(Number(x.t) || Date.now()), ms: Math.max(0, Math.round(Number(x.ms) || 0)), r,
      n: Math.max(0, Number(x.n) | 0), tot: Math.max(0, Number(x.tot) | 0), tope: !!x.tope,
      int: x.int === 'reintento' ? 'reintento' : 'inicial', rec: String(x.rec || '').slice(0, 12), http: Number(x.http) | 0};
  }
  function podar(lista, ahora){
    const min = (Number(ahora) || Date.now()) - DIAG_DIAS * 864e5;
    const l = (lista||[]).filter(e => e && e.t >= min);
    return l.length > DIAG_MAX ? l.slice(l.length - DIAG_MAX) : l;
  }
  // almacen = {v:1, porId:{id:[entradas]}, cache:{id:n}} · devuelve uno nuevo
  function diagRegistrar(almacen, id, x, ahora){
    const a = almacen && almacen.v === 1 ? almacen : {v:1, porId:{}, cache:{}};
    const porId = {...a.porId};
    porId[id] = podar([...(porId[id] || []), entradaDiag(x)], ahora);
    return {...a, porId};
  }
  function diagCache(almacen, id){
    const a = almacen && almacen.v === 1 ? almacen : {v:1, porId:{}, cache:{}};
    return {...a, cache:{...a.cache, [id]: ((a.cache && a.cache[id]) | 0) + 1}};
  }
  // Fallos técnicos seguidos, desde el último. Una respuesta válida (también vacía) la rompe; cancelar o incompatible no cuentan.
  function racha(entradas){
    let n = 0;
    for(let i = (entradas||[]).length - 1; i >= 0; i--){
      const r = entradas[i].r;
      if(r === 'datos' || r === 'vacio') break;
      if(TECNICOS.has(r)) n++;
    }
    return n;
  }
  const revisar = entradas => racha(entradas) >= 3;
  const cuantil = (xs, q) => { if(!xs.length) return null; const s = [...xs].sort((a,b)=>a-b); return s[Math.min(s.length-1, Math.ceil(q*s.length)-1)]; };
  // Indicadores (definiciones del encargo). null = «Sin datos».
  function resumenDiag(entradas, {dias, ahora}={}){
    const min = dias ? (Number(ahora) || Date.now()) - dias*864e5 : -Infinity;
    const l = (entradas||[]).filter(e => e.t >= min);
    const red = l.filter(e => e.r === 'datos' || e.r === 'vacio' || TECNICOS.has(e.r));
    const validas = red.filter(e => e.r === 'datos' || e.r === 'vacio');
    const tiempos = validas.map(e => e.ms);
    const fallos = red.filter(e => TECNICOS.has(e.r));
    const ultOk = [...validas].pop();
    const ultErr = [...fallos].pop();
    return {
      muestras: red.length,
      disponibilidad: red.length ? validas.length / red.length : null,
      cobertura: validas.length ? validas.filter(e => e.r === 'datos').length / validas.length : null,
      mediana: cuantil(tiempos, 0.5), p95: cuantil(tiempos, 0.95),
      timeouts: l.filter(e => e.r === 'timeout').length,
      truncadas: l.filter(e => e.tope).length,
      ultimaOk: ultOk ? ultOk.t : null,
      ultimoError: ultErr ? {r: ultErr.r, http: ultErr.http, t: ultErr.t} : null,
      racha: racha(l),
    };
  }


  // ── Fase 3 · Duplicados y aportación real ──────────────────────────────────
  // Hash de torrent normalizado a hex en minúsculas (los de 32 en base32 también)
  function hexDeBase32(b){
    const A = 'abcdefghijklmnopqrstuvwxyz234567';
    let bits = '';
    for(const c of b.toLowerCase()){ const v = A.indexOf(c); if(v < 0) return null; bits += v.toString(2).padStart(5, '0'); }
    let hex = '';
    for(let i = 0; i + 4 <= bits.length; i += 4) hex += parseInt(bits.slice(i, i+4), 2).toString(16);
    return hex.length >= 40 ? hex.slice(0, 40) : null;
  }
  function hashNorm(h){
    h = String(h || '').trim();
    if(/^[a-f0-9]{40}$/i.test(h)) return h.toLowerCase();
    if(/^[a-z2-7]{32}$/i.test(h)) return hexDeBase32(h);
    return null;
  }
  function hashDe(s){
    if(!s) return null;
    const h = hashNorm(s.infoHash); if(h) return h;
    const u = String(s.url || '');
    let m = u.match(/btih:([a-f0-9]{40}|[a-z2-7]{32})(?![a-z0-9])/i);
    if(m) return hashNorm(m[1]);
    m = u.match(/\/([a-f0-9]{40})(?=[\/?#]|$)/i);
    return m ? m[1].toLowerCase() : null;
  }
  // Archivo dentro del torrent: nombre si se conoce (todos los addons lo dan igual), si no el índice; «-» si no se sabe
  function archivoDe(s){
    const bh = s && s.behaviorHints || {};
    const f = String(bh.filename || s.filename || '').split(/[\\/]/).pop().trim().toLowerCase();
    if(f) return 'f:' + f;
    const i = s && s.fileIdx;
    return Number.isInteger(i) && i >= 0 ? 'i:' + i : '-';
  }
  // Parámetros de firma o caducidad: no distinguen el archivo y no se guardan
  const FIRMA = /^(token|sig|signature|expires?|expiry|exp|st|hmac|auth|verify|policy|key-pair-id|x-amz-.*|x-goog-.*)$/i;
  function claveUrl(u){
    let url; try{ url = new URL(String(u)); }catch(e){ return null; }
    if(!/^https?:$/.test(url.protocol)) return null;
    const q = [...url.searchParams.entries()].filter(([k]) => !FIRMA.test(k)).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1);
    return url.host.toLowerCase() + url.pathname + (q.length ? '?' + q.map(([k, v]) => k + '=' + v).join('&') : '');
  }
  // Clave de grupo: hash + archivo (un torrent puede tener varios capítulos) o enlace directo sin firma. '' = no se puede agrupar.
  function claveGrupo(s){
    const h = hashDe(s);
    if(h) return 'h:' + h + ':' + archivoDe(s);
    const u = s && s.url && claveUrl(s.url);
    return u ? 'u:' + u : '';
  }
  // Solo título y tamaño: «posible coincidencia», nunca se juntan
  function claveParecida(nombre, tamano){
    const n = String(nombre || '').toLowerCase().replace(/\.[a-z0-9]{2,4}$/, '').replace(/[^a-z0-9]+/g, ' ').trim();
    return n && tamano ? n + '|' + Math.round(Number(tamano) / 1048576) : '';
  }
  // Agrupa. porProveedor: por proveedor (en su orden fijo) la lista de filas {clave, parecida, puntos}.
  // estados: por proveedor 'ok' (respuesta válida, vacía incluida), 'fallo', 'pendiente' o 'truncado'.
  // El resultado no depende del orden de llegada: solo del orden de proveedores y de posición.
  function agrupar(porProveedor, estados){
    const np = porProveedor.length;
    const grupos = [], porClave = new Map();
    const prov = porProveedor.map((filas, p) => ({brutos: filas.length, validos: 0, repInternos: 0, exclusivos: 0, compartidos: 0, grupos: 0}));
    let brutos = 0, validos = 0, repInternos = 0;
    // Un torrent sin archivo indicado (p. ej. de un buscador) se une al grupo si de ese hash solo se conoce un archivo;
    // si se conocen varios (un pack) se queda aparte, para no mezclar capítulos
    const archivos = new Map();
    porProveedor.forEach(filas => filas.forEach(f => {
      const m = f && f.valida !== false && /^h:([a-f0-9]{40}):(.+)$/.exec(f.clave || '');
      if(m && m[2] !== '-'){ const s = archivos.get(m[1]) || new Set(); s.add(m[2]); archivos.set(m[1], s); }
    }));
    const claveDe = k => { const m = /^h:([a-f0-9]{40}):-$/.exec(k || ''); const s = m && archivos.get(m[1]); return s && s.size === 1 ? 'h:' + m[1] + ':' + [...s][0] : k; };
    porProveedor.forEach((filas, p) => filas.forEach((f, i) => {
      brutos++;
      if(!f || f.valida === false) return;
      validos++; prov[p].validos++;
      const k = claveDe(f.clave);
      let g = k ? porClave.get(k) : null;
      if(!g){ g = {clave: k, filas: [], ids: [], rep: null, parecida: f.parecida || ''}; grupos.push(g); if(k) porClave.set(k, g); }
      if(g.filas.some(x => x.p === p)){ repInternos++; prov[p].repInternos++; }
      g.filas.push({p, i, puntos: Number(f.puntos) || 0});
      if(!g.ids.includes(p)) g.ids.push(p);
    }));
    for(const g of grupos){
      g.ids.sort((a, b) => a - b);
      g.rep = g.filas.reduce((m, x) => !m || x.puntos > m.puntos || (x.puntos === m.puntos && (x.p < m.p || (x.p === m.p && x.i < m.i))) ? x : m, null);
      g.ids.forEach(p => { prov[p].grupos++; if(g.ids.length > 1) prov[p].compartidos++; else prov[p].exclusivos++; });
    }
    // Orden fijo de los grupos: el de su representante
    grupos.sort((a, b) => a.rep.p - b.rep.p || a.rep.i - b.rep.i);
    // Posibles coincidencias: mismo nombre y tamaño en grupos distintos de addons distintos
    const porParecida = new Map();
    grupos.forEach(g => { if(g.parecida){ const l = porParecida.get(g.parecida) || []; l.push(g); porParecida.set(g.parecida, l); } });
    let posibles = 0;
    for(const l of porParecida.values()) if(l.length > 1 && new Set(l.flatMap(g => g.ids)).size > 1) posibles += l.length - 1;
    const est = estados || [];
    const parcial = porProveedor.some((_, p) => est[p] !== undefined && est[p] !== 'ok');
    // Comparables: los que respondieron (vacía o recortada incluidas); los caídos o pendientes, no
    const comparables = porProveedor.filter((_, p) => est[p] === undefined || est[p] === 'ok' || est[p] === 'truncado').length;
    // Exclusivos solo con al menos dos proveedores con respuesta válida; si no, «Sin determinar» (null).
    // Con alguno caído, pendiente o recortado se marcan como parciales (parcial: true), nunca definitivos.
    const determinado = comparables >= 2;
    const compartidos = grupos.filter(g => g.ids.length > 1).length;
    return {
      grupos,
      stats: {
        brutos, validos, descartados: brutos - validos, repInternos,
        grupos: grupos.length, compartidos, posibles, parcial, comparables,
        exclusivos: determinado ? grupos.filter(g => g.ids.length === 1).length : null,
        porProveedor: prov.map(x => ({...x, exclusivos: determinado ? x.exclusivos : null})),
      },
    };
  }
  // Solapamiento A/B: grupos comunes / unión. null = «Sin datos»
  function solapamiento(grupos, a, b){
    let comun = 0, union = 0;
    for(const g of grupos){ const ea = g.ids.includes(a), eb = g.ids.includes(b); if(ea || eb) union++; if(ea && eb) comun++; }
    return union ? comun / union : null;
  }


  // ── Fase 4 · Aportación por búsqueda, categorías, informe ─────────────────
  // Una entrada por búsqueda cerrada, sin títulos, enlaces ni hashes: qué instalaciones se consultaron, cuáles respondieron,
  // grupos y exclusivos de cada una (por posición) y grupos comunes por pareja («i|j»).
  const BUSQ_MAX = 500;
  function entradaBusqueda(ids, estados, agrupado, rec, t){
    const st = agrupado.stats, resp = [];
    ids.forEach((id, i) => { if(estados[i] === 'ok' || estados[i] === 'truncado') resp.push(i); });
    const pares = {};
    for(const g of agrupado.grupos) if(g.ids.length > 1)
      for(let x = 0; x < g.ids.length; x++) for(let y = x + 1; y < g.ids.length; y++){ const k = g.ids[x] + '|' + g.ids[y]; pares[k] = (pares[k] || 0) + 1; }
    return {t: Number(t) || Date.now(), rec: String(rec || '').slice(0, 12), ids: [...ids], resp, parcial: !!st.parcial, comparables: st.comparables,
      g: st.porProveedor.map(x => x.grupos), ex: st.porProveedor.map(x => x.exclusivos), pares};
  }
  function podarBusquedas(l, ahora){
    const min = (Number(ahora) || Date.now()) - DIAG_DIAS * 864e5;
    return l.filter(e => e && e.t >= min).slice(-BUSQ_MAX);
  }
  // clave: la búsqueda (en memoria); un reintento la sustituye en vez de sumar otra
  function diagBusqueda(almacen, clave, entrada, ahora){
    const a = almacen && almacen.v === 1 ? almacen : {v:1, porId:{}, cache:{}};
    const l = (a.busquedas || []).filter(e => !clave || e.k !== clave);
    return {...a, busquedas: podarBusquedas([...l, {...entrada, k: clave || undefined}], ahora)};
  }
  const enVentana = (l, dias, ahora) => { const min = dias ? (Number(ahora) || Date.now()) - dias * 864e5 : -Infinity; return (l || []).filter(e => e.t >= min); };
  // Exclusivos observados, aparte completas y parciales, solo en búsquedas con al menos dos compatibles que respondieron
  function aportacion(busquedas, id, {dias, ahora} = {}){
    const r = {busquedas: 0, grupos: 0, completas: {busquedas: 0, exclusivos: 0}, parciales: {busquedas: 0, exclusivos: 0}};
    for(const e of enVentana(busquedas, dias, ahora)){
      const i = e.ids.indexOf(id); if(i < 0 || !e.resp.includes(i)) continue;
      r.busquedas++; r.grupos += e.g[i] || 0;
      if(e.ex[i] == null || e.comparables < 2) continue;
      const lado = e.parcial ? r.parciales : r.completas;
      lado.busquedas++; lado.exclusivos += e.ex[i];
    }
    return r;
  }
  // Solapamiento A/B: grupos comunes / unión, en las búsquedas completas donde respondieron los dos. null = «Sin datos»
  function solapamientoHist(busquedas, a, b, {dias, ahora} = {}){
    let comun = 0, union = 0, n = 0;
    for(const e of enVentana(busquedas, dias, ahora)){
      if(e.parcial) continue;
      const i = e.ids.indexOf(a), j = e.ids.indexOf(b);
      if(i < 0 || j < 0 || !e.resp.includes(i) || !e.resp.includes(j)) continue;
      const c = e.pares[Math.min(i, j) + '|' + Math.max(i, j)] || 0;
      comun += c; union += (e.g[i] || 0) + (e.g[j] || 0) - c; n++;
    }
    return union ? {valor: comun / union, busquedas: n} : null;
  }
  // Categoría de una instalación para el panel
  function categoria(a){
    if(!a || esInterno(a.id)) return 'integrados';
    const rs = (a.resources || []).map(r => typeof r === 'string' ? {name: r, types: a.types || []} : {name: r && r.name, types: (r && r.types) || a.types || []});
    const st = rs.filter(r => r.name === 'stream');
    if(st.length){ const tipos = st.flatMap(r => r.types); return tipos.length && tipos.every(t => t === 'tv' || t === 'channel') ? 'directo' : 'video'; }
    if(rs.some(r => r.name === 'subtitles')) return 'subtitulos';
    if(rs.some(r => r.name === 'catalog' || r.name === 'meta')) return 'catalogo';
    return 'otros';
  }
  // Último error en palabras
  function errorLegible(e){
    if(!e) return null;
    return ({timeout: 'No respondió a tiempo', http: 'El servidor respondió con error' + (e.http ? ' ' + e.http : ''), red: 'Sin conexión con el servidor',
      formato: 'Respuesta que no se entiende', cancelada: 'Cancelada', incompatible: 'No admite este contenido'})[e.r] || 'Error';
  }
  // Orden del panel: más errores, más rápidos o más exclusivos primero; empate por etiqueta
  function ordenarPanel(filas, criterio){
    const v = f => criterio === 'rapidez' ? (f.mediana == null ? Infinity : f.mediana)
      : criterio === 'exclusivos' ? -(f.exclusivos || 0)
      : -((f.disponibilidad == null ? 0 : 1 - f.disponibilidad) * 1000 + (f.racha || 0));
    return [...filas].sort((a, b) => v(a) - v(b) || String(a.etiqueta).localeCompare(String(b.etiqueta), 'es'));
  }
  // Informe exportable: ids de informe (A1, A2…), sin alias, URL, claves ni búsquedas concretas
  function informe(almacen, instalaciones, ahora){
    ahora = Number(ahora) || Date.now();
    const a = almacen && almacen.v === 1 ? almacen : {v:1, porId:{}, cache:{}};
    const busq = a.busquedas || [];
    const lista = (instalaciones || []).map((x, i) => ({x, rid: 'A' + (i + 1)}));
    const rid = new Map(lista.map(({x, rid}) => [x.id, rid]));
    return {
      informe: 'CineMood · diagnóstico de addons', version: 1, generado: new Date(ahora).toISOString().slice(0, 10), dias: DIAG_DIAS,
      addons: lista.map(({x, rid: r}) => {
        const l = (a.porId || {})[x.id] || [];
        const d7 = resumenDiag(l, {dias: 7, ahora}), d30 = resumenDiag(l, {dias: 30, ahora});
        const sin = o => ({...o, ultimaOk: undefined, ultimoError: o.ultimoError ? o.ultimoError.r : null});
        return {id: r, categoria: categoria(x), activo: activo(x), d7: sin(d7), d30: sin(d30), aportacion30: aportacion(busq, x.id, {dias: 30, ahora}),
          solapamiento30: lista.filter(o => o.x.id !== x.id).map(o => { const s = solapamientoHist(busq, x.id, o.x.id, {dias: 30, ahora}); return s ? {con: o.rid, valor: Math.round(s.valor * 1000) / 1000, busquedas: s.busquedas} : null; }).filter(Boolean),
          lecturasCache: ((a.cache || {})[x.id]) | 0};
      }),
      busquedas: enVentana(busq, 30, ahora).length,
    };
  }


  // ── Fase 5 · Vídeo, audio e idioma por separado ────────────────────────────
  // Del texto del addon (título, nombre, archivo) se deduce; de las pistas reales (si las hay) se verifica.
  // Audio: cada pista con idioma (cast, lat, es, en, otro, ?), origen (mic, line, digital, ?), códec y canales aparte.
  // AC3, DTS, 5.1, DCP o 4K no confirman un doblaje limpio; HDTS tampoco confirma MIC.
  const B = '(?<![A-Za-z0-9])', E = '(?![A-Za-z0-9])';
  const RX = {
    sub: /\bsub(?:s|t[ií]tulos?|titles?|titulad[oa]s?)?\b|\bsubbed\b|💬/i,
    vose: new RegExp(B + 'VOSE?' + E),
    vo: new RegExp(B + '(?:VO|V\\.O\\.)' + E),
    lat: new RegExp('latino|latam|🇲🇽|🇦🇷|' + B + 'es[-_ ](?:419|mx|la)' + E + '|' + B + 'LAT' + E, 'i'),
    cast: new RegExp('castellano|🇪🇸|' + B + 'es[-_]es' + E + '|' + B + 'CAST' + E, 'i'),
    es: new RegExp('espa[ñn]ol|spanish|' + B + '(?:esp|spa)' + E, 'i'),
    esMay: new RegExp(B + 'ES' + E),
    en: new RegExp('english|ingl[eé]s|🇬🇧|🇺🇸|' + B + 'eng' + E, 'i'),
    enMay: new RegExp(B + 'EN' + E),
    otro: new RegExp('french|fran[cç]ais|fran[cç][eé]s|german|deutsch|alem[aá]n|italian|italiano|portugu[eê]s|dublado|russian|ruso|japanese|japon[eé]s|korean|coreano|🇫🇷|🇩🇪|🇮🇹|🇧🇷|🇵🇹|🇯🇵|🇰🇷|' + B + '(?:FRE|FRA|GER|ITA|JAP|JPN|RUS|POR|KOR)' + E),
    mic: new RegExp(B + 'mic' + E, 'i'),
    line: new RegExp(B + 'LINE' + E + '(?![ ._-]*OF' + E + ')|line[ ._-]?audio|audio[ ._-]?line', ''),
    lineI: /line[ ._-]?audio|audio[ ._-]?line/i,
    digital: /(?<![A-Za-z])(?:digital|limpio)(?![A-Za-z])/i,
    dual: /\bdual\b|\bmulti(?:audio|lang)?\b/i,
  };
  function codecDe(t){
    const m = t.match(/(?<![A-Za-z])(e-?ac-?3|ddp|dd\+|truehd|dts[-_ ]?hd(?:[-_ ]?ma)?|dts[-_ ]?x|dts|ac-?3|aac|flac|opus|mp3|l?pcm)(?![A-Za-z])|(?<![A-Za-z])(DD)(?=\d|\+)/i);
    if(!m) return null;
    const c = (m[1] || m[2]).toLowerCase().replace(/[-_ ]/g, '');
    return /^(eac3|ddp|dd\+)$/.test(c) ? 'eac3' : /^(ac3|dd)$/.test(c) ? 'ac3' : /^dtshd/.test(c) ? 'dts-hd' : c === 'dtsx' ? 'dts:x' : /pcm$/.test(c) ? 'pcm' : c;
  }
  function canalesDe(t){
    const m = t.match(/(?<=[A-Za-z+])([1-9])[ ._]([0-2])(?![\d])|(?<![\d.,])([1-9])\.([0-2])(?![\d])(?!\s*(?:GB|MB|GiB|MiB|TB|KB))/i);
    return m ? (m[1] ? m[1] + '.' + m[2] : m[3] + '.' + m[4]) : null;
  }
  function idiomasDe(t){
    const l = [];
    if(RX.lat.test(t)) l.push('lat');
    const sinLat = t.replace(RX.lat, ' ');
    if(RX.cast.test(sinLat)) l.push('cast');
    if(!l.length && (RX.es.test(sinLat) || RX.esMay.test(sinLat))) l.push('es');
    if(RX.en.test(t) || RX.enMay.test(t)) l.push('en');
    if(RX.otro.test(t) || RX.vo.test(t)) l.push('otro');
    return l;
  }
  function origenDe(t){
    if(RX.mic.test(t)) return 'mic';
    if(RX.line.test(t) || RX.lineI.test(t)) return 'line';
    if(RX.digital.test(t)) return 'digital';
    return '?';
  }
  function videoDe(t){
    const q = t.match(/\b(2160|1440|1080|720|576|480|360)p?\b/i);
    const res = q ? +q[1] : /\b4k\b|\buhd\b/i.test(t) ? 2160 : 0;
    const fuente = /\bremux\b/i.test(t) ? 'remux' : /blu-?ray|\bbd(?:rip|25|50)?\b|\bbrrip\b/i.test(t) ? 'bluray'
      : /web-?dl|\bweb\b|webrip/i.test(t) ? 'web' : /\bhdtv\b|\bdvb\b/i.test(t) ? 'tv' : /\bdvd(?:rip|5|9)?\b/i.test(t) ? 'dvd'
      : new RegExp(B + '(?:HD-?CAM|CAM-?Rip|CAM|HD-?TS|TS-?Rip|TELESYNC|TELECINE|HD-?TC|SCREENER|DVD-?SCR)' + E, 'i').test(t) || /(?<=[.\[\s,(_-])TS(?=[.\]\s,)_-]|$)/.test(t) ? 'cam' : null;
    const hdr = /\b(?:DV|DoVi)\b|dolby[ ._]?vision/i.test(t) ? 'dv' : /\bHDR10\+|\bHDR10plus/i.test(t) ? 'hdr10+' : /\bHDR10\b/i.test(t) ? 'hdr10' : /\bHDR\b/i.test(t) ? 'hdr' : null;
    return {res, fuente, hdr};
  }
  /**
   * Clasifica un resultado. texto: lo que dice el addon. pistas (opcional, verificadas): [{tipo:'audio'|'sub', idioma, codec, canales}].
   * Devuelve {video, audio:[{idioma, origen, codec, canales, verificado}], subs:[idiomas], multi, verificado}
   */
  function clasificar(texto, pistas){
    const t = String(texto || '');
    const segs = t.split(/\s\+\s|\s\/\s|[|\n\r,]|\s-\s/).map(x => x.trim()).filter(Boolean);
    let audio = [], subs = [], sueltos = {origen:'?', codec:null, canales:null};
    for(const seg of segs){
      if(RX.vose.test(seg)){ audio.push({idioma:'otro', origen:'?', codec:null, canales:null, etiqueta:'VO'}); if(!subs.includes('es')) subs.push('es'); continue; }
      const langs = idiomasDe(seg);
      if(RX.sub.test(seg)){
        // «SUB ES», «Subs: English»: idiomas de subtítulos, no de audio. «ES + SUB EN»: lo de antes de «sub» es audio
        const i = seg.search(RX.sub), antes = seg.slice(0, i), despues = seg.slice(i);
        idiomasDe(despues).forEach(x => { if(!subs.includes(x)) subs.push(x); });
        idiomasDe(antes).forEach(x => audio.push({idioma:x, origen:origenDe(antes), codec:codecDe(antes), canales:canalesDe(antes)}));
        continue;
      }
      const o = origenDe(seg), c = codecDe(seg), ch = canalesDe(seg);
      if(langs.length) langs.forEach(x => audio.push({idioma:x, origen:o, codec:c, canales:ch, etiqueta: x === 'otro' && RX.vo.test(seg) ? 'VO' : undefined}));
      else { if(o !== '?') sueltos.origen = o; if(c && !sueltos.codec) sueltos.codec = c; if(ch && !sueltos.canales) sueltos.canales = ch; }
    }
    // Lo que no tenía idioma al lado: a la única pista con idioma, o a una pista de idioma desconocido
    if(audio.length === 1){ const a = audio[0]; if(a.origen === '?') a.origen = sueltos.origen; a.codec = a.codec || sueltos.codec; a.canales = a.canales || sueltos.canales; }
    else if(!audio.length && (sueltos.origen !== '?' || sueltos.codec || sueltos.canales)) audio.push({idioma:'?', ...sueltos});
    audio = audio.map(a => { const x = {idioma:a.idioma, origen:a.origen, codec:a.codec || null, canales:a.canales || null, verificado:false}; if(a.etiqueta) x.etiqueta = a.etiqueta; return x; });
    // Quitar repetidas (mismo idioma): se queda la más informativa
    const porIdioma = new Map();
    for(const a of audio){ const p = porIdioma.get(a.idioma); if(!p || (p.origen === '?' && a.origen !== '?') || (!p.codec && a.codec)) porIdioma.set(a.idioma, {...(p || {}), ...a, origen: a.origen !== '?' ? a.origen : (p ? p.origen : '?'), codec: a.codec || (p && p.codec) || null, canales: a.canales || (p && p.canales) || null}); }
    audio = [...porIdioma.values()];
    let verificado = false;
    const pa = (pistas || []).filter(x => x && x.tipo === 'audio');
    if(pa.length){
      // Las pistas reales mandan: idioma, códec y canales verificados; el origen (MIC…) solo lo puede decir el texto
      verificado = true;
      audio = pa.map(x => { const id = idiomaPista(x.idioma), de = audio.find(a => a.idioma === id); return {idioma:id, origen: de ? de.origen : '?', codec: x.codec || null, canales: x.canales || null, verificado:true}; });
      const ps = (pistas || []).filter(x => x && x.tipo === 'sub').map(x => idiomaPista(x.idioma));
      if(ps.length) subs = [...new Set(ps)];
    }
    return {video: videoDe(t), audio, subs, multi: RX.dual.test(t) || audio.length > 1, verificado};
  }
  function idiomaPista(c){
    const s = String(c || '').toLowerCase();
    if(/^(es[-_](419|mx|ar|co|cl|la)|lat)/.test(s)) return 'lat';
    if(/^(es[-_]es|cast)/.test(s)) return 'cast';
    if(/^(es|spa|esp)/.test(s)) return 'es';
    if(/^(en|eng)/.test(s)) return 'en';
    return s ? 'otro' : '?';
  }
  /**
   * Filtros de audio, independientes y apagados por defecto: {ocultarMic, soloCast, origen: 'todos'|'mic'|'line'|'digital'|'?'}.
   * Ocultar MIC quita un archivo solo si no le queda ninguna pista compatible que no sea MIC (las de origen desconocido se quedan).
   */
  function pasaAudio(c, f){
    f = f || {};
    const pistas = (c && c.audio) || [];
    const compatible = a => !f.soloCast || a.idioma === 'cast';
    if(f.soloCast && !pistas.some(a => a.idioma === 'cast')) return false;
    if(f.ocultarMic && pistas.some(a => a.origen === 'mic') && !pistas.some(a => a.origen !== 'mic' && compatible(a))) return false;
    if(f.origen && f.origen !== 'todos'){
      if(f.origen === '?') { if(pistas.length && !pistas.some(a => a.origen === '?')) return false; }
      else if(!pistas.some(a => a.origen === f.origen && compatible(a))) return false;
    }
    return true;
  }
  const NOMBRE_IDIOMA = {cast:'Castellano', lat:'Latino', es:'Español', en:'Inglés', otro:'Otro', '?':'Idioma ?'};
  const NOMBRE_ORIGEN = {mic:'MIC', line:'LINE', digital:'Digital', '?':''};
  // «Castellano MIC · AC3 5.1»: etiqueta corta de una pista
  function etiquetaPista(a){
    return [a.etiqueta || NOMBRE_IDIOMA[a.idioma] || a.idioma, NOMBRE_ORIGEN[a.origen] || '', [a.codec && a.codec.toUpperCase(), a.canales].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
  }

  const API = {clasificar, pasaAudio, etiquetaPista, idiomaPista, BUSQ_MAX, entradaBusqueda, diagBusqueda, aportacion, solapamientoHist, categoria, errorLegible, ordenarPanel, informe, hashNorm, hashDe, archivoDe, claveUrl, claveGrupo, claveParecida, agrupar, solapamiento, ALIAS_MAX, DIAG_DIAS, DIAG_MAX, tipoError, esperaServidor, entradaDiag, diagRegistrar, diagCache, racha, revisar, resumenDiag, nuevoId, esIdInstalacion, idInterno, esInterno, aliasLimpio, activo, etiquetas, manifiestoDe, completar, editarPrefs, fusionar, maneja, activasPara};
  g.AddonsNucleo = API;
  if(typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
