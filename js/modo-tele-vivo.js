// CineMood · Modo tele inmersivo (lo de Android TV 3.24 y 3.25 en la web)
// (Se carga como script clásico después de js/modo-tele.js: todo comparte el mismo ámbito global.)
//
//  · Fondo vivo: la imagen del título con el foco ocupa toda la pantalla, se mueve despacio y tiñe el fondo;
//    arriba sus datos (logo, ★ TMDB y ♥ tu nota prevista) y debajo las filas.
//  · La ficha a pantalla completa, con el tráiler sin sonido a los 2,5 s.
//  · Transiciones: la ficha crece desde el cartel, esqueletos con brillo, cortinilla al entrar y sonidos (opcionales).
//  · Reproductor: carga con el fondo y los addons, pausa con información, siguiente capítulo y tu nota al terminar.
//  · «Esta noche» con cartas, selector de perfiles animado y perfil infantil (KIDS) con PIN para salir.

    // Teles y móviles justos de memoria, ahorro de datos o «reducir movimiento»: sin movimiento ni tráileres de fondo
    const _mtLigero = (()=>{
      try{
        return (navigator.deviceMemory && navigator.deviceMemory < 3) || !!(navigator.connection && navigator.connection.saveData)
          || matchMedia('(prefers-reduced-motion: reduce)').matches;
      }catch(e){ return false; }
    })();
    const _mtHoy = ()=>new Date().toISOString().slice(0,10);
    const _mtDur = min => min ? (min>=60 ? `${Math.floor(min/60)} h ${min%60} min` : `${min} min`) : '';
    // La ficha completa (la misma petición que usa la ficha, así ya está en caché al abrirla)
    const _mtRutaFicha = it => `/${it.tipo}/${it.id}&language=es-ES&append_to_response=credits,recommendations,${it.tipo==='tv'?'content_ratings':'release_dates'}`;

    // ── Escena: el fondo a pantalla completa ──
    const MTE = {capa:0, actual:null, turno:0, video:null};
    function _mtEscenaConstruir(){
      if(document.getElementById('mt-escena')) return;
      const esc = _mtE('div',{class:'mt-escena'+(_mtLigero?' mt-quieta':''),id:'mt-escena','aria-hidden':'true'},
        _mtE('div',{class:'mt-esc-img'}), _mtE('div',{class:'mt-esc-img'}),
        _mtE('div',{class:'mt-esc-video'}), _mtE('div',{class:'mt-esc-tinte'}), _mtE('div',{class:'mt-esc-velo'}));
      document.getElementById('mt').prepend(esc);
    }
    /** Cambia el fondo a este título, con un fundido y solo cuando su imagen ya ha cargado */
    function _mtEscena(it){
      _mtEscenaConstruir();
      if(!it || !it.fondo){ return; }
      const k = it.id+'-'+it.tipo;
      if(MTE.actual===k) return;
      MTE.actual = k;
      const turno = ++MTE.turno;
      _mtEscenaSinVideo();
      const src = _MT_IMG + _mtFondoTam() + it.fondo;
      const img = new Image();
      img.onload = ()=>{
        if(turno!==MTE.turno) return;
        const capas = document.querySelectorAll('#mt-escena .mt-esc-img');
        MTE.capa = 1 - MTE.capa;
        const nueva = capas[MTE.capa], vieja = capas[1-MTE.capa];
        nueva.style.backgroundImage = `url("${src}")`;
        // El movimiento lento vuelve a empezar con cada imagen
        nueva.classList.remove('on','ken'); void nueva.offsetWidth;
        nueva.classList.add('on','ken'); vieja.classList.remove('on');
      };
      img.src = src;
      // Tinte con el color del póster
      const esc = document.getElementById('mt-escena');
      if(it.poster && typeof _extraerColorPoster==='function')
        _extraerColorPoster(_MT_IMG+'w92'+it.poster).then(c=>{ if(c && turno===MTE.turno) esc.style.setProperty('--mt-esc', `${c.r},${c.g},${c.b}`); }).catch(()=>{});
    }
    function _mtEscenaVideo(key){
      if(_mtLigero || !key) return;
      const caja = document.querySelector('#mt-escena .mt-esc-video'); if(!caja) return;
      const p = new URLSearchParams({autoplay:'1', mute:'1', controls:'0', loop:'1', playlist:key, playsinline:'1', rel:'0', modestbranding:'1', iv_load_policy:'3', disablekb:'1', fs:'0'});
      caja.replaceChildren(_mtE('iframe',{src:`https://www.youtube-nocookie.com/embed/${encodeURIComponent(key)}?${p}`,allow:'autoplay; encrypted-media',tabindex:'-1','aria-hidden':'true',title:'Tráiler'}));
      clearTimeout(MTE.tmVideo);
      MTE.tmVideo = setTimeout(()=>caja.classList.add('on'), 4200);   // tras los botones que YouTube enseña al empezar
    }
    function _mtEscenaSinVideo(){
      clearTimeout(MTE.tmVideo);
      const caja = document.querySelector('#mt-escena .mt-esc-video'); if(!caja) return;
      caja.classList.remove('on'); caja.replaceChildren();
    }

    // ── Vistas con escena (Inicio, Series, Películas): datos arriba y filas debajo ──
    /**
     * vista: el contenedor de la vista. portada: promesa con los títulos de la portada.
     * Devuelve el contenedor de las filas (se desplaza solo él; la zona de arriba no se mueve).
     */
    function _mtVistaEscena(vista, vivo, portada, etiqueta){
      const mt = document.getElementById('mt');
      mt.classList.add('mt-modo-escena'); mt.classList.remove('mt-barra-oculta');
      vista.classList.add('mt-vista-escena');
      const zona = _mtE('section',{class:'mt-zona'});
      const filas = _mtE('div',{class:'mt-filas',id:'mt-filas'});
      vista.append(zona, filas);
      const D = {items:[], i:0, tm:null, tmTrailer:null, actual:null, zona, quieto:false, turnoInfo:0};
      MT.dest = D;
      zona.append(_mtE('div',{class:'mt-zona-info mt-esqueleto-info'}, _mtE('div',{class:'mt-sk mt-sk-logo'}), _mtE('div',{class:'mt-sk mt-sk-linea'}), _mtE('div',{class:'mt-sk mt-sk-linea corta'})));
      Promise.resolve(portada).then(items=>{
        if(!vivo()) return;
        D.items = (items||[]).filter(x=>x && x.fondo).slice(0,6);
        if(!D.items.length){ zona.replaceChildren(); return; }
        _mtDestIr(D, 0, etiqueta);
      }).catch(()=>zona.replaceChildren());
      // La barra se esconde al bajar a las filas y vuelve al subir
      filas.addEventListener('scroll', ()=>mt.classList.toggle('mt-barra-oculta', filas.scrollTop > 12), {passive:true});
      // El título con el foco (o bajo el ratón) pasa a la escena, cuando te paras en él
      let tmFoco = null;
      const alFoco = el=>{
        const c = el && el.closest && el.closest('[data-k]'); if(!c || !filas.contains(c)) return;
        const it = MT.items.get(c.dataset.k); if(!it) return;
        clearTimeout(tmFoco);
        tmFoco = setTimeout(()=>{ if(vivo()) _mtDestMostrar(D, it); }, 380);
      };
      filas.addEventListener('focusin', e=>{
        alFoco(e.target);
        // Con el mando o el teclado, la fila con el foco se queda arriba
        const fila = e.target.closest && e.target.closest('.mt-fila');
        if(fila && e.target.matches(':focus-visible')) filas.scrollTo({top:Math.max(0, fila.offsetTop - 6), behavior:'smooth'});
      });
      if(matchMedia('(hover:hover)').matches) filas.addEventListener('mouseover', e=>alFoco(e.target));
      return filas;
    }
    function _mtDestParar(D){ clearTimeout(D.tm); clearTimeout(D.tmTrailer); _mtEscenaSinVideo(); }
    /** La portada: pasa sola cada 14 s y, si te quedas, pone el tráiler sin sonido */
    function _mtDestIr(D, k, etiqueta){
      if(!D.items.length) return;
      D.quieto = false;
      D.i = (k + D.items.length) % D.items.length;
      const it = D.items[D.i];
      _mtDestParar(D);
      _mtDestPintar(D, it, it.fecha > _mtHoy() ? 'Próximamente' : etiqueta(D.i), true, etiqueta);
      D.tm = setTimeout(()=>{ if(MT.dest===D && !D.quieto) _mtDestIr(D, D.i+1, etiqueta); }, 14000);
      if(!_mtLigero) D.tmTrailer = setTimeout(async ()=>{
        const key = await _mtTrailer(it);
        if(!key || MT.dest!==D || D.quieto || D.actual!==it || MT.ficha) return;
        _mtEscenaVideo(key);
        clearTimeout(D.tm); D.tm = setTimeout(()=>{ if(MT.dest===D && !D.quieto) _mtDestIr(D, D.i+1, etiqueta); }, 40000);
      }, 3000);
    }
    /** Un título de las filas pasa arriba: se para la portada */
    function _mtDestMostrar(D, it){
      if(D.actual===it) return;
      D.quieto = true; _mtDestParar(D);
      const hoy = _mtHoy(), dias = it.fecha ? (new Date(hoy) - new Date(it.fecha))/864e5 : 999;
      const tag = it.fecha > hoy ? 'Próximamente' : dias>=0 && dias<=60 ? 'Recién llegada'
        : (it.voto>=7.8 && (it.raw && it.raw.vote_count||0)>=500) ? 'Muy valorada' : '';
      _mtDestPintar(D, it, tag, false);
    }
    function _mtDestPintar(D, it, tag, portada, etiqueta){
      D.actual = it;
      const turno = ++D.turnoInfo;
      _mtEscena(it);
      const titulo = _mtE('div',{class:'mt-zona-titulo',role:'heading','aria-level':'2'}, it.titulo);
      const meta = _mtE('div',{class:'mt-zona-meta'}, [it.tipo==='tv' ? 'Serie' : 'Película', _mtGen(it.generos[0]), it.anio].filter(Boolean).join('  ·  '));
      const notas = _mtE('div',{class:'mt-zona-notas'});
      if(it.voto>0) notas.append(_mtE('span',{class:'mt-zn-nota'}, _mtIc('estrella'), _notaFmt(it.voto)));
      const prev = _mtPrevista(it);
      if(prev!=null) notas.append(_mtE('span',{class:'mt-zn-prev'}, _mtIc('corazon'), _notaFmt(prev)));
      const acc = _mtE('div',{class:'mt-zona-acc'},
        _mtE('button',{type:'button',class:'mt-btn mt-btn-prim',onclick:e=>{ MT.origen = e.currentTarget; mtVerItem(it); }}, _mtIc('play'), 'Ver'),
        _mtE('button',{type:'button',class:'mt-btn',onclick:e=>{ MT.origen = e.currentTarget; mtAbrirFicha(it); }}, _mtIc('info'), 'Más info'));
      const info = _mtE('div',{class:'mt-zona-info'}, titulo, tag ? _mtE('span',{class:'mt-tag'+(/^Nº 1|Recién/.test(tag)?' mt-tag-rojo':'')}, tag) : null, meta, notas, acc);
      const kids = [info];
      if(portada && D.items.length>1){
        kids.push(_mtE('div',{class:'mt-hero-puntos'}, D.items.map((x,k)=>_mtE('button',{type:'button',class:'mt-punto'+(k===D.i?' on':''),'aria-label':`Portada ${k+1}`,tabindex:'-1',onclick:()=>_mtDestIr(D, k, etiqueta)}))));
        if(!_mtMovil()) kids.push(
          _mtE('button',{type:'button',class:'mt-hero-flecha izq','aria-label':'Anterior',tabindex:'-1',onclick:()=>_mtDestIr(D, D.i-1, etiqueta)},'‹'),
          _mtE('button',{type:'button',class:'mt-hero-flecha der','aria-label':'Siguiente',tabindex:'-1',onclick:()=>_mtDestIr(D, D.i+1, etiqueta)},'›'));
      }else if(!portada && D.items.length){
        kids.push(_mtE('button',{type:'button',class:'mt-zona-volver',tabindex:'-1','aria-label':'Volver a la portada',onclick:()=>_mtDestIr(D, D.i, D.etiqueta)}, '↺'));
      }
      if(etiqueta) D.etiqueta = etiqueta;
      const fade = D.zona.querySelector('.mt-zona-info:not(.mt-esqueleto-info)');
      D.zona.replaceChildren(...kids);
      if(fade) info.classList.add('mt-entra');
      // Deslizar la portada con el dedo
      if(portada && !D.zona._tactil){
        D.zona._tactil = true; let x0 = null;
        D.zona.addEventListener('touchstart', e=>{ x0 = e.touches[0].clientX; }, {passive:true});
        D.zona.addEventListener('touchend', e=>{ if(x0==null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null;
          if(Math.abs(dx)>45 && !D.quieto) _mtDestIr(D, D.i + (dx<0 ? 1 : -1), D.etiqueta); });
      }
      _mtLogo(it).then(src=>{ if(src && D.actual===it && turno===D.turnoInfo) titulo.replaceChildren(_mtE('img',{class:'mt-logo-img',src,alt:it.titulo})); });
      // Duración o temporadas y la edad, de la ficha (que queda en caché para cuando la abras)
      _mtJ(_mtRutaFicha(it)).then(d=>{
        if(D.actual!==it || turno!==D.turnoInfo) return;
        const tv = it.tipo==='tv';
        const extra = tv ? (d.number_of_seasons ? d.number_of_seasons+(d.number_of_seasons===1?' temporada':' temporadas') : '') : _mtDur(d.runtime);
        const gen = (d.genres||[])[0];
        meta.replaceChildren([tv ? 'Serie' : 'Película', gen ? gen.name : _mtGen(it.generos[0]), it.anio, extra].filter(Boolean).join('  ·  '));
        const edad = _mtEdad(d, tv); if(edad) meta.append(_mtE('span',{class:'mt-f-edad'}, edad));
      }).catch(()=>{});
    }

    // ── Ficha a pantalla completa: tráiler sin sonido a los 2,5 s; al bajar, el fondo se apaga ──
    function _mtFichaVivo(f, box){
      if(_mtLigero) return;
      const fondo = box.querySelector('.mt-f-fondo'); if(!fondo) return;
      const video = _mtE('div',{class:'mt-f-video'});
      fondo.append(video);
      let tm = null, puesto = false;
      const poner = ()=>{
        clearTimeout(tm);
        tm = setTimeout(async ()=>{
          const key = await _mtTrailer(f.it);
          if(!key || MT.ficha!==f || box.classList.contains('mt-f-abajo') || puesto) return;
          puesto = true;
          const p = new URLSearchParams({autoplay:'1', mute:'1', controls:'0', loop:'1', playlist:key, playsinline:'1', rel:'0', modestbranding:'1', iv_load_policy:'3', disablekb:'1', fs:'0'});
          video.replaceChildren(_mtE('iframe',{src:`https://www.youtube-nocookie.com/embed/${encodeURIComponent(key)}?${p}`,allow:'autoplay; encrypted-media',tabindex:'-1','aria-hidden':'true',title:'Tráiler'}));
          setTimeout(()=>{ if(MT.ficha===f && puesto) video.classList.add('on'); }, 4200);
        }, 2500);
      };
      const quitar = ()=>{ clearTimeout(tm); puesto = false; video.classList.remove('on'); video.replaceChildren(); };
      box.addEventListener('scroll', ()=>{
        const abajo = box.scrollTop > innerHeight*0.3;
        if(abajo===box.classList.contains('mt-f-abajo')) return;
        box.classList.toggle('mt-f-abajo', abajo);
        if(abajo) quitar(); else poner();
      }, {passive:true});
      f.pararVideo = quitar;
      poner();
    }

    // ── Tu nota (del 1 al 10), con el foco en la que predice CineMood ──
    function _mtPanelNota(titulo, prevista, alElegir, actual){
      document.getElementById('mt-panel-nota')?.remove();
      const cerrar = ()=>{ panel.remove(); if(antes && document.contains(antes)) antes.focus({preventScroll:true}); };
      const antes = document.activeElement;
      const pre = prevista!=null ? Math.min(10, Math.max(1, Math.round(prevista))) : null;
      const nums = _mtE('div',{class:'mt-nota-nums'}, Array.from({length:10},(_,k)=>k+1).map(n=>
        _mtE('button',{type:'button',class:'mt-nota-n'+(n===pre?' prev':'')+(n===actual?' on':''),'aria-pressed':String(n===actual),onclick:async ev=>{
          nums.querySelectorAll('.on').forEach(x=>x.classList.remove('on')); ev.currentTarget.classList.add('on');
          const ok = await alElegir(n);
          if(ok!==false) setTimeout(cerrar, 260);
        }}, String(n))));
      const panel = _mtE('div',{class:'mt-panel-nota',id:'mt-panel-nota',role:'dialog','aria-modal':'true','aria-label':'Tu nota'},
        _mtE('div',{class:'mt-panel-caja'},
          _mtE('div',{class:'mt-panel-tit'}, titulo),
          pre!=null ? _mtE('div',{class:'mt-panel-sub'}, _mtIc('corazon'), _mtE('b',{}, _notaFmt(prevista))) : null,
          nums,
          _mtE('button',{type:'button',class:'mt-btn',onclick:cerrar}, 'Ahora no')));
      panel.addEventListener('keydown', e=>{ if(e.key==='Escape'){ e.stopPropagation(); cerrar(); } });
      panel._cerrar = cerrar;
      document.getElementById('mt').append(panel);
      requestAnimationFrame(()=>(nums.querySelector('.on') || nums.querySelector('.prev') || nums.children[6]).focus({preventScroll:true}));
      return panel;
    }
    async function _mtGuardarNota(o, n){
      const ok = await _lpGuardar(o, {puntuacion:n, visto:true}, null);
      if(ok){
        _aviso(`Tu nota: ${n}`);
        // Tus recomendaciones se recalculan con la nota nueva
        window._modeloNota = null;
        try{ if(typeof _modeloNotaObtener==='function') _modeloNotaObtener().then(()=>_mtPonerBadges()).catch(()=>{}); }catch(e){}
      }
      return ok;
    }

    // ── Al entrar: cortinilla, sonidos y lo que se añade a la barra ──
    function _mtVivoConstruir(){
      _mtEscenaConstruir();
      const barra = document.querySelector('#mt .mt-barra');
      if(barra && !barra.querySelector('.mt-sonido')){
        const salir = barra.querySelector('.mt-salir');
        const son = _mtE('button',{type:'button',class:'mt-salir mt-sonido','aria-label':'Sonidos al moverte',onclick:()=>{ MTS.on = !MTS.on; try{ localStorage.setItem('cm:mtSonidos', MTS.on?'1':'0'); }catch(e){} _mtSonidoBoton(); if(MTS.on) _mtSonar('ok'); }});
        barra.insertBefore(son, salir);
        _mtSonidoBoton();
      }
      if(!MTS.escuchando){
        MTS.escuchando = true;
        const mt = document.getElementById('mt');
        // Moverse con el mando o el teclado, pulsar OK e ir atrás
        mt.addEventListener('keydown', e=>{
          if(!MT.on) return;
          if(/^Arrow/.test(e.key)){ const antes = document.activeElement; setTimeout(()=>{ if(document.activeElement!==antes) _mtSonar('mover'); }, 0); }
          else if(e.key==='Escape' || e.key==='Backspace' && !/INPUT|TEXTAREA/.test(e.target.tagName)) _mtSonar('atras');
        }, true);
        mt.addEventListener('click', e=>{ if(MT.on && e.target.closest && e.target.closest('button')) _mtSonar('ok'); }, true);
      }
    }
    function _mtCortinilla(){
      const mt = document.getElementById('mt'); if(!mt) return;
      mt.querySelector('.mt-cortinilla')?.remove();
      const c = _mtE('div',{class:'mt-cortinilla','aria-hidden':'true'},
        (()=>{ const l = _mtE('div',{class:'mt-cort-logo'}); l.innerHTML = '<svg viewBox="0 0 512 512"><use href="#cm-logo"/></svg>'; return l; })(),
        _mtE('div',{class:'mt-cort-nombre'}, 'Cine', _mtE('b',{},'Mood')),
        _mtE('div',{class:'mt-cort-linea'}));
      mt.append(c);
      _mtSonar('intro');
      setTimeout(()=>c.classList.add('fuera'), 1250);
      setTimeout(()=>c.remove(), 1750);
    }

    // ── La ficha crece desde el cartel que la abre ──
    function _mtCrecerDesde(box){
      const o = MT.origen; MT.origen = null;
      if(!o || !document.contains(o) || _mtLigero || !box.animate) return;
      const r = o.getBoundingClientRect(), W = innerWidth, H = innerHeight;
      if(!r.width || r.bottom<0 || r.top>H) return;
      box.style.animation = 'none';
      const ini = `inset(${r.top}px ${W-r.right}px ${H-r.bottom}px ${r.left}px round 12px)`;
      box.animate([{clipPath:ini, opacity:.55}, {clipPath:'inset(0px 0px 0px 0px round 0px)', opacity:1}],
        {duration:430, easing:'cubic-bezier(.2,.8,.2,1)'}).finished.finally(()=>{ box.style.animation = ''; });
    }

    // ── Sonidos propios (apagados por defecto): se generan aquí mismo, sin archivos ──
    const MTS = {on:false, ctx:null, ult:0, escuchando:false};
    try{ MTS.on = localStorage.getItem('cm:mtSonidos')==='1'; }catch(e){}
    function _mtSonidoBoton(){
      const b = document.querySelector('#mt .mt-sonido'); if(!b) return;
      b.setAttribute('aria-pressed', MTS.on ? 'true' : 'false');
      b.replaceChildren(_mtIcSon(MTS.on));
    }
    function _mtIcSon(on){
      const s = document.createElementNS('http://www.w3.org/2000/svg','svg');
      s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('class','mt-ic'); s.setAttribute('aria-hidden','true');
      s.innerHTML = '<path d="M11 5 6 9H3v6h3l5 4z"/>' + (on ? '<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>' : '<path d="m16 9 5 6M21 9l-5 6"/>');
      return s;
    }
    function _mtSonar(tipo){
      if(!MTS.on) return;
      const ahora = performance.now();
      if(tipo==='mover' && ahora - MTS.ult < 70) return;   // manteniendo una flecha no se encadenan cien clics
      MTS.ult = ahora;
      try{
        const AC = window.AudioContext || window.webkitAudioContext; if(!AC) return;
        const ctx = MTS.ctx || (MTS.ctx = new AC());
        if(ctx.state==='suspended') ctx.resume();
        const t = ctx.currentTime;
        const tono = (f1, f2, ini, dur, vol, tipoOnda='sine')=>{
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = tipoOnda; o.frequency.setValueAtTime(f1, t+ini); if(f2) o.frequency.exponentialRampToValueAtTime(f2, t+ini+dur);
          g.gain.setValueAtTime(0.0001, t+ini); g.gain.exponentialRampToValueAtTime(vol, t+ini+0.012); g.gain.exponentialRampToValueAtTime(0.0001, t+ini+dur);
          o.connect(g).connect(ctx.destination); o.start(t+ini); o.stop(t+ini+dur+0.02);
        };
        if(tipo==='mover') tono(1250, 1050, 0, 0.05, 0.035);
        else if(tipo==='ok'){ tono(660, null, 0, 0.07, 0.06, 'triangle'); tono(990, null, 0.06, 0.09, 0.05, 'triangle'); }
        else if(tipo==='atras'){ tono(760, 470, 0, 0.11, 0.05, 'triangle'); }
        else if(tipo==='intro'){ [220, 329.6, 440].forEach((f,k)=>tono(f, null, k*0.05, 1.0, 0.05, 'sine')); tono(1760, null, 0.32, 0.5, 0.03); }
      }catch(e){}
    }

    // ── Reproductor (solo en el modo TV) ──
    // Datos del título y del capítulo para la carga, la pausa y el siguiente capítulo
    async function _mtDatosVer(ctx){
      const it = {id:ctx.tmdbId, tipo:ctx.tipo};
      const d = await _mtJ(_mtRutaFicha(it)).catch(()=>null);
      let ep = null;
      if(ctx.tipo==='tv' && ctx.season!=null){
        const t = await _mtJ(`/tv/${ctx.tmdbId}/season/${ctx.season}&language=es-ES`).catch(()=>null);
        ep = t && (t.episodes||[]).find(e=>e.episode_number===ctx.episode) || null;
      }
      return {d, ep};
    }
    /** Pantalla de carga: el fondo del título en movimiento, su logo y cada addon buscando */
    function _mtCargaCine(ctx){
      const caja = document.getElementById('mt-cargando'); if(!caja) return ()=>{};
      const fondo = _mtE('div',{class:'mt-cc-fondo'+(_mtLigero?'':' ken')});
      const titulo = _mtE('div',{class:'mt-cc-titulo'}, ctx.titulo);
      const cap = _mtE('div',{class:'mt-cc-cap'}, ctx.tipo==='tv' ? `T${ctx.season} · E${ctx.episode}` : '');
      const chips = _mtE('div',{class:'mt-cc-addons'});
      const txt = _mtE('div',{class:'mt-cargando-txt',id:'mt-cargando-txt'},'Buscando la mejor fuente…');
      caja.replaceChildren(fondo, _mtE('div',{class:'mt-cc-velo'}),
        _mtE('div',{class:'mt-cc-info'}, titulo, cap, chips, txt,
          _mtE('button',{type:'button',class:'mt-btn',onclick:()=>{ cancelarVerDirecto(); _mtCargando(false); }},'Cancelar')),
        _mtE('div',{class:'mt-cc-linea'}),
        _mtE('div',{class:'mt-cargando-tit',id:'mt-cargando-tit',hidden:true}));
      caja.classList.add('mt-cc');
      _mtDatosVer(ctx).then(({d, ep})=>{
        if(caja.hidden) return;
        const img = (d && d.backdrop_path) || (MT.items.get(`${ctx.tmdbId}-${ctx.tipo}`)||{}).fondo;
        if(img){ const im = new Image(); im.onload = ()=>{ fondo.style.backgroundImage = `url("${im.src}")`; fondo.classList.add('on'); }; im.src = _MT_IMG+_mtFondoTam()+img; }
        if(ep && ep.name) cap.textContent = `T${ctx.season} · E${ctx.episode} · ${ep.name}`;
        _mtLogo({tipo:ctx.tipo, id:ctx.tmdbId}).then(src=>{ if(src) titulo.replaceChildren(_mtE('img',{class:'mt-logo-img',src,alt:ctx.titulo})); });
      });
      const porAddon = new Map();
      return (a, estado, n)=>{
        let c = porAddon.get(a);
        if(!c){ c = _mtE('span',{class:'mt-cc-addon'}, _mtE('i',{}), _mtE('span',{}, a.nombre || 'Addon'), _mtE('b',{})); porAddon.set(a, c); chips.append(c); }
        c.className = 'mt-cc-addon ' + estado;
        c.querySelector('b').textContent = estado==='ok' ? String(n) : '';
      };
    }

    const MTV = {ctx:null, mio:0, pos:0, dur:0, tmPausa:null, sigHecho:false, sig:null, escuchando:false, datos:null};
    function _mtVisorPreparar(){
      if(MTV.escuchando) return;
      const v = document.getElementById('visor-video'), visor = document.getElementById('visor');
      if(!v || !visor) return;
      MTV.escuchando = true;
      v.addEventListener('timeupdate', ()=>{
        if(!MT.on || !visor.classList.contains('activo')) return;
        _mtVisorCtx();
        if(isFinite(v.duration) && v.duration>0){ MTV.pos = v.currentTime; MTV.dur = v.duration; }
        _mtSiguienteRevisar(v);
      });
      v.addEventListener('pause', ()=>{
        if(!MT.on || v.ended) return;
        clearTimeout(MTV.tmPausa);
        MTV.tmPausa = setTimeout(()=>{ if(v.paused && !v.ended && visor.classList.contains('activo')) _mtPausaInfo(true); }, 6000);
      });
      v.addEventListener('play', ()=>{ clearTimeout(MTV.tmPausa); _mtPausaInfo(false); });
      v.addEventListener('ended', ()=>{
        if(!MT.on) return;
        if(MTV.sig && MTV.sig.ctx){ const c = MTV.sig.ctx; _mtSiguienteQuitar(); cerrarVisor(); setTimeout(()=>mtVer(c), 300); return; }
        MTV.pos = MTV.dur || MTV.pos;
      });
      // En pausa, cualquier tecla o toque quita la información (OK sigue viendo)
      const quitar = e=>{
        const p = document.getElementById('mt-pausa'); if(!p || p.hidden) return;
        if(e.type==='keydown' && (e.key==='Enter' || e.key===' ')){ e.preventDefault(); e.stopPropagation(); v.play().catch(()=>{}); }
        _mtPausaInfo(false);
        if(v.paused){ clearTimeout(MTV.tmPausa); MTV.tmPausa = setTimeout(()=>{ if(v.paused && visor.classList.contains('activo')) _mtPausaInfo(true); }, 6000); }
      };
      ['keydown','mousemove','touchstart','click'].forEach(t=>visor.addEventListener(t, quitar, true));
    }
    /** El capítulo o película que suena (cambia con cada reproducción) */
    function _mtVisorCtx(){
      const c = typeof VX!=='undefined' ? VX.ctx : null;
      if(!c || c===MTV.ctx) return;
      MTV.ctx = c; MTV.mio++; MTV.pos = 0; MTV.dur = 0; MTV.sigHecho = false; MTV.datos = null;
      _mtSiguienteQuitar(); _mtPausaInfo(false);
      const mio = MTV.mio;
      _mtDatosVer(c).then(x=>{ if(mio===MTV.mio) MTV.datos = x; });
    }

    // Pausa: a los 6 s, la imagen se oscurece y salen el logo, el capítulo, la sinopsis y el reparto
    function _mtPausaInfo(on){
      const visor = document.getElementById('visor'); if(!visor) return;
      let p = document.getElementById('mt-pausa');
      if(!on){ if(p) p.hidden = true; visor.classList.remove('mt-en-pausa'); return; }
      const c = MTV.ctx, x = MTV.datos; if(!c || !MT.on) return;
      const d = x && x.d, ep = x && x.ep;
      if(!p){ p = _mtE('div',{class:'mt-pausa',id:'mt-pausa',hidden:true}); visor.append(p); }
      const titulo = _mtE('div',{class:'mt-pausa-tit'}, c.titulo);
      const v = document.getElementById('visor-video');
      const quedan = isFinite(v.duration) && v.duration>0 ? Math.max(1, Math.round((v.duration - v.currentTime)/60)) : null;
      const reparto = (d && d.credits && d.credits.cast || []).slice(0,5).map(x=>x.name);
      p.replaceChildren(_mtE('div',{class:'mt-pausa-caja'},
        _mtE('div',{class:'mt-pausa-etq'}, 'En pausa'),
        titulo,
        c.tipo==='tv' ? _mtE('div',{class:'mt-pausa-cap'}, `T${c.season} · E${c.episode}` + (ep && ep.name ? ` · ${ep.name}` : '')) : null,
        _mtE('p',{class:'mt-pausa-sin'}, (ep && ep.overview) || (d && d.overview) || ''),
        reparto.length ? _mtE('div',{class:'mt-pausa-rep'}, 'Con ' + reparto.join(', ')) : null,
        quedan ? _mtE('div',{class:'mt-pausa-quedan'}, `Quedan ${_mtDur(quedan)}`) : null));
      _mtLogo({tipo:c.tipo, id:c.tmdbId}).then(src=>{ if(src) titulo.replaceChildren(_mtE('img',{class:'mt-logo-img',src,alt:c.titulo})); });
      p.hidden = false; visor.classList.add('mt-en-pausa');
    }

    // Siguiente capítulo: en los créditos, el vídeo se encoge y sale el siguiente con una cuenta atrás de 15 s
    function _mtSiguienteDe(c){
      if(!c || c.tipo!=='tv' || !Array.isArray(c.temporadas)) return null;
      const ts = c.temporadas, k = ts.findIndex(t=>t.n===c.season);
      if(k<0) return null;
      if(c.episode < ts[k].count) return {season:c.season, episode:c.episode+1};
      if(ts[k+1]) return {season:ts[k+1].n, episode:1};
      return null;
    }
    function _mtSiguienteRevisar(v){
      const c = MTV.ctx;
      if(MTV.sigHecho || !c || c.tipo!=='tv' || !MTV.dur) return;
      const cred = typeof VX!=='undefined' && VX.seg && VX.seg.creditos;
      const desde = cred && cred.ini > MTV.dur/2 ? cred.ini : (MTV.dur > 600 ? MTV.dur - 45 : null);
      if(desde==null || v.currentTime < desde) return;
      const s = _mtSiguienteDe(c);
      MTV.sigHecho = true;
      if(s) _mtSiguienteMostrar(c, s);
    }
    async function _mtSiguienteMostrar(c, s){
      const visor = document.getElementById('visor');
      const ctx = {tipo:'tv', tmdbId:c.tmdbId, titulo:c.titulo, temporadas:c.temporadas, season:s.season, episode:s.episode};
      const mio = MTV.mio;
      let ep = null; try{ const t = await _mtJ(`/tv/${c.tmdbId}/season/${s.season}&language=es-ES`); ep = (t.episodes||[]).find(e=>e.episode_number===s.episode); }catch(e){}
      if(mio!==MTV.mio || !visor.classList.contains('activo')) return;
      if(ep && ep.air_date && ep.air_date > _mtHoy()) return;   // aún no se ha estrenado
      const fondo = MTV.datos && MTV.datos.d && MTV.datos.d.backdrop_path;
      const SEG = 15;
      const aro = _mtE('div',{class:'mt-sig-aro'}, _mtE('span',{}, String(SEG)));
      const ir = ()=>{ _mtSiguienteQuitar(); cerrarVisor(); setTimeout(()=>mtVer(ctx), 300); };
      const ver = _mtE('button',{type:'button',class:'mt-btn mt-btn-prim',onclick:ir}, _mtIc('play'), 'Ver ahora');
      const caja = _mtE('div',{class:'mt-sig',id:'mt-sig'},
        fondo ? _mtE('div',{class:'mt-sig-fondo',style:`background-image:url("${_MT_IMG+_mtFondoTam()+fondo}")`}) : null,
        _mtE('div',{class:'mt-sig-panel'},
          _mtE('div',{class:'mt-sig-img'}, ep && ep.still_path ? _mtE('img',{src:_MT_IMG+'w780'+ep.still_path,alt:''}) : null, aro),
          _mtE('div',{class:'mt-sig-etq'}, `Siguiente · T${s.season} · E${s.episode}`),
          _mtE('div',{class:'mt-sig-tit'}, ep && ep.name || `Capítulo ${s.episode}`),
          ep && ep.overview ? _mtE('p',{class:'mt-sig-sin'}, ep.overview) : null,
          _mtE('div',{class:'mt-sig-acc'}, ver,
            _mtE('button',{type:'button',class:'mt-btn',onclick:()=>_mtSiguienteQuitar()}, 'Seguir con los créditos'))));
      visor.append(caja);
      visor.classList.add('mt-con-sig');
      MTV.sig = {ctx, caja, t0:Date.now()};
      requestAnimationFrame(()=>ver.focus({preventScroll:true}));
      let quedan = SEG;
      MTV.sig.tick = setInterval(()=>{
        quedan--; aro.querySelector('span').textContent = String(Math.max(0, quedan));
        aro.style.setProperty('--p', String((SEG-quedan)/SEG));
        if(quedan<=0) ir();
      }, 1000);
    }
    function _mtSiguienteQuitar(){
      if(MTV.sig){ clearInterval(MTV.sig.tick); MTV.sig.caja.remove(); MTV.sig = null; }
      document.getElementById('visor')?.classList.remove('mt-con-sig');
    }

    // Al terminar una película que aún no tiene nota, te la pide (1–10)
    async function _mtTrasPelicula(c, pos, dur){
      if(!c || c.tipo!=='movie' || !dur || pos/dur < 0.92 || !sesionActual) return;
      let fila = null;
      try{ const {data} = await sb.from('mi_biblioteca').select('puntuacion').eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).eq('tmdb_id', c.tmdbId).eq('tipo','movie').maybeSingle(); fila = data; }catch(e){ return; }
      if(fila && fila.puntuacion) return;
      const d = await _mtJ(_mtRutaFicha({id:c.tmdbId, tipo:'movie'})).catch(()=>null);
      if(!MT.on || !d) return;
      const it = _mtItem(d, 'movie');
      const o = {id:c.tmdbId, tipo:'movie', t:d.title||c.titulo, poster:d.poster_path, f:d.release_date};
      _mtPanelNota(d.title||c.titulo, _mtPrevista(it), async n=>{
        const ok = await _mtGuardarNota(o, n);
        if(ok && MT.ficha && MT.ficha.it.id===c.tmdbId){ MT.ficha.miNota = n; MT.ficha.visto = true; _mtNotasFicha(MT.ficha); }
        return ok;
      });
    }
    // Al cerrar el reproductor (lo llama el envoltorio de cerrarVisor en modo-tele.js)
    function _mtVisorCerrado(){
      clearTimeout(MTV.tmPausa); _mtPausaInfo(false); _mtSiguienteQuitar();
      const c = MTV.ctx, pos = MTV.pos, dur = MTV.dur;
      MTV.ctx = null;
      _mtTrasPelicula(c, pos, dur);
    }

    // ── «¿Qué vemos esta noche?»: tres cartas que se dan la vuelta una tras otra ──
    function _mtNocheCartas(filaRes){
      const mesa = _mtE('div',{class:'mt-cartas'});
      const otras = _mtE('button',{type:'button',class:'mt-btn',onclick:()=>repartir(true)}, _mtIc('azar'), 'Otras 3');
      const sec = _mtE('section',{class:'mt-fila mt-noche'}, _mtE('h2',{class:'mt-fila-tit'},'Para esta noche'), mesa, _mtE('div',{class:'mt-noche-acc'}, otras));
      filaRes.replaceChildren(sec);
      let mazo = null, k = 0;
      const dorso = ()=>{ const d = _mtE('div',{class:'mt-carta-dorso'}); d.innerHTML = '<svg viewBox="0 0 512 512" aria-hidden="true"><use href="#cm-logo"/></svg>'; return d; };
      const carta = (it, n)=>{
        const prev = _mtPrevista(it);
        const cara = _mtE('div',{class:'mt-carta-cara'},
          _mtE('img',{src:_MT_IMG+'w342'+it.poster,alt:''}),
          _mtE('div',{class:'mt-carta-info'}, _mtE('span',{class:'mt-t-tit'}, it.titulo),
            _mtE('span',{class:'mt-t-sub'}, it.anio ? _mtE('span',{}, it.anio) : null,
              it.voto>0 ? _mtE('span',{class:'mt-t-nota'}, _mtIc('estrella'), _notaFmt(it.voto)) : null,
              prev!=null ? _mtE('span',{class:'mt-t-prev'}, _mtIc('corazon'), _notaFmt(prev)) : null)));
        const c = _mtE('button',{type:'button',class:'mt-carta','data-k':`${it.id}-${it.tipo}`,style:`--d:${n*0.28}s`,
          onclick:e=>{ MT.origen = e.currentTarget; mtAbrirFicha(it); }}, _mtE('div',{class:'mt-carta-giro'}, dorso(), cara));
        return c;
      };
      const repartir = async (barajar)=>{
        if(!mazo){
          mesa.replaceChildren(...[0,1,2].map(n=>_mtE('div',{class:'mt-carta mt-carta-espera',style:`--d:${n*0.12}s`}, _mtE('div',{class:'mt-carta-giro'}, dorso()))));
          try{ const r = await _nocheMazo(false); mazo = ((r && r.mazo) || []).map(x=>_mtItem(x, x._tipo)).filter(x=>x && x.poster); }catch(e){ mazo = []; }
          if(!mazo.length){ mesa.replaceChildren(_mtE('p',{class:'mt-sub'},'No hay propuestas ahora mismo.')); otras.hidden = true; return; }
        }else if(barajar){ k = (k + 3) % Math.max(3, mazo.length); }
        const tres = [0,1,2].map(n=>mazo[(k+n) % mazo.length]).filter((x,i,a)=>x && a.indexOf(x)===i);
        mesa.classList.remove('barajando'); void mesa.offsetWidth; if(barajar) mesa.classList.add('barajando');
        mesa.replaceChildren(...tres.map(carta));
        requestAnimationFrame(()=>requestAnimationFrame(()=>mesa.querySelectorAll('.mt-carta').forEach(c=>c.classList.add('vuelta'))));
        // La pantalla baja hasta las cartas
        const filas = document.getElementById('mt-filas');
        if(filas && filas.contains(sec)) filas.scrollTo({top:Math.max(0, sec.offsetTop - 6), behavior:'smooth'});
        if(!_mtMovil()) setTimeout(()=>mesa.querySelector('.mt-carta')?.focus({preventScroll:true}), 900);
      };
      repartir(false);
    }

    // ── «¿Quién eres?»: selector de perfiles animado ──
    function _mtAvatarBarra(){
      const barra = document.querySelector('#mt .mt-barra'); if(!barra) return;
      let b = barra.querySelector('.mt-avatar');
      const p = (typeof perfiles!=='undefined' ? perfiles : []).find(x=>x.id===perfilActivo);
      if(!p || perfiles.length<2){ if(b) b.remove(); return; }
      if(!b){
        b = _mtE('button',{type:'button',class:'mt-avatar',onclick:()=>{ _mtInfantil() ? _mtPedirPin(_mtQuienEres) : _mtQuienEres(); }});
        barra.insertBefore(b, barra.querySelector('.mt-sonido') || barra.querySelector('.mt-salir'));
      }
      b.setAttribute('aria-label', `Perfil: ${p.nombre}. Cambiar de perfil`);
      b.style.background = p.color;
      b.innerHTML = _perfilCaraSvg(p.avatar);
    }
    function _mtQuienEres(){
      const lista = (typeof perfiles!=='undefined' ? perfiles : []); if(!lista.length) return;
      document.getElementById('mt-quien')?.remove();
      const capa = _mtE('div',{class:'mt-quien',id:'mt-quien',role:'dialog','aria-modal':'true','aria-label':'¿Quién eres?'});
      const cerrar = ()=>capa.remove();
      const elegir = (p, el)=>{
        if(p.id===perfilActivo){ cerrar(); return; }
        // Su color llena la pantalla y se entra con ese perfil
        const r = el.getBoundingClientRect();
        const ola = _mtE('div',{class:'mt-quien-ola',style:`background:${p.color}; left:${r.left+r.width/2}px; top:${r.top+r.height/2}px`});
        capa.append(ola);
        _mtSonar('ok');
        setTimeout(()=>perfilElegir(p.id), 650);
      };
      const caras = lista.map((p,k)=>_mtE('button',{type:'button',class:'mt-quien-p',style:`--c:${p.color}; --d:${0.25 + k*0.09}s`,
        onfocus:()=>capa.style.setProperty('--mt-pc', p.color), onmouseenter:()=>capa.style.setProperty('--mt-pc', p.color),
        onclick:e=>elegir(p, e.currentTarget.querySelector('.mt-quien-av'))},
        (()=>{ const a = _mtE('span',{class:'mt-quien-av',style:`background:${p.color}`}); a.innerHTML = _perfilCaraSvg(p.avatar); return a; })(),
        _mtE('span',{class:'mt-quien-n'}, p.nombre)));
      capa.append(
        (()=>{ const l = _mtE('div',{class:'mt-quien-logo'}); l.innerHTML = '<svg viewBox="0 0 512 512" aria-hidden="true"><use href="#cm-logo"/></svg>'; return l; })(),
        _mtE('div',{class:'mt-quien-tit'}, '¿Quién eres?'),
        _mtE('div',{class:'mt-quien-lista'}, caras));
      capa.addEventListener('keydown', e=>{ if(e.key==='Escape'){ e.stopPropagation(); cerrar(); } });
      document.getElementById('mt').append(capa);
      const act = Math.max(0, lista.findIndex(p=>p.id===perfilActivo));
      capa.style.setProperty('--mt-pc', lista[act].color);
      setTimeout(()=>caras[act].focus({preventScroll:true}), 350);
    }

    // ── Perfil infantil (KIDS): solo dibujos animados y PIN para salir ──
    const _MT_KIDS_NOMBRES = ['kids','kid','infantil','ninos','peques','children'];
    function _mtInfantil(){
      const p = (typeof perfiles!=='undefined' ? perfiles : []).find(x=>x.id===perfilActivo);
      if(!p) return false;
      const n = String(p.nombre||'').trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
      return _MT_KIDS_NOMBRES.includes(n);
    }
    // El PIN no está en claro: SHA-256 con sal (el mismo de la app de la tele)
    const _MT_PIN = '2bc34dca0959692dfb48717c3151096ecee2dc1aba1c029d5258427db6c69d23';
    async function _mtPinBueno(pin){
      try{
        const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('cinemood-kids:'+pin));
        return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')===_MT_PIN;
      }catch(e){ return false; }
    }
    function _mtPedirPin(alAcertar){
      document.getElementById('mt-pin')?.remove();
      let pin = '';
      const puntos = _mtE('div',{class:'mt-pin-puntos'}, [0,1,2,3].map(()=>_mtE('i',{})));
      const pintar = ()=>[...puntos.children].forEach((p,k)=>p.classList.toggle('on', k<pin.length));
      const cerrar = ()=>capa.remove();
      const pulsar = async d=>{
        if(pin.length>=4) return;
        pin += d; pintar();
        if(pin.length<4) return;
        const ok = await _mtPinBueno(pin);
        setTimeout(()=>{
          if(ok){ cerrar(); alAcertar(); return; }
          puntos.classList.remove('mal'); void puntos.offsetWidth; puntos.classList.add('mal');
          pin = ''; pintar();
        }, 150);
      };
      const tecla = (k, fn, cls='')=>_mtE('button',{type:'button',class:'mt-pin-t '+cls,onclick:fn,'aria-label':k==='✕'?'Cancelar':k==='⌫'?'Borrar':k}, k);
      const teclas = _mtE('div',{class:'mt-pin-teclas'},
        ...['1','2','3','4','5','6','7','8','9'].map(n=>tecla(n, ()=>pulsar(n))),
        tecla('✕', cerrar, 'suave'), tecla('0', ()=>pulsar('0')), tecla('⌫', ()=>{ pin = pin.slice(0,-1); pintar(); }, 'suave'));
      const capa = _mtE('div',{class:'mt-pin',id:'mt-pin',role:'dialog','aria-modal':'true','aria-label':'PIN'},
        _mtE('div',{class:'mt-pin-tit'}, 'PIN'), puntos, teclas);
      capa.addEventListener('keydown', e=>{
        if(/^\d$/.test(e.key)){ e.preventDefault(); pulsar(e.key); }
        else if(e.key==='Backspace'){ e.preventDefault(); pin = pin.slice(0,-1); pintar(); }
        else if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); cerrar(); }
      });
      document.getElementById('mt').append(capa);
      setTimeout(()=>teclas.firstChild.focus({preventScroll:true}), 60);
    }

    // Qué es apto: animación (en series, para niños o familia), sin anime ni manga, sin terror, crimen, suspense ni bélicas
    const _MT_ASIA = ['ja','ko','zh','cn'], _MT_NO_KIDS = [27, 80, 53, 10752];
    function _mtKidsApto(it){
      if(!it) return false;
      const g = it.generos || [], idioma = (it.raw && it.raw.original_language) || '';
      if(!g.includes(16) || _MT_ASIA.includes(idioma) || g.some(x=>_MT_NO_KIDS.includes(x))) return false;
      return it.tipo!=='tv' || g.includes(10762) || g.includes(10751);
    }
    function _mtKidsAptoFicha(d, tipo){
      const it = _mtItem(d, tipo); if(!_mtKidsApto(it)) return false;
      const e = String(_mtEdad(d, tipo==='tv') || '').replace('+','').toUpperCase();
      return !e || /^(TP|A|AI|ATP|G|PG|TV-Y|TV-Y7|TV-Y7-FV|TV-G|TV-PG|0|3|6|7)$/.test(e);
    }
    const _MT_K_PELIS = 'with_genres=16&without_genres=27,80,53,10752&without_keywords=210024&certification_country=US&certification.lte=PG&vote_count.gte=40';
    const _MT_K_PEQUES = 'with_genres=16&without_keywords=210024&certification_country=US&certification.lte=G&vote_count.gte=20';
    const _MT_K_SERIES = 'with_genres=16,10762&without_keywords=210024&vote_count.gte=5';
    const _mtHace = a=>{ const d = new Date(); d.setFullYear(d.getFullYear()-a); return d.toISOString().slice(0,10); };
    function _mtKidsQ(tipo, base, extra='', pags=1){
      const ruta = p=>{ let q = `/discover/${tipo}&language=es-ES&include_adult=false&${base}${extra?'&'+extra:''}`; if(!/sort_by=/.test(q)) q += '&sort_by=popularity.desc'; return q + (p>1 ? `&page=${p}` : ''); };
      return Promise.all(Array.from({length:pags},(_,k)=>_mtJ(ruta(k+1)).then(d=>_mtLista(d, tipo)).catch(()=>[])))
        .then(ls=>{ const vistos = new Set(); return ls.flat().filter(x=>_mtKidsApto(x) && !vistos.has(x.id) && vistos.add(x.id)); });
    }
    const _MT_K_FILAS = {
      pixar:['Pixar', ()=>_mtKidsQ('movie', _MT_K_PELIS, 'with_companies=3', 2)],
      disney:['Disney', ()=>_mtKidsQ('movie', _MT_K_PELIS, 'with_companies=6125|2&primary_release_date.gte=2000-01-01', 2)],
      clasicos:['Clásicos de dibujos', ()=>_mtKidsQ('movie', _MT_K_PELIS, 'primary_release_date.lte=1999-12-31&sort_by=vote_count.desc', 2)],
      peques:['Para los más peques', ()=>_mtKidsQ('movie', _MT_K_PEQUES, '', 2)],
      dreamworks:['DreamWorks', ()=>_mtKidsQ('movie', _MT_K_PELIS, 'with_companies=521')],
      illumination:['Illumination', ()=>_mtKidsQ('movie', _MT_K_PELIS, 'with_companies=6704')],
      nuevas:['Películas nuevas', ()=>_mtKidsQ('movie', _MT_K_PELIS, `primary_release_date.gte=${_mtHace(2)}`)],
      topPelis:['Las mejores películas', ()=>_mtKidsQ('movie', _MT_K_PELIS, 'sort_by=vote_average.desc&vote_count.gte=1500')],
      series:['Series de dibujos', ()=>_mtKidsQ('tv', _MT_K_SERIES, '', 2)],
      pequesSeries:['Series para los más peques', ()=>_mtKidsQ('tv', _MT_K_SERIES, 'sort_by=vote_count.desc', 2)],
      nuevasSeries:['Series nuevas', ()=>_mtKidsQ('tv', _MT_K_SERIES, `first_air_date.gte=${_mtHace(3)}`)],
      siempre:['Series de siempre', ()=>_mtKidsQ('tv', _MT_K_SERIES, 'first_air_date.lte=2005-12-31&sort_by=vote_count.desc')],
      topSeries:['Las mejores series', ()=>_mtKidsQ('tv', _MT_K_SERIES, 'sort_by=vote_average.desc&vote_count.gte=60')],
    };
    function _mtVistaKids(vistaRaiz, vivo, v){
      const orden = v==='movie' ? ['pixar','disney','clasicos','peques','dreamworks','illumination','nuevas','topPelis']
        : v==='tv' ? ['series','pequesSeries','nuevasSeries','siempre','topSeries']
        : ['pixar','series','disney','peques','pequesSeries','clasicos','dreamworks','illumination'];
      const proms = orden.map(k=>_MT_K_FILAS[k][1]().then(l=>l.slice(0,24)));
      const portada = v==='inicio' ? Promise.all([proms[0], proms[1]]).then(([a,b])=>[...a.slice(0,3), ...b.slice(0,3)].sort(()=>Math.random()-.5)) : proms[0];
      const filas = _mtVistaEscena(vistaRaiz, vivo, portada, i=>i===0 ? 'Nº 1 esta semana' : `Top ${i+1} esta semana`);
      if(v==='inicio'){ const seguir = _mtE('section',{class:'mt-fila',id:'mt-fila-seguir',hidden:true}); filas.append(seguir); _mtRellenarSeguir(seguir); }
      orden.forEach((k,n)=>filas.append(_mtFilaAsync(_MT_K_FILAS[k][0], proms[n])));
    }
    // Con el perfil infantil elegido, la web entra sola en el modo TV (y solo se sale con el PIN)
    setInterval(()=>{
      try{
        if(typeof MT==='undefined' || MT.on || MT.kidsLibre || !sesionActual || !perfilActivo || !perfilesListo) return;
        if(_mtInfantil()) mtActivar(false);
      }catch(e){}
    }, 1000);
    function _mtKidsAplicar(){
      const mt = document.getElementById('mt'); if(!mt) return;
      mt.classList.toggle('mt-kids', _mtInfantil());
      _mtAvatarBarra();
    }
