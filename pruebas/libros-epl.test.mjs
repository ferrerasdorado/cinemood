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
  const ctx={TextDecoder,AbortSignal,atob,fetch:async()=>new Response(csv),self:{postMessage:r=>salida=r}};
  vm.runInNewContext(codigo('libros-epl'),ctx);
  const [n,a]=process.env.MUESTRA ? ['Wellness','Nathan Hill'] : ['El arbol','Maria Luz'];
  await ctx.self.onmessage({data:{n,a}});
  assert.equal(salida.encontrados.length,1);
  assert.equal(salida.encontrados[0].idioma,'Español');
  await ctx.self.onmessage({data:{n,a:'Otro autor'}});
  assert.equal(salida.encontrados.length,0);
});
function entorno(){
  const ctx={URLSearchParams,AbortController,Blob, matchMedia:()=>({matches:false}), navigator:{},_adbClaveTorrents:()=> 'demo',setTimeout:fn=>fn(),_lsPerfil:()=>'',_aviso:()=>{}};
  for(const k of ['_AUI','_CASA_ICO','_CASA','_CASA_DE','_CASA_TAB','_TAB_DE_PANTALLA','_CASA_PINTA'])ctx[k]={};
  vm.runInNewContext(codigo('libromood')+'\nthis._libApuntar=_libApuntar;this.mejor=_libMejor;this.bajados=_libBajados;this.bajando=_libBajando;',ctx);
  ctx.enviarReal=ctx.libEnviar;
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
test('El selector muestra los catálogos y excluye compras',()=>{
  const c=entorno(),el={};
  c.window={_libPan:{id:'x',f:'todas',d:{streams:[{...torrent,titulo:'Test'}],fallos:['Wikisource'],enlaces:[{tipo:'comprar',url:'https://books.apple.com/',donde:'Apple Books'}]}}};
  c.document={getElementById:()=>el};
  c._escHtml=String;
  c._libPanPintar();
  for(const texto of ['ePubLibre','Project Gutenberg','Wikisource','Internet Archive','Elejandría','Ganso y Pulpo','Sin respuesta','El más rápido','Lectulandia','eBiblioteca']) assert.ok(el.innerHTML.includes(texto));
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

test('Descargar prioriza EPUB directo desde cualquier ficha, con o sin clave',async()=>{
  const c=entorno(), directo={fuente:'Project Gutenberg',formato:'EPUB',idioma:'Español'};
  const elegidas=[];
  c._libOriginal=async()=>({streams:[directo],enlaces:[{tipo:'comprar',texto:'8,99 €'}]});
  c._libEpl=async()=>[torrent];
  c._libBajar=async(x,f)=>{ elegidas.push(f); c.bajando.delete(x.id); };
  for(const id of ['ap:123','gut:123','ol:OL123W']){
    c._libApuntar([{id,n:'Test',a:'Autor'}]);
    await c.libTocar(id);
    assert.equal(elegidas.at(-1),directo);
  }
  c._adbClaveTorrents=()=>'';
  await c.libTocar('ap:123');
  assert.equal(elegidas.at(-1),directo);
  c._libOriginal=async()=>({streams:[],enlaces:[{tipo:'comprar',texto:'8,99 €'}]});
  c._libEpl=async()=>[];
  let panel;
  c.libPanel=id=>{panel=id};
  await c.libTocar('ap:123');
  assert.equal(panel,'ap:123');
  assert.equal(elegidas.length,4);
});

test('Índice reciente y copia local sin red al volver a entrar',async()=>{
  const csv=process.env.EPL_ACTUAL ? readFileSync(process.env.EPL_ACTUAL,'utf8') :
    '"EPL Id","Título","Autor","G","C","V","A","S","P","R","Idioma","Publicado","Estado","Val","Votos","Enlace(s)"\n"1","Lo que no aprendí","Margarita García Robayo","","","","","Sinopsis, con coma","","","Español","A:22-12-2026","Disp.","","","'+hash+'"';
  let guardado,salida,consultas=0;
  const cache={match:async()=>guardado?.clone(),put:async(k,v)=>{guardado=v}};
  for(let i=0;i<2;i++){
    const c={TextDecoder,AbortSignal,atob,Response,caches:{open:async()=>cache},fetch:async()=>{consultas++;if(i)throw Error('offline');return new Response(csv)},self:{postMessage:r=>salida=r}};
    vm.runInNewContext(codigo('libros-epl'),c);
    await c.self.onmessage({data:{serial:i,n:'Lo que no aprendi',a:'Margarita Garcia Robayo'}});
    assert.equal(salida.serial,i);
    assert.equal(salida.estado,'22-12-2026');
    assert.equal(salida.encontrados.length,1);
    assert.equal(salida.encontrados[0].web,undefined);
  }
  assert.equal(consultas,1);
});
test('Si el torrent falla, intenta un EPUB directo sin cambiar de idioma',async()=>{
  const c=entorno(),est={corte:new AbortController(),alternativas:[{fuente:'Textos.info',formato:'EPUB',idioma:'Español',archivo:'/archivo/textos/test/epub'}]};
  c._libTorrent=async()=>{throw Error('torrent')};
  c._libPedir=async()=>new Response('PK...application/epub+zip'+'a'.repeat(600));
  c.bajando.set('demo',est);
  await c._libBajar({id:'demo',n:'Demo'},torrent,est);
  assert.equal(c.bajados.get('demo').fuente,'Textos.info');
});

test('Guardar en móvil descarga el archivo sin iniciar el lector ni compartirlo',async()=>{
  const c=entorno();let descargas=0,compartidos=0;
  Object.assign(c,{File,URL,matchMedia:()=>({matches:true}),navigator:{canShare:()=>true,share:async()=>compartidos++},document:{body:{append(){}},createElement:()=>({click(){descargas++},remove(){}})}});
  c.bajados.set('x',{nombre:'demo.epub',blob:new Blob(['demo'],{type:'application/epub+zip'})});
  await c.enviarReal('x',false,true);
  assert.equal(descargas,1);assert.equal(compartidos,0);
});

test('AllDebrid distingue cola, cero semillas, progreso y preparación',()=>{
  const c=entorno(),est={};
  c._libEstadoAD({statusCode:0},est,'x');
  assert.match(est.detalle,/En cola/);assert.equal(est.porcentaje,null);
  c._libEstadoAD({statusCode:1,size:1000,downloaded:0,seeders:0,downloadSpeed:0},est,'x');
  assert.match(est.detalle,/0 %.*0 B\/s.*0 semillas/);
  c._libEstadoAD({statusCode:1,size:1000,downloaded:245,seeders:2,downloadSpeed:11200},est,'x');
  assert.equal(est.porcentaje,24);assert.match(est.detalle,/2 semillas/);
  c._libEstadoAD({statusCode:2},est,'x');assert.match(est.detalle,/Preparando/);
});
test('P2P sin AllDebrid, solo un EPUB, progreso y cierre de cliente',async()=>{
  const c=entorno();let cerrado=false,seleccion=false,intervalo;
  Object.assign(c,{Response,setInterval:fn=>{intervalo=fn;return 5},clearInterval:()=>{},_adbClaveTorrents:()=>'',fetch:()=>assert.fail('No tocar AllDebrid')});
  const file={name:'Libro.epub',length:600,downloaded:150,select(){seleccion=true},blob:async()=>new Blob(['PK'+'a'.repeat(598)])};
  c._libMotor=async()=>class {
    on(){}
    add(h,opts,fn){assert.equal(h,hash);assert.ok(opts.deselect);assert.ok(opts.announce.every(x=>x.startsWith('wss://')));
      const tor={files:[file],length:600,numPeers:1,downloadSpeed:321,on(){}};
      fn(tor);return tor}
    destroy(){cerrado=true}
  };
  const est={corte:new AbortController()};
  const p=c._libDirecto(torrent,est,'x');
  await new Promise(ok=>setImmediate(ok));
  assert.equal(est.porcentaje,25);assert.equal(seleccion,true);
  file.downloaded=600;file.done=true;intervalo();
  assert.equal((await (await p).blob()).size,600);assert.equal(cerrado,true);
  cerrado=false;file.downloaded=0;file.done=false;
  const cancel=c._libDirecto(torrent,est,'x');
  await new Promise(ok=>setImmediate(ok));est.corte.abort();
  await assert.rejects(cancel,{name:'AbortError'});assert.equal(cerrado,true);
});
test('En iPhone el botón de compartir entrega el EPUB al menú del sistema',async()=>{
  const c=entorno();let nombre;
  Object.assign(c,{File,matchMedia:()=>({matches:true}),_fhCerrar:()=>{},navigator:{canShare:()=>true,share:async({files})=>nombre=files[0].name}});
  c.bajados.set('x',{nombre:'demo.epub',blob:new Blob(['demo'],{type:'application/epub+zip'})});
  await c.enviarReal('x');assert.equal(nombre,'demo.epub');
});

test('El más rápido valida antes de elegir y libera la otra vía',async()=>{
  for(const ganador of ['P2P','AllDebrid']){
    const c=entorno(),est={corte:new AbortController(),carrera:true};let cortada=false,guardados=0;
    c._libDbHacer=async()=>{guardados++};
    const lento=(f,v)=>new Promise((ok,mal)=>v.corte.signal.addEventListener('abort',()=>{cortada=true;mal(v.corte.signal.reason)}));
    const rapido=async()=>new Response('PK...application/epub+zip'+'a'.repeat(600));
    c._libTorrent=ganador==='P2P'?lento:rapido;c._libDirecto=ganador==='P2P'?rapido:lento;
    c.bajando.set('x',est);
    await c._libBajar({id:'x',n:'Test'},torrent,est);
    assert.ok(cortada);assert.equal(guardados,1);assert.equal(c.bajados.get('x').fuente,'ePubLibre · '+ganador);
  }
});
test('Una respuesta HTML rápida no gana frente al EPUB válido',async()=>{
  const c=entorno(),est={corte:new AbortController(),carrera:true};
  c._libTorrent=async()=>new Response('<html>error</html>');
  c._libDirecto=async()=>{await new Promise(ok=>setImmediate(ok));return new Response('PK...application/epub+zip'+'a'.repeat(600))};
  c.bajando.set('x',est);
  await c._libBajar({id:'x',n:'Test'},torrent,est);
  assert.equal(c.bajados.get('x').fuente,'ePubLibre · P2P');
});
test('Preferencia local usa una o ambas vías según configuración',async()=>{
  const c=entorno(); c.localStorage={getItem:()=> '1'}; c._libApuntar([{id:'x',n:'Test'}]);
  c.libFuentes=async()=>({streams:[torrent]});
  let modo;
  c._libBajar=async(x,f,est)=>{modo=est;c.bajando.delete(x.id)};
  await c.libTocar('x');assert.equal(modo.carrera,true);
  c._adbClaveTorrents=()=>''; await c.libTocar('x');assert.equal(modo.directo,true);
});

test('AllDebrid pendiente y reintento tras recarga sin crear otra transferencia',async()=>{
  const datos=new Map(),localStorage={getItem:k=>datos.get(k),setItem:(k,v)=>datos.set(k,v)};
  const x={id:'ap:9',n:'Prueba',a:'Autora'};
  let envios=0,esperas=0;
  for(const primera of [true,false]){
    const c=entorno(),est={corte:new AbortController()};
    const enlace={},boton={};
    c._escHtml=String;
    c._fhAbrir=(id,html)=>{assert.equal(id,'lib-externo');assert.match(html,/Descargar EPUB/);return {querySelector:k=>k==='a'?enlace:boton}};
    c.localStorage=localStorage;c._libApuntar([x]);c.bajando.set(x.id,est);
    c.fetch=async(u,o)=>{
      const ok=data=>Response.json({status:'success',data});
      if(u.includes('/magnet/upload')){envios++;return ok({magnets:[{id:33,ready:true}]})}
      if(u.includes('/magnet/status')){assert.equal(o.body.get('id'),'33');return ok({magnets:{id:33,statusCode:4}})}
      if(u.includes('/magnet/files'))return ok({magnets:[{id:33,files:[{n:'test.epub',l:'l'}]}]});
      if(u.includes('/link/unlock'))return ok({delayed:47});
      if(u.includes('/link/delayed')){
        assert.equal(o.body.get('id'),'47');
        if(++esperas===1)return ok({status:1});
        return ok({status:2,link:'http://example.org/privado'});
      }
      assert.equal(u,'https://example.org/privado');
      if(primera)throw new TypeError('fetch');
      return new Response('PK...application/epub+zip'+'a'.repeat(600));
    };
    await c._libBajar(x,torrent,est);
    assert.equal(c.bajados.has(x.id),!primera);
    if(primera){
      assert.equal(enlace.href,'https://example.org/privado');
      assert.equal(typeof boton.onclick,'function');
      assert.equal(c._libHistorial()[0].mid,'33');
      assert.match(c._libHistorial()[0].mensaje,/navegador/);
      assert.doesNotMatch([...datos.values()].join(''),/privado|demo/);
    }else assert.equal(c._libHistorial().length,0);
  }
  assert.equal(envios,1);assert.equal(esperas,3);
});

test('El aviso Abrir solo aparece después de guardar y nunca si falta espacio',async()=>{
  for(const espacio of [true,false]){
    const c=entorno(),est={corte:new AbortController()};
    let guardado=false,hoja;
    Object.assign(c,{matchMedia:()=>({matches:true}),_escHtml:String,auArte:()=>'',_fhAbrir:(id,html,clase,cab)=>{assert.ok(guardado);hoja={html,cab}}});
    c._libDbHacer=async()=>{if(!espacio)throw new DOMException('quota','QuotaExceededError');guardado=true};
    c._libPedir=async()=>new Response('PK...application/epub+zip'+'a'.repeat(600));
    c.bajando.set('x',est);
    await c._libBajar({id:'x',n:'Prueba'},{formato:'EPUB',fuente:'Prueba'},est);
    assert.equal(c.bajados.has('x'),espacio);
    if(espacio){assert.equal(hoja.cab.tit,'Se ha descargado');assert.match(hoja.html,/>Abrir<\/button>/)}
    else {assert.equal(hoja,undefined);assert.match(c._libHistorial()[0].mensaje,/espacio/)}
  }
});

test('Si ambas vías fallan se conserva el rechazo de AllDebrid sin inventar un ID',async()=>{
  const c=entorno(),est={corte:new AbortController(),carrera:true};
  c.fetch=async()=>Response.json({status:'error',error:{code:'AUTH_BAD_APIKEY'}});
  c._libDirecto=async()=>{throw Error('webrtc')};
  c.bajando.set('x',est);
  await c._libBajar({id:'x',n:'Prueba'},torrent,est);
  const r=c._libHistorial()[0];assert.match(r.mensaje,/rechazado/);assert.equal(r.mid,undefined);
  assert.equal(c.bajados.size,0);
});

test('Importar el EPUB guardado desde el navegador no vuelve a llamar a AllDebrid',async()=>{
  const c=entorno(),input={},x={id:'ap:9',n:'Libro',l:''};
  const epub=new File(['PK\x03\x04...application/epub+zip'+'a'.repeat(600)],'libro.epub');
  let envios=0,guardados=0;
  c._libApuntar([x]);
  c.fetch=()=>{envios++;throw Error('red')};
  c.document={createElement:()=>input};input.click=()=>{};input.files=[epub];
  c._fhCerrar=()=>{};c._libDbHacer=async()=>guardados++;
  c._libAnotar(x.id,{externo:true,mid:'33'});
  c.libImportar(x.id);
  await input.onchange();
  assert.equal(guardados,1);assert.equal(envios,0);assert.equal(c._libHistorial().length,0);
  assert.equal(c.bajados.get(x.id).blob.type,'application/epub+zip');
  assert.equal(c.bajados.get(x.id).tam,epub.size);
  await assert.rejects(c._libArchivo(new File(['<html>'+'a'.repeat(600)],'falso.epub')),/roto/);
  await assert.rejects(c._libArchivo(new File([epub],'otro.zip')),/epub/);
});

test('Elejandría exige autor y título, escoge EPUB y limita las redirecciones',async t=>{
  const {enElejandria,urlArchivo,archivo}=await import('../supabase/functions/libros-addon/index.ts');
  const origen='https://www.elejandria.com', ruta='don-quijote-de-la-mancha/cervantes-miguel/77';
  const b={titulos:['Don Quijote de la Mancha'],autor:'Cervantes Saavedra, Miguel de'};
  let consultas=0;
  t.mock.method(globalThis,'fetch',async u=>{
    consultas++;
    if(u===origen+'/libros/d')return new Response(`<p><a href="${origen}/libro/${ruta}" title="Libro Don Quijote de la Mancha">DON QUIJOTE</a></p>
      <p><a href="${origen}/autor/cervantes-miguel/50">MIGUEL DE CERVANTES</a></p>`);
    if(u===origen+'/libro/'+ruta)return new Response(`<a href="${origen}/libro/descargar/${ruta}/20">PDF</a>
      <a href="${origen}/libro/descargar/${ruta}/1135"><span></span> Descargar en ePub</a>`);
    return Response.redirect('https://example.org/fuera.epub');
  });
  assert.deepEqual(await enElejandria({...b,autor:'Otro autor'}),[]);
  assert.deepEqual(await enElejandria({...b,titulos:['Don Juan']}),[]);
  const [f]=await enElejandria(b);
  assert.equal(await urlArchivo(f.archivo),origen+'/libro/link_descarga_libro/77/1135');
  assert.equal(await archivo(f.archivo),null);
  assert.equal(consultas,3);
  assert.equal(await urlArchivo('/archivo/elejandria/77~..%2F123/epub'),'');
});

test('Ganso y Pulpo solo admite EPUB del feed propio y distingue caída de catálogo vacío',async t=>{
  const {enGanso,urlArchivo,leerGanso}=await import('../supabase/functions/libros-addon/index.ts');
  const xml='<rss><channel><item><title><![CDATA[El árbol]]></title><dc:creator>María Luz</dc:creator><link>https://gansoypulpo.com/obra/</link><enclosure url="https://gansoypulpo.com/obra.epub"/></item></channel></rss>';
  t.mock.method(globalThis,'fetch',async()=>new Response(xml));
  const b={titulos:['El arbol'],autor:'Luz, María'};
  assert.throws(()=>leerGanso('<html>Error</html>'));
  assert.throws(()=>leerGanso(xml.replace('gansoypulpo.com/obra.epub','example.org/obra.epub')));
  assert.deepEqual(await enGanso({...b,autor:'Otro autor'}),[]);
  const [f]=await enGanso(b);
  assert.equal(await urlArchivo(f.archivo),'https://gansoypulpo.com/obra.epub');
  assert.equal(await urlArchivo('/archivo/ganso/otra.epub/epub'),'');
});
