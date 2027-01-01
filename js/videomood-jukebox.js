// CineMood · VideoMood como máquina de discos: rótulo al empezar cada vídeo, «Más como esto», lo ya visto,
// los números 1 (tal día como hoy y lo que sonaba cuando naciste) y el modo fiesta (los móviles piden y votan).
// (Parte de index.html; se carga como script clásico después de js/videomood.js y comparte su ámbito.)

    // ── Lo ya visto: no repetir de un día para otro ──
    const _vmHoyN = ()=>Math.floor(Date.now()/864e5);
    function _vmVistos(){ const m = new Map(); auLeer('vvistos', []).forEach(s=>{ const [id, d] = String(s).split('@'); if(id && !m.has(id)) m.set(id, +d||0); }); return m; }
    function _vmVisto(id){ auGuardar('vvistos', [id+'@'+_vmHoyN(), ...auLeer('vvistos', []).filter(s=>!String(s).startsWith(id+'@'))].slice(0, 3000)); }
    { const mezclar0 = vmMezclar;
      vmMezclar = function(l, g){
        const v = _vmVistos(), h = _vmHoyN();
        if(!v.size) return mezclar0(l, g);
        const orig = new Map();
        const r = mezclar0(l.map(x=>{ const d = v.get(x.id); if(d===undefined || h-d>=14) return x; const y = {...x, p:(x.p||5) - (12 - (h-d)*0.6)}; orig.set(y, x); return y; }), g);
        return orig.size ? r.map(y=>orig.get(y) || y) : r;
      }; }

    // ── Números 1 (día = días desde el 1-1-1940; k: 0 España, 1 Reino Unido, 2 EE. UU.) ──
    const VM_PAISES = ['España', 'Reino Unido', 'EE. UU.'], _vmD0 = Date.UTC(1940, 0, 1);
    const _vmDiaDe = (y, m, d)=>Math.round((Date.UTC(y, m-1, d) - _vmD0)/864e5), _vmAnioDe = d=>new Date(_vmD0 + d*864e5).getUTCFullYear();
    const _vmAnios = D=>[...new Set(D.n1.map(z=>_vmAnioDe(z.d)))].sort((a,b)=>a-b);
    const _vmUnicos = l=>l.filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i);
    function _vmN1Semana(D, y, m, d){ const t = _vmDiaDe(y, m, d); return _vmUnicos([0,1,2].map(k=>{ let r = null; for(const z of D.n1){ if(z.d>t) break; if(z.k===k && t-z.d<21) r = z.x; } return r; }).filter(Boolean)); }
    function _vmN1Anio(D, y, k){ const a = _vmDiaDe(y, 1, 1), b = _vmDiaDe(y+1, 1, 1); return _vmUnicos(D.n1.filter(z=>z.d>=a && z.d<b && (k==null || k<0 || z.k===k)).map(z=>z.x)); }
    function _vmN1Hoy(D){ const h = new Date(), m = h.getMonth()+1, d = h.getDate(), f = m===2 && d===29; return _vmUnicos(_vmAnios(D).filter(y=>y<h.getFullYear()).flatMap(y=>_vmN1Semana(D, y, m, f ? 28 : d))).filter(_vmFiltroVale()); }

    function _vmJukeboxInicio(D){
      const el = document.getElementById('vm-n1');
      if(el && D.n1.length){
        const hoy = _vmN1Hoy(D), fecha = new Date().toLocaleDateString('es-ES', {day:'numeric', month:'long'}), A = _vmAnios(D), nac = auLeer('vnac', '');
        const yNac = nac ? +nac.slice(0, 4) : 0, porNac = yNac ? _vmN1Semana(D, yNac, +nac.slice(5, 7), +nac.slice(8, 10))[0] : null;
        const muestra = porNac || _vmN1Anio(D, 1985)[0];
        el.innerHTML = `<div class="desc-fila">${auFilaCab('Números 1')}<div class="desc-scroll vm-scroll">
          ${hoy.length ? `<button type="button" class="vm-deca vm-lst" onclick="vmLista('n:hoy')"><span class="vm-img">${_vmImg(hoy[hoy.length-1].id)}</span><b>Tal día como hoy</b><small>${fecha} · ${hoy.length} números 1</small></button>` : ''}
          <button type="button" class="vm-deca vm-lst" onclick="vmLista('n:${yNac || 'nac'}')"><span class="vm-img">${muestra ? _vmImg(muestra.id) : ''}</span><b>Lo que sonaba cuando naciste</b><small>${yNac ? 'La semana del '+new Date(nac+'T12:00').toLocaleDateString('es-ES', {day:'numeric', month:'long', year:'numeric'}) : A[0]+'–'+A[A.length-1]}</small></button>
        </div></div>`;
      }
      const ev = document.getElementById('vm-vistos');
      if(ev){ const v = _vmVistos(), l = [...v.keys()].slice(0, 30).map(id=>D.porId.get(id)).filter(Boolean); _vmFila(ev, 'Vistos hace poco', '', l, 'vistos'); }
    }

    let _vmN1 = {y:0, k:-1};
    async function _vmN1Lista(k){
      const D = await vmDatos(), v = k.slice(2), A = _vmAnios(D);
      const tit = document.getElementById('vml-tit'), modos = document.getElementById('vml-modos'), lista = document.getElementById('vml-lista');
      if(v==='hoy'){
        const l = _vmN1Hoy(D); tit.textContent = 'Tal día como hoy'; modos.innerHTML = '';
        lista.innerHTML = _vmTodos(l.length, 'n1', l.length===1 ? 'número 1' : 'números 1') + _vmRejilla(l, 'n1', 'Tal día como hoy');
        return;
      }
      const nac = auLeer('vnac', '');
      let y = /^\d{4}$/.test(v) ? +v : (_vmN1.y || (nac ? +nac.slice(0, 4) : 1985));
      y = Math.min(A[A.length-1], Math.max(A[0], y)); _vmN1.y = y;
      const paises = [0,1,2].filter(p=>_vmN1Anio(D, y, p).length); if(!paises.includes(_vmN1.k)) _vmN1.k = -1;
      const l = _vmN1Anio(D, y, _vmN1.k).filter(_vmFiltroVale()), dec = Math.floor(y/10)*10;
      const semana = nac && +nac.slice(0, 4)===y ? _vmN1Semana(D, y, +nac.slice(5, 7), +nac.slice(8, 10)) : [];
      const t = 'Números 1 de '+y+(_vmN1.k>=0 ? ' · '+VM_PAISES[_vmN1.k] : '');
      tit.textContent = 'Lo que sonaba cuando naciste';
      modos.innerHTML = `<label class="vm-nac">Tu cumpleaños <input type="date" min="${A[0]}-01-01" max="${A[A.length-1]}-12-31" value="${nac}" onchange="vmNacimiento(this.value)"></label>
        <div class="ar-aparece vm-chips">${[...new Set(A.map(a=>Math.floor(a/10)*10))].map(d=>`<button type="button" class="${d===dec ? 'on' : ''}" onclick="vmN1Anio(${A.find(a=>a>=d)})">${d>=2000 ? d : 'Años '+String(d).slice(2)}</button>`).join('')}</div>
        <div class="ar-aparece vm-chips vm-anos">${A.filter(a=>Math.floor(a/10)*10===dec).map(a=>`<button type="button" class="${a===y ? 'on' : ''}" onclick="vmN1Anio(${a})">${a}</button>`).join('')}</div>
        ${paises.length>1 ? `<div class="ar-aparece vm-chips"><button type="button" class="${_vmN1.k<0 ? 'on' : ''}" onclick="vmN1Pais(-1)">Todos</button>${paises.map(p=>`<button type="button" class="${_vmN1.k===p ? 'on' : ''}" onclick="vmN1Pais(${p})">${VM_PAISES[p]}</button>`).join('')}</div>` : ''}`;
      lista.innerHTML = (semana.length ? `<div id="vml-sem"></div>` : '') + `<div class="desc-fila">${auFilaCab(t)}${_vmTodos(l.length, 'n1', l.length===1 ? 'canción' : 'canciones')}${_vmRejilla(l, 'n1', t)}</div>`;
      if(semana.length) _vmFila('vml-sem', 'La semana que naciste', new Date(nac+'T12:00').toLocaleDateString('es-ES', {day:'numeric', month:'long', year:'numeric'}), semana, 'n1sem');
    }
    function vmN1Anio(y){ _vmN1.y = y; _vmN1Lista('n:'+y); }
    function vmN1Pais(k){ _vmN1.k = k; _vmN1Lista('n:'+_vmN1.y); }
    function vmNacimiento(f){ auGuardar('vnac', /^\d{4}-\d{2}-\d{2}$/.test(f) ? f : ''); if(f) _vmN1.y = +f.slice(0, 4); _vmN1Lista('n:'+(_vmN1.y || 'nac')); const c = document.getElementById('vm-n1'); if(c) vmDatos().then(D=>_vmJukeboxInicio(D)); }

    // ── «Más como esto»: la cola pasa a ser lo parecido a lo que suena ──
    async function vmMasComo(){
      const x = VM.cola[VM.i]; if(!x) return; const D = await vmDatos(), vale = _vmFiltroVale();
      const sinDatos = !(x.g || x.e || x.m), bits = n=>{ let c = 0; while(n){ c += n&1; n >>>= 1; } return c; }, porArt = new Map();
      const l = [...D.C, ...D.S].filter(y=>y.id!==x.id && vale(y)).map(y=>{
        let n = bits((y.g||0)&(x.g||0))*4 + bits((y.e||0)&(x.e||0))*2 + bits((y.m||0)&(x.m||0))*1.5 + (y.p||5)*0.3 + Math.random()*2;
        if(x.y && y.y) n += sinDatos ? Math.max(0, 14 - Math.abs(x.y-y.y)*1.5) : Math.max(0, 3 - Math.abs(x.y-y.y)/4); if(x.l && y.l===x.l) n += 1.5; if(y.a===x.a) n += 3;
        return [n, y]; }).sort((a,b)=>b[0]-a[0]).map(z=>z[1]).filter(y=>{ const k = porArt.get(y.a)||0; porArt.set(y.a, k+1); return k<4; }).slice(0, 300);
      VM.cola = [x, ...vmMezclar(l)]; VM.i = 0; VM.t = 'Más como '+_vmTit(x); _vmPintarCola(); if(typeof _aviso==='function') _aviso('Más como esto · '+(VM.cola.length-1)+' vídeos');
    }
    function _vmPintarCola(){
      document.getElementById('vmv-t').textContent = VM.t; document.getElementById('vmv-n').textContent = `${VM.i+1} / ${VM.cola.length}`;
      const pp = new Set(_vmFiesta.pedidas.map(z=>z.x.id));
      document.getElementById('vmv-cola').innerHTML = VM.cola.slice(VM.i+1, VM.i+41).map((y,k)=>`<button type="button" class="vmv-fila" data-p="${VM.i+1+k}"><span class="vm-img">${_vmImg(y.id)}${y.dur ? `<i>${_escHtml(y.dur)}</i>` : ''}</span><span><b>${_escHtml(_vmTit(y))}</b><small>${pp.has(y.id) ? '♫ '+_escHtml(_vmFiesta.pedidas.find(z=>z.x.id===y.id).quien)+' · ' : ''}${_escHtml(_vmSub(y))}</small></span></button>`).join('');
    }

    // ── Al empezar cada vídeo: rótulo tipo canal de música, lo marca como visto y avisa a los móviles ──
    { const tocar0 = _vmTocar;
      _vmTocar = function(){
        tocar0();
        const x = VM.cola[VM.i]; if(!x) return;
        _vmVisto(x.id);
        const bot = document.querySelector('#vmv-info .vmv-bot');
        if(bot && !bot.querySelector('.vm-mas')) bot.insertAdjacentHTML('beforeend', `<button type="button" class="au-ico vm-mas" aria-label="Más como esto" title="Más como esto" onclick="vmMasComo()">${_auIco('azar')}</button><button type="button" class="au-ico vm-fiesta-bt${_vmFiesta.sala ? ' on' : ''}" aria-label="Modo fiesta" title="Modo fiesta" onclick="vmFiesta()">♫</button>`);
        const pant = document.querySelector('#vm-ver .vmv-pant'); if(!pant) return;
        let r = document.getElementById('vmv-rot');
        if(!r){ r = document.createElement('div'); r.id = 'vmv-rot'; r.className = 'vmv-rot'; pant.appendChild(r); }
        const por = _vmFiesta.por.get(x.id);
        r.innerHTML = `<b>${_escHtml(x.set ? x.a : x.a || '')}</b><span>${_escHtml(x.set ? x.t : x.t)}</span><small>${_escHtml(por ? 'Pedida por '+por : [x.set ? x.f : '', x.y || '', VM.t].filter(Boolean).join(' · '))}</small>`;
        r.classList.remove('on'); clearTimeout(r._t); clearTimeout(r._t2);
        r._t = setTimeout(()=>r.classList.add('on'), 1200); r._t2 = setTimeout(()=>r.classList.remove('on'), 8700);
        if(_vmFiesta.sala){ _vmFiesta.pedidas = _vmFiesta.pedidas.filter(z=>z.x.id!==x.id); _vmPintarCola(); _vmFiestaEstado(); }
      }; }

    // ── Modo fiesta: un QR en el reproductor; los móviles (videofiesta.html) piden y votan ──
    const _vmFiesta = {sala:'', fr:null, pedidas:[], por:new Map(), orden:0};
    function vmFiesta(){
      const pant = document.querySelector('#vm-ver .vmv-pant'); if(!pant) return;
      if(_vmFiesta.sala){ _vmFiesta.sala = ''; _vmFiesta.fr && _vmFiesta.fr.remove(); _vmFiesta.fr = null; document.getElementById('vmv-qr')?.remove(); document.querySelector('.vm-fiesta-bt')?.classList.remove('on'); return; }
      _vmFiesta.sala = Array.from({length:4}, ()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random()*24)]).join('');
      const f = _vmFiesta.fr = document.createElement('iframe'); f.hidden = true; f.title = 'Modo fiesta';
      f.src = 'videofiesta.html?sala='+_vmFiesta.sala+'&host=1'; document.body.appendChild(f);
      const url = location.origin+'/videofiesta.html?s='+_vmFiesta.sala;
      pant.insertAdjacentHTML('beforeend', `<a id="vmv-qr" class="vmv-qr" href="${url}" target="_blank" rel="noopener"><span>${typeof fiestaQR==='function' ? fiestaQR(url) : ''}</span><small>Pide tu canción</small><b>${_vmFiesta.sala}</b></a>`);
      document.querySelector('.vm-fiesta-bt')?.classList.add('on');
    }
    window.addEventListener('message', async e=>{
      if(!_vmFiesta.fr || e.source!==_vmFiesta.fr.contentWindow || !e.data || !e.data.vfiesta) return;
      const o = e.data.vfiesta, D = await vmDatos();
      if(o.e==='hola' || o.e==='listo') return _vmFiestaEstado();
      if(o.e==='pide'){
        const x = D.porId.get(o.id); if(!x || VM.cola[VM.i]?.id===x.id) return;
        const ya = _vmFiesta.pedidas.find(z=>z.x.id===x.id);
        if(ya) ya.votos++; else { _vmFiesta.pedidas.push({x, quien:o.quien||'Alguien', votos:0, orden:_vmFiesta.orden++}); _vmFiesta.por.set(x.id, o.quien||'Alguien'); }
        _vmReordenar(); if(typeof _aviso==='function') _aviso('♫ '+(o.quien||'Alguien')+' ha pedido '+_vmTit(x));
      }
      if(o.e==='vota'){ const z = _vmFiesta.pedidas.find(z=>z.x.id===o.id); if(z){ z.votos++; _vmReordenar(); } }
    });
    const _vmOrdenadas = ()=>[..._vmFiesta.pedidas].sort((a,b)=>b.votos-a.votos || a.orden-b.orden);
    function _vmReordenar(){
      const p = _vmOrdenadas().map(z=>z.x), ids = new Set(p.map(x=>x.id));
      VM.cola = [...VM.cola.slice(0, VM.i+1), ...p, ...VM.cola.slice(VM.i+1).filter(x=>!ids.has(x.id))];
      _vmPintarCola(); _vmFiestaEstado();
    }
    function _vmFiestaEstado(){
      if(!_vmFiesta.fr) return;
      const jv = x=>({id:x.id, t:_vmTit(x), a:x.set ? x.t : x.a}), ids = new Set(_vmFiesta.pedidas.map(z=>z.x.id)), s = VM.cola[VM.i];
      const o = {s:s ? jv(s) : null, q:_vmOrdenadas().map(z=>({...jv(z.x), quien:z.quien, votos:z.votos})), d:VM.cola.slice(VM.i+1).filter(x=>!ids.has(x.id)).slice(0, 5).map(jv)};
      try{ _vmFiesta.fr.contentWindow.postMessage({vfEstado:o}, location.origin); }catch(e){}
    }
