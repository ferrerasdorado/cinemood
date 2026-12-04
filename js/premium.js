// CineMood · Premium (web/móvil): cada cuenta gratis tiene unos límites —
//   1 addon · Mi lista hasta 5 pelis + 5 series · hasta 720p · sin descargas sin conexión ·
//   sin TV en Directo · sin Explorador · sin predicción «Para ti» (se ve, pero bloqueada).
// El estado nunca se decide aquí: se pregunta siempre al servidor (función cinemood-premium),
// que es el único que puede escribir en la tabla «premium».
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    const PREMIUM_FN = SUPABASE_URL + '/functions/v1/cinemood-premium';
    const STRIPE_FN = SUPABASE_URL + '/functions/v1/cinemood-stripe';
    const PREMIUM_LS = 'cm:premium';
    const PREMIUM_VIGENCIA_SIN_RED_MS = 3 * 24 * 60 * 60 * 1000;   // igual que en Android TV
    const PREMIUM_LIMITE_MI_LISTA = 5;
    let premiumActivo = false;
    let premiumListo = false;
    let _premPlan = 'anual';   // plan elegido en la pantalla (por defecto, el anual)

    async function _premiumLlamar(cuerpo){
      const r = await fetch(PREMIUM_FN, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + sesionActual.access_token},
        body: JSON.stringify(cuerpo),
      });
      const d = await r.json().catch(()=>({}));
      if(!r.ok) throw new Error(d.error || 'No se ha podido conectar con CineMood Premium.');
      return d;
    }

    /** Se llama al iniciar sesión (y de nuevo tras canjear un código o pagar) */
    async function premiumComprobar(forzar){
      if(premiumListo && !forzar) return;
      if(!sesionActual){ premiumActivo = false; premiumListo = true; return; }
      try{
        const d = await _premiumLlamar({accion:'estado'});
        premiumActivo = !!d.premium;
        try{ localStorage.setItem(PREMIUM_LS, JSON.stringify({activo:premiumActivo, cuando:Date.now()})); }catch(e){}
      }catch(e){
        // Sin red: se usa el último valor conocido, si no es demasiado viejo
        try{
          const g = JSON.parse(localStorage.getItem(PREMIUM_LS) || 'null');
          premiumActivo = !!(g && g.activo && (Date.now() - g.cuando) < PREMIUM_VIGENCIA_SIN_RED_MS);
        }catch(x){ premiumActivo = false; }
      }
      premiumListo = true;
      if(typeof _premiumActualizarUI === 'function') _premiumActualizarUI();
    }

    /** Canjea un código; devuelve null si ha ido bien, o el mensaje de error */
    async function premiumCanjear(codigo){
      if(!sesionActual) return 'Inicia sesión para canjear un código.';
      const c = String(codigo||'').trim();
      if(!c) return 'Escribe un código.';
      try{
        await _premiumLlamar({accion:'canjear', codigo:c});
        await premiumComprobar(true);
        return null;
      }catch(e){ return e.message || 'No se ha podido canjear el código.'; }
    }

    // Lo que incluye cada plan (igual que el cartel de cinemood.es).
    const PREM_GRATIS = [
      'Pelis y series en un clic',
      'Fichas completas: nota, sinopsis, tráiler, BSO…',
      'Recomendaciones según tu estado de ánimo',
      '1 addon configurable** (con guía)',
      'Calidad 720p mínima*',
      'Mi lista · móvil y web',
      'Modo TV en el móvil',
    ];
    const PREM_PREMIUM = [
      'Predicción de tu nota (al valorar 8 títulos)',
      'Addons ilimitados**',
      'Siempre la mejor calidad',
      'TV en directo y listas M3U',
      'Descargas sin conexión',
      'Explorador',
      'APP para Android TV',
    ];
    const PREM_NOTA_ESTRELLA = '* o la mejor fuente si no hay 720p.';
    const PREM_NOTA_DEBRID = '** Necesita cuenta AllDebrid o RealDebrid.';

    const _PREM_CHECK_SVG = '<svg viewBox="0 0 24 24"><path d="M5 12l5 5L19 7"/></svg>';
    function _premCheckIc(cls){ const s = _fEl('span', {class:cls}); s.innerHTML = _PREM_CHECK_SVG; return s; }
    // Lista de ventajas Premium para el diálogo (que entre por los ojos).
    function _premiumListaVentajas(){
      return _fEl('ul', {class:'prem-ventajas'},
        ...PREM_PREMIUM.map(v=>_fEl('li', {},
          _premCheckIc('prem-ic'), _fEl('span', {class:'prem-v', text:v}))));
    }

    /**
     * Al pinchar una función Premium: diálogo con lo que incluye Premium (para que entre por los ojos)
     * y «Hazte Premium» / «Cancelar». El código NO se pide aquí: se canjea en la pantalla de Premium.
     * Devuelve siempre false (la acción original no continúa; el usuario va a hacerse Premium).
     */
    async function mostrarPremiumRequerido(mensaje){
      const cuerpo = _fEl('div', {class:'prem-dlg'},
        _fEl('div', {class:'prem-dlg-intro', text:'Con CineMood Premium tendrías:'}),
        _premiumListaVentajas());
      const ir = await _dialogo({
        titulo: 'Esto es CineMood Premium',
        texto: mensaje || 'Esta función forma parte de CineMood Premium.',
        campo: cuerpo,
        bloqueante: true,   // modal de verdad: sin scroll detrás ni cierre al tocar fuera
        botones: [
          {texto:'Cancelar', valor:false, cancelar:true},
          {texto:'Hazte Premium', valor:true, principal:true},
        ],
      });
      if(ir) abrirPremium();
      return false;
    }

    // ── Pantalla de Premium (desde el botón de «Tú» o desde «Hazte Premium») ──
    function _premiumPintarTabla(){
      const t = document.getElementById('prem-tabla'); if(!t) return;
      const col = (clase, titulo, sub, destacado, items, notas) => _fEl('div', {class:'prem-col '+clase},
        destacado ? _fEl('span', {class:'prem-col-cinta', text:'7 días gratis'}) : null,
        _fEl('b', {class:'prem-col-tit', text:titulo}),
        _fEl('span', {class:'prem-col-sub', text:sub}),
        _fEl('ul', {class:'prem-col-lista'},
          ...items.map(it=>_fEl('li', {},
            _premCheckIc('prem-check'), _fEl('span', {text:it})))),
        ...notas.map(n=>_fEl('p', {class:'prem-col-nota', text:n})));
      t.replaceChildren(
        col('prem-col-gratis', 'Gratis', '0 €, para siempre', false, PREM_GRATIS, [PREM_NOTA_ESTRELLA, PREM_NOTA_DEBRID]),
        col('prem-col-premium', 'Premium', '1,99 €/mes · 9,99 €/año (−58%)', true, PREM_PREMIUM, ['+ todo lo del plan Gratis.', PREM_NOTA_DEBRID]));
    }

    function abrirPremium(){
      irA('p-premium');
      _premiumPintarTabla();
      _premiumActualizarUI();
      premiumSeleccionarPlan(_premPlan);   // deja un plan marcado y el botón con su precio
      premiumComprobar(true).catch(()=>{});   // refresca el estado por si acaba de cambiar
    }

    async function premiumCanjearPantalla(){
      const inp = document.getElementById('prem-codigo');
      const btn = document.getElementById('prem-canjear-btn');
      const est = document.getElementById('prem-canjear-estado');
      est.className = 'auth-error'; est.textContent = '';
      const c = (inp.value || '').trim();
      if(!c){ est.textContent = 'Escribe un código.'; return; }
      btn.disabled = true; const t = btn.textContent; btn.textContent = 'Canjeando…';
      const error = await premiumCanjear(c);
      btn.disabled = false; btn.textContent = t;
      if(error){ est.textContent = error; return; }
      inp.value = '';
      est.className = 'auth-error ok'; est.textContent = '¡Listo! Ya eres Premium.';
      _premiumActualizarUI();
    }

    // Marca el plan elegido (sin ir aún a pagar): es instantáneo
    function premiumSeleccionarPlan(plan){
      _premPlan = (plan === 'anual') ? 'anual' : 'mensual';
      document.querySelectorAll('.prem-plan-btn').forEach(b=>b.classList.toggle('seleccionado', b.dataset.plan === _premPlan));
      const btn = document.getElementById('prem-suscribir');
      if(btn && !btn.disabled) btn.textContent = _premPlan === 'anual' ? 'Suscribirme · 9,99 €/año' : 'Suscribirme · 1,99 €/mes';
    }

    // Botón «Suscribirme»: ahora sí, abre el pago del plan elegido
    function premiumSuscribir(){ return premiumIrAPagar(_premPlan || 'anual'); }

    // Abre el pago seguro de Stripe (el botón muestra «Abriendo…» porque tarda un poco)
    async function premiumIrAPagar(plan){
      if(!sesionActual){ _aviso('Inicia sesión primero.', true); return; }
      const btn = document.getElementById('prem-suscribir');
      const antes = btn ? btn.textContent : '';
      if(btn){ btn.disabled = true; btn.textContent = 'Abriendo pago seguro…'; }
      try{
        const r = await fetch(STRIPE_FN, { method:'POST',
          headers:{'Content-Type':'application/json', apikey:SUPABASE_KEY, Authorization:'Bearer '+sesionActual.access_token},
          body: JSON.stringify({accion:'checkout', plan}) });
        const d = await r.json().catch(()=>({}));
        if(!r.ok || !d.url) throw new Error(d.error || 'No se ha podido iniciar el pago.');
        location.href = d.url;   // a la página de pago de Stripe
      }catch(e){ _aviso(e.message, true); if(btn){ btn.disabled = false; btn.textContent = antes; } }
    }

    // Abrir el portal de Stripe para ver/cancelar la suscripción
    async function premiumGestionar(){
      if(!sesionActual) return;
      try{
        const r = await fetch(STRIPE_FN, { method:'POST',
          headers:{'Content-Type':'application/json', apikey:SUPABASE_KEY, Authorization:'Bearer '+sesionActual.access_token},
          body: JSON.stringify({accion:'portal'}) });
        const d = await r.json().catch(()=>({}));
        if(!r.ok || !d.url) throw new Error(d.error || 'No se ha podido abrir la gestión.');
        location.href = d.url;
      }catch(e){ _aviso(e.message, true); }
    }

    // Al volver del pago (success_url acaba en #premium-ok): refrescar estado y avisar
    function _premiumComprobarRetorno(){
      if(!/[#&]premium-ok\b/.test(location.hash || '')) return;
      try{ history.replaceState(history.state, '', location.pathname + location.search); }catch(e){}
      _aviso('¡Gracias! Estamos activando tu Premium…');
      let intentos = 0;
      const reintentar = ()=>{ premiumComprobar(true).then(()=>{
        if(premiumActivo){ _aviso('¡Ya eres Premium!'); if(typeof irA==='function') irA('p-premium'); }
        else if(++intentos < 5) setTimeout(reintentar, 2000);   // el webhook puede tardar un par de segundos
      }).catch(()=>{ if(++intentos < 5) setTimeout(reintentar, 2000); }); };
      reintentar();
    }
    window.addEventListener('hashchange', _premiumComprobarRetorno);

    // Refresca el botón de «Tú» y la pantalla de Premium según el estado
    function _premiumActualizarUI(){
      const card = document.getElementById('tu-premium');
      if(card){
        card.classList.toggle('activo', premiumActivo);
        const t = card.querySelector('.tu-premium-t'), s = card.querySelector('.tu-premium-s');
        if(t) t.textContent = premiumActivo ? 'Eres Premium' : 'Hazte Premium';
        if(s) s.textContent = premiumActivo ? '¡Gracias! Lo tienes todo desbloqueado.' : 'Addons, calidad máxima, TV en directo y mucho más';
      }
      const est = document.getElementById('prem-estado');
      if(est){
        est.textContent = premiumActivo ? 'Tu cuenta es Premium: lo tienes todo desbloqueado.' : 'Tu cuenta es gratis. Hazte Premium para desbloquearlo todo.';
        est.className = 'prem-estado' + (premiumActivo ? ' activo' : '');
      }
      const zona = document.getElementById('prem-canje-zona');
      if(zona) zona.style.display = premiumActivo ? 'none' : '';
      const planes = document.getElementById('prem-planes');
      if(planes) planes.style.display = premiumActivo ? 'none' : '';
      const gest = document.getElementById('prem-gestionar');
      if(gest) gest.style.display = premiumActivo ? '' : 'none';
    }
