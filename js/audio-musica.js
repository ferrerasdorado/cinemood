// CineMood · RadioMood · qué canción de Apple Music es la que suena
// Lógica pura, sin red ni pantalla: la usan js/audio.js y las pruebas de Node (pruebas/audio-musica.test.js).
// Las emisoras escriben los títulos a su manera: «LULLABY (2010 REMASTER)», «Linkin Park feat. Jay-Z», en mayúsculas o al revés.
(function(raiz){
  'use strict';
  const plano = s => String(s||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  // Fuera lo que va entre paréntesis y las coletillas de versión
  const titulo = s => { const t = String(s||'').replace(/[([{][^)\]}]*[)\]}]/g,' ').replace(/\s[-–]\s.*\b(remaster|version|versión|edit|mix|live|directo|mono|stereo)\w*.*$/i,' ').replace(/\b(feat|ft|featuring)\b\.?.*$/i,' ').replace(/\s+/g,' ').trim(); return t || String(s||'').trim(); };
  const artista = s => String(s||'').split(/\s*(?:,|;|\/|&|\+|\b(?:feat|ft|featuring|with|vs|con|y|and|x)\b\.?)\s+/i)[0].trim() || String(s||'').trim();
  const RARA = /\b(live|directo|vivo|acoustic|acustic[ao]|karaoke|remix|tribute|cover|instrumental|demo|clean)\b/;
  function musicaBusquedas(a, c){ return [...new Set([`${artista(a)} ${titulo(c)}`, `${a} ${c}`, titulo(c)])]; }
  function musicaElegir(res, a, c){
    const A = plano(artista(a)), C = plano(titulo(c)), entera = plano(c); if(!A || !C) return null;
    const mismoArtista = x => { const p = ` ${plano(x)} `; return p.includes(` ${A} `) || (plano(x).length>3 && ` ${plano(a)} `.includes(p)); };
    let mejor = null, nota = -99;
    (res||[]).forEach((r, i)=>{
      if(!/^https:\/\/(music|itunes)\.apple\.com\//.test(r.trackViewUrl||'') || !mismoArtista(r.artistName)) return;
      const t = plano(titulo(r.trackName)), todo = plano(r.trackName);
      let n = todo===entera ? 12 : t===C ? 10 : C.length>4 && (t.startsWith(C+' ') || (t.length>4 && C.startsWith(t+' '))) ? 5 : -99;
      if(n<0) return;
      if(RARA.test(todo) && !RARA.test(entera)) n -= 4;
      if(todo!==entera && todo!==t && !/\b(remaster\w*|album version|feat|ft|with)\b/.test(todo)) n -= 3;   // «(Bonus Beat)», «(Immortal)»…
      n -= i*.05; if(n>nota){ nota = n; mejor = r; }
    });
    return mejor;
  }
  // Enlace a la canción dentro de su disco, sin los códigos de seguimiento
  function musicaEnlace(r){ try{ const u = new URL(r.trackViewUrl), i = u.searchParams.get('i'); return u.origin.replace('itunes.','music.')+u.pathname+(i ? '?i='+i : ''); }catch(e){ return ''; } }
  const M = {musicaBusquedas, musicaElegir, musicaEnlace};
  if(typeof module!=='undefined' && module.exports) module.exports = M; else Object.assign(raiz, M);
})(typeof window!=='undefined' ? window : globalThis);
