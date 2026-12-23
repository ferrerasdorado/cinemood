import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../js/adaptaciones.js',import.meta.url),'utf8');
function crear(filas=[]){
  const c={AbortSignal,URLSearchParams,fetch:async()=>({ok:true,json:async()=>({results:{bindings:filas}})})};
  vm.runInNewContext(src+';this.api=adaptacionesLibro;',c);
  return c;
}
test('Cruce de películas, serie y libros sin confundir autores',async()=>{
  const {api}=crear();
  for(const [id,tipo,n,a] of [[438631,'movie','Dune','Frank Herbert'],[694,'movie','El resplandor','Stephen King'],[6114,'movie','Drácula','Bram Stoker'],[86850,'tv','Drácula','Bram Stoker']]){
    assert.equal((await api.origen({id,_tipo:tipo})).n,n);
    assert.ok((await api.relacionadas({id:'ap:1',n,a})).includes(tipo+':'+id));
  }
  assert.equal((await api.relacionadas({id:'ap:1',n:'Dune',a:'Otro'})).length,0);
  assert.equal(await api.origen({id:1234,_tipo:'movie'}),undefined);
});
test('Wikidata dinámico, duplicados y navegación de ida y vuelta',async()=>{
  const r={obra:{value:'http://www.wikidata.org/entity/Q900'},obraLabel:{value:'La prueba'},autorLabel:{value:'Ana Test'},pelicula:{value:'55'},serie:{value:'42'}};
  const c=crear([r,r]), x={id:'ap:3',n:'La prueba',a:'Ana Test'}, p={id:55,_tipo:'movie'};
  const nodo=()=>({children:[],append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v},addEventListener(k,f){this.click=f}});
  const cine=nodo(),libro=nodo();
  Object.assign(c,{document:{createElement:nodo,getElementById:id=>id==='d-libromood'?cine:libro},_libReg:new Map([[x.id,x]]),_fichaTrasMostrar:async()=>{},peliculaActual:p,libroAbrir:id=>c.abierto=id,abrirDetalle:v=>c.pantalla=v,_tmdbCacheado:async path=>path.startsWith('/tv/')?{id:42,name:'Serie',first_air_date:'2024-01-01'}:{id:55,title:'Peli'}});
  await c.api.cine(p);
  assert.equal(c.api.enTarjeta(p,{prop:'P144',n:x.n,autores:[x.a]}),true);
  assert.equal(c.api.enTarjeta(p,{prop:'P144',n:x.n,autores:['Otro']}),false);
  assert.equal(c.api.enTarjeta(p,{prop:'P941',n:x.n,autores:[x.a]}),false);
  cine.children[0].click();assert.equal(c.abierto,x.id);
  await c.api.libro(x,()=>true);assert.equal(libro.children[1].children.length,2);
  libro.children[1].children[0].click();assert.equal(c.pantalla._tipo,'tv');assert.equal(c.pantalla.id,42);
  await c.api.cine({id:999});assert.equal(cine.children.length,0);
  libro.replaceChildren();await c.api.libro(x,()=>false);assert.equal(libro.children.length,0);
});
