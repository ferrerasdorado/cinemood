// CineMood · Perfiles dentro de una misma cuenta (como Netflix)
// Cada perfil tiene su propia lista, valoraciones, visto/pendiente y progreso (tabla cm_perfiles,
// columna perfil_id en mi_biblioteca y mi_progreso). Gratis: 1 perfil, sin cambios de comportamiento.
// Premium: hasta 6. El candado real está en el servidor (trigger limite_perfiles_gratis).
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    // Avatares: imágenes reales (Twemoji, CC-BY 4.0 © Twitter, Inc. y colaboradores — ver README),
    // no emoji de teclado, para que se vean igual en cualquier dispositivo. Nunca personajes con
    // copyright (ni Marvel, ni DC, ni ningún otro): solo figuras genéricas.
    const PERFIL_AVATARES = {
      'Superhéroes': ['🦸','🦹','🥷','🦾','⚡','💥','🔥','💪'],
      'Divertidos': ['🐻','🦊','🐼','🐸','🐵','🦄','🐯','🐱'],
      'Bonitos': ['🌟','🌈','🌸','🍉','🎈','🌙','🌻','🎨'],
    };
    const PERFIL_AVATAR_IMG = {
      '🦸':'1f9b8', '🦹':'1f9b9', '🥷':'1f977', '🦾':'1f9be', '⚡':'26a1', '💥':'1f4a5', '🔥':'1f525', '💪':'1f4aa',
      '🐻':'1f43b', '🦊':'1f98a', '🐼':'1f43c', '🐸':'1f438', '🐵':'1f435', '🦄':'1f984', '🐯':'1f42f', '🐱':'1f431',
      '🌟':'1f31f', '🌈':'1f308', '🌸':'1f338', '🍉':'1f349', '🎈':'1f388', '🌙':'1f319', '🌻':'1f33b', '🎨':'1f3a8',
    };
    function _perfilAvatarImg(em){ const cp = PERFIL_AVATAR_IMG[em]; return cp ? `img/avatares/${cp}.svg` : ''; }
    const PERFIL_COLORES = ['#E63946','#1D3557','#2A9D8F','#E9C46A','#9B5DE5','#F4A261','#06D6A0','#EF476F','#457B9D','#F72585'];
    const PERFIL_MAX = 6;

    let perfiles = [];
    let perfilActivo = null;
    let perfilesListo = false;

    function _perfilClaveRecordada(){ return sesionActual ? `cm:perfil:${sesionActual.user.id}` : null; }

    async function perfilesCargar(){
      if(!sesionActual){ perfiles = []; perfilActivo = null; perfilesListo = true; return; }
      try{
        const { data, error } = await sb.from('cm_perfiles').select('*').eq('user_id', sesionActual.user.id)
          .order('orden', {ascending:true}).order('creado_en', {ascending:true});
        if(error) throw error;
        perfiles = data || [];
      }catch(e){ perfiles = []; }
      perfilesListo = true;
      _perfilElegirInicial();
      _perfilesActualizarBotonUI();
    }

    function _perfilElegirInicial(){
      if(!perfiles.length){ perfilActivo = null; return; }
      if(perfiles.length===1){ perfilActivo = perfiles[0].id; _perfilOcultarSelector(); return; }
      const k = _perfilClaveRecordada();
      let guardado = null; try{ guardado = k && localStorage.getItem(k); }catch(e){}
      if(guardado && perfiles.some(p=>p.id===guardado)){ perfilActivo = guardado; _perfilOcultarSelector(); }
      else { perfilActivo = null; _perfilMostrarSelector(); }
    }

    function _perfilMostrarSelector(){
      const grid = document.getElementById('selector-perfil-grid'); if(!grid) return;
      grid.innerHTML = perfiles.map(p => `
        <button type="button" class="selector-perfil-item" onclick="perfilElegir('${p.id}')">
          <span class="selector-perfil-avatar" style="background:${p.color}"><img src="${_perfilAvatarImg(p.avatar)}" alt=""></span>
          <span class="selector-perfil-nombre">${_escHtml(p.nombre)}</span>
        </button>`).join('');
      document.body.classList.add('sin-perfil');
    }
    function _perfilOcultarSelector(){ document.body.classList.remove('sin-perfil'); }

    function perfilElegir(id){
      if(!perfiles.some(p=>p.id===id)) return;
      try{ const k = _perfilClaveRecordada(); if(k) localStorage.setItem(k, id); }catch(e){}
      location.reload();
    }

    // Botón «Perfiles» en «Tú»: su subtítulo refleja el perfil activo cuando hay más de uno
    function _perfilesActualizarBotonUI(){
      const sub = document.getElementById('tu-perfiles-sub'); if(!sub) return;
      const actual = perfiles.find(p=>p.id===perfilActivo);
      sub.textContent = (perfiles.length>1 && actual) ? `${actual.avatar} ${actual.nombre} · ${perfiles.length} perfiles` : 'Cada uno con su lista y sus gustos';
    }

    // ── Pantalla «Perfiles» (gestión) ─────────────────────────────────────
    function abrirPerfiles(){
      if(!sesionActual){ mostrarCuenta(); return; }
      irA('p-perfiles');
      _perfilesPintarLista();
    }

    function _perfilesPintarLista(){
      const cont = document.getElementById('perfiles-lista'); if(!cont) return;
      cont.innerHTML = perfiles.map(p => `
        <div class="ml-fila" style="align-items:center">
          <span class="selector-perfil-avatar selector-perfil-avatar-sm" style="background:${p.color}"><img src="${_perfilAvatarImg(p.avatar)}" alt=""></span>
          <div class="ml-info">
            <span class="ml-titulo" style="cursor:default">${_escHtml(p.nombre)}${p.id===perfilActivo ? ' <span style="color:var(--accent-ink);font-size:12px">· activo</span>' : ''}</span>
            <div class="ml-fila-acciones">
              ${p.id!==perfilActivo ? `<button type="button" class="ml-secundario" onclick="perfilElegir('${p.id}')">Entrar</button>` : ''}
              <button type="button" class="ml-secundario" onclick="perfilRenombrarDesdeUI('${p.id}')">Renombrar</button>
              <button type="button" class="ml-secundario" onclick="perfilAvatarDesdeUI('${p.id}')">Avatar</button>
              ${perfiles.length>1 ? `<button type="button" class="ml-secundario" onclick="perfilBorrarDesdeUI('${p.id}')">Eliminar</button>` : ''}
            </div>
          </div>
        </div>`).join('');
      const btnA = document.getElementById('perfiles-anadir-btn');
      if(btnA) btnA.textContent = premiumActivo ? '+ Añadir perfil' : '🔒 Añadir perfil (es de Premium)';
      const zona = document.getElementById('perfiles-pareja-zona');
      if(zona){ zona.style.display = perfiles.length>1 ? '' : 'none'; if(perfiles.length>1) _perfilesPintarSelectPareja(); }
    }

    async function perfilAnadirDesdeUI(){
      if(!premiumActivo){ await mostrarPremiumRequerido('Tener varios perfiles —cada uno con su propia lista y sus propios gustos— es de CineMood Premium.'); return; }
      if(perfiles.length>=PERFIL_MAX){ _aviso(`Ya tienes el máximo de ${PERFIL_MAX} perfiles.`, true); return; }
      const nombre = await _pedirTexto('Nombre del nuevo perfil', {titulo:'Nuevo perfil', placeholder:'p. ej. Marcos'});
      if(!nombre || !nombre.trim()) return;
      const avatar = await _perfilElegirAvatarUI();
      if(!avatar) return;
      const color = PERFIL_COLORES[perfiles.length % PERFIL_COLORES.length];
      const { data, error } = await sb.from('cm_perfiles').insert({user_id:sesionActual.user.id, nombre:nombre.trim().slice(0,30), avatar, color, orden:perfiles.length}).select().maybeSingle();
      if(error){ _aviso(/premium/i.test(error.message||'') ? error.message : 'No se ha podido crear el perfil.', true); return; }
      perfiles.push(data);
      _perfilesPintarLista();
      _perfilesActualizarBotonUI();
      _aviso('Perfil creado.');
    }

    async function perfilRenombrarDesdeUI(id){
      const p = perfiles.find(x=>x.id===id); if(!p) return;
      const nombre = await _pedirTexto('Nuevo nombre', {titulo:'Renombrar perfil', valor:p.nombre});
      if(!nombre || !nombre.trim() || nombre.trim()===p.nombre) return;
      const { error } = await sb.from('cm_perfiles').update({nombre:nombre.trim().slice(0,30)}).eq('id', id).eq('user_id', sesionActual.user.id);
      if(error){ _aviso('No se ha podido renombrar.', true); return; }
      p.nombre = nombre.trim().slice(0,30);
      _perfilesPintarLista();
      _perfilesActualizarBotonUI();
    }

    async function perfilAvatarDesdeUI(id){
      const p = perfiles.find(x=>x.id===id); if(!p) return;
      const avatar = await _perfilElegirAvatarUI(p.avatar);
      if(!avatar || avatar===p.avatar) return;
      const { error } = await sb.from('cm_perfiles').update({avatar}).eq('id', id).eq('user_id', sesionActual.user.id);
      if(error){ _aviso('No se ha podido cambiar el avatar.', true); return; }
      p.avatar = avatar;
      _perfilesPintarLista();
      _perfilesActualizarBotonUI();
    }

    async function perfilBorrarDesdeUI(id){
      if(perfiles.length<=1) return;
      const p = perfiles.find(x=>x.id===id); if(!p) return;
      const ok = await _confirmar(`Se borrará el perfil «${p.nombre}» y toda su lista, valoraciones y progreso. Esto no se puede deshacer.`, {titulo:'Eliminar perfil', aceptar:'Eliminar', peligro:true});
      if(!ok) return;
      const { error } = await sb.from('cm_perfiles').delete().eq('id', id).eq('user_id', sesionActual.user.id);
      if(error){ _aviso('No se ha podido eliminar.', true); return; }
      perfiles = perfiles.filter(x=>x.id!==id);
      if(perfilActivo===id){
        try{ const k = _perfilClaveRecordada(); if(k) localStorage.removeItem(k); }catch(e){}
        location.reload();
        return;
      }
      _perfilesPintarLista();
    }

    // Selector de avatar: 3 categorías de emoji, se usa tanto al crear como al cambiar uno existente
    async function _perfilElegirAvatarUI(actual){
      let elegido = actual || null;
      const cont = _fEl('div', {class:'perfil-avatar-picker'});
      const pintar = () => {
        cont.innerHTML = '';
        Object.entries(PERFIL_AVATARES).forEach(([cat, emojis]) => {
          cont.append(_fEl('div', {class:'section-label', style:'margin-top:10px'}, cat));
          const fila = _fEl('div', {class:'perfil-avatar-fila'});
          emojis.forEach(em => {
            fila.append(_fEl('button', {type:'button', class:'perfil-avatar-opcion'+(em===elegido?' activo':''), onclick:()=>{ elegido = em; pintar(); }},
              _fEl('img', {src:_perfilAvatarImg(em), alt:''})));
          });
          cont.append(fila);
        });
      };
      pintar();
      return await _dialogo({
        titulo: 'Elige un avatar',
        campo: cont,
        botones: [{texto:'Cancelar', valor:null, cancelar:true}, {texto:'Elegir', valor:()=>elegido, principal:true}],
      });
    }

    // ── «A los dos os encantará»: compara tu predicción con la de otro perfil ─
    function _perfilesPintarSelectPareja(){
      const sel = document.getElementById('perfiles-pareja-select'); if(!sel) return;
      const otros = perfiles.filter(p=>p.id!==perfilActivo);
      sel.innerHTML = otros.map(p=>`<option value="${p.id}">${p.avatar} ${_escHtml(p.nombre)}</option>`).join('');
      if(otros.length) perfilesPintarPareja();
    }
    async function perfilesPintarPareja(){
      const sel = document.getElementById('perfiles-pareja-select'), cont = document.getElementById('perfiles-pareja-resultado');
      if(!sel || !cont || !sel.value) return;
      cont.innerHTML = '<span style="color:var(--k-767973);font-size:13px">Calculando...</span>';
      try{
        const r = await construirPrediccionPareja(sel.value);
        if(!r || r.insuficiente){ cont.innerHTML = '<p style="color:var(--k-6b6e68);font-size:13px">Hacen falta más valoraciones en los dos perfiles para calcularlo (al menos 8 en cada uno).</p>'; return; }
        if(r.vacio || !r.items.length){ cont.innerHTML = '<p style="color:var(--k-6b6e68);font-size:13px">No hay nada en tu lista de pendientes que ese perfil no haya visto ya.</p>'; return; }
        cont.innerHTML = r.items.map(it => `
          <div class="ml-fila">
            ${it.poster_path ? `<img src="https://image.tmdb.org/t/p/w154${it.poster_path}" alt="" loading="lazy">` : ''}
            <div class="ml-info">
              <span class="ml-titulo" style="cursor:default">${_escHtml(it.titulo)}</span>
              <div class="ml-meta">Le pondrías un ${_notaFmt(it.notaA)} · le pondría un ${_notaFmt(it.notaB)}</div>
            </div>
          </div>`).join('');
      }catch(e){ cont.innerHTML = '<p style="color:#b3261e;font-size:13px">No se ha podido calcular ahora mismo.</p>'; }
    }
