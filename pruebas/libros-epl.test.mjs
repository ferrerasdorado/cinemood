// Ejecutar con node --test pruebas/libros-epl.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const codigo = nombre=>readFileSync(new URL('../js/'+nombre+'.js', import.meta.url),'utf8');
const hash='A'.repeat(40);
const fila = a=>a.map(v=>Buffer.from(v).toString('base64')).join(',');
const muestra=[fila(['EPL Id','Título','Autor','','','','','Idioma','','Enlace(s)']),fila(['1','El árbol','María Luz','','','','','Español','',hash])].join('\n');
test('Índice local, título, autor y acentos',async()=>{
  let salida;
  const csv=process.env.MUESTRA ? readFileSync(process.env.MUESTRA,'utf8') : muestra;
  const ctx={TextDecoder,atob,fetch:async()=>new Response(csv),self:{postMessage:r=>salida=r}};
  vm.runInNewContext(codigo('libros-epl'),ctx);
  const [n,a]=process.env.MUESTRA ? ['Wellness','Nathan Hill'] : ['El arbol','Maria Luz'];
  await ctx.self.onmessage({data:{n,a}});
  assert.equal(salida.encontrados.length,1);
  assert.equal(salida.encontrados[0].idioma,'Español');
  await ctx.self.onmessage({data:{n,a:'Otro autor'}});
  assert.equal(salida.encontrados.length,0);
});
function entorno(){
  const ctx={URLSearchParams,AbortController,Blob, navigator:{},_adbClaveTorrents:()=> 'demo',setTimeout:fn=>fn(),_lsPerfil:()=>'',_aviso:()=>{}};
  for(const k of ['_AUI','_CASA_ICO','_CASA','_CASA_DE','_CASA_TAB','_TAB_DE_PANTALLA','_CASA_PINTA'])ctx[k]={};
  vm.runInNewContext(codigo('libromood')+'\nthis.mejor=_libMejor;this.bajados=_libBajados;this.bajando=_libBajando;',ctx);
  ctx._libPintarB=ctx.libEnviar=ctx.libMiosPintar=()=>{};
  ctx._libDbHacer=async()=>{};
  return ctx;
}
const torrent={infoHash:hash,formato:'EPUB',idioma:'Español',fuente:'ePubLibre'};
test('Combina catálogos y tolera fallos parciales',async()=>{
  const c=entorno(), pdf={formato:'PDF',idioma:'Español'};
  c._libOriginal=async()=>({streams:[pdf]});
  c._libEpl=async()=>[torrent];
  const mejor=async()=>c.mejor((await c.libFuentes('x')).streams);
  assert.equal(await mejor(),torrent);
  c._adbClaveTorrents=()=>'';
  assert.equal(await mejor(),pdf);
  c._libEpl=async()=>{throw Error()};
  assert.equal(await mejor(),pdf);
  assert.equal((await c.libFuentes('x')).fallos[0],'ePubLibre');
});
test('Torrent en espera, carpeta, enlace y almacenamiento sin reenviar la clave',async()=>{
  const c=entorno(), est={corte:new AbortController()};
  const respuestas=[{magnets:[{id:1}]},{magnets:[{id:1,statusCode:1}]},{magnets:[{id:1,statusCode:4}]},{magnets:[{files:[{e:[{n:'test.epub',l:'test'}]}]}]},{link:'https://example.org/libro'}];
  c.fetch=async(u,opt)=>{
    if(u.startsWith('https://api.alldebrid.com/')){
      assert.equal(opt.headers.Authorization,'Bearer demo');
      return Response.json({status:'success',data:respuestas.shift()});
    }
    assert.equal(opt.headers,undefined);
    return new Response('PK...application/epub+zip'+'a'.repeat(600));
  };
  c.bajando.set('x',est);
  await c._libBajar({id:'x',n:'Test'},torrent,est);
  assert.equal(c.bajados.get('x')?.nombre,'Test.epub');
  assert.equal(respuestas.length,0);
});
test('Cancelación y rechazo de paquetes ambiguos',async()=>{
  const c=entorno(),est={corte:new AbortController()};
  c.fetch=async u=>Response.json({status:'success',data:{magnets:[{id:1,ready:true,files:[{n:'a.epub',l:'a'},{n:'b.epub',l:'b'}]}]}});
  await assert.rejects(c._libTorrent(torrent,est,'x'),/epub/);
  est.corte.abort();
  await assert.rejects(c._libTorrent(torrent,est,'x'),{name:'AbortError'});
});
test('El selector muestra los cuatro catálogos y excluye compras',()=>{
  const c=entorno(),el={};
  c.window={_libPan:{id:'x',f:'todas',d:{streams:[{...torrent,titulo:'Test'}],fallos:['Wikisource'],enlaces:[{tipo:'comprar',url:'https://books.apple.com/',donde:'Apple Books'}]}}};
  c.document={getElementById:()=>el};
  c._escHtml=String;
  c._libPanPintar();
  for(const texto of ['ePubLibre','Project Gutenberg','Wikisource','Internet Archive','Sin respuesta','Descargar']) assert.ok(el.innerHTML.includes(texto));
  assert.ok(!el.innerHTML.includes('Apple Books'));
});

test('Textos.info solo ofrece la obra confirmada y admite autores invertidos',async t=>{
  const {enTextos,urlArchivo,archivo}=await import('../supabase/functions/libros-addon/index.ts');
  const b={autor:'García Lorca, Federico',titulos:['La casa de Bernarda Alba']};
  const web='https://www.textos.info/federico-garcia-lorca/la-casa-de-bernarda-alba';
  t.mock.method(globalThis,'fetch',async u=>{
    if(u===web+'/epub') return new Response('PK...', {headers:{'Content-Type':'application/epub+zip'}});
    return new Response('<h1>Descargar ePub «La Casa de Bernarda Alba», de Federico García Lorca</h1><a href="./federico-garcia-lorca/la-casa-de-bernarda-alba/epub">Descargar ePub</a>');
  });
  const [f]=await enTextos(b);
  assert.equal(f.fuente,'Textos.info');
  assert.equal(await urlArchivo(f.archivo),web+'/epub');
  assert.equal((await archivo(f.archivo)).headers.get('Content-Type'),'application/epub+zip');
  assert.deepEqual(await enTextos({...b,autor:'Otro autor'}),[]);
  assert.equal(await urlArchivo('/archivo/textos/a~..%2Fb/epub'),'');
});
