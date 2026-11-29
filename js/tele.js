// CineMood · «Ver en la tele»
// (Se carga como script clásico: todo comparte el mismo ámbito global.)
//
// El móvil y la app de Android TV se encuentran en un canal en tiempo real de Supabase (Realtime),
// propio de tu cuenta. La tele avisa de que está encendida (presencia) y, mientras lo está, la ficha
// muestra «Ver en la tele»: al pulsarlo, la tele abre esa película o serie al momento.
// No hace falta ninguna tabla: los mensajes viajan por el canal y no se guardan.

    let _teleCanal = null, _teleUid = null, _teleConectada = false, _teleModelo = '';

    function _teleConectar(){
      if(!sesionActual || typeof sb==='undefined' || !sb.channel) return;
      if(_teleCanal && _teleUid===sesionActual.user.id) return;
      if(_teleCanal){ try{ sb.removeChannel(_teleCanal); }catch(e){} }
      _teleUid = sesionActual.user.id;
      _teleCanal = sb.channel('cinemood-tele-'+_teleUid, {config:{broadcast:{self:false}, presence:{key:'movil-'+Math.random().toString(36).slice(2,8)}}});
      _teleCanal
        .on('presence', {event:'sync'}, ()=>{
          const est = _teleCanal.presenceState(), tele = est.tele && est.tele[0];
          _teleConectada = !!tele; _teleModelo = (tele && tele.modelo) || '';
          _telePintar();
        })
        .on('broadcast', {event:'abierto'}, ({payload})=>{
          _aviso('📺 '+((payload && payload.titulo) ? `«${payload.titulo}» en la tele` : 'Enviado a la tele'));
          const b = document.getElementById('btn-tele'); if(b) b.classList.remove('enviando');
        })
        .subscribe();
    }

    function _telePintar(){
      const b = document.getElementById('btn-tele'); if(!b) return;
      const p = typeof peliculaActual!=='undefined' ? peliculaActual : null;
      b.hidden = !(_teleConectada && p && p.id);
      const sub = b.querySelector('.btn-tele-sub');
      if(sub) sub.textContent = 'CineMood TV conectada' + (_teleModelo ? ' · '+_teleModelo : '');
    }

    // Desde la ficha (película o serie). En series, si estás en un capítulo concreto, la tele va a esa temporada.
    // accion 'ver': la tele empieza a reproducir sola (con la mejor fuente; en series, por donde vas). 'ficha': solo la abre.
    async function verEnLaTele(accion){
      const p = peliculaActual; if(!p || !_teleCanal || !_teleConectada) return;
      const b = document.getElementById('btn-tele'); if(b) b.classList.add('enviando');
      const tipo = p._tipo==='tv' ? 'tv' : 'movie';
      const r = await _teleCanal.send({type:'broadcast', event:'abrir', payload:{tipo, id:p.id, titulo:p.title||p.name||'', accion: accion==='ficha' ? 'ficha' : 'ver'}});
      if(r!=='ok'){ if(b) b.classList.remove('enviando'); _aviso('No se pudo avisar a la tele. ¿Sigue abierta CineMood en ella?', true); return; }
      // Si la tele no confirma en 4 s, se quita el «enviando» igualmente
      setTimeout(()=>{ if(b) b.classList.remove('enviando'); }, 4000);
    }

    // Se conecta en cuanto hay sesión (y vuelve a intentarlo si cambia de cuenta)
    setInterval(()=>{ if(sesionActual && (!_teleCanal || _teleUid!==sesionActual.user.id)) _teleConectar(); }, 2500);
