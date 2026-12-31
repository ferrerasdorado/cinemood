// CineMood · VideoMood: videoclips de YouTube por ánimo, estilo, década, idioma, artista y festival
// Datos en datos/videomood.json (los genera fiestamood/scripts/videomood.py):
//   clips: [id, título, artista (índice), año, estilos (bits), ánimos (bits), idioma (0 otro, 1 es, 2 en, 3 it), peso 0-9]
(function(){
  'use strict';
  const ESTILOS = [['rock','Rock'],['metal','Metal'],['pop','Pop'],['indie','Indie'],['electronica','Electrónica'],['hiphop','Hip hop'],['rnb','R&B y soul'],['latino','Latino'],['punk','Punk'],['disco','Disco y funk'],['folk','Folk y cantautor'],['flamenco','Flamenco'],['kpop','K-pop']];
  const ANIMOS = [['romantico','Romántico','#FF5C8A'],['subidon','Subidón','#FFB020'],['cana','Caña','#E5383B'],['melancolico','Melancólico','#6C8CFF'],['epico','Épico','#C77DFF'],['buenrollo','Buen rollo','#3ECF8E'],['chill','Chill','#5BD1E8']];
  const DECADAS = [1960,1970,1980,1990,2000,2010,2020];
  const IDIOMAS = [[1,'En español'],[2,'En inglés'],[3,'En italiano']];
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const plano = s => String(s||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const mini = id => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
  const grande = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  const guardado = (k, d) => { try{ return JSON.parse(localStorage.getItem('cm:vm:'+k)) ?? d; }catch(e){ return d; } };
  const guardar = (k, v) => { try{ localStorage.setItem('cm:vm:'+k, JSON.stringify(v)); }catch(e){} };

  let D = null, clips = [], porArtista = new Map(), porId = new Map();
  const filtro = {animo:new Set(), estilo:new Set(), decada:new Set(), idioma:new Set()};
  const fav = new Set(guardado('fav', [])), no = new Set(guardado('no', [])), rotos = new Set(guardado('rotos', []));
  let fallos = 0, cola = [], pos = -1, colaTit = 'A continuación', player = null, playerListo = false, pendiente = null;

  /* ───────── datos ───────── */
  fetch('datos/videomood.json?v=d719070c').then(r => r.json()).then(d => {
    D = d;
    clips = d.clips.map(c => ({id:c[0], t:c[1], a:d.artistas[c[2]], ai:c[2], y:c[3], e:c[4], m:c[5], l:c[6], p:c[7]}));
    clips.forEach(c => { porId.set(c.id, c); if(!porArtista.has(c.ai)) porArtista.set(c.ai, []); porArtista.get(c.ai).push(c); });
    (d.festis||[]).forEach(f => f.v = f.v.map(v => ({id:v[0], t:v[1], dur:v[2], a:f.n, festi:true})));
    pintarFiltros(); mosaico(); pintarFilas(); previa();
  });

  const vale = c => !no.has(c.id) && !rotos.has(c.id);
  function cumple(c){
    if(filtro.animo.size && ![...filtro.animo].some(i => c.m & (1<<i))) return false;
    if(filtro.estilo.size && ![...filtro.estilo].some(i => c.e & (1<<i))) return false;
    if(filtro.decada.size && !(c.y && filtro.decada.has(Math.floor(c.y/10)*10))) return false;
    if(filtro.idioma.size && !filtro.idioma.has(c.l)) return false;
    return vale(c);
  }
  const hayFiltro = () => Object.values(filtro).some(s => s.size);

  // Gustos: artistas, estilos y ánimos de lo que has marcado con ♥
  function gustos(){
    const art = new Map(), est = new Array(ESTILOS.length).fill(0), ani = new Array(ANIMOS.length).fill(0);
    fav.forEach(id => { const c = porId.get(id); if(!c) return; art.set(c.ai, (art.get(c.ai)||0) + 1);
      ESTILOS.forEach((_, i) => { if(c.e & (1<<i)) est[i]++; }); ANIMOS.forEach((_, i) => { if(c.m & (1<<i)) ani[i]++; }); });
    return {art, est, ani};
  }
  function nota(c, g){
    let n = c.p + Math.random()*6;
    if(g){ n += (g.art.get(c.ai)||0)*3; ESTILOS.forEach((_, i) => { if(c.e & (1<<i)) n += g.est[i]*.6; }); ANIMOS.forEach((_, i) => { if(c.m & (1<<i)) n += g.ani[i]*.4; }); }
    return n;
  }
  // Mezcla por nota sin repetir artista seguido
  function mezclar(lista, g){
    const orden = lista.map(c => [nota(c, g), c]).sort((a, b) => b[0]-a[0]).map(x => x[1]), r = [];
    while(orden.length){ let i = orden.findIndex(c => !r.length || c.ai !== r[r.length-1].ai || c.ai == null); if(i < 0) i = 0; r.push(orden.splice(i, 1)[0]); }
    return r;
  }

  /* ───────── filtros ───────── */
  function chips(caja, lista, set, conColor){
    $(caja).innerHTML = lista.map((x, i) => `<button type="button" class="vm-chip" data-i="${i}" aria-pressed="false"${conColor ? ` style="--c:${x[2]}"` : ''}>${conColor ? '<i></i>' : ''}${esc(x[1])}</button>`).join('');
    $(caja).onclick = e => { const b = e.target.closest('.vm-chip'); if(!b) return; const v = lista[+b.dataset.i][0], k = typeof v === 'number' ? v : +b.dataset.i;
      set.has(k) ? set.delete(k) : set.add(k); b.classList.toggle('on', set.has(k)); b.setAttribute('aria-pressed', set.has(k)); cambio(); };
  }
  function pintarFiltros(){
    chips('f-animo', ANIMOS, filtro.animo, true);
    chips('f-estilo', ESTILOS, filtro.estilo);
    chips('f-decada', DECADAS.map(d => [d, d === 2020 ? '2020s' : `${String(d).slice(2)}s`]), filtro.decada);
    chips('f-idioma', IDIOMAS, filtro.idioma);
    $('limpiar').onclick = () => { Object.values(filtro).forEach(s => s.clear()); document.querySelectorAll('.vm-chip.on').forEach(b => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); cambio(); };
  }
  function cambio(){ $('limpiar').hidden = !hayFiltro(); $('q').value = ''; pintarFilas(); previa(); }

  /* ───────── tarjetas ───────── */
  const meta = c => [c.a, c.y || ''].filter(Boolean).join(' · ');
  const tarjeta = (c, k) => `<button type="button" class="vm-clip" data-k="${k}"><div class="ph"><img loading="lazy" src="${mini(c.id)}" alt="">${c.dur ? `<em>${esc(c.dur)}</em>` : ''}</div><b>${esc(c.t)}</b><small>${esc(meta(c))}</small></button>`;
  let bolsas = [];
  function carril(titulo, lista, extra = ''){
    if(!lista.length) return '';
    const k = bolsas.push(lista) - 1;
    return `<section class="vm-sec"><h2>${esc(titulo)}${extra}</h2><div class="vm-carril" data-b="${k}" data-t="${esc(titulo)}">${lista.map((c, i) => tarjeta(c, i)).join('')}</div></section>`;
  }

  function pintarFilas(){
    if(!D) return;
    bolsas = []; const g = fav.size ? gustos() : null; let h = '';
    const q = plano($('q').value);
    if(q){
      const arts = D.artistas.map((n, i) => [n, i]).filter(([n, i]) => plano(n).includes(q) && porArtista.has(i)).slice(0, 24);
      const res = clips.filter(c => vale(c) && (plano(c.t).includes(q) || plano(c.a).includes(q))).sort((a, b) => b.p - a.p).slice(0, 120);
      h += artistasHtml('Artistas', arts.map(x => x[1]));
      h += rejilla(`${res.length}${res.length === 120 ? '+' : ''} vídeos`, res);
      if(!arts.length && !res.length) h = '<p class="vm-vacio">Nada con ese nombre</p>';
    }else if(hayFiltro()){
      const res = mezclar(clips.filter(cumple), g);
      h += `<section class="vm-sec"><h2>${res.length.toLocaleString('es')} vídeos <button type="button" class="vm-play" data-todo style="height:40px;font-size:.95rem;margin-left:auto"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>Ponlos</button></h2></section>`;
      h += res.length ? rejillaSola(res.slice(0, 240)) : '<p class="vm-vacio">Ningún vídeo con esa mezcla</p>';
      todo = res;
    }else{
      if(fav.size) h += carril('Para ti', mezclar(clips.filter(vale), g).slice(0, 30));
      if(fav.size) h += carril('Tus ♥', [...fav].map(id => porId.get(id)).filter(Boolean).reverse());
      const joyas = (D.joyas||[]).map(id => porId.get(id)).filter(c => c && vale(c));
      h += carril('Joyas', joyas);
      h += festisHtml();
      ANIMOS.forEach(([_, nom], i) => { h += carril(nom, mezclar(clips.filter(c => vale(c) && c.m & (1<<i))).slice(0, 24)); });
      h += artistasHtml('Artistas', destacados());
      h += carril('En español', mezclar(clips.filter(c => vale(c) && c.l === 1)).slice(0, 24));
      DECADAS.slice(1, 6).forEach(d => { h += carril(`Los ${String(d).slice(2)}`, mezclar(clips.filter(c => vale(c) && c.y >= d && c.y < d + 10)).slice(0, 24)); });
    }
    $('filas').innerHTML = h;
  }
  let todo = [];
  const rejillaSola = lista => { const k = bolsas.push(lista) - 1; return `<div class="vm-rejilla" data-b="${k}" data-t="Tu mezcla">${lista.map((c, i) => tarjeta(c, i)).join('')}</div>`; };
  const rejilla = (t, lista) => lista.length ? `<section class="vm-sec"><h2>${esc(t)}</h2>${rejillaSola(lista)}</section>` : '';
  function destacados(){
    return [...porArtista.entries()].map(([i, l]) => [i, l.reduce((s, c) => s + c.p, 0) + Math.random()*20]).sort((a, b) => b[1]-a[1]).slice(0, 40).map(x => x[0]);
  }
  function artistasHtml(t, ids){
    if(!ids.length) return '';
    return `<section class="vm-sec"><h2>${esc(t)}</h2><div class="vm-carril artistas">${ids.map(i => { const l = porArtista.get(i), c = l.slice().sort((a, b) => b.p - a.p)[0];
      return `<button type="button" class="vm-artista" data-art="${i}"><img loading="lazy" src="${mini(c.id)}" alt=""><b>${esc(D.artistas[i])}</b><small>${l.length} ${l.length === 1 ? 'vídeo' : 'vídeos'}</small></button>`; }).join('')}</div></section>`;
  }
  function festisHtml(){
    const f = (D.festis||[]).filter(x => x.v.length);
    if(!f.length) return '';
    return `<section class="vm-sec"><h2>Festivales</h2><div class="vm-carril festis">${f.map((x, i) => `<button type="button" class="vm-festi" data-festi="${i}"><img loading="lazy" src="${grande(x.v[0].id)}" alt=""><div><b>${esc(x.n)}</b><small>${x.v.length} vídeos</small></div></button>`).join('')}</div></section>`;
  }

  $('filas').addEventListener('click', e => {
    const t = e.target.closest('.vm-clip, .vm-artista, .vm-festi, [data-todo]'); if(!t) return;
    if(t.dataset.todo !== undefined) return poner(todo, 0, 'Tu mezcla');
    if(t.dataset.art) { const i = +t.dataset.art; return poner(mezclar(porArtista.get(i).filter(vale)), 0, D.artistas[i]); }
    if(t.dataset.festi) { const f = D.festis.filter(x => x.v.length)[+t.dataset.festi]; return poner(f.v.filter(vale), 0, f.n); }
    const lista = bolsas[+t.parentElement.dataset.b]; if(lista) poner(lista, +t.dataset.k, t.parentElement.dataset.t);
  });
  let tq; $('q').addEventListener('input', () => { clearTimeout(tq); tq = setTimeout(pintarFilas, 180); });

  /* ───────── reposo ───────── */
  // Antes de empezar, la cola enseña lo que sonaría con «Ponme algo»
  function previa(){
    if(pos >= 0) return;
    const base = hayFiltro() ? clips.filter(cumple) : clips.filter(vale);
    cola = mezclar(base, fav.size ? gustos() : null).slice(0, 400); colaTit = hayFiltro() ? 'Tu mezcla' : 'A continuación';
    $('cola-tit').textContent = colaTit; $('cola-n').textContent = '';
    $('cola').innerHTML = cola.slice(0, 40).map((c, k) => `<li><button type="button" data-p="${k}"><img loading="lazy" src="${mini(c.id)}" alt=""><span><b>${esc(c.t)}</b><small>${esc(meta(c))}</small></span></button></li>`).join('');
  }
  function mosaico(){
    const l = mezclar(clips.filter(c => vale(c) && c.p >= 6)).slice(0, 36);
    $('mosaico').innerHTML = l.map((c, i) => `<img src="${mini(c.id)}" alt="" style="animation-delay:${(i%12)*60}ms">`).join('');
  }
  $('empezar').onclick = () => poner(cola, 0, colaTit);

  /* ───────── reproductor ───────── */
  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player('yt', { host:'https://www.youtube-nocookie.com', playerVars:{ autoplay:1, rel:0, modestbranding:1, playsinline:1, iv_load_policy:3 },
      events:{ onReady:() => { playerListo = true; if(pendiente){ player.loadVideoById(pendiente); pendiente = null; } },
               onStateChange:e => { if(e.data === 1) fallos = 0; if(e.data === 0) siguiente(); },
               onError:() => { const c = cola[pos]; if(c){ rotos.add(c.id); guardar('rotos', [...rotos].slice(-3000)); } if(++fallos < 6) siguiente(); } } });
  };
  function cargarApi(){ if(window.YT || document.querySelector('script[data-yt]')) return; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.dataset.yt = '1'; document.head.appendChild(s); }

  function poner(lista, i, titulo){
    if(!lista.length) return;
    cola = lista.slice(0, 400); pos = i; colaTit = titulo || 'A continuación';
    $('reposo').hidden = true; $('mosaico').hidden = true; $('pantalla').classList.add('sonando'); $('reproductor').hidden = false; $('ahora').hidden = false;
    cargarApi(); tocar();
    $('escena').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'start'});
  }
  function tocar(){
    const c = cola[pos]; if(!c) return;
    if(playerListo) player.loadVideoById(c.id); else pendiente = c.id;
    $('ahora-t').textContent = c.t;
    $('ahora-a').textContent = c.a || ''; $('ahora-a').dataset.ai = c.ai ?? '';
    const et = [c.y || '', ...ANIMOS.filter((_, k) => c.m & (1<<k)).map(x => x[1]), ...ESTILOS.filter((_, k) => c.e & (1<<k)).map(x => x[1])].filter(Boolean).slice(0, 5);
    $('ahora-m').innerHTML = et.map(x => `<span>${esc(x)}</span>`).join('');
    $('b-fav').setAttribute('aria-pressed', fav.has(c.id)); $('b-fav').hidden = !!c.festi; $('b-no').hidden = !!c.festi;
    pintarCola();
  }
  function pintarCola(){
    $('cola-tit').textContent = colaTit; $('cola-n').textContent = `${pos + 1} / ${cola.length}`;
    const desde = Math.max(0, pos), l = cola.slice(desde, desde + 60);
    $('cola').innerHTML = l.map((c, k) => `<li><button type="button" data-p="${desde + k}" class="${desde + k === pos ? 'on' : ''}"><img loading="lazy" src="${mini(c.id)}" alt=""><span><b>${esc(c.t)}</b><small>${esc(meta(c))}</small></span></button></li>`).join('');
    $('cola').scrollTop = 0;
  }
  function siguiente(){ do{ pos++; }while(pos < cola.length && !vale(cola[pos])); if(pos >= cola.length){ cola = mezclar(cola); pos = 0; } tocar(); }
  $('cola').onclick = e => { const b = e.target.closest('button'); if(!b) return; if(pos < 0) return poner(cola, +b.dataset.p, colaTit); pos = +b.dataset.p; tocar(); };
  $('b-sig').onclick = siguiente;
  $('b-no').onclick = () => { const c = cola[pos]; if(!c) return; no.add(c.id); guardar('no', [...no]); siguiente(); };
  $('b-fav').onclick = () => { const c = cola[pos]; if(!c) return; fav.has(c.id) ? fav.delete(c.id) : fav.add(c.id); guardar('fav', [...fav]); $('b-fav').setAttribute('aria-pressed', fav.has(c.id)); if(!hayFiltro() && !$('q').value) pintarFilas(); };
  $('ahora-a').onclick = () => { const i = $('ahora-a').dataset.ai; if(i !== '' && porArtista.has(+i)) poner(mezclar(porArtista.get(+i).filter(vale)), 0, D.artistas[+i]); };
})();
