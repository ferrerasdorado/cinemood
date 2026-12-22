// CineMood · qué episodios de podcast hablan de verdad de una película o serie.
// Lógica pura: la usan js/podcastmood.js y pruebas/audio-cine.test.js.
(function(raiz){
  'use strict';
  const sinT = s => String(s||'').normalize('NFD').replace(/([nN])\u0303/g,'$1\u0001').replace(/[\u0300-\u036f]/g,'').replace(/\u0001/g,'ñ');
  const llano = s => sinT(s).toLowerCase().replace(/[^a-z0-9ñ ]+/g,' ').replace(/\s+/g,' ').trim();
  const tiene = (h, n) => !!n && (' '+h+' ').includes(' '+n+' ');
  function espanol(t){ const w = sinT(t).toLowerCase().split(/[^a-zñ]+/), n = l=>w.filter(x=>l.includes(x)).length; const es = n(['de','la','el','que','y','los','las','una','con','por','para','del','en','su']), ot = n(['the','and','of','with','to','is','this','und','der','die','das','les','des','et','est','um','uma','nao','com','os','voce','une','dans','pour','qui','du','au','avec','sur','for','you','il','che','per','di']); const raro = (String(t).slice(0,400).match(/[ãõçèêàùœ]|\bs[ée]rie\b|\bpra\b|\bsó\b/gi)||[]).length; return es>=2 && es>(ot+raro)*1.3; }
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  // El título, tal y como se escribe un título: con mayúscula, y entre comillas o separado del resto
  function comoTitulo(texto, tit){
    const t = sinT(texto), n = esc(sinT(tit)).replace(/\s+/g,'\\s+');
    if(new RegExp(`[«"“”'‘’]\\s*${n}\\s*[»"“”'‘’]`,'i').test(t)) return 2;
    const m = new RegExp(`(^|[^A-Za-z0-9ñÑ])${n}(?![A-Za-z0-9ñÑ])`).exec(t); if(!m) return 0;
    const antes = t.slice(0, m.index+m[1].length), despues = t.slice(m.index+m[0].length);
    const corta = /(^|[^\p{L}\p{N}\s\-,]\s*|,\s*|\s-\s*|\d\s+|\s[yY]\s+)$/u.test(antes), acaba = /^\s*($|[|:·•–—(\[.,!?/)\]]|\s-|\d{4}|T\d|[+]|[yY]\s)/.test(despues);
    return corta && acaba ? 2 : corta || acaba ? 1 : .5;
  }
  // info: {tit, orig, anio, serie, dir:[nombres], reparto:[nombres], papeles:[personajes]}
  function elegir(eps, info){
    const T = llano(info.tit), O = llano(info.orig), pal = T.split(' ').length, v = new Set(), l = [];
    if(!T) return [];
    const ape = (info.dir||[]).map(d=>llano(d).split(' ').slice(-1)[0]).filter(x=>x.length>3), rep = (info.reparto||[]).map(llano).filter(x=>x.includes(' ')), pap = (info.papeles||[]).map(llano).filter(x=>x.includes(' ') && x.length>7 && !tiene(T, x));
    const sigue = new RegExp('(^| )'+T+' (ii|iii|iv|v|vi|2|3|4|5|6|parte|coda|vol)( |$)'), esParte = /\b(ii|iii|iv|vi|2|3|4|5|6|parte|coda|vol)\b/.test(T);
    for(const x of eps){
      if(v.has(x.id) || (x.d && x.d<300)) continue; v.add(x.id);
      const h = llano(x.n), dsc = llano(x.desc), pod = llano(x.pod), en = h+' '+dsc, enT = tiene(h,T), enO = O!==T && tiene(h,O);
      const dePod = pod.replace(/\b(el|un|podcast|de|la|serie|audioserie|sobre|en|espanol|español|oficial|fans?|universo)\b/g,' ').replace(/\s+/g,' ').trim(), limpio = t=>t.replace(/\b(el|la|de|en|un)\b/g,' ').replace(/\s+/g,' ').trim(),
        propio = (pal>2 && tiene(pod,T)) || dePod===limpio(T) || dePod===limpio(O);   // un podcast dedicado a ella
      if(!enT && !enO && !(propio && info.serie)) continue;
      if(!espanol(x.n+' '+x.desc+' '+x.pod)) continue;
      const forma = Math.max(comoTitulo(x.n, info.tit), enO ? comoTitulo(x.n, info.orig) : 0), otro = pal===1 && tiene(pod,T) && !propio, cine = /\b(1309|1561|1562|1563|1564|1565)\b/.test(x.gen||'');
      const quien = ape.some(a=>tiene(en,a)), cara = rep.filter(a=>tiene(en,a)).length + pap.filter(a=>tiene(en,a)).length;
      const habla = (info.serie ? /\b(serie|series|temporada|capitulos?|episodio final|showrunner|hbo|netflix)\b/ : /\b(pelicula|peliculas|film|filme|cine|peli|director|critica|spoilers?|estreno|oscar|remake|banda sonora)\b/);
      const junto = habla.test(h) || new RegExp(`(pelicula|peli|film|filme|serie|temporada|cinta)( \\w+){0,4} ${T}( |$)|(^| )${T}( \\w+){0,4} (pelicula|peli|film|filme|serie|temporada)`).test(en);
      let s = forma + (enT && h.startsWith(T) ? 1 : 0) + (quien ? 3 : 0) + Math.min(3, cara*1.5) + (cine ? 1.5 : 0) + (junto ? 2 : habla.test(dsc) ? .75 : 0) + (info.anio && tiene(en, String(info.anio)) ? 2 : 0) + (O && O!==T && tiene(en,O) ? 1 : 0) + (propio ? 3 : 0) + (x.d>1200 ? .5 : 0);
      if(sigue.test(h) && !esParte) s -= 3.5;                              // la segunda parte no es esta
      if((h.match(/ (y|vs|e) /g)||[]).length + (String(x.n).match(/[,+/]/g)||[]).length>=3) s -= 2.5; // un repaso de muchas cosas a la vez
      const prueba = quien || cara || propio || junto || (info.anio && tiene(en, String(info.anio))) || (O!==T && tiene(en,O) && O.length>4);
      if(otro && !quien && !cara) continue;                                   // «Friends Iglesia», «Perdidos en el Éter»: es el nombre del podcast
      if(!prueba) continue;                                                  // el título solo no demuestra nada
      if(pal<=2 && !propio && forma<(pal===1 ? 2 : 1) && !quien && !cara && !(O!==T && tiene(en,O))) continue;         // «Origen», «Friends»: aparecen en cualquier frase
      if(s<(pal===1 ? 5 : pal===2 ? 4.5 : 4)) continue;
      if(v.has('n:'+h)) continue; v.add('n:'+h);
      const antes = enT && /sin (ningun )?spoilers?|libre de spoilers?/.test(en) && !/\bcon spoilers?|\bfinal explicado/.test(en) ? 1 : 0;
      l.push({...x, antes, s});
    }
    const c = {}; return l.sort((a,b)=>b.s-a.s || String(b.f).localeCompare(String(a.f))).filter(x=>(c[x.podId] = (c[x.podId]||0)+1)<=2).slice(0,30);
  }
  const api = {cineElegir:elegir, cineLlano:llano};
  if(typeof module!=='undefined' && module.exports) module.exports = api; else Object.assign(raiz, api);
})(typeof window!=='undefined' ? window : globalThis);
