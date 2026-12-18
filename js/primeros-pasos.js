// CineMood · Primeros pasos e instalación
//  · Perfil con menos de 5 notas: 8 carteles muy conocidos para puntuar y que «Para ti» acierte desde el primer día.
//  · Botón «Instalar CineMood» (Chrome/Android/escritorio) y pasos para iPhone/iPad.

    // Títulos conocidos y de gustos distintos (TMDB): se enseñan 8, sin los que ya tienes vistos
    const PP_TITULOS = [
      ['movie',238],['movie',597],['movie',862],['movie',27205],['tv',1396],['movie',313369],['movie',155],['tv',1668],
      ['movie',680],['movie',13],['movie',129],['tv',66732],['movie',496243],['movie',299534],['movie',694],['tv',1399],
      ['movie',120],['tv',71446],['movie',346698],['tv',100088],['movie',4935],['movie',11216],['tv',1398],['movie',122],
    ];
    const _ppClave = () => `cm:primerosPasos:${sesionActual.user.id}:${perfilActivo}`;
    let _pp = null, _ppMirado = '';

    async function _ppRevisar(){
      if(!sesionActual || !perfilActivo || document.body.classList.contains('modo-tv')) return;
      const k = `${sesionActual.user.id}:${perfilActivo}`; if(_ppMirado===k) return; _ppMirado = k;
      try{ if(localStorage.getItem(_ppClave())) return; }catch(e){ return; }
      const perfil = (typeof perfiles!=='undefined' && perfiles || []).find(p=>p.id===perfilActivo) || {};
      if(perfil.infantil || perfil.kids || /kids|niñ|infantil/i.test(perfil.nombre||'')) return;
      const { count, error } = await sb.from('mi_biblioteca').select('tmdb_id', {count:'exact', head:true})
        .eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).not('puntuacion', 'is', null);
      if(error || (count||0) >= 5) return;
      abrirPrimerosPasos();
    }

    async function abrirPrimerosPasos(){
      if(!sesionActual) return;
      const vistos = window.idsVistosSet || new Set();
      const l = PP_TITULOS.filter(([t,id])=>!vistos.has(`${id}-${t}`));
      _pp = {todos: l, desde: 0, notas: 0, datos: new Map()};
      let f = document.getElementById('pp-fondo');
      if(!f){
        f = document.createElement('div'); f.id = 'pp-fondo'; f.className = 'pp-fondo'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-labelledby', 'pp-tit');
        f.innerHTML = `<div class="pp-caja">
          <div class="pp-cab"><b id="pp-tit">Para empezar</b><span id="pp-n" class="pp-n"></span></div>
          <div class="pp-rejilla" id="pp-rejilla"></div>
          <div class="pp-pie">
            <button type="button" class="ml-secundario" onclick="ppMas()">Otras</button>
            <button type="button" class="ml-secundario" onclick="cerrarPrimerosPasos(true)">Ahora no</button>
            <button type="button" class="cta-btn pp-listo" onclick="cerrarPrimerosPasos(true)">Listo</button>
          </div></div>`;
        document.body.appendChild(f);
      }
      f.hidden = false; requestAnimationFrame(()=>f.classList.add('on'));
      if(typeof _hojaAbierta==='function') _hojaAbierta('pp-fondo', ()=>cerrarPrimerosPasos(true));
      _ppPintar();
    }
    function cerrarPrimerosPasos(recordar){
      const f = document.getElementById('pp-fondo'); if(!f || f.hidden) return;
      if(recordar && sesionActual){ try{ localStorage.setItem(_ppClave(), String(Date.now())); }catch(e){} }
      f.classList.remove('on'); setTimeout(()=>{ f.hidden = true; }, 200);
      if(typeof _hojaCerrada==='function') _hojaCerrada('pp-fondo');
      if(_pp && _pp.notas && typeof cargarParaTi==='function'){ window._modeloNota = null; window._modeloNotaVer = (window._modeloNotaVer||0) + 1; cargarParaTi(); }
    }
    function ppMas(){ if(!_pp) return; _pp.desde = (_pp.desde + 8) % Math.max(8, _pp.todos.length); _ppPintar(); }
    async function _ppPintar(){
      const rej = document.getElementById('pp-rejilla'); if(!rej || !_pp) return;
      const trozo = _pp.todos.slice(_pp.desde, _pp.desde+8);
      document.getElementById('pp-n').textContent = _pp.notas ? `${_pp.notas} ${_pp.notas===1?'nota':'notas'}` : '';
      rej.innerHTML = trozo.map(([t,id])=>`<div class="pp-c" data-pp="${t}-${id}"><button type="button" class="pp-img" onclick="ppElegir('${t}',${id})" aria-label="Puntuar"><span class="pp-ph"></span></button><div class="pp-t"></div><div class="pp-notas" hidden></div></div>`).join('');
      await _fetchEnLotes(trozo, async ([t,id])=>{
        let d = _pp.datos.get(`${t}-${id}`);
        if(!d){ try{ const x = await _tmdbCacheado(`/${t}/${id}&language=es-ES`); d = {id, tipo:t, t:x.title||x.name||'', poster:x.poster_path||'', f:x.release_date||x.first_air_date||''}; _pp.datos.set(`${t}-${id}`, d); }catch(e){ return; } }
        const c = rej.querySelector(`[data-pp="${t}-${id}"]`); if(!c) return;
        c.querySelector('.pp-img').innerHTML = d.poster ? `<img src="https://image.tmdb.org/t/p/w342${d.poster}" alt="">` : '';
        c.querySelector('.pp-img').setAttribute('aria-label', `Puntuar ${d.t}`);
        c.querySelector('.pp-t').textContent = d.t;
      }, 6);
    }
    function ppElegir(t, id){
      const c = document.querySelector(`#pp-rejilla [data-pp="${t}-${id}"]`); if(!c) return;
      const n = c.querySelector('.pp-notas'), abierta = !n.hidden;
      document.querySelectorAll('#pp-rejilla .pp-notas').forEach(x=>x.hidden = true);
      if(abierta) return;
      n.innerHTML = Array.from({length:10}, (_,k)=>`<button type="button" class="pq-nota" onclick="ppNota('${t}',${id},${k+1})">${k+1}</button>`).join('');
      n.hidden = false;
    }
    async function ppNota(t, id, nota){
      const d = _pp && _pp.datos.get(`${t}-${id}`); if(!d) return;
      const c = document.querySelector(`#pp-rejilla [data-pp="${t}-${id}"]`);
      if(c) c.querySelectorAll('.pq-nota').forEach(b=>b.disabled = true);
      const ok = await _lpGuardar(d, {visto:true, puntuacion:nota});
      if(!ok){ if(c) c.querySelectorAll('.pq-nota').forEach(b=>b.disabled = false); return; }
      _pp.notas++;
      document.getElementById('pp-n').textContent = `${_pp.notas} ${_pp.notas===1?'nota':'notas'}`;
      if(c){ c.classList.add('hecha'); c.querySelector('.pp-notas').hidden = true; c.querySelector('.pp-t').textContent = `${d.t} · ${nota}`; c.querySelector('.pp-img').disabled = true; }
    }

    // ── Instalar la app ─────────────────────────────────────────────────
    let _instalarEv = null;
    // _esIOS() y _instalada() vienen de cuenta.js (avisos en el iPhone); aquí también cuenta el iPad «de escritorio»
    const _instIOS = () => _esIOS() || (navigator.platform==='MacIntel' && navigator.maxTouchPoints > 1);
    function _instalarPintar(){
      const b = document.getElementById('tu-instalar'); if(!b) return;
      b.hidden = _instalada() || !(_instalarEv || _instIOS());
    }
    window.addEventListener('beforeinstallprompt', e=>{ e.preventDefault(); _instalarEv = e; _instalarPintar(); });
    window.addEventListener('appinstalled', ()=>{ _instalarEv = null; _instalarPintar(); });
    document.addEventListener('DOMContentLoaded', _instalarPintar);
    async function instalarApp(){
      if(_instalarEv){ const e = _instalarEv; _instalarEv = null; e.prompt(); try{ await e.userChoice; }catch(x){} _instalarPintar(); return; }
      if(_instIOS()) _dialogoInfo('Instalar CineMood', ['En Safari, toca Compartir', 'Elige «Añadir a pantalla de inicio»']);
    }
    function _dialogoInfo(titulo, pasos){
      let f = document.getElementById('inst-fondo'), m = document.getElementById('inst-hoja');
      if(!m){
        f = document.createElement('div'); f.id = 'inst-fondo'; f.className = 'lp-fondo'; f.onclick = ()=>{ f.classList.remove('on'); m.classList.remove('on'); };
        m = document.createElement('div'); m.id = 'inst-hoja'; m.className = 'lp-menu'; m.setAttribute('role', 'dialog');
        document.body.append(f, m);
      }
      m.innerHTML = `<div class="lp-t">${_escHtml(titulo)}</div><ol class="inst-pasos">${pasos.map(p=>`<li>${_escHtml(p)}</li>`).join('')}</ol><button type="button" class="lp-btn sec" onclick="document.getElementById('inst-fondo').click()">Cerrar</button>`;
      f.classList.add('on'); m.classList.add('on');
    }
