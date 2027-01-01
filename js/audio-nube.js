// CineMood · RadioMood y PodcastMood en tu cuenta (tabla mi_audio, supabase/audio.sql): por dónde vas, episodios guardados,
// cola, canciones y gustos, iguales en todos tus aparatos. La mezcla está en js/audio-fusion.js.
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    const _AN_K = {prog:1, gpod:1, guardados:0, canciones:0, cola:0, vfav:0};   // 1 = cambia sin parar mientras escuchas
    const _an = {t:0, para:0, va:null, no:false, ult:0, aplica:false};
    const _anCan = x=>('canciones:'+(x.a||'')+'|'+(x.c||'')).toLowerCase().slice(0,280);
    function _anLocal(){
      const L = {}, P = auLeer('prog', null)||{}, oi = new Map(auLeer('oidos', []).map(x=>[String(x.id), x]));
      for(const id in P) if(id.length<280) L['prog:'+id] = {v:{...P[id], ...(oi.has(id) ? {i:oi.get(id)} : {})}, t:P[id].t||0};
      auLeer('guardados', []).forEach(x=>{ L['guardados:'+x.id] = {v:x, t:x.tg||0}; });
      auLeer('canciones', []).forEach(x=>{ L[_anCan(x)] = {v:x, t:x.t||0}; });
      auLeer('vfav', []).forEach(x=>{ if(x && x.id) L['vfav:'+x.id] = {v:{id:x.id, t:x.t||0}, t:x.t||0}; });
      const c = auLeer('cola', null), g = auLeer('gpod', null); if(c) L['cola:_'] = {v:c.slice(0,100), t:0}; if(g) L['gpod:_'] = {v:g, t:0};
      return L;
    }
    function _anAplicar(A){
      const ks = Object.keys(A); if(!ks.length) return false; _an.aplica = true;
      try{
        const de = p=>ks.filter(k=>k.startsWith(p+':')), pr = de('prog');
        if(pr.length){
          auProg(''); const nuevos = [];
          pr.forEach(k=>{ const id = k.slice(5), a = A[k]; if(AU.item && String(AU.item.id)===id && _auSonando()) return; if(!a){ delete AU.prog[id]; return; } const {i, ...v} = a.v; AU.prog[id] = v; if(i && i.id) nuevos.push(i); });
          auGuardar('prog', AU.prog);
          if(nuevos.length){ const v = new Map([...nuevos, ...auLeer('oidos', [])].map(x=>[String(x.id), x])); auGuardar('oidos', [...v.values()].sort((a,b)=>(AU.prog[b.id]?.t||0)-(AU.prog[a.id]?.t||0)).slice(0,60)); }
        }
        for(const [p, clave] of [['guardados', x=>'guardados:'+x.id], ['canciones', _anCan], ['vfav', x=>'vfav:'+x.id]]){
          const t = de(p); if(!t.length) continue;
          const l = auLeer(p, []).map(x=>{ const a = A[clave(x)]; return a===undefined ? x : a && a.v; }).filter(Boolean), ya = new Set(l.map(clave));
          auGuardar(p, [...t.filter(k=>A[k] && !ya.has(k)).sort((a,b)=>A[b].t-A[a].t).map(k=>A[k].v), ...l]);
        }
        if('cola:_' in A) auGuardar('cola', A['cola:_']?.v||[]); if(A['gpod:_']) auGuardar('gpod', A['gpod:_'].v);
      }finally{ _an.aplica = false; }
      return true;
    }
    function auSincronizar(){ return _an.va || (_an.va = _anVuelta().catch(()=>false).finally(()=>{ _an.va = null; })); }
    async function _anVuelta(){
      if(_an.no || !sesionActual?.user || !perfilActivo || navigator.onLine===false) return false;
      clearTimeout(_an.t); _an.para = 0; const uid = sesionActual.user.id, pf = String(perfilActivo), mismo = ()=>sesionActual?.user?.id===uid && String(perfilActivo)===pf;
      let S = auLeer('sinc', null); if(!S || S.uid!==uid) S = {uid, desde:'1970-01-01T00:00:00Z', base:{}};
      const R = [];
      for(let o=0;;o+=500){
        const {data, error} = await sb.from('mi_audio').select('clave,valor,borrado,t,actualizado').eq('user_id', uid).eq('perfil', pf).gte('actualizado', S.desde).order('actualizado').order('clave').range(o, o+499);
        if(error){ if(error.code==='42P01' || error.code==='PGRST205') _an.no = true; return false; }
        R.push(...data); if(data.length<500) break;
      }
      if(!mismo()) return false;
      // Si el móvil ha vaciado lo guardado, no es que lo hayas borrado tú: se recupera de la cuenta
      const vacio = Object.keys(S.base).some(k=>k.startsWith('prog:')) && localStorage.getItem(_lsPerfil('au:prog'))==null; if(vacio){ auGuardar('sinc', {uid, desde:'1970-01-01T00:00:00Z', base:{}}); return _anVuelta(); }
      const f = auFusionar(_anLocal(), S.base, R, Date.now()), cambio = _anAplicar(f.aplicar);
      for(let i=0;i<f.subir.length;i+=200){
        const {error} = await sb.from('mi_audio').upsert(f.subir.slice(i,i+200).map(x=>({user_id:uid, perfil:pf, ...x})), {onConflict:'user_id,perfil,clave'}); if(error){ _anPronto(60000); return cambio; }
      }
      if(!mismo()) return false;
      const ult = R.length ? new Date(new Date(R[R.length-1].actualizado).getTime()-10000).toISOString() : S.desde;
      auGuardar('sinc', {uid, desde:ult, base:f.base}); _an.ult = Date.now();
      if(cambio){ _auPintar(); amlPintar(); if(typeof _vmPintar==='function' && document.getElementById('p-video')?.classList.contains('activa')) _vmPintar(); if(document.getElementById('p-podcasts').classList.contains('activa')) _podPintarMios(); }
      return cambio;
    }
    // Se sube al poco de cambiar algo; mientras suena un episodio, cada 45 segundos
    function _anPronto(ms){ const p = Date.now()+ms; if(_an.para && _an.para<=p) return; _an.para = p; clearTimeout(_an.t); _an.t = setTimeout(()=>{ _an.para = 0; auSincronizar(); }, ms); }
    { const g0 = auGuardar, b0 = auBajar;
      window.auGuardar = auGuardar = function(k, v){ g0(k, v); if(k in _AN_K && !_an.aplica) _anPronto(_AN_K[k] && _auSonando() ? 45000 : 2500); };
      window.auBajar = auBajar = async function(){ const [a, b] = await Promise.all([b0(), auSincronizar()]); return a || b; }; }
    document.addEventListener('visibilitychange', ()=>{ if(document.hidden ? _an.para : AU.item || Date.now()-_an.ult>60000 && _an.ult) auSincronizar(); });
    window.addEventListener('online', ()=>_anPronto(1500));
