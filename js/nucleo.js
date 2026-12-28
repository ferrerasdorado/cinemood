// CineMood · Núcleo: configuración, Supabase, sesión y utilidades comunes
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    const TMDB_PROXY = 'https://qdkoksbclukpdvhgrucg.supabase.co/functions/v1/tmdb-proxy';
    const SUPABASE_URL = 'https://qdkoksbclukpdvhgrucg.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_mEC3C3ZxRmSk8EKSm0HTSw_73a4bOMt';
    let sesionActual = null;
    // Si la memoria del navegador (localStorage, unos 5 MB) se llena, guardar falla, y entre lo que no se podría guardar
    // está la sesión renovada de Supabase: se cerraría sola. Antes de rendirse, se borran las cachés que se pueden volver a
    // pedir (pósters y títulos de las experiencias, repartos, imágenes de especiales…) y se reintenta.
    (function(){
      try{
        const S = window.Storage && Storage.prototype, original = S && S.setItem; if(!original) return;
        const CACHES = [k => k==='cm:xpInfo1' || k==='cm:msCache1' || k==='cm:cieSagas1' || k.startsWith('especialHeroImg_v1_') || k.startsWith('cm:rep:') || k.startsWith('generoCache_v2_'),
                        k => k.startsWith('cm:li2:')];   // lo último: los datos de tus vistos (se vuelven a pedir, pero tarda)
        const lleno = e => e && (e.name==='QuotaExceededError' || e.code===22 || e.code===1014);
        S.setItem = function(k, v){
          try{ return original.call(this, k, v); }
          catch(e){
            if(!lleno(e) || this!==window.localStorage) throw e;
            for(const borrable of CACHES){
              Object.keys(this).filter(x => x!==k && borrable(x)).forEach(x => this.removeItem(x));
              try{ return original.call(this, k, v); }catch(e2){ if(!lleno(e2)) throw e2; }
            }
            throw e;
          }
        };
      }catch(e){}
    })();
    // Enlace de «¿Olvidaste tu contraseña?»: se mira antes de crear el cliente de Supabase, que limpia la dirección
    // y avisa de PASSWORD_RECOVERY antes de que la app esté escuchando
    window._cmRecuperacion = /type=recovery/.test(location.hash + location.search);
    // Fechas en la hora de aquí (toISOString da la de Greenwich: entre las 0 y las 2 h, «hoy» salía como ayer)
    function _fechaLocal(d){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
    function _hoyISO(){ return _fechaLocal(new Date()); }
    // Huellas de las librerías que se cargan de fuera: si el CDN sirviera otra cosa, el navegador no la ejecuta
    const _SRI = {
      'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js': 'sha384-9v3HcdYrO3D+OPDTjZ40RXocgE4GtXVCd3/mCS62JsM93JXgI1afJVuwjFvsu6ni',
      'https://cdn.jsdelivr.net/npm/mpegts.js@1.8.2/dist/mpegts.js': 'sha384-sQp+4cJv0jChNCYvgy6W0RSfQZB/w6d3ZTDoIBlY4Uorfw4PLS56T2yM2z47bSkl',
      'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js': 'sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH',
      'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css': 'sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H',
      'https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js': 'sha384-Ukv1p/xTma6P4/2bY5KzWBw+ydSpXmhCMtyciIQVDJ1RmOxtCYNMF1uXT9T63H67',
    };
    function _conSRI(el, url){ if(_SRI[url]){ el.integrity = _SRI[url]; el.crossOrigin = 'anonymous'; } return el; }
    // Tamaño de las imágenes de fondo: w1280 solo si la pantalla lo aprovecha (en el móvil, w780 pesa la mitad y se ve igual)
    const _TAM_FONDO = (window.innerWidth||0) > 900 ? 'w1280' : 'w780';   // el fondo ocupa el ancho de la pantalla
    // Datos guardados en la cuenta (user_metadata): cada aparato sube solo lo que ha cambiado él sobre lo que hay
    // ahora en la nube. Antes subía su copia entera y borraba lo que otro aparato había guardado entretanto.
    const _metaBase = {};
    function _metaFusionar(base, mio, nube){
      const J = x=>JSON.stringify(x);
      if(Array.isArray(mio) && Array.isArray(nube)){
        const b = new Set((Array.isArray(base)?base:[]).map(J)), m = new Set(mio.map(J));
        const res = nube.filter(x=>!(b.has(J(x)) && !m.has(J(x))));   // quitados aquí
        const ya = new Set(res.map(J));
        mio.forEach(x=>{ if(!b.has(J(x)) && !ya.has(J(x))) res.push(x); });   // añadidos aquí
        return res;
      }
      if(mio && nube && typeof mio==='object' && typeof nube==='object' && !Array.isArray(mio) && !Array.isArray(nube)){
        const b = base && typeof base==='object' && !Array.isArray(base) ? base : {}, res = {...nube};
        new Set([...Object.keys(b), ...Object.keys(mio)]).forEach(k=>{
          if(!(k in mio)){ if(k in b) delete res[k]; return; }
          if(J(mio[k])===J(b[k])) return;   // no lo has tocado aquí: manda la nube
          res[k] = k in nube ? _metaFusionar(b[k], mio[k], nube[k]) : mio[k];
        });
        return res;
      }
      return mio;
    }
    async function _metaSubir(clave, valor, lsClave){
      let nube;
      try{ const {data, error} = await sb.auth.getUser(); if(!error && data && data.user) nube = (data.user.user_metadata||{})[clave]; }catch(e){}
      const base = clave in _metaBase ? _metaBase[clave] : sesionActual?.user?.user_metadata?.[clave];
      const fus = nube===undefined || nube===null ? valor : _metaFusionar(base, valor, nube);
      const {data, error} = await sb.auth.updateUser({ data: { [clave]: fus } });
      if(error) return;
      _metaBase[clave] = JSON.parse(JSON.stringify(fus));
      if(data && data.user && sesionActual && sesionActual.user && sesionActual.user.id===data.user.id) sesionActual.user = data.user;
      if(lsClave && JSON.stringify(fus)!==JSON.stringify(valor)){ try{ localStorage.setItem(lsClave, JSON.stringify(fus)); }catch(e){} }
      if(clave==='cm_ocultas' && Array.isArray(fus)) window._ocultasSet = new Set(fus);
    }
    // Lo que se guarda en este aparato y es de una persona lleva su cuenta y su perfil en la clave:
    // así dos perfiles (o dos cuentas) en el mismo navegador no se pisan el progreso, las búsquedas ni Descubre.
    // Al cerrar sesión se borra todo lo que empieza por «cm:» salvo las preferencias del aparato (rutas.js · logout).
    function _lsPerfil(k){ return `cm:p:${sesionActual?.user?.id || 'anon'}:${(typeof perfilActivo!=='undefined' && perfilActivo) || '-'}:${k}`; }
    function _lsCuenta(k){ return `cm:u:${sesionActual?.user?.id || 'anon'}:${k}`; }

    // Una sola vez por aparato: lo que se guardaba sin cuenta ni perfil pasa al perfil que está usando la app.
    // El progreso y las búsquedas solo se conservan si la cuenta tiene un único perfil (si hay varios, no se sabe
    // de quién eran; el progreso bueno de cada perfil sigue en la cuenta, tabla mi_progreso).
    function _lsMigrarPorPerfil(){
      if(!sesionActual || typeof perfilActivo==='undefined' || !perfilActivo) return;
      let claves; try{ claves = Object.keys(localStorage); }catch(e){ return; }
      const unico = typeof perfiles!=='undefined' && perfiles.length===1;
      const mover = (vieja, nueva)=>{ try{ const v = localStorage.getItem(vieja); if(v!=null && localStorage.getItem(nueva)==null) localStorage.setItem(nueva, v); localStorage.removeItem(vieja); }catch(e){} };
      ['descPlataforma','descOrden','descVer'].forEach(k=>{ if(claves.includes('cm:'+k)) mover('cm:'+k, _lsPerfil(k)); });
      if(claves.includes('cm:busquedas')){ if(unico) mover('cm:busquedas', _lsPerfil('busquedas')); else try{ localStorage.removeItem('cm:busquedas'); }catch(e){} }
      claves.filter(k=>k.startsWith('cm:prog:')).forEach(k=>{
        try{
          const s = parseFloat(localStorage.getItem(k)||'0') || 0;
          // con fecha 0: si la cuenta tiene un punto guardado, manda el de la cuenta
          if(unico && s>5){ const n = _lsPerfil('prog:'+k.slice(8)); if(localStorage.getItem(n)==null) localStorage.setItem(n, JSON.stringify({s, t:0})); }
          localStorage.removeItem(k);
        }catch(e){}
      });
    }
    // Comodidad de interfaz, no autorización: el servidor verifica la sesión y la lista.
    const CM_USUARIOS = new Set([
      'ad47446f-0c28-475f-8b74-362b908bec24',
      '9ccf2e37-6c4e-495b-a5bf-5542d95fa895'
    ]);
    // Las cuentas creadas desde el panel de usuarios están en la tabla cm_permitidos (cada cuenta solo puede ver su propia fila)
    const _cmPermitidoCache = new Map();
    async function _cmPermitido(uid){
      if(!uid) return false;
      if(CM_USUARIOS.has(uid)) return true;
      if(_cmPermitidoCache.has(uid)) return _cmPermitidoCache.get(uid);
      const p = sb.from('cm_permitidos').select('user_id').eq('user_id', uid).maybeSingle()
        .then(({data, error})=>{ if(error) throw error; return !!data; });
      _cmPermitidoCache.set(uid, p);
      try{ return await p; }catch(e){ _cmPermitidoCache.delete(uid); if(_cmEsRed(e)) throw e; return false; }
    }
    // ¿Es un fallo de conexión (y no que la cuenta no pueda entrar)?
    function _cmEsRed(e){
      if(typeof navigator!=='undefined' && navigator.onLine===false) return true;
      if(!e) return false;
      if(e.status===0 || e.name==='AuthRetryableFetchError') return true;
      return /failed to fetch|load failed|networkerror|network request failed|fetch/i.test(String(e.message||e));
    }
    // Una promesa que tarda demasiado cuenta como fallo de conexión (con red mala, Auth puede no contestar nunca)
    function _cmConTiempo(promesa, ms){
      let t; const limite = new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error('Network request failed (tiempo agotado)'), { status: 0 })), ms); });
      return Promise.race([promesa, limite]).finally(() => clearTimeout(t));
    }
    // La sesión que Supabase dejó guardada en este aparato. Sin red no se puede renovar el token y getSession()
    // devuelve null, pero la sesión sigue en localStorage: con ella se abre lo guardado y se renueva al volver la red.
    function _cmSesionGuardada(){
      try{
        const k = Object.keys(localStorage).find(k => /^sb-.*-auth-token$/.test(k)); if(!k) return null;
        let s = JSON.parse(localStorage.getItem(k) || 'null');
        if(s && s.currentSession) s = s.currentSession;
        return (s && s.access_token && s.user && s.user.id) ? s : null;
      }catch(e){ return null; }
    }
    const _cmVerificadaK = uid => `cm:u:${uid}:verificada`;
    let _cmTurnoSesion = 0;
    let _cmPintada = null;   // id de la cuenta cuya app ya está pintada (para no pintarla dos veces)
    async function _cmAplicarSesion(session){
      const turno = ++_cmTurnoSesion;
      if(!session?.access_token){
        sesionActual = null; _cmPintada = null;
        perfiles = []; perfilActivo = null; perfilesListo = false; document.body.classList.remove('sin-perfil');
        _gateAplicar();
        return;
      }
      // Arranque rápido: si esta cuenta ya entró en este aparato y sus perfiles están guardados, la app se pinta ya
      // con lo guardado, y la cuenta, la lista de autorizadas y los perfiles se comprueban por detrás.
      // Antes se esperaban tres consultas seguidas (Auth, cm_permitidos y cm_perfiles) antes de enseñar nada.
      const uid = session.user?.id;
      let verificada = false; try{ verificada = !!uid && localStorage.getItem(_cmVerificadaK(uid))==='1'; }catch(_){}
      let rapido = _cmPintada === uid;   // ya pintada (por ejemplo, vuelve la red): solo falta comprobar
      if(verificada && !rapido){
        sesionActual = {...session};
        if(perfilesDesdeGuardado()){
          _lsMigrarPorPerfil();
          _gateAplicar();
          actualizarUICuenta();
          _cmPintada = uid; rapido = true;
        } else sesionActual = null;   // sin perfiles guardados: por el camino de siempre
      }
      try{
        // Comprueba la identidad en Auth; no basta el objeto guardado en el navegador.
        const { data, error } = await _cmConTiempo(sb.auth.getUser(session.access_token), 8000);
        if(error && _cmEsRed(error)) throw error;   // sin conexión: no es que la cuenta no pueda entrar
        const permitido = !error && data?.user && data.user.id === session.user?.id && await _cmConTiempo(_cmPermitido(data.user.id), 8000);
        if(turno !== _cmTurnoSesion) return;
        if(!permitido){
          sesionActual = null; _cmPintada = null;
          perfiles = []; perfilActivo = null; perfilesListo = false; document.body.classList.remove('sin-perfil');
          _gateAplicar();
          document.getElementById('gate-error').textContent = error
            ? 'Tu sesión ha caducado o se cerró en otro aparato. Vuelve a entrar.'
            : 'Esta cuenta todavía no puede entrar: si acabas de registrarte, espera a que se apruebe tu alta.';
          return;
        }
        sesionActual = {...session,user:data.user};
        try{ localStorage.setItem(_cmVerificadaK(data.user.id), '1'); }catch(e){}
        if(rapido){
          perfilesRefrescar();   // por detrás: si cambiaron los perfiles, se pone al día (o recarga si el tuyo ya no está)
          setTimeout(() => { if(typeof _avisosSincronizar==='function') _avisosSincronizar(); }, 5000);
          return;
        }
        // Antes de pintar nada: si no, cualquier consulta que ya filtre por perfil_id saldría con
        // perfilActivo todavía a null (perfil_id=eq.null → cero filas, y encima se podría cachear vacío)
        await perfilesCargar();
        if(turno !== _cmTurnoSesion) return;
        _lsMigrarPorPerfil();
        _gateAplicar();
        actualizarUICuenta();
        _cmPintada = uid;
        setTimeout(() => { if(typeof _avisosSincronizar==='function') _avisosSincronizar(); }, 5000);
      }catch(e){
        if(turno !== _cmTurnoSesion) return;
        // Sin conexión y con una cuenta que ya entró en este aparato: se sigue con lo guardado y se comprueba al volver la red
        if(_cmEsRed(e) && verificada){
          const alVolverLaRed = () => window.addEventListener('online', ()=>{ sb.auth.getSession().then(({data})=>{ if(data && data.session) _cmAplicarSesion(data.session); }).catch(()=>{}); }, {once:true});
          if(rapido){   // la app ya está pintada con lo guardado
            _aviso('Sin conexión: se muestra lo guardado en este aparato.', true);
            alVolverLaRed();
            return;
          }
          sesionActual = {...session};
          await perfilesCargar();
          if(turno !== _cmTurnoSesion) return;
          _gateAplicar();
          actualizarUICuenta();
          _cmPintada = uid;
          _aviso('Sin conexión: se muestra lo guardado en este aparato.', true);
          alVolverLaRed();
          return;
        }
        sesionActual = null; _cmPintada = null;
        perfiles = []; perfilActivo = null; perfilesListo = false; document.body.classList.remove('sin-perfil');
        _gateAplicar();
        const gErr = document.getElementById('gate-error');
        if(_cmEsRed(e)) gErr.innerHTML = 'Sin conexión. Vuelve a intentarlo cuando tengas red. <button type="button" class="gate-olvide" onclick="location.reload()">Reintentar</button>';
        else gErr.textContent = 'No se pudo verificar la sesión. Revisa tu conexión y vuelve a entrar.';
      }
    }
    let peliculaActual = null;
    let yearActivo = false;

    // Géneros PELÍCULA
    const GENEROS_PELI = [
      {id:'28',n:'Acción'},{id:'12',n:'Aventura'},{id:'35',n:'Comedia'},
      {id:'80',n:'Crimen'},{id:'99',n:'Documental'},{id:'18',n:'Drama'},
      {id:'36',n:'Historia'},{id:'27',n:'Terror'},{id:'9648',n:'Misterio'},
      {id:'10749',n:'Romance'},{id:'878',n:'Ciencia ficción'},{id:'53',n:'Thriller'},
      {id:'16',n:'Animación'}
    ];
    // Géneros SERIE — verificados con API real (Thriller 53=0, se mapea a 9648,80)
    const GENEROS_SERIE = [
      {id:'10759',n:'Acción y aventura'},{id:'35',n:'Comedia'},{id:'80',n:'Crimen'},
      {id:'99',n:'Documental'},{id:'18',n:'Drama'},{id:'9648',n:'Misterio'},
      {id:'10765',n:'Ciencia ficción y fantasía'},{id:'9648,80',n:'Thriller'},
      {id:'10768',n:'Bélica y política'},{id:'37',n:'Western'},{id:'16',n:'Animación'}
    ];

    function renderGeneros() {
      const tipo = getTipo();
      const lista = tipo === 'serie' ? GENEROS_SERIE : GENEROS_PELI;
      document.getElementById('genre-grid').innerHTML = lista.map(g =>
        `<div class="genre-chip" data-id="${g.id}" onclick="toggleChip(this)"><span class="genre-dot"></span>${g.n}</div>`
      ).join('');
    }
