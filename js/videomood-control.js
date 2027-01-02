// CineMood · VideoMood: quién decide qué hacer cuando un vídeo de YouTube no arranca.
// Un único responsable para reintentar, probar otra publicación de la misma canción, avisar o pasar a la siguiente.
// No toca el DOM: el reproductor de js/videomood.js le pasa los eventos del iframe y él le dice qué hacer (io).
// También aquí, sin DOM: las penalizaciones por vídeo (con motivo y caducidad), la migración de la lista antigua
// «vrotos» y la búsqueda de otra publicación de la misma canción en el catálogo. Se prueba en pruebas/videomood-control.test.js.
// (Script clásico, antes de js/videomood.js; en Node se carga con require.)

    const VM_CFG = {
      arranque: 8000,    // espera de arranque en primer plano por intento
      reintentos: 1,     // reintentos del mismo vídeo (error 5 o corte)
      alternativas: 2,   // otras publicaciones de la misma canción
      esperaMax: 20000,  // espera activa máxima por canción
      pausa5: 1500,      // espera breve antes de recrear el reproductor
      fallosCola: 2      // canciones seguidas sin poder verse antes de parar la cola
    };
    const _VM_H = 36e5, _VM_D = 864e5;
    // Cuánto tiempo deja de salir un vídeo según el motivo (se dobla si vuelve a fallar igual, hasta 30 días)
    const VM_CADUCA = {'100': 24*_VM_H, '101': 6*_VM_H, '150': 6*_VM_H};
    const vmIdValido = id=>/^[A-Za-z0-9_-]{11}$/.test(String(id||''));

    // ══ EL CONTROL DE UNA CANCIÓN ════════════════════════════════════════
    // io: cargar(vid, intento, {start}), destruir(), reproducir(), avanzar(), alternativas(x) → [{id, t, dudosa}],
    //     penalizar(vid, motivo), limpiar(vid), reportar(vid, codigo), aviso(o|null), metrica(tipo, dato),
    //     ahora(), poner(f, ms), quitar(h), visible(), online()
    function vmCrearControl(io, cfg){
      cfg = Object.assign({}, VM_CFG, cfg||{});
      let nI = 0, nS = 0, S = null, A = null, fallosSeguidos = 0;

      // ── reloj de espera activa: solo corre cargando, en primer plano, con red y sin esperar un toque ──
      const activo = ()=>!!(S && A && !A.jugado && S.estado==='cargando' && !A.pausa && io.visible() && io.online());
      function parar(){
        if(S && S.tIni!=null){ const d = io.ahora() - S.tIni; S.espera += d; if(A) A.espera += d; S.tIni = null; }
        if(S && S.tm){ io.quitar(S.tm); S.tm = null; }
      }
      function reloj(){
        parar(); if(!activo()) return;
        const resta = Math.min(cfg.arranque - A.espera, cfg.esperaMax - S.espera);
        if(resta<=0) return sinArranque();
        S.tIni = io.ahora(); const s = S, a = A;
        S.tm = io.poner(()=>{ if(S===s && A===a){ S.tm = null; sinArranque(); } }, resta);
      }
      function limpiarTodo(){ parar(); if(S && S.tmP){ io.quitar(S.tmP); S.tmP = null; } }

      function resultado(r){ if(S && !S.res){ S.res = r; io.metrica('resultado', r); } }

      function intentar(vid, o){
        limpiarTodo();
        A = {id:++nI, vid, listo:false, jugado:false, pausa:false, espera:0, pos:0, st:null};
        S.estado = 'cargando';
        io.cargar(vid, A.id, o||{});
        reloj();
      }

      // ── una canción nueva: cancela todo lo anterior ──
      function seleccionar(x, modo, o){
        if(S){ limpiarTodo(); if(!S.res) resultado('cancelada'); }
        io.aviso(null);
        S = {n:++nS, x, modo:modo==='manual' ? 'manual' : 'auto', cands:[x.id], k:0, dudosas:[], alts:false, reint:{}, espera:0, tIni:null, tm:null, tmP:null, estado:'cargando', t0:io.ahora(), avanzado:false, res:null, motivo:''};
        io.metrica('seleccion', S.modo);
        intentar(x.id, o && o.start ? {start:o.start} : {});
        return S.n;
      }

      function siguienteCand(motivo){
        S.motivo = motivo;
        if(!S.alts){
          S.alts = true;
          let r = []; try{ r = io.alternativas(S.x) || []; }catch(e){}
          const ya = new Set(S.cands);
          r.filter(z=>z && !z.dudosa && !ya.has(z.id)).slice(0, cfg.alternativas).forEach(z=>S.cands.push(z.id));
          S.dudosas = r.filter(z=>z && z.dudosa && !ya.has(z.id)).slice(0, 3);
        }
        S.k++;
        if(S.k < S.cands.length && S.espera < cfg.esperaMax) return intentar(S.cands[S.k]);
        agotar(motivo);
      }

      function agotar(motivo){
        limpiarTodo(); io.destruir(); A = null;
        resultado('fallida'); fallosSeguidos++;
        const base = {motivo, id:S.x.id, x:S.x, dudosas:S.dudosas};
        if(S.modo==='manual'){ S.estado = 'agotado'; return io.aviso({...base, tipo:'agotado', acciones:['reintentar', 'youtube', 'siguiente']}); }
        if(fallosSeguidos >= cfg.fallosCola){ S.estado = 'detenido'; return io.aviso({...base, tipo:'detenido', acciones:['reintentar', 'siguiente']}); }
        S.estado = 'saltando'; io.metrica('salto', motivo); io.aviso({...base, tipo:'salto'});
        avanzar();
      }
      function avanzar(){ if(!S || S.avanzado) return; S.avanzado = true; io.avanzar(); }
      // Problema del reproductor o de la página (153, parámetros): parar la cadena sin culpar al vídeo
      function detener(cod){
        limpiarTodo(); S.estado = 'config'; resultado('fallida');
        io.aviso({tipo:'config', motivo:String(cod), id:S.x.id, x:S.x, acciones:['reintentar', 'youtube', 'siguiente']});
      }
      function gesto(){
        if(!S || !A || A.jugado || S.estado==='gesto') return;
        parar(); S.espera = Math.max(0, S.espera - A.espera); A.espera = 0;   // esperar a YouTube no era un fallo
        S.estado = 'gesto'; io.metrica('autoplay');
        io.aviso({tipo:'gesto', id:S.x.id, x:S.x, acciones:['tocar']});
      }
      function sinRed(){ if(!S || (A && A.jugado)) return; parar(); S.estado = 'sinred'; io.aviso({tipo:'sinred', id:S.x.id, x:S.x}); }
      // Pasó la espera sin sonar: si el reproductor está listo y parado, casi siempre es que el navegador no deja
      // arrancar solo (iPhone); si ni siquiera respondió, se prueba otra publicación
      function sinArranque(){
        parar();
        if(!S || !A) return;
        if(S.espera >= cfg.esperaMax) return agotar('tiempo');
        if(A.listo && (A.st==null || A.st===-1 || A.st===5)) return gesto();
        siguienteCand('tiempo');
      }

      function error(cod){
        io.metrica('error', cod);
        if(!io.online()) return sinRed();
        const vid = A.vid, otra = ()=>siguienteCand(String(cod));
        if(cod===2) return vmIdValido(vid) ? detener(2) : otra();
        if(cod===153) return detener(153);
        if(cod===100 || cod===101 || cod===150){ io.penalizar(vid, String(cod)); io.reportar(vid, cod); return otra(); }
        // 5, cortes y errores desconocidos: se recrea el reproductor una vez (por donde iba) y luego otra publicación
        if(!S.reint[vid] || S.reint[vid] < cfg.reintentos){
          S.reint[vid] = (S.reint[vid]||0) + 1; limpiarTodo(); S.estado = 'reintentando';
          const s = S, pos = A.pos; A = null; io.destruir();
          S.tmP = io.poner(()=>{ if(S===s){ S.tmP = null; intentar(vid, pos>5 ? {start:Math.floor(pos)} : {}); } }, cfg.pausa5);
          return;
        }
        otra();
      }

      function suena(){
        if(A.jugado){ A.pausa = false; return; }
        A.jugado = true; A.pausa = false; parar();
        fallosSeguidos = 0; io.limpiar(A.vid);
        const alt = A.vid!==S.x.id;
        resultado(alt ? 'alternativa' : 'original'); io.metrica('tiempo', io.ahora() - S.t0);
        S.estado = 'sonando';
        io.aviso(alt ? {tipo:'alternativa', id:A.vid, x:S.x} : null);
      }

      // ── eventos del reproductor: solo cuentan los del intento activo ──
      function evento(id, tipo, dato){
        if(!S || !A || id!==A.id) return false;
        if(tipo==='listo'){ A.listo = true; return true; }
        if(tipo==='pos'){ if(dato>0) A.pos = dato; return true; }
        if(tipo==='autoplay'){ gesto(); return true; }
        if(tipo==='error'){ if(S.estado==='cargando' || S.estado==='sonando' || S.estado==='gesto') error(+dato); return true; }
        if(tipo==='estado'){
          const st = +dato; A.st = st;
          if(st===1) suena();
          else if(st===2){ A.pausa = true; reloj(); }
          else if(st===0){ if(A.jugado && S.estado==='sonando'){ S.estado = 'fin'; avanzar(); } }
          return true;
        }
        return false;
      }

      return {
        seleccionar, evento,
        // «Toca para reproducir»: playVideo desde el toque y vuelve a correr la espera
        tocar(){ if(!S || !A || S.estado!=='gesto') return; S.estado = 'cargando'; io.aviso(null); io.reproducir(); reloj(); },
        // la persona pide seguir (Siguiente): la cola vuelve a poder saltar un fallo antes de pararse
        reanudar(){ fallosSeguidos = 0; },
        reintentar(){ if(!S) return; const x = S.x; fallosSeguidos = 0; S.res = S.res || 'reintento'; return seleccionar(x, 'manual'); },
        // el usuario elige otra publicación dudosa de la misma canción
        elegir(vid){ if(!S || !vid) return; limpiarTodo(); io.aviso(null); S.cands = [vid]; S.k = 0; S.espera = 0; S.alts = true; S.avanzado = false; S.res = null; intentar(vid); },
        cancelar(){ if(!S) return; limpiarTodo(); if(!S.res) resultado('cancelada'); io.destruir(); io.aviso(null); S = null; A = null; },
        visibilidad(){ reloj(); },
        red(on){
          if(!S) return;
          if(!on){ if(S.estado==='cargando') sinRed(); else reloj(); return; }
          if(S.estado==='sinred') io.aviso({tipo:'conred', id:S.x.id, x:S.x, acciones:['reintentar', 'siguiente']});
          reloj();
        },
        estado(){ return S ? {n:S.n, estado:S.estado, modo:S.modo, vid:A ? A.vid : null, intento:A ? A.id : 0, cands:[...S.cands], espera:S.espera, fallosSeguidos, avanzado:S.avanzado, res:S.res} : null; },
        intento(){ return A ? A.id : 0; }
      };
    }

    // ══ PENALIZACIONES POR VÍDEO (au:vpen, por perfil y aparato) ═════════
    // {v:1, ids:{id:{m:motivo, t:cuándo, c:caduca, n:veces}}}. Nunca se quita nada para todos desde aquí.
    const vmPenVacia = ()=>({v:1, ids:{}});
    function vmPenPoner(P, id, motivo, ahora){
      P = P && P.ids ? P : vmPenVacia();
      const ant = P.ids[id], n = ant && ant.m===motivo ? Math.min(6, (ant.n||0) + 1) : 0;
      const base = VM_CADUCA[motivo] || 6*_VM_H;
      P.ids[id] = {m:motivo, t:ahora, c:ahora + Math.min(30*_VM_D, base * 2**n), n};
      const ks = Object.keys(P.ids);
      if(ks.length > 3000) ks.sort((a,b)=>P.ids[a].c - P.ids[b].c).slice(0, ks.length - 3000).forEach(k=>{ delete P.ids[k]; });
      return P;
    }
    function vmPenQuitar(P, id){ if(P && P.ids && P.ids[id]) delete P.ids[id]; return P; }
    function vmPenActivos(P, ahora){ const s = new Set(); if(P && P.ids) for(const id in P.ids) if(P.ids[id].c > ahora) s.add(id); return s; }

    // ══ MIGRACIÓN DE «vrotos» (versión 1) ════════════════════════════════
    // Antes, cualquier error de YouTube (también los pasajeros: 5, 153…) metía el vídeo para siempre en au:vrotos.
    // Cada perfil guardado en el aparato: copia intacta en au:vrotos_copia1, y cada vídeo pasa a «pendiente» con una
    // caducidad escalonada de 0 a 6 días (vuelven poco a poco, sin consultar nada a YouTube). Idempotente y reversible.
    const _vmHash = s=>{ let h = 2166136261; for(let i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h>>>0; };
    function _vmPrefijos(ls, fin){ const r = []; for(let i=0;i<ls.length;i++){ const k = ls.key(i); if(k && k.startsWith('cm:p:') && k.endsWith(':au:'+fin)) r.push(k.slice(0, -fin.length)); } return r; }
    const _vmJ = (ls, k, d)=>{ try{ const v = JSON.parse(ls.getItem(k)); return v==null ? d : v; }catch(e){ return d; } };
    function vmMigrarRotos(ls, ahora){
      const hechos = [];
      for(const p of _vmPrefijos(ls, 'vrotos')){
        if(_vmJ(ls, p+'vmig', 0)) continue;
        const crudo = ls.getItem(p+'vrotos'), viejos = _vmJ(ls, p+'vrotos', []);
        if(ls.getItem(p+'vrotos_copia1')==null) ls.setItem(p+'vrotos_copia1', crudo==null ? '[]' : crudo);
        const P = _vmJ(ls, p+'vpen', null) || vmPenVacia(); if(!P.ids) P.ids = {};
        let n = 0;
        for(const id of new Set(Array.isArray(viejos) ? viejos : [])){
          if(typeof id!=='string' || P.ids[id]) continue;
          P.ids[id] = {m:'pendiente', t:ahora, c:ahora + (_vmHash(id) % 7) * _VM_D, n:0}; n++;
        }
        ls.setItem(p+'vpen', JSON.stringify(P)); ls.removeItem(p+'vrotos'); ls.setItem(p+'vmig', '1');
        hechos.push({perfil:p, vídeos:n});
      }
      return hechos;
    }
    // Vuelve a dejar la lista antigua tal como estaba (y la nueva versión la respeta mientras vmig sea «r»)
    function vmRestaurarRotos(ls){
      const hechos = [];
      for(const p of _vmPrefijos(ls, 'vrotos_copia1')){
        ls.setItem(p+'vrotos', ls.getItem(p+'vrotos_copia1'));
        const P = _vmJ(ls, p+'vpen', null);
        if(P && P.ids){ for(const id in P.ids) if(P.ids[id].m==='pendiente') delete P.ids[id]; ls.setItem(p+'vpen', JSON.stringify(P)); }
        ls.setItem(p+'vmig', '"r"'); hechos.push(p);
      }
      return hechos;
    }

    // ══ OTRA PUBLICACIÓN DE LA MISMA CANCIÓN ═════════════════════════════
    // Mismo artista, mismo título normalizado, sin directos, versiones, remezclas, karaoke, shorts ni cambios de
    // velocidad que el original no tenga. Duración parecida (o desconocida) = segura; muy distinta = dudosa (se ofrece).
    const _VM_MARCAS = /\b(live|en directo|en vivo|directo|concierto|concert|unplugged|acoustic|acustic[oa]|cover|versi[oó]n|version|remix|remezcla|mix|edit|karaoke|instrumental|sped up|speed up|slowed|nightcore|reverb|8d|shorts?|lyric[s]?|letra|tribute|tributo|medley|demo)\b/g;
    const _VM_RUIDO = /\((?:official|oficial|video|videoclip|v[ií]deo|music video|hd|hq|4k|remaster(?:ed)?|remasterizado|audio|clip|visualizer)[^)]*\)|\[(?:official|oficial|video|v[ií]deo|hd|hq|4k|remaster(?:ed)?|audio|mv)[^\]]*\]/gi;
    const vmPlanoT = s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    function vmNormTitulo(t){ return vmPlanoT(String(t||'').replace(_VM_RUIDO, ' ')).replace(/\b(official|oficial)\s+(music\s+)?(video|videoclip)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim(); }
    const _vmMarcas = t=>new Set((vmPlanoT(t).match(_VM_MARCAS)||[]).map(m=>m.replace(/^versi.n$/, 'version')));
    function vmAlternativas(x, lista, no){
      if(!x) return [];
      const nt = vmNormTitulo(x.t), mx = _vmMarcas(x.t), r = [];
      if(!nt) return r;
      for(const y of lista){
        if(!y || y.id===x.id || !vmIdValido(y.id) || (no && no.has(y.id))) continue;
        if(!!y.set !== !!x.set) continue;
        if(x.set){ if(y.a!==x.a || y.f!==x.f || y.y!==x.y || vmNormTitulo(y.t)!==nt) continue; r.push({id:y.id, t:y.t, p:y.p||0, dudosa:false}); continue; }   // misma sesión o actuación
        if(!(y.ai!=null && x.ai!=null ? y.ai===x.ai : y.a===x.a) || vmNormTitulo(y.t)!==nt) continue;
        if([..._vmMarcas(y.t)].some(m=>!mx.has(m))) continue;
        const sx = x.s||0, sy = y.s||0, dudosa = sx>0 && sy>0 && Math.abs(sx - sy) > Math.max(15, 0.12*Math.max(sx, sy));
        r.push({id:y.id, t:y.t, p:y.p||0, s:sy, dudosa});
      }
      return r.sort((a,b)=>(a.dudosa - b.dudosa) || (b.p - a.p) || ((b.s>0) - (a.s>0)));
    }

    // ══ MÉTRICAS LOCALES (sin IDs ni historial: solo recuentos) ══════════
    function vmMetricaSumar(M, tipo, dato){
      M = M && M.v===1 ? M : {v:1, sel:0, res:{}, errores:{}, autoplay:0, saltos:0, tiempos:[]};
      if(tipo==='seleccion') M.sel++;
      else if(tipo==='resultado') M.res[dato] = (M.res[dato]||0) + 1;
      else if(tipo==='error') M.errores[dato] = (M.errores[dato]||0) + 1;
      else if(tipo==='autoplay') M.autoplay++;
      else if(tipo==='salto') M.saltos++;
      else if(tipo==='tiempo'){ M.tiempos.push(Math.round(dato)); if(M.tiempos.length>300) M.tiempos.splice(0, M.tiempos.length-300); }
      return M;
    }
    function vmMetricaResumen(M){
      if(!M || M.v!==1) return null;
      const t = [...M.tiempos].sort((a,b)=>a-b), q = f=>t.length ? t[Math.min(t.length-1, Math.floor(f*(t.length-1) + .5))] : null;
      return {selecciones:M.sel, original:M.res.original||0, alternativa:M.res.alternativa||0, fallidas:M.res.fallida||0, canceladas:M.res.cancelada||0,
        hastaPlayingMediana:q(.5), hastaPlayingP95:q(.95), errores:M.errores, autoplayBloqueado:M.autoplay, saltosPorFallo:M.saltos};
    }

    if(typeof module!=='undefined' && module.exports) module.exports = {VM_CFG, VM_CADUCA, vmIdValido, vmCrearControl, vmPenPoner, vmPenQuitar, vmPenActivos, vmMigrarRotos, vmRestaurarRotos, vmNormTitulo, vmAlternativas, vmMetricaSumar, vmMetricaResumen};
