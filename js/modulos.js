// CineMood · Pantallas que se cargan al entrar en ellas
// (Se carga como script clásico, pronto: todo comparte el mismo ámbito global.)
//
// Los archivos de estas pantallas no se cargan al abrir la app. Sus etiquetas están en index.html dentro de
// <template id="modulos-diferidos"> (y los estilos en <template id="modulos-diferidos-css">): el navegador no las
// carga ni las ejecuta, pero sw.js las guarda igual para usar la app sin conexión y herramientas/versionar.py les
// pone la huella. Mientras tanto, cada función que se llama desde fuera (onclick de index.html, otros archivos) es
// un «sustituto» que carga el módulo y llama a la de verdad, que al cargarse ocupa su sitio en window.
//
//   cargarModulo(nombre) → promesa; carga sus estilos y sus scripts (en orden) una sola vez
//
// Lo que no se puede diferir se queda en index.html como siempre: ver el informe en la cabecera de cada módulo.
(function(){
  'use strict';

  // nombre → archivos (sin la huella, que se lee de las plantillas) y funciones que se llaman desde fuera
  const MODULOS = {
    // Máquina del tiempo. Pinta una tarjeta en «Hoy en CineMood» y anima el año de su tarjeta en Descubre:
    // por eso, además, se carga en segundo plano al pasar por Inicio (si la tarjeta no se ha quitado) o Descubre.
    viaje: {js: ['js/viaje.js'], llamar: ['abrirViaje', 'viajeGuiado', 'viajeBuscar', 'viajeCerrarBuscar', 'viajeExplorar', 'viajeIntro',
      'viajeGuiaAnt', 'viajeGuiaSig', 'viajeGuiaPausa', 'viajeGuiaSalir', 'viajeGuiaFicha', 'viajeSolo', 'viajeQuitarInicio']},
    cielo: {js: ['js/cielo.js'], llamar: ['abrirCielo', 'cieloMovimiento', 'cieloCerrarVacio']},
    // Cine a tu alrededor. La ficha pide «Se rodó en…» (_pintarRodajesFicha): se carga con la primera ficha.
    rodajes: {js: ['js/rodajes.js'], llamar: ['abrirRodajes', 'rodajesBuscar', 'rodajesCercaDeMi']},
    sensaciones: {js: ['js/sensaciones.js'], llamar: ['abrirSensaciones', 'sensacionesInfo']},
    cartelera: {js: ['js/cartelera.js'], llamar: ['abrirCartelera', 'carteleraIr']},
    // RadioMood «Mundo» (el globo). js/audio-casa.js llama a radioMundoAbrir al entrar y a radioMundoCerrar al salir.
    radiomundo: {js: ['js/radiomundo.js'], llamar: ['radioMundoAbrir', 'mundoAzar', 'mundoPlay']},
    // Modo tele en el móvil. Se carga solo con la tele (?tv=1), si se dejó puesto (cm:modoTele) o con un perfil infantil.
    'modo-tele': {css: ['css/modo-tele.css', 'css/modo-tele-vivo.css'], js: ['js/modo-tele.js', 'js/modo-tele-vivo.js'], llamar: ['mtActivar']},
    // Navegación con el mando: solo hace algo en la tele, y allí se carga nada más abrir.
    'modo-tv': {js: ['js/modo-tv.js'], llamar: []},
    // Apps Mood que solo hacen falta al entrar en ellas (~250 KB menos al abrir la web). Sus estilos siguen en el <head>.
    // js/adaptaciones.js llama a libCatalogo/libroAbrir desde la ficha; js/audio.js a *PorIds al bajar tus favoritos
    // de la cuenta; js/audio-nube.js a _vmPintar solo con VideoMood abierto. RadioMood, PodcastMood y TVMood no se
    // difieren: el reproductor de audio, «En directo» y la navegación los usan desde fuera.
    libro: {js: ['js/libromood.js'], llamar: ['abrirLibroMood', 'libBuscar', 'libCatalogo', 'libroAbrir'], pantallas: /^p-libros?(-|$)/},
    arte: {js: ['js/artemood.js'], llamar: ['abrirArteMood', 'arBuscar', 'arMuseoAzar', 'arMuseoEntrar', 'artePorIds'], pantallas: /^p-arte(-|$)/},
    retro: {js: ['js/retromood.js'], llamar: ['abrirRetroMood', 'rtBuscar', 'rtPorIds'], pantallas: /^p-retro(-|$)/},
    video: {js: ['js/videomood-control.js', 'js/videomood.js', 'js/videomood-jukebox.js', 'js/videomood-canal.js'], llamar: ['abrirVideoMood', 'vmBuscar', '_vmPintar'], pantallas: /^p-video(-|$)/},
  };

  // La dirección con huella de cada archivo, tal como está en las plantillas de index.html
  let direcciones = null;
  function direccion(archivo){
    if(!direcciones){
      direcciones = new Map();
      for(const id of ['modulos-diferidos', 'modulos-diferidos-css']){
        const t = document.getElementById(id); if(!t || !t.content) continue;
        t.content.querySelectorAll('script[src], link[href]').forEach(el => {
          const u = el.getAttribute('src') || el.getAttribute('href');
          direcciones.set(u.split('?')[0], u);
        });
      }
    }
    return direcciones.get(archivo) || archivo;
  }

  // Cada archivo se pide una sola vez; si falla (sin conexión y sin guardar), se puede volver a intentar
  const archivos = new Map();
  function cargarArchivo(archivo){
    if(archivos.has(archivo)) return archivos.get(archivo);
    const u = direccion(archivo), css = /\.css$/.test(archivo);
    const p = new Promise((ok, mal) => {
      let el;
      if(css){
        el = document.createElement('link'); el.rel = 'stylesheet'; el.href = u;
        // en su sitio de siempre, para que el orden de los estilos no cambie
        const ancla = document.getElementById('modulos-diferidos-css');
        if(ancla && ancla.parentNode) ancla.parentNode.insertBefore(el, ancla); else document.head.appendChild(el);
      }else{
        el = document.createElement('script'); el.src = u; el.async = false;   // en orden, uno detrás de otro
        document.body.appendChild(el);
      }
      el.onload = () => ok();
      el.onerror = () => { el.remove(); archivos.delete(archivo); mal(new Error('No se pudo cargar ' + u)); };
    });
    archivos.set(archivo, p);
    return p;
  }

  const modulos = new Map();
  function cargarModulo(nombre){
    if(modulos.has(nombre)) return modulos.get(nombre);
    const m = MODULOS[nombre];
    if(!m) return Promise.reject(new Error('No existe el módulo ' + nombre));
    const p = Promise.all([...(m.css || []), ...m.js].map(cargarArchivo)).catch(e => { modulos.delete(nombre); throw e; });
    modulos.set(nombre, p);
    return p;
  }
  window.cargarModulo = cargarModulo;
  window._modulos = {MODULOS, cargados: () => [...modulos.keys()], direccion};

  const fallo = () => { if(typeof _aviso === 'function') _aviso('No se pudo abrir. Revisa tu conexión.', true); };

  // Sustituto: carga el módulo y llama a la función de verdad (que al cargarse ha ocupado su sitio en window)
  function sustituto(nombre, fn){
    const s = function(){
      const args = arguments, self = this;
      return cargarModulo(nombre).then(() => {
        const real = window[fn];
        if(typeof real !== 'function' || real === s || real._modulo) throw new Error(`${fn} no está en el módulo ${nombre}`);
        return real.apply(self, args);
      }, e => { console.error(e); fallo(); });   // el aviso, solo si no se pudo cargar
    };
    s._modulo = nombre;
    window[fn] = s;
  }
  for(const [nombre, m] of Object.entries(MODULOS)) m.llamar.forEach(fn => sustituto(nombre, fn));

  // ── Los que no hacen falta hasta que el módulo esté cargado ──
  // js/audio.js lo llama cada vez que pinta el reproductor; solo cambia el botón de la pantalla del globo
  window.mundoBoton = function(){};
  window.mundoBoton._modulo = 'radiomundo';
  // js/audio-casa.js lo llama al cambiar de pantalla en RadioMood: sin el globo cargado no hay nada que parar
  window.radioMundoCerrar = function(){};
  window.radioMundoCerrar._modulo = 'radiomundo';
  // La ficha: «Se rodó en…». Se esconde ya (como hace la de verdad) y se pinta cuando llega el módulo.
  window._pintarRodajesFicha = function(d, tipo, p){
    const el = document.getElementById('d-rodajes');
    if(el){ el.style.display = 'none'; el.innerHTML = ''; }
    if(!d || !d.id) return;
    cargarModulo('rodajes').then(() => {
      const real = window._pintarRodajesFicha;
      if(typeof real === 'function' && !real._modulo) real(d, tipo, p);
    }).catch(() => {});
  };
  window._pintarRodajesFicha._modulo = 'rodajes';

  // ── Cargas en segundo plano ──
  // Cuando la app ya ha arrancado y el navegador está libre, para no quitarle tiempo a lo primero que se ve
  function enReposo(fn){
    const ya = () => ('requestIdleCallback' in window) ? requestIdleCallback(fn, {timeout: 2500}) : setTimeout(fn, 800);
    if(document.readyState === 'complete') ya(); else window.addEventListener('load', ya, {once: true});
  }
  function alActivar(id, fn){
    const el = document.getElementById(id); if(!el) return;
    const mirar = () => { if(el.classList.contains('activa')) fn(); };
    new MutationObserver(mirar).observe(el, {attributes: true, attributeFilter: ['class']});
    mirar();
  }
  const silencioso = nombre => () => cargarModulo(nombre).catch(() => {});

  // Igual que _MT_KIDS_NOMBRES y _mtInfantil en js/modo-tele-vivo.js: con un perfil infantil el modo tele se pone solo
  const KIDS = ['kids', 'kid', 'infantil', 'ninos', 'peques', 'children'];
  function perfilInfantil(){
    try{
      if(typeof sesionActual === 'undefined' || !sesionActual || typeof perfilActivo === 'undefined' || !perfilActivo) return false;
      if(typeof perfilesListo === 'undefined' || !perfilesListo || typeof perfiles === 'undefined') return false;
      const p = (perfiles || []).find(x => x.id === perfilActivo); if(!p) return false;
      return KIDS.includes(String(p.nombre || '').trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''));
    }catch(e){ return false; }
  }

  function arrancar(){
    const tele = document.documentElement.classList.contains('modo-tv');
    let modoTele = false; try{ modoTele = localStorage.getItem('cm:modoTele') === '1'; }catch(e){}
    if(tele) cargarModulo('modo-tv').catch(e => console.error(e));
    if(tele || modoTele) cargarModulo('modo-tele').catch(e => console.error(e));
    else{
      const t = setInterval(() => {
        if(modulos.has('modo-tele')){ clearInterval(t); return; }
        if(perfilInfantil()){ clearInterval(t); cargarModulo('modo-tele').catch(e => console.error(e)); }
      }, 1000);
    }
    // La tarjeta de la Máquina del tiempo en Inicio y el año que va cambiando en Descubre
    alActivar('p-inicio', () => {
      let quitada = false; try{ quitada = !!localStorage.getItem('cm:viajeInicioQuitado'); }catch(e){}
      if(!quitada && !modulos.has('viaje')) enReposo(silencioso('viaje'));
    });
    alActivar('p-descubre', () => { if(!modulos.has('viaje')) enReposo(silencioso('viaje')); });
    // Red de seguridad: si se llega a una pantalla de una app Mood sin pasar por su «abrir» (atrás/adelante del
    // navegador), se carga y se pinta esa pantalla
    for(const [nombre, m] of Object.entries(MODULOS)){
      if(!m.pantallas) continue;
      document.querySelectorAll('.pantalla[id]').forEach(el => {
        if(!m.pantallas.test(el.id)) return;
        alActivar(el.id, () => {
          if(modulos.has(nombre)) return;
          cargarModulo(nombre).then(() => {
            if(!el.classList.contains('activa')) return;
            if(typeof _tabActualizar === 'function') _tabActualizar(el.id);
            if(typeof _casaPintar === 'function') _casaPintar(el.id);
          }).catch(e => { console.error(e); fallo(); });
        });
      });
    }
  }
  // Espera a que se hayan ejecutado todos los scripts de index.html: los módulos usan lo que definen
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar, {once: true}); else arrancar();
})();
