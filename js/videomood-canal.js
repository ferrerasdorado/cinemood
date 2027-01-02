// CineMood · Canal VideoMood: una parrilla por horas igual para todos. La tele calcula lo mismo con la misma
// semilla (android-tv datos/VideoMood.kt, emisionDe): mismos vídeos, mismo orden y mismos minutos.
// (Parte de index.html; se carga después de js/videomood-jukebox.js y comparte su ámbito.)

    const _vmTZ = new Intl.DateTimeFormat('en-GB', {timeZone:'Europe/Madrid', weekday:'short', hour:'numeric', hourCycle:'h23', year:'numeric', month:'numeric', day:'numeric'});
    function _vmMadrid(ms){ const o = {}; _vmTZ.formatToParts(new Date(ms)).forEach(p=>{ o[p.type] = p.value; }); return {wd:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(o.weekday), h:(+o.hour)%24, y:+o.year, m:+o.month, d:+o.day}; }
    function _vmM32(a){ return ()=>{ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    const _vmSegC = x=>x.set ? String(x.dur||'').split(':').reduce((a,v)=>a*60+(+v||0), 0) : (x.s>0 ? x.s : 240);
    const _vmDoy = ms=>{ const f = new Date(ms); return Math.round((Date.UTC(f.getUTCFullYear(), f.getUTCMonth(), f.getUTCDate()) - Date.UTC(f.getUTCFullYear(), 0, 1))/864e5) + 1; };
    const _vmHora = ()=>Math.floor(Date.now()/36e5);
    const _vmHH = h=>String(_vmMadrid(h*36e5).h).padStart(2, '0')+':00';

    /** Lo que se emite en la hora absoluta [hora] (horas desde 1970) */
    function _vmEmision(D, hora){
      const K = D.canal; if(!K || !K.r || K.r.length!==7) return [];
      const z = _vmMadrid(hora*36e5), k = K.r[z.wd][z.h], pr = K.p[k]; let cand;
      const enRango = x=>{ const s = _vmSegC(x); return s>=90 && s<=900; };
      if(pr.sets) cand = D.S.filter(x=>{ const s = _vmSegC(x); return s>=60 && s<=3600; });
      else if(pr.n1){
        const hoy = _vmDoy(Date.UTC(z.y, z.m-1, z.d)), vistos = new Set();
        cand = D.n1F.filter(([dia])=>{ const x = Math.abs(_vmDoy(_vmD0 + dia*864e5) - hoy); return Math.min(x, 365 - x) <= 3; })
          .map(([, ci])=>vistos.has(ci) ? null : (vistos.add(ci), D.C[ci])).filter(x=>x && enRango(x));
      }
      else if('lista' in pr) cand = (D.listasF[pr.lista]||[]).map(i=>D.C[i]).filter(x=>x && enRango(x));
      else cand = D.C.filter(c=>enRango(c) && (!pr.m || c.m & pr.m) && (!pr.e || c.e & pr.e) && (!pr.d || ((c.y||0)>=pr.d[0] && (c.y||0)<=pr.d[1])) && (!pr.l || c.l===pr.l) && (c.p||0) >= (pr.p||0));
      cand = cand.slice();
      const r = _vmM32(Math.imul(hora|0, 0x9E3779B1|0) ^ Math.imul(k+1, 40503));
      for(let i = cand.length-1; i>0; i--){ const j = Math.floor(r()*(i+1)); const t = cand[i]; cand[i] = cand[j]; cand[j] = t; }
      const out = []; let t = 0;
      for(const x of cand){ const s = _vmSegC(x); if(t + s <= 3600){ out.push({x, ini:hora*36e5 + t*1000, fin:hora*36e5 + (t+s)*1000, prog:pr.t, hora}); t += s; } if(t >= 3540) break; }
      return out;
    }
    function _vmCanalDesde(D, horas){ const a = Date.now(), h = _vmHora(), l = []; for(let i = 0; i<horas; i++) l.push(..._vmEmision(D, h+i)); const k = l.findIndex(e=>e.fin>a); return l.slice(Math.max(0, k)); }

    function _vmCanalFila(D){
      const el = document.getElementById('vm-canal'); if(!el || !D.canal) return;
      const ahora = _vmCanalDesde(D, 1)[0], h = _vmHora(), prox = [];
      for(let i = 1; i<=10; i++){ const l = _vmEmision(D, h+i); if(l.length) prox.push(l); }
      _vmGrupos.canalH = prox;
      el.innerHTML = `<div class="desc-fila">${auFilaCab('Canal')}<div class="desc-scroll vm-scroll">
        ${ahora ? `<button type="button" class="vm-deca vm-lst vm-canal-ya" onclick="vmCanal()"><span class="vm-img">${_vmImg(ahora.x.id)}<i class="vm-envivo">● EN DIRECTO</i></span><b>${_escHtml(ahora.prog)}</b><small>${_escHtml(ahora.x.set ? ahora.x.a : ahora.x.a||'')} · hasta las ${_vmHH(ahora.hora+1)}</small></button>` : ''}
        ${prox.map((l,i)=>`<button type="button" class="vm-deca vm-lst" onclick="vmCanalHora(${i})"><span class="vm-img">${_vmImg(l[0].x.id)}</span><b>${_escHtml(l[0].prog)}</b><small>${_vmHH(l[0].hora)} · ${l.length} vídeos</small></button>`).join('')}
      </div></div>`;
    }
    function vmCanalHora(i){ const l = (_vmGrupos.canalH||[])[i]; if(l) vmPoner(l.map(e=>e.x), 0, l[0].prog); }

    /** Pone el canal: lo que se emite ahora, por donde va */
    async function vmCanal(){
      const D = await vmDatos(), e = _vmCanalDesde(D, 8); if(!e.length) return;
      const d = Math.round((Date.now() - e[0].ini)/1000);
      vmPoner(e.map(z=>z.x), 0, e[0].prog);
      VM.canal = e; VM.desde = d>5 ? d : 0; VM._modo = 'manual'; _vmTocar();
    }

    { const poner0 = vmPoner; vmPoner = function(l, i, t){ VM.canal = null; VM.desde = 0; return poner0(l, i, t); }; }
    { const tocar0 = _vmTocar;
      _vmTocar = function(){
        const e = VM.canal && VM.canal[VM.i];
        if(e) VM.t = e.prog;
        tocar0();
        if(!e) return;
        const despues = VM.canal.find(z=>z.hora>e.hora);
        document.getElementById('vmv-t').textContent = 'Canal · '+e.prog;
        document.getElementById('vmv-n').textContent = `En directo hasta las ${_vmHH(e.hora+1)}${despues ? ' · después: '+despues.prog : ''}`;
      }; }
    { const sig0 = vmSiguiente;
      vmSiguiente = async function(){
        const e = VM.canal; if(!e) return sig0();
        const sig = VM.i + 1;
        if(sig >= e.length){ const D = await vmDatos(), n = _vmCanalDesde(D, 8).filter(z=>z.ini > e[VM.i].ini); if(!n.length){ VM.canal = null; return sig0(); }
          VM.canal = [e[VM.i], ...n]; VM.cola = VM.canal.map(z=>z.x); VM.i = 0; return vmSiguiente(); }
        if(e[sig].hora===e[VM.i].hora){ VM.i = sig; return _vmTocar(); }
        // cambia la hora: se entra en lo que se emite ya
        const a = Date.now(); let j = sig; e.forEach((z,k)=>{ if(z.ini<=a && k>j) j = k; });
        const d = Math.round((a - e[j].ini)/1000), s = _vmSegC(e[j].x);
        VM.i = j; VM.desde = d>20 && d<s-30 ? d : 0; _vmTocar();
      }; }
    { const inicio0 = _vmJukeboxInicio; _vmJukeboxInicio = function(D){ inicio0(D); _vmCanalFila(D); clearInterval(window._vmCanalT); window._vmCanalT = setInterval(()=>{ if(document.getElementById('vm-canal')) _vmCanalFila(D); }, 60000); }; }

    // ── Vídeos rotos: si YouTube dice que no se puede poner (100 retirado o privado; 101/150 sin permiso para insertarlo),
    //    se apunta en la cuenta con el código. Lo decide js/videomood-control.js: los errores pasajeros (5, 153, sin
    //    respuesta) nunca se apuntan. Al regenerar el catálogo solo se quita lo que han visto fallar al menos dos
    //    personas en días distintos (docs/videomood-recuperacion.md): un aviso aislado de un aparato no quita nada a nadie ──
    async function _vmReportarRoto(id, cod){
      if(!id || ![100, 101, 150].includes(+cod) || typeof sb==='undefined' || !sesionActual?.user || !perfilActivo) return;
      if(/^(localhost|127\.|\[::1\])|\.(localhost|test)$/.test(location.hostname)) return;   // en pruebas locales YouTube da 150 a casi todo
      const dia = Math.floor(Date.now()/864e5), k = id+'@'+dia, hechos = auLeer('vrotosube', []);
      if(hechos.includes(k)) return; auGuardar('vrotosube', [...hechos, k].slice(-500));
      try{ await sb.from('mi_audio').upsert({user_id:sesionActual.user.id, perfil:String(perfilActivo), clave:`vroto:${id}:${dia}`, valor:{id, c:+cod}, borrado:false, t:Date.now()}, {onConflict:'user_id,perfil,clave'}); }catch(e){}
    }
