// CineMood · LibroMood: libros para descargar y mandar a Libros (Apple Books), con su addon (supabase/functions/libros-addon)
// (Parte de index.html; se carga como script clásico, después de js/audio-casa.js: todo comparte el mismo ámbito global.)

    // ══ SU CASA: barra y pantallas propias, como RadioMood y PodcastMood ══
    _AUI.libro = '<path d="M12 6.500C10 5 7 4.700 4 5v13c3-.3 6 0 8 1.500 2-1.500 5-1.800 8-1.500V5c-3-.3-6 0-8 1.500zM12 6.500v13"/>';
    _CASA_ICO.ya = _AUI.bajar;
    _CASA.libro = {inicio:'p-libros', ya:'p-libros-ya', explora:'p-libros-explora', lista:'p-libros-mios'};
    Object.assign(_CASA_DE, {'p-libros':'libro', 'p-libros-ya':'libro', 'p-libros-explora':'libro', 'p-libros-mios':'libro', 'p-libro':'libro', 'p-libros-lista':'libro'});
    Object.assign(_CASA_TAB, {'p-libros':'inicio', 'p-libros-ya':'ya', 'p-libros-explora':'explora', 'p-libros-mios':'lista', 'p-libro':'explora', 'p-libros-lista':'explora'});
    ['p-libros','p-libros-ya','p-libros-explora','p-libros-mios','p-libro','p-libros-lista'].forEach(k=>{ _TAB_DE_PANTALLA[k] = 'cuenta'; });
    Object.assign(_CASA_PINTA, {'p-libros':()=>_libPintar(), 'p-libros-ya':()=>_libYa(), 'p-libros-explora':()=>_libExplora(), 'p-libros-mios':()=>libMiosPintar()});
    function abrirLibroMood(){ _casa = 'libro'; irA('p-libros'); _libPintar(); }

    // La portada: las listas de ventas de Apple Books España, una fila por género
    const LIB_PORTADA = [['Policíaca y suspense','detective and mystery stories'],['Gratis en Apple Books','gratis',true],['Novela','literary fiction'],['Romántica','romance'],['Fantasía','fantasy'],['Ciencia ficción','science fiction'],['Histórica','historical fiction'],['Clásicos','classics'],['Terror','horror'],['Biografías','biography'],['Infantil','juvenile fiction']];
    const LIB_ANIMOS = [
      {k:'enganchar', n:'Engancharme', s:'Suspense', g:'thrillers', c:'#ff5a52', i:'<path d="M13 3L5 13.500h6L10 21l8.500-11h-6z"/>'},
      {k:'enamorar', n:'Enamorarme', s:'Romance', g:'romance', c:'#ff7ab8', i:_AUI.corazon},
      {k:'sonar', n:'Irme lejos', s:'Fantasía', g:'fantasy', c:'#8f9bff', i:_AUI.luna},
      {k:'futuro', n:'Ver el futuro', s:'Ciencia ficción', g:'science fiction', c:'#6fd3d0', i:'<path d="M12 3c3.500 2.500 5 6 5 10l-2 4H9l-2-4c0-4 1.500-7.500 5-10zM9.500 20.500h5"/><circle cx="12" cy="10" r="1.800"/>'},
      {k:'miedo', n:'Pasar miedo', s:'Terror', g:'horror', c:'#b06bff', i:'<path d="M5 20V11a7 7 0 0114 0v9l-2.500-2-2.200 2-2.300-2-2.300 2-2.200-2zM9.500 11h.01M14.500 11h.01"/>'},
      {k:'pasado', n:'Viajar al pasado', s:'Novela histórica', g:'historical fiction', c:'#ffb020', i:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>'},
      {k:'reir', n:'Reírme', s:'Humor', g:'humor', c:'#ff9f43', i:'<circle cx="12" cy="12" r="8.500"/><path d="M8 13.500a4.500 4.500 0 008 0M9 9.500h.01M15 9.500h.01"/>'},
      {k:'pensar', n:'Pensar', s:'Filosofía', g:'philosophy', c:'#5be8a4', i:'<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900V15h7v-1.100A6 6 0 0012 3z"/>'}
    ];
    const LIB_TEMAS = [['Novela','fiction'],['Policíaca','detective and mystery stories'],['Aventuras','adventure and adventurers'],['Fantasía','fantasy'],['Ciencia ficción','science fiction'],['Terror','horror'],['Romántica','romance'],['Histórica','historical fiction'],['Poesía','poetry'],['Teatro','drama'],['Cuentos','short stories'],['Biografías','biography'],['Historia','history'],['Ciencia','science'],['Filosofía','philosophy'],['Infantil','juvenile fiction']];

    // ══ EL ADDON ═════════════════════════════════════════════════════════
    async function _libPedir(ruta, senal){
      const cab = {}; if(!_AU_LOCAL){ const {data} = await sb.auth.getSession(); if(!data?.session) throw new Error('sesion'); cab.Authorization = 'Bearer '+data.session.access_token; cab.apikey = SUPABASE_KEY; }
      const r = await fetch((_AU_LOCAL ? '/libros-addon' : SUPABASE_URL+'/functions/v1/libros-addon')+ruta, {headers:cab, signal:senal}); if(!r.ok) throw new Error('HTTP '+r.status); return r;
    }
    const _libReg = new Map(), _libC = new Map();
    const _libApuntar = l=>{ l.forEach(x=>_libReg.set(x.id, x)); return l; };
    function _libJson(ruta){
      const c = _libC.get(ruta); if(c && Date.now()-c.t<18e5) return c.p; const p = _libPedir(ruta).then(r=>r.json()); _libC.set(ruta, {t:Date.now(), p}); p.catch(()=>_libC.delete(ruta)); return p;
    }
    // Gutenberg pone mayúscula a cada palabra («Vida De Lazarillo De Tormes Y De Sus Fortunas»): se deja como se escribe en español
    const _LIB_MENUDAS = new Set('a al ante bajo con contra de del desde e el en entre hacia hasta la las lo los o para por que se según sin sobre su sus tras u un una unos unas y'.split(' '));
    function _libTitulo(t){
      t = String(t||'').trim(); const p = t.split(/\s+/);
      if(p.length<3 || p.filter(w=>_LIB_MENUDAS.has(w.toLowerCase())).some(w=>w[0]!==w[0].toLowerCase())===false) return t;
      return p.map((w,k)=>k>0 && _LIB_MENUDAS.has(w.toLowerCase()) && !/[.:;!?¿¡—-]$/.test(p[k-1]) ? w.toLowerCase() : w).join(' ');
    }
    const _libDe = m=>({id:String(m.id), n:_libTitulo(m.name), a:String(m.autor||''), l:/^https:/.test(m.poster||'') ? m.poster : '', y:m.anio||0});
    async function libCatalogo(cat, extra){ const q = Object.entries(extra||{}).filter(x=>x[1]).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&'), j = await _libJson(`/catalog/libro/${cat}${q ? '/'+q : ''}.json`); return {l:_libApuntar((j.metas||[]).map(_libDe)), sig:j.siguiente||0}; }
    let _libWorker, _libSec = 0;
    function _libEpl(x){
      return new Promise((ok,mal)=>{
        const w = _libWorker ||= new Worker('js/libros-epl.js?v=c6c8038a'), serial = ++_libSec;
        const fin = filas=>{
          clearTimeout(reloj);
          w.removeEventListener('message', recibir);
          w.removeEventListener('error', fallo);
          filas ? ok(filas) : mal(Error('ePubLibre'));
        };
        const recibir = ({data})=>{ if(data.serial===serial){ if(data.encontrados) data.encontrados.estado=data.estado; fin(data.encontrados); } };
        const fallo = ()=>{ if(_libWorker===w){ w.terminate(); _libWorker=null; } fin(); };
        const reloj = setTimeout(fallo, 45000);
        w.addEventListener('message', recibir);
        w.addEventListener('error', fallo);
        w.postMessage({serial,n:x.n,a:x.a});
      });
    }
    const _libCatalogos = ['ePubLibre','Project Gutenberg','Wikisource','Internet Archive','Textos.info','Elejandría','Ganso y Pulpo'];
    const _libRapido=()=>{try{return localStorage.getItem(_lsPerfil('libros:rapido'))==='1';}catch{return false;}};
    const _libPuede = f=>!f.infoHash || !!_adbClaveTorrents() || _libRapido();
    async function libModoRapido(){
      const activar=!_libRapido(), p=window._libPan, k=_lsPerfil('libros:rapido');
      if(activar&&!await _confirmar('Al pulsar Descargar se probarán P2P y AllDebrid si está configurado. Otros participantes de P2P pueden ver tu IP y recibir partes del archivo. Puede consumir más datos. Actívalo solo para archivos que puedas compartir. Se recuerda en este dispositivo.',{aceptar:'Activar'})) return;
      if(k!==_lsPerfil('libros:rapido')||p!==window._libPan) return;
      try{localStorage.setItem(k,activar?'1':'0');}catch{_aviso('No se pudo guardar la preferencia.',true);return;}
      if(p){
        const e=document.getElementById('lf-fuentes');
        if(e) e.textContent=activar ? 'El más rápido · P2P'+(_adbClaveTorrents()?' y AllDebrid':'') : 'Selección automática sin P2P directo';
        libPanel(p.id);
      }
    }
    async function libFuentes(id){
      if(/^zl:/.test(id))return {streams:[],fallos:[],catalogos:['Z-Library'],enlaces:[],externo:true};
      if(/^(lg:|tpb:)/.test(id)){
        const f=libIntl.get(id);
        return {streams:f?[f]:[],fallos:[],catalogos:[id.startsWith('lg:')?'LibGen':'The Pirate Bay'],enlaces:[],externo:true};
      }
      const [base,epl] = await Promise.allSettled([_libOriginal(id),_libEpl(_libReg.get(id))]);
      const d = base.status==='fulfilled' ? base.value : {fallos:_libCatalogos.slice(1)};
      const fallos = [...(d.fallos||[])];
      if(epl.status==='rejected') fallos.push('ePubLibre');
      const streams = [...(epl.value||[]),...(d.streams||[])];
      const gut = /^gut:(\d+)$/.exec(id);
      if(gut && !streams.some(f=>f.fuente==='Project Gutenberg') && fallos.includes('Project Gutenberg')){
        streams.push({titulo:_libReg.get(id)?.n||'',fuente:'Project Gutenberg',formato:'EPUB',idioma:'Español',bytes:0,archivo:'/archivo/gutenberg/'+gut[1]});
      }
      // Priorizar EPUB directos en español y conservar el torrent como alternativa.
      const puntos = f=>(_libPuede(f)?1000:0)+(f.idioma==='Español'?100:0)+(!f.infoHash && f.formato==='EPUB'?40:0)+(f.formato==='EPUB'?20:0)+(f.escaneado?0:10)+(f.infoHash?0:1);
      streams.sort((a,b)=>puntos(b)-puntos(a));
      return {...d,streams,fallos,estadoEpl:epl.value?.estado,catalogos:['ePubLibre',...(d.catalogos||_libCatalogos.slice(1))]};
    }
    function _libResumen(d){
      if(d.externo)return '<p class="lib-nota">'+(d.streams.length?'Comprueba el idioma y los permisos.':'Busca otra vez la edición para actualizar su disponibilidad.')+'</p>';
      return '<h3 class="au-h">Catálogos</h3><div class="au-ops">'+(d.catalogos||_libCatalogos).map(nombre=>{
        const cantidad = d.streams.filter(f=>f.fuente===nombre).length;
        const estado = d.fallos.includes(nombre) ? 'Sin respuesta' : cantidad ? cantidad+(cantidad===1?' edición':' ediciones') : 'Sin coincidencias';
        return '<div class="au-op">'+_escHtml(nombre)+(nombre==='Ganso y Pulpo'?' · Novedades':'')+'<small>'+estado+'</small></div>';
      }).join('')+'</div><p class="lib-nota">ePubLibre · '+_escHtml(d.estadoEpl||'Sin datos')+'. Usa solo ediciones que puedas descargar con permiso.</p>';
    }
    function _libAvance(est,id,fase,bytes,total,velocidad,pares){
      const porcentaje=total>0 ? Math.max(0,Math.min(100,Math.floor(100*bytes/total))) : null;
      est.fase=fase;
      est.detalle=[fase,porcentaje==null ? 'Tamaño pendiente' : porcentaje+' %',
        total>0 ? (bytes ? _libTam(bytes) : '0 B')+' de '+_libTam(total) : '',
        velocidad!=null ? (velocidad>0 ? _libTam(velocidad) : '0 B')+'/s' : '',pares].filter(Boolean).join(' · ');
      est.porcentaje=porcentaje;
      if(est.actualizar) est.actualizar();else _libPintarB(id);
    }
    function _libEstadoAD(s,est,id){
      const fase=['En cola','Descargando','Preparando','Subiendo'][+s.statusCode]||'Esperando datos';
      const pares=s.seeders==null ? '' : Number(s.seeders)===1 ? '1 semilla' : s.seeders+' semillas';
      _libAvance(est,id,'AllDebrid · '+fase,+s.downloaded||0,+s.size||0,s.downloadSpeed,pares);
    }
    let _libMotorP;
    async function _libMotor(){
      if(typeof RTCPeerConnection==='undefined') throw Error('webrtc');
      // Código ESM verificado antes de ejecutarlo. Solo se pide al elegir P2P.
      if(!_libMotorP) _libMotorP=(async()=>{
        const r=await fetch('https://cdn.jsdelivr.net/gh/webtorrent/webtorrent@v2.5.19/dist/webtorrent.min.js',{
          credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000),
          integrity:'sha384-fvmCLhwn6dH5YnVsyKMEhKb+lx7HqaEYL3vhQ1sVTBtEIxBmPAotroK1Mie7jwFc'});
        if(!r.ok) throw Error();
        const url=URL.createObjectURL(new Blob([await r.arrayBuffer()],{type:'text/javascript'}));
        try{return (await import(url)).default;}finally{URL.revokeObjectURL(url);}
      })().catch(()=>{_libMotorP=null;throw Error('webrtc');});
      return _libMotorP;
    }
    async function _libDirecto(f,est,id){
      if(!/^[a-f0-9]{40}$/i.test(f.infoHash)) throw Error('torrent');
      const signal=est.corte.signal;
      signal.throwIfAborted();
      _libAvance(est,id,'Iniciando P2P',0,0);
      const Motor=await _libMotor();
      signal.throwIfAborted();
      const cliente=new Motor({dht:false,lsd:false,webSeeds:false,maxConns:12});
      let reloj,abortar;
      try{
        return await new Promise((ok,mal)=>{
          abortar=()=>mal(signal.reason||new DOMException('Cancelado','AbortError'));
          signal.addEventListener('abort',abortar,{once:true});
          const fallo=()=>mal(Error('p2p'));
          cliente.on('error',fallo);
          let archivo,ultimo=0,cambio=Date.now(),leyendo=false;
          const tor=cliente.add(f.infoHash,{deselect:true,announce:['wss://tracker.openwebtorrent.com','wss://tracker.webtorrent.dev','wss://tracker.btorrent.xyz']},t=>{
            const epubs=t.files.filter(x=>/\.epub$/i.test(x.name));
            if(epubs.length!==1||epubs[0].length>100*1024*1024||t.length>120*1024*1024) return mal(Error('epub'));
            archivo=epubs[0]; archivo.select(); cambio=Date.now();
          });
          tor.on('error',fallo);
          const actualizar=()=>{
            if(leyendo||signal.aborted) return;
            const n=archivo?.downloaded||0;
            if(n>ultimo){ultimo=n;cambio=Date.now();}
            if(Date.now()-cambio>45000) return mal(Error('sinpares'));
            _libAvance(est,id,archivo?'P2P · Descargando':'P2P · Buscando fuentes',n,archivo?.length||0,tor.downloadSpeed,tor.numPeers+' conexiones');
            if(archivo && (archivo.done || (archivo.length>0 && n>=archivo.length))){
              leyendo=true;
              archivo.blob().then(blob=>ok(new Response(blob)),fallo);
            }
          };
          reloj=setInterval(actualizar,500); actualizar();
        });
      }finally{
        clearInterval(reloj);signal.removeEventListener('abort',abortar);
        if(!cliente.destroyed) cliente.destroy();
      }
    }
    // Solo guardamos el justificante. Los enlaces temporales y la clave nunca se escriben aquí.
    const _libAvisos=new Map(), _libEnlaces=new Map();
    function _libHistorial(){
      const k=_lsPerfil('libros-transferencias');
      if(!_libAvisos.has(k)){
        let l=[];
        try{ l=JSON.parse(localStorage.getItem(k)||'[]').filter(r=>r && typeof r.id==='string' && /^[a-zA-Z0-9:_-]+$/.test(r.id) && Date.now()-r.t<7*86400000); }catch{}
        _libAvisos.set(k,Array.isArray(l)?l:[]);
      }
      return _libAvisos.get(k);
    }
    function _libAnotar(id,registro){
      const k=_lsPerfil('libros-transferencias'), l=_libHistorial().filter(r=>r.id!==id);
      if(registro) l.unshift({...registro,id,t:Date.now()});
      _libAvisos.set(k,l.slice(0,20));
      try{localStorage.setItem(k,JSON.stringify(_libAvisos.get(k)));}catch{}
    }
    function _libErrorAD(error){
      const code=error?.code||error;
      return Error('AD_'+(/^[A-Z_0-9]{2,64}$/.test(code)?code:'ERROR'));
    }
    async function _libTorrent(f,est,id){
      const signal = est.corte.signal, padre=est.padre||est, perfil=_lsPerfil('');
      const clave=_adbClaveTorrents();
      if(!/^[a-f0-9]{40}$/i.test(f.infoHash) || !clave) throw Error('clave');
      const pedir = async (ruta,p)=>{
        signal.throwIfAborted();
        if(perfil!==_lsPerfil('') || clave!==_adbClaveTorrents()) throw Error('clave');
        const version = ['/magnet/status','/magnet/files'].includes(ruta) ? 'v4.1' : 'v4';
        const r = await fetch('https://api.alldebrid.com/'+version+ruta+'?agent=cinemood',{
          method:'POST',signal:typeof AbortSignal!=='undefined' && AbortSignal.any ? AbortSignal.any([signal,AbortSignal.timeout(15000)]) : signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
          headers:{Authorization:'Bearer '+clave},body:new URLSearchParams(p)
        });
        const j = await r.json();
        if(!r.ok || j.status!=='success') throw _libErrorAD(j.error||'HTTP_'+r.status);
        const d = j.data;
        signal.throwIfAborted();
        return d;
      };
      _libAvance(est,id,'Contactando con AllDebrid',0,0);
      const anterior=_libHistorial().find(r=>r.id===id && r.hash===f.infoHash && /^[1-9]\d*$/.test(r.mid));
      const m = anterior ? {id:anterior.mid} : (await pedir('/magnet/upload',{'magnets[]':f.infoHash})).magnets?.[0];
      if(m?.error) throw _libErrorAD(m.error);
      if(!/^[1-9]\d*$/.test(m?.id)) throw Error('torrent');
      const mid = String(m.id), limite = Date.now()+120000;
      if(perfil!==_lsPerfil('')) throw Error('clave');
      padre.recibo={mid,hash:f.infoHash};
      _libAnotar(id,{...padre.recibo,n:_libReg.get(id)?.n,a:_libReg.get(id)?.a,mensaje:'Pendiente de comprobar. Pulsa Descargar para continuar.'});
      _libAvance(est,id,'AllDebrid · Solicitud recibida',0,0);
      while(!m.ready){
        if(Date.now()>limite) throw Error('espera');
        await new Promise(ok=>setTimeout(ok,2500));
        const {magnets} = await pedir('/magnet/status',{id:mid});
        const s = Array.isArray(magnets) ? magnets.find(x=>String(x.id)===mid) : magnets;
        if(!s || String(s.id)!==mid || (s.hash && s.hash.toLowerCase()!==f.infoHash.toLowerCase())) throw _libErrorAD('MAGNET_INVALID_ID');
        if(s.statusCode>4) throw _libErrorAD('ESTADO_'+Number(s.statusCode));
        if(+s.statusCode===4) break;
        _libEstadoAD(s,est,id);
        if(est.alternativas?.length && !+s.downloaded && Date.now()>limite-95000 && +s.statusCode<=1) throw Error('espera');
      }
      const fs = await pedir('/magnet/files',{'id[]':mid}), epubs=[];
      function recorrer(lista){
        for(const x of lista||[]){
          if(Array.isArray(x.e)) recorrer(x.e);
          else if(x.l && /\.epub$/i.test(x.n)) epubs.push(x);
        }
      }
      const paquete=fs.magnets?.find(x=>x.id==null || String(x.id)===mid);
      if(paquete?.error) throw _libErrorAD(paquete.error);
      recorrer(paquete?.files);
      if(epubs.length!==1 || epubs[0].s>100*1024*1024) throw Error('epub');
      const generado=await pedir('/link/unlock',{link:epubs[0].l});
      let link=generado.link;
      if(generado.delayed){
        _libAvance(est,id,'AllDebrid · Preparando el enlace',0,0);
        for(let i=0;i<24;i++){
          await new Promise(ok=>setTimeout(ok,5000));
          const d=await pedir('/link/delayed',{id:String(generado.delayed)});
          if(+d.status===2){ link=d.link; break; }
          if(+d.status!==1) throw Error('enlace');
          if(i===23) throw Error('espera');
        }
      }
      if(typeof link==='string') link=link.replace(/^http:/i,'https:');
      if(!/^https:\/\//i.test(link)) throw Error('enlace');
      _libAvance(est,id,'Recibiendo EPUB',0,0);
      let r;
      try{ r=await fetch(link,{signal,credentials:'omit',referrerPolicy:'no-referrer'}); }
      catch(e){ signal.throwIfAborted(); padre.enlace=link; throw Error('navegador'); }
      if(!r.ok || !r.body) throw Error('enlace');
      return r;
    }
    function _libOriginal(id){ const p = _libJson(`/stream/libro/${encodeURIComponent(id)}.json`); p.then(j=>{ if(j.fallos?.length) _libC.delete(`/stream/libro/${encodeURIComponent(id)}.json`); }).catch(()=>{}); return p; }
    const _libTam = b=>!b ? '' : b<1048576 ? Math.max(1, Math.round(b/1024))+' KB' : (b/1048576).toFixed(1).replace('.',',')+' MB';

    // ══ DESCARGAS: el archivo se queda en este aparato ═══════════════════
    let _libBD = null; const _libBajados = new Map(), _libBajando = new Map();
    function _libDb(){ return _libBD || (_libBD = new Promise((ok, mal)=>{ const r = indexedDB.open('cinemood-libros', 1); r.onupgradeneeded = ()=>r.result.createObjectStore('libros', {keyPath:'k'}); r.onsuccess = ()=>ok(r.result); r.onerror = ()=>{ _libBD = null; mal(r.error); }; })); }
    async function _libDbHacer(modo, f){ const db = await _libDb(); return new Promise((ok, mal)=>{ const tx = db.transaction('libros', modo), r = f(tx.objectStore('libros')); tx.oncomplete = ()=>ok(r && r.result); tx.onerror = tx.onabort = ()=>mal(tx.error); }); }
    const _libClave = id=>_lsPerfil('')+id;
    async function libDescargas(){ try{ const l = (await _libDbHacer('readonly', s=>s.getAll())||[]).filter(x=>x.de===_lsPerfil('')); _libBajados.clear(); l.forEach(x=>_libBajados.set(x.libro.id, x)); return l.sort((a,b)=>b.t-a.t); }catch(e){ return []; } }
    // La fuente que se elige sola: la mejor edición en español que se pueda descargar
    const _libMejor = l=>(l||[]).find(f=>f.idioma==='Español' && _libPuede(f));

    // Tocar el botón de un libro: lo baja y lo manda a Libros; si no hay una fuente clara, enseña el panel
    async function libTocar(id){
      if(/^zl:/.test(id)&&!_libBajados.has(id)&&!_libBajando.has(id))return libImportar(id);
      const x = _libReg.get(id); if(!x) return;
      if(! _libBajados.has(id) && /^(lg:|tpb:)/.test(id) && !_libBajando.has(id))return libPanel(id);
      if(_libBajados.has(id)) return _libMovil() ? _libListo(_libBajados.get(id)) : libEnviar(id);
      const b = _libBajando.get(id); if(b){ b.corte.abort(); return; }
      const est = {corte:new AbortController(), p:0, n:0}; _libBajando.set(id, est); _libPintarB(id);
      // Misma selección que en la ficha, también para los identificadores de Gutenberg.
      let f = null;
      try{ const l=(await libFuentes(id)).streams; f=_libMejor(l); est.alternativas=l.filter(y=>y!==f && (!y.infoHash || !f.infoHash) && _libPuede(y) && y.formato==='EPUB' && y.idioma==='Español'); }catch(e){}
      if(_libBajando.get(id)!==est) return;
      if(est.corte.signal.aborted || !f){ _libBajando.delete(id); _libPintarB(id); if(!est.corte.signal.aborted) libPanel(id); return; }
      if(f.infoHash && _libRapido()){est.carrera=!!_adbClaveTorrents();est.directo=!est.carrera;}
      await _libBajar(x, f, est);
    }
    async function libBajarFuente(id, i, directo=false){
      const x = _libReg.get(id), f = window._libPan?.id===id && window._libPan.d?.streams?.[i]; if(!x || !f) return;
      if(directo){
        if(!f.infoHash || !await _confirmar('El modo P2P conecta tu dispositivo con otros usuarios. Pueden ver tu IP y recibir partes del archivo. Úsalo solo si tienes permiso para compartirlo. Mantén CineMood abierto.',{aceptar:'Usar P2P'})) return;
        if(window._libPan?.id!==id) return;
      }
      _libBajando.get(id)?.corte.abort(); const est = {corte:new AbortController(), p:0, n:0,directo}; _libBajando.set(id, est); _fhCerrar('lib-hoja'); _libPintarB(id); await _libBajar(x, f, est);
    }
    async function _libRecibir(f,est,id){
        const r = est.directo ? await _libDirecto(f,est,id) : f.infoHash ? await _libTorrent(f,est,id) : await _libPedir(f.archivo, est.corte.signal), total = Number(r.headers.get('content-length')) || f.bytes || 0, lector = r.body.getReader(), trozos = []; let n = 0, t = 0;
        for(;;){ const {value, done} = await lector.read(); if(done) break; if((f.infoHash || f.fuente==="LibGen") && n+value.length>100*1024*1024){ await lector.cancel(); throw Error('epub'); } trozos.push(value); n += value.length; est.n = n; est.p = total ? Math.min(99, Math.floor(n/total*100)) : 0; if(Date.now()-t>120){ t = Date.now(); _libAvance(est,id,est.directo ? "Guardando EPUB" : "Descargando al dispositivo",n,total); } }
        const pdf = f.formato==='PDF', blob = new Blob(trozos, {type: pdf ? 'application/pdf' : 'application/epub+zip'}), ini = await blob.slice(0,4).text();
        if((f.infoHash || ['Elejandría','Ganso y Pulpo','LibGen'].includes(f.fuente)) && !(await blob.slice(0,256).text()).includes('application/epub+zip')) throw Error('roto');
        if(n<500 || !(pdf ? ini.startsWith('%PDF') : ini.startsWith('PK'))) throw new Error('roto');
        est.corte.signal.throwIfAborted();
        return {blob,pdf,n,via:f.infoHash ? (est.directo?'P2P':'AllDebrid') : ''};
    }
    async function _libCompetir(f,est,id){
      const signal=est.corte.signal;
      signal.throwIfAborted();
      const vias=[false,true].map(directo=>({directo,corte:new AbortController(),detalle:directo?'Iniciando P2P':'Consultando AllDebrid'}));
      const detener=()=>vias.forEach(v=>v.corte.abort());
      signal.addEventListener('abort',detener,{once:true});
      const actualizar=()=>{
        if(signal.aborted||_libBajando.get(id)!==est) return;
        est.detalle=vias.map(v=>v.detalle).join('  /  ');
        const avances=vias.filter(v=>!v.fallo && v.porcentaje!=null).map(v=>v.porcentaje);
        est.porcentaje=avances.length?Math.max(...avances):null;
        _libPintarB(id);
      };
      actualizar();
      try{
        return await Promise.any(vias.map(async v=>{
          v.actualizar=actualizar; v.padre=est;
          v.alternativas=est.alternativas;
          try{return await _libRecibir(f,v,id);}
          catch(e){
            if(!v.corte.signal.aborted){
              v.fallo=true; v.detalle=(v.directo?'P2P':'AllDebrid')+' sin resultado';actualizar();
            }
            throw e;
          }
        }));
      }catch(e){
        signal.throwIfAborted();
        throw e.errors?.[0]||Error('ambas');
      }finally{
        signal.removeEventListener('abort',detener);
        detener();
      }
    }
    // El navegador puede guardar un enlace externo aunque no deje leer sus bytes a la web.
    function _libExterno(x){
      const url=_libEnlaces.get(_libClave(x.id));
      if(!url || !/^https:\/\//i.test(url)) return;
      const h=_fhAbrir('lib-externo',`<h3 class="au-h">${_escHtml(x.n)}</h3>
        <p class="lib-nota">El navegador no ha podido recibir el EPUB dentro de CineMood. Pulsa Descargar EPUB y confirma la descarga en el navegador.</p>
        <a class="cta-btn ep-play" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Descargar EPUB</a>
        <p class="lib-nota">En iPhone, abre Archivos → Descargas y toca el EPUB para leerlo en Libros. También puedes añadirlo aquí.</p>
        <button type="button" class="cta-btn cta-sec">Importar desde Archivos</button>`, 'au-alta',{tit:'Enlace de AllDebrid disponible'});
      h.querySelector('a').href=url;
      h.querySelector('button.cta-sec').onclick=()=>libImportar(x.id);
    }
    function libImportar(id,desdeZ=false){
      const x=_libReg.get(id), perfil=_lsPerfil('');
      if(!x || _libBajando.has(id)) return;
      const input=document.createElement('input');
      input.type='file'; input.accept='.epub,application/epub+zip';
      input.onchange=async()=>{
        const archivo=input.files?.[0];
        if(!archivo || perfil!==_lsPerfil('') || _libBajando.has(id)) return;
        try{
          const recibido=await _libArchivo(archivo);
          if(perfil!==_lsPerfil('') || _libBajando.has(id)) return;
          if(_libBajados.has(id) && !await _confirmar('¿Sustituir la copia guardada de «'+x.n+'» por el archivo seleccionado?',{aceptar:'Sustituir'})) return;
          if(perfil!==_lsPerfil('') || _libBajando.has(id)) return;
          if(desdeZ)x.n=archivo.name.replace(/\.epub$/i,'').trim().slice(0,160)||x.n;
          _fhCerrar('lib-externo');
          const est={corte:new AbortController(),fase:'Guardando EPUB',recibido};
          _libBajando.set(id,est); _libPintarB(id);
          await _libBajar(x,{fuente:'Archivos',formato:'EPUB',idioma:''},est);
          if(desdeZ&&perfil===_lsPerfil('')&&_libBajados.has(id))libroAbrir(id);
        }catch{ _aviso('Selecciona un EPUB válido de hasta 100 MB.',true); }
      };
      input.click();
    }
    async function _libArchivo(archivo){
      if(!/\.epub$/i.test(archivo.name) || archivo.size<500 || archivo.size>100*1024*1024) throw Error('epub');
      const inicio=await archivo.slice(0,256).text();
      if(!inicio.startsWith('PK\x03\x04') || !inicio.includes('application/epub+zip')) throw Error('roto');
      return {blob:archivo.slice(0,archivo.size,'application/epub+zip'),pdf:false,n:archivo.size,via:''};
    }
    async function _libBajar(x, f, est){
      const id = x.id, perfil = _lsPerfil(''); let bien = false;
      est.perfil=perfil;
      _libEnlaces.delete(_libClave(id));
      libMiosPintar();
      try{
        navigator.storage?.persist?.().catch(()=>{});
        const {blob,pdf,n,via}=est.recibido || await (est.carrera ? _libCompetir(f,est,id) : _libRecibir(f,est,id));
        const nombre = [x.n, x.a].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0,110)+(pdf ? '.pdf' : '.epub');
        if(_lsPerfil('')!==perfil) throw new DOMException('Perfil cambiado','AbortError');
        const d = {k:_libClave(id), de:perfil, libro:x, fuente:f.fuente+(via?' · '+via:''), formato:f.formato, idioma:f.idioma, nombre, blob, tam:n, t:Date.now()};
        if(_libBajando.get(id)!==est) return;
        est.corte.signal.throwIfAborted();
        try{ await _libDbHacer('readwrite', s=>s.put(d)); }
        catch(e){ throw Error(e?.name==='QuotaExceededError'?'espacio':'almacen'); }
        if(_lsPerfil('')!==perfil) throw new DOMException('Perfil cambiado','AbortError');
        if(_libBajando.get(id)!==est) return;
        _libBajados.set(id,d); bien=true; _libAnotar(id,null);
      }catch(e){
        if(/^AD_(MAGNET_INVALID_ID|ESTADO_)/.test(e.message)) est.recibo=null;
        if(!['espacio','almacen'].includes(e.message) && !est.corte.signal.aborted && e.name!=='AbortError' && _libBajando.get(id)===est && perfil===_lsPerfil('') && est.alternativas?.length && navigator.onLine!==false){
          const siguiente=est.alternativas.shift();
          est.directo=est.carrera=false;
          if(siguiente.infoHash && _libRapido()){est.carrera=!!_adbClaveTorrents();est.directo=!est.carrera;}
          est.p=est.n=0; est.detalle='';est.porcentaje=null; est.fase='Otra fuente'; _libPintarB(id);
          _aviso('Probando con '+siguiente.fuente+'…');
          return _libBajar(x,siguiente,est);
        }
        if(_libBajando.get(id)===est && perfil===_lsPerfil('')){
          if(est.corte.signal.aborted) _libAnotar(id,null);
          else {
            const mensaje=_libMotivo(e,est);
            const recibo=est.recibo;
            _libAnotar(id,{n:x.n,a:x.a,...recibo,externo:!!est.enlace,mensaje});
            if(est.enlace){
              _libEnlaces.set(_libClave(id),est.enlace);
              _libExterno(x);
            }else _aviso(mensaje,true);
          }
        }
      }
      if(_libBajando.get(id)===est) _libBajando.delete(id); _libPintarB(id); libMiosPintar(); if(!bien) return;
      if(_libMovil()) _libListo(_libBajados.get(id)); else if(est.recibido) _aviso('EPUB guardado en Mis libros.'); else { _aviso('Se ha descargado. Disponible en Mis libros.'); libEnviar(id,true); }
    }
    function _libMotivo(e,est){
      if(navigator.onLine===false) return 'Sin conexión. Vuelve a intentarlo cuando tengas red.';
      const razones={
        clave:'Revisa la configuración de AllDebrid.', AD_MAGNET_INVALID_ID:'La solicitud ha caducado. Vuelve a descargar.',
        AD_ESTADO_15:'AllDebrid no ha encontrado usuarios que compartan el archivo.',
        AD_AUTH_BAD_APIKEY:'AllDebrid ha rechazado la clave.', AD_MAGNET_TOO_MANY_ACTIVE:'Se ha alcanzado el límite de descargas de AllDebrid.',
        AD_MAGNET_MUST_BE_PREMIUM:'AllDebrid requiere una cuenta premium.', AD_MUST_BE_PREMIUM:'AllDebrid requiere una cuenta premium.',
        navegador:'El navegador no ha podido recibir el EPUB dentro de CineMood. Usa la descarga externa o importa el archivo.',
        enlace:'AllDebrid no ha entregado un enlace válido.', espera:'Sigue pendiente en AllDebrid. Pulsa Descargar para volver a comprobarlo.',
        espacio:'No queda espacio para guardar el libro.', almacen:'No se ha podido guardar el libro en este dispositivo.',
        sinpares:'P2P sin avance durante 45 s. Prueba otra fuente.', webrtc:'Este navegador no ha podido iniciar WebTorrent.',
        p2p:'Conexión P2P interrumpida.', epub:'Se necesita un único EPUB de hasta 100 MB.',
        torrent:'AllDebrid no ha confirmado la solicitud.', roto:'El archivo recibido no es válido. Prueba otra fuente.'
      };
      return razones[e.message] || (/^AD_[A-Z_0-9]+$/.test(e.message) ? 'AllDebrid · '+e.message.slice(3) :
        est.recibo?'No se ha podido completar la descarga de AllDebrid. Pulsa Descargar para continuar.':
        est.fase==='Contactando con AllDebrid'?'No se ha recibido confirmación de AllDebrid.':'Se ha interrumpido la descarga. Prueba otra vez o elige otra fuente.');

    }
    // En el iPhone, el menú Compartir lo mete en Libros. iOS solo deja abrirlo justo después de un toque:
    // si la descarga ha tardado, se enseña la hoja con el botón.
    const _libMovil = ()=>matchMedia('(pointer:coarse)').matches;
    async function libEnviar(id, sola, guardar=false){
      const d = _libBajados.get(id); if(!d) return; const a = new File([d.blob], d.nombre, {type:d.blob.type});
      if(!guardar && _libMovil() && navigator.canShare && navigator.canShare({files:[a]})){
        if(sola && navigator.userActivation && !navigator.userActivation.isActive) return _libListo(d);
        try{ await navigator.share({files:[a]}); _fhCerrar('lib-listo'); }catch(e){ if(e.name!=='AbortError') _libListo(d); }
        return;
      }
      if(sola && _libMovil()) return _libListo(d);
      const u = URL.createObjectURL(a), e = document.createElement('a'); e.href = u; e.download = d.nombre; document.body.append(e); e.click(); e.remove(); setTimeout(()=>URL.revokeObjectURL(u), 60000); _aviso('Descarga solicitada.');
    }
    function _libListo(d){
      const i = _escHtml(d.libro.id);
      _fhAbrir('lib-listo', `<div class="ep-h lib-h">${libArte(d.libro)}<div><b>${_escHtml(d.libro.n)}</b><small>${[d.libro.a, d.formato, _libTam(d.tam), d.fuente].filter(Boolean).map(_escHtml).join(' · ')}</small></div></div>
        <button type="button" class="cta-btn ep-play" onclick="libEnviar('${i}')">Abrir</button>
        <button type="button" class="cta-btn cta-sec" onclick="libEnviar('${i}',false,true)">Guardar ${_escHtml(d.formato)} en el dispositivo</button><p class="lib-nota">En iPhone elige Libros en el menú Compartir. Si no aparece, pulsa Más o guarda el archivo en Archivos.</p>`, 'au-alta', {tit:'Se ha descargado', ico:_AUI.hecho, color:'#3ecf8e'});
    }
    async function libBorrar(id){
      const d = _libBajados.get(id); if(!d || !await _confirmar(`¿Quitar «${d.libro.n}» de tus descargas? Si ya está en Libros, allí se queda.`, {aceptar:'Quitar', peligro:true})) return;
      try{ await _libDbHacer('readwrite', s=>s.delete(_libClave(id))); }catch(e){} _libBajados.delete(id); _libPintarB(id); libMiosPintar();
    }
    // El botón, igual en todas partes
    function _libBTxt(id){
      if(/^zl:/.test(id)&&!_libBajados.has(id)&&!_libBajando.has(id))return "Importar EPUB";
      if(/^(lg:|tpb:)/.test(id)&&!_libBajados.has(id)&&!_libBajando.has(id))return "Ver descarga";
      const b = _libBajando.get(id); if(b) return `${_auIco('x')}${b.detalle ? 'Cancelar' : b.p ? b.p+' %' : b.n ? _libTam(b.n) : b.fase || 'Buscando'}`;
      return _libBajados.has(id) ? `${_auIco('libro')}${_libMovil() ? 'Abrir o guardar' : 'Guardar archivo'}` : `${_auIco('bajar')}Descargar`;
    }
    const libBoton = (id, clase)=>`<button type="button" class="${clase} lib-b" data-lib-b="${_escHtml(id)}" onclick="event.stopPropagation();libTocar('${_escHtml(id)}')"><span>${_libBTxt(id)}</span></button>`;
    function _libPintarB(id){
      const activo=_libBajando.get(id);
      if(activo) document.querySelectorAll('[data-lib-estado]').forEach(n=>{
        if(n.dataset.libEstado===id) n.textContent=[activo.detalle||activo.fase,activo.recibo?.mid?'AllDebrid #'+activo.recibo.mid:''].filter(Boolean).join(' · ');
      });
      const bloque=document.getElementById('lf-avance');
      if(bloque && bloque.dataset.libId===id){
        const b=_libBajando.get(id), barra=bloque.querySelector('progress');
        const r=_libHistorial().find(r=>r.id===id), mid=b?.recibo?.mid||r?.mid;
        const caducado=r?.externo&&!_libEnlaces.has(_libClave(id));
        const texto=b ? b.detalle||b.fase||'Buscando fuentes…' : (caducado?'Pulsa Descargar para renovar el enlace o importa el EPUB si ya lo guardaste.':r?.mensaje)||(_libBajados.has(id)?'Se ha descargado · Mis libros':'');
        bloque.hidden=!texto;
        bloque.querySelector('span').textContent=[texto,mid?'AllDebrid #'+mid:''].filter(Boolean).join(' · ');
        barra.style.display=b?'block':'none';
        const a=bloque.querySelector('a'), url=_libEnlaces.get(_libClave(id));
        bloque.querySelector('button').hidden=!!b||!r;
        a.hidden=!!b||!url;
        a.style.display=a.hidden?'none':'';
        const importar=bloque.querySelector('button');
        importar.style.display=importar.hidden?'none':'';
        a.parentElement.style.display=a.hidden&&importar.hidden?'none':'';
        if(!a.hidden) a.href=url; else a.removeAttribute('href');
        if(b?.porcentaje==null) barra.removeAttribute('value');else barra.value=b.porcentaje;
        document.getElementById('lf-fuentes').hidden=!!texto;
      }
      document.querySelectorAll(`[data-lib-b="${CSS.escape(id)}"]`).forEach(b=>{ b.firstElementChild.innerHTML = _libBTxt(id); b.setAttribute('aria-label', _libBajando.has(id) ? 'Cancelar la descarga' : b.textContent); }); }

    // ══ PANEL DE FUENTES: el mismo que el de las películas ═══════════════
    async function libPanel(id){
      const x = _libReg.get(id); if(!x) return; const P = window._libPan = {id, d:null, f:'todas'};
      _fhAbrir('lib-hoja', `<div class="ep-h lib-h">${libArte(x)}<div><b>${_escHtml(x.n)}</b><small>${_escHtml([x.a, x.y>0 ? x.y : ''].filter(Boolean).join(' · '))}</small></div></div><div id="lib-pan"><div class="fte-cargando" role="status"><span class="fte-spin" aria-hidden="true"></span><span>Buscando ediciones en los catálogos</span></div></div>`, 'au-alta', {tit:'Elegir fuente', ico:_AUI.libro, color:'#3ecf8e'});
      try{ const d = await libFuentes(id); if(window._libPan!==P) return; P.d = d; _libPanPintar(); }
      catch(e){ if(window._libPan===P) document.getElementById('lib-pan').innerHTML = _auFallo(e, `libPanel('${_escHtml(id)}')`); }
    }
    async function libCopiarTitulo(){
      const titulo = _libReg.get(window._libPan?.id)?.n;
      if(!titulo) return;
      try{ await navigator.clipboard.writeText(titulo); _aviso('Título copiado.'); }
      catch{ _aviso('No se pudo copiar el título.',true); }
    }
    function _libPanPintar(){
      const P = window._libPan, el = document.getElementById('lib-pan'); if(!P?.d || !el) return; const l = P.d.streams||[], i = _escHtml(P.id);
      const F = [['todas','Todas',()=>true],['es','Español',f=>f.idioma==='Español'],['en','Inglés',f=>f.idioma==='Inglés'],['EPUB','EPUB',f=>f.formato==='EPUB'],['PDF','PDF',f=>f.formato==='PDF']].map(([k,n,t])=>[k,n,t,l.filter(t).length]).filter(x=>x[3] && (x[0]==='todas' || x[3]<l.length));
      const pasa = (F.find(x=>x[0]===P.f)||[0,0,()=>true])[2], mejor = _libMejor(l);
      el.innerHTML = (l.some(f=>f.infoHash)||_libRapido() ? `<button type="button" class="fte-chip${_libRapido()?' on':''}" aria-pressed="${_libRapido()}" onclick="libModoRapido()">El más rápido · ${_libRapido()?'Activado':'Activar'}</button>` : '') + _libResumen(P.d) + (l.length ? `${F.length>1 ? `<div class="fte-chips lib-chips" role="group" aria-label="Filtrar">${F.map(([k,n,,c])=>`<button type="button" class="fte-chip${k===P.f ? ' on' : ''}" aria-pressed="${k===P.f}" onclick="window._libPan.f='${k}';_libPanPintar()">${n} ${c}</button>`).join('')}</div>` : ''}<div class="lib-fuentes">${l.map((f,k)=>pasa(f) ? `<article class="fte-card${f===mejor ? ' mejor' : ''}"><div class="fte-tags">${f===mejor ? '<span class="fte-tag ok">Recomendada</span>' : ''}<span class="fte-tag q">${_escHtml(f.formato)}</span><span class="fte-tag${f.idioma==='Español' ? ' es' : ''}">${_escHtml(f.idioma)}</span>${f.bytes ? `<span class="fte-tag">${_libTam(f.bytes)}</span>` : ''}${f.escaneado ? '<span class="fte-tag">Escaneado</span>' : ''}</div><h4 class="fte-card-tit">${_escHtml(_libTitulo(f.titulo))}</h4><p class="fte-card-origen">${_escHtml(f.fuente)}${f.infoHash ? ' · Torrent' : ''}</p><div class="fte-card-acc">${(!f.infoHash||_adbClaveTorrents()) ? `<button type="button" class="cta-btn" onclick="libBajarFuente('${i}',${k})">${f.infoHash?'AllDebrid':'Descargar'}</button>` : '<span>AllDebrid sin configurar</span>'}${f.infoHash ? `<button type="button" class="cta-btn cta-sec" onclick="libBajarFuente('${i}',${k},true)">P2P directo · Beta</button>` : ''}${/^https:/.test(f.web||'') ? `<a class="lib-web" href="${_escHtml(f.web)}" target="_blank" rel="noopener">Ver en la web</a>` : ''}</div></article>` : '').join('')}</div>` : `<p class="au-vacio">No se ha encontrado ninguna descarga.</p>`)
        + (P.d.fallos?.length ? `<p class="lib-nota">Sin respuesta de ${_escHtml(P.d.fallos.join(' y '))}. <button type="button" class="au-todo" onclick="libPanel('${i}')">Reintentar</button></p>` : '')
        + `<h3 class="au-h">Búsqueda manual en español</h3>
        <button type="button" class="au-todo" onclick="libCopiarTitulo()">Copiar título</button>
        <div class="au-ops">
          <a class="au-op" href="https://ww3.lectulandia.co/" target="_blank" rel="noopener noreferrer">Lectulandia<small>Buscar en su web ↗</small></a>
          <a class="au-op" href="https://ebiblioteca.org/lecturas/" target="_blank" rel="noopener noreferrer">eBiblioteca<small>Buscar en su web ↗</small></a>
          <a class="au-op" href="https://www.elejandria.com/" target="_blank" rel="noopener">Elejandría<small>Buscar en su web ↗</small></a>
          <a class="au-op" href="https://gansoypulpo.com/" target="_blank" rel="noopener noreferrer">Ganso y Pulpo<small>Catálogo completo ↗</small></a>
          <a class="au-op" href="https://bnedigital.bne.es/" target="_blank" rel="noopener">Biblioteca Nacional de España<small>Buscar en su web ↗</small></a>
        </div>${(()=>{ const pr = (P.d.enlaces||[]).filter(e=>e.tipo==='prestamo' && /^https:/.test(e.url)); return pr.length ? `<h3 class="au-h">Préstamo</h3><div class="au-ops">${pr.map(e=>`<a class="au-op" href="${_escHtml(e.url)}" target="_blank" rel="noopener">${_escHtml(e.donde)}<small>${_escHtml(e.texto)} ›</small></a>`).join('')}</div>` : ''; })()}`;
    }

    // ══ MIS LIBROS ═══════════════════════════════════════════════════════
    const LIB_ESTADOS = [['pend','Pendiente'],['ley','Leyendo'],['fin','Leído']];
    const libEstado = id=>auLeer('libros', []).find(x=>x.id===id)?.e || '';
    function libMarcar(id, e){
      const x = _libReg.get(id); if(!x) return; const l = auLeer('libros', []), i = l.findIndex(y=>y.id===id), quita = i>=0 && l[i].e===e; if(i>=0) l.splice(i,1); if(!quita) l.unshift({...x, e, t:Date.now()});
      auGuardar('libros', l.slice(0,500)); _aviso(quita ? 'Quitado de Mis libros.' : `En Mis libros: ${LIB_ESTADOS.find(y=>y[0]===e)[1].toLowerCase()}.`); const s = libEstado(id);
      document.querySelectorAll(`[data-lib-e="${CSS.escape(id)}"]`).forEach(b=>{ const si = b.dataset.e ? b.dataset.e===s : !!s; b.classList.toggle(b.dataset.e ? 'activo' : 'on', si); b.setAttribute('aria-pressed', String(si)); }); _libPintarMios(); libMiosPintar();
    }
    const libCorazon = id=>libMarcar(id, libEstado(id)||'pend');
    async function libMiosPintar(){
      const s = document.getElementById('p-libros-mios'); if(!s?.classList.contains('activa')) return; const T = [['baj','Descargados'],...LIB_ESTADOS.map(([k,n])=>[k, k==='ley' ? n : n+'s'])], t = window._libT||'baj', c = document.getElementById('lm-lista');
      document.getElementById('lm-tabs').innerHTML = T.map(([k,n])=>`<button type="button" class="noche-chip${k===t ? ' activo' : ''}" aria-pressed="${k===t}" onclick="window._libT='${k}';libMiosPintar()">${n}</button>`).join('');
      const vacio = x=>`<div class="au-fallo"><p>${x}</p><button type="button" class="ml-secundario" onclick="casaIr('ya')">Ver libros para descargar</button></div>`;
      if(t!=='baj'){ const l = _libApuntar(auLeer('libros', []).filter(x=>x.e===t)); c.innerHTML = l.length ? `<div class="au-rejilla">${l.map(x=>libCard(x)).join('')}</div>` : vacio('Marca un libro en su ficha y lo tendrás aquí.'); return; }
      const perfil=_lsPerfil(''); const l = await libDescargas(); if(perfil!==_lsPerfil('') || (window._libT||'baj')!=='baj') return; _libApuntar(l.map(x=>x.libro));
      const enCurso=[..._libBajando].filter(([,b])=>b.perfil===_lsPerfil('')).map(([id,b])=>({id,n:_libReg.get(id)?.n,mensaje:b.detalle||b.fase||'Descargando…',mid:b.recibo?.mid}));
      const pendientes=[...enCurso,..._libHistorial().filter(r=>!_libBajando.has(r.id))];
      c.replaceChildren();
      for(const r of pendientes){
        const fila=document.createElement('button');
        fila.type='button'; fila.className='au-fila-b';
        fila.innerHTML='<span class="au-fila-t"><b></b><small></small></span>';
        fila.querySelector('b').textContent=r.n||'Libro';
        const nota=fila.querySelector('small');
        nota.dataset.libEstado=r.id;
        nota.textContent=[r.mensaje,r.mid?'AllDebrid #'+r.mid:''].filter(Boolean).join(' · ');
        fila.onclick=()=>{ if(!_libReg.has(r.id)) _libApuntar([{id:r.id,n:r.n,a:r.a,l:''}]); libroAbrir(r.id); };
        c.append(fila);
      }
      c.insertAdjacentHTML('beforeend', l.length ? `<p class="au-sub">${l.length} ${l.length===1 ? 'libro' : 'libros'} · ${_libTam(l.reduce((a,x)=>a+x.tam,0))} en este aparato</p>${l.map(d=>{ const i = _escHtml(d.libro.id); return `<div class="au-fila lib-fila"><button type="button" class="au-fila-b" onclick="libroAbrir('${i}')">${libArte(d.libro)}<span class="au-fila-t"><b>${_escHtml(d.libro.n)}</b><small>${[d.libro.a, d.formato, _libTam(d.tam)].filter(Boolean).map(_escHtml).join(' · ')}</small></span></button><button type="button" class="au-ico au-redondo" aria-label="${_libMovil() ? 'Abrir o compartir' : 'Guardar archivo'}" onclick="libEnviar('${i}')">${_auIco('compartir')}</button><button type="button" class="au-ico" aria-label="Quitar ${_escHtml(d.libro.n)}" onclick="libBorrar('${i}')">${_auIco('x')}</button></div>`; }).join('')}` : pendientes.length?'':vacio('Los libros que descargues se quedan aquí, también sin conexión.'));
    }

    // ══ PIEZAS ═══════════════════════════════════════════════════════════
    const libArte = (x, clase)=>`<span class="lib-p ${clase||''}">${auArte({n:x.n, l:clase==='disco' || clase==='media' ? x.l : (x.l||'').replace(/-L\.jpg$/, '-M.jpg')}, clase==='disco' ? 'disco' : '')}</span>`;
    const libCard = x=>`<div class="au-card lib" role="button" tabindex="0" onclick="libroAbrir('${_escHtml(x.id)}')" aria-label="${_escHtml(x.n)}, de ${_escHtml(x.a)}">${libArte(x)}<b>${_escHtml(x.n)}</b><small>${_escHtml(x.a)}</small></div>`;
    const _libHuecos = n=>'<span class="au-hueco lib"></span>'.repeat(n);
    // Cuadrícula sin fin
    async function _libRejilla(el, cat, extra, vigente){
      const {l, sig} = await libCatalogo(cat, extra); if(!vigente()) return; const clave = x=>_pN(x.n)+'|'+_pN(x.a).split(' ').slice(-1)[0], v = new Set(l.map(clave)); let salto = sig;
      if(!l.length){ el.outerHTML = '<p class="au-vacio">No hay libros aquí.</p>'; return; }
      el.innerHTML = l.map(libCard).join('');
      auMas(el, async ()=>{ const r = await libCatalogo(cat, {...extra, skip:salto}); if(!vigente()) return true; salto = r.sig; const n = r.l.filter(x=>!v.has(clave(x)) && v.add(clave(x))); el.insertAdjacentHTML('beforeend', n.map(libCard).join('')); return !r.l.length; });
    }

    // ══ PORTADA ══════════════════════════════════════════════════════════
    async function _libFila(el, tit, cat, extra, rank, accion){
      el.innerHTML = `<div class="desc-fila">${auFilaCab(tit)}<div class="desc-scroll">${_libHuecos(5)}</div></div>`;
      try{ const {l} = await libCatalogo(cat, extra); el.innerHTML = l.length ? `<div class="desc-fila">${auFilaCab(tit, '', accion)}<div class="desc-scroll${rank ? ' rank' : ''}">${l.slice(0, rank ? 10 : 24).map((x,k)=>rank ? `<div class="rank-c"><i aria-hidden="true">${k+1}</i>${libCard(x)}</div>` : libCard(x)).join('')}</div></div>` : ''; }catch(e){ el.innerHTML = ''; }
    }
    async function _libPintar(){
      const d = document.getElementById('lib-dial'), c = document.getElementById('lib-cuerpo'); _casaPerfil(d, 'lib-cuerpo');
      if(!d.childElementCount) d.innerHTML = _dialHtml('lib-dial','libro');
      document.getElementById('lib-dial-sal').textContent = _saludo()+'. Elige y llévatelo.';
      if(!c.childElementCount){
        c.innerHTML = `<div id="lib-mios"></div><div id="lib-top"></div><div class="desc-fila">${auFilaCab('¿Qué te apetece leer?')}<div class="animos">${LIB_ANIMOS.map(m=>_animo(m,'libAnimo')).join('')}</div></div>
          ${LIB_PORTADA.map((_,k)=>`<div id="lib-f${k}"></div>`).join('')}
          <p class="au-pie">Listas de <a href="https://books.apple.com/es" target="_blank" rel="noopener">Apple Books</a> España.</p>`;
        LIB_PORTADA.forEach(([n,g,rank],k)=>{ const el = document.getElementById('lib-f'+k), fila = el=>_libFila(el, n, g==='gratis' ? 'gratis' : 'tema', g==='gratis' ? {} : {genre:g}, rank, `libTema('${g}','${n}')`); k<2 ? fila(el) : auPerezosa(el, fila); });
      }
      libDescargas().then(l=>{ l.forEach(x=>{ if(!_libReg.has(x.libro.id)) _libReg.set(x.libro.id, x.libro); _libPintarB(x.libro.id); }); _libPintarMios(); });
      if(d.dataset.k===_hoyISO()) return; d.dataset.k = _hoyISO();
      try{
        const {l} = await libCatalogo('leidos'); if(!l.length) throw new Error('vacio');
        // El dial cambia cada día; el Top, no
        const R = _azarDia('libros'), q = l.slice(0,40).map((x,i)=>[x, i*.6+R()*14]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]).slice(0,14);
        auDial(d, q, {i:0, arte:x=>libArte(x,'disco'), centro:x=>_libInfo(x), toca:x=>libroAbrir(x.id)});
        document.getElementById('lib-top').innerHTML = `<div class="desc-fila">${auFilaCab('Los más vendidos', '', "libTema('','Los más vendidos')")}<div class="desc-scroll rank">${l.slice(0,10).map((x,k)=>`<div class="rank-c"><i aria-hidden="true">${k+1}</i>${libCard(x)}</div>`).join('')}</div></div>`;
      }catch(e){ d.dataset.k = ''; document.getElementById('lib-dial-info').innerHTML = _auFallo(e, '_libPintar()'); }
    }
    function _libInfo(x){
      const i = _escHtml(x.id), g = !!libEstado(x.id);
      document.getElementById('lib-dial-info').innerHTML = `<h2 onclick="libroAbrir('${i}')">${_escHtml(x.n)}</h2><p>${_escHtml(x.a)}</p><div class="dial-bot"><button type="button" class="au-ico au-fav${g ? ' on' : ''}" data-lib-e="${i}" aria-pressed="${g}" aria-label="Guardar en Mis libros" onclick="libCorazon('${i}')">${_auIco('corazon')}</button>${libBoton(x.id,'dial-play')}<button type="button" class="au-ico" aria-label="Elegir fuente" onclick="libPanel('${i}')">${_auIco('lista')}</button></div>`;
    }
    function _libPintarMios(){
      const e = document.getElementById('lib-mios'); if(!e) return; const v = new Set(), l = _libApuntar([...auLeer('libros', []).filter(x=>x.e==='ley'), ...[..._libBajados.values()].sort((a,b)=>b.t-a.t).map(x=>x.libro), ...auLeer('libros', []).filter(x=>x.e==='pend')].filter(x=>!v.has(x.id) && v.add(x.id)).slice(0,20));
      e.innerHTML = l.length ? `<div class="desc-fila">${auFilaCab('Tus libros', '', "casaIr('lista')")}<div class="desc-scroll">${l.map(libCard).join('')}</div></div>` : '';
    }

    // ══ AL MOMENTO, TEMAS Y EXPLORAR ═════════════════════════════════════
    async function _libYa(){
      const e = document.getElementById('ly-r'); if(e.dataset.ok) return; e.dataset.ok = '1'; e.innerHTML = _libHuecos(9);
      try{ await _libRejilla(e, 'libres', {}, ()=>true); }catch(x){ delete e.dataset.ok; e.innerHTML = `<div class="lib-todo">${_auFallo(x, '_libYa()')}</div>`; }
    }
    let _ltN = 0;
    async function libTema(g, n){
      const t = ++_ltN; if(!document.getElementById('p-libros-lista').classList.contains('activa')) irA('p-libros-lista'); document.getElementById('ll-tit').textContent = n;
      const c = document.getElementById('ll-lista'); c.querySelectorAll('.au-rejilla').forEach(auMasFin); c.innerHTML = `<div class="au-rejilla" id="ll-r">${_libHuecos(9)}</div>`;
      try{ await _libRejilla(document.getElementById('ll-r'), g==='gratis' ? 'gratis' : g ? 'tema' : 'leidos', g && g!=='gratis' ? {genre:g} : {}, ()=>t===_ltN); }catch(x){ if(t===_ltN) c.innerHTML = _auFallo(x, `libTema('${g}','${n}')`); }
    }
    function libAnimo(k){ const m = LIB_ANIMOS.find(x=>x.k===k); libTema(m.g, m.n); }
    let _expLib = null;
    async function _libExplora(){
      const c = document.getElementById('lx-resto'); if(c.childElementCount) return; const X = await (_expLib || (_expLib = fetch('datos/explora-libros.json').then(r=>r.ok ? r.json() : {}).catch(()=>{ _expLib = null; return {}; })));
      c.innerHTML = `<div class="desc-fila">${auFilaCab('Temas')}<div class="temas lib-temas">${LIB_TEMAS.map(([n,g],i)=>_tema(n, X[g], `libTema('${g}','${n}')`, i, i===0 ? 'ancho' : '')).join('')}</div></div>`;
    }
    let _lqT = 0, _lqN = 0;
    function libBuscar(q){
      libExplorarIngles(q);
      clearTimeout(_lqT); q = q.trim(); const res = document.getElementById('lx-res'), resto = document.getElementById('lx-resto'), n = ++_lqN; res.querySelectorAll('.au-rejilla').forEach(auMasFin);
      if(q.length<2){ res.innerHTML = ''; resto.hidden = false; return; }
      _lqT = setTimeout(async ()=>{ resto.hidden = true; res.innerHTML = `<div class="au-rejilla" id="lx-r">${_libHuecos(9)}</div>`; try{ await _libRejilla(document.getElementById('lx-r'), 'buscar', {search:q}, ()=>n===_lqN); }catch(e){ if(n===_lqN) res.innerHTML = `<p class="au-vacio">${auError(e)}</p>`; } }, 450);
    }

    // ══ FICHA ════════════════════════════════════════════════════════════
    let _lfN = 0;
    async function libroAbrir(id){
      const x = _libReg.get(id); if(!x) return; const n = ++_lfN, i = _escHtml(id), s = libEstado(id), c = document.getElementById('lf-cuerpo'); irA('p-libro'); scrollTo(0,0);
      c.innerHTML = `<div class="pa-cab lib-cab">${x.l ? `<img class="au-hero-f" src="${_escHtml(x.l)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}${libArte(x,'media')}<div><h2${x.n.length>38 ? ' class="largo"' : ''}>${_escHtml(x.n)}</h2><p>${_escHtml(x.a)}</p><small id="lf-dato">${x.y>0 ? x.y : ''}</small></div></div>
        <div class="pa-acc">${libBoton(id,'cta-btn')}${id.startsWith('zl:')?`<a class="cta-btn cta-sec" href="${_escHtml(libZEnlace(id,x.n))}" target="_blank" rel="noopener noreferrer">Abrir Z-Library ↗</a>`:`<button type="button" class="cta-btn cta-sec" onclick="libPanel('${i}')">Elegir fuente</button>`}</div>${libPuedeTraducir()?`<details class="lib-trad"><summary>Traducir al castellano</summary><div class="lib-trad-acc"><button class="cta-btn cta-sec" type="button" onclick="libTraducirMac('${i}')">En este Mac</button><button type="button" class="cta-btn cta-sec" onclick="libColaNAS('${i}',this)">En el NAS</button></div></details>`:''}<p class="lib-nota" id="lf-fuentes" role="status">Buscando dónde está</p><div id="lf-avance" data-lib-id="${i}" class="lib-nota" hidden><span role="status"></span><progress aria-label="Progreso de la descarga" max="100" style="display:block;width:100%;accent-color:#3ecf8e;margin-top:8px"></progress><div class="pa-acc" style="margin-top:10px"><a class="cta-btn" hidden rel="noopener noreferrer" target="_blank">Descargar EPUB</a><button type="button" hidden class="cta-btn cta-sec" onclick="libImportar('${i}')">Importar desde Archivos</button></div></div>
        <div class="au-chips lib-est" role="group" aria-label="Mis libros">${LIB_ESTADOS.map(([k,t])=>`<button type="button" class="noche-chip${s===k ? ' activo' : ''}" data-lib-e="${i}" data-e="${k}" aria-pressed="${s===k}" onclick="libMarcar('${i}','${k}')">${t}</button>`).join('')}</div>
        <div id="lf-sin"><span class="au-hueco lib-tx"></span></div><section id="lf-adaptaciones" hidden></section><div id="lf-mas"></div>`;
      _libPintarB(id);
      const ok = ()=>n===_lfN;
      if(typeof adaptacionesLibro!=='undefined') adaptacionesLibro.libro(x,ok).catch(()=>{});
      libFuentes(id).then(d=>{ if(!ok()) return; const l = d.streams||[], es = l.filter(f=>f.idioma==='Español').length, e = document.getElementById('lf-fuentes');
        if(id.startsWith("zl:")){e.textContent="Z-Library · Importa un EPUB sin cifrar que puedas utilizar.";return}
        const mejor = _libMejor(l);
        e.textContent = mejor ? [mejor.fuente,mejor.formato,mejor.idioma,mejor.infoHash?(_libRapido()?(_adbClaveTorrents()?'P2P y AllDebrid':'P2P directo'):'AllDebrid'):'Descarga directa'].join(' · ') :
          es ? 'En Elegir fuente puedes probar P2P directo o configurar AllDebrid en Tú → Mis vídeos.' : l.length ? 'Otros idiomas en Elegir fuente.' :
          d.fallos.length ? 'Búsqueda incompleta. Reintenta en Elegir fuente.' : 'Sin descarga disponible en estos catálogos.';
      }).catch(e=>{ if(ok()) document.getElementById('lf-fuentes').textContent = auError(e); });
      if(/^(lg:|tpb:|zl:)/.test(id))document.getElementById('lf-sin').textContent=libIntl.get(id)?.fuente||(id.startsWith('zl:')?'Z-Library':'Edición internacional');
      else _libJson(`/meta/libro/${encodeURIComponent(id)}.json`).then(({meta:m})=>{ if(!ok()) return; const t = m.sinopsis||{}, e = document.getElementById('lf-sin');
        document.getElementById('lf-dato').textContent = [m.anio>0 ? m.anio : '', m.original ? `Título original: ${m.original}` : ''].filter(Boolean).join(' · ');
        e.innerHTML = t.texto ? `<h3>De qué va</h3><p class="lib-sin" onclick="this.classList.add('abierta')">${_escHtml(String(t.texto).replace(/\.?\s*(\.{3,}|…)\s*$/, '…'))}</p>${/^https:/.test(t.url) ? `<a class="lib-web" href="${_escHtml(t.url)}" target="_blank" rel="noopener">Seguir en ${_escHtml(t.de)}</a>` : ''}` : '';
      }).catch(()=>{ if(ok()) document.getElementById('lf-sin').innerHTML = ''; });
      if(x.a && x.a!=='Anónimo') libCatalogo('buscar', {search:x.a}).then(({l})=>{ if(!ok()) return; const k = _pN(x.a).split(' ').slice(-1)[0], v = new Set([_pN(x.n)]), r = l.filter(y=>y.id!==id && _pN(y.a).includes(k) && !_pN(y.n).startsWith(_pN(x.n)) && !v.has(_pN(y.n)) && v.add(_pN(y.n))); if(r.length>1) document.getElementById('lf-mas').innerHTML = `<div class="desc-fila">${auFilaCab('Más de '+x.a)}<div class="desc-scroll">${r.map(libCard).join('')}</div></div>`; }).catch(()=>{});
    }

function libPuedeTraducir(){
  return sesionActual?.user?.id==='ad47446f-0c28-475f-8b74-362b908bec24' &&
    ['774056ea-3002-425d-86bf-f07f07ca7824','b0f417cd-c7ea-46d4-9a63-85b3a9ba7697'].includes(perfilActivo);
}
function libTraducirMac(id){
  if(!libPuedeTraducir()) return;
  const perfil=perfilActivo, origin='http://127.0.0.1:8765';
  const w=window.open(origin,'_blank');
  if(!w) return _aviso('Permite abrir la ventana del traductor.');
  const valid=()=>libPuedeTraducir()&&perfilActivo===perfil;
  function stop(){
    clearInterval(check);window.removeEventListener('message',receive);
    window.removeEventListener('pagehide',stop);
    if(!w.closed) w.postMessage({type:'lm-close'},origin);
  }
  async function receive(e){
    if(e.origin!==origin||e.source!==w)return;
    if(!valid())return stop();
    if(e.data==='libromood-ready'){
      const d=_libBajados.get(id);
      const book=d?.formato==='EPUB'&&d.de===_lsPerfil('')?d:null;
      w.postMessage({type:'lm-book',epub:book?.blob,name:book?.nombre},origin);
    }else if(e.data?.type==='lm-ticket'){
      try{
        const {data,error}=await sb.rpc('cm_pedir_traduccion',{p_perfil:perfil});
        if(error||!data||!valid())return stop();
        w.postMessage({type:'lm-start',ticket:data,requestId:e.data.requestId},origin);
      }catch{stop()}
    }
  }
  const check=setInterval(()=>{if(w.closed||!valid())stop()},1000);
  window.addEventListener('message',receive);
  window.addEventListener('pagehide',stop);
}

async function libColaNAS(id,btn){
  if(!libPuedeTraducir())return;
  const p=perfilActivo, d=_libBajados.get(id), ok=()=>libPuedeTraducir()&&perfilActivo===p&&btn.isConnected;
  if(!d?.blob||d.formato!=='EPUB'||d.de!==_lsPerfil(''))return _aviso('Primero descarga o importa el EPUB en este perfil.');
  btn.disabled=true;
  try{
    if(d.blob.size>104857600)throw Error('Máximo 100 MB.');
    const bytes=await crypto.subtle.digest('SHA-256',await d.blob.arrayBuffer());
    if(!ok())return;
    const huella=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
    const {data,error}=await sb.rpc('cm_libro_encolar',{p_perfil:p,p_huella:huella});
    if(!ok())return;
    if(error||!data)throw Error('No se pudo autorizar la cola.');
    const name=d.nombre.replace(/\.epub$/i,'').slice(0,55)+'--'+data+'.epub';
    const f=new File([d.blob],name,{type:'application/epub+zip'});
    btn.textContent='Guardar en la carpeta Cola del NAS';
    btn.removeAttribute('onclick');
    btn.onclick=async()=>{
      if(!ok())return;
      if(navigator.canShare?.({files:[f]})){
        try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}
      }
      const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),60000);
      _aviso('Mueve el EPUB descargado a Cola en tu NAS sin renombrarlo.');
    };
    _aviso('Autorizado. Pulsa Guardar y elige la carpeta Cola en Archivos.');
  }catch(e){_aviso(e.message,true)}finally{btn.disabled=false}
}
const libIntl = new Map();
function libExplorarIngles(query){
  const area=document.getElementById('lx-global');
  if(!area)return;
  area.replaceChildren();area.hidden=query.trim().length<2;
  if(area.hidden)return;
  libZBuscar(area,query);
  const btn=document.createElement('button'), panel=document.createElement('div');
  btn.type='button';btn.className='fte-chip';btn.textContent='Más ediciones · EPUB internacionales';
  panel.className='au-ops';panel.setAttribute('aria-live','polite');area.append(btn,panel);
  btn.onclick=async()=>{
    btn.disabled=true;panel.textContent='Consultando LibGen y The Pirate Bay…';
    try{
      const data=await _libPedir('/catalog/libro/internacional/search='+encodeURIComponent(query.trim().slice(0,95))+'.json').then(r=>r.json());
      if(!panel.isConnected)return;
      if(!Array.isArray(data.streams))throw Error();
      panel.textContent=data.fallos?.length?'Sin respuesta de '+data.fallos.join(' y '):data.streams.length?'Elige la edición. Comprueba el idioma y los permisos antes de descargar.':'Sin coincidencias en EPUB.';
      for(const f of data.streams){
        if(!/^(lg:[0-9a-f]{32}|tpb:[0-9a-f]{40})$/.test(f.id))continue;
        const row=document.createElement('button'), info=document.createElement('small');
        row.type='button';row.className='au-op';row.textContent=f.titulo;
        info.textContent=[f.autor,f.fuente,f.idioma,f.infoHash?'Torrent':'EPUB'].filter(Boolean).join(' · ');
        row.append(info);
        row.onclick=()=>{
          libIntl.set(f.id,f);
          _libApuntar([{id:f.id,n:f.titulo,a:f.autor,l:'',y:0}]);
          libroAbrir(f.id);
        };
        panel.append(row);
      }
    }catch{panel.textContent='No se pudo consultar el catálogo internacional.'}
    finally{btn.disabled=false}
  };
}

function libZUrl(q){
  const term=q.trim().slice(0,95);
  return 'https://z-lib.sk/s/'+encodeURIComponent(/^\.+$/.test(term)?'':term)+'?languages%5B%5D=english&extensions%5B%5D=epub';
}
function libZEnlace(id,title){
  const link=libIntl.get(id)?.url;
  return /^https:\/\/z-lib\.sk\/book\/\d+\/[a-z0-9]+\//i.test(link||'')?link:libZUrl(title);
}
function libZBuscar(area,query){
  const btn=document.createElement('button'), panel=document.createElement('div');
  btn.type='button';btn.className='fte-chip';btn.textContent='Z-Library · EPUB en inglés';
  panel.className='au-ops';panel.setAttribute('aria-live','polite');area.append(btn,panel);
  btn.onclick=async()=>{
    btn.disabled=true;panel.textContent='Consultando Z-Library…';
    const term=query.trim().slice(0,95);
    try{
      const data=await _libPedir('/catalog/libro/zlibrary/search='+encodeURIComponent(term)+'.json').then(r=>r.json());
      if(!panel.isConnected)return;
      if(data.unavailable||!Array.isArray(data.items))throw Error();
      panel.textContent=data.items.length?'Elige una ficha. El archivo se importa desde tu dispositivo.':'Sin coincidencias en EPUB en inglés.';
      for(const f of data.items){
        if(!/^zl:\d{1,15}$/.test(f.id))continue;
        const row=document.createElement('button'),info=document.createElement('small');
        row.type='button';row.className='au-op';row.textContent=f.titulo;
        info.textContent=[f.autor,'Z-Library',f.idioma,'EPUB'].filter(Boolean).join(' · ');
        row.append(info);
        row.onclick=()=>{
          libIntl.set(f.id,{...f,fuente:'Z-Library'});
          _libApuntar([{id:f.id,n:f.titulo,a:f.autor,l:'',y:0}]);libroAbrir(f.id);
        };
        panel.append(row);
      }
    }catch{panel.textContent='No se han podido consultar las fichas públicas. Puedes continuar en Z-Library.'}
    finally{
      btn.disabled=false;
      const link=document.createElement('a');link.href=libZUrl(term);link.className='au-op';
      link.target='_blank';link.rel='noopener noreferrer';link.textContent='Buscar en Z-Library ↗';panel.append(link);
      const imp=document.createElement('button');
      imp.type='button';imp.className='au-op';imp.textContent='Importar EPUB desde Archivos';
      imp.onclick=()=>{
        const id='zl:local-'+crypto.randomUUID();
        _libApuntar([{id,n:term,a:'',l:'',y:0}]);
        libImportar(id,true);
      };
      panel.append(imp);
    }
  };
}
