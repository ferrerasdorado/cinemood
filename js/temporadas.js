// CineMood · Especiales de temporada
// (Parte de index.html; se carga como script clásico: todo comparte el mismo ámbito global.)
// Cada especial tiene sus fechas y aparece solo en Inicio mientras dura: Navidad, San Valentín, Carnaval,
// Semana Santa, cine de verano y Halloween. Los títulos salen de TMDB (palabras clave + género de respaldo),
// así que se renuevan solos cada año. Carnaval y Semana Santa se calculan a partir del Domingo de Resurrección.
// Para probar otra temporada: ?temporada=halloween en la dirección (o localStorage temporadaPrueba).

    const TEMPORADAS = [
      // El orden es la prioridad si dos coinciden (p. ej. Carnaval gana a San Valentín)
      {id:'navidad', titulo:'Navidad', desde:[12,1], hasta:[1,6], claves:['christmas'], genero:10751, votos:150, color:'#E5484D',
       icono:'<path d="M12 2l2.4 5 5.6.8-4 3.9 1 5.5L12 14.6 7 17.2l1-5.5-4-3.9 5.6-.8z"/><path d="M12 17v5"/>'},
      {id:'halloween', titulo:'Halloween', desde:[10,1], hasta:[10,31], claves:['halloween'], genero:27, votos:150, color:'#FF7A1A',
       icono:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'},
      {id:'semana-santa', titulo:'Semana Santa', pascua:[-7, 1], claves:['biblical epic','sword and sandal','ancient rome','bible'], genero:36, votos:100, color:'#C9A227',
       icono:'<path d="M12 2v20M7 7h10"/>'},
      {id:'carnaval', titulo:'Carnaval', pascua:[-52, -46], claves:['carnival','mardi gras','masquerade','costume party'], genero:35, votos:50, color:'#B44CFF',
       icono:'<path d="M2 9c0 5 3 8 7 8 1.5 0 2.3-1.5 3-3 .7 1.5 1.5 3 3 3 4 0 7-3 7-8-3 0-6 1-10 1S5 9 2 9z"/><path d="M7 12h1M16 12h1"/>'},
      {id:'san-valentin', titulo:'San Valentín', desde:[2,1], hasta:[2,14], claves:["valentine's day"], genero:10749, votos:300, color:'#FF4D8D',
       icono:'<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>'},
      {id:'verano', titulo:'Cine de verano', desde:[7,1], hasta:[8,31], claves:['summer','summer vacation','summer camp','beach'], genero:12, votos:200, color:'#FFB020',
       icono:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'}
    ];

    // Domingo de Resurrección (algoritmo de Meeus/Jones/Butcher, calendario gregoriano)
    function _pascua(a){
      const b=a%19, c=Math.floor(a/100), d=a%100, e=Math.floor(c/4), f=c%4, g=Math.floor((c+8)/25), h=Math.floor((c-g+1)/3);
      const i=(19*b+c-e-h+15)%30, k=Math.floor(d/4), l=d%4, m=(32+2*f+2*k-i-l)%7, n=Math.floor((b+11*i-7*m)/451);
      const mes=Math.floor((i+m-7*n+114)/31), dia=((i+m-7*n+114)%31)+1;
      return new Date(a, mes-1, dia);
    }
    // Fechas de inicio y fin (incluidas) de una temporada que contiene «hoy», o null
    function _ventanaTemporada(t, hoy){
      const d0 = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
      const mas = (f, n) => new Date(f.getFullYear(), f.getMonth(), f.getDate()+n);
      if(t.pascua){
        const p = _pascua(d0.getFullYear()), ini = mas(p, t.pascua[0]), fin = mas(p, t.pascua[1]);
        return (d0>=ini && d0<=fin) ? {ini, fin} : null;
      }
      const [m1,dd1] = t.desde, [m2,dd2] = t.hasta, a = d0.getFullYear();
      const cruza = m2 < m1; // p. ej. del 1 de diciembre al 6 de enero
      const ini = new Date(cruza && d0.getMonth()+1 <= m2 ? a-1 : a, m1-1, dd1);
      const fin = new Date(ini.getFullYear() + (cruza ? 1 : 0), m2-1, dd2);
      return (d0>=ini && d0<=fin) ? {ini, fin} : null;
    }
    function temporadaActiva(hoy){
      hoy = hoy || new Date();
      let prueba = null;
      try{ prueba = new URLSearchParams(location.search).get('temporada') || localStorage.getItem('temporadaPrueba'); }catch(e){}
      if(prueba){ const t = TEMPORADAS.find(x=>x.id===prueba); if(t) return {t, fin:new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()+7)}; }
      for(const t of TEMPORADAS){ const v = _ventanaTemporada(t, hoy); if(v) return {t, fin:v.fin}; }
      return null;
    }

    // Ids de TMDB de las palabras clave, buscadas por su nombre exacto (se guardan: no cambian)
    async function _idsPalabrasClave(nombres){
      let guardadas = {};
      try{ guardadas = JSON.parse(localStorage.getItem('temporadasClaves_v1')||'{}'); }catch(e){}
      const ids = await Promise.all(nombres.map(async n=>{
        if(guardadas[n]) return guardadas[n];
        try{
          const r = (await _tmdbJson(`/search/keyword&query=${encodeURIComponent(n)}`)).results||[];
          const k = r.find(x=>(x.name||'').toLowerCase()===n.toLowerCase());
          if(k){ guardadas[n] = k.id; return k.id; }
        }catch(e){}
        return null;
      }));
      try{ localStorage.setItem('temporadasClaves_v1', JSON.stringify(guardadas)); }catch(e){}
      return ids.filter(Boolean);
    }
    // Películas de la temporada: con sus palabras clave y, si salen pocas, completadas con el género de respaldo
    async function _temporadaPelis(t){
      const ids = await _idsPalabrasClave(t.claves);
      const base = `&language=es-ES&sort_by=popularity.desc&include_adult=false&vote_count.gte=${t.votos}`;
      const paginas = ids.length ? await Promise.all([1,2].map(n=>_tmdbJson(`/discover/movie${base}&with_keywords=${ids.join('|')}&page=${n}`))) : [];
      const vistos = new Set();
      let pelis = paginas.flatMap(d=>d.results||[]).filter(r=>r.poster_path && !vistos.has(r.id) && vistos.add(r.id));
      if(pelis.length < 20){
        const extra = (await _tmdbJson(`/discover/movie${base}&with_genres=${t.genero}&page=1`)).results||[];
        pelis = pelis.concat(extra.filter(r=>r.poster_path && !vistos.has(r.id) && vistos.add(r.id)));
      }
      return pelis.slice(0, 40);   // resultados de TMDB tal cual (los usa también el modo TV)
    }
    async function _espTemporada(t){ return _numerar((await _temporadaPelis(t)).map(r=>_itemDesdeTmdb(r, 'movie', ''))); }

    function _fechaTemporada(f){ return f.toLocaleDateString('es-ES', {day:'numeric', month:'long'}); }

    // Alta del especial activo en la lista de especiales (para abrirlo como cualquier otro)
    (function(){
      const a = temporadaActiva(); if(!a) return;
      const t = a.t;
      ESPECIALES.push({id:'temporada-'+t.id, categoria:'temporada', titulo:`Especial ${t.titulo}`, sub:`Hasta el ${_fechaTemporada(a.fin)}`,
        bannerTitulo:`Especial <span>${t.titulo}</span>`, bannerSub:`Hasta el ${_fechaTemporada(a.fin)}`,
        color:t.color, soloPeliculas:true, dinamico:()=>_espTemporada(t), items:[]});
    })();

    // Entrada en Inicio, solo mientras dura la temporada
    function cargarTemporadaInicio(){
      const box = document.getElementById('inicio-temporada'); if(!box) return;
      const a = temporadaActiva();
      if(!sesionActual || !a){ box.innerHTML = ''; return; }
      const t = a.t;
      box.innerHTML = `<button type="button" class="inicio-trailers temp-entrada" style="--temp-c:${t.color}" onclick="abrirEspecial('temporada-${t.id}')">
          <span class="inicio-trailers-ic"><svg viewBox="0 0 24 24" aria-hidden="true">${t.icono}</svg></span>
          <span class="inicio-trailers-t"><b>Especial ${_escHtml(t.titulo)}</b><span>Hasta el ${_fechaTemporada(a.fin)}</span></span>
          <span class="inicio-trailers-f">›</span></button>`;
    }
