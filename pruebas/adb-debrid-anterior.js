// Copia de js/debrid.js ANTES del cambio de 2027-01-02, solo para la prueba que demuestra el fallo (no se carga en la app).
// CineMood · AllDebrid directo en la web (lo mismo que la app de Android TV 3.11)
// (Script clásico, después de addons.js, fuentes.js, reproductor.js y videos.js: todo comparte el mismo ámbito global.)
//
// Los torrents de tus addons (solo el hash) se ven con tu cuenta de AllDebrid: al darle a reproducir,
// AllDebrid da el enlace del archivo (en un pack, el del capítulo). Solo si ya lo tiene guardado; si no, se quita de tu cuenta.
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

    async function _adbTor(ruta, params){
      const key = _adbClaveTorrents();
      const u = new URL(ADB_BASE + ruta); u.searchParams.set('agent', 'cinemood');
      const r = await fetch(u, {method:'POST', body:new URLSearchParams(params), headers:{Authorization:'Bearer '+key}, credentials:'omit', referrerPolicy:'no-referrer'});
      let d; try{ d = await r.json(); }catch(e){ throw new Error('AllDebrid no responde.'); }
      if(!d || d.status!=='success') throw new Error(_adbMsg(d && d.error && d.error.code, d && d.error && d.error.message));
      return d.data || {};
    }

    // De estos torrents, cuáles tiene ya AllDebrid: una sola llamada para todos (como la tele). Los que no tiene
    // se quitan de tu cuenta al momento. Lo sabido se recuerda un rato (lo que no tiene, 1 h) para no volver a preguntar.
    const _adbSabido = new Map();   // hash → {ok, t}
    async function _adbEnCache(hashes){
      const ahora = Date.now(), res = new Map(), pedir = [];
      [...new Set(hashes.map(h=>String(h).toLowerCase()))].forEach(h=>{
        const e = _adbSabido.get(h);
        if(e && ahora-e.t < (e.ok ? 10*60e3 : 60*60e3)) res.set(h, e.ok); else pedir.push(h);
      });
      if(!pedir.length || !_adbClaveTorrents()) return res;
      const p = new URLSearchParams(); pedir.forEach(h=>p.append('magnets[]', h));
      const up = await _adbTor('/magnet/upload', p);
      (up.magnets || []).forEach((m,i)=>{
        if(!m || m.error) return;
        const h = String(m.hash || pedir[i] || '').toLowerCase(); if(!h) return;
        res.set(h, !!m.ready); _adbSabido.set(h, {ok:!!m.ready, t:ahora});
        if(!m.ready && m.id) _adbTor('/magnet/delete', {id: String(m.id)}).catch(()=>{});
      });
      return res;
    }
    // Hash → enlace del archivo que toca
    async function adbResolverTorrent(s, ctx){
      const up = await _adbTor('/magnet/upload', {'magnets[]': s.infoHash});
      const m = up.magnets && up.magnets[0];
      if(!m || m.error) throw new Error((m && m.error && m.error.message) || 'AllDebrid no acepta este torrent.');
      if(!m.ready){
        _adbSabido.set(String(s.infoHash).toLowerCase(), {ok:false, t:Date.now()});
        _adbTor('/magnet/delete', {id: String(m.id)}).catch(()=>{});
        throw new Error('AllDebrid no tiene este torrent guardado.');
      }
      const fs = await _adbTor('/magnet/files', {'id[]': String(m.id)});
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
