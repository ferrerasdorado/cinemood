// CineMood · AllDebrid directo en la web (lo mismo que la app de Android TV 3.11)
// (Script clásico, después de addons.js, fuentes.js, reproductor.js y videos.js: todo comparte el mismo ámbito global.)
//
// Los torrents de tus addons (solo el hash) se ven con tu cuenta de AllDebrid: al darle a reproducir,
// AllDebrid da el enlace del archivo (en un pack, el del capítulo). Solo si ya lo tiene guardado.
// Lo que ya estaba en tu cuenta de AllDebrid (tus descargas) nunca se borra: ver «Comprobación de disponibilidad».
// La clave es la de Tú → Mis vídeos → AllDebrid o, si no la has puesto, la que ya llevan tus addons («alldebrid=…»).

    const _ADB_RE_CLAVE = /alldebrid=([A-Za-z0-9]{10,})/;
    const _ADB_RE_VIDEO = /\.(mkv|mp4|m4v|webm|avi|ts|mov)$/i;
    const _ADB_RE_MUESTRA = /\bsample\b|\btrailer\b|\bextras?\b|featurette/i;

    function _adbClaveTorrents(){
      const k = typeof adbKey==='function' ? adbKey() : '';
      if(k) return k;
      for(const a of (typeof addonsLeer==='function' ? addonsLeer() : [])){
        let u = a.url; try{ u = decodeURIComponent(u); }catch(e){}
        const m = u.match(_ADB_RE_CLAVE); if(m) return m[1];
      }
      return '';
    }
    const _adbTorrentVale = s => !!(s && s.infoHash && !s.url && _adbClaveTorrents());

    // ══ Comprobación de disponibilidad (segura y por lotes) ══
    // AllDebrid ya no tiene consulta «¿está en caché?»: la única forma es subir el hash a tu cuenta y mirar «ready».
    // Por eso aquí se cuida que tu cuenta quede como estaba:
    //  · Antes de subir nada se mira qué magnets tienes ya («foto» de la cuenta). Lo que ya tenías NUNCA se borra:
    //    AllDebrid devuelve el mismo id si el torrent ya estaba en tu cuenta (p. ej. una descarga tuya a medias).
    //  · Solo se quita lo que ha creado esta comprobación: lo que no está listo, al momento (ocupa plaza de descarga);
    //    lo que sí está listo, poco a poco en segundo plano. Lo que estás viendo no se toca.
    //  · Lotes pequeños y de uno en uno, con tope de plazas activas (AllDebrid admite 30), de peticiones por segundo
    //    y por minuto (AllDebrid: 12/s y 600/min), reintentos ante 429/503 y tiempo máximo por petición.
    //  · La clave va solo en la cabecera Authorization: ni en la dirección ni en los mensajes de error.
    const _ADB_V41 = 'https://api.alldebrid.com/v4.1';
    const _ADB_CFG = {
      primerLote: 10, lote: 25,            // el primero, pequeño: el primer resultado llega antes
      activasMax: 30, margen: 3,           // plazas de descarga de AllDebrid y las que se dejan libres para ti
      intervalo: 125, porMinuto: 300,      // como mucho 8 peticiones/s y 300/min (la mitad de lo que admite AllDebrid)
      reintentos: 3, pausa: 30e3,          // ante 429/503: 3 reintentos y, si sigue, 30 s sin preguntar
      tiempo: 10e3,                        // tiempo máximo de cada petición
      foto: 60e3,                          // la foto de tu cuenta vale 1 min
      sabidoSi: 10*60e3, sabidoNo: 60*60e3, sabidoMax: 3000,
      limpiezaCada: 400, antiguo: 120e3,   // borrado en segundo plano (≤2,5/s); «ya era tuyo» si se subió hace >2 min
      gracia: 90e3,                        // lo listo se quita pasados 90 s (si le das a ver antes, se queda)
    };
    const _adbReloj = {ahora:()=>Date.now(), esperar:ms=>new Promise(r=>setTimeout(r, ms))};
    const _adbErr = (codigo, msg) => Object.assign(new Error(msg || _adbMsg(codigo)), {codigo});

    // Ritmo: todas las peticiones de torrents pasan por aquí (una cada 125 ms y como mucho 300 por minuto)
    const _adbRitmo = {ultimo:0, ventana:[]};
    let _adbPausaHasta = 0, _adbPeticiones = 0;
    async function _adbTurnoRed(){
      for(;;){
        const t = _adbReloj.ahora();
        while(_adbRitmo.ventana.length && t-_adbRitmo.ventana[0] >= 60e3) _adbRitmo.ventana.shift();
        let espera = Math.max(0, _adbRitmo.ultimo + _ADB_CFG.intervalo - t);
        if(_adbRitmo.ventana.length >= _ADB_CFG.porMinuto) espera = Math.max(espera, _adbRitmo.ventana[0] + 60e3 - t);
        if(!espera){ _adbRitmo.ultimo = t; _adbRitmo.ventana.push(t); return; }
        await _adbReloj.esperar(espera);
      }
    }
    async function _adbApi(ruta, params, base){
      const key = _adbClaveTorrents();
      if(!key) throw _adbErr('AUTH_MISSING_APIKEY');
      for(let intento = 0; ; intento++){
        if(_adbPausaHasta > _adbReloj.ahora()) throw _adbErr('SATURADO', 'AllDebrid pide esperar un momento.');
        await _adbTurnoRed();
        const u = new URL((base || ADB_BASE) + ruta); u.searchParams.set('agent', 'cinemood');
        const ctl = typeof AbortController==='function' ? new AbortController() : null;
        const tm = setTimeout(()=>ctl && ctl.abort(), _ADB_CFG.tiempo);
        let r, d = null;
        _adbPeticiones++;
        try{
          r = await fetch(u, {method:'POST', body:new URLSearchParams(params || {}), headers:{Authorization:'Bearer '+key},
            credentials:'omit', referrerPolicy:'no-referrer', signal: ctl ? ctl.signal : undefined});
          try{ d = await r.json(); }catch(e){ d = null; }
        }catch(e){ throw _adbErr(ctl && ctl.signal.aborted ? 'TIEMPO' : 'RED', ctl && ctl.signal.aborted ? 'AllDebrid tarda demasiado.' : 'AllDebrid no responde.'); }
        finally{ clearTimeout(tm); }
        const codigo = d && d.error && d.error.code || '';
        if(r.status===429 || r.status===503 || /^(TOO_MANY_REQUESTS|RATE_LIMIT)/.test(codigo)){
          if(intento < _ADB_CFG.reintentos){
            const ra = Number(r.headers && r.headers.get && r.headers.get('Retry-After'));
            await _adbReloj.esperar(ra>0 ? Math.min(ra*1000, 30e3) : 1000 * 2**intento);
            continue;
          }
          _adbPausaHasta = _adbReloj.ahora() + _ADB_CFG.pausa;
          throw _adbErr('SATURADO', 'AllDebrid está saturado: se volverá a comprobar en un momento.');
        }
        if(!d) throw _adbErr('RED', 'AllDebrid no responde.');
        if(d.status!=='success') throw _adbErr(codigo || 'ERROR', _adbMsg(codigo, d.error && d.error.message));
        return d.data || {};
      }
    }
    const _adbTor = (ruta, params) => _adbApi(ruta, params);
    // Lista de magnets de /magnet/status (según la versión, lista u objeto por id)
    const _adbMagnets = d => { const m = d && d.magnets; return Array.isArray(m) ? m : m && typeof m==='object' ? (m.id!=null ? [m] : Object.values(m)) : []; };

    // Foto de la cuenta: qué magnets tenías ya y cuántas descargas activas. Se pide antes de subir nada.
    const _adbNuestros = new Set();    // ids que ha creado la comprobación (pendientes de quitar)
    const _adbProtegidos = new Set();  // ids que estás viendo o que ya eran tuyos: no se tocan
    let _adbFoto = null;               // {t, k, p: Promise<{ids:Set, activas}>}
    function _adbFotoCuenta(){
      const t = _adbReloj.ahora(), k = _adbClaveTorrents();
      if(_adbFoto && _adbFoto.k===k && t-_adbFoto.t < _ADB_CFG.foto) return _adbFoto.p;
      const f = {t, k, p: _adbApi('/magnet/status', {}, _ADB_V41).then(d=>{
        const ids = new Set(); let activas = 0;
        _adbMagnets(d).forEach(m=>{
          const id = String(m && m.id || ''); if(!id || _adbNuestros.has(id)) return;
          ids.add(id); if(+m.statusCode < 4) activas++;
        });
        return {ids, activas};
      })};
      f.p.catch(()=>{ if(_adbFoto===f) _adbFoto = null; });
      return (_adbFoto = f).p;
    }
    // Se adelanta al abrir las fuentes (mientras los addons buscan), para que la comprobación no espere
    function _adbPrepararCuenta(){ if(_adbClaveTorrents()) _adbFotoCuenta().catch(()=>{}); }

    // Limpieza en segundo plano de lo que creó la comprobación y sí estaba listo (no ocupa plaza, así que sin prisa)
    const _adbPorLimpiar = [];
    let _adbLimpiando = false;
    function _adbLimpiarLuego(id, intentos, ya){ _adbPorLimpiar.push({id, n: intentos||0, cuando: _adbReloj.ahora() + (ya ? 0 : _ADB_CFG.gracia)}); _adbLimpiar(); }
    async function _adbLimpiar(){
      if(_adbLimpiando) return; _adbLimpiando = true;
      try{
        while(_adbPorLimpiar.length){
          if(_adbPausaHasta > _adbReloj.ahora()){ await _adbReloj.esperar(_adbPausaHasta - _adbReloj.ahora()); continue; }
          const espera = _adbPorLimpiar[0].cuando - _adbReloj.ahora();
          if(espera > 0){ await _adbReloj.esperar(Math.min(espera, 5e3)); continue; }
          const x = _adbPorLimpiar.shift();
          if(!_adbNuestros.has(x.id) || _adbProtegidos.has(x.id)){ _adbNuestros.delete(x.id); continue; }
          try{ await _adbApi('/magnet/delete', {id: x.id}); _adbNuestros.delete(x.id); }
          catch(e){ if(e.codigo==='MAGNET_INVALID_ID') _adbNuestros.delete(x.id); else if(x.n < 3) _adbPorLimpiar.push({id:x.id, n:x.n+1, cuando:_adbReloj.ahora() + 5e3}); }
          await _adbReloj.esperar(_ADB_CFG.limpiezaCada);
        }
      }finally{ _adbLimpiando = false; }
    }
    // Lo que no está listo se quita ya (ocupa plaza de descarga), pero antes se confirma que no era tuyo:
    // si AllDebrid dice que se subió antes de esta comprobación, se deja.
    async function _adbQuitarSinPreparar(ids, t0){
      let activos = null;
      try{ activos = new Map(_adbMagnets(await _adbApi('/magnet/status', {status:'active'}, _ADB_V41)).map(m=>[String(m.id), m])); }catch(e){}
      for(const id of ids){
        const m = activos && activos.get(id);
        if(m && +m.uploadDate>0 && m.uploadDate*1000 < t0 - _ADB_CFG.antiguo){ _adbNuestros.delete(id); _adbProtegidos.add(id); continue; }
        if(_adbProtegidos.has(id)){ _adbNuestros.delete(id); continue; }
        try{ await _adbApi('/magnet/delete', {id}); _adbNuestros.delete(id); }
        catch(e){ if(e.codigo==='MAGNET_INVALID_ID') _adbNuestros.delete(id); else _adbLimpiarLuego(id, 1, true); }
      }
    }
    // Un lote: sube los hashes (como mucho los que caben en las plazas libres) y devuelve {res: hash → true/false/null,
    // limpiar: promesa de quitar lo no listo}. Los resultados se entregan ya; el lote siguiente espera a la limpieza (libera plazas).
    async function _adbComprobarLote(hashes){
      const foto = await _adbFotoCuenta();
      const libres = _ADB_CFG.activasMax - _ADB_CFG.margen - foto.activas;
      if(libres <= 0) throw _adbErr('OCUPADO', 'Tu cuenta de AllDebrid tiene todas las plazas de descarga ocupadas.');
      const lote = hashes.slice(0, libres), res = new Map(), enLote = new Set(lote);
      const p = new URLSearchParams(); lote.forEach(h=>p.append('magnets[]', h));
      const t0 = _adbReloj.ahora();
      const up = await _adbApi('/magnet/upload', p);
      const sinPreparar = [];
      let ocupado = false;
      (up.magnets || []).forEach((m,i)=>{
        let h = String(m && m.hash || '').toLowerCase(); if(!enLote.has(h)) h = lote[i]; if(!h) return;
        if(!m || m.error){ res.set(h, null); if(m && m.error && m.error.code==='MAGNET_TOO_MANY_ACTIVE') ocupado = true; return; }
        res.set(h, !!m.ready);
        const id = String(m.id || '');
        if(!id || foto.ids.has(id) || _adbProtegidos.has(id)) return;   // ya estaba en tu cuenta: no se toca
        _adbNuestros.add(id);
        if(m.ready) _adbLimpiarLuego(id); else sinPreparar.push(id);
      });
      lote.forEach(h=>{ if(!res.has(h)) res.set(h, null); });
      if(ocupado) _adbFoto = null;
      return {res, limpiar: sinPreparar.length ? _adbQuitarSinPreparar(sinPreparar, t0).catch(()=>{}) : null};
    }

    // Lo sabido se recuerda (lo que está, 10 min; lo que no, 1 h), también entre recargas de la página
    const _ADB_SS = 'cmadb:sabido';
    const _adbSabido = new Map();   // hash → {ok, t}
    try{ (JSON.parse(sessionStorage.getItem(_ADB_SS) || '[]')).forEach(([h,ok,t])=>_adbSabido.set(h, {ok, t})); }catch(e){}
    function _adbLeerSabido(h){
      const e = _adbSabido.get(h);
      if(!e) return undefined;
      if(_adbReloj.ahora()-e.t < (e.ok ? _ADB_CFG.sabidoSi : _ADB_CFG.sabidoNo)) return e.ok;
      _adbSabido.delete(h); return undefined;
    }
    function _adbGuardarSabido(h, ok){
      _adbSabido.delete(h); _adbSabido.set(h, {ok, t:_adbReloj.ahora()});
      while(_adbSabido.size > _ADB_CFG.sabidoMax) _adbSabido.delete(_adbSabido.keys().next().value);
    }
    let _adbGuardarTm = 0;
    function _adbPersistir(){
      clearTimeout(_adbGuardarTm);
      _adbGuardarTm = setTimeout(()=>{ try{ sessionStorage.setItem(_ADB_SS, JSON.stringify([..._adbSabido].map(([h,e])=>[h,e.ok,e.t]))); }catch(e){} }, 500);
    }

    // Cola única para toda la app: el panel y «Ver» comparten las comprobaciones (un hash se pregunta una sola vez
    // aunque lo den varios addons o lo pidan los dos a la vez), se sube un lote cada vez y «Ver» pasa delante.
    const _adbPend = new Map();     // hash → {h, prio, n, primero, vuelo, esperan:Set<esperador>}
    let _adbSeq = 0, _adbBombeando = false;
    const _adbPendiente = h => _adbPend.has(String(h||'').toLowerCase());
    function _adbEntregar(h, v){
      const e = _adbPend.get(h); if(!e) return;
      _adbPend.delete(h);
      if(v===true || v===false) _adbGuardarSabido(h, v);
      e.esperan.forEach(w=>{ w.faltan.delete(h); w.res.set(h, v); w.nuevos.set(h, v); });
    }
    function _adbAvisar(esperadores){
      esperadores.forEach(w=>{
        if(w.nuevos.size && w.alAvanzar){ const n = new Map(w.nuevos); try{ w.alAvanzar(n); }catch(e){} }
        w.nuevos.clear();
        if(!w.faltan.size) w.fin();
      });
    }
    async function _adbBombear(){
      if(_adbBombeando) return; _adbBombeando = true;
      let seguidos = 0;   // fallos de red seguidos: al segundo se deja de insistir
      try{
        for(;;){
          const cola = [..._adbPend.values()].filter(e=>!e.vuelo).sort((a,b)=>b.prio-a.prio || a.n-b.n);
          if(!cola.length) break;
          const lote = cola.slice(0, cola[0].primero ? _ADB_CFG.primerLote : _ADB_CFG.lote);
          lote.forEach(e=>e.vuelo = true);
          const tocados = new Set(); lote.forEach(e=>e.esperan.forEach(w=>tocados.add(w)));
          let res, fallo = null, limpiar = null;
          try{ ({res, limpiar} = await _adbComprobarLote(lote.map(e=>e.h))); }catch(e){ fallo = e; res = new Map(); }
          // Sin clave, sin plazas o con AllDebrid saturado: todo lo pendiente queda «desconocido» (sin esperar)
          seguidos = fallo ? seguidos + 1 : 0;
          if(fallo && (seguidos >= 2 || /^(SATURADO|OCUPADO|AUTH_|MUST_BE_PREMIUM|MAGNET_TOO_MANY|MAGNET_MUST_BE_PREMIUM|NO_SERVER)/.test(fallo.codigo || ''))){
            [..._adbPend.values()].forEach(e=>e.esperan.forEach(w=>tocados.add(w)));
            [..._adbPend.keys()].forEach(h=>_adbEntregar(h, null));
            _adbAvisar(tocados); break;
          }
          let hechos = 0;
          lote.forEach(e=>{ if(res.has(e.h)){ hechos++; _adbEntregar(e.h, res.get(e.h)); } else if(fallo){ _adbEntregar(e.h, null); hechos++; } else e.vuelo = false; });
          if(!hechos) lote.forEach(e=>_adbEntregar(e.h, null));
          _adbPersistir();
          _adbAvisar(tocados);
          if(limpiar) await limpiar;
        }
      }finally{ _adbBombeando = false; }
    }
    // Comprueba estos hashes (en el orden dado: el de tus preferencias). Resuelve con hash → true | false | null (desconocido).
    // opc.alAvanzar(parcial) se llama en cuanto llega cada lote; opc.senal (AbortSignal) la cancela: lo que aún no ha salido
    // ya no se pregunta (el lote que está en marcha termina, para poder limpiar tu cuenta). opc.prioridad: «Ver» usa 2.
    function _adbComprobar(hashes, opc){
      opc = opc || {};
      const hs = [...new Set((hashes||[]).map(h=>String(h||'').toLowerCase()).filter(h=>/^[a-z0-9]{32,40}$/.test(h)))];
      return new Promise(resolver=>{
        const w = {res:new Map(), nuevos:new Map(), faltan:new Set(), alAvanzar:opc.alAvanzar, hecho:false};
        const senal = opc.senal;
        w.fin = ()=>{ if(w.hecho) return; w.hecho = true; if(senal && w.quitar) senal.removeEventListener('abort', w.quitar); resolver(w.res); };
        const sinClave = !_adbClaveTorrents(), pausa = _adbPausaHasta > _adbReloj.ahora();
        let primeros = 0;
        hs.forEach(h=>{
          const v = _adbLeerSabido(h);
          if(v!==undefined){ w.res.set(h, v); w.nuevos.set(h, v); return; }
          if(sinClave || pausa){ w.res.set(h, null); w.nuevos.set(h, null); return; }
          if(senal && senal.aborted) return;
          let e = _adbPend.get(h);
          if(!e) _adbPend.set(h, e = {h, prio:opc.prioridad||1, n:_adbSeq++, primero:false, vuelo:false, esperan:new Set()});
          e.prio = Math.max(e.prio, opc.prioridad||1);
          if(primeros++ < _ADB_CFG.primerLote) e.primero = true;
          e.esperan.add(w); w.faltan.add(h);
        });
        if(senal && w.faltan.size){
          w.quitar = ()=>{
            w.faltan.forEach(h=>{ const e = _adbPend.get(h); if(!e) return; e.esperan.delete(w); if(!e.esperan.size && !e.vuelo) _adbPend.delete(h); });
            w.faltan.clear(); w.fin();
          };
          senal.addEventListener('abort', w.quitar);
        }
        _adbAvisar([w]);
        if(w.faltan.size) Promise.resolve().then(_adbBombear);   // lo pedido en el mismo instante sale junto (y «Ver» delante)
      });
    }
    // Compatibilidad: hash → true/false de lo que se sabe (lo desconocido no sale)
    async function _adbEnCache(hashes){
      const r = await _adbComprobar(hashes);
      return new Map([...r].filter(([,v])=>v!==null));
    }
    // Hash → enlace del archivo que toca
    async function adbResolverTorrent(s, ctx, otraVez){
      const h = String(s.infoHash).toLowerCase();
      const foto = _adbFoto && _adbReloj.ahora()-_adbFoto.t < _ADB_CFG.foto ? await _adbFoto.p.catch(()=>null) : null;
      const t0 = _adbReloj.ahora();
      const up = await _adbTor('/magnet/upload', {'magnets[]': s.infoHash});
      const m = up.magnets && up.magnets[0];
      if(!m || m.error) throw new Error((m && m.error && m.error.message) || 'AllDebrid no acepta este torrent.');
      const id = String(m.id || '');
      if(!m.ready){
        _adbGuardarSabido(h, false); _adbPersistir();
        // Solo se quita si lo acaba de crear CineMood: si ya estaba en tu cuenta (una descarga tuya), se deja
        let tuyo = !id || (foto && foto.ids.has(id)) || _adbProtegidos.has(id);
        if(!tuyo){
          try{
            const x = _adbMagnets(await _adbApi('/magnet/status', {id}, _ADB_V41))[0];
            tuyo = !x || !(+x.uploadDate>0) || x.uploadDate*1000 < t0 - _ADB_CFG.antiguo;
          }catch(e){ tuyo = !foto; }   // sin poder confirmarlo y sin foto previa, no se borra
        }
        if(tuyo){ _adbNuestros.delete(id); _adbProtegidos.add(id); throw new Error('AllDebrid aún lo está preparando en tu cuenta.'); }
        _adbNuestros.add(id);
        _adbQuitarSinPreparar([id], t0).catch(()=>{});
        throw new Error('AllDebrid no tiene este torrent guardado.');
      }
      // Lo que ves se queda en tu cuenta (como antes) y ninguna limpieza lo toca
      _adbGuardarSabido(h, true); _adbNuestros.delete(id); _adbProtegidos.add(id);
      let fs;
      try{ fs = await _adbTor('/magnet/files', {'id[]': id}); }
      catch(e){ if(e.codigo==='MAGNET_INVALID_ID' && !otraVez) return adbResolverTorrent(s, ctx, true); throw e; }   // se acababa de quitar: se vuelve a subir
      const archivos = [];
      const aplanar = l => (Array.isArray(l) ? l : []).forEach(x=>{ if(!x) return; if(Array.isArray(x.e)) aplanar(x.e); else if(x.l) archivos.push({n:String(x.n||''), s:+x.s||0, l:x.l}); });
      aplanar(fs.magnets && fs.magnets[0] && fs.magnets[0].files);
      let videos = archivos.filter(x=>_ADB_RE_VIDEO.test(x.n) && !_ADB_RE_MUESTRA.test(x.n));
      if(!videos.length) videos = archivos;
      if(!videos.length) throw new Error('El torrent no tiene vídeo.');
      const elegido = _adbElegir(videos, s, ctx);
      if(!elegido) throw new Error('El capítulo no está en este pack.');
      const d = await _adbTor('/link/unlock', {link: elegido.l});
      if(!d.link) throw new Error('AllDebrid no ha dado el enlace.');
      return d.link;
    }
    function _adbElegir(v, s, ctx){
      const mayor = l => l.reduce((a,b)=>!a || b.s>a.s ? b : a, null);
      if(s.filename){ const x = v.find(x=>x.n.toLowerCase()===s.filename.toLowerCase()); if(x) return x; }
      const t = ctx && ctx.tipo==='tv' ? +ctx.season : NaN, e = ctx && ctx.tipo==='tv' ? +ctx.episode : NaN;
      if(!isFinite(t) || !isFinite(e) || v.length===1) return mayor(v);
      const ee = String(e).padStart(2,'0');
      const pats = [new RegExp(`S0?${t}[ ._-]?E0?${e}(?!\\d)`,'i'), new RegExp(`(?<!\\d)${t}x${ee}(?!\\d)`,'i')];
      if(t===1) pats.push(new RegExp(`(?:\\s-\\s|\\bE|\\bEp?\\.?\\s?)0*${e}(?:v\\d)?(?=[\\s\\]._\\[(-]|$)`,'i'));
      for(const p of pats){ const x = mayor(v.filter(x=>p.test(x.n.split('/').pop()))); if(x) return x; }
      return null;
    }

    (()=>{
      // Con clave, un torrent se puede ver (el formato se juzga por el nombre, igual que un enlace)
      const clasificar = window._clasificarFuente, compat = window._fteCompat, reproducir = window.reproducirFuente;
      if(typeof clasificar!=='function' || clasificar._adb) return;
      window._clasificarFuente = function(s){
        if(_adbTorrentVale(s)) return {tipo:'play', motor:'nativo', debrid:true};
        return clasificar.apply(this, arguments);
      };
      window._clasificarFuente._adb = true;
      if(typeof compat==='function') window._fteCompat = function(s, meta){
        if(_adbTorrentVale(s)){ const c = compat({...s, url:'https://alldebrid.invalid/v'}, meta); return c.nivel==='no' ? c : {nivel:'quizas'}; }
        return compat.apply(this, arguments);
      };
      if(typeof reproducir==='function') window.reproducirFuente = async function(s, ctx){
        if(!_adbTorrentVale(s)) return reproducir.apply(this, arguments);
        const turno = (window._adbTurno = (window._adbTurno||0) + 1);
        _aviso('Preparando en AllDebrid…');
        try{
          const u = await adbResolverTorrent(s, ctx);
          if(turno!==window._adbTurno) return;
          s.url = u;   // el mismo objeto está en la lista de reserva: así el reproductor sabe cuál es
          return reproducir.call(this, s, ctx);
        }catch(e){
          if(turno!==window._adbTurno) return;
          // Como en la tele: se pasa sola a la siguiente de la lista (hasta 3 veces)
          const k = typeof _progKey==='function' ? _progKey(ctx) : '';
          const lista = window._fteReproduciblesK===k ? (window._fteReproducibles || []) : [], i = lista.findIndex(x=>x.s===s);
          const auto = window._visorAuto && window._visorAuto.k===k ? window._visorAuto : (window._visorAuto = {k, n:0});
          const otra = i>=0 ? lista.slice(i+1)[0] : null;
          if(otra && auto.n < 3){ auto.n++; _aviso(e.message+' Probando otra…'); return window.reproducirFuente(otra.s, {...ctx, fuente: otra.s.name || otra.a.nombre}); }
          _aviso(e.message, true);
        }
      };
    })();
