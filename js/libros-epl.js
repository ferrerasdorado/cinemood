// EPL Data Website publica el catálogo CSV. Armarius queda como respaldo.
const actual='https://raw.githubusercontent.com/athekat/EPL-data-website/main/downloaded_files/epublibre.csv';
const dia=86400000;
function campos(linea){
  if(!linea.startsWith('"') || !linea.endsWith('"')) return [];
  return linea.slice(1,-1).split('","').map(v=>v.replace(/""/g,'"'));
}
async function reciente(){
  const r=await fetch(actual,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache',signal:AbortSignal.timeout(32000)});
  if(!r.ok||!r.body) throw Error('EPL');
  const lector=r.body.getReader(), dec=new TextDecoder(), filas=[];
  let resto='', cabecera=false, fecha='';
  function linea(s){
    const c=campos(s.replace(/^\uFEFF/,'').trimEnd());
    if(!cabecera){
      if(c[0]!=='EPL Id'||c[15]!=='Enlace(s)'||c[10]!=='Idioma') throw Error('formato');
      cabecera=true;return;
    }
    if(c.length!==16||!/^\d+$/.test(c[0])||!c[1]||!c[2]||!['Disp.','Ver.'].includes(c[12])) return;
    if(!fecha) fecha=c[11].match(/\d{2}-\d{2}-\d{4}/)?.[0]||'';
    const hash=c[15].split(/[ ,]+/).filter(h=>/^[a-f0-9]{40}$/i.test(h)).pop();
    if(hash) filas.push([c[0],c[1],c[2],c[10],hash]);
  }
  try{
    for(;;){
      const {done,value}=await lector.read();
      const lineas=(resto+dec.decode(value,{stream:!done})).split('\n');
      resto=lineas.pop();
      for(const s of lineas) if(s) linea(s);
      if(done){ if(resto) linea(resto); break; }
      if(resto.length>1024*1024) throw Error('fila');
    }
  }finally{ await lector.cancel().catch(()=>{}); }
  if(!filas.length) throw Error('vacío');
  return {filas,fecha,t:Date.now()};
}
function mapa(filas){
  const indice=new Map();
  for(const fila of filas){
    const k=normal(fila[1]);
    if(!indice.has(k)) indice.set(k,[]);
    indice.get(k).push(fila);
  }
  return indice;
}
async function actualizar(cache,previo){
  const nuevo=await reciente();
  if(previo?.filas?.length && nuevo.filas.length<previo.filas.length*.8) throw Error('incompleto');
  if(cache) try{await cache.put('indice-epl-v2.json',new Response(JSON.stringify(nuevo)));}catch{}
  return {indice:mapa(nuevo.filas),estado:nuevo.fecha||'Actualizado'};
}
async function cargar(){
  let cache, previo;
  try{
    cache=await caches.open('libromood-epl-v2');
    previo=await (await cache.match('indice-epl-v2.json'))?.json();
    if(previo?.filas?.length){
      const viejo=Date.now()-previo.t>=dia;
      if(viejo && !self.navigator?.connection?.saveData){
        actualizar(cache,previo).then(nuevo=>{datos=Promise.resolve(nuevo);inicio=Date.now();}).catch(()=>{inicio=Date.now()-dia+3600000;});
      }
      return {indice:mapa(previo.filas),estado:(viejo?'Copia local ':'')+(previo.fecha||'Guardado')};
    }
  }catch{}
  try{
    return await actualizar(cache,previo);
  }catch{
    inicio=Date.now()-dia+3600000;
    return {indice:await respaldo(),estado:'Archivo de marzo de 2026'};
  }
}
const csv = 'https://raw.githubusercontent.com/0x2b3bfa0/armarius/5a0d7b2e9895f1ce30fa5ff12b2bf293f8ec147e/list.csv';
const normal = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const utf8 = new TextDecoder();
const leer = s => utf8.decode(Uint8Array.from(atob(s), c=>c.charCodeAt(0)));
async function respaldo(){
  const r = await fetch(csv, {credentials:'omit', referrerPolicy:'no-referrer', cache:'force-cache'});
  if(!r.ok) throw Error('csv');
  const indice = new Map();
  for(const fila of (await r.text()).split(/\r?\n/)){
    const c = fila.split(',');
    if(c.length!==10) continue;
    try{
      const nombre = normal(leer(c[1]));
      if(!nombre) continue;
      if(!indice.has(nombre)) indice.set(nombre, []);
      indice.get(nombre).push([c[0],c[1],c[2],c[7],c[9]].map(leer));
    }catch{ /* registro inválido */ }
  }
  if(!indice.size || !indice.has('titulo')) throw Error('formato');
  return indice;
}
let datos, inicio=0;
self.onmessage = async ({data:{serial,n,a}})=>{
  try{
    if(!datos||Date.now()-inicio>dia){inicio=Date.now();datos=cargar();}
    const {indice,estado} = await datos, encontrados = [], vistos = new Set();
    const partes = s=>normal(s).split(' ').filter(x=>x.length>1 && !['de','del','la','los','las'].includes(x));
    const autor = partes(a);
    const titulos = new Set([normal(n),normal(n.replace(/\s*\([^)]*\)\s*$/,''))]);
    for(const t of titulos) for(const fila of indice.get(t)||[]){
      const [id,titulo,escritor,idioma,links] = fila;
      const palabras = partes(escritor);
      if(!autor.length || !autor.every(x=>palabras.includes(x)) || !/^\d+$/.test(id)) continue;
      const hash = links.split(/[ ,]+/).filter(h=>/^[a-f0-9]{40}$/i.test(h)).pop();
      if(!hash || vistos.has(hash)) continue;
      vistos.add(hash);
      encontrados.push({fuente:'ePubLibre',formato:'EPUB',titulo,autor:escritor,idioma,infoHash:hash});
    }
    self.postMessage({serial,encontrados,estado});
  }catch{ datos=null; self.postMessage({serial,error:true}); }
};
