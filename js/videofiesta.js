// CineMood · VideoMood en modo fiesta. Dos papeles en la misma página:
//  · ?s=CODIGO            el móvil de un invitado: ve qué suena, busca en el catálogo, pide y vota.
//  · ?sala=CODIGO&host=1  el puente de la tele (o de la web): pasa a quien pone los vídeos lo que piden los móviles
//                         (CineVF.evento en la app de la tele, postMessage en la web) y reparte el estado con vfEstado().
// Todo va por un canal de Supabase Realtime («vfiesta-CODIGO»), sin guardar nada en la base de datos.
(() => {
  'use strict';
  const SB_URL = 'https://qdkoksbclukpdvhgrucg.supabase.co';
  const SB_KEY = 'sb_publishable_mEC3C3ZxRmSk8EKSm0HTSw_73a4bOMt';
  const sb = supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'vfiesta-anonimo' } });
  const q = new URLSearchParams(location.search);
  const codigo = String(q.get('s') || q.get('sala') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const app = document.getElementById('app');
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const mini = (id) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/mqdefault.jpg`;
  const canalDe = () => sb.channel('vfiesta-' + codigo, { config: { broadcast: { self: false } } });

  // ── Puente de la tele ──
  if (q.get('host') === '1') {
    const avisar = (o) => {
      const s = JSON.stringify(o);
      try { if (window.CineVF && window.CineVF.evento) { window.CineVF.evento(s); return; } } catch (e) {}
      try { parent.postMessage({ vfiesta: o }, '*'); } catch (e) {}
    };
    const ch = canalDe();
    let ultimo = null;
    ch.on('broadcast', { event: 'hola' }, () => { if (ultimo) ch.send({ type: 'broadcast', event: 'estado', payload: ultimo }); avisar({ e: 'hola' }); })
      .on('broadcast', { event: 'pide' }, ({ payload }) => payload && payload.id && avisar({ e: 'pide', id: String(payload.id).slice(0, 20), quien: String(payload.quien || 'Alguien').slice(0, 24) }))
      .on('broadcast', { event: 'vota' }, ({ payload }) => payload && payload.id && avisar({ e: 'vota', id: String(payload.id).slice(0, 20), quien: String(payload.quien || '').slice(0, 24) }))
      .subscribe((st) => { if (st === 'SUBSCRIBED') avisar({ e: 'listo' }); });
    window.vfEstado = (o) => { ultimo = typeof o === 'string' ? JSON.parse(o) : o; try { ch.send({ type: 'broadcast', event: 'estado', payload: ultimo }); } catch (e) {} };
    window.addEventListener('message', (ev) => { if (ev.data && ev.data.vfEstado) window.vfEstado(ev.data.vfEstado); });
    return;
  }

  // ── Móvil del invitado ──
  if (!codigo) { app.innerHTML = `<div class="vf"><div class="vf-centro"><div class="marca">Video<b>Mood</b></div><p>Escanea el QR de la tele.</p></div></div>`; return; }
  const LS = 'vf:' + codigo + ':';
  const leer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(LS + k)); return v == null ? d : v; } catch (e) { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) {} };
  let nombre = ''; try { nombre = localStorage.getItem('vf:nombre') || ''; } catch (e) {}
  const pedidas = new Set(leer('pedidas', [])), votadas = new Set(leer('votadas', []));
  const SEMILLA = Math.floor(Math.random() * 1e6);
  let estado = null, canal = null, cat = null, busca = '', filtro = 'sug', hayTele = false;

  function aviso(t) {
    let a = document.querySelector('.vf-aviso');
    if (!a) { a = document.createElement('div'); a.className = 'vf-aviso'; document.body.appendChild(a); }
    a.textContent = t; a.classList.add('ver'); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('ver'), 2200);
  }

  function pedirNombre() {
    app.innerHTML = `<div class="vf"><form class="vf-nombre"><div class="marca">Video<b>Mood</b></div>
      <input name="n" maxlength="20" placeholder="Tu nombre" autocomplete="given-name" value="${esc(nombre)}" required>
      <button>Entrar</button></form></div>`;
    const f = app.querySelector('form');
    f.n.focus();
    f.onsubmit = (e) => { e.preventDefault(); nombre = f.n.value.trim().slice(0, 20); if (!nombre) return; try { localStorage.setItem('vf:nombre', nombre); } catch (er) {} entrar(); };
  }

  function entrar() {
    app.innerHTML = `<div class="vf"><div class="vf-centro"><div class="giro"></div><p>Conectando con la tele…</p></div></div>`;
    canal = canalDe();
    canal.on('broadcast', { event: 'estado' }, ({ payload }) => { estado = payload; hayTele = true; pintar(); })
      .subscribe((st) => { if (st === 'SUBSCRIBED') canal.send({ type: 'broadcast', event: 'hola', payload: {} }); });
    setTimeout(() => { if (!hayTele) app.innerHTML = `<div class="vf"><div class="vf-centro"><p>La tele no responde.<br>Comprueba que VideoMood sigue en modo fiesta.</p><button class="vf-bt" onclick="location.reload()">Reintentar</button></div></div>`; }, 9000);
    cargarCatalogo();
  }

  async function cargarCatalogo() {
    try {
      const d = await (await fetch('datos/videomood.json')).json();
      const A = d.artistas, l = [], ya = new Set();
      const mete = (id, t, a, y, p, tipo) => { if (!id || ya.has(id)) return; ya.add(id); l.push({ id, t, a, y: y || 0, p: p || 0, tipo, k: plano(a + ' ' + t) }); };
      (d.joyas || []).forEach((g) => (g.v || []).forEach((v) => mete(v[0], v[1], v[2], v[3], 9, 'j')));
      d.clips.forEach((c) => mete(c[0], c[1], A[c[2]] || '', c[3], c[7], 'c'));
      (d.sets || []).forEach((g) => (g.v || []).forEach((v) => mete(v[0], (v[2] || g.f) + ' · ' + g.f, v[1], v[4], 6, 'd')));
      cat = l; if (estado) pintar();
    } catch (e) { cat = []; }
  }
  function plano(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]+/g, ' ').trim(); }

  function resultados() {
    if (!cat) return null;
    const t = plano(busca);
    if (t.length >= 2) {
      const ps = t.split(' ');
      return cat.filter((x) => ps.every((p) => x.k.includes(p))).sort((a, b) => b.p - a.p).slice(0, 40);
    }
    const dec = { '80': [1980, 1989], '90': [1990, 1999], '00': [2000, 2009], '10': [2010, 2019], '20': [2020, 2030] }[filtro];
    const base = filtro === 'dir' ? cat.filter((x) => x.tipo === 'd') : cat.filter((x) => x.tipo !== 'd' && (dec ? x.y >= dec[0] && x.y <= dec[1] && x.p >= 5 : x.p >= 8));
    const s = SEMILLA + filtro.charCodeAt(0) * 7919;
    return base.map((x, i) => [x, (i * 2654435761 + s) % 1000003]).sort((a, b) => a[1] - b[1]).slice(0, 30).map((y) => y[0]);
  }

  function fila(x, boton) {
    return `<div class="vf-fila"><img src="${mini(x.id)}" alt="" loading="lazy"><div><b>${esc(x.t)}</b><span>${esc(x.a)}${x.quien ? ' · ' : ''}</span>${x.quien ? `<em>${esc(x.quien)}</em>` : ''}</div>${boton || ''}</div>`;
  }

  function pintar() {
    if (!estado) return;
    const foco = document.activeElement && document.activeElement.id === 'vf-q';
    const pos = foco ? document.activeElement.selectionStart : 0;
    const s = estado.s, cola = estado.q || [], desp = estado.d || [];
    const r = resultados();
    app.innerHTML = `<div class="vf">
      <div class="vf-cab"><div class="marca">Video<b>Mood</b></div><span class="vf-sala">${esc(codigo)}</span></div>
      ${s ? `<div class="vf-ahora"><img src="https://i.ytimg.com/vi/${encodeURIComponent(s.id)}/hqdefault.jpg" alt=""><i>SUENA</i><div><b>${esc(s.t)}</b><span>${esc(s.a)}</span></div></div>` : ''}
      <div class="vf-h">Pedidas <small>${cola.length ? cola.length : ''}</small></div>
      ${cola.length ? cola.map((x) => fila(x, `<button class="vf-bt ${votadas.has(x.id) ? 'si' : ''}" data-vota="${esc(x.id)}" ${votadas.has(x.id) || pedidas.has(x.id) ? 'disabled' : ''} aria-label="Votar">▲ ${x.votos || 0}</button>`)).join('') : `<div class="vf-vacio">Nadie ha pedido nada todavía.</div>`}
      ${desp.length ? `<div class="vf-h">Después</div>${desp.slice(0, 4).map((x) => fila(x)).join('')}` : ''}
      <div class="vf-h">Pide una canción</div>
      <div class="vf-buscar"><input id="vf-q" type="search" placeholder="Artista o canción" autocomplete="off" value="${esc(busca)}" enterkeyhint="search">
        ${busca.length < 2 ? `<div class="vf-chips">${[['sug', 'Top'], ['80', '80s'], ['90', '90s'], ['00', '2000'], ['10', '2010'], ['20', 'Ahora'], ['dir', 'Directos']].map(([k, n]) => `<button data-f="${k}" class="${filtro === k ? 'si' : ''}">${n}</button>`).join('')}</div>` : ''}</div>
      <div id="vf-res">${r == null ? `<div class="vf-vacio">Cargando canciones…</div>` : r.length ? r.map((x) => fila(x, `<button class="vf-bt ${pedidas.has(x.id) ? 'si' : ''}" data-pide="${esc(x.id)}" ${pedidas.has(x.id) ? 'disabled' : ''}>${pedidas.has(x.id) ? '✓' : 'Pedir'}</button>`)).join('') : `<div class="vf-vacio">No está en VideoMood.</div>`}</div>
    </div>`;
    const inp = document.getElementById('vf-q');
    if (foco) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (e) {} }
    inp.oninput = () => { busca = inp.value; clearTimeout(pintar.t); pintar.t = setTimeout(pintar, 180); };
  }

  app.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !canal) return;
    if (b.dataset.f) { filtro = b.dataset.f; pintar(); return; }
    if (b.dataset.pide) {
      const id = b.dataset.pide, x = cat && cat.find((y) => y.id === id);
      canal.send({ type: 'broadcast', event: 'pide', payload: { id, quien: nombre } });
      pedidas.add(id); guardar('pedidas', [...pedidas].slice(-200));
      aviso(x ? `Pedida: ${x.t}` : 'Pedida'); pintar(); return;
    }
    if (b.dataset.vota) {
      const id = b.dataset.vota;
      canal.send({ type: 'broadcast', event: 'vota', payload: { id, quien: nombre } });
      votadas.add(id); guardar('votadas', [...votadas].slice(-300)); aviso('Voto enviado'); pintar();
    }
  });

  if (nombre) entrar(); else pedirNombre();
})();
