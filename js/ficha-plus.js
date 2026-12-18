// CineMood · Ficha: ventanas en pila, «Antes de verla», historial de visionados, revisión de series,
// estados de episodio (mapa y lista), antiespóiler, menú por episodio y razones en «También te puede gustar».
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    // ══ HOJAS EN PILA: solo una abierta a la vez; Escape cierra la de arriba y lo de detrás no recibe el foco ══
    const _hojas = [];
    function _hojaAbierta(id, cerrar){
      // abrir una cierra las demás (sin animación): nunca quedan dos superpuestas
      _hojas.filter(x=>x.id!==id).slice().reverse().forEach(x=>{ try{ x.cerrar(); }catch(e){} });
      const i = _hojas.findIndex(x=>x.id===id); if(i>=0) _hojas.splice(i,1);
      _hojas.push({id, cerrar});
      _hojaInert();
    }
    function _hojaCerrada(id){
      const i = _hojas.findIndex(x=>x.id===id); if(i>=0) _hojas.splice(i,1);
      _hojaInert();
    }
    function _hojaInert(){
      const activa = document.querySelector('.pantalla.activa');
      document.querySelectorAll('.pantalla[data-hoja-inert]').forEach(p=>{ if(p!==activa || !_hojas.length){ p.inert = false; p.removeAttribute('data-hoja-inert'); } });
      if(activa && _hojas.length){ activa.inert = true; activa.setAttribute('data-hoja-inert',''); }
    }
    window.addEventListener('keydown', e=>{
      if(e.key!=='Escape' || !_hojas.length) return;
      if(document.querySelector('.cm-dlg-fondo')) return;   // una ventana de confirmación encima manda ella
      e.preventDefault(); e.stopImmediatePropagation();
      _hojas[_hojas.length-1].cerrar();
    }, true);

    // ══ ANTES DE VERLA: saga, escena poscréditos y a qué hora acaba (lo importante primero) ══
    function _icoAntes(t){
      const p = {saga:'<path d="M4 6h16M4 12h16M4 18h10"/>', ok:'<path d="M5 12l5 5L19 7"/>', aviso:'<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>'}[t] || '';
      return `<svg class="d-antes-ico" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
    }
    function _antesReiniciar(){
      const s = document.getElementById('d-antes-saga'); if(s){ s.hidden = true; s.innerHTML = ''; }
      _antesVis();
    }
    function _antesVis(){
      const box = document.getElementById('d-antes'); if(!box) return;
      const l = box.querySelector('.d-antes-l');
      const hay = [...l.children].some(x=>!x.hidden && x.style.display!=='none' && x.textContent.trim());
      box.hidden = !hay;
      // el aviso de que te faltan anteriores, arriba del todo
      const saga = document.getElementById('d-antes-saga');
      if(saga && saga.classList.contains('aviso') && l.firstElementChild!==saga) l.prepend(saga);
    }
    (function(){
      const l = document.querySelector('#d-antes .d-antes-l'); if(!l) return;
      new MutationObserver(()=>_antesVis()).observe(l, {attributes:true, attributeFilter:['hidden','style'], subtree:true, childList:true});
    })();

    // ══ DISPONIBILIDAD: manda España. La fecha de EE. UU. solo se cita si en España aún no hay nada ══
    function _estrenoCasa(){
      const el = document.getElementById('d-estreno-casa'), pv = window._provES; if(!el || !pv || pv.p!==peliculaActual) return;
      const es = pv.es || {}, inc = [...(es.flatrate||[]), ...(es.free||[]), ...(es.ads||[])];
      const nombres = [...new Set(inc.map(x=>x.provider_name))].slice(0,2);
      if(nombres.length) el.innerHTML = `Ya en España en <b>${nombres.map(_escHtml).join(' y ')}</b>`;
      else if((es.rent||[]).length || (es.buy||[]).length) el.innerHTML = `Ya en España: <b>${(es.rent||[]).length && (es.buy||[]).length ? 'alquiler y compra' : (es.rent||[]).length ? 'alquiler' : 'compra'} digital</b>`;
    }

    // ══ «PARA TI»: una frase corta bajo la nota, con tus propias notas como prueba (al tocarla, la explicación entera) ══
    function _npaFraseCorta(filas, nota){
      const el = document.getElementById('d-prevista-por'); if(!el) return;
      const y = xs => xs.length<2 ? xs.join('') : xs.slice(0,-1).join(', ')+' y '+xs[xs.length-1];
      const sube = filas.filter(x=>x.a>0).sort((a,b)=>b.a-a.a);
      const conTitulos = sube.find(x=>x.ts && x.ts.length);
      let frase = '', conEnlaces = false;
      if(conTitulos && nota >= 6.5){
        const ts = conTitulos.ts, max = Math.max(...ts.map(x=>x.n));
        // cada título es un enlace a su ficha; el resto de la frase abre la explicación
        window._npaFraseTs = ts; conEnlaces = ts.some(x=>x.id);
        frase = `Porque ${max>=9 ? (ts.length>1?'te encantaron':'te encantó') : (ts.length>1?'te gustaron':'te gustó')} ${y(ts.map((x,i)=>x.id ? `<button type="button" class="npa-frase-ir" onclick="event.stopPropagation();_npaIrTitulo(${i})">${_escHtml(x.t)}</button>` : `<b>${_escHtml(x.t)}</b>`))}`;
      } else if(sube.length) frase = _escHtml(sube[0].n);
      else { const baja = filas.filter(x=>x.a<0).sort((a,b)=>a.a-b.a)[0]; if(baja) frase = _escHtml(baja.n); }
      if(!frase){ el.style.display = 'none'; el.innerHTML = ''; return; }
      el.className = 'nota-prevista-por npa-frase';
      el.innerHTML = conEnlaces
        ? `<div class="npa-frase-b" onclick="alternarPorQuePrevista()"><span class="npa-frase-t">${frase}</span><button type="button" class="npa-frase-mas" onclick="event.stopPropagation();alternarPorQuePrevista()" aria-label="Por qué esta nota">›</button></div>`
        : `<button type="button" class="npa-frase-b" onclick="alternarPorQuePrevista()"><span class="npa-frase-t">${frase}</span><span class="npa-frase-mas" aria-hidden="true">›</span></button>`;
      el.style.display = 'block';
    }
    function _npaIrTitulo(i){
      const x = (window._npaFraseTs||[])[i]; if(!x || !x.id) return;
      abrirDetalle({id:x.id, _tipo:x.tipo, title:x.t});
    }

    // ══ HISTORIAL (columna mi_biblioteca.historial, supabase/historial.sql). Sin la columna, todo esto se queda oculto ══
    //   v: [{f:'AAAA-MM-DD', n:nota}] cada vez que la terminaste · rev: revisión en curso de una serie · salt: episodios saltados
    let _histOk = null;
    async function _histDisponible(){
      if(_histOk!==null) return _histOk;
      if(!sesionActual) return false;
      try{ const {error} = await sb.from('mi_biblioteca').select('historial').limit(1); _histOk = !error; }catch(e){ _histOk = false; }
      return _histOk;
    }
    const _hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
    function _histNorm(h){
      h = h && typeof h==='object' ? h : {};
      return {v: Array.isArray(h.v) ? h.v.filter(x=>x && typeof x==='object') : [], rev: h.rev && typeof h.rev==='object' ? {f:h.rev.f||null, eps:h.rev.eps||{}} : null, salt: h.salt && typeof h.salt==='object' ? h.salt : {}};
    }
    const _histCopia = () => JSON.parse(JSON.stringify(window._histFicha || _histNorm(null)));
    // la fila de la ficha abierta se guarda al leerla (para el historial y la revisión)
    { const orig = obtenerFilaBiblioteca;
      obtenerFilaBiblioteca = async function(tmdbId, tipo){
        const fila = await orig(tmdbId, tipo);
        if(peliculaActual && peliculaActual.id==tmdbId && peliculaActual._tipo===tipo){
          window._filaFicha = {p: peliculaActual, fila};
          if(fila && 'historial' in fila) _histOk = true;
        }
        return fila;
      };
    }
    function _histDeFicha(){ const f = window._filaFicha; return f && f.p===peliculaActual ? _histNorm(f.fila && f.fila.historial) : _histNorm(null); }
    { const orig = cargarEstadoBiblioteca;
      cargarEstadoBiblioteca = async function(){
        const p = peliculaActual;
        await orig.apply(this, arguments);
        if(!p || peliculaActual!==p) return;
        window._histFicha = _histDeFicha();
        const f = window._filaFicha, fila = f && f.p===p ? f.fila : null;
        window._epsPrimera = fila?.episodios_vistos || {};
        if(p._tipo==='tv' && window._histFicha.rev){   // revisión en curso: lo que se marca es de la revisión
          window.episodiosVistosGuardado = window._histFicha.rev.eps || {};
          _serieRepintar();
        }
        _historialPintar();
      };
    }
    function _serieRepintar(){
      renderProgresoTemporadas();
      (window.temporadasSeriesActual||[]).forEach(se=>{ actualizarContadorTemporadaUI(se.season_number); if(window.episodiosCache?.[se.season_number]) renderEpisodiosDeTemporada(se.season_number); });
      if(window._calorTemps) _pintarCalor(window._calorTemps);
      _tempHerrPintar();
    }
    function _revCompleta(eps){
      const d = window.serieDetalleActual; if(!d) return false;
      const q = _loQueQueda(d, eps); const visto = Object.values(eps||{}).reduce((t,a)=>t+(Array.isArray(a)?a.length:0),0);
      return q && visto>0 && q.eps===0;
    }
    { const orig = upsertBiblioteca;
      upsertBiblioteca = async function(patch, deshacer){
        const p = peliculaActual;
        if(!p || !sesionActual || !(await _histDisponible())) return orig(patch, deshacer);
        patch = {...patch};
        const h = _histCopia(), hoy = _hoyISO();
        const antesVisto = !!document.getElementById('btn-visto')?.classList.contains('active');
        let tocado = false, finRev = false;
        if(h.rev && 'episodios_vistos' in patch){
          h.rev.eps = patch.episodios_vistos; delete patch.episodios_vistos;
          if(antesVisto) delete patch.visto;   // la serie ya estaba vista: la revisión no toca eso
          if(_revCompleta(h.rev.eps)){ h.v.push({f:hoy, n: _notaActual()}); h.rev = null; finRev = true; }
          tocado = true;
        }
        if(patch.visto===true && !antesVisto){ h.v.push({f:hoy, n: patch.puntuacion ?? null}); tocado = true; }
        else if('puntuacion' in patch && patch.puntuacion!=null){
          if(h.v.length) h.v[h.v.length-1].n = patch.puntuacion; else h.v.push({f:null, n:patch.puntuacion});
          tocado = true;
        }
        if(patch.visto===false && antesVisto){ const u = h.v[h.v.length-1]; if(u && u.f===hoy){ h.v.pop(); tocado = true; } }
        if(tocado){ patch.historial = h; window._histFicha = h; }
        if(finRev){ window.episodiosVistosGuardado = window._epsPrimera || {}; }
        await orig(patch, deshacer);
        if(finRev && peliculaActual===p){ _celebrar(`¡Revisión de ${p.title} terminada!`, true); _serieRepintar(); }
        if(peliculaActual===p) _historialPintar();
      };
    }
    function _notaActual(){ const b = document.querySelector('#d-puntuacion-row .d-punto.active'); return b ? Number(b.textContent) : null; }
    async function _histGuardar(h){
      const p = peliculaActual; if(!p || !sesionActual) return false;
      const {error} = await sb.from('mi_biblioteca').upsert({user_id: sesionActual.user.id, perfil_id: perfilActivo, tmdb_id: p.id, tipo: p._tipo,
        titulo: p.title, poster_path: p.poster_path, anio: p.release_date ? p.release_date.substring(0,4) : '', historial: h}, {onConflict:'perfil_id,tmdb_id,tipo'});
      if(error){ _aviso('No se ha podido guardar el cambio.', true); return false; }
      window._histFicha = h;
      if(window._filaFicha && window._filaFicha.p===p && window._filaFicha.fila) window._filaFicha.fila.historial = h;
      return true;
    }
    const _ORD = ['Primera','Segunda','Tercera','Cuarta','Quinta','Sexta','Séptima','Octava','Novena','Décima'];
    const _fechaHist = f => f ? new Date(f+'T12:00:00').toLocaleDateString('es-ES',{day:'2-digit',month:'2-digit',year:'numeric'}) : 'Sin fecha';
    function _historialPintar(){
      const box = document.getElementById('d-historial'), p = peliculaActual; if(!box) return;
      const visto = !!document.getElementById('btn-visto')?.classList.contains('active');
      if(!p || !sesionActual || !_histOk){ box.hidden = true; box.innerHTML = ''; return; }
      const h = window._histFicha || _histNorm(null);
      let v = h.v.slice();
      if(!v.length && visto) v = [{f:null, n:_notaActual()}];   // vista antes de que hubiera historial
      if(!v.length && !h.rev){ box.hidden = true; box.innerHTML = ''; return; }
      const filas = v.map((x,i)=>`<button type="button" class="hist-f" onclick="historialQuitar(${i})" aria-label="${_escHtml(_ORD[i]||`${i+1}.ª`)} vez, ${_fechaHist(x.f)}: quitar">
          <span class="hist-fecha">${_fechaHist(x.f)}</span><span class="hist-act">${i===v.length-1 && v.length>2 ? 'Última' : (_ORD[i]||`${i+1}.ª`)} vez${x.n!=null ? ` · <b>${x.n}/10</b>` : ''}</span></button>`).join('');
      let rev = '';
      if(h.rev){
        const n = Object.values(h.rev.eps||{}).reduce((t,a)=>t+(Array.isArray(a)?a.length:0),0);
        const tot = (window.temporadasSeriesActual||[]).reduce((t,s)=>t+(s.episode_count||0),0);
        rev = `<div class="hist-f hist-rev"><span class="hist-fecha">${_fechaHist(h.rev.f)}</span><span class="hist-act">Volviendo a verla${tot ? ` · <b>${n} de ${tot}</b>` : ''}</span></div>`;
      }
      const acc = p._tipo==='movie'
        ? (visto ? '<button type="button" class="hist-b" onclick="historialOtraVez()">＋ La he vuelto a ver</button>' : '')
        : h.rev ? '<button type="button" class="hist-b" onclick="revisionDejar()">Dejar la revisión</button>'
        : visto ? '<button type="button" class="hist-b" onclick="revisionEmpezar()">↻ Volver a verla</button>' : '';
      box.innerHTML = `<div class="detalle-box-label">Tu historial</div><div class="hist-lista">${filas}${rev}</div>${acc}`;
      box.hidden = false;
    }
    async function historialOtraVez(){
      const h = _histCopia(); if(!h.v.length && document.getElementById('btn-visto')?.classList.contains('active')) h.v.push({f:null, n:_notaActual()});
      h.v.push({f:_hoyISO(), n:null});
      if(await _histGuardar(h)){ _historialPintar(); _aviso('Apuntada otra vez · ponle nota abajo si ha cambiado'); }
    }
    async function historialQuitar(i){
      const h = _histCopia(); if(!h.v[i]) return;
      if(!(await _confirmar(`¿Quitar la vez del ${_fechaHist(h.v[i].f)} de tu historial?`, {aceptar:'Quitar', cancelar:'Cancelar'}))) return;
      h.v.splice(i,1);
      if(await _histGuardar(h)) _historialPintar();
    }

    // ══ VOLVIENDO A VERLA (series): segundo progreso, la primera vez y tus notas se quedan como estaban ══
    async function revisionEmpezar(){
      if(!sesionActual || !peliculaActual) return;
      const h = _histCopia(); if(!h.v.length) h.v.push({f:null, n:_notaActual()});
      h.rev = {f:_hoyISO(), eps:{}};
      if(!(await _histGuardar(h))) return;
      window._epsPrimera = window.episodiosVistosGuardado || {};
      window.episodiosVistosGuardado = {};
      _serieRepintar(); _historialPintar();
      _aviso('Volviendo a verla: tu primera vez queda guardada');
    }
    async function revisionDejar(){
      const h = _histCopia(); if(!h.rev) return;
      if(!(await _confirmar('¿Dejar la revisión? Se borra solo el progreso de esta vez.', {aceptar:'Dejarla', cancelar:'Seguir'}))) return;
      h.rev = null;
      if(!(await _histGuardar(h))) return;
      window.episodiosVistosGuardado = window._epsPrimera || {};
      _serieRepintar(); _historialPintar();
    }
    // la cabecera de «Tu progreso» dice si es la revisión
    { const orig = renderProgresoTemporadas;
      renderProgresoTemporadas = function(){
        orig.apply(this, arguments);
        const h = window._histFicha, c = document.getElementById('d-progreso-temporadas');
        if(c && h && h.rev && peliculaActual && peliculaActual._tipo==='tv' && c.innerHTML) c.insertAdjacentHTML('afterbegin', `<div class="rev-cab">↻ Volviendo a verla · desde el ${_fechaHist(h.rev.f)}</div>`);
        _tempHerrPintar();
      };
    }

    // ══ ESTADO DE CADA EPISODIO: visto, a medias, siguiente, pendiente, sin emitir o saltado ══
    async function _epProgCargar(p){
      window._epProg = {p, m:{}};
      if(!sesionActual || !p || (typeof _progSinTabla!=='undefined' && _progSinTabla)) return;
      try{
        const {data, error} = await sb.from('mi_progreso').select('clave,temporada,episodio,pos_seg,dur_seg').eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).eq('tmdb_id', p.id).eq('tipo','tv');
        if(error || peliculaActual!==p) return;
        const m = {}; (data||[]).forEach(r=>{ if(r.temporada && r.episodio) m[`${r.temporada}-${r.episodio}`] = r; });
        window._epProg = {p, m};
        if(Object.keys(m).length) _serieRepintar();
      }catch(e){}
    }
    function _epProgDe(s, e){ const x = window._epProg; return x && x.p===peliculaActual ? x.m[`${s}-${e}`] : null; }
    function _epSaltado(s, e){ const h = window._histFicha; return !!(h && h.salt && (h.salt[s]||[]).includes(e)); }
    function _epEmitido(s, ep){
      const hoy = new Date().toISOString().slice(0,10);
      if(ep && ep.air_date) return ep.air_date <= hoy;
      const u = (window.serieDetalleActual||{}).last_episode_to_air, e = ep ? ep.episode_number : 0;
      return !!u && (s < u.season_number || (s===u.season_number && e <= u.episode_number));
    }
    function _epSiguiente(){
      const g = window.episodiosVistosGuardado || {}, temps = (window.temporadasSeriesActual||[]).filter(t=>t.season_number>0).sort((a,b)=>a.season_number-b.season_number);
      let ult = null;
      temps.forEach(t=>(g[t.season_number]||[]).forEach(e=>{ if(!ult || t.season_number>ult.s || (t.season_number===ult.s && e>ult.e)) ult = {s:t.season_number, e}; }));
      if(!ult) return null;
      const u = (window.serieDetalleActual||{}).last_episode_to_air;
      for(const t of temps){
        if(t.season_number < ult.s) continue;
        for(let e = t.season_number===ult.s ? ult.e+1 : 1; e <= (t.episode_count||0); e++){
          if((g[t.season_number]||[]).includes(e) || _epSaltado(t.season_number, e)) continue;
          if(u && (t.season_number > u.season_number || (t.season_number===u.season_number && e > u.episode_number))) return null;
          return {s:t.season_number, e};
        }
      }
      return null;
    }
    function _epEstado(s, ep){
      const e = ep.episode_number;
      if(((window.episodiosVistosGuardado||{})[s]||[]).includes(e)) return {k:'visto'};
      if(!_epEmitido(s, ep)) return {k:'sinemitir'};
      if(_epSaltado(s, e)) return {k:'saltado'};
      const pr = _epProgDe(s, e);
      if(pr && pr.pos_seg > 5 && pr.dur_seg > 0 && pr.pos_seg < pr.dur_seg - 60) return {k:'medias', pct: Math.max(1, Math.min(99, Math.round(pr.pos_seg/pr.dur_seg*100)))};
      const sig = _epSiguiente();
      if(sig && sig.s===s && sig.e===e) return {k:'siguiente'};
      return {k:'pendiente'};
    }
    function _calorModo(v){
      if(v){ try{ localStorage.setItem('cm:mapaModo', v); }catch(e){} if(window._calorTemps) _pintarCalor(window._calorTemps); return v; }
      let g = null; try{ g = localStorage.getItem('cm:mapaModo'); }catch(e){}
      return g==='notas' || g==='progreso' ? g : (_serieEmpezada() ? 'progreso' : 'notas');
    }
    function _serieEmpezada(){ return !!sesionActual && (Object.values(window.episodiosVistosGuardado||{}).some(a=>Array.isArray(a) && a.length) || !!(window._histFicha && window._histFicha.rev)); }

    // ══ ANTIESPÓILER: en lo que no has visto, título, imagen, sinopsis e invitados tapados hasta que los toques ══
    function _spoilerOn(){ try{ return localStorage.getItem('cm:antispoiler')!=='0'; }catch(e){ return true; } }
    function _spoilerOculta(s, k){ return _spoilerOn() && _serieEmpezada() && k!=='visto' && k!=='saltado'; }
    function _spoilerVer(b){ const t = document.createElement('span'); t.className = 'spoiler-visto'; t.textContent = b.textContent; b.replaceWith(t); }
    function alternarAntispoiler(){
      try{ localStorage.setItem('cm:antispoiler', _spoilerOn() ? '0' : '1'); }catch(e){}
      _serieRepintar();
      if(typeof _pintarMejorEpisodio==='function' && window.temporadasSeriesActual && window.tvIdActual) _pintarMejorEpisodio(window.tvIdActual, window.temporadasSeriesActual, peliculaActual);
    }
    function _tempHerrPintar(){
      const el = document.getElementById('d-temp-herr'); if(!el) return;
      if(!peliculaActual || peliculaActual._tipo!=='tv' || !_serieEmpezada()){ el.innerHTML = ''; return; }
      const on = _spoilerOn();
      el.innerHTML = `<button type="button" class="noche-chip${on?' activo':''}" aria-pressed="${on}" onclick="alternarAntispoiler()"><svg viewBox="0 0 24 24" aria-hidden="true">${on ? '<path d="M3 3l18 18"/><path d="M10.6 6.1A9.9 9.9 0 0 1 12 6c5 0 9 6 9 6a17 17 0 0 1-3.2 3.7M6.4 7.6A17 17 0 0 0 3 12s4 6 9 6a9 9 0 0 0 4-.9"/>' : '<path d="M3 12s4-6 9-6 9 6 9 6-4 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.5"/>'}</svg>Antiespóiler</button>`;
    }

    // ══ MENÚ DE CADA EPISODIO («⋯», toque largo o clic derecho; también desde el mapa) ══
    async function abrirMenuEpisodio(s, e, desdeMapa){
      const ep = _epBuscar(s, e) || {episode_number:e}, est = _epEstado(s, ep), oculto = _spoilerOculta(s, est.k);
      const visto = est.k==='visto', pr = _epProgDe(s, e), aMedias = est.k==='medias';
      const tapa = (html, cls) => oculto ? `<button type="button" class="spoiler ${cls||''}" aria-label="Oculto para no destripar: mostrar" onclick="_spoilerVer(this)"><span aria-hidden="true">${html}</span></button>` : html;
      const nota = _notaFiable(ep) ? `<span class="ept-nota" style="--c:${_calorColor(ep.vote_average)}">★ ${_dec1(ep.vote_average)}</span>` : '';
      let fecha = ''; if(ep.air_date){ try{ fecha = new Date(ep.air_date+'T12:00').toLocaleDateString('es-ES', {day:'numeric', month:'short', year:'numeric'}); }catch(err){} }
      const meta = [nota, ep.runtime ? `${ep.runtime} min` : '', fecha].filter(Boolean).join('<i>·</i>');
      const invitados = (ep.guest_stars||[]).slice(0,6).map(g=>g.name).filter(Boolean);
      const opcion = (txt, fn, cls) => `<button type="button" class="d-hoja-fila epm-f${cls?' '+cls:''}" onclick="_fhCerrar('ept-hoja');${fn}">${txt}</button>`;
      const ops = [];
      if(sesionActual && est.k!=='sinemitir'){
        ops.push(visto ? opcion('Marcar como no visto', `toggleEpisodioVisto(${s},${e},true)`) : opcion('Marcar como visto', `toggleEpisodioVisto(${s},${e},true)`));
        ops.push(opcion('Marcar hasta aquí', `episodioHastaAqui(${s},${e})`));
        if(!visto) ops.push(opcion(est.k==='saltado' ? 'Quitar el salto' : 'Saltar episodio', `episodioSaltar(${s},${e})`));
        if(aMedias) ops.push(opcion(`Reanudar desde el minuto ${Math.floor(pr.pos_seg/60)}`, `abrirFuentesEpisodio(${s},${e})`, 'principal'));
        ops.push(opcion(aMedias ? 'Empezar desde el principio' : 'Ver', aMedias ? `episodioDesdeCero(${s},${e})` : `abrirFuentesEpisodio(${s},${e})`));
        if(pr) ops.push(opcion('Corregir el episodio de esta reproducción', `episodioCorregir(${s},${e})`));
      }
      if(desdeMapa) ops.push(opcion('Ir al capítulo', `calorIr(${s},${e})`));
      _fhAbrir('ept-hoja', `
        ${ep.still_path ? `<div class="ept-img${oculto?' tapada':''}"><img src="https://image.tmdb.org/t/p/w500${ep.still_path}" alt="">${oculto ? '<button type="button" class="ept-img-ver" onclick="this.parentElement.classList.remove(\'tapada\');this.remove()">Mostrar imagen</button>' : ''}</div>` : ''}
        <div class="ept-te">T${s} · E${e}</div>
        <div class="ept-tit">${tapa(_escHtml(ep.name || `Episodio ${e}`))}</div>
        ${meta ? `<div class="ept-meta">${meta}</div>` : ''}
        ${ep.overview ? `<div class="ept-sin">${tapa(_escHtml(ep.overview), 'bloque')}</div>` : ''}
        ${invitados.length ? `<div class="ept-inv"><span>Invitados</span> ${tapa(_escHtml(invitados.join(', ')))}</div>` : ''}
        <div class="epm-lista">${ops.join('')}</div>`, 'ept-hoja');
    }
    // con el clic derecho o el toque largo sobre la fila del episodio, el mismo menú
    (function(){
      let tm = null, x0 = 0, y0 = 0;
      const cancelar = ()=>{ clearTimeout(tm); tm = null; };
      document.addEventListener('contextmenu', ev=>{
        const r = ev.target.closest && ev.target.closest('#d-temporadas .episodio-row[data-e]'); if(!r || !sesionActual) return;
        ev.preventDefault(); abrirMenuEpisodio(+r.dataset.s, +r.dataset.e);
      });
      document.addEventListener('pointerdown', ev=>{
        const r = ev.target.closest && ev.target.closest('#d-temporadas .episodio-row[data-e]'); if(!r || ev.pointerType==='mouse' || !sesionActual) return;
        x0 = ev.clientX; y0 = ev.clientY; cancelar();
        tm = setTimeout(()=>{ tm = null; if(navigator.vibrate) navigator.vibrate(15);
          // que el clic que llega al soltar no marque el episodio
          const parar = e2=>{ e2.stopPropagation(); e2.preventDefault(); }; r.addEventListener('click', parar, {capture:true, once:true}); setTimeout(()=>r.removeEventListener('click', parar, {capture:true}), 800);
          abrirMenuEpisodio(+r.dataset.s, +r.dataset.e); }, 500);
      }, {passive:true});
      document.addEventListener('pointermove', ev=>{ if(tm && Math.hypot(ev.clientX-x0, ev.clientY-y0)>10) cancelar(); }, {passive:true});
      ['pointerup','pointercancel'].forEach(n=>document.addEventListener(n, cancelar, {passive:true}));
    })();
    async function episodioHastaAqui(s, e){
      if(!sesionActual){ mostrarCuenta(); return; }
      const g = {...(window.episodiosVistosGuardado||{})};
      (window.temporadasSeriesActual||[]).filter(t=>t.season_number>0).forEach(t=>{
        if(t.season_number < s) g[t.season_number] = Array.from({length:t.episode_count||0},(_,i)=>i+1);
        else if(t.season_number===s) g[s] = [...new Set([...(g[s]||[]), ...Array.from({length:e},(_,i)=>i+1)])].sort((a,b)=>a-b);
      });
      window.episodiosVistosGuardado = g;
      _serieRepintar();
      await upsertBiblioteca(patchEpisodiosConVistoAuto(g));
    }
    async function episodioSaltar(s, e){
      if(!sesionActual || !(await _histDisponible())){ _aviso('Para saltar episodios falta activar el historial en la base de datos.', true); return; }
      const h = _histCopia(), l = new Set(h.salt[s]||[]);
      if(l.has(e)) l.delete(e); else l.add(e);
      if(l.size) h.salt[s] = [...l].sort((a,b)=>a-b); else delete h.salt[s];
      if(await _histGuardar(h)){ _serieRepintar(); setTimeout(_pintarBotonVer, 0); }
    }
    function episodioDesdeCero(s, e){
      const p = peliculaActual; if(!p) return;
      const ctx = {tipo:'tv', tmdbId: window.tvIdActual||p.id, titulo: p.title||p.name||'', desdeCero:true};
      _ctxSerie(ctx, s, e);
      abrirFuentes(ctx);
    }
    async function episodioCorregir(s, e){
      const pr = _epProgDe(s, e), p = peliculaActual; if(!pr || !p) return;
      const campo = document.createElement('input'); campo.className = 'auth-input'; campo.value = `T${s}E${e}`; campo.setAttribute('aria-label','Episodio correcto');
      const v = await _dialogo({titulo:'¿Qué episodio era?', texto:`Minuto ${Math.floor(pr.pos_seg/60)} guardado en T${s}·E${e}`, campo,
        botones:[{texto:'Cancelar', valor:null, cancelar:true}, {texto:'Corregir', principal:true, valor:()=>campo.value}]});
      if(!v) return;
      const m = String(v).toUpperCase().match(/T?\s*(\d+)\D+(\d+)/);
      if(!m){ _aviso('Escríbelo así: T2E5', true); return; }
      const ns = Number(m[1]), ne = Number(m[2]);
      if(ns===s && ne===e) return;
      const uid = sesionActual.user.id, clave = `tv-${pr.clave.split('-')[1]}-${ns}-${ne}`;
      const {error} = await sb.from('mi_progreso').upsert({user_id:uid, perfil_id:perfilActivo, clave, tmdb_id:p.id, tipo:'tv', temporada:ns, episodio:ne, titulo:p.title||'', poster:p.poster_path||'', pos_seg:pr.pos_seg, dur_seg:pr.dur_seg, actualizado:new Date().toISOString()}, {onConflict:'perfil_id,clave'});
      if(error){ _aviso('No se ha podido corregir.', true); return; }
      await sb.from('mi_progreso').delete().eq('user_id', uid).eq('perfil_id', perfilActivo).eq('clave', pr.clave);
      try{ localStorage.removeItem(_progKey({tipo:'tv', tmdbId:p.id, season:s, episode:e})); }catch(err){}
      _aviso(`Movido a T${ns}·E${ne}`);
      await _epProgCargar(p); _serieRepintar(); setTimeout(_pintarBotonVer, 0);
      if(typeof cargarSeguirViendo==='function') cargarSeguirViendo();
    }

    // ══ «TAMBIÉN TE PUEDE GUSTAR» CON SU PORQUÉ: director, reparto, tus dieces, humor o temas en común ══
    window._simRazon = new Map();
    { const orig = mostrarSimilares;
      mostrarSimilares = function(items, div){ orig(items, div); _simRazones(items, div); };
    }
    async function _simInfo(tipo, id){
      let info = _infoCompleta(tipo, id);
      if(!info || !info.v){ const pak = await _fetchDetalleYCreditos(tipo, id); info = _infoDesdePak(tipo, pak); if(info) _piGuardar(tipo, id, info); }
      return info;
    }
    const _simKws = async (tipo, id) => { try{ const d = await _tmdbCacheado(`/${tipo}/${id}/keywords`); return (d.keywords || d.results || []).filter(k=>!_TEMAS_FUERA.has(String(k.name||'').toLowerCase())); }catch(e){ return []; } };
    async function _simRazones(items, div){
      const p = peliculaActual; if(!p || !div || !items.length) return;
      const pintar = () => [...div.querySelectorAll(':scope > .similar-card')].forEach((c,i)=>{
        const x = items[i], r = x && window._simRazon.get(`${p._tipo}:${p.id}|${x._tipo}:${x.id}`);
        if(window.similaresActuales && window.similaresActuales[i] !== x) return;   // la fila se ha vuelto a pintar en otro orden
        if(!r || c.querySelector('.sim-razon')) return;
        c.querySelector('.similar-titulo')?.insertAdjacentHTML('afterend', `<div class="sim-razon">${_escHtml(r)}</div>`);
      });
      pintar();
      const faltan = items.slice(0,12).filter(x=>!window._simRazon.has(`${p._tipo}:${p.id}|${x._tipo}:${x.id}`)); if(!faltan.length) return;
      if(typeof _fichaTrasMostrar==='function') await _fichaTrasMostrar();
      if(peliculaActual!==p) return;
      const [base, kBase] = await Promise.all([_simInfo(p._tipo, p.id).catch(()=>null), _simKws(p._tipo, p.id)]);
      if(peliculaActual!==p || !base) return;
      const reparto = new Map((window.repartoActual||[]).map(a=>[a.id, a.name]));
      const kIds = new Map(kBase.map(k=>[k.id, k.name]));
      const m = window._modeloNota && window._modeloNota.uid===sesionActual?.user.id ? window._modeloNota : null;
      const tuyos = (m && m.muestras || []).filter(x=>Number(x.puntuacion)>=9 && x.info).sort((a,b)=>b.puntuacion-a.puntuacion);
      await _fetchEnLotes(faltan, async x=>{
        const k = `${p._tipo}:${p.id}|${x._tipo}:${x.id}`;
        try{
          const [info, kws] = await Promise.all([_simInfo(x._tipo, x.id), _simKws(x._tipo, x.id)]);
          if(peliculaActual!==p || !info) return;
          let r = '';
          const comunes = (info.a||[]).filter(a=>reparto.has(a.id));
          const tuyo = tuyos.find(t=>(t.info.d && info.d && t.info.d.id===info.d.id) || (t.info.s && info.s && t.info.s.id===info.s.id) || (t.info.a||[]).filter(a=>(info.a||[]).some(b=>b.id===a.id)).length>=2);
          const kc = kws.filter(kw=>kIds.has(kw.id));
          // con ADN, el tema más raro que comparten (no el primero de la lista)
          const adn = window._simAdnComparte && window._simAdnComparte.get(`${x._tipo}:${x.id}`);
          const tema = (adn ? adn.k.map(kw=>_TEMAS_ES[kw.n]) : kc.map(kw=>_TEMAS_ES[String(kw.name).toLowerCase()])).find(Boolean);
          const g = new Set(info.g||[]), gb = new Set(base.g||[]);
          if(base.d && info.d && base.d.id===info.d.id) r = x._tipo==='tv' && p._tipo==='tv' ? `Mismo creador · ${info.d.n}` : `Mismo director · ${info.d.n}`;
          else if(tuyo) r = `Como ${tuyo.titulo}, tu ${_notaFmt(Number(tuyo.puntuacion)).replace(',0','')}`;
          else if(comunes.length>=2) r = `Comparte ${comunes.length} actores`;
          else if(base.s && info.s && base.s.id===info.s.id) r = 'De la misma saga';
          else if(g.has(35) && gb.has(35) && kc.length) r = 'Mismo tipo de humor';
          else if(tema) r = `También sobre ${tema}`;
          else if(comunes.length===1) r = `Con ${comunes[0].n}`;
          else if(kc.length>=2) r = 'Temática parecida';
          window._simRazon.set(k, r);
        }catch(e){}
      }, 4);
      if(peliculaActual===p) pintar();
    }
