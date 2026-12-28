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

    async function _tvVincular(code){
      const { data } = await sb.auth.getSession();
      if(!data?.session?.access_token) throw new Error('Inicia sesión primero.');
      const r = await fetch(TV_LOGIN_FN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + data.session.access_token },
        body: JSON.stringify({ accion: 'vincular', code })
      });
      const j = await r.json().catch(()=>({}));
      if(!r.ok || j.error){
        const msg = {
          codigo_desconocido: 'Ese código no existe o ya se ha usado. Mira el que aparece en la tele.',
          caducado: 'El código ha caducado. En la tele aparecerá uno nuevo: escanéalo otra vez.',
          sesion_invalida: 'Inicia sesión en CineMood y vuelve a intentarlo.',
          code: 'El código no es válido.'
        }[j.error] || 'No se ha podido vincular. Inténtalo otra vez.';
        throw new Error(msg);
      }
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
