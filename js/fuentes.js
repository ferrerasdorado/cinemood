// CineMood · Hoja de fuentes («Ver» y «NAS»): lista de resultados de tus addons, filtros y acciones
// (Se carga como script clásico: todo comparte el mismo ámbito global.)
//
// La misma hoja sirve para tres cosas:
//  · «Ver» (ctx.nas falso): reproducir, abrir en VLC, copiar, descargar o enviar al NAS.
//  · «NAS» de una película (ctx.nas): solo torrents, para elegir cuál descarga el NAS.
//  · «NAS» de una serie (ctx.serieNas): por temporada, con packs de temporada, capítulos o la serie entera (js/nas.js).

    const FTE_PAGINA = 20;            // resultados que se pintan de cada vez («Mostrar más»)
    const FTE_FILTROS_LS = 'cm:fte-filtros';

    function verFuentesFicha(){
      const p = peliculaActual; if(!p) return;
      const tv = p._tipo==='tv';
      const ctx = {tipo: tv?'tv':'movie', tmdbId: p.id, titulo: p.title||p.name||''};
      if(tv) _ctxSerie(ctx, null, null);
      abrirFuentes(ctx);
    }
    function abrirFuentesEpisodio(season, episode){
      const p = peliculaActual; if(!p) return;
      const ctx = {tipo:'tv', tmdbId: window.tvIdActual||p.id, titulo: p.title||p.name||''};
      _ctxSerie(ctx, season, episode);
      abrirFuentes(ctx);
    }
    // Al pasar (o pararse) sobre «Ver ahora» se empieza a buscar: al pulsar, la lista ya está o va por la mitad
    function _verAdelantarFicha(){
      const p = peliculaActual; if(!p || !addonsLeer().some(a=>a.activo!==false)) return;
      const d = window._verDestino, tv = p._tipo==='tv';
      const ctx = {tipo: tv?'tv':'movie', tmdbId: tv ? (window.tvIdActual||p.id) : p.id, titulo: p.title||p.name||''};
      if(tv) _ctxSerie(ctx, d ? d.s : null, d ? d.e : null);
      _fteAdelantar(ctx);
    }
    (()=>{
      let tm = null;
      const en = e => e.target && e.target.closest && e.target.closest('#btn-ver');
      document.addEventListener('pointerover', e=>{ if(en(e) && !tm) tm = setTimeout(()=>{ tm = null; _verAdelantarFicha(); }, 250); });
      document.addEventListener('pointerout', e=>{ if(en(e) && tm){ clearTimeout(tm); tm = null; } });
      document.addEventListener('pointerdown', e=>{ if(en(e)) _verAdelantarFicha(); }, true);
      document.addEventListener('focusin', e=>{ if(en(e)) _verAdelantarFicha(); });
    })();
    function _ctxSerie(ctx, season, episode){
      const ss = (window.temporadasSeriesActual||[]).filter(s=>s.season_number>0).map(s=>({n:s.season_number, count:s.episode_count||1}));
      ctx.temporadas = ss.length ? ss : [{n:1, count:30}];
      ctx.season = season!=null ? season : ctx.temporadas[0].n;
      ctx.episode = episode!=null ? episode : 1;
    }
    function abrirFuentes(ctx){
      window._fte = ctx;
      document.getElementById('fte-titulo').textContent = ctx.nas ? 'Enviar al NAS · '+ctx.titulo : ctx.titulo;
      document.querySelector('#fuentes-modal .fte-nota').hidden = !!ctx.nas;
      _fteSelectores();
      document.getElementById('fuentes-modal').classList.add('activo');
      document.body.style.overflow = 'hidden';
      document.querySelector('#fuentes-modal .fte-sheet').scrollTop = 0;
      cargarFuentes();
    }
    function cerrarFuentes(){
      document.getElementById('fuentes-modal').classList.remove('activo');
      window._fte = null;
      window._fteReproducibles = [];   // «Probar otra» no puede ofrecer fuentes de otro título
      window._fteTurno = (window._fteTurno||0) + 1;   // descarta lo que aún estuviera cargando
      if(window._fteAdbCtl){ window._fteAdbCtl.abort(); window._fteAdbCtl = null; }   // y deja de comprobar en AllDebrid
      if(!document.getElementById('visor').classList.contains('activo')) document.body.style.overflow = '';
    }

    // Cabecera de la hoja: temporada y capítulo en «Ver» de una serie; en el NAS de una serie, js/nas.js
    function _fteSelectores(){
      const ctx = window._fte, cont = document.getElementById('fte-sel');
      if(ctx.serieNas){ _nasSerieCabecera(ctx, cont); return; }
      cont.className = 'fte-sel';
      if(ctx.tipo!=='tv'){ cont.replaceChildren(); return; }
      const sTemp = _fEl('select',{id:'fte-temp','aria-label':'Temporada',onchange:e=>{ ctx.season = +e.target.value; ctx.episode = 1; _fteSelectores(); cargarFuentes(); }},
        ctx.temporadas.map(t=>_fEl('option',{value:t.n,text:'Temporada '+t.n,selected:t.n===ctx.season})));
      const t0 = ctx.temporadas.find(t=>t.n===ctx.season) || ctx.temporadas[0];
      const sEp = _fEl('select',{id:'fte-ep','aria-label':'Capítulo',onchange:e=>{ ctx.episode = +e.target.value; cargarFuentes(); }},
        Array.from({length:Math.max(1,t0.count)},(_,i)=>_fEl('option',{value:i+1,text:'Capítulo '+(i+1),selected:i+1===ctx.episode})));
      cont.replaceChildren(_fEl('label',{},'Temporada',sTemp), _fEl('label',{},'Capítulo',sEp));
    }

    // ── Qué es cada torrent de una serie: un capítulo, una temporada entera o varias temporadas ──
    // Los addons (Torrentio y parecidos) ponen el nombre del torrent en la primera línea y, si es un pack,
    // el archivo del capítulo en la segunda. Las mismas reglas están en nas/cinemood_nas.py.
    const _FTE_META_LINEA = /^(?:👤|💾|⚙️|⚙|🌱|📦|🔗|🇦|🇧|🇨|🇩|🇪|🇫|🇬|🇮|🇯|🇰|🇱|🇲|🇳|🇵|🇷|🇸|🇹|🇺|Multi|Dual)/u;
    const _RE_EP = /\bS\d{1,2}[ ._-]?E\d{1,3}\b|\b\d{1,2}x\d{2}\b/i;
    const _RE_RANGO_EP = /\bS?\d{0,2}[ ._-]?E\d{1,3}[ ._]?[-–][ ._]?E?\d{1,3}\b/i;
    const _RE_VARIAS_TEMP = /\bS\d{1,2}[ ._]?[-–][ ._]?S?\d{1,2}\b|\bS\d{1,2}(?:[ ._-]S\d{1,2})+\b|\bseasons?[ ._]?\d{1,2}[ ._]?[-–][ ._]?\d{1,2}\b|\btemporadas?[ ._]?\d{1,2}[ ._]?(?:[-–]|a|al)[ ._]?\d{1,2}\b|\bseason[ ._]1[ ._]2[ ._]3|\bcomplete[ ._]series\b|\bserie[ ._]completa\b|\btodas[ ._]las[ ._]temporadas\b|\[S\d{2}[-–]\d{2}\]|\bseasons\b|\btemporadas\b|\bint[eé]grale\b|\d{1,2}ª[ ._]*(?:a|al|-|y)?[ ._]*\d{1,2}ª/i;
    const _RE_UNA_TEMP = /\bS(\d{1,2})\b(?![ ._-]?E\d)|\bseason[ ._]?(\d{1,2})\b|\btemporada[ ._]?(\d{1,2})\b|\b(\d{1,2})ª[ ._]temporada|сезон:?\s?(\d{1,2})/i;
    // Fuentes rotas: mantener fuera las que no funcionan (el mismo torrent en cualquier addon), como en la tele
    const FTE_ROTAS_LS = 'cm:fuentesRotas';
    const _fteClaveRota = s => String(s.infoHash || (s.url||'').split('?')[0] || s.name || '').toLowerCase();
    function _fteRotas(){ try{ return new Set(JSON.parse(localStorage.getItem(FTE_ROTAS_LS)||'[]')); }catch(e){ return new Set(); } }
    function _fteEsRota(s){ return _fteRotas().has(_fteClaveRota(s)); }
    function _fteMarcarRota(s){ const r = _fteRotas(); r.add(_fteClaveRota(s)); try{ localStorage.setItem(FTE_ROTAS_LS, JSON.stringify([...r].slice(-2000))); }catch(e){} }
    function _fteRestaurarRotas(){ try{ localStorage.removeItem(FTE_ROTAS_LS); }catch(e){} }
    function _fteLineas(s){ return String(s.description||s.title||'').split(/\n/).map(l=>l.trim()).filter(Boolean); }
    function _fteNombreTorrent(s){ return _fteLineas(s).find(l=>!_FTE_META_LINEA.test(l)) || s.filename || String(s.name||'').replace(/\n/g,' '); }
    function _fteArchivo(s){
      const l = _fteLineas(s).filter(x=>!_FTE_META_LINEA.test(x));
      const f = l[1] && /\.(mkv|mp4|m4v|avi|ts|webm)$|S\d{1,2}[ ._-]?E\d{1,3}/i.test(l[1]) ? l[1] : '';
      return f && f!==l[0] ? f.split('/').pop() : '';
    }
    function _fteTipoTorrent(s){
      const n = _fteNombreTorrent(s), arch = _fteArchivo(s);
      if(_RE_VARIAS_TEMP.test(n)) return {clase:'serie', temporada:null};
      const m = n.match(_RE_UNA_TEMP), temp = m ? +(m.slice(1).find(Boolean)) : null;
      if(_RE_RANGO_EP.test(n)) return {clase:'temporada', temporada:temp};
      if(_RE_EP.test(n)) return {clase:'episodio', temporada:null};
      if(m) return {clase:'temporada', temporada:temp};
      if(/\bfull\b(?![ ._-]?hd)/i.test(n)) return {clase:'serie', temporada:null};
      if(/\b(complete|completa|pack)\b/i.test(n)) return {clase: /\bseason\b|\btemporada\b/i.test(n) ? 'temporada' : 'serie', temporada:null};
      if(arch && _RE_EP.test(arch)) return {clase:'temporada', temporada:null};
      return {clase:'episodio', temporada:null};
    }

    // ── Datos de cada resultado sacados del texto del addon (idioma, calidad, semillas, tamaño…) ──
    function _fteMetadatos(s){
      const texto=[s.name,s.description,s.title,s.behaviorHints&&s.behaviorHints.filename,Array.isArray(s.languages)?s.languages.join(' '):s.language||''].filter(Boolean).join(' ');
      const subLineas=texto.split(/\n|\r/).filter(l=>/sub(?:title|t[ií]tulo)?s?\b|subbed|subtitulado|💬/i.test(l));
      const subTexto=subLineas.join(' ');
      const audioTexto=texto.split(/\n|\r/).filter(l=>!subLineas.includes(l)).join(' ');
      const cast=/castellano|🇪🇸|\bes-es\b/i.test(audioTexto),lat=/latino|latam|🇲🇽|🇦🇷|\bes-419\b/i.test(audioTexto);
      // «es» y «en» sueltos solo en mayúsculas (etiqueta de la descarga: .ES., ES/EN): «La.Vida.Es.Bella» o «Muerte.en.el.Nilo» no cuentan
      const es=cast||lat||/espa[ñn]ol|spanish|\b(?:esp|spa)\b/i.test(audioTexto)||/(?<![A-Za-z0-9])ES(?![A-Za-z0-9])/.test(audioTexto);
      const en=/english|ingl[eé]s|🇬🇧|🇺🇸|\beng\b/i.test(audioTexto)||/(?<![A-Za-z0-9])EN(?![A-Za-z0-9])/.test(audioTexto),multi=/\bmulti(?:audio|lang)?\b|dual[ ._-]?audio/i.test(audioTexto);
      const q=texto.match(/\b(2160|1440|1080|720|576|480|360)p?\b/i),calidad=q?+q[1]:/\b4k\b/i.test(texto)?2160:0;
      const match=texto.match(/(?:👤|👥|🌱|\bseeders?\b|\bseeds\b)\s*[:=]?\s*([\d.,]+\s*[kKmM]?)/u);
      let semillas=-1;
      if(Number.isFinite(s.seeders)&&s.seeders>=0)semillas=s.seeders;
      else if(match){const v=match[1].trim(),u=v.match(/[kKmM]$/),n=u?parseFloat(v.replace(',','.')):Number(v.replace(/[.,\s]/g,''));if(Number.isFinite(n))semillas=n*(u?(/m/i.test(u[0])?1000000:1000):1);}
      const tm=texto.match(/💾\s*([\d.,]+)\s*(TB|GB|MB|KB)/iu)||texto.match(/\b([\d]+(?:[.,]\d+)?)\s?(TiB|GiB|MiB|TB|GB|MB)\b/i);
      const tamano=tm?Math.round(parseFloat(tm[1].replace(',','.'))*({kb:1024,mb:1024**2,mib:1024**2,gb:1024**3,gib:1024**3,tb:1024**4,tib:1024**4}[tm[2].toLowerCase()]||0)):0;
      const subs=Array.isArray(s.subtitles)?s.subtitles:[];
      const lenguas=subs.map(x=>String(x.lang||x.language||'')).join(' ');
      const subEs=/espa[ñn]ol|spanish|castellano|🇪🇸|\b(?:es|spa|esp|es-es)\b/i.test(subTexto+' '+lenguas);
      const subEn=/english|ingl[eé]s|🇬🇧|🇺🇸|\b(?:en|eng)\b/i.test(subTexto+' '+lenguas);
      const dv=/\b(?:DV|DoVi)\b|dolby[ ._]?vision/i.test(texto), hdr=dv||/\bHDR(?:10\+?)?\b/i.test(texto);
      // «AD+», «RD+»… en el nombre: el servicio de debrid ya lo tiene y se puede ver al momento
      const alInstante=/(?:^|[\s\[(])(?:AD|RD|PM|TB|DL|OC|ED|EN)\+|⚡/u.test(String(s.name||''));
      // Grabada en el cine (CAM, telesync, screener…), en mayúsculas como en las descargas (así «Cam Gigandet» no cuenta)
      const cam=/(?<![A-Za-z0-9])(?:HD-?CAM|CAM-?Rip|CamRip|CAM|HD-?TS|TS-?Rip|TELESYNC|TeleSync|TELECINE|HD-?TC|SCREENER|DVD-?SCR|PDVD)(?![A-Za-z0-9])|(?<=[\[\s,(_-])TS(?=[\]\s,)_-]|$)|(?<=\.)TS(?=\.)/.test(texto);
      const pt=!es&&/\bdublado\b|\bdub(?:lado)?[ ._-]?pt\b|portugu[eê]s|🇧🇷|🇵🇹/i.test(audioTexto);
      // «[AD download]», «[RD⬇]»…: el servicio de debrid aún no lo tiene (lo que llega es un vídeo de «descargando»)
      const descarga=/\[(?:AD|RD|PM|TB|DL|OC|ED|EN)\s*(?:download|⬇)/iu.test(String(s.name||''));
      const clasif=AddonsNucleo.clasificar(texto), hay=x=>clasif.audio.some(a=>a.idioma===x);
      // El clasificador también ve «CAST», «LAT» o «ES-419» sueltos: se suma a lo de antes, nunca lo quita
      const cast2=cast||hay('cast'), lat2=lat||hay('lat'), es2=es||cast2||lat2||hay('es');
      return {clasif,texto,es:es2,cast:cast2,lat:lat2,en,multi,cam,pt,descarga,idiomaConocido:es2||en||multi||clasif.audio.some(a=>a.idioma!=='?')||/french|fran[cç][eé]s|german|alem[aá]n|italian|italiano|portugu[eê]s|russian|ruso|japanese|japon[eé]s/i.test(audioTexto),calidad,semillas,tamano,subs:subs.length>0||subLineas.length>0,subEs,subEn,hdr,dv,alInstante};
    }
    // Idioma, como en la tele: castellano, español sin decir cuál, latino, original/inglés/multi y, al final, doblada al portugués
    const _ftePriIdioma = m => m.cast ? 4 : m.lat ? 2 : m.es ? 3 : m.pt ? 0 : 1;
    // A igualdad, el capítulo suelto antes que un pack (elegir el archivo dentro de un pack puede fallar)
    const _ftePack = r => r.tipoT ? ({temporada:1, serie:2}[r.tipoT.clase] || 0) : 0;

    // ── ¿Se puede ver en este navegador? ──
    // Un navegador no reproduce cualquier archivo: Safari no abre MKV, ninguno descodifica audio DTS o TrueHD,
    // y el HEVC o el AC-3 dependen del equipo. Del nombre del archivo se sacan el contenedor y los códecs
    // y se le pregunta al propio navegador (canPlayType) si puede con esa combinación.
    //   si → «Se ve aquí» · quizas → puede que sí (faltan datos) · no → «Mejor en VLC», con el motivo
    const _fteVideoPrueba = document.createElement('video');
    const _ftePuede = t => { try{ return _fteVideoPrueba.canPlayType(t); }catch(e){ return ''; } };
    const _FTE_VCODEC = {h264:'avc1.640028', hevc:'hvc1.1.6.L93.B0', av1:'av01.0.05M.08', vp9:'vp09.00.10.08'};
    const _FTE_ACODEC = {aac:'mp4a.40.2', ac3:'ac-3', eac3:'ec-3', opus:'opus', flac:'flac', mp3:'mp4a.6B'};
    const _FTE_NOMBRE_AUDIO = {dts:'DTS', truehd:'TrueHD', ac3:'Dolby Digital (AC-3)', eac3:'Dolby Digital Plus', flac:'FLAC', opus:'Opus', mp3:'MP3', aac:'AAC'};
    function _fteFormato(s, meta){
      const t = meta.texto, u = String(s.url||'').split(/[?#]/)[0];
      const ext = ((s.filename||'').match(/\.(\w{2,4})$/) || u.match(/\.(\w{2,4})$/) || t.match(/\.(mkv|mp4|m4v|webm|avi|ts|m2ts|m3u8)\b/i) || [])[1];
      const cont = ext ? ext.toLowerCase().replace('m4v','mp4').replace('m2ts','ts') : '';
      const video = /\b(?:x\.?265|h\.?265|hevc)\b/i.test(t) ? 'hevc' : /\b(?:x\.?264|h\.?264|avc)\b/i.test(t) ? 'h264' : /\bav1\b/i.test(t) ? 'av1'
        : /\bvp9\b/i.test(t) ? 'vp9' : /\b(?:xvid|divx)\b/i.test(t) ? 'xvid' : '';
      const audio = /\b(?:ddp|dd\+|e-?ac-?3)/i.test(t) ? 'eac3' : /truehd|\batmos\b/i.test(t) ? 'truehd' : /\bdts/i.test(t) ? 'dts'
        : /\b(?:ac-?3|dd[ ._]?[257]\.[01]|dolby[ ._]digital)\b/i.test(t) ? 'ac3' : /\baac\b|\b(?:yts|yify)\b/i.test(t) ? 'aac'
        : /\bopus\b/i.test(t) ? 'opus' : /\bflac\b/i.test(t) ? 'flac' : /\bmp3\b/i.test(t) ? 'mp3' : '';
      return {cont, video, audio, remux:/\bremux\b/i.test(t)};
    }
    function _fteCompat(s, meta){
      if(s.ytId || s.externalUrl) return {nivel:'no', motivo:'enlace externo'};
      if(!s.url) return {nivel:'tor', motivo:'torrent'};
      if(_tieneExoNativo()) return {nivel:'si'};                    // la app de la tele usa su propio reproductor
      const f = _fteFormato(s, meta);
      if(f.cont==='m3u8') return {nivel:'si'};                      // HLS: nativo en Safari, hls.js en el resto
      if(f.cont==='avi') return {nivel:'no', motivo:'formato AVI'};
      if(f.video==='xvid') return {nivel:'no', motivo:'vídeo XviD/DivX'};
      if(f.audio==='dts' || f.audio==='truehd') return {nivel:'no', motivo:'audio '+_FTE_NOMBRE_AUDIO[f.audio]};
      if(!f.audio && f.remux) return {nivel:'no', motivo:'audio sin pérdida (Remux)'};
      const mime = {mp4:'video/mp4', mkv:'video/x-matroska', webm:'video/webm', ts:'video/mp2t'}[f.cont];
      if(f.cont==='mkv' && !_ftePuede('video/x-matroska')) return {nivel:'no', motivo:'formato MKV en este navegador'};
      if(f.video && !_ftePuede(`video/mp4; codecs="${_FTE_VCODEC[f.video]}"`)) return {nivel:'no', motivo:'vídeo '+f.video.toUpperCase()+' en este navegador'};
      if(f.audio && _FTE_ACODEC[f.audio] && !_ftePuede(`audio/mp4; codecs="${_FTE_ACODEC[f.audio]}"`)) return {nivel:'no', motivo:'audio '+_FTE_NOMBRE_AUDIO[f.audio]+' en este navegador'};
      if(!mime) return {nivel:'quizas'};
      const combo = _ftePuede(`${mime}; codecs="${[_FTE_VCODEC[f.video||'h264'], f.audio ? _FTE_ACODEC[f.audio] : 'mp4a.40.2'].join(',')}"`);
      if(!combo && f.cont!=='ts') return {nivel:'no', motivo:'formato '+f.cont.toUpperCase()+' en este navegador'};
      // Con el audio sin identificar no se puede asegurar (salvo MP4/WebM, que casi siempre llevan AAC u Opus)
      return {nivel: f.audio || f.cont==='mp4' || f.cont==='webm' ? 'si' : 'quizas'};
    }

    // ── Carga y lista de resultados ──
    function _fteFiltrosGuardados(){
      try{ const f = JSON.parse(localStorage.getItem(FTE_FILTROS_LS)||'{}'); return {idioma:f.idioma||'todos', resolucion:f.resolucion||'todas', orden:f.orden||'recomendado'}; }
      catch(e){ return {idioma:'todos', resolucion:'todas', orden:'recomendado'}; }
    }
    function _fteGuardarFiltros(f){ try{ localStorage.setItem(FTE_FILTROS_LS, JSON.stringify({idioma:f.idioma, resolucion:f.resolucion, orden:f.orden})); }catch(e){} }

    // Qué resultados entran según para qué se ha abierto la hoja
    function _fteEntra(r, ctx){
      if(!ctx.nas) return true;
      if(!_hashDeFuente(r.s)) return false;                 // el NAS solo descarga torrents
      if(!ctx.serieNas) return true;
      const k = r.tipoT.clase;
      if(ctx.vista==='serie') return k==='serie';
      if(ctx.vista==='temporada') return k==='temporada' && (!r.tipoT.temporada || r.tipoT.temporada===ctx.season);
      return k==='episodio' || !!ctx.incluirPacks;           // capítulo elegido a mano
    }

    async function cargarFuentes(){
      const ctx = window._fte; if(!ctx) return;
      const body = document.getElementById('fte-body');
      const mi = (window._fteTurno = (window._fteTurno||0) + 1); // descarta respuestas de una petición anterior
      if(window._fteAdbCtl){ window._fteAdbCtl.abort(); window._fteAdbCtl = null; }
      const vivo = ()=>mi===window._fteTurno && window._fte===ctx;
      if(ctx.serieNas && ctx.vista==='capitulos'){ _nasSerieCapitulos(ctx, body, vivo); return; }
      const intro = ctx.serieNas ? _nasSerieIntro(ctx) : ctx.nas ? _nasBloqueAuto() : null;
      let addons = addonsLeer();
      // Móvil u ordenador nuevo: los addons de tu cuenta aún no se han traído a este aparato
      if(!addons.length && sesionActual && typeof addonsSync==='function'){ await addonsSync(); if(!vivo()) return; addons = addonsLeer(); }
      if(!addons.length){
        body.replaceChildren(...[intro].filter(Boolean), _fEl('div',{class:'fte-vacio'},
          _fEl('p',{class:'fte-msg',text:'Aún no has añadido addons. Necesitas al menos uno que ofrezca fuentes de vídeo: añádelo en Tú → Mis addons.'}),
          _fEl('button',{type:'button',class:'fte-btn fte-btn-prim',onclick:()=>{ cerrarFuentes(); abrirAddons(); }},'Añadir un addon')));
        return;
      }
      body.replaceChildren(...[intro].filter(Boolean), _fteCargando('Buscando en tus addons…'));
      let imdb;
      try{ imdb = await _imdbIdDe(ctx.tipo, ctx.tmdbId); }
      catch(e){ if(vivo()) body.replaceChildren(...[intro].filter(Boolean), _fEl('p',{class:'fte-msg fte-err',text:e.message})); return; }
      if(!vivo()) return;
      const tipoA = ctx.tipo==='tv' ? 'series' : 'movie';
      // Para buscar packs de una temporada se pregunta por su primer capítulo (los addons devuelven ahí los packs)
      const ep = ctx.serieNas && ctx.vista!=='episodio' ? 1 : ctx.episode;
      const temp = ctx.serieNas && ctx.vista==='serie' ? ctx.temporadas[0].n : ctx.season;
      const vid = ctx.tipo==='tv' ? `${imdb}:${temp}:${ep}` : imdb;
      const cands = addonsActivas('stream',tipoA,vid).concat(_fteIntegrados(ctx));
      // ¿Tus addons de subtítulos tienen alguno en español para esto? (para el filtro «Inglés + subtítulos ES»)
      window._fteSubsEs = false;
      if(!ctx.nas){ const subsA = addonsActivas('subtitles',tipoA,vid);
        Promise.all(subsA.map(a=>_fetchAddon(_addonUrl(a,'subtitles',tipoA,vid)).then(d=>(d&&d.subtitles||[]).some(x=>/^(spa|es|esp|es-es|es-419)$/i.test(x.lang||''))).catch(()=>false)))
          .then(r=>{ if(window._fte===ctx && r.some(Boolean)){ window._fteSubsEs = true; if(typeof window._ftePintar==='function') window._ftePintar(); } }); }
      if(!cands.length){ body.replaceChildren(...[intro].filter(Boolean), _fEl('p',{class:'fte-msg',text:addons.some(a=>a.activo!==false) ? 'Ninguno de tus addons activos da fuentes de vídeo para '+(ctx.tipo==='tv'?'series':'películas')+'.' : 'Todos tus addons están en pausa.'}),
        _fEl('button',{type:'button',class:'fte-btn',onclick:()=>{ cerrarFuentes(); abrirAddons(); }},'Mis addons')); return; }

      // La búsqueda es compartida y se guarda 5 min: si ya se buscó (al pasar por «Ver ahora», o al abrir antes), sale al momento
      const bq = _fteBuscarEn(ctx, imdb, cands, tipoA, temp, ep), resultados = bq.resultados;
      let mostrar = FTE_PAGINA, tmBuscar = null, tmEspera = null;
      const filtros = {..._fteFiltrosGuardados(), subtitulos:'todos', proveedor:'todos', buscar:'', aqui:'todo', ocultarMic:false, soloCast:false, origenAudio:'todos'};
      ctx.filtros = filtros;   // las tarjetas marcan «Origen ?» si ocultas MIC

      // Controles: chips rápidos de idioma y calidad, orden, búsqueda y «Más filtros»
      const chips = (clave, titulo, opciones) => {
        const fila = _fEl('div',{class:'fte-chips',role:'group','aria-label':titulo});
        const pintarChips = ()=>fila.replaceChildren(...opciones.map(([v,t])=>_fEl('button',{type:'button',class:'fte-chip'+(filtros[clave]===v?' on':''),'aria-pressed':filtros[clave]===v?'true':'false',
          onclick:()=>{ filtros[clave]=v; _fteGuardarFiltros(filtros); mostrar=FTE_PAGINA; pintarChips(); pintar(); }},t)));
        pintarChips();
        return _fEl('div',{class:'fte-chips-fila'}, _fEl('span',{class:'fte-chips-tit',text:titulo}), fila);
      };
      const selOrden = _fEl('select',{'aria-label':'Ordenar',onchange:e=>{ filtros.orden=e.target.value; _fteGuardarFiltros(filtros); mostrar=FTE_PAGINA; pintar(); }},
        [['recomendado','Recomendado'],['calidad','Mejor calidad'],['semillas','Más semillas'],['tamano','Más ligero'],['original','Orden del addon']].map(([v,t])=>_fEl('option',{value:v,text:t,selected:filtros.orden===v})));
      const buscar = _fEl('input',{type:'search',placeholder:'Buscar en los nombres','aria-label':'Buscar en los resultados',
        oninput:e=>{ clearTimeout(tmBuscar); tmBuscar=setTimeout(()=>{ filtros.buscar=e.target.value.toLowerCase().trim(); mostrar=FTE_PAGINA; pintar(); },150); }});
      const sel = (clave, titulo, opciones) => _fEl('label',{},titulo,_fEl('select',{'aria-label':titulo,onchange:e=>{ filtros[clave]=e.target.value; mostrar=FTE_PAGINA; pintar(); }},opciones.map(([v,t])=>_fEl('option',{value:v,text:t}))));
      const mas = _fEl('details',{class:'fte-mas-filtros'}, _fEl('summary',{text:'Más filtros'}),
        _fEl('div',{class:'fte-filtros'},
          sel('subtitulos','Subtítulos',[['todos','Sin filtrar'],['es','En español'],['en','En inglés'],['indicados','Con alguno'],['desconocidos','Sin información']]),
          cands.length>1 ? sel('proveedor','Addon',[['todos','Todos'],...cands.map((a,i)=>[String(i),bq.nombres[i]])]) : null,
          sel('origenAudio','Origen de audio',[['todos','Todos'],['digital','Digital'],['line','LINE'],['mic','MIC'],['?','Desconocido']]),
          _fEl('div',{class:'fte-chips fte-audio',role:'group','aria-label':'Audio'}, ...[['ocultarMic','Ocultar MIC'],['soloCast','Solo castellano']].map(([k,t])=>{
            const b = _fEl('button',{type:'button',class:'fte-chip','aria-pressed':'false','data-audio':k,onclick:()=>{ filtros[k]=!filtros[k]; b.classList.toggle('on',filtros[k]); b.setAttribute('aria-pressed',String(filtros[k])); mostrar=FTE_PAGINA; pintar(); }}, t);
            return b; }))));
      const controles = _fEl('div',{class:'fte-controles'},
        chips('idioma','Idioma',[['todos','Todos'],['es','Español'],['cast','Castellano'],['lat','Latino'],['en','Inglés']].concat(ctx.nas ? [] : [['ensub','Inglés + subtítulos ES']])),
        chips('resolucion','Calidad',[['todas','Todas'],['2160','4K'],['1080','1080p'],['720','720p']]),
        ctx.nas ? null : chips('aqui','Ver',[['todo','Todo'],['aqui','▶ Se ve aquí']]),
        _fEl('div',{class:'fte-fila-orden'}, buscar, selOrden), mas);
      const resumen = _fEl('div',{class:'fte-resumen',role:'status','aria-live':'polite'});
      const listaUI = _fEl('div',{class:'fte-lista'});
      const pie = _fEl('div',{class:'fte-pie'});
      body.replaceChildren(...[intro, controles, resumen, listaUI, pie].filter(Boolean));

      const quitarFiltros = ()=>{ Object.assign(filtros,{idioma:'todos',resolucion:'todas',subtitulos:'todos',proveedor:'todos',buscar:'',aqui:'todo',ocultarMic:false,soloCast:false,origenAudio:'todos'}); buscar.value=''; mas.querySelectorAll('[data-audio]').forEach(b=>{ b.classList.remove('on'); b.setAttribute('aria-pressed','false'); }); mas.querySelectorAll('select').forEach(s=>s.selectedIndex=0); _fteGuardarFiltros(filtros); mostrar=FTE_PAGINA; controles.querySelectorAll('.fte-chips').forEach(c=>c.querySelectorAll('.fte-chip').forEach((b,i)=>{ b.classList.toggle('on',i===0); b.setAttribute('aria-pressed',i===0?'true':'false'); })); pintar(); };

      function pasa(r){
        const m=r.meta,f=filtros;
        if(!_fteEntra(r, ctx)) return false;
        if(rotas.has(_fteClaveRota(r.s))) return false;
        if(f.proveedor!=='todos'&&!(r.provs||[r.proveedor]).includes(Number(f.proveedor)))return false;   // también si ese addon no es el que se muestra
        if(f.buscar&&!m.texto.toLowerCase().includes(f.buscar))return false;
        if(f.idioma==='es'&&!m.es)return false;
        if(f.idioma==='cast'&&!m.cast)return false;
        if(f.idioma==='lat'&&!m.lat)return false;
        if(f.idioma==='en'&&!m.en)return false;
        if(f.idioma==='ensub'&&!(m.en&&!m.es&&(m.subEs||window._fteSubsEs)))return false;   // en inglés, con subtítulos en español (del archivo o de tus addons)
        if(f.idioma==='multi'&&!m.multi)return false;
        if(f.idioma==='desconocido'&&m.idiomaConocido)return false;
        if(/^\d+$/.test(f.resolucion)&&m.calidad!==Number(f.resolucion))return false;
        if(f.subtitulos==='indicados'&&!m.subs)return false;
        if(f.subtitulos==='es'&&!m.subEs)return false;
        if(f.subtitulos==='en'&&!m.subEn)return false;
        if(f.subtitulos==='desconocidos'&&m.subs)return false;
        if(f.aqui==='aqui'&&!(r.compat&&(r.compat.nivel==='si'||r.compat.nivel==='quizas')))return false;
        if(!AddonsNucleo.pasaAudio(m.clasif,{ocultarMic:f.ocultarMic,soloCast:f.soloCast,origen:f.origenAudio}))return false;   // apagados: como antes
        return true;
      }
      // «Recomendado»: en «Ver», primero lo que se reproduce en este navegador; luego lo que se puede ver al momento, luego en español (castellano antes que latino),
      // luego 1080p/4K y más semillas
      const calidadRec = q => ({1080:5, 2160:4, 1440:4, 720:3}[q] || (q ? 1 : 2));
      function ordenar(lista){
        const o = filtros.orden;
        lista.sort((a,b)=>{
          if(o==='original') return a.proveedor-b.proveedor||a.pos-b.pos;
          let d = 0;
          if(o==='recomendado') d = (a.meta.cam-b.meta.cam) ||
            (ctx.nas ? 0 : (_fteRangoCompat(b)>=2)-(_fteRangoCompat(a)>=2)) || ((a.adb==='no' || a.meta.descarga)-(b.adb==='no' || b.meta.descarga)) ||
            (_ftePriIdioma(b.meta)-_ftePriIdioma(a.meta)) || ((b.meta.alInstante||b.adb==='si')-(a.meta.alInstante||a.adb==='si')) ||
            (_ftePack(a)-_ftePack(b)) || (calidadRec(b.meta.calidad)-calidadRec(a.meta.calidad)) || (b.meta.semillas-a.meta.semillas) ||
            (_fteRangoCompat(b)-_fteRangoCompat(a));
          else if(o==='calidad') d = (b.meta.calidad-a.meta.calidad) || (b.meta.semillas-a.meta.semillas);
          else if(o==='semillas') d = (b.meta.semillas-a.meta.semillas) || (b.meta.calidad-a.meta.calidad);
          else if(o==='tamano') d = ((a.meta.tamano||Infinity)-(b.meta.tamano||Infinity)) || (b.meta.semillas-a.meta.semillas);
          return d || a.proveedor-b.proveedor || a.pos-b.pos;
        });
        return lista;
      }
      window._ftePintar = ()=>{ if(window._fte===ctx) pintar(); };
      let rotas = _fteRotas();
      window._fteAlRomper = ()=>{ rotas = _fteRotas(); pintar(); };
      function pintar(){
        if(!vivo()) return;
        const entran = resultados.filter(r=>_fteEntra(r, ctx));
        const lista = ordenar(resultados.filter(pasa));
        const hayFiltro = filtros.ocultarMic||filtros.soloCast||filtros.origenAudio!=='todos'||filtros.idioma!=='todos'||filtros.resolucion!=='todas'||filtros.subtitulos!=='todos'||filtros.proveedor!=='todos'||!!filtros.buscar||filtros.aqui!=='todo';
        // Resumen: cuántos hay y cómo ha ido cada addon, en una línea
        const pend = bq.pend;
        // Cada proveedor con su estado; los que fallaron, con su reintento; los que pasan de 500, con «+500»
        const foco = document.activeElement && resumen.contains(document.activeElement) ? document.activeElement.getAttribute('data-foco') : null;
        const espera = e => e.espera && e.espera>Date.now() ? ' · '+Math.ceil((e.espera-Date.now())/1000)+' s' : '';
        const estadoAddons = bq.cands.map((a,i)=>{
          const e = bq.estados[i];
          const px = bq.stats && bq.stats.porProveedor[i], excl = e.ok===true && !e.vacio && px ? (px.exclusivos==null ? '' : ' · '+px.exclusivos+(px.exclusivos===1 ? ' exclusivo' : ' exclusivos')) : '';
          const txt = bq.nombres[i]+' · '+e.txt+excl+(e.revisar ? ' · Revisar' : '')+(e.limite ? ' · límite' : '');
          const clase = 'fte-addon-est'+(e.ok===false?' mal':e.vacio?'':e.ok?' ok':'')+(e.revisar?' revisar':'');
          if(e.ok===false && e.tipo && e.tipo!=='cancelada') return _fEl('button',{type:'button',class:clase+' fte-reintento','data-foco':'r'+i,disabled:!bq.puedeReintentar(i),
            'aria-label':'Reintentar '+bq.nombres[i],onclick:()=>{ bq.reintentar(i); }}, txt+' · ↻'+espera(e));
          if(e.mas) return _fEl('button',{type:'button',class:clase+' fte-reintento','data-foco':'m'+i,'aria-label':'Procesar 500 más de '+bq.nombres[i],onclick:()=>{ bq.procesarMas(i); }}, txt+' · +500');
          return _fEl('span',{class:clase}, txt);
        });
        const fallidos = bq.cands.filter((_,i)=>bq.puedeReintentar(i)).length;
        // Si un servidor pidió esperar, el botón se vuelve a habilitar solo al cumplirse
        const prox = Math.min(...bq.estados.map(e=>e.espera && e.espera>Date.now() ? e.espera : Infinity));
        clearTimeout(tmEspera); if(prox<Infinity) tmEspera = setTimeout(()=>{ if(vivo()) pintar(); }, Math.min(prox-Date.now()+50, 600e3));
        resumen.replaceChildren(...[
          _fEl('span',{class:'fte-cuenta'}, pend && !lista.length ? 'Buscando…' : `${lista.length} ${lista.length===1?'resultado':'resultados'}`+(hayFiltro&&lista.length!==entran.length?` de ${entran.length}`:'')),
          hayFiltro ? _fEl('button',{type:'button',class:'fte-link',onclick:quitarFiltros},'Quitar filtros') : null,
          rotas.size && !ctx.nas ? _fEl('button',{type:'button',class:'fte-link',onclick:()=>{ _fteRestaurarRotas(); rotas = new Set(); pintar(); }},`Restaurar rotas (${rotas.size})`) : null,
          fallidos>1 ? _fEl('button',{type:'button',class:'fte-link','data-foco':'rf',onclick:()=>{ bq.reintentarFallidos(); }},`Reintentar fallidos (${fallidos})`) : null,
          _fEl('span',{class:'fte-adb-prog',text:progresoAdb(lista)}),
          _fEl('div',{class:'fte-addons'}, ...estadoAddons),
          bq.stats && bq.stats.brutos ? _fEl('p',{class:'fte-recuento'}, _fteRecuento(bq.stats)) : null].filter(Boolean));
        if(foco){ const f = resumen.querySelector(`[data-foco="${foco}"]`); if(f && !f.disabled) f.focus({preventScroll:true}); }
        const vistos = lista.slice(0, mostrar);
        if(!ctx.nas) apuntarReproducibles(lista);
        listaUI.replaceChildren(...vistos.map(r=>_fteTarjeta(r, ctx)));
        if(!lista.length) listaUI.append(_fEl('p',{class:'fte-msg fte-vacio'},
          pend ? 'Esperando a los addons…' :
          !entran.length ? (ctx.serieNas ? _nasSerieSinResultados(ctx) : ctx.nas ? 'Tus addons no han devuelto ningún torrent para este título.' : 'No se han encontrado fuentes.') :
          'Ningún resultado con estos filtros.'));
        // Una sola explicación para los torrents que no se pueden ver aquí (en vez de repetirla en cada tarjeta)
        const torrentsSolo = !ctx.nas && vistos.some(r=>r.clase.tipo==='no' && _hashDeFuente(r.s));
        pie.replaceChildren(...[
          lista.length>mostrar ? _fEl('button',{type:'button',class:'fte-btn fte-mostrar-mas',onclick:()=>{ mostrar+=FTE_PAGINA; pintar(); }},`Mostrar ${Math.min(FTE_PAGINA,lista.length-mostrar)} más · quedan ${lista.length-mostrar}`) : null,
          torrentsSolo ? _fEl('p',{class:'fte-nota-corta',text:'«Torrent» significa que no se puede ver aquí sin un servicio como AllDebrid configurado en el addon' + (_conNas() ? ', pero sí puedes enviarlo al NAS.' : '.')}) : null].filter(Boolean));
        comprobarAdb(lista);
      }
      function apuntarReproducibles(lista){
        window._fteReproduciblesK = _progKey(ctx);
        window._fteReproducibles = lista.filter(r=>r.clase.tipo==='play' && r.compat && r.compat.nivel!=='no' && r.adb!=='no').map(r=>({s:r.s, a:r.a}));
      }
      // ── AllDebrid: comprobación progresiva ──
      // Cuando todos los addons han respondido, se comprueba por lotes en el orden de la lista (primero lo que prefieres):
      // lo que se ve y una página más, como mínimo 60. «Mostrar más» amplía la cobertura. Al cerrar la hoja se cancela.
      let adbCtl = null;
      const debridDe = l => l.filter(r=>r.clase && r.clase.debrid && _hashDeFuente(r.s));
      function progresoAdb(lista){
        if(ctx.nas) return '';
        const hs = new Map(); debridDe(lista).forEach(r=>{ const h = _hashDeFuente(r.s); if(!hs.has(h) || r.adb!=null) hs.set(h, r.adb); });
        if(!hs.size) return '';
        const hechas = [...hs.values()].filter(v=>v!=null).length;
        return `Comprobadas ${hechas} de ${hs.size} fuentes`;
      }
      function comprobarAdb(lista){
        if(ctx.nas || bq.pend || adbCtl || !vivo() || typeof _adbComprobar!=='function') return;
        const cands = debridDe(lista || ordenar(resultados.filter(pasa))).slice(0, Math.max(mostrar + FTE_PAGINA, 60)).filter(r=>r.adb==null);
        if(!cands.length) return;
        const ctl = adbCtl = window._fteAdbCtl = new AbortController();
        _fteMarcarAdb(resultados, cands, {senal:ctl.signal, alAvanzar:()=>{ if(vivo()) refrescarAdb(false); else ctl.abort(); }})
          .catch(()=>{}).finally(()=>{
            if(adbCtl===ctl) adbCtl = null;
            if(!vivo() || ctl.signal.aborted) return;
            refrescarAdb(true);
          });
        refrescarAdb(false);   // los que van a comprobarse pasan a «⏳»
      }
      // Sin repintar la lista: cambia solo la etiqueta de cada tarjeta y el progreso (no se pierde el scroll ni el foco).
      // Al terminar se reordena, pero solo si no estás recorriendo la lista.
      const hoja = document.querySelector('#fuentes-modal .fte-sheet');
      function refrescarAdb(fin){
        if(!vivo()) return;
        const enUso = listaUI.contains(document.activeElement) || (hoja && hoja.scrollTop > listaUI.offsetTop);
        if(fin && !enUso){ pintar(); return; }
        listaUI.querySelectorAll('.fte-card').forEach(c=>{ const t = c._r && c.querySelector('[data-adb]'); if(t) t.replaceWith(_fteTagAdb(c._r)); });
        const lista = ordenar(resultados.filter(pasa));
        const prog = resumen.querySelector('.fte-adb-prog'); if(prog) prog.textContent = progresoAdb(lista);
        apuntarReproducibles(lista);
        if(fin) comprobarAdb(lista);
      }
      // Se repinta como mucho una vez por fotograma (antes, las 20 tarjetas con cada addon que respondía)
      let pintarPend = false;
      const oir = ()=>{
        if(!vivo()){ bq.oyentes.delete(oir); return; }
        if(pintarPend) return; pintarPend = true;
        requestAnimationFrame(()=>{ pintarPend = false; pintar(); });
      };
      bq.oyentes.add(oir);
      pintar();
      if(!bq.pend) oir();
    }
    // ══ Búsqueda compartida ══
    // El panel de fuentes y «Ver» directo preguntan a tus addons a través de esto: la misma búsqueda (mismo capítulo y mismos addons)
    // se reutiliza durante 5 min y, si está en marcha, se engancha a ella. Las repetidas entre addons (mismo torrent) salen una vez.
    const _FTE_BQ = new Map(), _FTE_BQ_MS = 5*60e3, _FTE_ADDON_TOPE = 25000;
    // Buscadores integrados (en la versión completa, TPB/Knaben/Nyaa; aquí solo el enganche): espacio de nombres «int:»
    function _fteIntegrados(ctx){
      const f = typeof window._cmExtraFuentes==='function' ? window._cmExtraFuentes : typeof _buscadoresAddons==='function' ? _buscadoresAddons : null;
      let l = []; try{ l = f ? f(ctx) || [] : []; }catch(e){ l = []; }
      return l.filter(b=>b && typeof b==='object').map(b=>{ if(!AddonsNucleo.esInterno(b.id)) b.id = AddonsNucleo.idInterno(b.nombre); return b; });
    }
    // Pausar, reactivar, quitar o cambiar de cuenta: se olvidan las búsquedas guardadas y se paran las que van en marcha
    function _fteOlvidarBusquedas(){
      for(const b of _FTE_BQ.values()){ b.olvidada = true; (b.ctrls||[]).forEach(c=>{ try{ c && c.abort(); }catch(e){} }); }
      _FTE_BQ.clear();
    }
    const FTE_BLOQUE = 500, FTE_CRUDOS_MAX = 5000;   // se procesan 500 por proveedor; en memoria, como mucho 5000 por si pides más
    const _FTE_TECNICOS = new Set(['timeout','http','red','formato']);
    function _fteBuscarEn(ctx, imdb, cands, tipoA, temp, ep){
      const ahora = Date.now();
      for(const [k,b] of _FTE_BQ) if(ahora-b.t > _FTE_BQ_MS || (b.sinNada && !b.pend)) _FTE_BQ.delete(k);
      const vid = ctx.tipo==='tv' ? `${imdb}:${temp}:${ep}` : imdb;
      const clave = [ctx.tipo, ctx.tmdbId, vid, cands.map(a=>a.id).join('|')].join('·');
      let b = _FTE_BQ.get(clave);
      // Reutilizar (precarga que aprovecha la ficha, volver a abrir, repintar): es una lectura de caché, no otra consulta
      if(b){ if(!b.contadaCache){ b.contadaCache = true; b.cands.forEach(a=>{ if(typeof addonsDiagCache==='function') addonsDiagCache(a.id); }); } return b; }
      const et = typeof addonEtiquetas==='function' ? addonEtiquetas() : new Map();
      b = {clave, t:ahora, cands, nombres:cands.map(a=>et.get(a.id) || a.nombre), resultados:[], filas:cands.map(()=>[]), descartes:cands.map(()=>0), crudos:cands.map(()=>null),
        estados:cands.map(()=>({txt:'buscando…', ok:null, n:0})), pend:0, oyentes:new Set(), repes:new Map(), ctrls:[], gen:cands.map(()=>0)};
      if(!ctx.nas && typeof _adbPrepararCuenta==='function') _adbPrepararCuenta();   // AllDebrid: foto de tu cuenta mientras buscan los addons
      _FTE_BQ.set(clave, b);
      const avisar = ()=>[...b.oyentes].forEach(f=>{ try{ f(); }catch(e){} });
      const jugable = r => (r.clase.tipo==='play')*2 + (r.compat && r.compat.nivel!=='no');
      // Agrupa las repetidas (misma descarga o mismo enlace sin firma) con las reglas del núcleo: siempre a partir de todas las filas
      // y en el orden fijo de los proveedores, así da lo mismo quién contestó antes y un reintento sustituye lo suyo sin descolocar lo demás.
      // Cada grupo conserva todos sus orígenes (r.provs) aunque cambie el representante. Se muta la misma lista b.resultados.
      const estadoGrupo = e => e.ok===true ? (e.mas || e.limite ? 'truncado' : 'ok') : e.ok===false ? 'fallo' : 'pendiente';
      const reagrupar = ()=>{
        const {grupos, stats} = AddonsNucleo.agrupar(b.filas.map((f,p)=>f.map(r=>({clave:r.clave, parecida:r.parecida, puntos:jugable(r)})).concat(Array(b.descartes[p]).fill({valida:false}))), b.estados.map(estadoGrupo));
        const out = grupos.map(g=>{
          const r = b.filas[g.rep.p][g.rep.i];
          r.provs = g.ids; r.otros = g.ids.filter(p=>p!==g.rep.p).map(p=>b.nombres[p]);
          return r;
        });
        b.resultados.splice(0, b.resultados.length, ...out);
        b.stats = stats; b.agrupado = {grupos, stats};
      };
      const procesar = (proveedor, raw, desde)=>{
        const a = cands[proveedor];
        let n = 0;
        raw.slice(desde, desde+FTE_BLOQUE).forEach((original,i)=>{
          const s = _fuenteLimpia(original);
          if(!s || !(s.url || s.externalUrl || s.infoHash || s.ytId)){ b.descartes[proveedor]++; return; }   // sin nada que abrir: descartada
          const meta = _fteMetadatos(original);
          b.filas[proveedor].push({s, a, proveedor, etiqueta:b.nombres[proveedor], pos:desde+i, meta, tipoT: ctx.tipo==='tv' ? _fteTipoTorrent(s) : {clase:'pelicula'}, clase:_clasificarFuente(s), compat:_fteCompat(s,meta),
            clave:AddonsNucleo.claveGrupo(original), parecida:AddonsNucleo.claveParecida(_fteNombreTorrent(s), meta.tamano)});
          n++;
        });
        return n;
      };
      // Búsqueda cerrada: su aportación se apunta una vez (un reintento o «+500» sustituyen la entrada; reabrir la ficha no suma)
      const apuntarBusqueda = ()=>{
        if(b.pend || b.olvidada || !b.agrupado || typeof addonsDiagBusqueda!=='function') return;
        b.regId = b.regId || AddonsNucleo.nuevoId();
        addonsDiagBusqueda(b.regId, AddonsNucleo.entradaBusqueda(cands.map(x=>x.id), b.estados.map(estadoGrupo), b.agrupado, tipoA));
      };
      const txtEstado = (total, proc)=> !total ? 'sin resultados' : total>proc ? `${proc} de ${total} resultados` : `${total} resultados`;
      // Una sola petición real por proveedor y búsqueda (o por reintento): aquí se mide y se apunta
      const lanzar = (proveedor, intento)=>{
        const a = cands[proveedor], plazo = intento==='reintento' ? ADDON_MS_REINTENTO : ADDON_MS;
        const gen = ++b.gen[proveedor];
        const ctrl = new AbortController(); b.ctrls[proveedor] = ctrl;
        b.pend++;
        b.estados[proveedor] = {txt: intento==='reintento' ? 'reintentando…' : 'buscando…', ok:null, n:0, reintentando: intento==='reintento'};
        const t0 = performance.now();
        const p = a.streams ? a.streams(ctx, imdb, ctx.tipo==='tv' ? temp : null, ctx.tipo==='tv' ? ep : null, {ms:plazo, signal:ctrl.signal})
                            : _fetchAddon(_addonUrl(a,'stream',tipoA,vid), {ms:plazo, signal:ctrl.signal, sinCache: intento==='reintento'});
        // Salvaguarda general: nunca antes del plazo del propio fetch
        let tmTope;
        const tope = new Promise((_,mal)=>{ tmTope = setTimeout(()=>{ ctrl.abort(); mal(Object.assign(new Error('No respondió a tiempo'), {tipo:'timeout'})); }, Math.max(_FTE_ADDON_TOPE, plazo+5000)); });
        let diag = null;
        Promise.race([p, tope]).then(d=>{
          if(b.olvidada || gen!==b.gen[proveedor]) return;   // búsqueda olvidada (pausa, cuenta) o sustituida por un reintento
          const raw = Array.isArray(d&&d.streams) ? d.streams : [];
          b.filas[proveedor] = []; b.descartes[proveedor] = 0;
          b.crudos[proveedor] = raw.length>FTE_BLOQUE ? raw.slice(0, FTE_CRUDOS_MAX) : null;
          const n = procesar(proveedor, raw, 0);
          const proc = Math.min(raw.length, FTE_BLOQUE);
          b.estados[proveedor] = {txt: txtEstado(raw.length, proc), ok: true, vacio: !raw.length, n, total: raw.length, proc, mas: raw.length>proc};   // vacía también es respuesta válida
          reagrupar();
          diag = {r: n ? 'datos' : 'vacio', n, tot: raw.length, tope: raw.length>FTE_BLOQUE};
        }).catch(e=>{
          if(gen!==b.gen[proveedor]) return;
          const tipo = b.olvidada ? 'cancelada' : AddonsNucleo.tipoError(e);
          if(b.olvidada) return void (diag = {r:'cancelada'});
          const espera = e && e.espera ? Date.now()+e.espera : 0;
          b.estados[proveedor] = {txt: String(e && e.message || 'Error').replace(/\.$/,''), ok:false, n:0, tipo, espera};
          b.filas[proveedor] = []; b.descartes[proveedor] = 0; reagrupar();
          diag = {r: tipo, http: e && e.status};
        }).finally(()=>{
          clearTimeout(tmTope);
          b.pend--;
          if(diag && typeof addonsDiagRegistrar==='function')
            addonsDiagRegistrar(a.id, {...diag, t:Date.now(), ms:performance.now()-t0, int:intento, rec:tipoA});
          if(!b.pend && !b.resultados.length) b.sinNada = true; else if(b.resultados.length) b.sinNada = false;
          apuntarBusqueda();
          if(gen===b.gen[proveedor] && b.estados[proveedor].ok===false && b.estados[proveedor].tipo && _FTE_TECNICOS.has(b.estados[proveedor].tipo))
            b.estados[proveedor].revisar = typeof addonsDiagDe==='function' && AddonsNucleo.revisar(addonsDiagDe(a.id));
          avisar();
        });
      };
      // Reintento manual de un proveedor que falló (hasta 15 s). Nunca a los que respondieron, ni dos a la vez,
      // ni antes de la espera que pidió el servidor.
      b.puedeReintentar = i => { const e = b.estados[i]; return !!e && e.ok===false && !!e.tipo && !e.reintentando && e.tipo!=='cancelada' && !(e.espera && e.espera>Date.now()); };
      b.reintentar = i => { if(b.olvidada || !b.puedeReintentar(i)) return false; b.t = Date.now(); b.sinNada = false; lanzar(i, 'reintento'); avisar(); return true; };
      b.reintentarFallidos = () => cands.map((_,i)=>i).filter(i=>b.puedeReintentar(i)).map(i=>b.reintentar(i)).filter(Boolean).length;
      // Más de 500: procesa el siguiente bloque de lo ya recibido, sin volver a preguntar
      b.procesarMas = i => {
        const e = b.estados[i], raw = b.crudos[i];
        if(!e || !e.mas || !raw) return false;
        const desde = e.proc, n = procesar(i, raw, desde);
        const proc = Math.min(raw.length, desde+FTE_BLOQUE);
        Object.assign(e, {n: e.n+n, proc, mas: proc<raw.length, txt: txtEstado(e.total, proc), limite: proc>=raw.length && e.total>raw.length});
        reagrupar();
        apuntarBusqueda();
        avisar();
        return true;
      };
      cands.forEach((_,proveedor)=>lanzar(proveedor, 'inicial'));
      return b;
    }
    // Para adelantar la búsqueda (al pasar por «Ver ahora», o el siguiente capítulo durante los créditos): mismos pasos que el panel
    async function _fteAdelantar(ctx){
      try{
        if(!ctx || (ctx.tipo!=='movie' && ctx.tipo!=='tv') || ctx.nas) return null;
        if(!addonsLeer().some(a=>a.activo!==false)) return null;
        const imdb = await _imdbIdDe(ctx.tipo, ctx.tmdbId);
        const tipoA = ctx.tipo==='tv' ? 'series' : 'movie', vid = ctx.tipo==='tv' ? `${imdb}:${ctx.season}:${ctx.episode}` : imdb;
        const cands = addonsActivas('stream',tipoA,vid).concat(_fteIntegrados(ctx));
        return cands.length ? _fteBuscarEn(ctx, imdb, cands, tipoA, ctx.season, ctx.episode) : null;
      }catch(e){ return null; }
    }
    // AllDebrid: de estos resultados (ya en el orden que prefieres), cuáles tiene ya. Se pregunta por lotes (js/debrid.js)
    // y cada resultado cambia en cuanto llega su lote: r.adb = 'si' (al instante) | 'no' (requiere preparación) | '?' (desconocido).
    // opc: {senal, prioridad, alAvanzar()}. Devuelve si algo ha cambiado.
    async function _fteMarcarAdb(todos, candidatos, opc){
      if(typeof _adbComprobar!=='function') return false;
      opc = opc || {};
      const pedir = candidatos.filter(r=>r.clase && r.clase.debrid && r.adb==null).map(r=>_hashDeFuente(r.s)).filter(Boolean);
      if(!pedir.length) return false;
      let cambio = false;
      const aplicar = parcial=>{
        let c = false;
        todos.forEach(r=>{
          if(!r.clase || !r.clase.debrid) return;
          const h = _hashDeFuente(r.s); if(!h || !parcial.has(h)) return;
          const v = parcial.get(h), nv = v===true ? 'si' : v===false ? 'no' : '?';
          if(r.adb!==nv){ r.adb = nv; c = true; }
        });
        if(c){ cambio = true; if(typeof opc.alAvanzar==='function') opc.alAvanzar(); }
      };
      await _adbComprobar(pedir, {senal:opc.senal, prioridad:opc.prioridad, alAvanzar:aplicar});
      // Lo que no ha tenido respuesta (y no se ha cancelado) queda «desconocido»: así no se vuelve a pedir en bucle
      if(!(opc.senal && opc.senal.aborted)) candidatos.forEach(r=>{ if(r.clase && r.clase.debrid && r.adb==null){ r.adb = '?'; cambio = true; } });
      return cambio;
    }
    // Estado de AllDebrid de un resultado, con su etiqueta: ⚡ al instante, ⏳ comprobando, ⬇ requiere preparación, ❓ desconocido
    function _fteEstadoAdb(r){
      if(r.adb==='si') return ['⚡ Disponible al instante','ok'];
      if(r.adb==='no') return ['⬇ Requiere preparación','tor'];
      const h = _hashDeFuente(r.s);
      if(r.adb==null && h && typeof _adbPendiente==='function' && _adbPendiente(h)) return ['⏳ Comprobando','tor'];
      return ['❓ Disponibilidad desconocida','tor'];
    }
    function _fteTagAdb(r){ const [txt, cls] = _fteEstadoAdb(r); return _fEl('span',{class:'fte-tag '+cls,'data-adb':'1',text:txt,title:'AllDebrid'}); }
    const _fteRangoCompat = r => ({si:3, quizas:2, no:1, tor:0})[r.compat ? r.compat.nivel : 'tor'] ?? 0;
    // Lista de lo que se puede reproducir aquí, en el orden en que se ve: el reproductor la usa para «Probar otra»
    window._fteReproducibles = [];
    function _fteCargando(txt){ return _fEl('div',{class:'fte-cargando',role:'status'}, _fEl('span',{class:'fte-spin','aria-hidden':'true'}), _fEl('span',{text:txt})); }

    // ── Tarjeta de un resultado ──
    // Etiquetas con lo importante, el nombre del torrent o archivo, un botón principal y el resto en «⋯».
    function _fteEtiquetas(r, ctx){
      const m = r.meta, t = [];
      const add = (txt, cls) => t.push(_fEl('span',{class:'fte-tag'+(cls?' '+cls:''),text:txt}));
      if(!ctx.nas && r.compat && r.compat.nivel==='si') add('▶ Se ve aquí','ok');
      if(!ctx.nas && r.compat && r.compat.nivel==='no' && r.s.url) t.push(_fEl('span',{class:'fte-tag vlc',text:'Mejor en VLC',title:'No se puede ver en este navegador: '+r.compat.motivo}));
      if(m.alInstante) add('⚡ Al instante','ok');
      if(m.calidad) add(m.calidad>=2160?'4K':m.calidad+'p','q');
      if(m.dv) add('Dolby Vision'); else if(m.hdr) add('HDR');
      if(r.tipoT && r.tipoT.clase==='temporada') add('Temporada'+(r.tipoT.temporada?' '+r.tipoT.temporada:'')+' completa','pack');
      if(r.tipoT && r.tipoT.clase==='serie') add('Serie completa','pack');
      // En los packs, el tamaño que indica el addon suele ser el de un solo capítulo: mejor no mostrarlo
      if(m.tamano && !(r.tipoT && (r.tipoT.clase==='temporada'||r.tipoT.clase==='serie'))) add(_nasBytes(m.tamano));
      if(m.semillas>=0) add('👤 '+m.semillas.toLocaleString('es-ES'));
      const idioma = m.cast ? 'Castellano' : m.lat ? 'Latino' : m.es ? 'Español' : m.multi ? 'Multi' : m.pt ? 'Portugués' : m.en ? 'Inglés' : (m.clasif && m.clasif.audio.some(a=>a.etiqueta==='VO')) ? 'VO' : '';
      if(idioma) add(idioma, m.es ? 'es' : '');
      // Audio: origen (MIC, LINE, digital) y códec/canales por pista. Del nombre = deducido; de las pistas = verificado (✓)
      const pistas = (m.clasif && m.clasif.audio) || [], varias = pistas.length > 1;
      pistas.forEach(a=>{
        const dudoso = a.origen==='?' && ctx.filtros && ctx.filtros.ocultarMic;
        const dato = [{mic:'MIC',line:'LINE',digital:'Digital'}[a.origen]||'', [a.codec && a.codec.toUpperCase(), a.canales].filter(Boolean).join(' '), dudoso ? 'origen ?' : ''].filter(Boolean);
        if(!dato.length) return;
        const quien = varias ? ({cast:'CAST',lat:'LAT',es:'ES',en:'EN',otro:a.etiqueta||'Otro'}[a.idioma]||'') : '';
        t.push(_fEl('span',{class:'fte-tag'+(a.origen==='mic'?' tor':''),text:(a.verificado?'✓ ':'')+[quien, ...dato].filter(Boolean).join(' '),title:a.verificado?'Pista verificada':'Deducido del nombre'}));
      });
      if(!pistas.length && ctx.filtros && ctx.filtros.ocultarMic) add('Origen ?');
      if(m.subEs) add('Subs ES');
      if(r.clase && r.clase.tipo==='no' && _hashDeFuente(r.s) && !ctx.nas) add('Torrent','tor');
      if(r.clase && r.clase.debrid && !ctx.nas) t.push(_fteTagAdb(r));
      if(m.cam) add('CAM','tor');
      return _fEl('div',{class:'fte-tags'}, ...t);
    }
    // Recuentos de la búsqueda: brutos, válidos, descartados, repetidos dentro de un addon, grupos y coincidencias entre addons
    function _fteRecuento(st){
      const n = (x, uno, varios) => x+' '+(x===1 ? uno : varios);
      return [n(st.brutos,'recibida','recibidas'), n(st.validos,'válida','válidas'), st.descartados ? n(st.descartados,'descartada','descartadas') : null,
        st.repInternos ? n(st.repInternos,'repetida en su addon','repetidas en su addon') : null, n(st.grupos,'grupo','grupos'),
        n(st.compartidos,'en varios addons','en varios addons'), st.exclusivos==null ? 'Exclusivos: sin determinar' : n(st.exclusivos,'exclusivo','exclusivos'),
        st.posibles ? n(st.posibles,'posible coincidencia','posibles coincidencias') : null, st.parcial ? 'parcial' : null].filter(Boolean).join(' · ');
    }
    function _fteTarjeta(r, ctx){
      const s = r.s, a = r.a;
      const nombre = _fteNombreTorrent(s), archivo = _fteArchivo(s);
      const sitio = (String(s.description||'').match(/⚙️?\s*([^\n👤💾]+)/u)||[])[1];
      const origen = [r.etiqueta || a.nombre, sitio && sitio.trim()].filter(Boolean).join(' · ');
      const estado = _fEl('p',{class:'fte-estado',role:'status','aria-live':'polite'});
      const tarjeta = _fEl('article',{class:'fte-card'},
        _fteEtiquetas(r, ctx),
        _fEl('h4',{class:'fte-card-tit',text:nombre, title:nombre}),
        archivo ? _fEl('p',{class:'fte-card-sub',text:'Archivo: '+archivo, title:archivo}) : null,
        _fEl('p',{class:'fte-card-origen',text:origen}),
        r.otros && r.otros.length ? _fEl('p',{class:'fte-card-origen fte-tambien',text:'También disponible en '+r.otros.join(', ')}) : null);
      const acciones = ctx.nas ? _nasAccionTarjeta(r, ctx, estado) : _fteAcciones(r, ctx, estado);
      tarjeta.append(acciones, estado);
      tarjeta._r = r;   // para actualizar su estado de AllDebrid sin repintar la lista
      return tarjeta;
    }
    // Acciones en «Ver»: la principal visible y las demás en un menú «⋯»
    function _fteAcciones(r, ctx, estado){
      const s = r.s, c = r.clase || _clasificarFuente(s), nombre = s.name || r.a.nombre;
      const fila = _fEl('div',{class:'fte-card-acc'}), menu = _fEl('div',{class:'fte-menu',hidden:true});
      const itemMenu = (txt, ico, props) => _fEl(props && props.href ? 'a' : 'button', {class:'fte-menu-item', type: props && props.href ? null : 'button', ...props}, _fEl('span',{class:'fte-menu-ico','aria-hidden':'true',text:ico}), txt);
      let principal = null;
      const noAqui = r.compat && r.compat.nivel==='no';
      const reproducir = ()=>reproducirFuente(s,{...ctx,fuente:nombre,version:_fteVersion(r)});
      if(c.tipo==='play' && !noAqui) principal = _fEl('button',{type:'button',class:'fte-btn fte-btn-prim',onclick:reproducir},'▶ Reproducir');
      else if(c.tipo==='externa') principal = _fEl('a',{class:'fte-btn fte-btn-prim',href:c.href,target:'_blank',rel:'noopener noreferrer'},'Abrir ↗');
      const nas = _nasBotonEnVer(s, r.a, ctx, estado, r.tipoT);
      if(!principal && nas){ nas.className = 'fte-btn fte-btn-prim'; principal = nas; }
      else if(nas) menu.append(itemMenu(nas.textContent, '⇣', {onclick:()=>nas.click()}));
      // VLC, copiar y descargar (solo si hay un enlace directo)
      const vlc = !s.proxyHeaders && s.url && _vlcHref(s.url, 'stream', ctx.titulo);
      if(vlc){
        const movil = _esVLCiOS() || _esAndroid();
        const abrirVLC = ()=>{ if(movil){ _pausarParaVLC(); estado.textContent='Abriendo VLC… Si no se abre, comprueba que esté instalado o copia el enlace.'; } else _guardarListaVLC(s.url,ctx.titulo,estado); };
        if(noAqui && !principal){
          // No se puede ver en el navegador: la acción principal es VLC (y se avisa del motivo)
          principal = movil ? _fEl('a',{class:'fte-btn fte-btn-prim',href:vlc,onclick:abrirVLC},'Abrir en VLC') : _fEl('button',{type:'button',class:'fte-btn fte-btn-prim',onclick:abrirVLC},'Abrir en VLC');
          menu.append(_fEl('p',{class:'fte-menu-nota',text:'No se puede ver en este navegador ('+r.compat.motivo+'). En VLC sí.'}));
        }else if(movil) menu.append(itemMenu('Abrir en VLC','◉',{href:vlc,onclick:abrirVLC}));
        else menu.append(itemMenu('Abrir en VLC (.m3u)','◉',{onclick:abrirVLC}));
      }
      if(c.tipo==='play' && noAqui) menu.append(itemMenu('Intentar reproducir aquí','▶',{onclick:reproducir}));
      if(s.url && _urlStreamValida(s.url)){
        menu.append(itemMenu('Copiar enlace','⧉',{onclick:()=>_copiarFuenteVLC(s.url,estado)}));
        if(_esArchivoDescargable(s.url)){
          const vlcIOS = _esVLCiOS(), txt = 'Descargar'+(vlcIOS?' en VLC':' el archivo');
          const disparar = ()=>{
            if(vlcIOS){ _pausarParaVLC(); estado.textContent='Descarga enviada a VLC. Mira allí el progreso y que haya espacio.'; location.href=_vlcHref(s.url,'download'); }
            else{
              estado.textContent='Se abrirá el archivo original. Si el navegador lo reproduce, usa su opción de descargar.';
              const a=_fEl('a',{href:_urlSegura(s.url),download:'',target:'_blank',rel:'noopener noreferrer',referrerpolicy:'no-referrer'});
              document.body.append(a); a.click(); a.remove();
            }
          };
          menu.append(itemMenu(txt,'⤓', vlcIOS ? {href:_vlcHref(s.url,'download'),onclick:()=>{ _pausarParaVLC(); estado.textContent='Descarga enviada a VLC. Mira allí el progreso y que haya espacio.'; }}
                                               : {href:_urlSegura(s.url),download:'',target:'_blank',rel:'noopener noreferrer',referrerpolicy:'no-referrer',onclick:()=>{ estado.textContent='Se abrirá el archivo original. Si el navegador lo reproduce, usa su opción de descargar.'; }}));
        }
      }
      if(c.tipo==='play' && c.aviso) menu.append(_fEl('p',{class:'fte-menu-nota',text:c.aviso}));
      menu.append(itemMenu('Marcar como rota','✕',{onclick:()=>{ _fteMarcarRota(s); if(typeof window._fteAlRomper==='function') window._fteAlRomper(); }}));
      if(principal) fila.append(principal);
      else fila.append(_fEl('span',{class:'fte-no-compat',title:c.motivo||''},'No compatible: '+(c.motivo||'formato desconocido')));
      if(menu.childNodes.length){
        const btnMas = _fEl('button',{type:'button',class:'fte-btn fte-btn-mas','aria-expanded':'false','aria-label':'Más opciones',
          onclick:()=>{ const abrir = menu.hidden; menu.hidden = !abrir; btnMas.setAttribute('aria-expanded', String(abrir)); btnMas.classList.toggle('on', abrir); }},'⋯');
        fila.append(btnMas);
      }
      return _fEl('div',{}, fila, menu);
    }

    // Acciones stream y download de VLC para iOS y Android:
    // https://wiki.videolan.org/Documentation:IOS/
    function _esVLCiOS(){
      return /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
        (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
    }
    function _esAndroid(){
      return /Android/i.test(navigator.userAgent) || _tieneExoNativo();
    }
    // En Android (también la app de la tele) el vídeo se pasa a VLC con un «intent»
    function _vlcIntentAndroid(u, titulo){
      try{
        const x = new URL(u);
        const extra = titulo ? `S.title=${encodeURIComponent(String(titulo).slice(0,140))};` : '';
        return `intent://${x.host}${x.pathname}${x.search}#Intent;scheme=${x.protocol.replace(':','')};action=android.intent.action.VIEW;type=video/*;package=org.videolan.vlc;${extra}end`;
      }catch(e){ return null; }
    }
    function _vlcHref(enlace, accion='stream', titulo=''){
      const u = _urlStreamValida(enlace);
      if(!u || (accion!=='stream' && accion!=='download')) return null;
      if(_esAndroid() && accion==='stream') return _vlcIntentAndroid(u, titulo);
      return 'vlc-x-callback://x-callback-url/'+accion+'?url='+encodeURIComponent(u);
    }
    function _guardarListaVLC(enlace, titulo, estado){
      const u=_urlSegura(enlace); if(!u) return;
      _pausarParaVLC();
      const nombre=String(titulo||'CineMood').replace(/[\r\n\u0000-\u001f]/g,' ').slice(0,180);
      const lista='#EXTM3U\n#EXTINF:-1,'+nombre+'\n'+u+'\n';
      const blob=new Blob([lista],{type:'audio/x-mpegurl;charset=utf-8'});
      const blobUrl=URL.createObjectURL(blob);
      const a=document.createElement('a');
      a.href=blobUrl;
      a.download=(nombre.replace(/[^a-z0-9áéíóúüñ _-]/gi,'').trim().slice(0,80)||'CineMood')+'.m3u';
      document.body.append(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(blobUrl),60000);
      if(estado) estado.textContent='Se ha generado una lista .m3u. En Descargas: clic derecho → Abrir con → VLC. Es solo un acceso al vídeo, no una copia offline. No compartas la lista.';
    }
    function _abrirVLCVisor(ev){
      const srcActual = window._visorSrcActual || document.getElementById('visor-video').currentSrc || document.getElementById('visor-video').src;
      const tituloActual = document.getElementById('visor-titulo').textContent;
      if(_esAndroid()){
        ev.preventDefault();
        const u = _urlStreamValida(srcActual), it = u && _vlcIntentAndroid(u, tituloActual);
        if(it){ _pausarParaVLC(); location.href = it; }
        return;
      }
      if(!_esVLCiOS()){
        ev.preventDefault();
        _guardarListaVLC(srcActual, tituloActual);
      }else _pausarParaVLC();
    }
    function _esArchivoDescargable(enlace){
      const u=_urlSegura(enlace); if(!u) return false;
      // Una lista HLS/DASH no es el archivo completo para uso sin conexión.
      return !/\.(m3u8|mpd)(?:$)/i.test(new URL(u).pathname);
    }
    function _pausarParaVLC(){
      const v=document.getElementById('visor-video');
      if(v && !v.paused) v.pause();
    }
    async function _copiarFuenteVLC(enlace, estado){
      const u=_urlStreamValida(enlace); if(!u) return;
      try{
        if(window.CineMoodTV && typeof window.CineMoodTV.copiar === 'function'){
          window.CineMoodTV.copiar(u);
          estado.textContent='Enlace copiado al portapapeles del dispositivo. No compartas este enlace: puede incluir acceso privado.';
          return;
        }
        await navigator.clipboard.writeText(u);
        estado.textContent=_esVLCiOS() ? 'Enlace copiado. En VLC: Red → Abrir flujo de red. No compartas este enlace: puede incluir acceso privado.' : (_esAndroid() ? 'Enlace copiado. En VLC: Más → Nuevo flujo, pega el enlace y abre. No compartas este enlace.' : 'Enlace copiado. En VLC del Mac/PC: Archivo → Abrir red, pega el enlace y abre. No compartas este enlace: puede incluir acceso privado.');
      }catch(e){
        const input=_fEl('input',{type:'text',value:u,readonly:true,'aria-label':'Enlace privado para copiar',style:'width:100%;min-width:0;padding:10px;font-size:16px;margin-top:8px'});
        estado.replaceChildren(document.createTextNode('Mantén pulsado el enlace para copiarlo. No lo compartas.'),input);
        input.focus(); input.select();
      }
    }

    // ══ «Ver» directo (modo tele): como en la app de la tele, se pregunta a todos tus addons a la vez y empieza sola
    //    la mejor fuente que se puede ver en ESTE aparato (en el iPhone, nada de MKV ni audio DTS/TrueHD).
    //    Si ninguna se ve aquí, se abre la lista de fuentes (con VLC) para que elijas tú. «Fuentes» sigue abriendo la lista.
    //    estado(texto) recibe cómo va la búsqueda; devuelve 'play', 'lista' o 'cancelado'.
    async function verDirecto(ctx, estado, alAddon){
      const turno = (window._vdTurno = (window._vdTurno||0) + 1);
      const vivo = ()=>turno===window._vdTurno;
      const decir = t=>{ if(vivo() && typeof estado==='function') estado(t); };
      let addons = addonsLeer();
      if(!addons.length && sesionActual && typeof addonsSync==='function'){ decir('Trayendo tus addons…'); await addonsSync(); if(!vivo()) return 'cancelado'; addons = addonsLeer(); }
      if(!addons.length){ abrirFuentes(ctx); return 'lista'; }
      decir('Buscando la mejor fuente…');
      let imdb;
      try{ imdb = await _imdbIdDe(ctx.tipo, ctx.tmdbId); }catch(e){ if(!vivo()) return 'cancelado'; _aviso(e.message, true); return 'lista'; }
      if(!vivo()) return 'cancelado';
      const tipoA = ctx.tipo==='tv' ? 'series' : 'movie';
      const vid = ctx.tipo==='tv' ? `${imdb}:${ctx.season}:${ctx.episode}` : imdb;
      const cands = addonsActivas('stream',tipoA,vid).concat(_fteIntegrados(ctx));
      if(!cands.length){ abrirFuentes(ctx); return 'lista'; }
      const bq = _fteBuscarEn(ctx, imdb, cands, tipoA, ctx.season, ctx.episode), resultados = bq.resultados;
      const rotas = _fteRotas();
      const buenas = ()=>resultados.filter(r=>r.clase.tipo==='play' && r.compat && (r.compat.nivel==='si' || r.compat.nivel==='quizas') && !rotas.has(_fteClaveRota(r.s)));
      // En el móvil, 1080p es lo ideal (4K pesa mucho y no se aprecia); en pantallas grandes, 4K delante
      const grande = Math.max(screen.width||0, screen.height||0) >= 1800 && !_esVLCiOS() && !_esAndroid();
      const nivelCal = q => grande ? ({2160:6, 1080:5, 1440:5, 720:3}[q] || (q ? 1 : 2)) : ({1080:6, 720:5, 1440:4, 2160:3}[q] || (q ? 1 : 2));
      // Siguiente capítulo: primero la misma versión que el anterior (mismo grupo y calidad: mismo idioma y pistas)
      const ant = ctx.versionAnterior || null;
      const misma = r => !!ant && ((ant.hash && _hashDeFuente(r.s)===ant.hash) || (ant.grupo && _fteGrupo(r.s)===ant.grupo && r.meta.calidad===ant.calidad));
      // Como en la tele: idioma ante todo; luego lo que se ve aquí seguro, al instante, capítulo suelto, calidad y semillas. CAM, al final
      const orden = (x,y)=>(x.meta.cam-y.meta.cam) || (x.meta.descarga-y.meta.descarga) || (_ftePriIdioma(y.meta)-_ftePriIdioma(x.meta)) || (misma(y)-misma(x)) ||
        ((y.adb==='si' || y.meta.alInstante)-(x.adb==='si' || x.meta.alInstante)) || ((y.compat.nivel==='si')-(x.compat.nivel==='si')) ||
        (_ftePack(x)-_ftePack(y)) || (nivelCal(y.meta.calidad)-nivelCal(x.meta.calidad)) || (y.meta.semillas-x.meta.semillas);
      // ¿Ya está la ideal? Al instante, en castellano, 1080p o más y que se ve aquí; o la misma versión del capítulo anterior
      const ideal = ()=>buenas().some(r=>!r.meta.cam && (misma(r) || (r.meta.alInstante && _ftePriIdioma(r.meta)===4 && r.meta.calidad>=1080 && r.compat.nivel==='si')));
      const avisar = (a, estado, n)=>{ if(vivo() && typeof alAddon==='function') try{ alAddon(a, estado, n); }catch(e){} };
      const contados = new Set();
      const repasar = ()=>bq.cands.forEach((a,i)=>{ const e = bq.estados[i]; if(e.ok!==null && !contados.has(i)){ contados.add(i); avisar(a, e.n ? 'ok' : 'nada', e.n); } });
      bq.cands.forEach((a,i)=>{ if(bq.estados[i].ok===null) avisar(a, 'busca'); });
      repasar();
      await new Promise(listo=>{
        const t0 = Date.now();
        // Se espera a todos los addons, salvo que ya esté la ideal (a partir de 1,5 s), o haya alguna buena a los 9 s (nunca más de 20 s)
        const fin = ()=>{ clearInterval(vigia); bq.oyentes.delete(repasar); listo(); };
        const vigia = setInterval(()=>{
          if(!vivo()){ fin(); return; }
          const seg = (Date.now()-t0)/1000;
          if(bq.pend<=0 || (seg>=1.5 && ideal()) || (seg>9 && buenas().length) || seg>20){ fin(); return; }
          decir(`Buscando la mejor fuente… ${resultados.length} encontradas`);
        }, 300);
        bq.oyentes.add(repasar);
      });
      if(!vivo()) return 'cancelado';
      let lista = buenas().sort(orden);
      // Torrents que AllDebrid tendría que preparar: las 20 primeras, en dos lotes de 10 (como mucho 8 s). Si tras el primero
      // la mejor ya se sabe que va al instante, no se espera al segundo. Se quitan las que no tiene.
      if(lista.slice(0,20).some(r=>r.clase.debrid && r.adb==null)){
        decir('Comprobando qué tiene AllDebrid…');
        const ctl = window._vdAdbCtl = new AbortController(), tope = setTimeout(()=>ctl.abort(), 8000);
        for(let vuelta = 0; vuelta < 2 && !ctl.signal.aborted; vuelta++){
          const dudosas = lista.slice(0,20).filter(r=>r.clase.debrid && r.adb==null);
          if(!dudosas.length || (vuelta>0 && !(lista[0].clase.debrid && lista[0].adb==null))) break;
          await _fteMarcarAdb(resultados, dudosas.slice(0,10), {senal:ctl.signal, prioridad:2});
          if(!vivo()){ ctl.abort(); clearTimeout(tope); return 'cancelado'; }
          lista = lista.filter(r=>r.adb!=='no').sort(orden);
          if(!lista.length) break;
        }
        clearTimeout(tope);
      }
      if(!lista.length){
        abrirFuentes(ctx);
        _aviso(resultados.length ? 'Ninguna fuente se puede ver directamente en este aparato: elige una de la lista (o ábrela en VLC).' : 'Tus addons no han encontrado fuentes para esto.', !resultados.length);
        return 'lista';
      }
      // El reproductor usa esta lista para pasar solo a la siguiente si una no arranca (como en la tele)
      window._fteReproducibles = lista.map(r=>({s:r.s, a:r.a})); window._fteReproduciblesK = _progKey(ctx);
      window._visorAuto = null;
      let r = lista[0];
      decir('Empezando…');
      reproducirFuente(r.s, {...ctx, fuente: r.s.name || r.a.nombre, version: _fteVersion(r)});
      return 'play';
    }
    // Grupo de la descarga («…-NTb», «[Grupo]»…) y versión de lo que se ve: el siguiente capítulo busca primero la misma
    function _fteGrupo(s){
      const n = String(s.filename || (String(s.description||'').split('\n')[0]) || '').replace(/\.(mkv|mp4|avi|m4v|webm|ts)$/i,'');
      const m = n.match(/-([A-Za-z0-9]{2,20})(?:\[[^\]]*\])?$/) || n.match(/^\[([^\]]{2,30})\]/);
      return m ? m[1].toLowerCase() : '';
    }
    function _fteVersion(r){ return {hash: (typeof _hashDeFuente==='function' && _hashDeFuente(r.s)) || '', grupo: _fteGrupo(r.s), calidad: r.meta.calidad}; }
    function cancelarVerDirecto(){ window._vdTurno = (window._vdTurno||0) + 1; if(window._vdAdbCtl){ window._vdAdbCtl.abort(); window._vdAdbCtl = null; } }
