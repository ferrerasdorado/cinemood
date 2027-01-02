// CineMood · Addons (protocolo de Stremio): instalar, guardar y consultar
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    // ══════════════════════════════════════════════════════════════════════
    // FUENTES (addons): protocolo de addons de Stremio. Pegas la URL del manifest de un addon
    // y, en la ficha, «▶ Ver» pregunta a todos tus addons por fuentes de ese título.
    // Todo lo que devuelve un addon es no fiable: se pinta siempre con textContent, nunca con innerHTML.
    // ══════════════════════════════════════════════════════════════════════
    const ADDONS_LS = 'cm:addons';
    const ADDON_MS = 8000;
    const _LOCALHOST = /^(localhost|127\.0\.0\.1|\[::1\])$/;

    function _fEl(tag, props, ...kids){
      const e = document.createElement(tag);
      for(const [k,v] of Object.entries(props||{})){
        if(v==null||v===false) continue;
        if(k==='class') e.className = v;
        else if(k==='text') e.textContent = v;
        else if(k.startsWith('on') && typeof v==='function') e.addEventListener(k.slice(2), v);
        else e.setAttribute(k, v===true?'':String(v));
      }
      kids.flat(Infinity).forEach(c=>{ if(c==null||c===false) return; e.append(c.nodeType?c:document.createTextNode(String(c))); });
      return e;
    }
    // https siempre; http solo en localhost (pruebas). El resto se rechaza.
    function _urlSegura(u){
      try{ const x=new URL(String(u)); if(x.protocol==='https:') return x.href; if(x.protocol==='http:'&&_LOCALHOST.test(x.hostname)) return x.href; }catch(e){}
      return null;
    }
    function _urlHttps(u){ try{ const x=new URL(String(u)); return x.protocol==='https:'?x.href:null; }catch(e){ return null; } }
    function _addonBase(input){
      let u = String(input||'').trim();
      if(!u) throw new Error('Escribe la dirección del manifest del addon.');
      if(u.startsWith('stremio://')) u = 'https://'+u.slice(10);
      let url; try{ url=new URL(u); }catch(e){ throw new Error('Esa dirección no es una URL válida.'); }
      if(!_urlSegura(url.href)) throw new Error('Solo se admiten direcciones https.');
      return url.origin + url.pathname.replace(/\/manifest\.json$/,'').replace(/\/+$/,'');
    }
    // Plazo real en el fetch (8 s por defecto; el reintento manual, hasta 15 s) y cancelación desde fuera.
    // Los errores llevan .tipo (timeout · http · red · formato · cancelada), .status y .espera (Retry-After, en ms).
    const ADDON_MS_REINTENTO = 15000;
    const _errAddon = (msg, tipo, extra) => Object.assign(new Error(msg), {tipo}, extra||{});
    async function _fetchAddon(url, opts){
      const ms = Math.min(Math.max(Number(opts && opts.ms) || ADDON_MS, 1000), ADDON_MS_REINTENTO);
      const fuera = opts && opts.signal;
      const ctrl = new AbortController();
      let vencio = false;
      const t = setTimeout(()=>{ vencio = true; ctrl.abort(); }, ms);
      const alCancelar = ()=>ctrl.abort();
      if(fuera){ if(fuera.aborted) ctrl.abort(); else fuera.addEventListener('abort', alCancelar, {once:true}); }
      try{
        const r = await fetch(url, {signal:ctrl.signal, credentials:'omit', referrerPolicy:'no-referrer', cache: opts && opts.sinCache ? 'no-store' : 'default'});   // el reintento, siempre a la red
        if(!r.ok){
          let espera = 0; try{ espera = AddonsNucleo.esperaServidor(r.headers.get('Retry-After')); }catch(e){}
          throw _errAddon('El addon respondió con el error '+r.status+'.', 'http', {status:r.status, espera});
        }
        const txt = await r.text();
        try{ return JSON.parse(txt); }catch(e){ throw _errAddon('La respuesta no es JSON válido.', 'formato'); }
      }catch(e){
        if(e && e.tipo) throw e;
        if(e && e.name==='AbortError') throw vencio ? _errAddon('No respondió en '+Math.round(ms/1000)+' s.', 'timeout') : _errAddon('Cancelado.', 'cancelada');
        throw _errAddon('No se pudo conectar.', 'red');
      }finally{ clearTimeout(t); if(fuera) fuera.removeEventListener('abort', alCancelar); }
    }
    // ── Diagnóstico por instalación, solo en este aparato (cm:addons-diag): 30 días y 500 intentos por instalación ──
    const ADDONS_DIAG_LS = 'cm:addons-diag';
    function addonsDiagLeer(){ try{ const d = JSON.parse(localStorage.getItem(ADDONS_DIAG_LS)||'null'); return d && d.v===1 ? d : {v:1, porId:{}, cache:{}}; }catch(e){ return {v:1, porId:{}, cache:{}}; } }
    function _addonsDiagGuardar(d){ try{ localStorage.setItem(ADDONS_DIAG_LS, JSON.stringify(d)); }catch(e){} }
    function addonsDiagRegistrar(id, x){ if(id) _addonsDiagGuardar(AddonsNucleo.diagRegistrar(addonsDiagLeer(), id, x)); }
    function addonsDiagCache(id){ if(id) _addonsDiagGuardar(AddonsNucleo.diagCache(addonsDiagLeer(), id)); }
    function addonsDiagDe(id){ return addonsDiagLeer().porId[id] || []; }
    function addonsDiagBorrar(){ try{ localStorage.removeItem(ADDONS_DIAG_LS); }catch(e){} }   // solo estadísticas: los addons no se tocan
    function addonsDiagBusqueda(clave, entrada){ _addonsDiagGuardar(AddonsNucleo.diagBusqueda(addonsDiagLeer(), clave, entrada)); }
    const _esTxt = x=>typeof x==='string' && x.length>0;
    function _manifestLimpio(m){
      if(!m || typeof m!=='object' || Array.isArray(m) || !_esTxt(m.id) || !_esTxt(m.name) || !Array.isArray(m.resources)) return null;
      const tipos = (Array.isArray(m.types)?m.types:[]).filter(_esTxt);
      const pref = Array.isArray(m.idPrefixes)?m.idPrefixes.filter(_esTxt):null;
      const resources = m.resources.slice(0,30).map(r=>{
        if(typeof r==='string') return {name:r, types:tipos, idPrefixes:pref};
        if(r && _esTxt(r.name)) return {name:r.name, types:Array.isArray(r.types)?r.types.filter(_esTxt):tipos, idPrefixes:Array.isArray(r.idPrefixes)?r.idPrefixes.filter(_esTxt):pref};
        return null;
      }).filter(Boolean);
      if(!resources.length) return null;
      const bh = m.behaviorHints && typeof m.behaviorHints==='object' ? m.behaviorHints : {};
      return {nombre:String(m.name).slice(0,120), version:String(m.version||'').slice(0,40), descripcion:String(m.description||'').slice(0,400), resources, configurationRequired:!!bh.configurationRequired};
    }

    // ── Almacenamiento: localStorage, y nube (tabla mis_addons) si hay sesión y existe la tabla ──
    // Cada instalación lleva un id opaco y estable (js/addons-nucleo.js), alias opcional y «activo» (pausa reversible).
    // addonsLeer() = todas (para gestionarlas); addonsActivas() = solo las activas que sirven para esa consulta.
    const _AN = window.AddonsNucleo;
    const ADDONS_DUENIO_LS = 'cm:addons-duenio';   // de qué cuenta es la lista guardada en este aparato
    const _addonsUid = () => (typeof sesionActual!=='undefined' && sesionActual && sesionActual.user && sesionActual.user.id) || null;
    let _addonsCuentaVista;
    function _addonsLeerCrudo(){
      try{
        const a = JSON.parse(localStorage.getItem(ADDONS_LS)||'[]');
        if(!Array.isArray(a)) return [];
        return a.filter(x=>x && _esTxt(x.url) && _urlSegura(x.url) && Array.isArray(x.resources) && _esTxt(x.nombre));
      }catch(e){ return []; }
    }
    function addonsLeer(){
      let duenio = null; try{ duenio = localStorage.getItem(ADDONS_DUENIO_LS); }catch(e){}
      const uid = _addonsUid();
      // Otra cuenta (o sin sesión) no ve la lista ni las preferencias de la anterior
      const cuenta = duenio && duenio!==uid ? 'ajena' : (uid||'local');
      if(_addonsCuentaVista!==undefined && _addonsCuentaVista!==cuenta && typeof _fteOlvidarBusquedas==='function') _fteOlvidarBusquedas();
      _addonsCuentaVista = cuenta;
      if(cuenta==='ajena') return [];
      const {lista, cambio} = _AN.completar(_addonsLeerCrudo());
      if(cambio) addonsGuardar(lista);
      return lista;
    }
    function addonsGuardar(lista){ try{ localStorage.setItem(ADDONS_LS, JSON.stringify(lista)); }catch(e){} }
    function addonsActivas(recurso, tipo, id){ return _AN.activasPara(addonsLeer(), recurso, tipo, id); }
    // Nombre que se ve (alias, o el original con «1», «2»… si se repite); los buscadores integrados, el suyo
    function addonEtiquetas(){ return _AN.etiquetas(addonsLeer()); }
    function addonEtiqueta(a, mapa){ return (a && a.id && (mapa||addonEtiquetas()).get(a.id)) || (a && a.nombre) || 'Addon'; }
    const _addonFila = (uid, a) => ({id:a.id, user_id:uid, transport_url:a.url, manifest:_AN.manifiestoDe(a)});
    const _addonsSinColumnas = e => !!e && (e.code==='42703' || e.code==='PGRST204' || /column .*(alias|activo|prefs_at)/i.test(String(e.message||'')));
    function _manifiestoNube(m){
      if(!m || typeof m!=='object') return null;
      const x = _manifestLimpio({id:'x', name:m.nombre||m.name, version:m.version, description:m.descripcion||m.description, resources:m.resources, types:m.types});
      if(!x) return null;
      delete x.configurationRequired;
      return x;
    }
    // Sube los cambios de alias y pausa que aún no están confirmados; nunca pisa uno más reciente de la nube
    async function _addonsSubirPrefs(uid, prefs){
      for(const p of prefs){
        const iso = new Date(p.prefsT).toISOString();
        const {data, error} = await sb.from('mis_addons').update({alias:p.alias, activo:p.activo, prefs_at:iso})
          .eq('user_id', uid).eq('id', p.id).or(`prefs_at.is.null,prefs_at.lt.${iso}`).select('id');
        if(error){ if(_addonsSinColumnas(error)){ window._addonsPrefsNube = false; return; } throw error; }
        if(data && data.length && _addonsUid()===uid)
          addonsGuardar(addonsLeer().map(a=>a.id===p.id && Number(a.prefsT)===Number(p.prefsT) ? {...a, prefsPend:false} : a));
      }
    }
    let _addonsSyncEnCurso = null;
    function addonsSync(){
      if(_addonsSyncEnCurso) return _addonsSyncEnCurso;
      _addonsSyncEnCurso = _addonsSyncUna().finally(()=>{ _addonsSyncEnCurso = null; });
      return _addonsSyncEnCurso;
    }
    async function _addonsSyncUna(){
      const uid = _addonsUid();
      window._addonsSync = uid ? 'error' : 'local';
      if(!uid) return;
      try{
        let columnas = true;
        let {data, error} = await sb.from('mis_addons').select('id,transport_url,manifest,created_at,alias,activo,prefs_at').eq('user_id', uid);
        if(error && _addonsSinColumnas(error)){ columnas = false; ({data, error} = await sb.from('mis_addons').select('id,transport_url,manifest,created_at').eq('user_id', uid)); }
        if(error) throw error;
        if(_addonsUid()!==uid) return;   // se cambió de cuenta mientras tanto
        let duenio = null; try{ duenio = localStorage.getItem(ADDONS_DUENIO_LS); }catch(e){}
        const f = _AN.fusionar(duenio===uid || !duenio ? _AN.completar(_addonsLeerCrudo()).lista : [], data||[], {duenio, uid, columnas, limpiarManifiesto:_manifiestoNube});
        addonsGuardar(f.lista);
        try{ localStorage.setItem(ADDONS_DUENIO_LS, uid); }catch(e){}
        window._addonsPrefsNube = columnas;
        if((f.otraCuenta || f.quitadas) && typeof _fteOlvidarBusquedas==='function') _fteOlvidarBusquedas();
        if(f.subir.length){
          // Sin pisar nada: si ya existe esa dirección, se queda la fila de la nube (y su id, en la próxima sincronización)
          const {error:e2} = await sb.from('mis_addons').upsert(f.subir.map(a=>_addonFila(uid, a)), {onConflict:'user_id,transport_url', ignoreDuplicates:true});
          if(e2) throw e2;
          const subidas = new Set(f.subir.map(a=>a.id));
          addonsGuardar(addonsLeer().map(a=>subidas.has(a.id) ? {...a, nube:true} : a));
        }
        if(columnas && f.prefsSubir.length) await _addonsSubirPrefs(uid, f.prefsSubir);
        window._addonsSync = 'nube';
      }catch(e){ window._addonsSync = 'error'; }
    }
    // Pausar, reactivar o renombrar: al momento en este aparato, y luego en la cuenta
    async function addonPrefs(id, cambios){
      addonsGuardar(_AN.editarPrefs(addonsLeer(), id, cambios));
      if('activo' in cambios && typeof _fteOlvidarBusquedas==='function') _fteOlvidarBusquedas();   // el alias solo cambia el nombre
      renderAddons();
      const uid = _addonsUid();
      if(uid && window._addonsPrefsNube!==false){
        const a = addonsLeer().find(x=>x.id===id);
        if(a && a.nube){ try{ await _addonsSubirPrefs(uid, [{id, alias:a.alias, activo:a.activo, prefsT:a.prefsT}]); }catch(e){} }
        else await addonsSync();
        renderAddons();
      }
    }

    // ── Pantalla «Mis addons» ──
    async function abrirAddons(){
      irA('p-addons');
      renderAddons();
      await addonsSync();
      renderAddons();
    }
    let _addonEditando = null;   // id de la instalación cuyo alias se está escribiendo
    function renderAddons(){
      const lista = addonsLeer(), cont = document.getElementById('addon-lista');
      if(!cont) return;
      const et = _AN.etiquetas(lista);
      if(!lista.length) cont.replaceChildren(_fEl('p',{class:'fte-msg',text:'Aún no has añadido ningún addon. Sin addons, el botón «Ver» de las fichas no tiene de dónde sacar fuentes.'}));
      else cont.replaceChildren(...lista.map(a=>{
        const nombre = et.get(a.id) || a.nombre, on = a.activo!==false;
        const res = Array.from(new Set(a.resources.map(r=>r.name))).join(', ');
        const tags = _fEl('div',{class:'addon-tags'},
          _fEl('span',{class:'addon-tag '+(on?'ok':'pausa'),text:on?'Activo':'En pausa'}),
          a.prefsPend ? _fEl('span',{class:'addon-tag',text:'Sin sincronizar'}) : null,
          AddonsNucleo.revisar(addonsDiagDe(a.id)) ? _fEl('span',{class:'addon-tag mal',text:'Revisar'}) : null);
        const acc = _fEl('div',{class:'addon-acc'},
          _fEl('button',{type:'button',class:'btn-limpiar','aria-pressed':on?'false':'true','aria-label':(on?'Pausar ':'Reactivar ')+nombre,onclick:()=>addonPrefs(a.id,{activo:!on})}, on?'Pausar':'Reactivar'),
          _fEl('button',{type:'button',class:'btn-limpiar','aria-label':'Renombrar '+nombre,onclick:()=>{ _addonEditando = a.id; renderAddons(); }},'Renombrar'),
          _fEl('button',{type:'button',class:'btn-limpiar addon-quitar','aria-label':'Quitar '+nombre,onclick:()=>{ if(confirm('¿Quitar «'+nombre+'»?')) addonQuitar(a.id); }},'Quitar'));
        let editor = null;
        if(_addonEditando===a.id){
          const inp = _fEl('input',{type:'text',class:'auth-input addon-alias',maxlength:String(_AN.ALIAS_MAX),value:a.alias||'',placeholder:a.nombre,'aria-label':'Alias de '+a.nombre,autocomplete:'off'});
          const guardar = ()=>{ _addonEditando = null; addonPrefs(a.id,{alias:inp.value}); };
          inp.addEventListener('keydown', e=>{ if(e.key==='Enter') guardar(); if(e.key==='Escape'){ _addonEditando = null; renderAddons(); } });
          editor = _fEl('div',{class:'addon-editor'}, inp,
            _fEl('button',{type:'button',class:'btn-limpiar',onclick:guardar},'Guardar'),
            _fEl('button',{type:'button',class:'btn-limpiar',onclick:()=>{ _addonEditando = null; renderAddons(); }},'Cancelar'));
          setTimeout(()=>inp.focus(), 0);
        }
        return _fEl('div',{class:'addon-card'+(on?'':' addon-pausado'),'data-addon':a.id},
          _fEl('b',{text:nombre+(a.version?'  ·  v'+a.version:'')}),
          a.alias ? _fEl('span',{text:a.nombre}) : null,
          tags,
          a.descripcion && _fEl('span',{text:a.descripcion}),
          _fEl('span',{text:'Recursos: '+res}),
          editor || acc);
      }));
      const est = {nube:'Sincronizados con tu cuenta.', local:'Solo en este dispositivo. Inicia sesión para sincronizarlos.', error:'Solo en este dispositivo: para sincronizarlos hay que crear la tabla mis_addons en Supabase.'}[window._addonsSync||'local'];
      document.getElementById('addon-sync').textContent = est;
    }
    function _addonNueva(url, m){
      return {url, ...m, id:_AN.nuevoId(), creado:Date.now(), alias:null, activo:true, nube:false};
    }
    async function _addonSubirNueva(a){
      const uid = _addonsUid(); if(!uid) return;
      try{ localStorage.setItem(ADDONS_DUENIO_LS, uid); }catch(e){}
      try{
        const {error} = await sb.from('mis_addons').upsert(_addonFila(uid, a), {onConflict:'user_id,transport_url', ignoreDuplicates:true});
        if(!error && _addonsUid()===uid) addonsGuardar(addonsLeer().map(x=>x.id===a.id ? {...x, nube:true} : x));
      }catch(e){}
    }
    async function addonInstalar(){
      const inp = document.getElementById('addon-url'), err = document.getElementById('addon-error'), btn = document.getElementById('addon-btn');
      err.style.color = '#b3261e'; err.textContent = '';
      btn.classList.add('loading');
      try{
        const url = _addonBase(inp.value) + '/manifest.json';
        if(addonsLeer().some(a=>a.url===url)) throw new Error('Ese addon ya está añadido.');
        const m = _manifestLimpio(await _fetchAddon(url));
        if(!m) throw new Error('La respuesta no es un manifest de addon válido.');
        if(m.configurationRequired) throw new Error('«'+m.nombre+'» necesita configuración antes de añadirse. Configúralo en la web de su autor y pega aquí la dirección que te dé.');
        delete m.configurationRequired;
        const entrada = _addonNueva(url, m);
        addonsGuardar([...addonsLeer(), entrada]);
        inp.value = '';
        renderAddons();
        await _addonSubirNueva(entrada);
        err.style.color = '#1e7a3a'; err.textContent = '«'+m.nombre+'» añadido.';
      }catch(e){ err.textContent = e.message || 'No se pudo añadir este addon.'; }
      finally{ btn.classList.remove('loading'); }
    }
    // ── Copiar / pegar la lista de addons (copia de seguridad o pasarlos a otra cuenta) ──
    function _addonIoMsg(txt, ok){ const m = document.getElementById('addon-io-msg'); m.style.color = ok ? '#1e7a3a' : '#b3261e'; m.textContent = txt; }
    async function addonsCopiar(){
      const lista = addonsLeer();
      if(!lista.length){ _addonIoMsg('No tienes addons que copiar.', false); return; }
      const hoy = new Date().toLocaleDateString('es-ES');
      const texto = [`# CineMood · mis addons (${hoy})`, ...lista.flatMap(a=>['', '# '+a.nombre, a.url])].join('\n');
      let ok = false;
      try{ if(navigator.clipboard && window.isSecureContext){ await navigator.clipboard.writeText(texto); ok = true; } }catch(e){}
      if(!ok){
        // Alternativa para navegadores sin acceso al portapapeles: seleccionar el texto en un campo temporal
        const ta = document.createElement('textarea'); ta.value = texto; ta.setAttribute('readonly',''); ta.style.cssText='position:fixed;top:0;left:0;opacity:0';
        document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, texto.length);
        try{ ok = document.execCommand('copy'); }catch(e){}
        ta.remove();
      }
      if(ok) _addonIoMsg(`Copiados ${lista.length} ${lista.length===1?'addon':'addons'}. Pégalos en Notas o donde quieras.`, true);
      else { addonsMostrarPegar(); const t = document.getElementById('addon-pegar-txt'); t.value = texto; t.select(); _addonIoMsg('No se pudo copiar automáticamente: el texto está seleccionado abajo, cópialo a mano.', false); }
    }
    function addonsMostrarPegar(){
      const p = document.getElementById('addon-pegar');
      const visible = p.style.display !== 'none';
      p.style.display = visible ? 'none' : 'block';
      if(!visible) document.getElementById('addon-pegar-txt').focus();
    }
    async function addonsPegar(){
      const btn = document.getElementById('addon-pegar-btn');
      const lineas = document.getElementById('addon-pegar-txt').value.split(/\r?\n/).map(l=>l.trim()).filter(l=>l && !l.startsWith('#'));
      const crudas = lineas.flatMap(l=>l.match(/(?:https?|stremio):\/\/\S+/gi) || []);
      if(!crudas.length){ _addonIoMsg('No he encontrado ninguna dirección en el texto pegado.', false); return; }
      btn.classList.add('loading');
      const anadidos = [], yaEstaban = [], fallidos = [];
      for(const cruda of crudas){
        let url;
        try{ url = _addonBase(cruda) + '/manifest.json'; }catch(e){ fallidos.push(cruda.slice(0,40)+'…'); continue; }
        if(addonsLeer().some(a=>a.url===url) || anadidos.some(a=>a.url===url)){ yaEstaban.push(url); continue; }
        try{
          const m = _manifestLimpio(await _fetchAddon(url));
          if(!m || m.configurationRequired) throw new Error();
          delete m.configurationRequired;
          const entrada = _addonNueva(url, m);
          addonsGuardar([...addonsLeer(), entrada]);
          anadidos.push(entrada);
          await _addonSubirNueva(entrada);
        }catch(e){ fallidos.push(new URL(url).hostname); }
      }
      btn.classList.remove('loading');
      renderAddons();
      const partes = [];
      if(anadidos.length) partes.push(`Añadidos ${anadidos.length}: ${anadidos.map(a=>a.nombre).join(', ')}.`);
      if(yaEstaban.length) partes.push(`${yaEstaban.length} ya ${yaEstaban.length===1?'estaba':'estaban'} añadido${yaEstaban.length===1?'':'s'}.`);
      if(fallidos.length) partes.push(`${fallidos.length===1?'No se pudo añadir':'No se pudieron añadir'}: ${fallidos.join(', ')}.`);
      _addonIoMsg(partes.join(' '), anadidos.length>0 && !fallidos.length);
      if(anadidos.length && !fallidos.length){ document.getElementById('addon-pegar-txt').value=''; document.getElementById('addon-pegar').style.display='none'; }
    }
    async function addonQuitar(id){
      const a = addonsLeer().find(x=>x.id===id); if(!a) return;
      addonsGuardar(addonsLeer().filter(x=>x.id!==id));
      if(typeof _fteOlvidarBusquedas==='function') _fteOlvidarBusquedas();
      renderAddons();
      const uid = _addonsUid();
      if(uid){ try{ await sb.from('mis_addons').delete().eq('user_id', uid).eq('transport_url', a.url); }catch(e){} }
    }

    // ── Protocolo: qué addon responde a qué, y cómo se pide ──
    function _addonManeja(a, recurso, tipo, id){ return _AN.maneja(a, recurso, tipo, id); }
    function _addonUrl(a, recurso, tipo, id){
      return a.url.replace(/\/manifest\.json$/,'') + '/' + recurso + '/' + encodeURIComponent(tipo) + '/' + encodeURIComponent(id) + '.json';
    }
    function _tieneExoNativo(){
      return !!(window.CineMoodTV && typeof window.CineMoodTV.reproducir === 'function');
    }
    function _urlStreamValida(raw){
      if(!_esTxt(raw)) return null;
      const u = _urlSegura(raw); if(u) return u;
      if(_tieneExoNativo()){
        try{ const x = new URL(raw); return (x.protocol==='http:' || x.protocol==='https:') && !x.username && !x.password ? x.href : null; }catch(e){}
      }
      return null;
    }
    function _extDeFuente(s, u){
      const candidatas = [u ? (()=>{ try{ return new URL(u).pathname; }catch(e){ return ''; } })() : '', s && s.filename || '', s && s.description || '', s && s.name || ''];
      for(const txt of candidatas){
        const m = String(txt).match(/\.([a-z0-9]{2,5})(?:$|[?#\s"')\],])/i);
        if(m && /^(mp4|m4v|webm|mov|m3u8|mpd|mkv|avi|wmv|flv|ts|m2ts|mpg|mpeg)$/i.test(m[1])) return m[1].toLowerCase();
      }
      if(u && /[?&=/](?:playlist|master|index|manifest)?[^?#]*\.m3u8\b|[?&]format=hls\b/i.test(u)) return 'm3u8';
      return '';
    }
    function _fuenteLimpia(s){
      if(!s || typeof s!=='object') return null;
      const bh = s.behaviorHints && typeof s.behaviorHints==='object' ? s.behaviorHints : {};
      const rh = bh.proxyHeaders && typeof bh.proxyHeaders==='object' && bh.proxyHeaders.request && typeof bh.proxyHeaders.request==='object' ? bh.proxyHeaders.request : null;
      const subs = Array.isArray(s.subtitles) ? s.subtitles.filter(x=>x&&_urlSegura(x.url)).slice(0,40).map(x=>({url:_urlSegura(x.url), lang:String(x.lang||x.language||'').slice(0,24), label:String(x.label||x.lang||'').slice(0,80)})) : [];
      return {url:_esTxt(s.url)?s.url.slice(0,4000):null, externalUrl:_esTxt(s.externalUrl)?s.externalUrl.slice(0,4000):null, ytId:_esTxt(s.ytId)?s.ytId:null, infoHash:_esTxt(s.infoHash)?s.infoHash:null,
        name:String(s.name||'').slice(0,120), description:String(s.description||s.title||'').slice(0,600), filename:_esTxt(bh.filename)?bh.filename.slice(0,260):'',
        notWebReady:!!bh.notWebReady, proxyHeaders:!!bh.proxyHeaders, reqHeaders:rh, subtitles:subs};
    }
    // Qué se puede reproducir en el reproductor interno (Media3 en Android TV / HTML5+HLS+MPEG-TS en web) y qué no
    function _clasificarFuente(s){
      const no = motivo=>({tipo:'no', motivo});
      if(s.externalUrl){ const u=_urlHttps(s.externalUrl); return u?{tipo:'externa', href:u}:no('El enlace externo no es una dirección https válida.'); }
      if(s.infoHash) return no('Es un torrent: necesita un servicio (como AllDebrid) que lo convierta en enlace directo.');
      if(s.ytId) return no('Es un vídeo de YouTube: aún no está soportado aquí.');
      if(!s.url) return no('Tipo de fuente desconocido.');
      const u = _urlStreamValida(s.url);
      if(!u) return no(/^http:/i.test(s.url)?'La dirección usa http sin cifrar y el navegador la bloquea.':'La dirección de la fuente no es válida.');
      if(_tieneExoNativo()) return {tipo:'play', motor:'exo'};
      if(s.proxyHeaders) return no('Necesita cabeceras especiales que un navegador web no puede enviar (sí funciona en la app de Android TV).');
      const e = _extDeFuente(s, u);
      if(e==='m3u8') return {tipo:'play', motor:'hls'};
      if(['ts','m2ts','flv'].includes(e)) return {tipo:'play', motor:'mpegts', aviso:'Flujo .'+e+' en reproductor interno; si el servidor bloquea el acceso directo, usa «Abrir en VLC».'};
      if(['mkv','avi','wmv','mpg','mpeg'].includes(e) || s.notWebReady) return {tipo:'play', motor:'nativo', aviso:'Si algún códec de audio o vídeo no suena en el reproductor interno, usa «Abrir en VLC».'};
      return {tipo:'play', motor:'nativo'};
    }

    // ── El id de IMDb sale de TMDB (los addons usan ids de IMDb) ──
    const _imdbCache = {};
    async function _imdbIdDe(tipo, id){
      const k = tipo+':'+id;
      if(_imdbCache[k]) return _imdbCache[k];
      let d; try{ d = await _tmdbJson(`/${tipo}/${id}/external_ids`); }catch(e){ throw new Error('No se pudo consultar TMDB. Comprueba tu conexión.'); }
      if(!d || !_esTxt(d.imdb_id)) throw new Error('TMDB no tiene el id de IMDb de este título, y los addons lo necesitan.');
      return (_imdbCache[k] = d.imdb_id);
    }

    // ══ Tú → Mis addons → Diagnóstico (fase 4): solo con datos de este aparato; no se envía nada ══
    const _DIAG_CATS = [['integrados','Integrados'],['video','Vídeo'],['subtitulos','Subtítulos'],['catalogo','Catálogo'],['directo','Directo'],['otros','Otros']];
    let _diagOrden = 'errores', _diagAbierto = null;
    function abrirAddonsDiag(){ irA('p-addons-diag'); renderAddonsDiag(); }
    function _diagHace(t){
      if(!t) return 'nunca';
      const m = Math.round((Date.now()-t)/60e3);
      return m<1 ? 'ahora' : m<60 ? 'hace '+m+' min' : m<1440 ? 'hace '+Math.round(m/60)+' h' : 'hace '+Math.round(m/1440)+' d';
    }
    const _diagMs = ms => ms==null ? '—' : ms<1000 ? ms+' ms' : (ms/1000).toLocaleString('es-ES',{maximumFractionDigits:1})+' s';
    const _diagPct = x => x==null ? 'Sin datos' : Math.round(x*100)+' %';
    // Filas del panel: tus instalaciones y los buscadores integrados que tengan datos
    function _diagFilas(){
      const d = addonsDiagLeer(), lista = addonsLeer(), et = _AN.etiquetas(lista), busq = d.busquedas || [];
      const integ = Object.keys(d.porId||{}).filter(id=>_AN.esInterno(id)).map(id=>({id, nombre:id.slice(4).replace(/-/g,' ').replace(/^./,c=>c.toUpperCase())}));
      return [...lista, ...integ].map(a=>{
        const l = addonsDiagDe(a.id), r7 = _AN.resumenDiag(l,{dias:7}), r30 = _AN.resumenDiag(l,{dias:30});
        const ap = _AN.aportacion(busq, a.id, {dias:30});
        return {a, etiqueta: et.get(a.id) || a.nombre, cat:_AN.categoria(a), r7, r30, ap,
          disponibilidad:r30.disponibilidad, racha:r30.racha, mediana:r30.mediana, exclusivos:ap.completas.exclusivos};
      });
    }
    function _diagDato(k, v){ return _fEl('div',{class:'diag-dato'}, _fEl('span',{text:k}), _fEl('b',{text:v})); }
    function _diagDetalle(f, filas){
      const filasT = [['Muestras', r=>String(r.muestras)], ['Disponibilidad', r=>_diagPct(r.disponibilidad)], ['Cobertura', r=>_diagPct(r.cobertura)],
        ['Mediana', r=>_diagMs(r.mediana)], ['p95', r=>_diagMs(r.p95)], ['Tiempo agotado', r=>String(r.timeouts)], ['Recortadas a 500', r=>String(r.truncadas)]];
      const tabla = _fEl('table',{class:'diag-tabla'},
        _fEl('thead',{}, _fEl('tr',{}, _fEl('th',{}), _fEl('th',{scope:'col',text:'7 días'}), _fEl('th',{scope:'col',text:'30 días'}))),
        _fEl('tbody',{}, ...filasT.map(([k, f7])=>_fEl('tr',{}, _fEl('th',{scope:'row',text:k}), _fEl('td',{text:f7(f.r7)}), _fEl('td',{text:f7(f.r30)})))));
      const ap = f.ap, ex = (o, n) => o.busquedas ? o.exclusivos+' en '+o.busquedas+' '+(o.busquedas===1?'búsqueda':'búsquedas') : 'Sin datos';
      const sol = filas.filter(o=>o.a.id!==f.a.id).map(o=>({o, s:_AN.solapamientoHist(addonsDiagLeer().busquedas||[], f.a.id, o.a.id, {dias:30})}))
        .filter(x=>x.s).sort((x,y)=>y.s.valor-x.s.valor);
      return _fEl('div',{class:'diag-detalle'},
        tabla,
        _fEl('div',{class:'diag-bloque'}, _fEl('h4',{text:'Aportación · 30 días'}),
          _diagDato('Búsquedas con respuesta', String(ap.busquedas)), _diagDato('Grupos', String(ap.grupos)),
          _diagDato('Exclusivos (completas)', ex(ap.completas)), _diagDato('Exclusivos (parciales)', ex(ap.parciales))),
        _fEl('div',{class:'diag-bloque'}, _fEl('h4',{text:'Solapamiento · 30 días'}),
          ...(sol.length ? sol.map(x=>_diagDato(x.o.etiqueta, _diagPct(x.s.valor)+' · '+x.s.busquedas+' '+(x.s.busquedas===1?'búsqueda':'búsquedas'))) : [_fEl('p',{class:'diag-nada',text:'Sin datos'})])),
        _fEl('div',{class:'diag-bloque'}, _fEl('h4',{text:'Errores'}),
          _diagDato('Último error', f.r30.ultimoError ? _AN.errorLegible(f.r30.ultimoError)+' · '+_diagHace(f.r30.ultimoError.t) : 'Ninguno'),
          _diagDato('Fallos seguidos', String(f.r30.racha))));
    }
    function renderAddonsDiag(){
      const cont = document.getElementById('diag-lista'); if(!cont) return;
      const filas = _diagFilas();
      document.querySelectorAll('#diag-orden [data-orden]').forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.orden===_diagOrden)));
      if(!filas.length){ cont.replaceChildren(_fEl('p',{class:'fte-msg',text:'Sin addons'})); return; }
      const secciones = _DIAG_CATS.map(([cat, tit])=>{
        const de = _AN.ordenarPanel(filas.filter(f=>f.cat===cat), _diagOrden);
        if(!de.length) return null;
        return _fEl('div',{class:'diag-seccion'}, _fEl('div',{class:'section-label',text:tit}), ...de.map(f=>{
          const on = _AN.activo(f.a), int = _AN.esInterno(f.a.id), abierto = _diagAbierto===f.a.id;
          const estado = !on ? ['En pausa','pausa'] : _AN.revisar(addonsDiagDe(f.a.id)) ? ['Revisar','mal'] : f.r30.muestras ? ['Activo','ok'] : ['Sin datos',''];
          return _fEl('div',{class:'addon-card diag-fila'+(on?'':' addon-pausado'),'data-addon':f.a.id},
            _fEl('b',{text:f.etiqueta}),
            _fEl('div',{class:'addon-tags'}, _fEl('span',{class:'addon-tag '+estado[1],text:estado[0]})),
            _fEl('div',{class:'diag-resumen'},
              _diagDato('Última correcta', _diagHace(f.r30.ultimaOk)), _diagDato('Mediana', _diagMs(f.r30.mediana)),
              _diagDato('Disponibilidad', _diagPct(f.r30.disponibilidad)), _diagDato('Exclusivos', f.ap.completas.busquedas ? String(f.ap.completas.exclusivos) : f.ap.parciales.busquedas ? f.ap.parciales.exclusivos+' · parcial' : 'Sin datos')),
            _fEl('div',{class:'addon-acc'},
              _fEl('button',{type:'button',class:'btn-limpiar','aria-expanded':String(abierto),onclick:()=>{ _diagAbierto = abierto ? null : f.a.id; renderAddonsDiag(); }}, abierto ? 'Ocultar' : 'Detalle'),
              int ? null : _fEl('button',{type:'button',class:'btn-limpiar','aria-label':(on?'Pausar ':'Reactivar ')+f.etiqueta,onclick:async()=>{ await addonPrefs(f.a.id,{activo:!on}); renderAddonsDiag(); }}, on?'Pausar':'Reactivar')),
            abierto ? _diagDetalle(f, filas) : null);
        }));
      }).filter(Boolean);
      const d = addonsDiagLeer();
      cont.replaceChildren(...secciones, _fEl('p',{class:'diag-pie',text:(n=>n+(n===1?' búsqueda':' búsquedas'))((d.busquedas||[]).length)+' · '+_AN.DIAG_DIAS+' días'}));
    }
    function addonsDiagOrden(o){ _diagOrden = o; renderAddonsDiag(); }
    function addonsDiagExportar(){
      const inf = _AN.informe(addonsDiagLeer(), addonsLeer());
      const blob = new Blob([JSON.stringify(inf, null, 2)], {type:'application/json'});
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'cinemood-addons-'+inf.generado+'.json';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 5000);
    }
    function addonsDiagLimpiar(){
      if(!confirm('¿Borrar las estadísticas de diagnóstico? Tus addons no se tocan.')) return;
      addonsDiagBorrar(); _diagAbierto = null; renderAddonsDiag(); renderAddons();
    }
