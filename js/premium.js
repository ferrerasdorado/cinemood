// CineMood · Premium (web/móvil): cada cuenta gratis tiene unos límites —
//   1 addon · Mi lista hasta 5 pelis + 5 series · hasta 720p · sin descargas sin conexión ·
//   sin TV en Directo · sin Explorador · sin predicción «Para ti» (se ve, pero bloqueada).
// El estado nunca se decide aquí: se pregunta siempre al servidor (función cinemood-premium),
// que es el único que puede escribir en la tabla «premium».
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    const PREMIUM_FN = SUPABASE_URL + '/functions/v1/cinemood-premium';
    const PREMIUM_LS = 'cm:premium';
    const PREMIUM_VIGENCIA_SIN_RED_MS = 3 * 24 * 60 * 60 * 1000;   // igual que en Android TV
    const PREMIUM_LIMITE_MI_LISTA = 5;
    let premiumActivo = false;
    let premiumListo = false;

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

    // Lo que incluye Premium (para enseñarlo y que entre por los ojos). [icono, ventaja, qué hay en gratis]
    const PREMIUM_VENTAJAS = [
      ['🧩', 'Addons sin límite', 'Solo 1'],
      ['📚', 'Mi lista sin límite', `${PREMIUM_LIMITE_MI_LISTA} + ${PREMIUM_LIMITE_MI_LISTA}`],
      ['🎬', 'Máxima calidad', 'Hasta 720p'],
      ['⤓', 'Descargas sin conexión', '—'],
      ['📡', 'TV en Directo', '—'],
      ['🧭', 'Explorador', '—'],
      ['✨', 'Predicción «Para ti»', '—'],
    ];

    function _premiumListaVentajas(){
      return _fEl('ul', {class:'prem-ventajas'},
        ...PREMIUM_VENTAJAS.map(v=>_fEl('li', {},
          _fEl('span', {class:'prem-ic', text:v[0]}), _fEl('span', {class:'prem-v', text:v[1]}))));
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
      t.replaceChildren(
        _fEl('div', {class:'prem-fila prem-cab'},
          _fEl('span', {class:'prem-q', text:'Qué incluye'}),
          _fEl('span', {class:'prem-g', text:'Gratis'}),
          _fEl('span', {class:'prem-p', text:'Premium'})),
        ...PREMIUM_VENTAJAS.map(v=>_fEl('div', {class:'prem-fila'},
          _fEl('span', {class:'prem-q'}, _fEl('span', {class:'prem-ic', text:v[0]}), _fEl('span', {text:v[1]})),
          _fEl('span', {class:'prem-g', text:v[2]}),
          _fEl('span', {class:'prem-p', text:'✓'}))));
    }

    function abrirPremium(){
      irA('p-premium');
      _premiumPintarTabla();
      _premiumActualizarUI();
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
      est.className = 'auth-error ok'; est.textContent = '🎉 ¡Listo! Ya eres Premium.';
      _premiumActualizarUI();
    }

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
        est.textContent = premiumActivo ? '✓ Tu cuenta es Premium: lo tienes todo desbloqueado.' : 'Tu cuenta es gratis. Hazte Premium para desbloquearlo todo.';
        est.className = 'prem-estado' + (premiumActivo ? ' activo' : '');
      }
      const zona = document.getElementById('prem-canje-zona');
      if(zona) zona.style.display = premiumActivo ? 'none' : '';
    }
