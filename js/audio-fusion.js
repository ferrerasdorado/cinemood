// CineMood · RadioMood y PodcastMood · fusión con la cuenta (tabla mi_audio)
// Lógica pura, sin red ni pantalla: la usan js/audio-nube.js y las pruebas de Node (pruebas/audio-fusion.test.js).
//
// Cada dato es una fila: «prog:<episodio>», «guardados:<episodio>», «canciones:<artista|canción>», «cola:_», «gpod:_».
// local   = {clave: {v, t}}   lo que hay en este aparato (t = cuándo cambió, si se sabe)
// base    = {clave: huella}   lo último que este aparato y la cuenta tenían igual
// remotas = [{clave, valor, borrado, t}]   lo que ha cambiado en la cuenta desde la última vez
// Reglas:
//   · cambió solo en la cuenta → se toma            · cambió solo aquí → se sube
//   · progreso cambiado en los dos → gana el más reciente
//   · temas que te gustan → se queda el valor más alto de cada uno
//   · quitado aquí y tocado fuera, o al revés → gana lo que has hecho en este aparato
(function(raiz){
  'use strict';
  const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v==='object' ? Object.keys(v).sort().reduce((o,k)=>(v[k]===undefined || (o[k] = canon(v[k])), o), {}) : v;
  // La ficha del episodio («i») acompaña al progreso, pero no cuenta como cambio
  function huella(clave, v){
    if(clave.startsWith('prog:')) v = {s:v.s||0, d:v.d||0, f:v.fin?1:0};
    const t = JSON.stringify(canon(v)); let a = 5381, b = 52711; for(let i=0;i<t.length;i++){ const c = t.charCodeAt(i); a = (a*33 ^ c)>>>0; b = (b*31 + c)>>>0; }
    return a.toString(36)+b.toString(36);
  }
  function auFusionar(local, base, remotas, ahora){
    const B = {...base}, aplicar = {}, subir = [], vistas = new Set();
    for(const r of remotas){
      const k = r.clave, l = local[k], hl = l ? huella(k, l.v) : null, hr = r.borrado ? null : huella(k, r.valor), cambioAqui = hl!==(B[k]||null);
      if(hl===hr){ if(hr) B[k] = hr; else delete B[k]; vistas.add(k); continue; }
      const tomar = ()=>{ aplicar[k] = r.borrado ? null : {v:r.valor, t:r.t}; if(hr) B[k] = hr; else delete B[k]; vistas.add(k); };
      if(!cambioAqui){ tomar(); continue; }
      if(k.startsWith('prog:') && l && !r.borrado && (r.t||0)>=(l.t||0)){ tomar(); continue; }
      if(k.startsWith('gpod:') && l && !r.borrado){
        const m = {...r.valor}; for(const g in l.v) m[g] = Math.max(l.v[g], m[g]??-99);
        aplicar[k] = {v:m, t:ahora}; subir.push({clave:k, valor:m, borrado:false, t:ahora}); B[k] = huella(k, m); vistas.add(k);
      }
    }
    for(const k in local){ if(vistas.has(k)) continue; const h = huella(k, local[k].v); if(h===B[k]) continue; subir.push({clave:k, valor:local[k].v, borrado:false, t:local[k].t||ahora}); B[k] = h; }
    for(const k in base){ if(k in local || vistas.has(k) || !(k in B)) continue; subir.push({clave:k, valor:null, borrado:true, t:ahora}); delete B[k]; }
    return {aplicar, subir, base:B};
  }
  const api = {auFusionar, auHuella:huella};
  if(typeof module!=='undefined' && module.exports) module.exports = api; else Object.assign(raiz, api);
})(typeof window!=='undefined' ? window : globalThis);
