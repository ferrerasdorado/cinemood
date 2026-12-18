
// CineMood · CineMood Remote: «Ver en la tele», mando del móvil y continuidad entre aparatos
// (Se carga como script clásico: todo comparte el mismo ámbito global.)
//
// El móvil y la app de Android TV se encuentran en un canal en tiempo real de Supabase (Realtime),
// propio de tu cuenta. Cada tele avisa de que está encendida (presencia, con su id y su nombre) y cuenta
// qué se ve en ella; el móvil le manda órdenes («mando») a la tele elegida. No hay tablas: nada se guarda.
//  · Ficha: «Reproducir en la TV».
//  · Botón flotante → Mando: cruceta, OK, atrás, inicio, buscar con el teclado del móvil, reproducción,
//    audio y subtítulos, ajustes y addons de la tele, apagar. Con varias teles, se elige a cuál.
//  · Continuidad: viendo algo en el móvil con una tele encendida, «¿Continuamos en el salón?» lo pasa a la
//    tele en el mismo minuto; y desde el mando, «Seguir en el móvil» hace lo contrario.

    let _teleCanal = null, _teleUid = null;
    let _teles = [];                     // [{id, nombre, modelo, version, para}]
    const _teleEstados = {};             // id → último estado que ha contado esa tele (+ _t: cuándo llegó)
    const _teleAjustes = {}, _teleAddons = {};
    const TELE_LS = 'cm:tele-elegida';

    function _teleElegidaId(){ try{ return localStorage.getItem(TELE_LS)||''; }catch(e){ return ''; } }
    function _teleElegida(){ const id = _teleElegidaId(); return _teles.find(t=>t.id===id) || _teles[0] || null; }
    function _teleElegir(id){ try{ localStorage.setItem(TELE_LS, id); }catch(e){} _teleHola(); _mandoPintar(); _telePintar(); }

    function _teleConectar(){
      if(!sesionActual || typeof sb==='undefined' || !sb.channel) return;
      if(_teleCanal && _teleUid===sesionActual.user.id) return;
      if(_teleCanal){ try{ sb.removeChannel(_teleCanal); }catch(e){} }
      _teleUid = sesionActual.user.id;
      // canal privado: solo tu cuenta puede escuchar y mandar en él (reglas en realtime.messages)
      _teleCanal = sb.channel('cinemood-tele-'+_teleUid, {config:{private:true, broadcast:{self:false}, presence:{key:'movil-'+Math.random().toString(36).slice(2,8)}}});
      _teleCanal
        .on('presence', {event:'sync'}, ()=>{
          const est = _teleCanal.presenceState(), antes = _teles.map(t=>t.id).join();
          _teles = Object.keys(est).filter(k=>k==='tele' || k.startsWith('tele-')).map(k=>{
            const p = (est[k]&&est[k][0]) || {};
            // Las teles anteriores a la 3.32 entran como «tele», sin id: cumplen las órdenes sin «para»
            return {id: p.id || k, nombre: p.nombre || p.modelo || 'Android TV', modelo: p.modelo||'', version: p.version||'', para: p.id || ''};
          }).sort((a,b)=>a.nombre.localeCompare(b.nombre));
          const ahora = _teles.map(t=>t.id).join();
          _telePintar(); _mandoPintar();
          if(ahora!==antes){ if(_mandoAbierto) _teleHola(); _continuidadRevisar(true); }
        })
        .on('broadcast', {event:'abierto'}, ({payload})=>{
          _aviso((payload && payload.titulo) ? `«${payload.titulo}» en la TV` : 'Enviado a la TV');
          const b = document.getElementById('btn-tele'); if(b) b.classList.remove('enviando');
        })
        .on('broadcast', {event:'estado'}, ({payload})=>{
          if(!payload || !payload.de) return;
          _teleEstados[payload.de] = {...payload, _t: Date.now()};
          const t = _teles.find(x=>x.id===payload.de); if(t && payload.nombre) t.nombre = payload.nombre;
          _mandoPintar(); _teleFlotantePintar();
        })
        .on('broadcast', {event:'ajustes'}, ({payload})=>{ if(payload && payload.de){ _teleAjustes[payload.de] = payload; _mandoPintar(); } })
        .on('broadcast', {event:'addons'}, ({payload})=>{
          if(!payload || !payload.de) return;
          _teleAddons[payload.de] = payload; _mandoPintar();
          if(payload.recargados) _aviso(payload.error ? 'La tele no pudo actualizar los addons' : 'Addons actualizados en la tele', !!payload.error);
        })
        .subscribe();
    }

    function _teleMandar(op, datos, tele){
      const t = tele || _teleElegida(); if(!_teleCanal || !t) return Promise.resolve('sin-tele');
      return _teleCanal.send({type:'broadcast', event:'mando', payload:{...(datos||{}), op, para:t.para}});
    }
    function _teleHola(){ if(_mandoAbierto) _teleMandar('hola'); }

    function _telePintar(){
      _teleFlotantePintar();
      const b = document.getElementById('btn-tele'); if(!b) return;
      const p = typeof peliculaActual!=='undefined' ? peliculaActual : null, t = _teleElegida();
      b.hidden = !(t && p && p.id);
      const sub = b.querySelector('.btn-tele-sub');
      if(sub && t) sub.textContent = t.nombre + (_teles.length>1 ? ' · cambiar en el mando' : '');
    }

    // Desde la ficha (película o serie). En series, si estás en un capítulo concreto, la tele va a esa temporada.
    // accion 'ver': la tele empieza a reproducir sola (con la mejor fuente; en series, por donde vas). 'ficha': solo la abre.
    async function verEnLaTele(accion){
      const p = peliculaActual, t = _teleElegida(); if(!p || !_teleCanal || !t) return;
      const b = document.getElementById('btn-tele'); if(b) b.classList.add('enviando');
      const tipo = p._tipo==='tv' ? 'tv' : 'movie';
      const r = await _teleCanal.send({type:'broadcast', event:'abrir', payload:{tipo, id:p.id, titulo:p.title||p.name||'', accion: accion==='ficha' ? 'ficha' : 'ver', para:t.para}});
      if(r!=='ok'){ if(b) b.classList.remove('enviando'); _aviso('No se pudo avisar a la TV. ¿Sigue abierta CineMood en ella?', true); return; }
      // Si la tele no confirma en 4 s, se quita el «enviando» igualmente
      setTimeout(()=>{ if(b) b.classList.remove('enviando'); }, 4000);
    }

    // ── Utilidades ───────────────────────────────────────────────────────
    const _ico = {
      tele: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="12" rx="2"/><path d="M9 21h6M12 17v4"/></svg>',
      arriba: '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
      abajo: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
      izquierda: '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
      derecha: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
      atras: '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
      inicio: '<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1z"/></svg>',
      play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z" class="relleno"/></svg>',
      pausa: '<svg viewBox="0 0 24 24"><path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z" class="relleno"/></svg>',
      menos: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v5h5"/></svg>',
      mas: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v5h-5"/></svg>',
      sig: '<svg viewBox="0 0 24 24"><path d="M5 4.5v15l10-7.5z" class="relleno"/><path d="M18 5v14"/></svg>',
      apagar: '<svg viewBox="0 0 24 24"><path d="M12 3v9"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/></svg>',
      playpausa: '<svg viewBox="0 0 24 24"><path d="M3 5v14l9-7z" class="relleno"/><path d="M15 5v14M20 5v14"/></svg>',
      parar: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="1.5" class="relleno"/></svg>',
      movil: '<svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/></svg>',
      x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
      lapiz: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    };
    function _b(cls, html, alPulsar, aria){
      const b = _fEl('button', {type:'button', class:cls, 'aria-label':aria||null});
      b.innerHTML = html;
      b.addEventListener('click', e=>{ e.stopPropagation(); try{ navigator.vibrate && navigator.vibrate(8); }catch(x){} alPulsar(e); });
      return b;
    }
    function _hms(ms){
      const s = Math.max(0, Math.floor((ms||0)/1000)), h = Math.floor(s/3600), m = Math.floor(s%3600/60), ss = s%60;
      return (h ? h+':'+String(m).padStart(2,'0') : m) + ':' + String(ss).padStart(2,'0');
    }
    /** Por dónde va ahora (entre dos estados de la tele se va sumando el tiempo si está reproduciendo) */
    function _posAhora(est){
      const r = est && est.rep; if(!r) return 0;
      let p = r.pos||0; if(r.play) p += (Date.now()-est._t) * (r.vel||1);
      return r.dur ? Math.min(p, r.dur) : p;
    }
    function _etiquetaEp(r){ return r && r.tipo==='tv' && r.t && r.e ? `T${r.t} · E${r.e}` : ''; }

    // ── Botón flotante: aparece con una tele encendida; si está reproduciendo, enseña qué ──
    function _teleFlotantePintar(){
      let f = document.getElementById('tele-flotante');
      const t = _teleElegida();
      if(!t || !sesionActual){ if(f) f.hidden = true; return; }
      if(!f){
        f = _fEl('button', {type:'button', id:'tele-flotante', class:'tele-flotante', 'aria-label':'Mando de la tele'});
        f.addEventListener('click', abrirMando);
        document.body.appendChild(f);
      }
      const est = _teleEstados[t.id], r = est && est.rep && est.rep.titulo ? est.rep : null;
      f.hidden = document.getElementById('visor')?.classList.contains('activo') || _mandoAbierto;
      f.classList.toggle('con-titulo', !!r);
      if(r){
        const pct = r.dur ? Math.min(100, _posAhora(est)/r.dur*100) : 0;
        f.innerHTML = `<span class="tf-ico">${r.play ? _ico.play : _ico.pausa}</span><span class="tf-txt"><b></b><small></small></span><i class="tf-barra"><i style="width:${pct.toFixed(1)}%"></i></i>`;
        f.querySelector('b').textContent = r.titulo; f.querySelector('small').textContent = [_etiquetaEp(r), t.nombre].filter(Boolean).join(' · ');
      } else f.innerHTML = `<span class="tf-ico">${_ico.tele}</span><span class="tf-punto"></span>`;
    }

    // ── El mando ─────────────────────────────────────────────────────────
    let _mandoAbierto = false, _mandoVista = 'mando', _mandoTimer = null, _mandoPistas = false;

    function abrirMando(){
      if(!_teleElegida()) return;
      let m = document.getElementById('mando');
      if(!m){
        m = _fEl('div', {id:'mando', class:'mando', role:'dialog', 'aria-modal':'true', 'aria-label':'Mando de la tele'});
        m.addEventListener('click', e=>{ if(e.target===m) cerrarMando(); });
        m.appendChild(_fEl('div', {class:'mando-hoja', id:'mando-hoja'}));
        document.body.appendChild(m);
      }
      _mandoAbierto = true; _mandoVista = 'mando'; _mandoPistas = false;
      m.classList.add('activo'); document.body.style.overflow = 'hidden';
      _teleHola();
      clearInterval(_mandoTimer);
      _mandoTimer = setInterval(()=>{ if(!_mandoAbierto) return; if(Date.now() % 20000 < 1000) _teleHola(); _mandoAhoraPintar(); }, 1000);
      _mandoPintar(true);
    }
    function cerrarMando(){
      const m = document.getElementById('mando'); if(!m) return;
      _mandoAbierto = false; clearInterval(_mandoTimer);
      _teleMandar('adios');
      m.classList.remove('activo'); document.body.style.overflow = '';
      _teleFlotantePintar();
    }

    function _mandoPintar(completo){
      if(!_mandoAbierto) return;
      const h = document.getElementById('mando-hoja'); if(!h) return;
      const t = _teleElegida();
      if(!t){ cerrarMando(); _aviso('La tele se ha desconectado'); return; }
      // Lo que el usuario está escribiendo no se toca: solo se repinta la vista si cambia algo que se ve
      const firma = [_mandoVista, _mandoPistas, t.id, _teles.map(x=>x.id+x.nombre).join(), JSON.stringify(_vistaFirma(t))].join('|');
      if(!completo && h._firma===firma){ _mandoAhoraPintar(); return; }
      const foco = document.activeElement && document.activeElement.id;
      h._firma = firma;
      h.replaceChildren(_mandoCabecera(t), _mandoPestanas(), ...(
        _mandoVista==='ajustes' ? [_mandoAjustes(t)] :
        _mandoVista==='addons' ? [_mandoAddons(t)] :
        [_mandoAhora(t), _mandoPistas ? _mandoPanelPistas(t) : _mandoCruceta(), _mandoTeclado(t)]));
      if(foco){ const e = document.getElementById(foco); if(e) e.focus(); }
      _mandoAhoraPintar();
    }
    function _vistaFirma(t){
      const est = _teleEstados[t.id]||{}, r = est.rep;
      if(_mandoVista==='ajustes') return _teleAjustes[t.id]||null;
      if(_mandoVista==='addons') return _teleAddons[t.id]||null;
      return {p: est.pantalla, r: r ? {...r, pos:0} : null};
    }

    function _mandoCabecera(t){
      const sel = _teles.length>1
        ? (()=>{ const s = _fEl('select', {class:'mando-teles', 'aria-label':'Televisor'});
            _teles.forEach(x=>{ const o = _fEl('option', {value:x.id, text:x.nombre}); if(x.id===t.id) o.selected = true; s.appendChild(o); });
            s.addEventListener('change', ()=>_teleElegir(s.value)); return s; })()
        : _fEl('b', {class:'mando-nombre', text:t.nombre});
      const renombrar = t.para ? _b('mando-cab-btn', _ico.lapiz, async ()=>{
        const n = await _pedirTexto('Nombre de esta tele', {valor:t.nombre});
        if(n && n.trim()){ _teleMandar('renombrar', {nombre:n.trim().slice(0,40)}, t); t.nombre = n.trim().slice(0,40); _mandoPintar(true); _telePintar(); }
      }, 'Cambiar el nombre de la tele') : null;
      return _fEl('div', {class:'mando-cab'},
        _fEl('span', {class:'mando-punto'}), sel, renombrar,
        _fEl('span', {class:'mando-hueco'}),
        _b('mando-cab-btn mando-apagar', _ico.apagar, async ()=>{
          if(await _confirmar('¿Apagar CineMood en «'+t.nombre+'»?', {aceptar:'Apagar'})){ _teleMandar('salir', null, t); cerrarMando(); }
        }, 'Apagar'),
        _b('mando-cab-btn', _ico.x, cerrarMando, 'Cerrar'));
    }

    function _mandoPestanas(){
      const p = (id, txt)=>{ const b = _fEl('button', {type:'button', class:'mando-pest'+(_mandoVista===id?' on':''), text:txt});
        b.addEventListener('click', ()=>{ _mandoVista = id; _mandoPistas = false;
          if(id==='ajustes') _teleMandar('ajustes'); if(id==='addons') _teleMandar('addons');
          _mandoPintar(true); }); return b; };
      return _fEl('div', {class:'mando-pestanas', role:'tablist'}, p('mando','Mando'), p('ajustes','Ajustes'), p('addons','Addons'));
    }

    // «Ahora»: qué se ve en la tele, con la barra (se puede tocar para ir a un punto) y los controles
    function _mandoAhora(t){
      const est = _teleEstados[t.id], r = est && est.rep, caja = _fEl('div', {class:'mando-ahora', id:'mando-ahora'});
      if(!est){ caja.appendChild(_fEl('div', {class:'mando-pantalla', text:'Conectando…'})); return caja; }
      if(!r || !r.titulo){
        const pa = est.pantalla || {};
        const txt = {ficha: pa.titulo || 'Ficha', buscar: 'Buscar', pestana: pa.titulo, categoria: pa.titulo, fuera: 'CineMood en segundo plano'}[pa.tipo] || 'Inicio';
        caja.appendChild(_fEl('div', {class:'mando-pantalla'}, _fEl('span', {text:'En pantalla'}), _fEl('b', {text:txt})));
        return caja;
      }
      caja.classList.add('con-titulo');
      if(r.fondo) caja.style.setProperty('--mando-fondo', `url(https://image.tmdb.org/t/p/w780${r.fondo})`);
      const ep = [_etiquetaEp(r), r.episodio].filter(Boolean).join(' · ');
      const barra = _fEl('div', {class:'mando-barra', role:'slider', 'aria-label':'Posición', tabindex:'0'}, _fEl('i', {id:'mando-barra-i'}));
      barra.addEventListener('click', e=>{
        const rr = (_teleEstados[t.id]||{}).rep; if(!rr || !rr.dur) return;
        const box = barra.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientX-box.left)/box.width));
        _teleMandar('rep', {accion:'ir', ms:Math.round(rr.dur*f)});
      });
      const cargando = r.fase && r.fase!=='viendo';
      caja.append(
        _fEl('div', {class:'mando-tit'}, _fEl('b', {text:r.titulo}), ep ? _fEl('span', {text:ep}) : null,
          cargando ? _fEl('small', {text:r.mensaje||'Cargando…'}) : r.fuente ? _fEl('small', {text:r.fuente}) : null),
        barra,
        _fEl('div', {class:'mando-tiempos'}, _fEl('span', {id:'mando-pos'}), _fEl('span', {id:'mando-quedan'})),
        _fEl('div', {class:'mando-rep'},
          _b('mando-r', _ico.menos+'<small>10</small>', ()=>_teleMandar('rep', {accion:'saltar', ms:-10000}), 'Retroceder 10 segundos'),
          _b('mando-r mando-r-play', r.play ? _ico.pausa : _ico.play, ()=>_teleMandar('rep', {accion:'alternar'}), r.play ? 'Pausa' : 'Reproducir'),
          _b('mando-r', _ico.mas+'<small>30</small>', ()=>_teleMandar('rep', {accion:'saltar', ms:30000}), 'Avanzar 30 segundos')),
        _fEl('div', {class:'mando-acc'},
          _b('mando-chip'+(_mandoPistas?' on':''), 'Audio y subtítulos', ()=>{ _mandoPistas = !_mandoPistas; _mandoPintar(true); }),
          r.siguiente ? _b('mando-chip', _ico.sig+' Siguiente', ()=>_teleMandar('rep', {accion:'siguiente'})) : null,
          r.otraFuente ? _b('mando-chip', 'Otra fuente', ()=>_teleMandar('rep', {accion:'fuente'})) : null,
          _b('mando-chip', _ico.movil+' Seguir en el móvil', ()=>seguirEnElMovil(t)),
          _b('mando-chip', _ico.parar+' Detener', ()=>_teleMandar('detener'))));
      return caja;
    }
    function _mandoAhoraPintar(){
      const t = _teleElegida(); if(!t) return;
      const est = _teleEstados[t.id], r = est && est.rep;
      const i = document.getElementById('mando-barra-i'), p = document.getElementById('mando-pos'), q = document.getElementById('mando-quedan');
      if(!r || !i) return;
      const pos = _posAhora(est);
      i.style.width = (r.dur ? Math.min(100, pos/r.dur*100) : 0).toFixed(2)+'%';
      if(p) p.textContent = _hms(pos) + (r.dur ? ' / '+_hms(r.dur) : '');
      if(q) q.textContent = r.dur ? `Quedan ${Math.max(1, Math.round((r.dur-pos)/60000))} min` : '';
      _teleFlotantePintar();
    }

    function _mandoCruceta(){
      const k = (cls, tecla, aria)=>_b('mc '+cls, _ico[tecla] || '', ()=>_teleMandar('tecla', {k:tecla}), aria);
      const ok = _b('mc mc-ok', 'OK', ()=>_teleMandar('tecla', {k:'ok'}), 'OK');
      // Deslizar el dedo sobre la cruceta también mueve el foco (como el táctil de un mando)
      const pad = _fEl('div', {class:'mando-cruceta'}, k('mc-arr','arriba','Arriba'), k('mc-izq','izquierda','Izquierda'), ok, k('mc-der','derecha','Derecha'), k('mc-aba','abajo','Abajo'));
      let x0 = 0, y0 = 0, movido = false;
      pad.addEventListener('touchstart', e=>{ const p = e.touches[0]; x0 = p.clientX; y0 = p.clientY; movido = false; }, {passive:true});
      pad.addEventListener('touchmove', e=>{
        const p = e.touches[0], dx = p.clientX-x0, dy = p.clientY-y0;
        if(Math.max(Math.abs(dx), Math.abs(dy)) < 38) return;
        movido = true; x0 = p.clientX; y0 = p.clientY;
        _teleMandar('tecla', {k: Math.abs(dx)>Math.abs(dy) ? (dx>0?'derecha':'izquierda') : (dy>0?'abajo':'arriba')});
        try{ navigator.vibrate && navigator.vibrate(6); }catch(x){}
      }, {passive:true});
      pad.addEventListener('click', e=>{ if(movido){ e.stopPropagation(); e.preventDefault(); movido = false; } }, true);
      return _fEl('div', {class:'mando-control'},
        pad,
        _fEl('div', {class:'mando-fila'},
          _b('mando-r', _ico.atras, ()=>_teleMandar('tecla', {k:'atras'}), 'Atrás'),
          _b('mando-r', _ico.inicio, ()=>_teleMandar('inicio'), 'Inicio'),
          _b('mando-r', _ico.playpausa, ()=>_teleMandar('tecla', {k:'playpausa'}), 'Reproducir o pausar')));
    }

    // Teclado del móvil: lo que escribes aparece en el buscador de la tele mientras escribes
    let _mandoBuscarTimer = null;
    function _mandoTeclado(t){
      const est = _teleEstados[t.id]||{};
      const inp = _fEl('input', {id:'mando-buscar', class:'mando-buscar', type:'search', enterkeyhint:'search', autocomplete:'off', placeholder:'Buscar en la tele', 'aria-label':'Buscar en la tele'});
      inp.value = document.getElementById('mando-buscar')?.value ?? ((est.pantalla||{}).tipo==='buscar' ? est.busqueda||'' : '');
      inp.addEventListener('input', ()=>{ clearTimeout(_mandoBuscarTimer); _mandoBuscarTimer = setTimeout(()=>_teleMandar('buscar', {texto:inp.value}), 280); });
      inp.addEventListener('keydown', e=>{ if(e.key==='Enter'){ clearTimeout(_mandoBuscarTimer); _teleMandar('buscar', {texto:inp.value}); inp.blur(); } });
      return _fEl('div', {class:'mando-teclado'}, inp);
    }

    function _mandoPanelPistas(t){
      const r = ((_teleEstados[t.id]||{}).rep)||{};
      const op = (txt, sel, datos)=>{ const b = _fEl('button', {type:'button', class:'mando-op'+(sel?' on':''), text:txt}); b.addEventListener('click', ()=>_teleMandar('rep', datos)); return b; };
      const sec = (tit, ...hijos)=>_fEl('div', {class:'mando-sec'}, _fEl('h4', {text:tit}), ...hijos);
      return _fEl('div', {class:'mando-pistas'},
        sec('Audio', ...((r.audio||[]).length ? r.audio.map(a=>op(a.n||('Pista '+(a.i+1)), a.sel, {accion:'audio', i:a.i})) : [_fEl('span', {class:'mando-vacio', text:'Una sola pista'})])),
        sec('Subtítulos', op('Sin subtítulos', r.subsOff, {accion:'subOff'}),
          ...(r.subs||[]).map(s=>op((s.n||'Subtítulo')+' · archivo', s.sel, {accion:'sub', i:s.i})),
          ...(r.subsX||[]).map(s=>op(s.n, s.sel, {accion:'subX', i:s.i}))),
        sec('Velocidad', _fEl('div', {class:'mando-chips'}, ...[0.75,1,1.25,1.5,2].map(v=>op((v+'x').replace('.',','), Math.abs((r.vel||1)-v)<0.01, {accion:'velocidad', v})))));
    }

    function _mandoAjustes(t){
      const a = _teleAjustes[t.id];
      if(!a) return _fEl('div', {class:'mando-cargando', text:'Cargando…'});
      return _fEl('div', {class:'mando-lista'}, ...(a.grupos||[]).map(g=>_fEl('div', {class:'mando-sec'}, _fEl('h4', {text:g.nombre}),
        ...(g.ajustes||[]).map(x=>{
          const s = _fEl('select', {'aria-label':x.nombre});
          (x.opciones||[]).forEach((o,i)=>{ const e = _fEl('option', {value:String(i), text:o}); if(i===x.valor) e.selected = true; s.appendChild(e); });
          s.addEventListener('change', ()=>_teleMandar('ajuste', {clave:x.clave, valor:Number(s.value)}));
          return _fEl('label', {class:'mando-ajuste'}, _fEl('span', {text:x.nombre}), s);
        }))));
    }

    function _mandoAddons(t){
      const a = _teleAddons[t.id];
      if(!a) return _fEl('div', {class:'mando-cargando', text:'Cargando…'});
      const nombreRec = n=>({stream:'fuentes', subtitles:'subtítulos', catalog:'catálogo', meta:'fichas'}[n]||n);
      return _fEl('div', {class:'mando-lista'},
        _fEl('div', {class:'mando-sec'}, _fEl('h4', {text:'En la tele'}),
          a.error ? _fEl('span', {class:'mando-vacio', text:a.error}) : !(a.addons||[]).length ? _fEl('span', {class:'mando-vacio', text:'Sin addons'}) : null,
          ...(a.addons||[]).map(x=>_fEl('div', {class:'mando-addon'}, _fEl('b', {text:x.nombre}), _fEl('span', {text:(x.recursos||[]).map(nombreRec).join(', ')})))),
        a.debrid ? _fEl('div', {class:'mando-sec'}, _fEl('h4', {text:'AllDebrid'}), ...(a.buscadores||[]).map(n=>_fEl('div', {class:'mando-addon'}, _fEl('b', {text:n}), _fEl('span', {text:'buscador'})))) : null,
        _fEl('div', {class:'mando-acc'},
          _b('mando-chip', 'Actualizar en la tele', ()=>_teleMandar('recargarAddons')),
          typeof abrirAddons==='function' ? _b('mando-chip', 'Gestionar addons', ()=>{ cerrarMando(); abrirAddons(); }) : null));
    }

    // ── Continuidad ──────────────────────────────────────────────────────
    // Tele → móvil: la tele para (guardando el punto) y el móvil sigue en el mismo segundo
    async function seguirEnElMovil(t){
      const est = _teleEstados[t.id], r = est && est.rep;
      if(!r || !r.id || typeof verDirecto!=='function') return;
      const pos = _posAhora(est)/1000;
      const ctx = {tipo:r.tipo, tmdbId:r.id, titulo:r.titulo, ...(r.tipo==='tv' ? {season:r.t, episode:r.e} : {})};
      _teleMandar('detener', null, t);
      try{ _progLocalGuardar(_progKey(ctx), pos, Date.now()+60000); }catch(e){}   // gana a lo que suba la tele al parar
      cerrarMando();
      _aviso(`Siguiendo «${r.titulo}» en el móvil…`);
      verDirecto(ctx, txt=>{ const x = document.getElementById('cm-aviso'); if(x && x.classList.contains('on')) x.querySelector('span').textContent = txt; });
    }

    // Móvil → tele: viendo algo aquí con una tele encendida, «¿Continuamos en el salón?»
    let _contDescartada = '', _contMostrada = '';
    function _continuidadRevisar(teleNueva){
      const ov = document.getElementById('visor'), v = document.getElementById('visor-video'), ctx = window._visorCtx;
      const t = _teleElegida();
      let c = document.getElementById('continuar-tele');
      const viendo = ov && ov.classList.contains('activo') && ctx && (ctx.tipo==='movie' || ctx.tipo==='tv') && v && v.currentTime > 3;
      if(!viendo || !t){ if(c) c.hidden = true; return; }
      const clave = t.id+'|'+ctx.tmdbId+'|'+(ctx.season||'')+'|'+(ctx.episode||'');
      if(_contDescartada===clave){ if(c) c.hidden = true; return; }
      if(!c){
        c = _fEl('div', {id:'continuar-tele', class:'continuar-tele', role:'dialog', 'aria-label':'Continuar en la tele'});
        ov.appendChild(c);
      }
      if(_contMostrada!==clave || teleNueva || c.hidden){
        _contMostrada = clave;
        const dur = isFinite(v.duration) ? v.duration : 0;
        const ep = ctx.tipo==='tv' ? `T${ctx.season} · E${ctx.episode}` : '';
        c.replaceChildren(
          _b('ct-x', _ico.x, ()=>{ _contDescartada = clave; c.hidden = true; }, 'Seguir aquí'),
          _fEl('span', {class:'ct-pre', text:`¿Continuamos en ${t.nombre}?`}),
          _fEl('b', {class:'ct-tit', text:[ctx.titulo, ep].filter(Boolean).join(' · ')}),
          _fEl('span', {class:'ct-min', id:'ct-min'}),
          _b('ct-ir', _ico.play+' Continuar en la televisión', ()=>continuarEnLaTele(t)));
        c.hidden = false;
      }
      const m = document.getElementById('ct-min');
      if(m){ const dur = isFinite(v.duration) ? v.duration : 0; m.textContent = `Minuto ${_hms(v.currentTime*1000)}` + (dur ? ` · Quedan ${Math.max(1, Math.round((dur-v.currentTime)/60))} min` : ''); }
    }
    async function continuarEnLaTele(t){
      const ctx = window._visorCtx, v = document.getElementById('visor-video'); if(!ctx || !v || !_teleCanal) return;
      const pos = Math.floor(v.currentTime), dur = isFinite(v.duration) ? Math.floor(v.duration) : 0;
      const r = await _teleCanal.send({type:'broadcast', event:'abrir', payload:{tipo:ctx.tipo, id:ctx.tmdbId, titulo:ctx.titulo||'', accion:'ver', para:t.para,
        pos, dur, ...(ctx.tipo==='tv' ? {temporada:ctx.season, episodio:ctx.episode} : {})}});
      if(r!=='ok'){ _aviso('No se pudo avisar a la TV. ¿Sigue abierta CineMood en ella?', true); return; }
      try{ v.pause(); }catch(e){}
      if(typeof cerrarVisor==='function') cerrarVisor();
      _aviso(`Continuando en ${t.nombre}…`);
    }

    // Se conecta en cuanto hay sesión (y vuelve a intentarlo si cambia de cuenta); la tarjeta de continuidad se revisa cada 2 s
    setInterval(()=>{ if(sesionActual && (!_teleCanal || _teleUid!==sesionActual.user.id)) _teleConectar(); }, 2500);
    setInterval(()=>{ _continuidadRevisar(false); if(!_mandoAbierto) _teleFlotantePintar(); }, 2000);
    document.addEventListener('keydown', e=>{ if(e.key==='Escape' && _mandoAbierto) cerrarMando(); });
