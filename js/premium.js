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

    /**
     * Enseña un diálogo explicando que la función es Premium, con un campo para canjear un
     * código ahí mismo. Devuelve true si al cerrar el usuario ya es premium (puede seguir con lo
     * que quería hacer), o false si no.
     */
    async function mostrarPremiumRequerido(mensaje){
      const campo = _fEl('input', {type:'text', class:'cm-dlg-campo', placeholder:'Código promocional (si tienes uno)', autocomplete:'off', 'aria-label':'Código promocional'});
      const codigo = await _dialogo({
        titulo: 'Esto es de CineMood Premium',
        texto: mensaje || 'Esta función forma parte de CineMood Premium.',
        campo,
        botones: [
          {texto:'Ahora no', valor:null, cancelar:true},
          {texto:'Canjear código', valor:()=>campo.value, principal:true},
        ],
      });
      if(!codigo) return false;
      const error = await premiumCanjear(codigo);
      if(error){ _aviso(error, true); return false; }
      _aviso('¡Listo! Ya eres Premium.');
      return true;
    }
