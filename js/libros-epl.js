// Índice de ePubLibre publicado por Armarius. Se busca localmente sin enviar el título.
const csv = 'https://raw.githubusercontent.com/0x2b3bfa0/armarius/5a0d7b2e9895f1ce30fa5ff12b2bf293f8ec147e/list.csv';
const normal = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const utf8 = new TextDecoder();
const leer = s => utf8.decode(Uint8Array.from(atob(s), c=>c.charCodeAt(0)));
async function cargar(){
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
      indice.get(nombre).push([c[0],c[1],c[2],c[7],c[9]]);
    }catch{ /* registro inválido */ }
  }
  if(!indice.size || !indice.has('titulo')) throw Error('formato');
  return indice;
}
let datos;
self.onmessage = async ({data:{serial,n,a}})=>{
  try{
    const indice = await (datos ||= cargar()), encontrados = [], vistos = new Set();
    const partes = s=>normal(s).split(' ').filter(x=>x.length>1 && !['de','del','la','los','las'].includes(x));
    const autor = partes(a);
    const titulos = new Set([normal(n),normal(n.replace(/\s*\([^)]*\)\s*$/,''))]);
    for(const t of titulos) for(const fila of indice.get(t)||[]){
      const [id,titulo,escritor,idioma,links] = fila.map(leer);
      const palabras = partes(escritor);
      if(!autor.length || !autor.every(x=>palabras.includes(x)) || !/^\d+$/.test(id)) continue;
      const hash = links.split(/[ ,]+/).filter(h=>/^[a-f0-9]{40}$/i.test(h)).pop();
      if(!hash || vistos.has(hash)) continue;
      vistos.add(hash);
      encontrados.push({fuente:'ePubLibre',formato:'EPUB',titulo,autor:escritor,idioma,infoHash:hash,web:'https://www.epublibre.org/libro/detalle/'+id});
    }
    self.postMessage({serial,encontrados});
  }catch{ datos=null; self.postMessage({serial,error:true}); }
};
