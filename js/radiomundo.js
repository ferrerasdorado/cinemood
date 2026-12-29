// CineMood · RadioMood «Mundo»: globo terráqueo con las emisoras de cada ciudad. Se gira con el dedo y suena donde se para.
// Dibujado en canvas, sin librerías. Costas: Natural Earth (dominio público). Emisoras: Radio Browser.
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    let _mundoP = null;
    function _mundoDatos(){
      return _mundoP || (_mundoP = fetch('datos/mundo.json').then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(j=>{
        const v = (la, lo)=>{ const a = la*Math.PI/180, b = lo*Math.PI/180; return [Math.cos(a)*Math.cos(b), Math.cos(a)*Math.sin(b), Math.sin(a)]; };
        const tierra = j.tierra.map(l=>{ const o = new Float32Array(l.length/2*3); for(let i=0;i<l.length;i+=2) o.set(v(l[i+1], l[i]), i/2*3); return o; });
        const n = j.puntos.length/3, P = new Float32Array(n*3), N = new Uint16Array(n), G = new Float32Array(n*2);
        for(let i=0;i<n;i++){ P.set(v(j.puntos[i*3], j.puntos[i*3+1]), i*3); G[i*2] = j.puntos[i*3]; G[i*2+1] = j.puntos[i*3+1]; N[i] = j.puntos[i*3+2]; }
        return {tierra, n, P, N, G};
      }).catch(e=>{ _mundoP = null; throw e; }));
    }
    // Dónde da el sol ahora mismo (aproximado: basta para pintar el día y la noche)
    function _solAhora(){
      const d = new Date(), dia = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0))/864e5;
      const la = -23.44*Math.cos(2*Math.PI/365*(dia+10))*Math.PI/180, lo = (12-(d.getUTCHours()+d.getUTCMinutes()/60))*15*Math.PI/180;
      return [Math.cos(la)*Math.cos(lo), Math.cos(la)*Math.sin(lo), Math.sin(la)];
    }

    // Colores del globo: el rojo de RadioMood; TVMood pasa los suyos (op.pal)
    const GLOBO_ROJO = {halo:['rgba(255,90,70,.34)','rgba(255,70,50,.10)','rgba(255,59,48,0)'], pts:['rgba(255,110,84,.82)','rgba(255,140,104,1)','rgba(150,140,190,.55)','rgba(190,170,235,.8)'], brillo:['rgba(255,80,50,.13)','rgba(150,120,255,.09)']};
    class Globo {
      constructor(cv, op){
        this.cv = cv; this.g = cv.getContext('2d'); this.op = op||{}; this.la = .62; this.lo = -.06; this.z = this.op.z||1; this.vx = this.vy = 0; this.raf = 0; this.vivo = false; this.fijo = -1; this.t = 0;
        this.sol = _solAhora(); this.quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
        this.ro = new ResizeObserver(()=>this.medir()); this.ro.observe(cv); this.medir();
        if(!this.op.auto) this.manos();
      }
      medir(){ const r = this.cv.getBoundingClientRect(), d = Math.min(this.lento ? 2 : 3, devicePixelRatio||1); if(!r.width) return; this.w = r.width; this.h = r.height; this.cv.width = Math.round(r.width*d); this.cv.height = Math.round(r.height*d); this.d = d; this.R0 = Math.min(this.w, this.h)*(this.op.r||.43); this.pedir(); }
      async empezar(){ if(this.vivo) return; this.vivo = true; this.D = await _mundoDatos(); this.sol = _solAhora(); this.medir(); this.pedir(); }
      parar(){ this.vivo = false; cancelAnimationFrame(this.raf); this.raf = 0; clearTimeout(this.pT); }
      pedir(){ if(!this.raf && this.vivo && this.D) this.raf = requestAnimationFrame(t=>this.paso(t)); }
      paso(t){
        this.raf = 0; if(!this.vivo) return; const real = t-(this.t||t), dt = Math.min(50, real); this.t = t; let sigue = false;
        // Si el móvil no llega a la fluidez buena, baja la nitidez en vez de ir a tirones
        if(!this.lento && this.d>2 && real>0 && real<200){ this.tar = real>25 ? (this.tar||0)+1 : Math.max(0, (this.tar||0)-1); if(this.tar>10){ this.lento = true; this.medir(); } }
        if(this.vuelo){
          const f = this.vuelo, k = Math.min(1, (t-(f.t0||(f.t0 = t)))/f.ms), e = k<.5 ? 4*k*k*k : 1-Math.pow(-2*k+2,3)/2;
          this.la = f.la0+(f.la1-f.la0)*e; this.lo = f.lo0+f.dl*e; this.z = f.z0+(f.z1-f.z0)*e - (f.arco||0)*Math.sin(Math.PI*e); sigue = true;
          if(k>=1){ this.vuelo = null; f.fin && f.fin(); }
        } else if(this.op.auto){ if(!this.quieto){ this.lo += dt*.00009; sigue = true; } }
        else if(!this.mano && (Math.abs(this.vx)>.00002 || Math.abs(this.vy)>.00002)){
          this.lo += this.vx*dt; this.la = Math.max(-1.45, Math.min(1.45, this.la+this.vy*dt)); const fr = Math.pow(.997, dt); this.vx *= fr; this.vy *= fr; sigue = true;
          if(Math.hypot(this.vx, this.vy)<.00012){ this.vx = this.vy = 0; this.posar(); }
        }
        this.pintar(); if(sigue) this.pedir();
      }
      pintar(){
        const {g, w, h, d, D, sol} = this, R = this.R0*this.z, cx = w/2, cy = h/2; g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,w,h);
        const sl = Math.sin(this.lo), cl = Math.cos(this.lo), sp = Math.sin(this.la), cp = Math.cos(this.la);
        const giro = (X,Y,Z)=>{ const a = cl*X+sl*Y; return [-sl*X+cl*Y, cp*Z-sp*a, sp*Z+cp*a]; };
        // halo y mar
        const PAL = this.op.pal || GLOBO_ROJO; let q = g.createRadialGradient(cx,cy,R*.96,cx,cy,R*1.16); q.addColorStop(0,PAL.halo[0]); q.addColorStop(.35,PAL.halo[1]); q.addColorStop(1,PAL.halo[2]);
        g.fillStyle = q; g.beginPath(); g.arc(cx,cy,R*1.16,0,7); g.fill();
        const s = giro(...sol), lx = cx+s[0]*R*.75, ly = cy-s[1]*R*.75;
        q = g.createRadialGradient(lx,ly,R*.05,lx,ly,R*1.9); const luz = s[2]>-.3; q.addColorStop(0, luz ? '#2a2c36' : '#15161c'); q.addColorStop(.5, '#14151b'); q.addColorStop(1,'#08080b');
        g.fillStyle = q; g.beginPath(); g.arc(cx,cy,R,0,7); g.fill();
        // tierra: lo que queda detrás se lleva al borde
        g.save(); g.beginPath(); g.arc(cx,cy,R,0,7); g.clip(); g.beginPath();
        for(const l of D.tierra){
          let ve = false; const n = l.length/3, xs = this._x||(this._x = new Float32Array(20000));
          for(let i=0;i<n;i++){ const X = l[i*3], Y = l[i*3+1], Z = l[i*3+2], a = cl*X+sl*Y, z = sp*Z+cp*a; let x = -sl*X+cl*Y, y = cp*Z-sp*a; if(z>0) ve = true; else { const m = Math.hypot(x,y)||1; x /= m; y /= m; } xs[i*2] = cx+x*R; xs[i*2+1] = cy-y*R; }
          if(!ve) continue; g.moveTo(xs[0], xs[1]); for(let i=1;i<n;i++) g.lineTo(xs[i*2], xs[i*2+1]); g.closePath();
        }
        q = g.createRadialGradient(lx,ly,R*.05,lx,ly,R*1.7); q.addColorStop(0, luz ? '#4b4e5c' : '#23252e'); q.addColorStop(.55,'#2a2c36'); q.addColorStop(1,'#17181f');
        g.fillStyle = q; g.fill(); g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = .7; g.stroke(); g.restore();
        // emisoras: encendidas de día, tenues de noche
        const c = [[],[],[],[]], r = Math.min(2.4, .75+this.z*.28);
        for(let i=0;i<D.n;i++){
          const X = D.P[i*3], Y = D.P[i*3+1], Z = D.P[i*3+2], a = cl*X+sl*Y, z = sp*Z+cp*a; if(z<.04) continue;
          const px = cx+(-sl*X+cl*Y)*R, py = cy-(cp*Z-sp*a)*R; if(px<-4||py<-4||px>w+4||py>h+4) continue;
          c[(X*sol[0]+Y*sol[1]+Z*sol[2]>0 ? 0 : 2)+(D.N[i]>9 ? 1 : 0)].push(px,py);
        }
        g.globalCompositeOperation = 'lighter';
        [[PAL.pts[0],r],[PAL.pts[1],r*1.7],[PAL.pts[2],r],[PAL.pts[3],r*1.6]].forEach(([f,t],k)=>{ g.fillStyle = f; g.beginPath(); const l = c[k]; for(let i=0;i<l.length;i+=2){ g.moveTo(l[i]+t,l[i+1]); g.arc(l[i],l[i+1],t,0,6.3); } g.fill(); if(k%2){ g.fillStyle = k===1 ? PAL.brillo[0] : PAL.brillo[1]; g.beginPath(); for(let i=0;i<l.length;i+=2){ g.moveTo(l[i]+t*3.6,l[i+1]); g.arc(l[i],l[i+1],t*3.6,0,6.3); } g.fill(); } });
        g.globalCompositeOperation = 'source-over';
        if(this.fijo>=0){ const i = this.fijo, p = giro(D.P[i*3],D.P[i*3+1],D.P[i*3+2]); if(p[2]>0){ g.fillStyle = '#fff'; g.beginPath(); g.arc(cx+p[0]*R, cy-p[1]*R, 4.5, 0, 7); g.fill(); } }
      }
      manos(){
        const cv = this.cv, ps = new Map(); let ult = 0, dist = 0;
        cv.addEventListener('pointerdown', e=>{ try{ cv.setPointerCapture(e.pointerId); }catch(x){} ps.set(e.pointerId, [e.clientX,e.clientY]); this.mano = true; this.vuelo = null; this.vx = this.vy = 0; ult = e.timeStamp; dist = 0; clearTimeout(this.pT); this.op.alTocar && this.op.alTocar(); });
        cv.addEventListener('pointermove', e=>{
          const p = ps.get(e.pointerId); if(!p) return; const dx = e.clientX-p[0], dy = e.clientY-p[1];
          if(ps.size===2){ const o = [...ps.entries()].find(x=>x[0]!==e.pointerId)[1], a = Math.hypot(p[0]-o[0],p[1]-o[1]), b = Math.hypot(e.clientX-o[0],e.clientY-o[1]); if(a>0) this.zoom(b/a); }
          else { const R = this.R0*this.z, dl = -dx/R/Math.max(.35, Math.cos(this.la)), df = dy/R, dt = Math.max(1, e.timeStamp-ult); this.lo += dl; this.la = Math.max(-1.45, Math.min(1.45, this.la+df)); this.vx = this.vx*.6+dl/dt*.4; this.vy = this.vy*.6+df/dt*.4; dist += Math.abs(dx)+Math.abs(dy); }
          ps.set(e.pointerId, [e.clientX,e.clientY]); ult = e.timeStamp; if(dist>6) this.fijo = -1; this.pedir();
        });
        const fin = e=>{
          if(!ps.delete(e.pointerId) || ps.size) return; this.mano = false; const tope = .0045/this.z, vel = Math.hypot(this.vx, this.vy); if(vel>tope){ this.vx *= tope/vel; this.vy *= tope/vel; }
          if(dist<7 && e.type==='pointerup'){ const r = cv.getBoundingClientRect(); this.tocar(e.clientX-r.left, e.clientY-r.top); return; }
          if(e.timeStamp-ult>90) this.vx = this.vy = 0; if(Math.hypot(this.vx,this.vy)<.00012) this.posar(); else this.pedir();
        };
        cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
        cv.addEventListener('wheel', e=>{ e.preventDefault(); this.zoom(Math.exp(-e.deltaY*.0016)); clearTimeout(this.pT); this.pT = setTimeout(()=>this.posar(), 500); }, {passive:false});
        cv.addEventListener('keydown', e=>{ const m = {ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]}[e.key]; if(m){ e.preventDefault(); this.fijo = -1; this.lo += m[0]/this.z; this.la = Math.max(-1.45, Math.min(1.45, this.la+m[1]/this.z)); this.pedir(); clearTimeout(this.pT); this.pT = setTimeout(()=>this.posar(), 450); } else if(e.key==='+'||e.key==='-'){ this.zoom(e.key==='+' ? 1.3 : .77); } });
      }
      zoom(k){ this.z = Math.max(1, Math.min(9, this.z*k)); this.pedir(); }
      tocar(x, y){ const R = this.R0*this.z, a = (x-this.w/2)/R, b = -(y-this.h/2)/R, m = a*a+b*b; if(m>1) return; const c = Math.sqrt(1-m), sp = Math.sin(this.la), cp = Math.cos(this.la), A = cp*c-sp*b, Z = sp*c+cp*b, sl = Math.sin(this.lo), cl = Math.cos(this.lo); this.posar([cl*A-sl*a, sl*A+cl*a, Z]); }
      // Busca la ciudad más cercana al centro (o al punto tocado) y se coloca encima
      posar(v){
        const D = this.D; if(!D) return; v = v || [Math.cos(this.la)*Math.cos(this.lo), Math.cos(this.la)*Math.sin(this.lo), Math.sin(this.la)];
        let mejor = -1, mp = 9; for(let i=0;i<D.n;i++){ const a = Math.acos(Math.min(1, v[0]*D.P[i*3]+v[1]*D.P[i*3+1]+v[2]*D.P[i*3+2])); const p = a-Math.log(D.N[i]+1)*.004/this.z; if(p<mp){ mp = p; mejor = i; } }
        if(mejor<0){ this.fijo = -1; this.pedir(); this.op.alParar && this.op.alParar(null); return; }
        this.ir(mejor, Math.min(900, 380+(mp>0 ? mp : 0)*900));
      }
      ir(i, ms, z){
        const la = this.D.G[i*2]*Math.PI/180; let dl = (this.D.G[i*2+1]*Math.PI/180-this.lo)%(2*Math.PI); if(dl>Math.PI) dl -= 2*Math.PI; if(dl<-Math.PI) dl += 2*Math.PI;
        const lejos = ms>700; this.vx = this.vy = 0; this.vuelo = {la0:this.la, la1:Math.max(-1.45,Math.min(1.45,la)), lo0:this.lo, dl, z0:this.z, z1:z||this.z, arco:lejos ? Math.min(1.1, Math.max(0,this.z-1)) : 0, ms:this.quieto ? 1 : ms, fin:()=>{ this.fijo = i; try{ navigator.vibrate && navigator.vibrate(8); }catch(e){} this.op.alParar && this.op.alParar({la:this.D.G[i*2], lo:this.D.G[i*2+1], n:this.D.N[i]}); }};
        this.fijo = -1; this.pedir();
      }
      azar(){ if(!this.D) return; const l = []; for(let i=0;i<this.D.n;i++) if(this.D.N[i]>2) l.push(i); this.ir(l[Math.floor(Math.random()*l.length)], 1700, Math.max(1.7, this.z)); }
      a(la, lo, ms){ const D = this.D; if(!D) return; let m = 0, d = 1e9; for(let i=0;i<D.n;i++){ const x = Math.hypot(D.G[i*2]-la, D.G[i*2+1]-lo)-Math.log(D.N[i]+1)*.05; if(x<d){ d = x; m = i; } } this.ir(m, ms||900); }
    }

    // ══ PANTALLA «MUNDO» ═════════════════════════════════════════════════
    let _mundo = null, _mundoN = 0, _mundoMano = false;
    // El iPhone solo deja sonar tras un toque: se aprovecha el del globo para que la ciudad suene al llegar
    function _mundoTocado(){ _mundoMano = true; document.getElementById('p-mundo').classList.add('tocado'); }
    ['pointerup','touchend'].forEach(ev=>document.getElementById('p-mundo').addEventListener(ev, e=>{ if(e.target.closest('.mundo-c')) auPreparar(); }, {passive:true}));
    function mundoAzar(){ if(!_mundo) return; _mundoTocado(); auPreparar(); _mundo.azar(); }
    function mundoPlay(){ const L = window._auGrupos?.mundo||[]; if(!L.length) return; if(AU.item && L.some(x=>x.id===AU.item.id)) auAlternar(); else auPoner(L[0], L); }
    function mundoBoton(){
      const b = document.getElementById('mundo-play'); if(!b) return; const L = window._auGrupos?.mundo||[], aqui = !!AU.item && L.some(x=>x.id===AU.item.id), va = aqui && _auSonando();
      b.hidden = !L.length; b.innerHTML = _auIco(va ? 'pausa' : 'play'); b.setAttribute('aria-label', va ? 'Pausar' : 'Escuchar esta ciudad'); b.classList.toggle('carga', aqui && AU.estado==='cargando');
      document.getElementById('p-mundo').classList.toggle('suena', aqui && AU.estado==='suena');
    }
    // Pone la primera emisora de la ciudad; si no responde, prueba con las siguientes
    function _mundoSonar(L, n, i){
      if(n!==_mundoN || !L[i] || i>4) return; if(AU.item?.id!==L[i].id) auPoner(L[i], L);
      setTimeout(()=>{ if(n===_mundoN && AU.item?.id===L[i].id && (AU.estado==='cargando' || AU.estado==='error')) _mundoSonar(L, n, i+1); }, 6000);
    }
    async function radioMundoAbrir(){
      if(!_mundo) _mundo = new Globo(document.getElementById('mundo-cv'), {z:1, r:.47, alParar:_mundoLugar, alTocar:_mundoTocado});
      const primera = !_mundo.D;
      try{ await _mundo.empezar(); }catch(e){ document.getElementById('mundo-lista').innerHTML = _auFallo(e, '_mundo.vivo=false;radioMundoAbrir()'); return; }
      if(primera){ _mundo.la = .3; _mundo.lo = -1; _mundo.a(40.4, -3.7, 1500); }
    }
    function radioMundoCerrar(){ if(_mundo) _mundo.parar(); }
    async function _mundoLugar(p){
      const n = ++_mundoN, t = document.getElementById('mundo-sitio'), s = document.getElementById('mundo-sub'), l = document.getElementById('mundo-lista');
      if(!p){ t.textContent = 'Mar abierto'; s.textContent = 'Aquí no llega ninguna radio. Sigue girando.'; l.innerHTML = ''; return; }
      s.textContent = 'Buscando señal…'; l.classList.add('espera');
      try{
        const cerca = m=>_rb('stations/search?'+new URLSearchParams({geo_lat:p.la, geo_long:p.lo, geo_distance:m, hidebroken:'true', is_https:'true', order:'clickcount', reverse:'true', limit:60}));
        let r = await cerca(18000); if(n!==_mundoN) return; if(!r.length){ r = await cerca(120000); if(n!==_mundoN) return; }
        const L = _radioUnicas(r.map(_rbItem)), k = {}; r.forEach(x=>{ const e = String(x.state||'').trim(); if(e && e.length<34) k[e] = (k[e]||0)+1; });
        const zona = Object.entries(k).sort((a,b)=>b[1]-a[1])[0]?.[0], pais = r[0]?.countrycode ? _paisNombre(r[0].countrycode) : '';
        t.textContent = zona || pais || 'En algún lugar'; s.textContent = [zona ? pais : '', `${L.length} ${L.length===1 ? 'emisora' : 'emisoras'}`].filter(Boolean).join(' · ');
        auGrupo('mundo', L); l.innerHTML = L.length ? L.map(x=>radioFila(x,'mundo')).join('') : '<p class="au-vacio">Las emisoras de aquí están en silencio ahora mismo.</p>'; _auPintar();
        mundoBoton(); if(L[0] && _mundoMano && document.getElementById('p-mundo').classList.contains('activa')) _mundoSonar(L, n, 0);   // donde paras, suena
      }catch(e){ if(n===_mundoN){ s.textContent = ''; l.innerHTML = `<p class="au-vacio">${auError(e)}</p>`; } }
      if(n===_mundoN) l.classList.remove('espera');
    }
