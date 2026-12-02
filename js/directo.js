// CineMood · «En directo» en la web: canales gratuitos y en abierto, reproducidos en el propio visor (HLS).
// (Se carga como script clásico: todo comparte el mismo ámbito global.)
//
// En el navegador cada canal necesita permiso CORS; los que no lo dan se avisan al intentar verlos (y el visor
// ofrece VLC). Pluto TV no se incluye aquí porque solo deja reproducir desde su propia web; está en la app de la tele.
// Las listas M3U salen de tu cuenta (las mismas de «Tú → Listas de TV»). Los favoritos se guardan en este aparato.

    const DIR_PAISES = [
  {id:"es",nombre:"España",bandera:"\ud83c\uddea\ud83c\uddf8",canales:[
    {"id": "la1", "n": "La 1", "u": "https://rtvelivestream.rtve.es/rtvesec/la1/la1_main.m3u8", "e": "RTVE", "g": "Nacionales"},
    {"id": "la2", "n": "La 2", "u": "https://rtvelivestream.rtve.es/rtvesec/la2/la2_main.m3u8", "e": "RTVE", "g": "Nacionales"},
    {"id": "24h", "n": "24 Horas", "u": "https://rtvelivestream.rtve.es/rtvesec/24h/24h_main_dvr.m3u8", "e": "RTVE", "g": "Nacionales"},
    {"id": "clan", "n": "Clan", "u": "https://rtvelivestream.rtve.es/rtvesec/clan/clan_main.m3u8", "e": "RTVE", "g": "Nacionales"},
    {"id": "tdp", "n": "Teledeporte", "u": "https://rtvelivestream.rtve.es/rtvesec/tdp/tdp_main.m3u8", "e": "RTVE", "g": "Nacionales"},
    {"id": "trece", "n": "TRECE", "u": "https://play.cdn.enetres.net/091DB7AFBD77442B9BA2F141DCC182F5021/021/playlist.m3u8", "e": "COPE", "g": "Nacionales"},
    {"id": "eltorotv", "n": "El Toro TV", "u": "https://streaming-1.eltorotv.com/lb0/eltorotv-streaming-web/index.m3u8", "e": "El Toro TV", "g": "Nacionales"},
    {"id": "bomcine", "n": "BOM Cine", "u": "https://squirrel.cdn.plenitas.pro/bomcine/hls/master.m3u8", "e": "Squirrel+", "g": "Nacionales"},
    {"id": "squirrel2", "n": "Squirrel 2", "u": "https://squirrel.cdn.plenitas.pro/squirreldos/hls/master.m3u8", "e": "Squirrel+", "g": "Nacionales"},
    {"id": "cansur", "n": "Canal Sur", "u": "https://dfk2a268yviz9.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-ddiii1m6jt6of/CanalSurAndaluciaES.m3u8", "e": "Andalucía", "g": "Autonómicas"},
    {"id": "tv3", "n": "TV3", "u": "https://directes3-tv-cat.3catdirectes.cat/live-content/tv3-hls/master.m3u8", "e": "Catalunya", "g": "Autonómicas"},
    {"id": "etb1", "n": "ETB 1", "u": "https://cdn1.etbon.eus/etb1/index.m3u8", "e": "País Vasco", "g": "Autonómicas"},
    {"id": "etb2", "n": "ETB 2", "u": "https://cdn1.etbon.eus/etb2/index.m3u8", "e": "País Vasco", "g": "Autonómicas"},
    {"id": "extremadura", "n": "Canal Extremadura", "u": "https://d2ymuyhevki1a1.cloudfront.net/wct-ddd2992e-86fc-4611-a491-7f392259e9ba/continuous/9be76611-d2cd-474d-bf19-ef702ba31b02/index.m3u8", "e": "Extremadura", "g": "Autonómicas"},
    {"id": "canaria", "n": "TV Canaria", "u": "https://d1oyt3v08gcy18.cloudfront.net/index-events.m3u8", "e": "Canarias", "g": "Autonómicas"},
    {"id": "rioja", "n": "TV Rioja", "u": "https://5924d3ad0efcf.streamlock.net/riojatv/riojatvlive/playlist.m3u8", "e": "La Rioja", "g": "Autonómicas"},
    {"id": "tvg", "n": "TVG", "u": "https://crtvg-europa.flumotion.cloud/playlist_dvr.m3u8", "e": "Galicia", "g": "Autonómicas"},
  ]},
  {id:"uk",nombre:"Reino Unido",bandera:"\ud83c\uddec\ud83c\udde7",canales:[
    {"id": "cnbcuk", "n": "CNBC", "u": "https://amg01079-nbcuuk-amg01079c2-samsung-gb-1258.playouts.now.amagi.tv/playlist.m3u8", "e": "NBCUniversal", "g": "Noticias"},
    {"id": "nbcnews-uk", "n": "NBC News NOW", "u": "https://d1si3n1st4nkgb.cloudfront.net/10502/88896001/hls/master.m3u8?ads.xumo_channelId=88896001", "e": "NBC News", "g": "Noticias"},
    {"id": "talktv", "n": "TalkTV", "u": "https://488f4ce4.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/TEctZ2JfVGFsa19ITFM/playlist.m3u8", "e": "News UK", "g": "Noticias"},
    {"id": "talksport", "n": "talkSPORT", "u": "https://af7a8b4e.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/TEctZ2JfdGFsa1NQT1JUX0hMUw/playlist.m3u8", "e": "News UK", "g": "Deportes"},
    {"id": "qvcuk", "n": "QVC", "u": "https://qvcuk-live.akamaized.net/hls/live/2097112/qvc/master.m3u8", "e": "QVC UK", "g": "Entretenimiento"},
  ]},
  {id:"ie",nombre:"Irlanda",bandera:"\ud83c\uddee\ud83c\uddea",canales:[
    {"id": "tg4", "n": "TG4", "u": "https://fastly.live.brightcove.com/6384196213112/eu-west-1/1555966122001/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJob3N0IjoieDl2YzlnLmVncmVzcy55ODN1ZWIiLCJhY2NvdW50X2lkIjoiMTU1NTk2NjEyMjAwMSIsImVobiI6ImZhc3RseS5saXZlLmJyaWdodGNvdmUuY29tIiwiaXNzIjoiYmxpdmUtcGxheWJhY2stc291cmNlLWFwaSIsInN1YiI6InBhdGhtYXB0b2tlbiIsImF1ZCI6WyIxNTU1OTY2MTIyMDAxIl0sImp0aSI6IjYzODQxOTYyMTMxMTIifQ.Co2xR3kmJBoxTaFTpwU0b37lJ05vNt-y32-SwfM26EA/chunklist.m3u8", "e": "Televisión pública en irlandés", "g": "Generalistas"},
  ]},
  {id:"us",nombre:"Estados Unidos",bandera:"\ud83c\uddfa\ud83c\uddf8",canales:[
    {"id": "abcnews", "n": "ABC News Live", "u": "https://abcnews-livestreams.akamaized.net/out/v1/42a9b78d0a1f4b6599bbdfb1ae512bc4/abcn-live-01-cmaf-manifest/abcn-live-01-index.m3u8", "e": "ABC News", "g": "Noticias"},
    {"id": "nbcnews", "n": "NBC News NOW", "u": "https://d1si3n1st4nkgb.cloudfront.net/10502/88896001/hls/master.m3u8?ads.xumo_channelId=88896001", "e": "NBC News", "g": "Noticias"},
    {"id": "livenow", "n": "LiveNOW from FOX", "u": "https://aka-live1050.delivery.roku.com/eaf7d889-16e0-4c14-a299-a2932df9f467/t2-origin/out/v1/live.m3u8", "e": "FOX", "g": "Noticias"},
    {"id": "scripps", "n": "Scripps News", "u": "https://aka-live1050.delivery.roku.com/a48b72c9-5755-4ede-9dac-9e51e4ca5cc8/t2-origin/out/v1/live.m3u8", "e": "E.W. Scripps", "g": "Noticias"},
    {"id": "reuters", "n": "Reuters TV", "u": "https://amg00453-reuters-amg00453c1-rakuten-uk-2110.playouts.now.amagi.tv/playlist/amg00453-reuters-reuters-rakutenuk/playlist.m3u8", "e": "Reuters", "g": "Noticias"},
    {"id": "newsmax", "n": "Newsmax", "u": "https://nmx1ota.akamaized.net/hls/live/2107010/Live_1/index.m3u8", "e": "Newsmax", "g": "Noticias"},
    {"id": "cheddar", "n": "Cheddar News", "u": "https://hls.livecdn.io/cheddar.com/cheddar/playlist.m3u8", "e": "Cheddar", "g": "Noticias"},
    {"id": "bloomberg", "n": "Bloomberg Originals", "u": "https://bloomberg.com/media-manifest/streams/qt.m3u8", "e": "Bloomberg", "g": "Economía y tiempo"},
    {"id": "accuweather", "n": "AccuWeather NOW", "u": "https://cdn-ue1-prod.tsv2.amagi.tv/linear/amg00684-accuweather-accuweather-plex/playlist.m3u8", "e": "AccuWeather", "g": "Economía y tiempo"},
    {"id": "courttv", "n": "Court TV", "u": "https://cdn-uw2-prod.tsv2.amagi.tv/linear/amg01438-ewscrippscompan-courttv-tablo/playlist.m3u8", "e": "E.W. Scripps", "g": "Entretenimiento"},
    {"id": "lawcrime", "n": "Law & Crime", "u": "https://a-cdn.klowdtv.com/live3/law_720p/playlist.m3u8", "e": "Law & Crime", "g": "Entretenimiento"},
    {"id": "stadium", "n": "Stadium", "u": "https://wurl120sports.global.transmit.live/hls/6865b0ce3b41686108809e5a/v1/stadium_gracenote/vizio_us/latest/main/hls/playlist.m3u8", "e": "Stadium", "g": "Deportes"},
    {"id": "pbskids", "n": "PBS Kids", "u": "https://livestream.pbskids.org/out/v1/14507d931bbe48a69287e4850e53443c/est.m3u8", "e": "PBS", "g": "Infantil"},
  ]},
  {id:"ve",nombre:"Venezuela",bandera:"\ud83c\uddfb\ud83c\uddea",canales:[
    {"id": "venevision", "n": "Venevisión Internacional", "u": "https://vod2live.univtec.com/manifest/4c41c0d8-e2e4-43cc-bd43-79afe715e1b3.m3u8", "e": "Venevisión", "g": "Generalistas"},
    {"id": "globovision", "n": "Globovisión", "u": "https://59d39900ebfb8.streamlock.net/globo-720p/globo-720p/playlist.m3u8", "e": "Globovisión", "g": "Generalistas"},
    {"id": "tamtv", "n": "TAM TV", "u": "https://rtmp.tamtv.com.ve/tmp_hls/stream/index.m3u8", "e": "Mérida", "g": "Generalistas"},
    {"id": "islatv", "n": "Isla TV", "u": "https://59d39900ebfb8.streamlock.net/islatv/islatv/playlist.m3u8", "e": "Nueva Esparta", "g": "Generalistas"},
    {"id": "conexion", "n": "Conexión TV", "u": "https://stream.conexion.com.ve:3468/hybrid/play.m3u8", "e": "Conexión", "g": "Generalistas"},
    {"id": "telesur", "n": "teleSUR", "u": "https://mblesmain01.telesur.ultrabase.net/mbliveMain/hd/playlist.m3u8", "e": "teleSUR", "g": "Noticias"},
    {"id": "telesur-en", "n": "teleSUR English", "u": "https://mblenmain01.telesur.ultrabase.net/mblivev3/hd/playlist.m3u8", "e": "teleSUR", "g": "Noticias"},
    {"id": "canali", "n": "Canal i", "u": "https://streaming.canal-i.com/canal-i/live/master.m3u8", "e": "Canal i", "g": "Noticias"},
  ]},
];
    const DIR_FAV_LS = 'cm:favDirecto';
    let _dirPais = 'es', _dirCanales = {}, _dirQuery = '', _dirBuscarT = null;   // caché de canales de listas M3U por id de lista
    let _dirVista = (()=>{ try{ return localStorage.getItem('cm:dirVista')||'lista'; }catch(e){ return 'lista'; } })();
    function dirVista(v){ _dirVista=v; try{ localStorage.setItem('cm:dirVista', v); }catch(e){} renderDirecto(); }
    const _dirNorm = t => (t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');

    function _dirFavLeer(){ try{ const a = JSON.parse(localStorage.getItem(DIR_FAV_LS)||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
    function _dirFavGuardar(l){ try{ localStorage.setItem(DIR_FAV_LS, JSON.stringify(l)); }catch(e){} }
    function _dirEsFav(id){ return _dirFavLeer().some(x=>x.id===id); }
    function dirAlternarFav(c, paisNombre, bandera){
      let l = _dirFavLeer();
      if(l.some(x=>x.id===c.id)){ l = l.filter(x=>x.id!==c.id); _aviso('«'+c.n+'» fuera de Favoritos'); }
      else { l = [...l, {...c, pais:paisNombre, bandera}]; _aviso('⭐ «'+c.n+'» en Favoritos'); }
      _dirFavGuardar(l); renderDirecto();
    }

    function dirBuscar(v){
      clearTimeout(_dirBuscarT);
      _dirBuscarT = setTimeout(()=>{ _dirQuery = (v||'').trim(); renderDirecto(); }, 250);
    }

    // Reúne todos los canales (países + tus listas M3U), cargando las listas que falten
    async function _dirTodos(){
      const todos = [];
      DIR_PAISES.forEach(p=>p.canales.forEach(c=>todos.push({c, pais:p.nombre, bandera:p.bandera})));
      for(const l of (typeof listasTvLeer==='function' ? listasTvLeer() : [])){
        try{ (await _dirCanalesDe({id:'m3u-'+l.id})).forEach(c=>todos.push({c, pais:l.nombre, bandera:'📋'})); }catch(e){}
      }
      return todos;
    }

    async function abrirDirecto(){
      if(!premiumActivo && !(await mostrarPremiumRequerido('TV en Directo es de CineMood Premium.'))) return;
      irA('p-directo');
      if(sesionActual && typeof listasTvSync==='function'){ try{ await listasTvSync(); }catch(e){} }
      renderDirecto();
    }

    function _dirPestanas(){
      const fav = _dirFavLeer();
      const listas = (typeof listasTvLeer==='function' ? listasTvLeer() : []).map(l=>({id:'m3u-'+l.id, nombre:l.nombre, bandera:'📋', m3u:l}));
      return [{id:'todos', nombre:'Todos', bandera:'📺'}, ...(fav.length?[{id:'fav', nombre:'Favoritos', bandera:'⭐'}]:[]), ...DIR_PAISES.map(p=>({id:p.id, nombre:p.nombre, bandera:p.bandera})), ...listas];
    }

    async function _dirCanalesDe(pest){
      if(pest.id==='fav') return _dirFavLeer();
      if(pest.id.startsWith('m3u-')){
        const lid = pest.id.slice(4);
        if(_dirCanales[lid]) return _dirCanales[lid];
        const l = (listasTvLeer()||[]).find(x=>x.id===lid); if(!l) return [];
        const txt = await (await fetch(l.url, {credentials:'omit'})).text();
        const cs = _dirParseM3u(txt);
        _dirCanales[lid] = cs; return cs;
      }
      return (DIR_PAISES.find(p=>p.id===pest.id)||{}).canales || [];
    }

    function _dirParseM3u(txt){
      const out = []; let info = null;
      txt.split(/\r?\n/).forEach(l=>{
        l = l.trim();
        if(/^#EXTINF/i.test(l)) info = l;
        else if(l && !l.startsWith('#') && /^https?:/i.test(l) && info){
          const at = k => (info.match(new RegExp(k+'="([^"]*)"','i'))||[])[1] || '';
          const nombre = (info.split(',').pop()||'').trim() || at('tvg-name') || ('Canal '+(out.length+1));
          const grupo = (at('group-title')||'Canales').split(';')[0].trim() || 'Canales';
          out.push({id:'m3u-'+out.length+'-'+nombre.replace(/\W+/g,'').slice(0,12), n:nombre.slice(0,60), u:l, e:'', g:grupo, logo:at('tvg-logo')});
          info = null;
        }
      });
      return out;
    }

    async function renderDirecto(){
      const cont = document.getElementById('dir-cont'); if(!cont) return;
      const pests = _dirPestanas();
      if(!pests.some(p=>p.id===_dirPais)) _dirPais = pests[0] ? pests[0].id : 'es';
      const pest = pests.find(p=>p.id===_dirPais) || pests[0];
      const buscando = !!_dirQuery;
      // Chips de países/listas (atenuados mientras buscas)
      document.getElementById('dir-paises').replaceChildren(...pests.map(p=>
        _fEl('button',{type:'button',class:'noche-chip'+(!buscando && p.id===_dirPais?' activo':''),onclick:()=>{ _dirQuery=''; const b=document.getElementById('dir-buscar'); if(b) b.value=''; _dirPais=p.id; renderDirecto(); }}, p.bandera+' '+p.nombre)));
      cont.replaceChildren(_fEl('p',{class:'fte-msg',text:'Cargando canales…'}));

      // Barra: cambiar entre cuadrícula y lista
      const barra = _fEl('div',{class:'dir-barra'},
        _fEl('button',{type:'button',class:'dir-vista'+(_dirVista==='lista'?' on':''),onclick:()=>dirVista('lista')},'☰ Lista'),
        _fEl('button',{type:'button',class:'dir-vista'+(_dirVista==='rejilla'?' on':''),onclick:()=>dirVista('rejilla')},'▦ Cuadrícula'));

      if(buscando){
        const q = _dirNorm(_dirQuery);
        const todos = await _dirTodos();
        const res = todos.filter(x=>_dirNorm(x.c.n+' '+x.c.e+' '+x.c.g+' '+x.pais).includes(q)).slice(0,150);
        if(!res.length){ cont.replaceChildren(barra, _fEl('p',{class:'fte-msg',text:'Ninguna cadena con «'+_dirQuery+'».'})); return; }
        const items = res.map(x=>_dirItem(x.c, {id:'fav', nombre:x.pais, bandera:x.bandera}, x.pais, x.bandera));
        cont.replaceChildren(barra,
          _fEl('p',{class:'fte-nota',text:res.length+' '+(res.length===1?'cadena':'cadenas')+' con «'+_dirQuery+'»'}),
          _fEl('div',{class:_dirVista==='lista'?'dir-lista':'dir-rejilla'}, ...items));
        return;
      }

      if(pest.id==='todos'){
        const todos = await _dirTodos();
        const grupos = [...new Set(todos.map(x=>x.bandera+'  '+x.pais))];
        cont.replaceChildren(barra,
          _fEl('p',{class:'fte-nota',text:'Todas las cadenas, de todos los países y tus listas. Si una no carga, es que no se puede ver en el navegador.'}),
          ...grupos.map(g=>_fEl('div',{class:'dir-grupo'},
            _fEl('div',{class:'section-label',text:g}),
            _fEl('div',{class:_dirVista==='lista'?'dir-lista':'dir-rejilla'},
              ...todos.filter(x=>x.bandera+'  '+x.pais===g).map(x=>_dirItem(x.c, pest, x.pais, x.bandera))))));
        return;
      }
      let canales = [];
      try{ canales = await _dirCanalesDe(pest); }
      catch(e){ cont.replaceChildren(barra, _fEl('p',{class:'fte-msg fte-err',text:'No se ha podido abrir esta lista. Puede que no permita verse desde el navegador.'})); return; }
      if(!canales.length){ cont.replaceChildren(barra, _fEl('p',{class:'fte-msg',text: pest.id==='fav'?'Todavía no tienes canales favoritos. Pulsa la ⭐ en cualquier canal.':'No hay canales aquí.'})); return; }
      const grupoDe = pest.id==='fav' ? (c=>(c.bandera?c.bandera+' ':'')+(c.pais||'Favoritos')) : (c=>c.g||'Canales');
      const grupos = [...new Set(canales.map(grupoDe))];
      cont.replaceChildren(
        barra,
        _fEl('p',{class:'fte-nota',text: pest.id==='fav' ? 'Pulsa la ⭐ de un canal para quitarlo.' : 'Canales gratuitos y en abierto. Si una cadena no carga, es que no permite verse en el navegador: ábrela en la app de la tele.'}),
        ...grupos.map(g=>_fEl('div',{class:'dir-grupo'},
          _fEl('div',{class:'section-label',text:g}),
          _fEl('div',{class:_dirVista==='lista'?'dir-lista':'dir-rejilla'}, ...canales.filter(c=>grupoDe(c)===g).map(c=>_dirItem(c, pest))))));
    }

    // Una cadena, en cuadrícula o en lista según la vista elegida
    function _dirItem(c, pest, paisForz, bandForz){
      return _dirVista==='lista' ? _dirFila(c, pest, paisForz, bandForz) : _dirTarjeta(c, pest, paisForz, bandForz);
    }

    function _dirLogo(c){
      return c.logo
        ? _fEl('img',{loading:'lazy',src:c.logo,alt:'',onerror:"this.replaceWith(Object.assign(document.createElement('span'),{className:'dir-logo-txt',textContent:this.alt||''}))"})
        : _fEl('span',{class:'dir-logo-txt',text:c.n});
    }

    function _dirTarjeta(c, pest, paisForz, bandForz){
      const fav = _dirEsFav(c.id);
      const paisN = paisForz!=null ? paisForz : (pest.id==='fav' ? (c.pais||'') : pest.nombre);
      const bandera = bandForz!=null ? bandForz : (pest.id==='fav' ? (c.bandera||'') : pest.bandera);
      const estrella = _fEl('button',{type:'button',class:'dir-fav'+(fav?' on':''),'aria-label':fav?'Quitar de favoritos':'Añadir a favoritos',
        onclick:e=>{ e.stopPropagation(); dirAlternarFav(c, paisN, bandera); }}, fav?'⭐':'☆');
      return _fEl('div',{class:'dir-card'},
        _fEl('button',{type:'button',class:'dir-card-btn','aria-label':'Ver '+c.n,onclick:()=>directoVer(c)}, _fEl('div',{class:'dir-placa'}, _dirLogo(c)), estrella),
        _fEl('div',{class:'dir-card-tit',text:c.n}),
        _fEl('div',{class:'dir-card-sub',text:c.e||paisN||''}));
    }

    // Fila compacta: logo pequeño + nombre + cadena/país + estrella (caben muchas más en pantalla)
    function _dirFila(c, pest, paisForz, bandForz){
      const fav = _dirEsFav(c.id);
      const paisN = paisForz!=null ? paisForz : (pest.id==='fav' ? (c.pais||'') : pest.nombre);
      const bandera = bandForz!=null ? bandForz : (pest.id==='fav' ? (c.bandera||'') : pest.bandera);
      return _fEl('div',{class:'dir-row'},
        _fEl('button',{type:'button',class:'dir-row-btn','aria-label':'Ver '+c.n,onclick:()=>directoVer(c)},
          _fEl('div',{class:'dir-placa dir-placa-mini'}, _dirLogo(c)),
          _fEl('div',{class:'dir-row-txt'},
            _fEl('div',{class:'dir-card-tit',text:c.n}),
            _fEl('div',{class:'dir-card-sub',text:[c.e, paisForz].filter(Boolean).join(' · ')||c.e||''}))),
        _fEl('button',{type:'button',class:'dir-fav dir-fav-row'+(fav?' on':''),'aria-label':fav?'Quitar de favoritos':'Añadir a favoritos',
          onclick:e=>{ e.stopPropagation(); dirAlternarFav(c, paisN, bandera); }}, fav?'⭐':'☆'));
    }

    function directoVer(c){
      reproducirFuente({url:c.u, name:c.n}, {tipo:'directo', tmdbId:'tv-'+c.id, titulo:c.n, fuente:c.e||'En directo'});
      // Muchas cadenas no permiten verse desde un navegador (CORS). Si a los 11 s no ha arrancado, se avisa claro.
      const v = document.getElementById('visor-video');
      clearTimeout(window._dirVigia);
      window._dirVigia = setTimeout(()=>{
        const ov = document.getElementById('visor'); if(!ov || !ov.classList.contains('activo')) return;
        if(v && v.currentTime > 0.5) return;   // ya se está viendo
        const err = document.getElementById('visor-error'); if(!err) return;
        err.replaceChildren(
          _fEl('p',{text:'«'+c.n+'» no se puede ver desde el navegador: la cadena no da permiso para reproducirse aquí.'}),
          _fEl('p',{class:'fte-nota',text:'En la app de CineMood para la tele sí se ve. También puedes probar a abrirla en VLC.'}),
          _fEl('div',{class:'visor-error-acc'},
            _fEl('button',{type:'button',class:'visor-btn',onclick:ev=>{ _abrirVLCVisor(ev); if(_esVLCiOS() && !_esAndroid()) location.href = document.getElementById('visor-vlc-link').href; }},'Abrir en VLC'),
            _fEl('button',{type:'button',class:'visor-btn prim',onclick:cerrarVisor},'Cerrar')));
        err.hidden = false;
      }, 11000);
    }
