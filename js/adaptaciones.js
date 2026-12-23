// Conexión de las fichas por obra literaria (P144) y autor (P50).
const adaptacionesLibro = (()=>{
  const conocidas = [
    ['Q190192','Dune','Frank Herbert','OL893415W',['movie:438631','movie:841','movie:693134']],
    ['Q470937','El resplandor','Stephen King','OL81633W',['movie:694']],
    ['Q41542','Drácula','Bram Stoker','OL85892W',['movie:6114','tv:86850']]
  ].map(([qid,n,a,ol,pantallas])=>({qid,n,a,ol,pantallas}));
  const memoria=new Map(), obras=new Map();
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const igual=(x,b)=>norm(x.n.replace(/\s*\([^)]*\)\s*$/,''))===norm(b.n) &&
    norm(x.a).split(' ').sort().join(' ')===norm(b.a).split(' ').sort().join(' ');
  const clave=p=>(p._tipo==='tv'?'tv':'movie')+':'+Number(p.id);
  const local=x=>obras.get(x.id)||conocidas.find(b=>x.id==='ol:'+b.ol||igual(x,b));
  const dato=(r,k)=>r[k]?.value||'';
  async function consulta(q){
    if(memoria.has(q)) return memoria.get(q);
    const trabajo=(async()=>{
      const u='https://query.wikidata.org/sparql?'+new URLSearchParams({format:'json',query:q});
      const r=await fetch(u,{signal:AbortSignal.timeout(8500),credentials:'omit',referrerPolicy:'no-referrer'});
      if(!r.ok) throw Error('Wikidata');
      return (await r.json()).results.bindings;
    })();
    if(memoria.size>=80) memoria.delete(memoria.keys().next().value);
    memoria.set(q,trabajo);
    try{return await trabajo;}catch{memoria.delete(q);return [];}
  }
  const etiquetas='SERVICE wikibase:label { bd:serviceParam wikibase:language "es,en". }';
  function obra(r){
    const qid=dato(r,'obra').split('/').pop(), n=dato(r,'obraLabel'), a=dato(r,'autorLabel'), ol=dato(r,'ol');
    if(!/^Q\d+$/.test(qid)||!n||!a||/^Q\d+$/.test(n)||/^Q\d+$/.test(a)) return null;
    return conocidas.find(b=>b.qid===qid)||{qid,n,a,ol:/^OL\d+W$/.test(ol)?ol:''};
  }
  async function origen(p){
    const base=conocidas.find(b=>b.pantallas.includes(clave(p)));
    if(base) return base;
    if(!Number.isSafeInteger(+p.id)||+p.id<=0) return;
    const filas=await consulta(`SELECT DISTINCT ?obra ?obraLabel ?autorLabel ?ol WHERE {
      ?cine wdt:${p._tipo==='tv'?'P4983':'P4947'} "${+p.id}"; wdt:P144 ?obra.
      ?obra wdt:P50 ?autor; wdt:P31/wdt:P279* wd:Q7725634.
      OPTIONAL { ?obra wdt:P648 ?ol. FILTER(STRENDS(?ol,"W")) }
      ${etiquetas} } LIMIT 6`);
    return filas.map(obra).find(Boolean);
  }
  async function catalogo(b){
    const previa=[..._libReg.values()].find(x=>igual(x,b));
    if(previa) return previa;
    if(b.ol && b.pantallas) return _libApuntar([{id:'ol:'+b.ol,n:b.n,a:b.a,l:''}])[0];
    const l=await libCatalogo('buscar',{search:b.n}).then(r=>r.l).catch(()=>[]);
    const x=l.find(x=>igual(x,b));
    if(x) return x;
    if(b.ol) return _libApuntar([{id:'ol:'+b.ol,n:b.n,a:b.a,l:''}])[0];
  }
  async function relacionadas(x){
    const b=local(x);
    let filtro;
    if(b) filtro='VALUES ?obra { wd:'+b.qid+' }';
    else if(/^ol:OL\d+W$/.test(x.id)) filtro='?obra wdt:P648 "'+x.id.slice(3)+'".';
    else if(/^gut:\d+$/.test(x.id)) filtro='?obra wdt:P2034 "'+x.id.slice(4)+'".';
    else {
      const titulo=x.n.replace(/\s*\([^)]*\)\s*$/,'').trim();
      if(!x.a||!titulo||titulo.length>160) return [];
      const literal=JSON.stringify(titulo);
      filtro=`VALUES ?nombre { ${literal}@es ${literal}@en } ?obra rdfs:label ?nombre.`;
    }
    const filas=await consulta(`SELECT DISTINCT ?obra ?obraLabel ?autorLabel ?pelicula ?serie WHERE {
      ${filtro} ?obra wdt:P50 ?autor.
      { ?adaptacion wdt:P144 ?obra; wdt:P4947 ?pelicula. }
      UNION { ?adaptacion wdt:P144 ?obra; wdt:P4983 ?serie. }
      ${etiquetas} } LIMIT 36`);
    const ids=new Set(b?.pantallas||[]);
    for(const r of filas){
      const o=obra(r);
      if(!b && !/^(ol|gut):/.test(x.id) && (!o||!igual(x,o))) continue;
      for(const [k,t] of [['pelicula','movie'],['serie','tv']]){
        const id=dato(r,k);if(/^[1-9]\d{0,8}$/.test(id)) ids.add(t+':'+id);
      }
    }
    return [...ids].slice(0,12);
  }
  function boton(titulo,sub,accion,poster){
    const el=document.createElement('button'); el.type='button'; el.className='cm-adaptacion';
    if(/^\/[a-zA-Z0-9_-]+\.jpg$/.test(poster||'')){
      const img=document.createElement('img');img.alt='';img.loading='lazy';img.src='https://image.tmdb.org/t/p/w154'+poster;el.append(img);
    }
    const texto=document.createElement('span'),marca=document.createElement('small'),nombre=document.createElement('strong');
    marca.textContent=sub; nombre.textContent=titulo; texto.append(marca,nombre);el.append(texto);
    el.addEventListener('click',accion);return el;
  }
  let turno=0, tarjeta=null;
  function enTarjeta(p,o){
    return tarjeta?.p===p && o.prop==='P144' && norm(o.n)===norm(tarjeta.b.n) &&
      (!o.autores?.length || o.autores.some(a=>norm(a)===norm(tarjeta.b.a)));
  }
  async function cine(p){
    const t=++turno, caja=document.getElementById('d-libromood');
    if(!caja) return;
    tarjeta=null;caja.hidden=true;caja.replaceChildren();
    await _fichaTrasMostrar();
    if(turno!==t) return;
    const b=await origen(p);if(!b||turno!==t) return;
    const x=await catalogo(b);if(!x||turno!==t||peliculaActual!==p) return;
    obras.set(x.id,b);
    caja.append(boton(b.n+' · '+b.a,'Basada en el libro  ·  LibroMood',()=>libroAbrir(x.id)));
    tarjeta={p,b};
    caja.hidden=false;
    if(typeof _basadaEn==='function' && window._basada?.p===p) _basadaEn(p,{});
  }
  async function libro(x,actual){
    const caja=document.getElementById('lf-adaptaciones');
    if(!caja) return;
    const pintar=async ids=>{
      if(!actual()||!ids.length) return;
      const lista=await Promise.all(ids.map(async k=>{
        const [tipo,id]=k.split(':');
        try{
          const d=await _tmdbCacheado('/'+tipo+'/'+id+'&language=es-ES');
          if(!d||+d.id!==+id||!(d.title||d.name)) return;
          return {...d,_tipo:tipo,title:d.title||d.name,release_date:d.release_date||d.first_air_date||''};
        }catch{return null;}
      }));
      if(!actual()) return;
      const validas=lista.filter(Boolean).sort((a,b)=>b.release_date.localeCompare(a.release_date));
      if(!validas.length) return;
      const h=document.createElement('h3');h.textContent='Adaptaciones';
      const fila=document.createElement('div');fila.className='cm-adaptaciones';
      for(const p of validas) fila.append(boton(p.title,[p._tipo==='tv'?'Serie':'Película',p.release_date.slice(0,4)].filter(Boolean).join(' · '),()=>abrirDetalle(p),p.poster_path));
      caja.replaceChildren(h,fila);caja.hidden=false;
    };
    const inicial=local(x)?.pantallas||[];
    const todas=relacionadas(x);
    await pintar(inicial);
    const ids=await todas;
    if(ids.length>inicial.length) await pintar(ids);
  }
  return {cine,libro,origen,relacionadas,igual,enTarjeta};
})();
