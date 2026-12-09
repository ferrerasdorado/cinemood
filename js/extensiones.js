// CineMood · Extensiones privadas: con sesión iniciada, se pide al servidor de extensiones del propietario
// y, si esa cuenta tiene alguna, se carga. Sin sesión o sin permiso no se carga nada.
(()=>{
  const EXT_URL = 'https://cinemood-ext.ferrerasdorado.workers.dev/ext.js';
  let cargada = false, cargando = false;
  async function cargar(sesion){
    if(cargada || cargando || !sesion?.access_token) return;
    cargando = true;
    try{
      const r = await fetch(EXT_URL, {credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store', headers:{Authorization:'Bearer '+sesion.access_token}});
      if(!r.ok) return;
      const url = URL.createObjectURL(new Blob([await r.text()], {type:'application/javascript'}));
      const s = document.createElement('script'); s.src = url; s.onload = ()=>URL.revokeObjectURL(url);
      document.head.append(s); cargada = true;
    }catch(e){}finally{ cargando = false; }
  }
  try{
    sb.auth.getSession().then(({data})=>cargar(data?.session));
    sb.auth.onAuthStateChange((_ev, sesion)=>cargar(sesion));
  }catch(e){}
})();
