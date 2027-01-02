// CineMood · Registro del service worker y aviso de nueva versión
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)

    // Con la app instalada, se pide al navegador que no borre lo guardado (sesión, descargas, versión sin conexión)
    // cuando le falte sitio. Antes solo se pedía al descargar un episodio.
    try{
      const instalada = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone===true;
      if(instalada && navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(()=>{});
    }catch(e){}
    if('serviceWorker' in navigator && window.isSecureContext){
      navigator.serviceWorker.register('sw.js').catch(()=>{});
      // hay una versión nueva descargada: se ofrece actualizar (la app se abre siempre al instante con la guardada)
      navigator.serviceWorker.addEventListener('message', e=>{
        // el navegador renovó la suscripción a los avisos: se sube la nueva
        if(e.data && e.data.tipo==='suscripcion-cambiada'){ try{ localStorage.removeItem('cm:avisosEndpoint'); }catch(_){} if(typeof _avisosSincronizar==='function') _avisosSincronizar(); return; }
        if(!e.data || e.data.tipo!=='nueva-version' || document.getElementById('aviso-version')) return;
        // «Más tarde» lo aparca hasta la próxima vez que se abra la app
        try{ if(sessionStorage.getItem('cm:versionLuego')) return; }catch(_){}
        const d = document.createElement('div'); d.id = 'aviso-version'; d.className = 'aviso-version';
        d.innerHTML = '<span>Hay una versión nueva de CineMood</span><span class="av-acc"><button type="button" class="av-luego">Más tarde</button><button type="button" onclick="location.reload()">Actualizar</button></span>';
        d.querySelector('.av-luego').onclick = ()=>{ try{ sessionStorage.setItem('cm:versionLuego','1'); }catch(_){} d.remove(); };
        document.body.appendChild(d);
      });
    }
