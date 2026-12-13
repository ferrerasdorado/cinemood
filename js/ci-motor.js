// CineMood · Colecciones inteligentes · motor de reglas (bloques 2 y 3)
// Lógica pura: no toca la pantalla, ni la red, ni localStorage. La usa js/colecciones-inteligentes.js
// y también pruebas/colecciones-inteligentes.test.js (con Node), por eso exporta al final.
//
// Definición, versión 2 (contrato del documento, con nombres del proyecto):
//   { version:2, kind:'smart', id, nombre, emoji, origen:{tipo,id,nombre},
//     descripcion, color, portada:{k, poster}|null, activa, nombres:{<idPersona>:'Nombre'},
//     fuente:{ tipo:'catalogo'|'pendientes'|'historial'|'coleccion', ref:'manual:<id>'|'smart:<id>', filtros:{plats,pop,estado,mini} },
//     all:[cond], any:[cond], except:[cond],          cond = {field, op, value}
//     include:[{k:'movie:123', t, y, poster}], exclude:['tv:9'],
//     sort:[{field, direction}], limit, noTrasladados, creada, editada, rev }
//   · all: todas · any: alguna (si hay) · except: descarta si se cumple cualquiera · grupo vacío = no restringe
//   · Lógica de tres valores: true / false / null (falta el dato → «pendiente de evaluar», nunca se inventa)
//   · Orden del cálculo: permisos del perfil → reglas → + inclusiones → − exclusiones (gana la exclusión)
//     → sin duplicados → orden estable → límite
//   · Solo campos, operadores y valores de la lista blanca CI_CAMPOS: no se ejecuta ninguna expresión.
//   · Personas y géneros van siempre por identificador numérico de TMDB (los nombres se resuelven fuera).
// La versión 1 (bloque 1: reglas planas) se sigue leyendo: ciMigrar la convierte.
(function(raiz){
  'use strict';
  const CI_VERSION = 2;
  const CI_TIPOS = ['movie', 'tv'];
  const CI_LIMITE = 60, CI_LIMITE_MAX = 200, CI_MAX_COND = 20, CI_MAX_EXC = 500, CI_MAX_RAMAS = 8;

  const NUM = ['eq','ne','gt','gte','lt','lte'];
  // coste: 0 estado local · 1 datos de la lista del catálogo · 2 ficha completa · 3 predicción
  const CI_CAMPOS = {
    type:             {tipo:'enum', valores:CI_TIPOS, ops:['eq','ne'], coste:0, nombre:'Tipo'},
    watched:          {tipo:'bool', ops:['eq'], coste:0, nombre:'Vista'},
    inWatchlist:      {tipo:'bool', ops:['eq'], coste:0, nombre:'En Mi lista'},
    dismissed:        {tipo:'bool', ops:['eq'], coste:0, nombre:'Descartada'},
    year:             {tipo:'int', min:1870, max:2100, ops:NUM, coste:1, nombre:'Año'},
    genreIds:         {tipo:'ids', ops:['contains','notContains'], coste:1, nombre:'Género'},
    voteAverage:      {tipo:'num', min:0, max:10, ops:NUM, coste:1, nombre:'Nota pública'},
    voteCount:        {tipo:'int', min:0, max:10000000, ops:NUM, coste:1, nombre:'Votos'},
    originalLanguage: {tipo:'lang', ops:['eq','ne'], coste:1, nombre:'Idioma original'},
    originCountry:    {tipo:'country', ops:['contains','notContains'], coste:2, nombre:'País'},
    runtimeMinutes:   {tipo:'num', min:1, max:1000, ops:NUM, coste:2, nombre:'Duración'},
    directorIds:      {tipo:'ids', ops:['contains','notContains'], coste:2, nombre:'Director'},
    castIds:          {tipo:'ids', ops:['contains','notContains'], coste:2, nombre:'Reparto principal'},
    predicted:        {tipo:'num', min:0, max:10, ops:NUM, coste:3, nombre:'Para ti'},
    // bloque 3 · ficha completa de series
    seriesStatus:     {tipo:'enum', valores:['ended','returning','canceled','production'], ops:['eq','ne'], coste:2, nombre:'Estado de emisión'},
    seasons:          {tipo:'int', min:1, max:200, ops:NUM, coste:2, nombre:'Temporadas'},
    totalMinutes:     {tipo:'num', min:1, max:100000, ops:NUM, coste:2, nombre:'Duración total'},
    favoriteDirector: {tipo:'bool', ops:['eq'], coste:2, nombre:'Director que nunca falla'},
    // bloque 3 · tu biblioteca y tu actividad (mi_biblioteca, mi_progreso, historial)
    personalRating:   {tipo:'num', min:0, max:10, ops:NUM, coste:0, nombre:'Tu nota', bib:true},
    addedDaysAgo:     {tipo:'int', min:0, max:100000, ops:NUM, coste:0, nombre:'Días en tu lista', bib:true},
    lastWatchedDaysAgo:{tipo:'int', min:0, max:100000, ops:NUM, coste:0, nombre:'Días desde que la viste', bib:true},
    daysSinceActivity:{tipo:'int', min:0, max:100000, ops:NUM, coste:0, nombre:'Días sin verla', bib:true},
    started:          {tipo:'bool', ops:['eq'], coste:0, nombre:'Empezada', bib:true},
    abandoned:        {tipo:'bool', ops:['eq'], coste:0, nombre:'La dejé', bib:true},
    // independiente del título: permite reglas de temporada («solo en octubre»)
    currentMonth:     {tipo:'int', min:1, max:12, ops:NUM, coste:0, nombre:'Mes actual'}
  };
  const CI_COLORES = ['rojo','ambar','verde','turquesa','azul','violeta','rosa','gris'];
  // Orígenes: solo se habilitan los que se pueden comprobar en la web
  const CI_ORIGENES = [
    {id:'catalogo', nombre:'Catálogo', ok:true},
    {id:'pendientes', nombre:'Mi lista', ok:true},
    {id:'historial', nombre:'Vistas', ok:true},
    {id:'coleccion', nombre:'Otra colección', ok:true},
    {id:'descargas', nombre:'Descargas', ok:false, motivo:'No disponible en la web'},
    {id:'nas', nombre:'Inventario NAS', ok:false, motivo:'Sin inventario verificable'}
  ];
  const CI_ORDEN_CAMPOS = ['predicted','voteAverage','voteCount','year','runtimeMinutes','totalMinutes','personalRating','addedDaysAgo','lastWatchedDaysAgo','title','provider'];

  const num = v => (v===''||v==null||typeof v==='boolean'||isNaN(Number(v))) ? null : Number(v);
  const clave = c => `${c.tipo}:${c.id}`;
  const esClave = k => typeof k==='string' && /^(movie|tv):\d{1,9}$/.test(k);

  // ── Validación de una condición ──
  function ciValidarCond(c){
    if(!c || typeof c!=='object') return {error:'Condición no válida.'};
    const f = CI_CAMPOS[c.field];
    if(!f) return {error:`Campo desconocido: ${String(c.field).slice(0,30)}.`};
    if(!f.ops.includes(c.op)) return {error:`Operador no válido para ${f.nombre}: ${String(c.op).slice(0,12)}.`};
    let v = c.value;
    if(f.tipo==='enum'){ if(!f.valores.includes(v)) return {error:`Valor no válido para ${f.nombre}.`}; }
    else if(f.tipo==='bool'){ if(typeof v!=='boolean') return {error:`${f.nombre} necesita sí o no.`}; }
    else if(f.tipo==='int' || f.tipo==='num'){
      v = num(v); if(v==null) return {error:`${f.nombre} necesita un número.`};
      if(f.tipo==='int' && !Number.isInteger(v)) return {error:`${f.nombre} necesita un número entero.`};
      if(v<f.min || v>f.max) return {error:`${f.nombre} fuera de rango (${f.min}–${f.max}).`};
    }
    else if(f.tipo==='ids'){ v = num(v); if(v==null || !Number.isInteger(v) || v<=0 || v>1e9) return {error:`${f.nombre} necesita un identificador verificado.`}; }
    else if(f.tipo==='lang'){ if(!/^[a-z]{2}$/.test(v||'')) return {error:'Idioma no válido.'}; }
    else if(f.tipo==='country'){ if(!/^[A-Z]{2}$/.test(v||'')) return {error:'País no válido.'}; }
    return {cond:{field:c.field, op:c.op, value:v}};
  }
  function _validarGrupo(g, nombre, errores){
    if(g==null) return [];
    if(!Array.isArray(g)){ errores.push(`El grupo ${nombre} no es una lista.`); return []; }
    if(g.length>CI_MAX_COND) errores.push(`El grupo ${nombre} tiene más de ${CI_MAX_COND} condiciones.`);
    const out = [], vistas = new Set();
    g.slice(0, CI_MAX_COND).forEach(c=>{
      const r = ciValidarCond(c);
      if(r.error){ errores.push(r.error); return; }
      const k = JSON.stringify(r.cond); if(vistas.has(k)) return; vistas.add(k);
      out.push(r.cond);
    });
    return out;
  }
  function _validarInclude(l, errores){
    if(!Array.isArray(l)) return [];
    if(l.length>CI_MAX_EXC) errores.push(`Más de ${CI_MAX_EXC} inclusiones.`);
    const out = [], ya = new Set();
    l.slice(0, CI_MAX_EXC).forEach(x=>{
      const k = typeof x==='string' ? x : x && x.k;
      if(!esClave(k) || ya.has(k)) return; ya.add(k);
      const y = num(x && x.y);
      out.push({k, t: typeof x.t==='string' ? x.t.slice(0,120) : '', y: y && Number.isInteger(y) ? y : null,
        poster: typeof x.poster==='string' && /^\/[\w.-]{1,80}$/.test(x.poster) ? x.poster : null});
    });
    return out;
  }
  function _validarExclude(l, errores){
    if(!Array.isArray(l)) return [];
    if(l.length>CI_MAX_EXC) errores.push(`Más de ${CI_MAX_EXC} exclusiones.`);
    const out = [], ya = new Set();
    l.slice(0, CI_MAX_EXC).forEach(x=>{
      const k = typeof x==='string' ? x : x && x.k;
      if(!esClave(k) || ya.has(k)) return; ya.add(k);
      out.push(typeof x==='string' ? {k} : {k, t: typeof x.t==='string' ? x.t.slice(0,120) : '', poster: typeof x.poster==='string' && /^\/[\w.-]{1,80}$/.test(x.poster) ? x.poster : null});
    });
    return out;
  }
  function _validarFuente(fu, id, errores){
    const f = fu && typeof fu==='object' ? fu : {};
    const x = f.filtros && typeof f.filtros==='object' ? f.filtros : {};
    const filtros = {
      plats: Array.isArray(x.plats) ? x.plats.map(String).filter(s=>/^(gratis|\d{1,6})$/.test(s)).slice(0, 20) : [],
      pop: ['conocidas','indie','ocultas'].includes(x.pop) ? x.pop : '',
      estado: ['sincancel','final','emision','cancel'].includes(x.estado) ? x.estado : '',
      mini: !!x.mini
    };
    if(f.tipo==='pendientes' || f.tipo==='historial') return {tipo:f.tipo, filtros:{plats:[], pop:'', estado:'', mini:false}};
    if(f.tipo==='coleccion'){
      const ref = String(f.ref||'');
      if(!/^(manual|smart):[\w-]{1,40}$/.test(ref)){ errores.push('Origen de colección no válido.'); return {tipo:'catalogo', filtros}; }
      if(id && ref==='smart:'+id) errores.push('Una colección no puede usarse a sí misma como origen.');
      return {tipo:'coleccion', ref, filtros};
    }
    return {tipo:'catalogo', filtros};
  }
  function _validarNombres(n){
    const out = {};
    if(n && typeof n==='object') Object.entries(n).slice(0, 60).forEach(([k, v])=>{ if(/^\d{1,9}$/.test(k) && typeof v==='string' && v.trim()) out[k] = v.trim().slice(0, 80); });
    return out;
  }
  // Valida y normaliza. Devuelve {def, errores}. Acepta la versión 1 (la migra).
  function ciValidar(entrada){
    const e = [];
    let d = entrada && typeof entrada==='object' ? entrada : {};
    if(d.version!=null && Number(d.version)>CI_VERSION) e.push('Esta colección es de una versión más nueva de CineMood.');
    if(d.reglas && !Array.isArray(d.all)) d = ciMigrar(d);
    const id = /^[\w-]{1,40}$/.test(String(d.id||'')) ? String(d.id) : '';
    const nombre = String(d.nombre||'').trim().slice(0, 60);
    if(!nombre) e.push('Falta el nombre.');
    const all = _validarGrupo(d.all, 'Todas', e), any = _validarGrupo(d.any, 'Alguna', e), except = _validarGrupo(d.except, 'Excepto', e);
    const sort = (Array.isArray(d.sort) ? d.sort : []).filter(s=>s && CI_ORDEN_CAMPOS.includes(s.field)).slice(0, 3)
      .map(s=>({field:s.field, direction: s.direction==='asc' ? 'asc' : 'desc'}));
    const limiteN = num(d.limit);
    if(limiteN!=null && (limiteN<1 || limiteN>CI_LIMITE_MAX)) e.push(`El límite va de 1 a ${CI_LIMITE_MAX}.`);
    const def = {
      version: CI_VERSION, kind: 'smart', id, nombre,
      emoji: typeof d.emoji==='string' && d.emoji.length<=8 ? d.emoji : '✨',
      origen: d.origen && typeof d.origen==='object' ? {tipo:String(d.origen.tipo||'').slice(0,20), id:String(d.origen.id||'').slice(0,40), nombre:String(d.origen.nombre||'').slice(0,60)} : {tipo:'', id:'', nombre:''},
      fuente: _validarFuente(d.fuente, id, e),
      all, any, except,
      include: _validarInclude(d.include, e), exclude: _validarExclude(d.exclude, e),
      sort: sort.length ? sort : [{field:'provider', direction:'asc'}],
      limit: Math.round(Math.max(1, Math.min(CI_LIMITE_MAX, limiteN==null ? CI_LIMITE : limiteN))),
      noTrasladados: Array.isArray(d.noTrasladados) ? d.noTrasladados.map(s=>String(s).slice(0,160)).slice(0, 10) : [],
      descripcion: String(d.descripcion||'').trim().slice(0, 200),
      color: CI_COLORES.includes(d.color) ? d.color : 'rojo',
      portada: d.portada && esClave(d.portada.k) ? {k:d.portada.k, poster: typeof d.portada.poster==='string' && /^\/[\w.-]{1,80}$/.test(d.portada.poster) ? d.portada.poster : null} : null,
      activa: d.activa!==false,
      nombres: _validarNombres(d.nombres),
      inicio: ciValidarInicio(d.inicio),
      avisos: CI_AVISOS.includes(d.avisos) ? d.avisos : 'no',
      creada: num(d.creada) || 0, editada: num(d.editada) || 0, rev: Math.max(0, Math.round(num(d.rev)||0))
    };
    return {def, errores: e};
  }

  // ── Bloque 5 · fila en Inicio ──
  // inicio: {fijada, pos:'arriba'|'medio'|'abajo', dias:[0–6] (0 = domingo; vacío = todos),
  //          franja:{desde:'HH:MM', hasta:'HH:MM'}|null (puede cruzar medianoche), disp:['movil','ordenador','tv'] (vacío = todos),
  //          vacia:'ocultar'|'mostrar', novedades: solo si hay títulos nuevos desde la última vez que la abriste}
  const CI_INICIO_POS = ['arriba', 'medio', 'abajo'], CI_INICIO_DISP = ['movil', 'ordenador', 'tv'];
  const hora = h => typeof h==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(h) ? h : null;
  function ciValidarInicio(x){
    const i = x && typeof x==='object' ? x : {};
    const dias = [...new Set((Array.isArray(i.dias) ? i.dias : []).map(Number).filter(n=>Number.isInteger(n) && n>=0 && n<=6))].sort();
    const disp = [...new Set((Array.isArray(i.disp) ? i.disp : []).filter(v=>CI_INICIO_DISP.includes(v)))];
    const f = i.franja && hora(i.franja.desde) && hora(i.franja.hasta) && i.franja.desde!==i.franja.hasta ? {desde:i.franja.desde, hasta:i.franja.hasta} : null;
    return {fijada: i.fijada===true, pos: CI_INICIO_POS.includes(i.pos) ? i.pos : 'arriba', dias: dias.length===7 ? [] : dias,
      franja: f, disp: disp.length===CI_INICIO_DISP.length ? [] : disp, vacia: i.vacia==='mostrar' ? 'mostrar' : 'ocultar', novedades: i.novedades===true};
  }
  // ¿Toca enseñar la fila ahora? ahora = {dia 0–6, min 0–1439} en la zona horaria del perfil. Una franja que cruza medianoche
  // (22:00–02:00) pertenece al día en que empieza: el sábado 01:00 cuenta como «viernes noche».
  function ciInicioToca(inicio, ahora, dispositivo){
    const i = ciValidarInicio(inicio);
    if(!i.fijada) return false;
    if(i.disp.length && !i.disp.includes(dispositivo)) return false;
    const aMin = h => Number(h.slice(0,2))*60 + Number(h.slice(3));
    let dia = ahora.dia;
    if(i.franja){
      const d = aMin(i.franja.desde), h = aMin(i.franja.hasta);
      if(d < h){ if(ahora.min < d || ahora.min >= h) return false; }
      else {
        if(ahora.min >= h && ahora.min < d) return false;
        if(ahora.min < h) dia = (ahora.dia + 6) % 7;   // madrugada: es la noche del día anterior
      }
    }
    return !i.dias.length || i.dias.includes(dia);
  }
  // Día y minuto en una zona horaria (IANA). Sin zona válida, la del dispositivo.
  function ciAhora(fecha, zona){
    const f = fecha || new Date();
    try{
      const p = new Intl.DateTimeFormat('en-GB', {timeZone: zona || undefined, weekday:'short', hour:'2-digit', minute:'2-digit', hourCycle:'h23'}).formatToParts(f);
      const v = t => (p.find(x=>x.type===t)||{}).value;
      return {dia: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(v('weekday')), min: Number(v('hour'))*60 + Number(v('minute'))};
    }catch(e){ return {dia: f.getDay(), min: f.getHours()*60 + f.getMinutes()}; }
  }
  // Novedades: claves que entran ahora y no estaban la última vez que abriste la colección.
  // Sin referencia (primera vez) no hay novedades: la carga inicial nunca cuenta como «todo nuevo».
  function ciNovedades(claves, vistas){
    if(!Array.isArray(vistas)) return [];
    const v = new Set(vistas);
    return claves.filter(k=>!v.has(k));
  }
  // Orden de las filas fijadas: por posición y, dentro de cada una, por fecha de creación (la nube no guarda el orden de la
  // lista local: así la web y la TV coinciden); a igual fecha, el orden de la lista
  function ciFilasInicio(defs, ahora, dispositivo){
    return (defs||[]).filter(d=>d && d.activa!==false && ciInicioToca(d.inicio, ahora, dispositivo))
      .map((d, i)=>({d, i, p: CI_INICIO_POS.indexOf(ciValidarInicio(d.inicio).pos), c: Number(d.creada)||0}))
      .sort((a, b)=>a.p-b.p || a.c-b.c || a.i-b.i).map(x=>x.d);
  }

  // ── Bloque 6 · novedades fiables y avisos ──
  // avisos: 'no' (por defecto) · 'indicador' (marca en la app) · 'semanal' (resumen al abrir, una vez por semana) · 'inmediato' (al detectarlo con la app abierta)
  const CI_AVISOS = ['no', 'indicador', 'semanal', 'inmediato'];
  const CI_AVISO_MAX = 20;          // más entradas de golpe = cambio masivo (catálogo reordenado, datos nuevos): se toma como referencia sin avisar
  const CI_RECIENTE_DIAS = 60;      // en catálogos que no se revisan enteros solo cuentan los estrenos recientes
  const CI_DIA = 86400000;
  // Huella de lo que decide el resultado (no las excepciones manuales ni el nombre): si cambia, la comparación empieza de cero
  function ciHuella(defEntrada, region){
    const {def} = ciValidar(defEntrada);
    return JSON.stringify([region||'ES', def.fuente, def.all, def.any, def.except, def.sort, def.limit]);
  }
  // Instantánea de una evaluación. Solo vale para comparar si es correcta: sin errores de red ni páginas fallidas.
  //   completa: se revisó todo el origen (los títulos sin datos quedan aparte, en «pend», y no cuentan ni dentro ni fuera)
  //   parcial:  catálogo grande revisado hasta donde llega la muestra (sin errores)
  function ciInstantanea(def, S, ev, ahora, region){
    const t = ahora || Date.now();
    const correcta = !!S && !S.error && !S.fallos && !!ev;
    const completa = correcta && !!S.fin;
    const parcial = correcta && !completa && !S.fin;
    const recientes = (ev ? ev.entran : []).filter(x=>{
      const f = x.fecha || (x.anio ? `${x.anio}-12-31` : '');
      return f && (t - Date.parse(f)) <= CI_RECIENTE_DIAS*CI_DIA && Date.parse(f) <= t + 7*CI_DIA;
    }).map(clave);
    return {k: ciHuella(def, region), t, completa, parcial, claves: ev ? ev.entran.map(clave) : [], recientes, pend: ev ? (ev.pendientes||[]).map(clave).slice(0, 500) : []};
  }
  // Compara con la última instantánea válida. Nunca avisa en la carga inicial, al cambiar las reglas, tras un fallo
  // (el fallo no se guarda: se compara con la última correcta), con un cambio de orden ni con un cambio masivo.
  //   tipo: 'invalida' (no guardar) · 'base' (guardar sin avisar) · 'cambio' (guardar; entran = novedades)
  function ciCompararInstantaneas(prev, act){
    if(!act || !(act.completa || act.parcial)) return {tipo:'invalida', entran:[], salen:[]};
    if(!prev || prev.k!==act.k || !(prev.completa || prev.parcial)) return {tipo:'base', entran:[], salen:[]};
    const p = new Set(prev.claves), a = new Set(act.claves);
    // lo que estaba pendiente (sin datos) y ahora entra porque llegó el dato no es una novedad
    const pend = new Set(prev.pend||[]);
    let entran = act.claves.filter(k=>!p.has(k) && !pend.has(k));
    if(act.parcial || prev.parcial){ const r = new Set(act.recientes); entran = entran.filter(k=>r.has(k)); }
    const salen = prev.claves.filter(k=>!a.has(k));
    if(entran.length > CI_AVISO_MAX) return {tipo:'base', entran:[], salen:[], masivo:true};
    return {tipo:'cambio', entran, salen};
  }
  // Acumula novedades sin repetir; las que ya no están en la colección se quitan. Máximo 100 por colección.
  function ciAcumular(previas, entran, actuales){
    const a = new Set(actuales||[]), v = (previas||[]).filter(k=>a.has(k));
    (entran||[]).forEach(k=>{ if(!v.includes(k)) v.push(k); });
    return v.slice(-100);
  }
  // Resumen semanal: la primera vez solo empieza a contar; luego toca cada 7 días
  function ciTocaResumen(ultimo, ahora, dias){
    const t = ahora || Date.now();
    if(!ultimo) return {toca:false, ultimo:t};
    return {toca: t - ultimo >= (dias||7)*CI_DIA, ultimo};
  }
  // ¿Hace falta volver a comprobar? Nunca más de una vez cada 6 h por colección, salvo que cambien las reglas.
  function ciTocaComprobar(prev, def, ahora, horas, region){
    if(!prev) return true;
    if(prev.k!==ciHuella(def, region)) return true;
    return (ahora||Date.now()) - prev.t >= (horas||6)*3600000;
  }

  // ── Bloque 7 · resultado compartido con Android TV ──
  // Contrato «resultados compartidos»: la web (y en el futuro el servidor) evalúa con este motor y publica la lista ya ordenada
  // por perfil en colecciones_resultados. La TV no reevalúa las reglas: pinta este orden tal cual y solo aplica, en el momento,
  // dos filtros que conoce mejor que nadie: lo que acabas de ver (si la colección es «Sin ver») y el perfil infantil.
  const CI_RES_VERSION = 1, CI_RES_MAX = 50;
  // ¿La colección exige «Sin ver»? (condición watched = false en «Todas»)
  const ciSoloSinVer = defEntrada => { const {def} = ciValidar(defEntrada); return def.all.some(c=>c.field==='watched' && c.op==='eq' && c.value===false); };
  function ciResultadoPublicable(defEntrada, S, ev, ahora, region){
    const {def} = ciValidar(defEntrada);
    const inst = ciInstantanea(def, S, ev, ahora, region);
    if(!(inst.completa || inst.parcial)) return null;   // solo se publica una evaluación correcta
    const n = v => v==null || !Number.isFinite(Number(v)) ? null : Math.round(Number(v)*10)/10;
    return {
      v: CI_RES_VERSION, huella: inst.k, t: inst.t, completa: inst.completa,
      total: ev.entran.length + (ev.recortadas||0), sinVer: ciSoloSinVer(def),
      items: ev.entran.slice(0, CI_RES_MAX).map(c=>({
        t: c.tipo, i: c.id, n: String(c.titulo||'').slice(0, 120), p: c.poster || null, a: c.anio || null,
        f: c.fecha || null, v: n(c.notaPublica), g: Array.isArray(c.generos) ? c.generos.slice(0, 8) : [], l: c.idioma || null,
        pr: n(c._prevista)
      }))
    };
  }
  // Lo que enseña la TV a partir del resultado publicado (la misma regla que implementa Colecciones.kt; las pruebas comparan ambas)
  function ciItemsTv(res, vistos, infantil, apto){
    if(!res || !Array.isArray(res.items)) return [];
    const v = vistos instanceof Set ? vistos : new Set(vistos||[]);
    return res.items.filter(x=>!(res.sinVer && v.has(`${x.t}:${x.i}`)) && (!infantil || (apto ? apto(x) : true)));
  }

  // ── Bloque 9 · de una frase a reglas (sin modelo externo) ──
  // ciInterpretar('Miniseries terminadas que pueda ver en seis horas') → {def, entendido, noResuelto, avisos}
  // · Solo reglas locales: lo que reconoce lo convierte en condiciones del motor y lo enseña como «entendido».
  // · Lo que no sabe traducir («con giro inesperado») va a noResuelto: se enseña y se pide confirmación antes de guardar,
  //   nunca se cambia en silencio por un filtro parecido.
  // · Nunca guarda: devuelve una definición para revisarla en el editor.
  const _sinTildes = s => String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const CI_NUM_PALABRA = {un:1, una:1, uno:1, dos:2, tres:3, cuatro:4, cinco:5, seis:6, siete:7, ocho:8, nueve:9, diez:10, once:11, doce:12, quince:15, veinte:20, treinta:30, cuarenta:40, cincuenta:50, cien:100};
  const _NUM = '(\\d+(?:[.,]\\d+)?|un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta|cuarenta|cincuenta|cien)';
  const _aNum = s => { const t = _sinTildes(s); return t in CI_NUM_PALABRA ? CI_NUM_PALABRA[t] : Number(String(s).replace(',', '.')); };
  // Géneros: [palabras, id película, id serie (si TMDB usa otro)]
  const CI_GENEROS_TXT = [
    [['ciencia ficcion','ciencia-ficcion','sci-fi','scifi','futuristas?'], 878, 10765, 'Ciencia ficción'],
    [['accion'], 28, 10759, 'Acción'],
    [['aventuras?'], 12, 10759, 'Aventura'],
    [['animacion','animadas?','animados?','de dibujos','dibujos animados'], 16, 16, 'Animación'],
    [['comedias?','comicas?','de risa','graciosas?','divertidas?'], 35, 35, 'Comedia'],
    [['policiacas?','policiales?','de crimenes','de crimen','criminales?','de mafia','de mafiosos','de gangsters'], 80, 80, 'Crimen'],
    [['documentales','documental'], 99, 99, 'Documental'],
    [['dramas?','dramaticas?'], 18, 18, 'Drama'],
    [['familiares','familiar','para toda la familia','para ninos'], 10751, 10751, 'Familia'],
    [['fantasia','fantasticas?','de fantasia'], 14, 10765, 'Fantasía'],
    [['historicas?','de historia','de epoca'], 36, null, 'Historia'],
    [['terror','de miedo','miedo','horror'], 27, null, 'Terror'],
    [['musicales','musical'], 10402, null, 'Música'],
    [['misterio','de misterio','intriga'], 9648, 9648, 'Misterio'],
    [['romanticas?','romance','de amor','romanticos?'], 10749, null, 'Romance'],
    [['thrillers?','de suspense','suspense','suspenso'], 53, null, 'Thriller'],
    [['belicas?','de guerra','belicos?'], 10752, 10768, 'Bélica'],
    [['westerns?','del oeste','de vaqueros'], 37, 37, 'Western'],
  ];
  const CI_PLATS_TXT = [[['netflix'],'8','Netflix'], [['prime video','prime','amazon'],'119','Prime Video'], [['disney\\+?','disney plus'],'337','Disney+'],
    [['hbo max','hbo','max'],'1899','Max'], [['movistar\\+?','movistar plus'],'149','Movistar+'], [['apple tv\\+?','apple'],'350','Apple TV+'],
    [['skyshowtime'],'1773','SkyShowtime'], [['filmin'],'63','Filmin'], [['gratis','gratuitas?','gratuitos?'],'gratis','Gratis']];
  const CI_PAISES_TXT = [[['espanolas?','espanoles','de espana'],'ES','España'], [['coreanas?','coreanos?','de corea'],'KR','Corea del Sur'], [['japonesas?','japoneses','de japon'],'JP','Japón'],
    [['francesas?','franceses','de francia'],'FR','Francia'], [['italianas?','italianos?','de italia'],'IT','Italia'], [['britanicas?','britanicos?','inglesas?','ingleses'],'GB','Reino Unido'],
    [['alemanas?','alemanes','de alemania'],'DE','Alemania'], [['mexicanas?','mexicanos?','de mexico'],'MX','México'], [['argentinas?','argentinos?'],'AR','Argentina'],
    [['danesas?','daneses'],'DK','Dinamarca'], [['suecas?','suecos?'],'SE','Suecia'], [['noruegas?','noruegos?'],'NO','Noruega'], [['estadounidenses','americanas?','de hollywood'],'US','Estados Unidos']];
  const CI_IDIOMAS_TXT = [[['en espanol','en castellano'],'es','español'], [['en ingles','en version original inglesa'],'en','inglés'], [['en coreano'],'ko','coreano'], [['en japones'],'ja','japonés'], [['en frances'],'fr','francés']];
  const CI_VACIAS = new Set(('que de del los las el la lo en y o con para mi mis me un una unos unas a al por se ver verla verlas verlo verlos quiero dame busco buscame ponme pon puedo pueda podamos ' +
    'todas todos algo cosas alguna algunas algun algunos tipo tipos estilo como muy mas menos bien buenas buenos buena bueno sea sean esten este esta estas estos son hay tengo tenga ' +
    'ya aun e u ni le les nos te tu tus sus su hoy esta noche finde fin semana').split(' '));

  function ciInterpretar(texto, opciones){
    const o = opciones || {}, anioActual = (o.ahora ? new Date(o.ahora) : new Date()).getFullYear();
    const original = String(texto||'').replace(/\s+/g, ' ').trim().slice(0, 200);
    let t = ' ' + _sinTildes(original).replace(/[¿?¡!.,;:«»"()]/g, ' ').replace(/\s+/g, ' ') + ' ';
    const noResuelto = [];
    const noResPush = (frag, motivo) => noResuelto.push({frag: String(frag).trim(), motivo});
    const usados = [];           // tramos ya entendidos (se tachan con espacios para no reconocerlos dos veces)
    const entendido = [], avisos = [], all = [], any = [], except = [], plats = [];
    let tipo = '', mini = false, fuente = 'catalogo', pop = '', sort = null, limit = null, durPend = null;
    const consumir = (re, fn) => {
      t = t.replace(re, (...m) => { const r = fn(...m); if(r===false) return m[0]; usados.push(m[0].trim()); return ' '.repeat(m[0].length); });
    };
    const alt = l => l.map(x=>x.replace(/ /g, '\\s+')).join('|');
    const decir = (txt, frag) => entendido.push({txt, frag: String(frag).trim()});

    // 1 · Tipo
    consumir(/\s(mini-?series|miniserie)\s/g, m => { tipo = 'tv'; mini = true; decir('Miniserie', m); });
    consumir(/\s(series|serie)\s/g, m => { if(tipo && tipo!=='tv') return false; tipo = 'tv'; decir('Serie', m); });
    consumir(/\s(peliculas?|pelis?|films?|largometrajes?|cine)\s/g, m => { if(tipo==='tv') return false; tipo = 'movie'; decir('Película', m); });
    // 2 · Origen: tu lista
    consumir(/\s(?:de|en)\s+mi\s+lista\s/g, m => { fuente = 'pendientes'; decir('De Mi lista', m); });
    // 3 · Visto / sin ver (antes que los números, por «que no haya visto»)
    consumir(/\s(?:que\s+)?(?:todavia\s+|aun\s+)?no\s+(?:he|haya|hayamos|hemos)\s+visto(?:\s+todavia|\s+aun)?\s|\ssin\s+ver\s|\sno\s+vistas?\s|\snuevas\s+para\s+mi\s|\sque\s+me\s+falten\s+por\s+ver\s/g, m => { all.push({field:'watched', op:'eq', value:false}); decir('Sin ver', m); });
    consumir(/\s(?:que\s+)?(?:ya\s+)?(?:he|haya)\s+visto\s|\sya\s+vistas\s/g, m => { all.push({field:'watched', op:'eq', value:true}); decir('Vistas', m); });
    consumir(/\s(?:empezadas|a\s+medias|que\s+deje\s+a\s+medias|sin\s+terminar\s+de\s+ver)\s/g, m => { all.push({field:'started', op:'eq', value:true}); all.push({field:'watched', op:'eq', value:false}); decir('Empezadas y sin terminar', m); });
    // 4 · Estado de emisión (implica serie)
    consumir(/\s(?:terminadas?|finalizadas?|acabadas?|completas|concluidas?|cerradas?)\s/g, m => { tipo = 'tv'; all.push({field:'seriesStatus', op:'eq', value:'ended'}); decir('Finalizada', m); });
    consumir(/\s(?:en\s+emision|en\s+curso|que\s+siguen?\s+emitiendose|todavia\s+en\s+emision)\s/g, m => { tipo = 'tv'; all.push({field:'seriesStatus', op:'eq', value:'returning'}); decir('En emisión', m); });
    consumir(/\s(?:canceladas?)\s/g, m => { tipo = 'tv'; all.push({field:'seriesStatus', op:'eq', value:'canceled'}); decir('Cancelada', m); });
    consumir(new RegExp(`\\s(?:de|con)\\s+${_NUM}\\s+temporadas?\\s`, 'g'), (m, n) => { const v = _aNum(n); if(!Number.isInteger(v) || v<1 || v>200) return false; tipo = 'tv'; all.push({field:'seasons', op:'eq', value:v}); decir(`${v} ${v===1 ? 'temporada' : 'temporadas'}`, m); });
    consumir(/\s(?:de\s+una\s+sola\s+temporada|de\s+pocas\s+temporadas|cortitas\s+de\s+temporadas)\s/g, m => { tipo = 'tv'; all.push({field:'seasons', op:'lte', value: /pocas/.test(m) ? 2 : 1}); decir(/pocas/.test(m) ? 'Temporadas ≤ 2' : '1 temporada', m); });
    // 5 · Duración: «que pueda ver en seis horas», «de menos de 2 horas», «de hora y media», «cortas», «largas»
    const minutos = (n, u) => { let v = _aNum(n); if(!Number.isFinite(v)) return null; if(/^h/.test(u)) v *= 60; return Math.round(v); };
    consumir(new RegExp(`\\s(?:que\\s+(?:pueda|podamos|se\\s+pueda)\\s+ver\\s+en|que\\s+se\\s+vea\\s+en|para\\s+ver\\s+en|que\\s+duren?|de|en)\\s+(?:menos\\s+de\\s+|como\\s+mucho\\s+|maximo\\s+|un\\s+maximo\\s+de\\s+|no\\s+mas\\s+de\\s+)?${_NUM}\\s*(horas?|h|minutos?|min)(\\s+y\\s+media)?\\s`, 'g'),
      (m, n, u, media) => { let v = minutos(n, u); if(v==null || v<1) return false; if(media && /^h/.test(u)) v += 30; durPend = {v, menos: /menos\s+de/.test(m), frag:m}; });
    consumir(/\s(?:de\s+)?hora\s+y\s+media\s/g, m => { durPend = {v:90, menos:false, frag:m}; });
    consumir(/\s(?:cortas?|cortitas?|cortos|breves)\s/g, m => { durPend = {v:null, corta:true, frag:m}; });
    consumir(/\s(?:largas?|largos|eternas?)\s/g, m => { durPend = {v:null, larga:true, frag:m}; });
    // 6 · Años y décadas
    const decada = d => { d = Number(d); return d < 30 ? 2000 + d : d < 100 ? 1900 + d : d; };
    consumir(/\s(?:de\s+)?(?:los\s+)?(?:anos\s+)?(20[0-2]0|19[2-9]0|[2-9]0)s?\s/g, (m, d) => { if(!/los|anos|s\s$/.test(m)) return false; const a = decada(d); all.push({field:'year', op:'gte', value:a}, {field:'year', op:'lte', value:a+9}); decir(`Años ${a % 100 === 0 && a >= 2000 ? a : "'" + String(a).slice(2)} (${a}–${a+9})`, m); });
    const DEC_TXT = {veinte:1920, treinta:1930, cuarenta:1940, cincuenta:1950, sesenta:1960, setenta:1970, ochenta:1980, noventa:1990, 'dos mil':2000};
    consumir(/\s(?:de\s+)?(?:los\s+)?(?:anos\s+)(veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa)\s|\s(?:de\s+los\s+)(ochenta|noventa|setenta|sesenta)\s/g, (m, a1, a2) => { const a = DEC_TXT[a1||a2]; all.push({field:'year', op:'gte', value:a}, {field:'year', op:'lte', value:a+9}); decir(`Años ${a}–${a+9}`, m); });
    consumir(/\s(?:antes\s+de(?:l)?|anteriores\s+a(?:l)?|hasta(?:\s+el)?)\s+(1[89]\d\d|20\d\d)\s/g, (m, a) => { const v = Number(a), op = /hasta/.test(m) ? 'lte' : 'lt'; all.push({field:'year', op, value:v}); decir(op==='lte' ? `Hasta ${v}` : `Antes de ${v}`, m); });
    consumir(/\s(?:desde(?:\s+el)?|a\s+partir\s+de(?:l)?|posteriores\s+a(?:l)?|despues\s+de(?:l)?)\s+(1[89]\d\d|20\d\d)\s/g, (m, a) => { const v = Number(a) + (/posteriores|despues/.test(m) ? 1 : 0); all.push({field:'year', op:'gte', value:v}); decir(`Desde ${v}`, m); });
    consumir(/\s(?:de|del)\s+(?:ano\s+)?(1[89]\d\d|20\d\d)\s/g, (m, a) => { all.push({field:'year', op:'eq', value:Number(a)}); decir(a, m); });
    consumir(/\s(?:recientes|estrenos?|nuevas|novedades|de\s+este\s+ano|actuales)\s/g, m => { const v = /este\s+ano/.test(m) ? anioActual : anioActual - 2; all.push({field:'year', op:'gte', value:v}); decir(`Desde ${v}`, m); });
    consumir(/\s(?:clasicas?|clasicos|antiguas?|de\s+toda\s+la\s+vida)\s/g, m => { all.push({field:'year', op:'lte', value:1979}); decir('Hasta 1979', m); });
    // 7 · Notas: «para mí» (prevista), público, votos
    consumir(new RegExp(`\\s(?:que\\s+me\\s+(?:vayan\\s+a\\s+)?(?:gusten|encanten)|a\\s+mi\\s+gusto|con\\s+(?:nota\\s+)?para\\s+ti\\s+(?:de\\s+)?(?:al\\s+menos\\s+|mas\\s+de\\s+|minimo\\s+)?${_NUM}|para\\s+mi(?:\\s+de\\s+(?:al\\s+menos\\s+)?${_NUM})?)\\s`, 'g'),
      (m, n1, n2) => { const n = n1 || n2, v = n ? _aNum(n) : 8; if(!(v>=0 && v<=10)) return false; all.push({field:'predicted', op:'gte', value:v}); decir(`Para ti ≥ ${nf(v)}`, m); });
    consumir(new RegExp(`\\s(?:con\\s+)?(?:una\\s+)?(?:nota|puntuacion|valoracion)\\s+(?:publica\\s+)?(?:de\\s+)?(?:al\\s+menos\\s+|minima\\s+de\\s+|mayor\\s+(?:de|que)\\s+|superior\\s+a\\s+|mas\\s+de\\s+|por\\s+encima\\s+de\\s+)?${_NUM}(?:\\s+o\\s+mas)?\\s`, 'g'),
      (m, n) => { const v = _aNum(n); if(!(v>=0 && v<=10)) return false; all.push({field:'voteAverage', op:'gte', value:v}); decir(`Público ≥ ${nf(v)}`, m); });
    consumir(/\s(?:bien\s+valoradas?|muy\s+valoradas?|con\s+buenas?\s+notas?|aclamadas?|de\s+culto|imprescindibles|obras\s+maestras)\s/g, m => { all.push({field:'voteAverage', op:'gte', value:7.5}, {field:'voteCount', op:'gte', value:500}); decir('Público ≥ 7,5 · 500 votos', m); });
    consumir(/\s(?:poco\s+conocidas?|desconocidas?|joyas\s+ocultas|ocultas|que\s+nadie\s+conoce)\s/g, m => { pop = 'ocultas'; decir('Poco conocidas', m); });
    consumir(/\s(?:independientes|indies?)\s/g, m => { pop = 'indie'; decir('Independientes', m); });
    consumir(/\s(?:muy\s+conocidas?|populares|taquilleras?|famosas?|conocidas?)\s/g, m => { pop = 'conocidas'; decir('Muy conocidas', m); });
    // 8 · Plataformas
    CI_PLATS_TXT.forEach(([pal, id, nombre]) => consumir(new RegExp(`\\s(?:en\\s+|de\\s+)?(?:${alt(pal)})\\s`, 'g'), m => { if(!plats.includes(id)) plats.push(id); decir(nombre, m); }));
    // 9 · Idioma y país (y anime)
    consumir(/\s(?:anime|animes)\s/g, m => { all.push({field:'genreIds', op:'contains', value:16}, {field:'originalLanguage', op:'eq', value:'ja'}); decir('Animación · japonés', m); });
    CI_IDIOMAS_TXT.forEach(([pal, cod, nombre]) => consumir(new RegExp(`\\s(?:${alt(pal)})\\s`, 'g'), m => { all.push({field:'originalLanguage', op:'eq', value:cod}); decir(`Idioma ${nombre}`, m); }));
    CI_PAISES_TXT.forEach(([pal, cod, nombre]) => consumir(new RegExp(`\\s(?:${alt(pal)})\\s`, 'g'), m => { all.push({field:'originCountry', op:'contains', value:cod}); decir(`País: ${nombre}`, m); }));
    // 10 · Géneros: «sin romance» / «que no sean de terror» → Excepto; el resto → Todas
    const generoDe = (g) => { const id = tipo==='tv' ? g[2] : g[1]; return id; };
    const gensPend = [], gensFuera = [];
    CI_GENEROS_TXT.forEach(g => {
      consumir(new RegExp(`\\s(?:sin|excepto|menos|salvo|que\\s+no\\s+sean?(?:\\s+de)?|nada\\s+de)\\s+(?:${alt(g[0])})\\s`, 'g'), m => { gensFuera.push({g, m}); });
      consumir(new RegExp(`\\s(?:de\\s+|con\\s+)?(?:${alt(g[0])})\\s`, 'g'), m => { gensPend.push({g, m}); });
    });
    // 11 · Orden y límite: «las 10 mejores», «top 20»
    consumir(new RegExp(`\\s(?:las?\\s+|los\\s+)?(?:top\\s+${_NUM}|${_NUM}\\s+mejor(?:es)?)\\s`, 'g'), (m, a, b) => { const v = _aNum(a||b); if(!Number.isInteger(v) || v<1 || v>CI_LIMITE_MAX) return false; limit = v; sort = [{field:'voteAverage', direction:'desc'}]; decir(`Las ${v} con mejor nota`, m); });
    consumir(/\s(?:las?\s+|los\s+)?mejor(?:es)?\s/g, m => { sort = [{field:'voteAverage', direction:'desc'}]; decir('Ordenadas por nota', m); });
    consumir(/\s(?:ordenadas?\s+por\s+(?:fecha|ano)|las?\s+mas\s+recientes\s+primero)\s/g, m => { sort = [{field:'year', direction:'desc'}]; decir('Las más recientes primero', m); });
    // 12 · Personas: no hay forma segura de pasar un nombre a un identificador sin buscarlo → se avisa
    const personas = [];
    consumir(/\s(?:dirigidas?\s+por|del?\s+director|de\s+la\s+directora|con|protagonizadas?\s+por)\s+([a-z][a-z'-]*(?:\s+[a-z][a-z'-]*){1,2})\s/g, (m, nombre) => {
      const pal = nombre.split(' ');
      if(pal.some(p=>CI_VACIAS.has(p) || p.length < 3)) return false;
      // solo si en el texto original empieza por mayúscula (un nombre propio), para no confundir «con giro inesperado»
      const enOriginal = original.split(/\s+/).find(w=>_sinTildes(w)===pal[0]);
      if(!enOriginal || enOriginal[0]!==enOriginal[0].toUpperCase() || enOriginal[0]===enOriginal[0].toLowerCase()) return false;
      personas.push(original.split(/\s+/).filter(w=>pal.includes(_sinTildes(w))).join(' ') || nombre);
    });

    // Ya se sabe el tipo: géneros con su id de película o de serie
    const sinTipoDistinto = !tipo && gensPend.some(x=>x.g[1]!==x.g[2]);
    gensPend.forEach(({g, m}) => {
      const idPeli = g[1], idSerie = g[2];
      if(tipo==='tv' && idSerie==null){ noResPush(m, `${g[3]}: TMDB no lo usa en series`); return; }
      if(!tipo && idPeli!==idSerie){
        if(idSerie==null){ tipo = 'movie'; all.push({field:'genreIds', op:'contains', value:idPeli}); decir(g[3], m); avisos.push(`${g[3]} solo existe en películas: se buscan películas.`); return; }
        // película o serie con distinto id: uno u otro (grupo Alguna)
        any.push({field:'genreIds', op:'contains', value:idPeli}, {field:'genreIds', op:'contains', value:idSerie}); decir(g[3], m); return;
      }
      all.push({field:'genreIds', op:'contains', value: tipo==='tv' ? idSerie : idPeli}); decir(g[3], m);
    });
    gensFuera.forEach(({g, m}) => {
      const ids = tipo==='tv' ? [g[2]] : tipo==='movie' ? [g[1]] : [...new Set([g[1], g[2]])];
      ids.filter(x=>x!=null).forEach(id=>except.push({field:'genreIds', op:'contains', value:id}));
      decir(`Sin ${g[3].toLowerCase()}`, m);
    });
    if(sinTipoDistinto && gensPend.filter(x=>x.g[1]!==x.g[2]).length > 1) avisos.push('Varios géneros con nombre distinto en series: puede entrar una que cumpla solo uno. Elige película o serie para afinar.');
    // Duración, ya con el tipo: una serie se mide entera; una película, por su duración
    if(durPend){
      const m = durPend.frag;
      if((durPend.corta || durPend.larga) && !tipo){ tipo = 'movie'; avisos.push('«Corta» o «larga» sin decir película o serie: se buscan películas.'); }
      if(durPend.corta){ if(tipo==='tv'){ all.push({field:'runtimeMinutes', op:'lte', value:30}); decir('Capítulos ≤ 30 min', m); } else { all.push({field:'runtimeMinutes', op:'lte', value:100}); decir('≤ 100 min', m); } }
      else if(durPend.larga){ if(tipo==='tv'){ all.push({field:'totalMinutes', op:'gte', value:1200}); decir('Total ≥ 20 h', m); } else { all.push({field:'runtimeMinutes', op:'gte', value:150}); decir('≥ 150 min', m); } }
      else if(tipo==='tv'){ all.push({field:'totalMinutes', op:'lte', value:durPend.v}); decir(`Total ≤ ${_horas(durPend.v)}`, m); }
      else { if(!tipo) tipo = 'movie'; all.push({field:'runtimeMinutes', op: durPend.menos ? 'lt' : 'lte', value:durPend.v}); decir(`${durPend.menos ? '<' : '≤'} ${durPend.v} min`, m); }
    }
    if(tipo) all.unshift({field:'type', op:'eq', value:tipo});

    // Lo que queda sin entender: palabras con contenido, agrupadas en el orden del texto
    personas.forEach(p => noResPush(p, 'Persona: búscala en el editor (paso Reglas → Personas)'));
    const resto = t.split(/\s{2,}/).map(s=>s.trim()).filter(Boolean);
    resto.forEach(trozo => {
      const pal = trozo.split(' ').filter(w=>w && !CI_VACIAS.has(w) && !/^\d+$/.test(w));
      if(pal.length) noResPush(_recuperarOriginal(original, trozo), 'No hay un dato con el que filtrarlo');
    });
    // Sin nada reconocible no se propone una colección vacía «de todo»
    const vacia = !entendido.length;
    const def = {
      nombre: original ? original[0].toUpperCase() + original.slice(1, 60) : '', emoji:'💬', color:'azul',
      origen:{tipo:'frase', id:'', nombre: original.slice(0, 60)},
      fuente:{tipo:fuente, filtros: fuente==='catalogo' ? {plats, pop, estado:'', mini} : {}},
      all, any, except:[...except, {field:'dismissed', op:'eq', value:true}],
      noTrasladados: noResuelto.map(x=>`«${x.frag}»: ${x.motivo}.`),
    };
    if(sort) def.sort = sort; else if(all.some(c=>c.field==='predicted')) def.sort = [{field:'predicted', direction:'desc'}];
    if(limit) def.limit = limit;
    if(fuente!=='catalogo' && (plats.length || pop || mini)) avisos.push('Plataformas, popularidad y miniserie solo se aplican al buscar en el catálogo.');
    return {def, entendido, noResuelto, avisos, vacia, texto: original};
  }
  // El trozo sin entender tal como lo escribió la persona (con tildes y mayúsculas)
  function _recuperarOriginal(original, trozo){
    const pal = original.split(/\s+/), norm = pal.map(w=>_sinTildes(w).replace(/[¿?¡!.,;:«»"()]/g, '')), obj = trozo.split(' ');
    for(let i=0; i+obj.length<=norm.length; i++) if(obj.every((w, j)=>norm[i+j]===w)) return pal.slice(i, i+obj.length).join(' ').replace(/[.,;:!?]+$/, '');
    return trozo;
  }

  // ── Versión 1 → 2 ──
  const ORDEN_V1 = {prevista:[{field:'predicted', direction:'desc'}], pop:[{field:'provider', direction:'asc'}], nota:[{field:'voteAverage', direction:'desc'}], nuevo:[{field:'year', direction:'desc'}]};
  function ciMigrar(v1){
    const r = v1.reglas || {}, x = v1.extra || {};
    const simple = {tipo:r.tipo, gens:r.gens, desde:r.desde, hasta:r.hasta, durMin:r.durMin, durMax:r.durMax, prevista:r.prevista, sinVer:r.sinVer!==false, nota:r.nota, idioma:x.idioma, pais:x.pais};
    const {all} = ciDesdeSimple(simple, null);
    return {...v1, version:2, reglas:undefined, extra:undefined, orden:undefined,
      fuente:{tipo:'catalogo', filtros:{plats:x.plats||[], pop:x.pop||'', estado:x.estado||'', mini:!!x.mini}},
      all, any:[], except:[{field:'dismissed', op:'eq', value:true}],
      include:[], exclude:[], sort: ORDEN_V1[v1.orden] || ORDEN_V1.prevista, limit: v1.limite || CI_LIMITE};
  }

  // ── Forma «sencilla» (la que edita la interfaz actual) ↔ condiciones ──
  // Lo que no cabe en la forma sencilla se devuelve en «resto» y se conserva intacto al guardar.
  function ciASimple(def){
    const s = {tipo:null, gens:[], desde:'', hasta:'', durMin:null, durMax:null, prevista:null, sinVer:false, nota:null, idioma:'', pais:''};
    const resto = {all:[], any:(def.any||[]).slice(), except:(def.except||[]).slice()};
    (def.all||[]).forEach(c=>{
      const k = `${c.field}|${c.op}`;
      if(k==='type|eq' && !s.tipo) s.tipo = c.value;
      else if(k==='genreIds|contains') s.gens.push(c.value);
      else if(k==='year|gte' && !s.desde) s.desde = String(c.value);
      else if(k==='year|gt' && !s.desde) s.desde = String(c.value+1);
      else if(k==='year|lte' && !s.hasta) s.hasta = String(c.value);
      else if(k==='year|lt' && !s.hasta) s.hasta = String(c.value-1);
      else if(k==='runtimeMinutes|lt' && s.durMax==null) s.durMax = c.value;
      else if(k==='runtimeMinutes|gte' && s.durMin==null) s.durMin = c.value;
      else if(k==='predicted|gte' && s.prevista==null) s.prevista = c.value;
      else if(k==='watched|eq' && c.value===false) s.sinVer = true;
      else if(k==='voteAverage|gte' && s.nota==null) s.nota = c.value;
      else if(k==='originalLanguage|eq' && !s.idioma) s.idioma = c.value;
      else if(k==='originCountry|contains' && !s.pais) s.pais = c.value;
      else resto.all.push(c);
    });
    return {simple:s, resto};
  }
  function ciDesdeSimple(s, resto){
    const all = [], n = v => num(v);
    if(CI_TIPOS.includes(s.tipo)) all.push({field:'type', op:'eq', value:s.tipo});
    (s.gens||[]).forEach(g=>{ if(n(g)) all.push({field:'genreIds', op:'contains', value:n(g)}); });
    if(n(s.desde)) all.push({field:'year', op:'gte', value:n(s.desde)});
    if(n(s.hasta)) all.push({field:'year', op:'lte', value:n(s.hasta)});
    if(n(s.durMin)!=null) all.push({field:'runtimeMinutes', op:'gte', value:n(s.durMin)});
    if(n(s.durMax)!=null) all.push({field:'runtimeMinutes', op:'lt', value:n(s.durMax)});
    if(n(s.prevista)!=null) all.push({field:'predicted', op:'gte', value:n(s.prevista)});
    if(n(s.nota)!=null) all.push({field:'voteAverage', op:'gte', value:n(s.nota)});
    if(s.sinVer) all.push({field:'watched', op:'eq', value:false});
    if(s.idioma) all.push({field:'originalLanguage', op:'eq', value:s.idioma});
    if(s.pais) all.push({field:'originCountry', op:'contains', value:s.pais});
    const r = resto || {all:[], any:[], except:[]};
    return {all:[...all, ...(r.all||[])], any:(r.any||[]).slice(), except:(r.except||[]).slice()};
  }

  // ── Evaluación ──
  // Una condición: true / false / null (falta el dato). Un dato ausente nunca equivale a cero.
  function ciCondicion(c, x, valor){
    const v = valor(c.field, x);
    if(v===undefined || v===null || (typeof v==='number' && isNaN(v))) return null;
    const f = CI_CAMPOS[c.field];
    if(f.tipo==='ids' || f.tipo==='country'){
      if(!Array.isArray(v)) return null;
      const dentro = v.includes(c.value);
      return c.op==='contains' ? dentro : !dentro;
    }
    switch(c.op){
      case 'eq': return v===c.value;
      case 'ne': return v!==c.value;
      case 'gt': return v>c.value;
      case 'gte': return v>=c.value;
      case 'lt': return v<c.value;
      case 'lte': return v<=c.value;
    }
    return null;
  }
  const porCoste = g => g.slice().sort((a,b)=>CI_CAMPOS[a.field].coste - CI_CAMPOS[b.field].coste);
  // Todas: false si alguna es false; si no, null si falta alguna. Para en el primer false (no pide más datos).
  function _todas(g, x, valor, faltan){
    let desconocido = false; const f = [];
    for(const c of porCoste(g)){ const r = ciCondicion(c, x, valor); if(r===false) return false; if(r===null){ desconocido = true; f.push(c.field); } }
    if(desconocido){ f.forEach(k=>faltan.add(k)); return null; }
    return true;
  }
  // Alguna: true si alguna es true (para ahí); si no, null si falta alguna; vacía = true.
  function _alguna(g, x, valor, faltan){
    if(!g.length) return true;
    let desconocido = false; const f = [];
    for(const c of porCoste(g)){ const r = ciCondicion(c, x, valor); if(r===true) return true; if(r===null){ desconocido = true; f.push(c.field); } }
    if(desconocido){ f.forEach(k=>faltan.add(k)); return null; }
    return false;
  }
  // Excepto: descarta (true) si se cumple cualquiera; null si no se cumple ninguna pero falta alguna.
  function _excepto(g, x, valor, faltan){
    let desconocido = false; const f = [];
    for(const c of porCoste(g)){ const r = ciCondicion(c, x, valor); if(r===true) return true; if(r===null){ desconocido = true; f.push(c.field); } }
    if(desconocido){ f.forEach(k=>faltan.add(k)); return null; }
    return false;
  }
  // Resultado de las reglas para un candidato: true · false · null (+ campos que faltan)
  function ciReglas(def, x, valor){
    const faltan = new Set();
    const a = _todas(def.all, x, valor, faltan); if(a===false) return {r:false, faltan:[]};
    const e = _excepto(def.except, x, valor, faltan); if(e===true) return {r:false, faltan:[]};
    const o = _alguna(def.any, x, valor, faltan); if(o===false) return {r:false, faltan:[]};
    if(a===null || e===null || o===null) return {r:null, faltan:[...faltan]};
    return {r:true, faltan:[]};
  }
  // «Por qué aparece aquí»: cada condición con su resultado (sin atajos)
  function ciExplicar(defEntrada, x, ctx){
    const {def} = ciValidar(defEntrada), valor = _valorDe(ctx);
    const fila = g => c => ({grupo:g, cond:c, r:ciCondicion(c, x, valor)});
    return {grupos:[...def.all.map(fila('all')), ...def.any.map(fila('any')), ...def.except.map(fila('except'))], ...ciReglas(def, x, valor)};
  }

  // Valores que ya trae el candidato (de la lista del catálogo o de su ficha)
  function ciValorBasico(campo, c){
    switch(campo){
      case 'type': return c.tipo;
      case 'year': return num(c.anio);
      case 'genreIds': return Array.isArray(c.generos) ? c.generos : null;
      case 'voteAverage': return num(c.notaPublica);
      case 'voteCount': return num(c.votos);
      case 'originalLanguage': return c.idioma || null;
      case 'originCountry': return Array.isArray(c.paises) ? c.paises : null;
      case 'runtimeMinutes': return num(c.duracion);
      case 'directorIds': return Array.isArray(c.directores) ? c.directores : null;
      case 'castIds': return Array.isArray(c.reparto) ? c.reparto : null;
      case 'seriesStatus': return c.estado || null;
      case 'seasons': return num(c.temporadas);
      case 'totalMinutes': return num(c.total);
      case 'currentMonth': return new Date().getMonth() + 1;
      case 'title': return c.titulo || '';
      case 'provider': return c.pos!=null ? c.pos : null;
    }
    return null;
  }
  function _valorDe(ctx){
    if(ctx && typeof ctx.valor==='function') return ctx.valor;
    const c = ctx || {};   // forma corta: visto / prevista / duracion + lo que trae el candidato
    return (campo, x) => {
      if(campo==='watched') return c.visto ? !!c.visto(x) : null;
      if(campo==='predicted') return c.prevista ? num(c.prevista(x)) : null;
      if(campo==='runtimeMinutes' && c.duracion){ const m = num(c.duracion(x)); return m!=null && m>0 ? m : null; }
      if(campo==='dismissed') return c.descartada ? !!c.descartada(x) : false;
      if(campo==='inWatchlist') return c.enLista ? !!c.enLista(x) : null;
      return ciValorBasico(campo, x);
    };
  }

  // Candidatos (del proveedor u otra colección) → resultado.
  // ctx: { valor(campo, c) → valor | null si falta, permitido(c) → bool (restricciones del perfil) }
  // Devuelve { entran, recortadas, pendientes:[{c, faltan}], excluidas, fuera, bloqueadas, revisados, duplicados }
  function ciEvaluar(defEntrada, candidatos, ctx){
    const {def} = ciValidar(defEntrada);
    const valor = _valorDe(ctx), permitido = ctx && typeof ctx.permitido==='function' ? ctx.permitido : ()=>true;
    const excl = new Map(def.exclude.map(x=>[x.k, x])), incl = new Map(def.include.map(x=>[x.k, x]));
    const vistos = new Set(), entran = [], pendientes = [], excluidas = [];
    let fuera = 0, duplicados = 0, bloqueadas = 0;
    const pasaPermisos = x => { if(permitido(x)) return true; bloqueadas++; return false; };
    (candidatos||[]).forEach((x, i)=>{
      if(!x || x.id==null || !CI_TIPOS.includes(x.tipo)) return;
      const k = clave(x);
      if(vistos.has(k)){ duplicados++; return; }      // el mismo título en dos páginas: una sola tarjeta
      vistos.add(k);
      if(!pasaPermisos(x)) return;                     // 1) permisos y restricciones del perfil
      const fila = {...x, _k:k, _pos: x.pos!=null ? x.pos : i, _manual:null};
      if(excl.has(k)){ excluidas.push({...fila, _manual:'excluida'}); return; }   // gana la exclusión
      if(incl.has(k)){ entran.push({...fila, _manual:'incluida'}); return; }       // incluir siempre
      const {r, faltan} = ciReglas(def, x, valor);      // 2) reglas
      if(r===false){ fuera++; return; }
      if(r===null){ pendientes.push({c:fila, faltan}); return; }
      entran.push(fila);
    });
    // 3) inclusiones que no estaban entre los candidatos (con los datos que se guardaron al incluirlas)
    def.include.forEach(inc=>{
      if(vistos.has(inc.k)) return;
      const [tipo, id] = inc.k.split(':'), x = {tipo, id:Number(id), titulo:inc.t, anio:inc.y, poster:inc.poster, pos:Infinity};
      vistos.add(inc.k);
      if(!pasaPermisos(x)) return;
      if(excl.has(inc.k)){ excluidas.push({...x, _k:inc.k, _pos:Infinity, _manual:'excluida'}); return; }
      entran.push({...x, _k:inc.k, _pos:Infinity, _manual:'incluida'});
    });
    // 4) exclusiones que no han salido en esta consulta: se siguen listando para poder restablecerlas
    def.exclude.forEach(ex=>{ if(!vistos.has(ex.k)){ const [tipo, id] = ex.k.split(':'); excluidas.push({tipo, id:Number(id), titulo:ex.t||'', poster:ex.poster||null, _k:ex.k, _manual:'excluida', _noVista:true}); } });
    // 5) orden estable y límite
    const conValores = entran.map(x=>({x, v:def.sort.map(s=>s.field==='provider' ? x._pos : s.field==='title' ? (x.titulo||'') : valor(s.field, x))}));
    conValores.sort(_comparador(def.sort));
    const orden = conValores.map(o=>({...o.x, _prevista: def.sort.some(s=>s.field==='predicted') || def.all.concat(def.any).some(c=>c.field==='predicted') ? num(valor('predicted', o.x)) : null}));
    pendientes.forEach(p=>{ p.c._prevista = null; });
    return {entran: orden.slice(0, def.limit), recortadas: Math.max(0, orden.length - def.limit), pendientes, excluidas, fuera, bloqueadas, revisados: vistos.size, duplicados};
  }
  // Varios criterios; lo que no tiene dato va al final (en cualquier dirección); a igualdad, la clave (tipo y número)
  function _comparador(sort){
    const desempate = (a, b) => a.tipo===b.tipo ? (Number(a.id)-Number(b.id)) : (a.tipo<b.tipo ? -1 : 1);
    return (A, B) => {
      for(let i=0;i<sort.length;i++){
        const va = A.v[i], vb = B.v[i], sa = va==null || va===Infinity, sb = vb==null || vb===Infinity;
        if(sa && sb) continue; if(sa) return 1; if(sb) return -1;
        let d = typeof va==='string' ? va.localeCompare(vb, 'es') : va - vb;
        if(sort[i].direction==='desc') d = -d;
        if(d) return d;
      }
      return desempate(A.x, B.x);
    };
  }

  // ── Plan de consultas al proveedor (TMDB /discover) ──
  // Traduce lo que TMDB sabe filtrar. Cada rama es una consulta; los grupos «Alguna» se reparten en ramas
  // y se unen sus candidatos ANTES de filtrar (una película del director elegido no se pierde por no ser del género).
  // Todo se vuelve a comprobar en el dispositivo: la consulta solo acota. Devuelve {ramas:[{tipo, params}], local:[campos]}.
  function _traducir(c, tipo, p){
    const masGrande = (k, v) => { if(p[k]==null || v>p[k]) p[k] = v; }, masPequeno = (k, v) => { if(p[k]==null || v<p[k]) p[k] = v; };
    switch(`${c.field}|${c.op}`){
      case 'genreIds|contains': p.with_genres = [...(p.with_genres||[]), c.value]; return true;
      case 'year|gte': masGrande('_ydesde', c.value); return true;
      case 'year|gt': masGrande('_ydesde', c.value+1); return true;
      case 'year|lte': masPequeno('_yhasta', c.value); return true;
      case 'year|lt': masPequeno('_yhasta', c.value-1); return true;
      case 'year|eq': masGrande('_ydesde', c.value); masPequeno('_yhasta', c.value); return true;
      case 'runtimeMinutes|gte': masGrande('with_runtime.gte', Math.ceil(c.value)); return true;
      case 'runtimeMinutes|gt': masGrande('with_runtime.gte', Math.floor(c.value)+1); return true;
      case 'runtimeMinutes|lte': masPequeno('with_runtime.lte', Math.floor(c.value)); return true;
      case 'runtimeMinutes|lt': masPequeno('with_runtime.lte', Math.ceil(c.value)-1); return true;
      case 'voteAverage|gte': case 'voteAverage|gt': masGrande('vote_average.gte', c.value); return true;
      case 'voteAverage|lte': case 'voteAverage|lt': masPequeno('vote_average.lte', c.value); return true;
      case 'voteCount|gte': case 'voteCount|gt': masGrande('vote_count.gte', c.value); return true;
      case 'voteCount|lte': case 'voteCount|lt': masPequeno('vote_count.lte', c.value); return true;
      case 'originalLanguage|eq': if(p.with_original_language && p.with_original_language!==c.value) p._vacia = true; p.with_original_language = c.value; return true;
      case 'originCountry|contains': p.with_origin_country = c.value; return true;
      // with_crew también encuentra otros oficios: es un superconjunto, la comprobación local afina
      case 'directorIds|contains': if(tipo!=='movie') return false; p.with_crew = [...(p.with_crew||[]), c.value]; return true;
      case 'castIds|contains': if(tipo!=='movie') return false; p.with_cast = [...(p.with_cast||[]), c.value]; return true;
      case 'seriesStatus|eq': if(tipo!=='tv') return false; { const st = {ended:'3', returning:'0', canceled:'4', production:'2'}[c.value]; if(p.with_status && p.with_status!==st) p._vacia = true; p.with_status = st; } return true;
    }
    return false;
  }
  function ciPlanConsultas(defEntrada){
    const {def} = ciValidar(defEntrada);
    // Mi lista, Vistas u otra colección: los candidatos salen de ahí, no hay consultas al catálogo
    if(def.fuente.tipo!=='catalogo') return {ramas:[], local:[...new Set([...def.all, ...def.any, ...def.except].map(c=>c.field))]};
    let tipos = CI_TIPOS.slice();
    def.all.filter(c=>c.field==='type').forEach(c=>{ tipos = tipos.filter(t=>c.op==='eq' ? t===c.value : t!==c.value); });
    const local = new Set();
    const usaAnimacion = [...def.all, ...def.any].some(c=>c.field==='genreIds' && c.op==='contains' && c.value===16);
    const ramas = [];
    tipos.forEach(tipo=>{
      const base = {};
      def.all.forEach(c=>{ if(c.field!=='type' && !_traducir(c, tipo, base)) local.add(c.field); });
      // Excepto: solo los géneros pasan a without_genres (válido para todas las ramas)
      const sin = new Set(tipo==='movie' ? [10770] : [10763, 10764, 10767]);
      if(!usaAnimacion) sin.add(16);
      def.except.forEach(c=>{ if(c.field==='genreIds' && c.op==='contains') sin.add(c.value); else local.add(c.field); });
      base.without_genres = [...sin];
      _filtrosFuente(def.fuente.filtros, tipo, base);
      // Alguna: una rama por condición si todas se pueden traducir para este tipo; si no, una sola rama sin acotar
      let partes = [null];
      if(def.any.length){
        const trad = def.any.map(c=>{ const p = {}; return _traducir(c, tipo, p) ? p : null; });
        if(trad.every(Boolean) && trad.length*tipos.length<=CI_MAX_RAMAS) partes = trad;
        else def.any.forEach(c=>local.add(c.field));
      }
      partes.forEach(extra=>{
        const p = JSON.parse(JSON.stringify(base));
        if(extra) Object.entries(extra).forEach(([k, v])=>{
          if(Array.isArray(v)) p[k] = [...(p[k]||[]), ...v];
          else if(k.endsWith('.gte') || k==='_ydesde') p[k] = p[k]==null ? v : Math.max(p[k], v);
          else if(k.endsWith('.lte') || k==='_yhasta') p[k] = p[k]==null ? v : Math.min(p[k], v);
          else { if(p[k]!=null && p[k]!==v) p._vacia = true; p[k] = v; }
        });
        // una rama que excluye el género que pide no puede dar nada
        if((p.with_genres||[]).some(g=>p.without_genres.includes(g))) p._vacia = true;
        ramas.push({tipo, params:_paramsFinales(p, tipo, def.sort[0])});
      });
    });
    // tipo imposible para el campo (estado de emisión solo existe en series)
    ['watched','inWatchlist','dismissed','predicted'].forEach(f=>{ if([...def.all, ...def.any, ...def.except].some(c=>c.field===f)) local.add(f); });
    return {ramas: ramas.filter(r=>!r.params._vacia).map(r=>({tipo:r.tipo, params:r.params})), local:[...local]};
  }
  function _filtrosFuente(f, tipo, p){
    const pagadas = (f.plats||[]).filter(x=>x!=='gratis'), gratis = (f.plats||[]).includes('gratis');
    if(gratis && !pagadas.length){ p.watch_region = 'ES'; p.with_watch_monetization_types = 'free|ads'; }
    else if(pagadas.length){ p.watch_region = 'ES'; p.with_watch_providers = pagadas.join('|'); p.with_watch_monetization_types = gratis ? 'flatrate|free|ads' : 'flatrate'; }
    const m = tipo==='movie';
    if(f.pop==='conocidas') p['vote_count.gte'] = Math.max(p['vote_count.gte']||0, m?3000:800);
    else if(f.pop==='indie'){ p['vote_count.gte'] = Math.max(p['vote_count.gte']||0, m?150:60); p['vote_count.lte'] = Math.min(p['vote_count.lte']??Infinity, m?3000:800); }
    else if(f.pop==='ocultas'){ p['vote_count.gte'] = Math.max(p['vote_count.gte']||0, m?30:20); p['vote_count.lte'] = Math.min(p['vote_count.lte']??Infinity, m?400:150); }
    if(tipo==='tv' && f.estado) p.with_status = {sincancel:'0|2|3', final:'3', emision:'0', cancel:'4'}[f.estado];
    if(tipo==='tv' && f.mini) p.with_type = '2';
  }
  function _paramsFinales(p, tipo, orden){
    const fecha = tipo==='movie' ? 'primary_release_date' : 'first_air_date', out = {};
    if(p._vacia) out._vacia = true;
    if(p._ydesde!=null) out[`${fecha}.gte`] = `${p._ydesde}-01-01`;
    if(p._yhasta!=null) out[`${fecha}.lte`] = `${p._yhasta}-12-31`;
    if(p['with_runtime.gte']!=null && p['with_runtime.lte']!=null && p['with_runtime.gte']>p['with_runtime.lte']) out._vacia = true;
    Object.entries(p).forEach(([k, v])=>{
      if(k.startsWith('_') || v==null || v===Infinity) return;
      if(k==='with_genres' || k==='with_crew' || k==='with_cast') out[k] = [...new Set(v)].join(',');   // coma = todos
      else if(k==='without_genres') out[k] = [...new Set(v)].join(',');
      else out[k] = String(v);
    });
    // si se pide nota mínima, se exige un mínimo de votos para que la media signifique algo (como el Explorador)
    if(out['vote_average.gte'] && !out['vote_count.gte']) out['vote_count.gte'] = tipo==='movie' ? '150' : '60';
    out.sort_by = !orden ? 'popularity.desc' : orden.field==='year' ? `${fecha}.${orden.direction}` : orden.field==='voteAverage' ? `vote_average.${orden.direction}` : orden.field==='voteCount' ? `vote_count.${orden.direction}` : 'popularity.desc';
    if(orden && orden.field==='voteAverage' && !out['vote_count.gte']) out['vote_count.gte'] = tipo==='movie' ? '300' : '120';
    return out;
  }

  // ── Origen «otra colección»: sin ciclos ──
  // defs: Map o objeto id → definición. Devuelve la cadena del ciclo o null.
  function ciHayCiclo(defs, id){
    const get = k => defs instanceof Map ? defs.get(k) : defs[k];
    const camino = [], enCamino = new Set();
    let actual = id;
    while(actual){
      if(enCamino.has(actual)) return [...camino.slice(camino.indexOf(actual)), actual];
      enCamino.add(actual); camino.push(actual);
      const d = get(actual); if(!d || !d.fuente || d.fuente.tipo!=='coleccion') return null;
      const ref = String(d.fuente.ref||''); if(!ref.startsWith('smart:')) return null;
      actual = ref.slice(6);
    }
    return null;
  }

  // ── Búsqueda guardada del Explorador → definición (no modifica la búsqueda) ──
  function ciDesdeBusqueda(o){
    const b = o && typeof o==='object' ? o : {};
    const tipo = b.tipo==='tv' ? 'tv' : 'movie', no = [];
    let durMin = null, durMax = null;
    if(tipo==='movie'){ if(b.dur==='90') durMax = 90; else if(b.dur==='120'){ durMin = 90; durMax = 121; } else if(b.dur==='999') durMin = 121; }
    else { if(b.dur==='30') durMax = 31; else if(b.dur==='60'){ durMin = 30; durMax = 61; } else if(b.dur==='61') durMin = 61; }
    const simple = {tipo, gens: Array.isArray(b.gens) ? b.gens.map(Number) : [], desde:b.desde||'', hasta:b.hasta||'', durMin, durMax,
      prevista: num(b.prevista), sinVer: b.hist!=='todo', nota: num(b.nota), idioma:b.idioma||'', pais:b.pais||''};
    if(b.hist==='pend') no.push('Historial «En Mi lista»: se usará «Sin ver».');
    else if(b.hist==='vistas') no.push('Historial «Ya vistas»: se usará «Sin ver».');
    if(b.orden==='parati') no.push('Orden «Para ti» (mezcla géneros y popularidad): se ordenará por nota prevista.');
    const {all} = ciDesdeSimple(simple, null);
    return {all, any:[], except:[{field:'dismissed', op:'eq', value:true}],
      fuente:{tipo:'catalogo', filtros:{plats: Array.isArray(b.plats) ? b.plats.slice() : [], pop:b.pop||'', estado: tipo==='tv' ? (b.estado||'') : '', mini: tipo==='tv' && !!b.mini}},
      sort: ORDEN_V1[{parati:'prevista', prevista:'prevista', pop:'pop', nota:'nota', nuevo:'nuevo'}[b.orden] || 'prevista'], noTrasladados: no};
  }

  // ── Textos ──
  const nf = v => String(v).replace('.', ',');
  const OP_TXT = {eq:'=', ne:'≠', gt:'>', gte:'≥', lt:'<', lte:'≤'};
  const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const _horas = m => m>=60 ? `${Math.floor(m/60)} h${m%60 ? ' '+(m%60)+' min' : ''}` : `${m} min`;
  const _dias = d => d>=365 && d%365===0 ? `${d/365} ${d===365 ? 'año' : 'años'}` : d>=30 && d%30===0 ? `${d/30} ${d===30 ? 'mes' : 'meses'}` : `${d} ${d===1 ? 'día' : 'días'}`;
  function ciDescribir(c, nombres){
    const n = nombres || {}, f = CI_CAMPOS[c.field];
    switch(c.field){
      case 'type': return (c.op==='ne' ? 'No ' : '') + (c.value==='tv' ? 'Serie' : 'Película');
      case 'watched': return c.value ? 'Vista' : 'Sin ver';
      case 'inWatchlist': return c.value ? 'En Mi lista' : 'Fuera de Mi lista';
      case 'dismissed': return c.value ? 'Descartada' : 'No descartada';
      case 'genreIds': return (c.op==='notContains' ? 'Sin ' : '') + ((n.genero && n.genero(c.value)) || `Género ${c.value}`);
      case 'directorIds': case 'castIds': return (c.op==='notContains' ? 'Sin ' : '') + `${f.nombre} ${(n.persona && n.persona(c.value)) || c.value}`;
      case 'originalLanguage': return `Idioma ${c.op==='ne' ? '≠ ' : ''}${(n.idioma && n.idioma(c.value)) || c.value}`;
      case 'originCountry': return `${c.op==='notContains' ? 'Fuera de ' : 'País: '}${(n.pais && n.pais(c.value)) || c.value}`;
      case 'runtimeMinutes': return `${OP_TXT[c.op]} ${c.value} min`;
      case 'predicted': return `Para ti ${OP_TXT[c.op]} ${nf(c.value)}`;
      case 'voteAverage': return `Público ${OP_TXT[c.op]} ${nf(c.value)}`;
      case 'voteCount': return `Votos ${OP_TXT[c.op]} ${Number(c.value).toLocaleString('es-ES')}`;
      case 'year': return c.op==='eq' ? String(c.value) : c.op==='gte' ? `Desde ${c.value}` : c.op==='lte' ? `Hasta ${c.value}` : `Año ${OP_TXT[c.op]} ${c.value}`;
      case 'seriesStatus': return (c.op==='ne' ? 'No ' : '') + ({ended:'Finalizada', returning:'En emisión', canceled:'Cancelada', production:'En producción'}[c.value]);
      case 'seasons': return c.op==='eq' ? `${c.value} ${c.value===1 ? 'temporada' : 'temporadas'}` : `Temporadas ${OP_TXT[c.op]} ${c.value}`;
      case 'totalMinutes': return `Total ${OP_TXT[c.op]} ${_horas(c.value)}`;
      case 'favoriteDirector': return c.value ? 'De un director que nunca falla' : 'De otros directores';
      case 'personalRating': return `Tu nota ${OP_TXT[c.op]} ${nf(c.value)}`;
      case 'addedDaysAgo': return `En tu lista ${OP_TXT[c.op]} ${_dias(c.value)}`;
      case 'lastWatchedDaysAgo': return `Vista hace ${OP_TXT[c.op]} ${_dias(c.value)}`;
      case 'daysSinceActivity': return `Sin verla ${OP_TXT[c.op]} ${_dias(c.value)}`;
      case 'started': return c.value ? 'Empezada' : 'Sin empezar';
      case 'abandoned': return c.value ? 'La dejé' : 'No la dejé';
      case 'currentMonth': return c.op==='eq' ? `Solo en ${MESES[c.value-1]}` : `Mes ${OP_TXT[c.op]} ${MESES[c.value-1]}`;
    }
    return f ? f.nombre : c.field;
  }
  // Resumen: lo de la forma sencilla en el orden de siempre y, después, Alguna y Excepto
  function ciResumen(defEntrada, nombreGenero, nombres){
    const {def} = ciValidar(defEntrada), {simple:s, resto} = ciASimple(def), p = [];
    if(def.fuente.tipo==='pendientes') p.push('De Mi lista'); else if(def.fuente.tipo==='historial') p.push('De tus vistas'); else if(def.fuente.tipo==='coleccion') p.push('De otra colección');
    const ns = {...(nombres||{}), genero: nombreGenero || (nombres && nombres.genero)};
    if(s.tipo) p.push(s.tipo==='tv' ? 'Serie' : 'Película'); else p.push('Películas y series');
    if(s.gens.length) p.push(s.gens.map(g=>(ns.genero && ns.genero(g)) || `Género ${g}`).join(' + '));
    if(s.desde && s.hasta) p.push(`${s.desde}–${s.hasta}`); else if(s.desde) p.push(`Desde ${s.desde}`); else if(s.hasta) p.push(`Hasta ${s.hasta}`);
    const dur = s.tipo==='tv' ? ' por capítulo' : '';
    if(s.durMin!=null && s.durMax!=null) p.push(`${s.durMin}–${s.durMax-1} min${dur}`);
    else if(s.durMax!=null) p.push(`< ${s.durMax} min${dur}`);
    else if(s.durMin!=null) p.push(`≥ ${s.durMin} min${dur}`);
    if(s.prevista!=null) p.push(`Para ti ≥ ${nf(s.prevista)}`);
    if(s.nota!=null) p.push(`Público ≥ ${nf(s.nota)}`);
    if(s.idioma) p.push(ciDescribir({field:'originalLanguage', op:'eq', value:s.idioma}, ns));
    if(s.pais) p.push(ciDescribir({field:'originCountry', op:'contains', value:s.pais}, ns));
    if(def.fuente.tipo==='catalogo' || def.fuente.tipo==='coleccion') p.push(s.sinVer ? 'Sin ver' : 'Vistas y sin ver');
    resto.all.forEach(c=>p.push(ciDescribir(c, ns)));
    if(resto.any.length) p.push('Alguna: ' + resto.any.map(c=>ciDescribir(c, ns)).join(' · '));
    const exc = resto.except.filter(c=>!(c.field==='dismissed' && c.value===true));
    if(exc.length) p.push('Excepto: ' + exc.map(c=>ciDescribir(c, ns)).join(' · '));
    return p;
  }

  // ── Datos de prueba (ids 99000x: no existen en TMDB) ──
  // Muestra del documento (plantilla 6) y la del contrato: O por director, excepción de terror,
  // una inclusión manual y una exclusión simultánea.
  function ciMuestraPrueba(){
    const T = 53, haceDias = d => new Date(Date.now() - d*DIA).toISOString();
    return {
      candidatos: [
        {tipo:'movie', id:990001, titulo:'Película A', anio:2019, generos:[T, 80], notaPublica:7.1, pos:0, directores:[801]},
        {tipo:'movie', id:990002, titulo:'Película B', anio:2021, generos:[T], notaPublica:7.4, pos:1, directores:[802]},
        {tipo:'movie', id:990003, titulo:'Película C', anio:2015, generos:[T, 9648], notaPublica:6.9, pos:2, directores:[803]},
        {tipo:'movie', id:990004, titulo:'Película D', anio:2022, generos:[T], notaPublica:6.5, pos:3, directores:[804]},
        {tipo:'tv',    id:990001, titulo:'Serie con el mismo número que A', anio:2020, generos:[T], notaPublica:8.0, pos:4, directores:[805]},
        {tipo:'movie', id:990001, titulo:'Película A (página 2)', anio:2019, generos:[T, 80], notaPublica:7.1, pos:20, directores:[801]},
        // contrato: ciencia ficción (878), director 525, terror (27)
        {tipo:'movie', id:990011, titulo:'Órbita', anio:2014, generos:[878, 18], notaPublica:8.3, pos:5, directores:[700]},
        {tipo:'movie', id:990012, titulo:'Drama del director 525', anio:2008, generos:[18, 80], notaPublica:8.4, pos:6, directores:[525]},
        {tipo:'movie', id:990013, titulo:'Marte en llamas', anio:2003, generos:[878, 27], notaPublica:7.0, pos:7, directores:[701]},
        {tipo:'movie', id:990014, titulo:'Antigua de 1985', anio:1985, generos:[878], notaPublica:7.8, pos:8, directores:[702]},
        {tipo:'movie', id:990015, titulo:'Drama sin relación', anio:2016, generos:[18], notaPublica:7.5, pos:9, directores:[703]},
        {tipo:'movie', id:990016, titulo:'Ciencia ficción excluida a mano', anio:2019, generos:[878], notaPublica:8.0, pos:10, directores:[704]},
        {tipo:'movie', id:990017, titulo:'Director 525 sin dato de Para ti', anio:2012, generos:[18], notaPublica:7.2, pos:11, directores:[525]}
      ],
      duracion: {'movie:990001':129, 'movie:990002':130, 'movie:990003':100, 'movie:990004':90, 'tv:990001':45,
        'movie:990011':150, 'movie:990012':118, 'movie:990013':95, 'movie:990014':110, 'movie:990015':100, 'movie:990016':125, 'movie:990017':102},
      prevista: {'movie:990001':8.0, 'movie:990002':9.1, 'movie:990003':7.99, 'tv:990001':9.4,
        'movie:990011':8.6, 'movie:990012':8.2, 'movie:990013':8.8, 'movie:990014':9.0, 'movie:990015':8.1, 'movie:990016':9.3},
      // bloque 3: tu biblioteca de prueba (fechas relativas a hoy) para Mi lista, Vistas y las plantillas 3, 8, 13 y 14
      biblioteca: [
        {tmdb_id:990021, tipo:'movie', titulo:'Pendiente desde hace 400 días', anio:2010, pendiente:true, visto:false, creado_en:haceDias(400), actualizado_en:haceDias(400)},
        {tmdb_id:990022, tipo:'movie', titulo:'Pendiente desde hace 30 días', anio:2018, pendiente:true, visto:false, creado_en:haceDias(30), actualizado_en:haceDias(30)},
        {tmdb_id:990023, tipo:'tv', titulo:'Serie empezada y parada', anio:2019, pendiente:true, visto:false, episodios_vistos:{1:[1,2]}, creado_en:haceDias(300), actualizado_en:haceDias(60)},
        {tmdb_id:990024, tipo:'tv', titulo:'Serie empezada ayer', anio:2021, pendiente:true, visto:false, episodios_vistos:{1:[1]}, creado_en:haceDias(250), actualizado_en:haceDias(1)},
        {tmdb_id:990025, tipo:'movie', titulo:'Vista hace 3 años con un 9,5', anio:2001, visto:true, puntuacion:9.5, historial:{v:[{f:haceDias(1100).slice(0,10), n:9.5}]}, creado_en:haceDias(1100)},
        {tmdb_id:990026, tipo:'movie', titulo:'Vista hace 100 días con un 10', anio:2005, visto:true, puntuacion:10, historial:{v:[{f:haceDias(100).slice(0,10), n:10}]}, creado_en:haceDias(100)},
        {tmdb_id:990027, tipo:'movie', titulo:'Vista con un 9, sin fecha', anio:1999, visto:true, puntuacion:9, creado_en:haceDias(900)},
        {tmdb_id:990031, tipo:'movie', titulo:'Del director 801 (un 8)', anio:2011, visto:true, puntuacion:8, creado_en:haceDias(500)},
        {tmdb_id:990032, tipo:'movie', titulo:'Del director 801 (un 9)', anio:2013, visto:true, puntuacion:9, creado_en:haceDias(480)},
        {tmdb_id:990033, tipo:'movie', titulo:'Del director 801 (un 8,5)', anio:2016, visto:true, puntuacion:8.5, creado_en:haceDias(460)}
      ],
      progreso: [{tmdb_id:990024, tipo:'tv', pos_seg:600, actualizado:haceDias(1)}],
      infos: {'movie:990031':{d:{id:801, n:'Director 801'}}, 'movie:990032':{d:{id:801, n:'Director 801'}}, 'movie:990033':{d:{id:801, n:'Director 801'}},
        'movie:990025':{d:{id:806, n:'Director 806'}}, 'movie:990026':{d:{id:806, n:'Director 806'}}},
      personas: [{id:525, n:'Directora 525', dpto:'Directing'}, {id:801, n:'Director 801', dpto:'Directing'}, {id:900, n:'Actriz 900', dpto:'Acting'}]
    };
  }
  function ciPlantillaThrillers(){
    return {nombre:'Mis thrillers pendientes', emoji:'🔪', origen:{tipo:'plantilla', id:'6', nombre:'Plantilla 6'},
      all:[{field:'type', op:'eq', value:'movie'}, {field:'genreIds', op:'contains', value:53}, {field:'runtimeMinutes', op:'lt', value:130},
           {field:'predicted', op:'gte', value:8}, {field:'watched', op:'eq', value:false}],
      any:[], except:[{field:'dismissed', op:'eq', value:true}], fuente:{tipo:'catalogo', filtros:{}},
      sort:[{field:'predicted', direction:'desc'}]};
  }
  // El ejemplo del contrato (sección 4), con una inclusión y una exclusión manuales de la muestra de prueba
  function ciEjemploContrato(){
    return {nombre:'Ciencia ficción imprescindible', emoji:'🚀', origen:{tipo:'plantilla', id:'contrato', nombre:'Ejemplo del contrato'},
      fuente:{tipo:'catalogo', filtros:{}},
      all:[{field:'type', op:'eq', value:'movie'}, {field:'watched', op:'eq', value:false}, {field:'predicted', op:'gte', value:8},
           {field:'runtimeMinutes', op:'lt', value:180}, {field:'year', op:'gt', value:1990}],
      any:[{field:'genreIds', op:'contains', value:878}, {field:'directorIds', op:'contains', value:525}],
      except:[{field:'genreIds', op:'contains', value:27}, {field:'dismissed', op:'eq', value:true}],
      include:[{k:'movie:990014', t:'Antigua de 1985', y:1985}], exclude:[{k:'movie:990016', t:'Ciencia ficción excluida a mano'}],
      sort:[{field:'predicted', direction:'desc'}], limit:40};
  }

  // ── Tu biblioteca → datos por título ──
  // filas: mi_biblioteca (tmdb_id, tipo, visto, pendiente, puntuacion, episodios_vistos, creado_en, actualizado_en, historial)
  // progreso: mi_progreso (tmdb_id, tipo, pos_seg, actualizado). Devuelve Map 'tipo:id' → datos derivados.
  const DIA = 86400000;
  const _hace = (f, ahora) => { const t = Date.parse(f||''); return isNaN(t) ? null : Math.max(0, Math.floor((ahora - t) / DIA)); };
  const _hayEpisodios = e => Array.isArray(e) ? e.length>0 : e && typeof e==='object' ? Object.values(e).some(v=>Array.isArray(v) ? v.length>0 : !!v) : false;
  function ciBiblioteca(filas, progreso, ahoraEntrada){
    const ahora = ahoraEntrada || Date.now(), prog = new Map(), out = new Map();
    (progreso||[]).forEach(r=>{
      if(!r || !CI_TIPOS.includes(r.tipo)) return;
      const k = `${r.tipo}:${r.tmdb_id}`, t = Date.parse(r.actualizado||''), a = prog.get(k);
      if(!(Number(r.pos_seg)>5)) return;
      if(!a || t>a) prog.set(k, isNaN(t) ? 0 : t);
    });
    (filas||[]).forEach(f=>{
      if(!f || !CI_TIPOS.includes(f.tipo) || f.tmdb_id==null) return;
      const k = `${f.tipo}:${f.tmdb_id}`, h = f.historial && Array.isArray(f.historial.v) ? f.historial.v.filter(x=>x && x.f) : [];
      const ultima = h.length ? h.map(x=>x.f).sort().pop() : null;
      const tProg = prog.has(k) ? prog.get(k) : null, tFila = Date.parse(f.actualizado_en||'');
      const actividad = Math.max(tProg||0, isNaN(tFila) ? 0 : tFila);
      out.set(k, {
        visto: !!f.visto, pendiente: !!f.pendiente && !f.visto,
        personalRating: num(f.puntuacion),
        addedDaysAgo: _hace(f.creado_en, ahora),
        lastWatchedDaysAgo: ultima ? _hace(ultima, ahora) : null,
        daysSinceActivity: actividad ? Math.max(0, Math.floor((ahora - actividad) / DIA)) : null,
        started: !f.visto && ((f.tipo==='tv' && _hayEpisodios(f.episodios_vistos)) || prog.has(k)),
        fila: f
      });
    });
    return out;
  }
  // Directores con al menos 3 notas tuyas y media ≥ 8 (infoDe(tipo, id) → ficha guardada con d:{id})
  function ciDirectoresFiables(filas, infoDe, minimo, media){
    const n = minimo || 3, m = media==null ? 8 : media, acc = new Map();
    (filas||[]).forEach(f=>{
      const nota = num(f && f.puntuacion); if(nota==null || f.tipo!=='movie') return;
      const i = infoDe(f.tipo, f.tmdb_id); if(!i || !i.d || !i.d.id) return;
      const a = acc.get(i.d.id) || {n:0, s:0, nombre:i.d.n||''}; a.n++; a.s += nota; acc.set(i.d.id, a);
    });
    const out = new Map();
    acc.forEach((a, id)=>{ if(a.n>=n && a.s/a.n>=m) out.set(id, {n:a.n, media:a.s/a.n, nombre:a.nombre}); });
    return out;
  }

  // ── Biblioteca de 20 plantillas (sección 6) ──
  // requisitos: datos que tienen que existir para activarla. Las que dependen de datos que la web aún no tiene
  // llevan «motivo» y no se pueden crear. Los umbrales se editan en el editor antes de guardar.
  const CI_REQUISITOS = {
    sesion: 'Sesión iniciada',
    modelo: '«Para ti» con valoraciones suficientes en este perfil',
    biblioteca: 'Tu biblioteca',
    progreso: 'Progreso de lo que estás viendo',
    historialFechas: 'Fechas de visionado (historial)',
    directores: 'Un director con 3 notas tuyas y media ≥ 8'
  };
  const SV = {field:'watched', op:'eq', value:false}, NO_DESC = {field:'dismissed', op:'eq', value:true};
  const pl = (n, nombre, emoji, requisitos, def, motivo) => ({n, nombre, emoji, requisitos, def, motivo});
  const CI_PLANTILLAS = [
    pl(1, 'Obras maestras para ti', '🏆', ['sesion','modelo'], {all:[SV, {field:'predicted', op:'gte', value:9}], sort:[{field:'predicted', direction:'desc'}]}),
    pl(2, 'Joyas ocultas', '💎', ['sesion','modelo'], {all:[SV, {field:'voteCount', op:'lt', value:10000}, {field:'voteAverage', op:'gte', value:7.5}, {field:'predicted', op:'gte', value:8}], sort:[{field:'predicted', direction:'desc'}]}),
    pl(3, 'Pendientes olvidadas', '🕸️', ['sesion','biblioteca','progreso'], {fuente:{tipo:'pendientes'}, all:[{field:'addedDaysAgo', op:'gt', value:180}, {field:'started', op:'eq', value:false}], sort:[{field:'addedDaysAgo', direction:'desc'}]}),
    pl(4, 'Sagas por completar', '🧩', ['sesion','biblioteca'], null, 'Falta el origen «sagas» (entregas de cada saga)'),
    pl(5, 'Series que puedes terminar hoy', '⏱️', ['sesion','biblioteca','progreso'], null, 'Faltan los minutos pendientes de cada serie'),
    pl(6, 'Mis thrillers pendientes', '🔪', ['sesion','modelo'], {all:[{field:'type', op:'eq', value:'movie'}, {field:'genreIds', op:'contains', value:53}, {field:'runtimeMinutes', op:'lt', value:130}, {field:'predicted', op:'gte', value:8}, SV], sort:[{field:'predicted', direction:'desc'}]}),
    pl(7, 'Contra todo pronóstico', '🎲', ['sesion','modelo'], {all:[SV, {field:'voteAverage', op:'lt', value:6.5}, {field:'voteCount', op:'gte', value:200}, {field:'predicted', op:'gte', value:8}], sort:[{field:'predicted', direction:'desc'}]}),
    pl(8, 'Directores que nunca te fallan', '🎬', ['sesion','biblioteca','directores'], {all:[{field:'type', op:'eq', value:'movie'}, SV, {field:'favoriteDirector', op:'eq', value:true}], sort:[{field:'voteAverage', direction:'desc'}]}),
    pl(9, 'Antes de dormir', '🌙', ['sesion'], {all:[SV, {field:'type', op:'eq', value:'movie'}, {field:'genreIds', op:'contains', value:35}, {field:'runtimeMinutes', op:'lt', value:95}], sort:[{field:'provider', direction:'asc'}]}),
    pl(10, 'Una película para esta noche', '🍿', ['sesion'], null, 'Necesita la hora límite de cada día (llega con Inicio)'),
    pl(11, 'Maratón de fin de semana', '🛋️', ['sesion'], {all:[SV, {field:'type', op:'eq', value:'tv'}, {field:'seriesStatus', op:'eq', value:'ended'}, {field:'seasons', op:'eq', value:1}, {field:'totalMinutes', op:'lt', value:480}], sort:[{field:'voteAverage', direction:'desc'}]}),
    pl(12, 'Solo queda un capítulo', '🎯', ['sesion','biblioteca','progreso'], null, 'Faltan los capítulos pendientes de cada serie'),
    pl(13, 'Las empezaste y ahí siguen', '⏸️', ['sesion','biblioteca','progreso'], {fuente:{tipo:'pendientes'}, all:[{field:'started', op:'eq', value:true}, {field:'daysSinceActivity', op:'gt', value:30}, {field:'abandoned', op:'eq', value:false}], sort:[{field:'addedDaysAgo', direction:'desc'}]}),
    pl(14, 'Volver a disfrutar', '🔁', ['sesion','biblioteca','historialFechas'], {fuente:{tipo:'historial'}, all:[{field:'personalRating', op:'gte', value:9}, {field:'lastWatchedDaysAgo', op:'gt', value:730}], sort:[{field:'personalRating', direction:'desc'}]}),
    pl(15, 'Nuevos capítulos', '🆕', ['sesion','biblioteca','progreso'], null, 'Falta la fecha de tu última puesta al día'),
    pl(16, 'Cine español imprescindible', '🇪🇸', ['sesion'], {all:[SV, {field:'type', op:'eq', value:'movie'}, {field:'originCountry', op:'contains', value:'ES'}, {field:'voteAverage', op:'gte', value:7}], sort:[{field:'voteAverage', direction:'desc'}]}),
    pl(17, 'Halloween', '🎃', ['sesion'], {all:[SV, {field:'currentMonth', op:'eq', value:10}], any:[{field:'genreIds', op:'contains', value:27}, {field:'genreIds', op:'contains', value:53}], sort:[{field:'provider', direction:'asc'}]}),
    pl(18, 'Temporada de premios', '🏅', ['sesion'], null, 'Faltan las nominaciones por edición'),
    pl(19, 'Listas para ver offline', '📥', ['sesion'], null, 'La web no puede comprobar las descargas del dispositivo'),
    pl(20, 'Para ver juntos', '👥', ['sesion','modelo'], null, 'Llega con las listas colaborativas (permiso de ambos perfiles)')
  ];
  // ¿Se puede activar? disponibles: {sesion:true, modelo:false, …}. Devuelve {ok, faltan:[textos], motivo}
  function ciRequisitos(plantilla, disponibles){
    const d = disponibles || {};
    if(!plantilla) return {ok:false, faltan:[], motivo:'Plantilla desconocida'};
    if(plantilla.motivo) return {ok:false, faltan:[], motivo:plantilla.motivo};
    const faltan = plantilla.requisitos.filter(r=>d[r]!==true).map(r=>CI_REQUISITOS[r] || r);
    return {ok:!faltan.length, faltan, motivo:''};
  }
  // Definición lista para el editor (copia: los umbrales se editan sin tocar la plantilla)
  function ciDesdePlantilla(n){
    const p = CI_PLANTILLAS.find(x=>x.n===Number(n)); if(!p || !p.def) return null;
    const d = JSON.parse(JSON.stringify(p.def));
    return {nombre:p.nombre, emoji:p.emoji, origen:{tipo:'plantilla', id:String(p.n), nombre:`Plantilla ${p.n}`},
      fuente: {tipo:(d.fuente && d.fuente.tipo) || 'catalogo', filtros:{}}, all:d.all||[], any:d.any||[], except:[...(d.except||[]), NO_DESC],
      sort:d.sort, include:[], exclude:[]};
  }

  const api = {CI_VERSION, CI_LIMITE, CI_LIMITE_MAX, CI_CAMPOS, ciValidar, ciValidarCond, ciMigrar, ciASimple, ciDesdeSimple,
    ciCondicion, ciReglas, ciEvaluar, ciExplicar, ciValorBasico, ciPlanConsultas, ciHayCiclo, ciDesdeBusqueda,
    ciDescribir, ciResumen, ciMuestraPrueba, ciPlantillaThrillers, ciEjemploContrato, ciClave: clave,
    CI_ORIGENES, CI_COLORES, CI_ORDEN_CAMPOS, CI_PLANTILLAS, CI_REQUISITOS, ciRequisitos, ciDesdePlantilla, ciBiblioteca, ciDirectoresFiables,
    CI_INICIO_POS, CI_INICIO_DISP, ciValidarInicio, ciInicioToca, ciAhora, ciNovedades, ciFilasInicio,
    CI_AVISOS, CI_AVISO_MAX, ciHuella, ciInstantanea, ciCompararInstantaneas, ciAcumular, ciTocaResumen, ciTocaComprobar,
    CI_RES_VERSION, CI_RES_MAX, ciSoloSinVer, ciResultadoPublicable, ciItemsTv,
    ciInterpretar};
  if(typeof module!=='undefined' && module.exports) module.exports = api;
  else Object.assign(raiz, api);
})(typeof window!=='undefined' ? window : globalThis);
