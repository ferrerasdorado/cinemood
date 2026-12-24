    // ══ EXPERIENCIAS: lo que comparten el Mapa de sensaciones, el Calendario de la ficción y El cielo de tu cine ══
    (function(){
      'use strict';
      const esc = s => String(s==null?'':s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
      const haySesion = () => typeof sesionActual !== 'undefined' && !!sesionActual;
      const reduceMov = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      const norm = s => String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();

      // Título en España, póster y año de TMDB, guardados en el aparato para no repetir peticiones
      const INFO_LS = 'cm:xpInfo1';
      let mem = null, tGuardar = 0;
      const leer = () => { if(!mem){ try{ mem = JSON.parse(localStorage.getItem(INFO_LS) || '{}') || {}; }catch(e){ mem = {}; } } return mem; };
      function guardar(){
        clearTimeout(tGuardar);
        tGuardar = setTimeout(() => {
          try{ const m = leer(), ks = Object.keys(m); if(ks.length > 1500) ks.slice(0, ks.length - 1500).forEach(k => delete m[k]); localStorage.setItem(INFO_LS, JSON.stringify(m)); }catch(e){}
        }, 500);
      }
      const enCurso = new Map(), cola = []; let activas = 0;
      function siguiente(){
        while(activas < 6 && cola.length){
          const [tipo, id, ok] = cola.shift(); activas++;
          _tmdbJson(`/${tipo}/${id}&language=es-ES`).then(d => {
            const f = d.release_date || d.first_air_date || '';
            const v = {t: d.title || d.name || '', p: d.poster_path || '', b: d.backdrop_path || '', y: f ? +f.slice(0, 4) : null};
            leer()[tipo + ':' + id] = v; guardar(); ok(v);
          }, () => ok(null)).finally(() => { activas--; siguiente(); });
        }
      }
      function infoYa(tipo, id){ return leer()[tipo + ':' + id] || null; }
      function info(tipo, id){
        const k = tipo + ':' + id, v = leer()[k];
        if(v) return Promise.resolve(v);
        if(!haySesion() || typeof _tmdbJson !== 'function') return Promise.resolve(null);
        if(enCurso.has(k)) return enCurso.get(k);
        const pr = new Promise(ok => { cola.push([tipo, id, ok]); siguiente(); }).finally(() => enCurso.delete(k));
        enCurso.set(k, pr); return pr;
      }
      const poster = (ruta, tam) => ruta ? `https://image.tmdb.org/t/p/${tam || 'w185'}${ruta}` : '';
      const visto = (id, tipo) => !!(window.idsVistosSet && window.idsVistosSet.has(`${id}-${tipo}`));
      const oculto = (id, tipo) => typeof esOculta === 'function' && esOculta(id, tipo);
      function ficha(id, tipo, t, p, y){
        const f = y ? y + '-01-01' : '';
        abrirDetalle({id, _tipo: tipo, title: t, name: t, poster_path: p || '', release_date: f, first_air_date: f});
      }
      function atras(){ if(typeof _navEstado === 'function' && _navEstado().i > 0) history.back(); else irA('p-descubre', true); }
      // Las tarjetas de Inicio se pueden quitar, con «Deshacer»
      function quitarInicio(clave, el, repintar){
        try{ localStorage.setItem(clave, '1'); }catch(e){}
        if(el) el.innerHTML = '';
        if(typeof _avisoDeshacer === 'function') _avisoDeshacer('Quitada de Inicio. La tienes siempre en Descubre', () => { try{ localStorage.removeItem(clave); }catch(e){} repintar(); });
      }
      // Llama a fn cada vez que se entra en esa pantalla
      function alEntrar(idPantalla, fn){
        const el = document.getElementById(idPantalla); if(!el) return;
        const mirar = () => { if(el.classList.contains('activa')) fn(); };
        new MutationObserver(mirar).observe(el, {attributes: true, attributeFilter: ['class']});
        if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mirar); else mirar();
      }
      // «3 películas y 1 serie»
      function cuenta(nP, nS){
        const a = nP ? `${nP} ${nP === 1 ? 'película' : 'películas'}` : '', b = nS ? `${nS} ${nS === 1 ? 'serie' : 'series'}` : '';
        return a && b ? `${a} y ${b}` : (a || b);
      }
      // Géneros, director y saga de lo que has visto: lo que la app ya guardó en el aparato y, si falta, se pide (igual que los logros)
      async function infoVistos(lista, max){
        const out = new Map(), faltan = [];
        lista.forEach(v => { const i = typeof _leerInfoLogro === 'function' ? _leerInfoLogro(v.tipo, v.id) : null; if(i && i.g) out.set(v.tipo + ':' + v.id, i); else faltan.push(v); });
        if(faltan.length && max !== 0 && haySesion() && typeof _fetchDetalleYCreditos === 'function' && typeof _guardarInfoLogro === 'function'){
          const cola = faltan.slice(0, max == null ? 60 : max); let sig = 0;
          const obrero = async () => { while(sig < cola.length){ const v = cola[sig++]; try{ const i = _guardarInfoLogro(v.tipo, v.id, await _fetchDetalleYCreditos(v.tipo, v.id)); if(i) out.set(v.tipo + ':' + v.id, i); }catch(e){} } };
          await Promise.all(Array.from({length: Math.min(5, cola.length)}, obrero));
        }
        return out;
      }
      // Lo que has visto en este perfil, como lista {id, tipo}
      async function vistos(){
        if(!window.idsVistosSet && typeof refrescarIdsVistos === 'function'){ try{ await refrescarIdsVistos(); }catch(e){} }
        return [...(window.idsVistosSet || [])].map(k => { const i = k.lastIndexOf('-'); return {id: +k.slice(0, i), tipo: k.slice(i + 1)}; }).filter(v => v.id && (v.tipo === 'movie' || v.tipo === 'tv'));
      }
      const miles = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      window.XP = {esc, norm, haySesion, reduceMov, info, infoYa, poster, visto, oculto, ficha, atras, quitarInicio, alEntrar, cuenta, miles, infoVistos, vistos};
    })();
