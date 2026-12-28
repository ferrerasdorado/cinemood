    // ══ INICIO AGRUPADO ══
    // 1) «Seguir viendo»: una sola fila con lo que tienes empezado. Junta tres fuentes que antes eran tres bloques:
    //    lo que dejaste a medias en el reproductor (progreso.js → window._seguirViendo), las series por las que vas
    //    (juegos.js → window.continuarViendoActual) y el maratón en curso (extras-ficha.js → window._seguirMaraton).
    //    Cada fuente guarda sus datos y llama a _seguirPintar(); aquí se pinta todo junto.
    // 2) «Hoy en CineMood»: las tarjetas del día (ficción, homenaje, Máquina del tiempo, tal día como hoy, temporada,
    //    premios, logro) en un carrusel. Cada tarjeta la sigue pintando su propio código; aquí solo se cuentan las que
    //    hay, se ponen los puntos y se oculta el carrusel si no queda ninguna.
    (function(){
      'use strict';
      const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const IMG = (ruta, tam) => ruta ? `https://image.tmdb.org/t/p/${tam}${ruta}` : '';
      const X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      const PAUSA = '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';

      // ── Seguir viendo ──
      let pendiente = 0;
      window._seguirPintar = function(){
        clearTimeout(pendiente);
        pendiente = setTimeout(pintarSeguir, 30);   // las tres fuentes llegan casi a la vez: se pinta una vez (setTimeout, no rAF: rAF no corre con la app en segundo plano)
      };
      function pintarSeguir(){
        const wrap = document.getElementById('seguir-viendo-wrap'), fila = document.getElementById('seguir-viendo-scroll');
        if(!wrap || !fila) return;
        const prog = (typeof sesionActual !== 'undefined' && sesionActual && window._seguirViendo) || [];
        const series = (typeof sesionActual !== 'undefined' && sesionActual && window.continuarViendoActual) || [];
        const mar = (typeof sesionActual !== 'undefined' && sesionActual && window._seguirMaraton) || null;
        // una serie que ya está a medias en el reproductor no se repite
        const enProg = new Set(prog.filter(r => r.tipo === 'tv').map(r => String(r.tmdb_id)));
        const cartas = [];
        prog.forEach((r, i) => {
          const pct = r.dur_seg > 0 ? Math.min(100, Math.max(2, r.pos_seg / r.dur_seg * 100)) : 5;
          const quedan = r.dur_seg > 0 ? Math.max(1, Math.round((r.dur_seg - r.pos_seg) / 60)) : null;
          const sub = [r.tipo === 'tv' ? `T${r.temporada} · E${r.episodio}` : 'Película', quedan ? `quedan ${quedan} min` : ''].filter(Boolean).join(' · ');
          const img = r.fondo ? IMG(r.fondo, 'w500') : IMG(r.poster, 'w342');
          cartas.push(`<div class="sv-card" role="button" tabindex="0" data-prog="${i}" aria-label="Seguir viendo ${esc(r.titulo)}, ${esc(sub)}">
            <div class="sv-img">${img ? `<img loading="lazy" src="${img}" alt="">` : ''}<div class="sv-barra"><i style="width:${pct}%"></i></div>
            <button type="button" class="sv-quitar" data-quitar="${esc(r.clave)}" aria-label="Quitar de Seguir viendo">${X}</button></div>
            <div class="similar-titulo">${esc(r.titulo)}</div><div class="similar-meta">${esc(sub)}</div></div>`);
        });
        if(mar){
          cartas.push(`<div class="sv-card sv-mar" role="button" tabindex="0" data-mar="1" style="--esp-c:${esc(mar.color)}" aria-label="Continuar el maratón ${esc(mar.nombre)}: ${esc(mar.titulo)}">
            <div class="sv-img" id="sv-mar-img"><span class="sv-et">Maratón</span><div class="sv-barra"><i style="width:${mar.pct}%"></i></div>
            <button type="button" class="sv-quitar sv-pausa" data-pausa="${esc(mar.id)}" aria-label="Pausar maratón">${PAUSA}</button></div>
            <div class="similar-titulo">${esc(mar.titulo)}</div>
            <div class="similar-meta">${esc(mar.nombre)} · ${mar.vistas} de ${mar.total}</div>
            <div class="similar-meta sv-mar-datos" id="sv-mar-datos" hidden></div>
            <button type="button" class="sv-link" data-recorrido="${esc(mar.id)}">Ver recorrido ›</button></div>`);
        }
        const serIdx = [];
        series.forEach((it, i) => {
          if(enProg.has(String(it.tmdb_id))) return;
          serIdx.push(i);
          cartas.push(`<div class="sv-card sv-serie" role="button" tabindex="0" data-serie="${i}" aria-label="${esc(it.titulo)}: vas por la temporada ${it._progreso.temporada}, episodio ${it._progreso.episodio}">
            <div class="sv-img" id="sv-serie-img-${i}">${it.poster_path ? `<img loading="lazy" class="sv-poster" src="${IMG(it.poster_path, 'w342')}" alt="">` : ''}<span class="sv-et">Serie</span><div class="sv-barra" id="sv-serie-barra-${i}" hidden><i></i></div></div>
            <div class="similar-titulo">${esc(it.titulo)}</div><div class="similar-meta">Vas por T${it._progreso.temporada} · E${it._progreso.episodio}</div>
            <div class="cv-ep" id="cv-ep-${i}"></div></div>`);
        });
        if(!cartas.length){ wrap.style.display = 'none'; fila.innerHTML = ''; return; }
        const izq = fila.scrollLeft;
        fila.innerHTML = cartas.join('');
        fila.scrollLeft = izq;
        wrap.style.display = 'block';
        // el siguiente episodio (con su botón «Visto») lo sigue poniendo juegos.js en cada #cv-ep-i
        if(series.length && typeof _pintarSiguientesEpisodios === 'function') _pintarSiguientesEpisodios(series);
        serIdx.forEach(i => fondoSerie(series[i], i));
        if(mar){ fondoMaraton(mar); if(typeof maratonDatosPintar === 'function') maratonDatosPintar(); }
      }
      // la imagen horizontal de la serie y lo que llevas visto (de la misma consulta, ya guardada, que usa el siguiente episodio)
      async function fondoSerie(it, i){
        try{
          const d = await _tmdbCacheado(`/tv/${it.tmdb_id}&language=es-ES`);
          const caja = document.getElementById(`sv-serie-img-${i}`); if(!caja || !d) return;
          if(d.backdrop_path){
            const im = caja.querySelector('img') || caja.insertBefore(document.createElement('img'), caja.firstChild);
            im.className = ''; im.alt = ''; im.loading = 'lazy'; im.src = IMG(d.backdrop_path, 'w500');
          }
          const q = typeof _loQueQueda === 'function' ? _loQueQueda(d, it.episodios_vistos) : null;
          const total = d.number_of_episodes || 0;
          if(q && total){
            const pct = Math.min(100, Math.max(2, (total - q.eps - q.pendientes) / total * 100));
            const b = document.getElementById(`sv-serie-barra-${i}`); if(b){ b.firstChild.style.width = pct + '%'; b.hidden = false; }
          }
        }catch(e){}
      }
      async function fondoMaraton(mar){
        try{
          let ruta = null;
          if(mar.r){ const d = await _tmdbCacheado(`/${mar.r.tipo}/${mar.r.id}&language=es-ES`); ruta = d && d.backdrop_path; }
          if(!ruta && typeof _resolverImagenHeroEspecial === 'function') ruta = await _resolverImagenHeroEspecial(mar.e);
          const caja = document.getElementById('sv-mar-img'); if(!caja || !ruta) return;
          const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.src = IMG(ruta, 'w500');
          caja.insertBefore(im, caja.firstChild);
        }catch(e){}
      }
      function clicSeguir(e){
        const t = e.target;
        const q = t.closest('[data-quitar]'); if(q){ e.stopPropagation(); quitarSeguirViendo(q.dataset.quitar, e); return; }
        const pa = t.closest('[data-pausa]'); if(pa){ e.stopPropagation(); maratonPausar(pa.dataset.pausa); return; }
        const re = t.closest('[data-recorrido]'); if(re){ e.stopPropagation(); abrirEspecial(re.dataset.recorrido); return; }
        if(t.closest('.cv-visto')) return;   // el botón «Visto» del siguiente episodio va por su cuenta
        const c = t.closest('.sv-card'); if(!c) return;
        if(c.dataset.prog != null) abrirDesdeSeguirViendo(+c.dataset.prog);
        else if(c.dataset.mar) espVerSiguiente();
        else if(c.dataset.serie != null) abrirDetalleDesdeContinuar(+c.dataset.serie);
      }

      // ── Hoy en CineMood ──
      function visibles(pista){
        return [...pista.children].filter(el => el.innerHTML.trim() && getComputedStyle(el).display !== 'none' && el.offsetWidth > 0);
      }
      let pistaObs = null, puntosPend = 0;
      function contarHoy(){
        const sec = document.getElementById('hoy-cm'), pista = document.getElementById('hoy-cm-pista'), puntos = document.getElementById('hoy-cm-puntos');
        if(!sec || !pista) return;
        // display:none de la sección deja offsetWidth a 0: se mira el contenido, no el tamaño
        const hay = [...pista.children].filter(el => el.innerHTML.trim() && el.style.display !== 'none');
        sec.hidden = !hay.length;
        if(!hay.length) return;
        const vis = visibles(pista);
        puntos.hidden = vis.length < 2;
        puntos.innerHTML = vis.map((el, i) => `<button type="button" data-i="${i}" aria-label="Tarjeta ${i + 1} de ${vis.length}"></button>`).join('');
        marcarPunto();
      }
      function marcarPunto(){
        const pista = document.getElementById('hoy-cm-pista'), puntos = document.getElementById('hoy-cm-puntos'); if(!pista || !puntos) return;
        const vis = visibles(pista); if(!vis.length) return;
        // la tarjeta activa es la que tiene el borde izquierdo más cerca del inicio visible de la pista
        const ini = pista.getBoundingClientRect().left + parseFloat(getComputedStyle(pista).paddingLeft || 0);
        let act = 0, mejor = Infinity;
        vis.forEach((el, i) => { const d = Math.abs(el.getBoundingClientRect().left - ini); if(d < mejor){ mejor = d; act = i; } });
        if(pista.scrollLeft > 0 && pista.scrollLeft + pista.clientWidth >= pista.scrollWidth - 4) act = vis.length - 1;
        [...puntos.children].forEach((b, i) => b.setAttribute('aria-current', i === act ? 'true' : 'false'));
      }
      function montarHoy(){
        const pista = document.getElementById('hoy-cm-pista'), puntos = document.getElementById('hoy-cm-puntos'); if(!pista) return;
        pistaObs = new MutationObserver(() => { clearTimeout(puntosPend); puntosPend = setTimeout(contarHoy, 30); });
        pistaObs.observe(pista, {childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'hidden']});
        let marcaPend = 0;
        pista.addEventListener('scroll', () => { clearTimeout(marcaPend); marcaPend = setTimeout(marcarPunto, 40); }, {passive: true});
        puntos.addEventListener('click', e => {
          const b = e.target.closest('button[data-i]'); if(!b) return;
          const el = visibles(pista)[+b.dataset.i]; if(!el) return;
          const ini = pista.getBoundingClientRect().left + parseFloat(getComputedStyle(pista).paddingLeft || 0);
          pista.scrollTo({left: pista.scrollLeft + el.getBoundingClientRect().left - ini, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
        });
        window.addEventListener('resize', () => { clearTimeout(puntosPend); puntosPend = setTimeout(contarHoy, 60); });
        contarHoy();
      }

      function montar(){
        const fila = document.getElementById('seguir-viendo-scroll');
        if(fila){
          fila.addEventListener('click', clicSeguir);
          fila.addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('sv-card')){ e.preventDefault(); clicSeguir(e); } });
        }
        montarHoy();
        window._seguirPintar();   // por si alguna fuente llegó antes de cargar este archivo
      }
      if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
      window._hoyCmContar = contarHoy;
    })();
