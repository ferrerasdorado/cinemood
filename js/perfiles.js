// CineMood · Perfiles dentro de una misma cuenta (como Netflix)
// Cada perfil tiene su propia lista, valoraciones, visto/pendiente y progreso (tabla cm_perfiles,
// columna perfil_id en mi_biblioteca y mi_progreso). Hasta 6 perfiles por cuenta.
// Avatar: un cuadrado redondeado de color con una carita (varias expresiones, no siempre la misma),
// dibujado en SVG propio — nada de imágenes externas que descargar ni licenciar.
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    const PERFIL_COLORES = ['#E63946','#1D3557','#2A9D8F','#E9C46A','#9B5DE5','#F4A261','#06D6A0','#EF476F','#457B9D','#F72585'];
    // Varias expresiones para que los perfiles no se vean todos iguales; «avatar» guarda esta clave
    const PERFIL_CARAS = ['sonrisa','guino','risa','guay','sorpresa','tranqui'];
    const PERFIL_COMBOS = PERFIL_COLORES.map((color,i) => ({color, cara: PERFIL_CARAS[i % PERFIL_CARAS.length]}));
    const PERFIL_MAX = 6;

    function _perfilCaraSvg(cara){
      const partes = {
        sonrisa:  '<circle cx="34" cy="42" r="7.5"/><circle cx="66" cy="42" r="7.5"/><path d="M30 60 Q50 80 70 60" stroke-width="8" stroke-linecap="round" fill="none"/>',
        guino:    '<path d="M26 42 L42 42" stroke-width="7" stroke-linecap="round"/><circle cx="66" cy="42" r="7.5"/><path d="M30 60 Q50 80 70 60" stroke-width="8" stroke-linecap="round" fill="none"/>',
        risa:     '<circle cx="34" cy="40" r="6.5"/><circle cx="66" cy="40" r="6.5"/><path d="M32 58 Q50 92 68 58 Z"/>',
        guay:     '<rect x="22" y="36" width="56" height="13" rx="6.5"/><path d="M36 62 Q50 72 64 62" stroke-width="7" stroke-linecap="round" fill="none"/>',
        sorpresa: '<circle cx="34" cy="40" r="9"/><circle cx="66" cy="40" r="9"/><circle cx="50" cy="67" r="9"/>',
        tranqui:  '<path d="M26 42 Q34 32 42 42" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M58 42 Q66 32 74 42" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M34 60 Q50 74 66 60" stroke-width="7" stroke-linecap="round" fill="none"/>',
      };
      return `<svg viewBox="0 0 100 100" aria-hidden="true">${partes[cara] || partes.sonrisa}</svg>`;
    }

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
        try{ localStorage.setItem(_lsCuenta('perfiles'), JSON.stringify(perfiles)); }catch(e){}   // para abrir sin conexión
      }catch(e){
        let g = null; try{ g = JSON.parse(localStorage.getItem(_lsCuenta('perfiles'))||'null'); }catch(_){}
        perfiles = Array.isArray(g) ? g : [];
      }
      perfilesListo = true;
      _perfilElegirInicial();
      _perfilesActualizarBotonUI();
    }

    // Arranque rápido: los perfiles guardados en este aparato (los guarda perfilesCargar). false si no hay.
    function perfilesDesdeGuardado(){
      if(!sesionActual) return false;
      let g = null; try{ g = JSON.parse(localStorage.getItem(_lsCuenta('perfiles'))||'null'); }catch(_){}
      if(!Array.isArray(g) || !g.length) return false;
      perfiles = g; perfilesListo = true;
      _perfilElegirInicial();
      _perfilesActualizarBotonUI();
      return true;
    }
    // Por detrás, tras el arranque rápido: si los perfiles han cambiado se guardan; si el que estás usando
    // ya no existe (o ahora hay que elegir uno), se recarga para empezar con el bueno.
    async function perfilesRefrescar(){
      if(!sesionActual) return;
      try{
        const { data, error } = await sb.from('cm_perfiles').select('*').eq('user_id', sesionActual.user.id)
          .order('orden', {ascending:true}).order('creado_en', {ascending:true});
        if(error || !Array.isArray(data)) return;
        const huella = l => JSON.stringify(l.map(p => [p.id, p.nombre, p.color, p.avatar]));
        if(huella(data) === huella(perfiles)) return;
        try{ localStorage.setItem(_lsCuenta('perfiles'), JSON.stringify(data)); }catch(e){}
        const sigue = perfilActivo ? data.some(p => p.id === perfilActivo) : !data.length;
        if(!sigue || (!perfilActivo && data.length)){ location.reload(); return; }
        perfiles = data;
        _perfilesActualizarBotonUI();
      }catch(e){}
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
          <span class="selector-perfil-avatar" style="background:${p.color}">${_perfilCaraSvg(p.avatar)}</span>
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
      sub.textContent = (perfiles.length>1 && actual) ? `${actual.nombre} · ${perfiles.length} perfiles` : 'Cada uno con su lista y sus gustos';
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
          <span class="selector-perfil-avatar selector-perfil-avatar-sm" style="background:${p.color}">${_perfilCaraSvg(p.avatar)}</span>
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
      if(btnA) btnA.textContent = '+ Añadir perfil';
      const zona = document.getElementById('perfiles-pareja-zona');
      if(zona){ zona.style.display = perfiles.length>1 ? '' : 'none'; if(perfiles.length>1) _perfilesPintarSelectPareja(); }
    }

    async function perfilAnadirDesdeUI(){
      if(perfiles.length>=PERFIL_MAX){ _aviso(`Ya tienes el máximo de ${PERFIL_MAX} perfiles.`, true); return; }
      const nombre = await _pedirTexto('Nombre del nuevo perfil', {titulo:'Nuevo perfil', placeholder:'p. ej. Marcos'});
      if(!nombre || !nombre.trim()) return;
      const combo = await _perfilElegirAvatarUI(PERFIL_COMBOS[perfiles.length % PERFIL_COMBOS.length]);
      if(!combo) return;
      const { data, error } = await sb.from('cm_perfiles').insert({user_id:sesionActual.user.id, nombre:nombre.trim().slice(0,30), color:combo.color, avatar:combo.cara, orden:perfiles.length}).select().maybeSingle();
      if(error){ _aviso('No se ha podido crear el perfil.', true); return; }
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
      const combo = await _perfilElegirAvatarUI({color:p.color, cara:p.avatar});
      if(!combo || (combo.color===p.color && combo.cara===p.avatar)) return;
      const { error } = await sb.from('cm_perfiles').update({color:combo.color, avatar:combo.cara}).eq('id', id).eq('user_id', sesionActual.user.id);
      if(error){ _aviso('No se ha podido cambiar el avatar.', true); return; }
      p.color = combo.color; p.avatar = combo.cara;
      _perfilesPintarLista();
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

    // Selector de avatar: color + expresión, en un único cuadrado por combinación (igual que el selector grande)
    async function _perfilElegirAvatarUI(actual){
      let elegido = actual || PERFIL_COMBOS[0];
      const cont = _fEl('div', {class:'perfil-avatar-picker'});
      const pintar = () => {
        cont.innerHTML = '';
        PERFIL_COMBOS.forEach(combo => {
          const activo = combo.color===elegido.color && combo.cara===elegido.cara;
          const btn = _fEl('button', {type:'button', class:'perfil-avatar-opcion'+(activo?' activo':''), style:`background:${combo.color}`, onclick:()=>{ elegido = combo; pintar(); }});
          btn.innerHTML = _perfilCaraSvg(combo.cara);
          cont.append(btn);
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
      sel.innerHTML = otros.map(p=>`<option value="${p.id}">${_escHtml(p.nombre)}</option>`).join('');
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
