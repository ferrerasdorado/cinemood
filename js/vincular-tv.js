// CineMood · Vincular Android TV por QR (desde el móvil)
// (Se carga como script clásico: todo comparte el mismo ámbito global.)
//
// La tele enseña un QR con la dirección https://…/#tv=CODIGO. Al escanearlo se abre CineMood aquí:
// si has iniciado sesión, confirmas y la tele entra con tu cuenta (una sesión nueva, sin tocar la del móvil).
// También se puede escribir el código a mano desde «Tú».

    const TV_LOGIN_FN = SUPABASE_URL + '/functions/v1/tv-login';

    function _tvCodigoHash(){
      const m = (location.hash || '').match(/[#&]tv=([A-Za-z0-9]{6,12})\b/);
      return m ? m[1].toUpperCase() : null;
    }

    // Llama a la función tv-login con la sesión del móvil. Devuelve la respuesta o lanza un Error con la clave (e.clave)
    async function _tvFn(accion, extra){
      const { data } = await sb.auth.getSession();
      if(!data?.session?.access_token){ const e = new Error('Inicia sesión primero.'); e.clave = 'sin_sesion'; throw e; }
      const r = await fetch(TV_LOGIN_FN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + data.session.access_token },
        body: JSON.stringify({ accion, ...(extra || {}) })
      });
      const j = await r.json().catch(()=>({}));
      if(!r.ok || j.error){ const e = new Error(j.error || 'fallo'); e.clave = j.error || 'fallo'; throw e; }
      return j;
    }

    const _TV_MENSAJES = {
      codigo_desconocido: 'Ese código no existe o ya se ha usado. Mira el que aparece en la tele.',
      caducado: 'El código ha caducado. En la tele aparecerá uno nuevo: escanéalo otra vez.',
      ya_vinculado: 'Ese código ya se ha usado para vincular una tele. Si no ha entrado, pide otro en la tele.',
      sesion_invalida: 'Inicia sesión en CineMood y vuelve a intentarlo.',
      sin_sesion: 'Inicia sesión primero.',
      code: 'El código no es válido.'
    };
    function _tvMensaje(clave, porDefecto){ return _TV_MENSAJES[clave] || porDefecto || 'No se ha podido vincular. Inténtalo otra vez.'; }

    async function _tvVincular(code){
      try{ await _tvFn('vincular', { code }); }
      catch(e){ throw new Error(_tvMensaje(e.clave)); }
      _tvTelesRefrescar();
      return true;
    }

    async function confirmarVincularTv(code){
      if(!sesionActual){
        await _dialogo({ titulo: 'Vincular tu TV', texto: 'Primero inicia sesión en CineMood en este móvil. Cuando entres, vuelve a escanear el código de la tele.',
          botones: [{ texto: 'Entendido', valor: null, principal: true, cancelar: true }] });
        return;
      }
      const ok = await _dialogo({ titulo: 'Vincular tu TV',
        texto: `Vas a entrar en la tele con tu cuenta (${sesionActual.user.email}). Código ${code}. Hazlo solo si tienes la tele delante y en ella se ve este mismo código. Si te han mandado el enlace por mensaje, no la vincules: quien lo envió entraría con tu cuenta.`,
        botones: [{ texto: 'Ahora no', valor: false, cancelar: true }, { texto: 'Vincular esta TV', valor: true, principal: true }] });
      if(!ok) return;
      try{ await _tvVincular(code); _aviso('TV vinculada. En unos segundos entrará sola.'); }
      catch(e){ _aviso(e.message, true); }
    }

    // Al arrancar (y tras iniciar sesión) comprueba si se ha abierto la app con un código de TV
    function _tvComprobarHash(){
      const code = _tvCodigoHash();
      if(!code) return;
      if(!sesionActual){
        if(!window._tvAvisado){ window._tvAvisado = true; _aviso('Inicia sesión para vincular tu TV.'); }
        return;   // se conserva el #tv= para después de entrar
      }
      try{ history.replaceState(history.state, '', location.pathname + location.search); }catch(e){}
      confirmarVincularTv(code);
    }
    window.addEventListener('hashchange', _tvComprobarHash);

    // Entrada manual del código, desde «Tú»
    async function abrirVincularTv(){
      if(!sesionActual){ _aviso('Inicia sesión primero.', true); return; }
      const code = await _pedirTexto('Escribe el código que aparece en la tele (en «Entrar con el móvil»).',
        { titulo: 'Vincular una TV', aceptar: 'Vincular', placeholder: 'Ej. FYME352C' });
      if(!code) return;
      const c = code.trim().toUpperCase();
      if(!/^[A-Z0-9]{6,12}$/.test(c)){ _aviso('Ese código no es válido.', true); return; }
      try{ await _tvVincular(c); _aviso('TV vinculada. En unos segundos entrará sola.'); }
      catch(e){ _aviso(e.message, true); }
    }

    // ── Teles vinculadas (en «Tú» › «En la tele») ──────────────────────────────
    // Se cargan al abrir esa sección, no al arrancar. Cada tele es una sesión aparte: quitarla la cierra.
    let _tvTelesPidiendo = null;
    function _tvTelesCaja(){
      let caja = document.getElementById('tv-teles');
      if(caja) return caja;
      const sitio = document.querySelector('#tu-tele .tu-desp-c');
      if(!sitio) return null;
      caja = _fEl('div', { id: 'tv-teles', class: 'tv-teles', 'aria-live': 'polite' });
      sitio.appendChild(caja);
      return caja;
    }
    function _tvFecha(f){
      const d = new Date(f);
      if(isNaN(d)) return '';
      return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', ...(d.getFullYear()!==new Date().getFullYear() ? { year: 'numeric' } : {}) });
    }
    function _tvTelesPintar(caja, estado, teles){
      const cab = _fEl('div', { class: 'section-label tv-teles-cab', text: 'Teles vinculadas' });
      if(estado === 'cargando'){ caja.replaceChildren(cab, _fEl('p', { class: 'tv-teles-vacio', text: 'Cargando…' })); return; }
      if(estado === 'error'){
        caja.replaceChildren(cab, _fEl('p', { class: 'tv-teles-vacio' }, 'No se han podido cargar las teles. ',
          _fEl('button', { type: 'button', class: 'tv-teles-reintentar', onclick: ()=>_tvTelesCargar(true), text: 'Reintentar' })));
        return;
      }
      if(!teles.length){ caja.replaceChildren(cab, _fEl('p', { class: 'tv-teles-vacio', text: 'No hay ninguna tele vinculada' })); return; }
      caja.replaceChildren(cab, _fEl('ul', { class: 'tv-teles-lista' }, teles.map(t=>{
        const vinc = _tvFecha(t.creado_en);
        const uso = t.ultimo_uso && new Date(t.ultimo_uso) - new Date(t.creado_en) > 60000 ? _tvFecha(t.ultimo_uso) : '';
        return _fEl('li', { class: 'tv-tele' },
          _fEl('div', { class: 'tv-tele-txt' },
            _fEl('b', { text: t.nombre || 'Tele' }),
            _fEl('span', { text: (vinc ? 'Vinculada el ' + vinc : 'Vinculada') + (uso ? ' · Último uso: ' + uso : '') })),
          _fEl('button', { type: 'button', class: 'tv-tele-quitar', 'aria-label': 'Quitar ' + (t.nombre || 'Tele'), onclick: ()=>_tvQuitarTele(t), text: 'Quitar' }));
      })));
    }
    async function _tvTelesCargar(forzar){
      const caja = _tvTelesCaja();
      if(!caja) return;
      if(!sesionActual){ caja.hidden = true; return; }
      caja.hidden = false;
      if(_tvTelesPidiendo && !forzar) return _tvTelesPidiendo;
      if(!caja.childElementCount) _tvTelesPintar(caja, 'cargando');
      const p = _tvTelesPidiendo = (async ()=>{
        try{ const j = await _tvFn('listar'); if(_tvTelesPidiendo === p) _tvTelesPintar(caja, 'ok', Array.isArray(j.teles) ? j.teles : []); }
        catch(e){ if(_tvTelesPidiendo === p) _tvTelesPintar(caja, 'error'); }
        finally{ if(_tvTelesPidiendo === p) _tvTelesPidiendo = null; }
      })();
      return p;
    }
    // Tras vincular o quitar: solo si la sección está abierta (si no, se cargará al abrirla)
    function _tvTelesRefrescar(){
      const det = document.getElementById('tu-tele');
      if(det && det.open) _tvTelesCargar(true);
    }
    async function _tvQuitarTele(t){
      const nombre = t.nombre || 'Tele';
      const ok = await _dialogo({ titulo: 'Quitar esta tele',
        texto: `«${nombre}» dejará de tener acceso a tu cuenta. Puede seguir dentro hasta una hora; después tendrá que vincularse otra vez.`,
        botones: [{ texto: 'Cancelar', valor: false, cancelar: true }, { texto: 'Quitar', valor: true, principal: true, peligro: true }] });
      if(!ok) return;
      try{
        await _tvFn('quitar', { id: t.id });
        _aviso('Tele quitada. Saldrá de tu cuenta en menos de una hora.');
      }catch(e){
        if(e.clave === 'no_encontrada') _aviso('Esa tele ya no estaba vinculada.');
        else{ _aviso(_tvMensaje(e.clave, 'No se ha podido quitar la tele. Inténtalo otra vez.'), true); return; }
      }
      _tvTelesCargar(true);
    }
    // «toggle» no burbujea: se escucha en captura para no depender del orden de carga
    document.addEventListener('toggle', e=>{ if(e.target && e.target.id === 'tu-tele' && e.target.open) _tvTelesCargar(); }, true);
