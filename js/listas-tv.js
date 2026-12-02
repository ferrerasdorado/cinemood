// CineMood · Listas de TV (M3U)
// (Se carga como script clásico: todo comparte el mismo ámbito global.)
//
// Igual que los addons: añades aquí la dirección de una lista M3U de canales (por ejemplo, una con los canales de
// la TDT) y se guarda en tu cuenta (tabla mis_listas_tv, supabase/listas_tv.sql). La app de Android TV la enseña
// en «En directo» como una pestaña más, con sus canales agrupados como vengan en la lista.

    const LISTAS_TV_LS = 'cm:listasTv';

    function listasTvLeer(){
      try{ const a = JSON.parse(localStorage.getItem(LISTAS_TV_LS) || '[]'); return Array.isArray(a) ? a.filter(x=>x && _esTxt(x.id) && _esTxt(x.nombre) && _esTxt(x.url)) : []; }
      catch(e){ return []; }
    }
    function listasTvGuardar(l){ try{ localStorage.setItem(LISTAS_TV_LS, JSON.stringify(l)); }catch(e){} }

    // La cuenta manda: lo que hay en la nube sustituye a la copia local (así un borrado en otro aparato se nota aquí)
    async function listasTvSync(){
      window._listasTvSync = sesionActual ? 'error' : 'local';
      if(!sesionActual) return;
      try{
        const {data, error} = await sb.from('mis_listas_tv').select('id,nombre,url').eq('user_id', sesionActual.user.id).order('creado');
        if(error) throw error;
        listasTvGuardar((data||[]).filter(r=>_esTxt(r.id) && _esTxt(r.nombre) && _esTxt(r.url)));
        window._listasTvSync = 'nube';
      }catch(e){ window._listasTvSync = 'error'; }
    }

    async function abrirListasTv(){
      irA('p-listas-tv');
      renderListasTv();
      await listasTvSync();
      renderListasTv();
    }

    function renderListasTv(){
      const lista = listasTvLeer(), cont = document.getElementById('ltv-lista');
      if(!lista.length) cont.replaceChildren(_fEl('p',{class:'fte-msg',text:'Todavía no has añadido ninguna lista.'}));
      else cont.replaceChildren(...lista.map(l=>_fEl('div',{class:'addon-card'},
        _fEl('b',{text:l.nombre}),
        _fEl('span',{text:(()=>{ try{ return new URL(l.url).host; }catch(e){ return ''; } })()}),
        _fEl('div',{class:'vid-acciones'},
          _fEl('button',{class:'btn-limpiar',type:'button','aria-label':'Quitar '+l.nombre,onclick:()=>listaTvQuitar(l.id, l.nombre)},'Quitar')))));
      const est = {
        nube:'Guardadas en tu cuenta: aparecen en la app de Android TV, en «En directo».',
        local:'Inicia sesión para guardarlas en tu cuenta.',
        error:'No se han podido guardar en tu cuenta: falta crear la tabla mis_listas_tv (supabase/listas_tv.sql).'
      }[window._listasTvSync || 'local'];
      document.getElementById('ltv-sync').textContent = est;
    }

    async function listaTvAnadir(){
      const err = document.getElementById('ltv-error'), btn = document.getElementById('ltv-btn');
      err.className = 'auth-error'; err.textContent = '';
      if(!premiumActivo && !(await mostrarPremiumRequerido('Añadir tus propias listas M3U es de CineMood Premium.'))) return;
      const nombre = document.getElementById('ltv-nombre').value.trim().slice(0,60);
      const url = document.getElementById('ltv-url').value.trim();
      try{
        if(!sesionActual) throw new Error('Inicia sesión para guardar la lista en tu cuenta.');
        if(!nombre) throw new Error('Ponle un nombre (por ejemplo: TDT España).');
        let u; try{ u = new URL(url); }catch(e){ throw new Error('La dirección no es válida.'); }
        if(!/^https?:$/.test(u.protocol)) throw new Error('La dirección tiene que empezar por https:// o http://');
        if(listasTvLeer().some(l=>l.url===u.href)) throw new Error('Esa lista ya está añadida.');
        btn.disabled = true; btn.textContent = 'Guardando…';
        const fila = {id:(crypto.randomUUID ? crypto.randomUUID() : 'l'+Date.now()+Math.random().toString(16).slice(2)), user_id:sesionActual.user.id, nombre, url:u.href};
        const {error} = await sb.from('mis_listas_tv').insert(fila);
        if(error) throw new Error(/mis_listas_tv|42P01|PGRST205/.test(error.message+error.code) ? 'Falta crear la tabla mis_listas_tv en el servidor (supabase/listas_tv.sql).' : 'No se ha podido guardar: '+error.message);
        document.getElementById('ltv-nombre').value = ''; document.getElementById('ltv-url').value = '';
        await listasTvSync(); renderListasTv();
        err.className = 'auth-error ok'; err.textContent = '✓ Lista añadida. Abre «En directo» en la app de Android TV para verla.';
      }catch(e){ err.textContent = e.message; }
      btn.disabled = false; btn.textContent = 'Añadir lista';
    }

    async function listaTvQuitar(id, nombre){
      if(!(await _confirmar(`¿Quitar la lista «${nombre}»?`, {aceptar:'Quitar', peligro:true}))) return;
      try{ await sb.from('mis_listas_tv').delete().eq('user_id', sesionActual.user.id).eq('id', id); }catch(e){}
      await listasTvSync(); renderListasTv();
    }
