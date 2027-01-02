// CineMood · «Seguir viendo» compartido entre aparatos
// (Se carga como script clásico: todo comparte el mismo ámbito global.)
//
// Por dónde vas en cada película o capítulo se guarda también en tu cuenta (tabla mi_progreso, supabase/progreso.sql):
// empiezas en la tele, sigues en el móvil en el mismo minuto, y al revés. Si la tabla aún no existe,
// el reproductor sigue funcionando como siempre, recordando solo en este aparato.

    let _progSinTabla = false, _progUltimaSubida = {};
    // Criterio único de «terminado» en toda la web (como el reproductor y la app de la tele): visto el 92 %
    const PROG_FIN = 0.92;
    function progresoTerminadoPor(pos, dur){ return dur > 30 && pos >= dur * PROG_FIN; }
    const _progClave = ctx => ctx.tipo==='tv' ? `tv-${ctx.tmdbId}-${ctx.season}-${ctx.episode}` : `movie-${ctx.tmdbId}`;
    const _progEsFaltaTabla = e => e && (e.code==='42P01' || e.code==='PGRST205' || /mi_progreso/.test(String(e.message||'')));

    // Se sube como mucho cada 30 s (y siempre al pausar o cerrar)
    async function progresoSubir(ctx, pos, dur, forzar){
      if(ctx && ctx.tipo==='directo') return;
      if(_progSinTabla || !sesionActual || !ctx || !(pos>5)) return;
      const k = _progClave(ctx), ahora = Date.now();
      if(!forzar && ahora - (_progUltimaSubida[k]||0) < 30000) return;
      _progUltimaSubida[k] = ahora;
      const p = (typeof peliculaActual!=='undefined' && peliculaActual && peliculaActual.id===ctx.tmdbId) ? peliculaActual : {};
      const {error} = await sb.from('mi_progreso').upsert({
        user_id: sesionActual.user.id, perfil_id: perfilActivo, clave: k, tmdb_id: ctx.tmdbId, tipo: ctx.tipo,
        temporada: ctx.tipo==='tv' ? ctx.season : null, episodio: ctx.tipo==='tv' ? ctx.episode : null,
        titulo: String(p.title||p.name||ctx.titulo||'').slice(0,300), poster: String(p.poster_path||'').slice(0,200), fondo: String(p.backdrop_path||'').slice(0,200),
        pos_seg: Math.floor(pos), dur_seg: isFinite(dur) ? Math.floor(dur) : 0, actualizado: new Date().toISOString()
      }, {onConflict:'perfil_id,clave'});
      if(_progEsFaltaTabla(error)) _progSinTabla = true;
    }

    // Terminado: fuera de «Seguir viendo» (en series, también los capítulos anteriores que quedaran a medias)
    async function progresoTerminado(ctx){
      if(ctx && ctx.tipo==='directo') return;
      if(_progSinTabla || !sesionActual || !ctx) return;
      let q = sb.from('mi_progreso').delete().eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).eq('tmdb_id', ctx.tmdbId).eq('tipo', ctx.tipo);
      if(ctx.tipo==='tv') q = q.or(`temporada.lt.${ctx.season},and(temporada.eq.${ctx.season},episodio.lte.${ctx.episode})`);
      const {error} = await q; if(_progEsFaltaTabla(error)) _progSinTabla = true;
      cargarSeguirViendo();
    }

    // Antes de reproducir: manda lo último que viste, sea en este aparato o en otro (espera como mucho 1,2 s).
    // Antes mandaba el punto más avanzado: si en el móvil volvías atrás para repetir una escena, la tele te devolvía al final.
    async function progresoTraerPos(ctx, claveLocal){
      if(ctx && ctx.tipo==='directo') return;
      if(_progSinTabla || !sesionActual) return;
      try{
        const r = await Promise.race([
          sb.from('mi_progreso').select('pos_seg,dur_seg,actualizado').eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).eq('clave', _progClave(ctx)).maybeSingle(),
          new Promise(res=>setTimeout(()=>res(null), 1200))]);
        if(!r) return;
        if(_progEsFaltaTabla(r.error)){ _progSinTabla = true; return; }
        if(!r.data || !(r.data.pos_seg>5)) return;
        const local = _progLocalLeer(claveLocal), tCuenta = Date.parse(r.data.actualizado||'') || 0;
        if(tCuenta > local.t && Math.abs(r.data.pos_seg - local.s) > 5) _progLocalGuardar(claveLocal, r.data.pos_seg, tCuenta);
      }catch(e){}
    }

    async function quitarSeguirViendo(clave, ev){
      if(ev) ev.stopPropagation();
      if(!sesionActual) return;
      await sb.from('mi_progreso').delete().eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).eq('clave', clave);
      cargarSeguirViendo();
    }

    // Fila «Seguir viendo» de Inicio: aquí solo se traen los datos; la fila (junto con tus series y el maratón) la pinta js/agrupado.js
    async function cargarSeguirViendo(){
      const listo = filas => { window._seguirViendo = filas; if(typeof _seguirPintar === 'function') _seguirPintar(); };
      if(!sesionActual || _progSinTabla){ listo([]); return; }
      const {data, error} = await sb.from('mi_progreso').select('*').eq('user_id', sesionActual.user.id).eq('perfil_id', perfilActivo).order('actualizado', {ascending:false}).limit(40);
      if(_progEsFaltaTabla(error)){ _progSinTabla = true; listo([]); return; }
      if(error || !data){ listo([]); return; }
      const vistos = new Set(), filas = data.filter(r=>{ const k = r.tipo+'-'+r.tmdb_id; if(vistos.has(k) || !(r.pos_seg>5) || progresoTerminadoPor(r.pos_seg, r.dur_seg)) return false; vistos.add(k); return true; }).slice(0,15);
      listo(filas);
    }
    // reanudar: abre la ficha y, en cuanto sabe por dónde vas, las fuentes de ese punto (al cerrarlas quedas en la ficha)
    async function abrirDesdeSeguirViendo(i, reanudar){
      const r = (window._seguirViendo||[])[i]; if(!r) return;
      try{
        const d = await _tmdbJson(`/${r.tipo}/${r.tmdb_id}&language=es-ES`);
        await abrirDetalle({...d, title: d.title||d.name, release_date: d.release_date||d.first_air_date, _tipo: r.tipo});
        if(reanudar) _reanudarCuandoLista(r.tmdb_id, r.tipo, r.tipo==='tv' && r.temporada ? {s:r.temporada, e:r.episodio} : null);
      }catch(e){ _aviso('No se pudo abrir. Revisa tu conexión.', true); }
    }
    // Espera (como mucho 6 s) a que la ficha tenga lo necesario y lanza «Ver»; si no llega, te quedas en la ficha
    function _reanudarCuandoLista(id, tipo, ep){
      const t0 = Date.now();
      const mirar = ()=>{
        const p = typeof peliculaActual!=='undefined' && peliculaActual;
        if(!p || String(p.id)!==String(id) || !document.getElementById('p-detalle')?.classList.contains('activa')) return;   // ya has ido a otro sitio
        const lista = tipo==='tv' ? (String(window.tvIdActual)===String(id) && window.temporadasSeriesActual && window._verTxt) : window._verTxt;
        if(lista){
          // un respiro para que el botón termine de saber el capítulo (vistos y progreso llegan casi a la vez)
          setTimeout(()=>{
            if(peliculaActual!==p || !document.getElementById('p-detalle')?.classList.contains('activa')) return;
            if(ep) abrirFuentesEpisodio(ep.s, ep.e); else verAhoraFicha();
          }, tipo==='tv' && !ep ? 450 : 0);
          return;
        }
        if(Date.now() - t0 < 6000) setTimeout(mirar, 120);
      };
      setTimeout(mirar, 150);
    }
