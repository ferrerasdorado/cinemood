// CineMood · Colecciones inteligentes · fusión con la nube (bloque 4)
// Lógica pura (sin red ni pantalla): la usan js/colecciones-inteligentes.js y las pruebas de Node.
//
// La copia del dispositivo es la que se usa siempre (funciona sin conexión y conserva lo del bloque 1–3).
// meta (por cuenta y perfil): { id: {base, sucio, borrada} }
//   base   = revisión de la nube sobre la que está hecha la copia local (null = nunca se subió)
//   sucio  = hay cambios locales sin subir · borrada = se borró aquí y falta avisar a la nube
// remotas: filas de colecciones_inteligentes {id, def, rev, borrada, version}
// Reglas:
//   · cambio local sobre la misma revisión → se sube (rev + 1)
//   · cambio local y la nube también cambió → gana la nube y lo tuyo se guarda como copia («copia de este dispositivo»)
//   · sin cambios locales → se toma lo de la nube
//   · una definición de una versión más nueva que este cliente no se toca ni se pisa
//   · si la nube no tiene una que ya se había subido (tabla restaurada, revertida…), se vuelve a subir: nunca se borra en local por ausencia
(function(raiz){
  'use strict';
  const copiaDe = d => JSON.parse(JSON.stringify(d));
  // jsonb de Postgres devuelve las claves en otro orden: se compara en forma canónica (claves ordenadas)
  const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v==='object' ? Object.keys(v).sort().reduce((o, k)=>(v[k]===undefined ? o : (o[k] = canon(v[k]), o)), {}) : v;
  const igual = (a, b) => JSON.stringify(canon(a))===JSON.stringify(canon(b));
  // Lo que cuenta como «cambio»: ni el contador local rev ni el id (la nube lo guarda en su columna, no en def)
  const sinRev = d => { const c = copiaDe(d||{}); delete c.rev; delete c.id; return c; };

  function ciFusionar(localEntrada, metaEntrada, remotas, opciones){
    const o = opciones || {}, versionCliente = o.version || 2, nuevoId = o.nuevoId || (()=>'ci-'+Math.random().toString(36).slice(2, 10));
    const local = (localEntrada||[]).map(copiaDe), meta = copiaDe(metaEntrada||{});
    const R = new Map((remotas||[]).map(r=>[r.id, r]));
    const L = new Map(local.map(d=>[d.id, d]));
    const lista = [], ops = [], avisos = [], copias = [];
    const tomar = (r, previa) => { const d = copiaDe(r.def); d.id = r.id; d.rev = ((previa && previa.rev) || 0) + 1; return d; };
    const copiaLocal = d => {
      const c = copiaDe(d); c.id = nuevoId(); c.nombre = `${d.nombre} (copia de este dispositivo)`.slice(0, 60); c.rev = 1;
      copias.push(c); meta[c.id] = {base:null, sucio:true}; ops.push({tipo:'insertar', id:c.id, def:c});
      return c;
    };

    // 1) las locales, en su orden
    local.forEach(d=>{
      const m = meta[d.id] || {base:null, sucio:true}, r = R.get(d.id);
      if(r && Number(r.version)>versionCliente){ lista.push(d); avisos.push({tipo:'version', id:d.id, nombre:d.nombre}); return; }
      if(!r){
        // nunca subida, o la nube ya no la tiene: se sube (no se borra nada en local por ausencia)
        lista.push(d); meta[d.id] = {base:null, sucio:true}; ops.push({tipo:'insertar', id:d.id, def:d});
        return;
      }
      if(r.borrada){
        if(m.sucio){
          // la cambiaste (o la recuperaste) aquí: vuelve a la nube con tus cambios
          lista.push(d); meta[d.id] = {base:r.rev, sucio:true}; ops.push({tipo:'restaurar', id:d.id, def:d, base:r.rev});
          if(m.base!==r.rev) avisos.push({tipo:'restaurada', id:d.id, nombre:d.nombre});
        } else {
          // borrada en otro dispositivo y sin cambios aquí: se quita (la nube conserva la fila marcada)
          meta[d.id] = {base:r.rev, sucio:false, borrada:true}; avisos.push({tipo:'borrada', id:d.id, nombre:d.nombre});
        }
        return;
      }
      if(m.sucio){
        if(m.base===r.rev){ lista.push(d); ops.push({tipo:'actualizar', id:d.id, def:d, base:r.rev}); }
        else if(m.base==null && igual(sinRev(r.def), sinRev(d))){ lista.push(d); meta[d.id] = {base:r.rev, sucio:false}; }   // ya estaba igual
        else {
          // conflicto: gana la nube; lo de este dispositivo se guarda como copia
          lista.push(tomar(r, d)); meta[d.id] = {base:r.rev, sucio:false};
          if(!igual(sinRev(r.def), sinRev(d))){ lista.push(copiaLocal(d)); avisos.push({tipo:'conflicto', id:d.id, nombre:d.nombre}); }
        }
        return;
      }
      // sin cambios locales: manda la nube
      lista.push(r.rev!==m.base || !igual(sinRev(r.def), sinRev(d)) ? tomar(r, d) : d);
      meta[d.id] = {base:r.rev, sucio:false};
    });
    // 2) borradas aquí que siguen en la nube
    Object.entries(meta).forEach(([id, m])=>{
      if(L.has(id) || !m.borrada || !m.sucio) return;
      const r = R.get(id);
      if(!r){ delete meta[id]; return; }
      if(r.borrada){ meta[id] = {base:r.rev, sucio:false, borrada:true}; return; }
      if(Number(r.version)>versionCliente){ delete meta[id]; return; }
      if(r.rev===m.base) ops.push({tipo:'borrar', id, base:r.rev});
      else { lista.push(tomar(r, null)); meta[id] = {base:r.rev, sucio:false}; avisos.push({tipo:'cambiada-fuera', id, nombre:r.def && r.def.nombre}); }   // otro dispositivo la cambió después: se recupera
    });
    // 3) las de la nube que no están aquí (creadas en otro dispositivo)
    (remotas||[]).forEach(r=>{
      // (una borrada aquí y pendiente de subir ya se ha resuelto en el paso 2)
      if(L.has(r.id) || r.borrada || (meta[r.id] && meta[r.id].borrada && meta[r.id].sucio) || lista.some(d=>d.id===r.id)) return;
      if(Number(r.version)>versionCliente){ avisos.push({tipo:'version', id:r.id, nombre:r.def && r.def.nombre}); return; }
      lista.push(tomar(r, null)); meta[r.id] = {base:r.rev, sucio:false};
    });
    return {lista, meta, ops, avisos, copias};
  }

  // Cambios locales → meta: marca como «sucio» lo que cambió y deja constancia de lo borrado
  function ciMarcarCambios(antes, despues, metaEntrada){
    const meta = copiaDe(metaEntrada||{}), A = new Map((antes||[]).map(d=>[d.id, d])), D = new Map((despues||[]).map(d=>[d.id, d]));
    D.forEach((d, id)=>{ const a = A.get(id); if(!a || !igual(sinRev(a), sinRev(d))) meta[id] = {...(meta[id]||{base:null}), sucio:true, borrada:false}; });
    A.forEach((a, id)=>{ if(!D.has(id)){ const m = meta[id] || {base:null}; if(m.base==null) delete meta[id]; else meta[id] = {...m, sucio:true, borrada:true}; } });
    return meta;
  }

  const ciIgual = (a, b) => igual(sinRev(a), sinRev(b));
  const api = {ciFusionar, ciMarcarCambios, ciIgual};
  if(typeof module!=='undefined' && module.exports) module.exports = api;
  else Object.assign(raiz, api);
})(typeof window!=='undefined' ? window : globalThis);
