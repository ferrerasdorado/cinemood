import {addon,urlArchivo} from './index.ts';
import assert from 'node:assert/strict';
const h='a'.repeat(32);
const html='<table><tr>'+['<a href="edition.php">The Lost Key</a>','Nora','','2020','English','','','EPUB','<a href="ads.php?md5='+h+'">File</a>'].map(x=>'<td>'+x+'</td>').join('')+'</tr></table>';
const row={info_hash:'b'.repeat(40),category:601,size:'140000',name:'The Lost Key.epub'};
globalThis.fetch=async input=>{
 const u=new URL(String(input));
 if(u.hostname==='apibay.org')return Response.json([row,{...row,category:200},{...row,info_hash:'xx'}]);
 if(u.pathname==='/ads.php')return new Response('<a href="/get.php?md5='+h+'&amp;key=demo">Get</a>');
 return new Response(html)
};
const r=await addon('/catalog/libro/internacional/search=The%20Lost%20Key.json');
assert.equal(r.estado,200);
assert.deepEqual(r.cuerpo.streams.map(x=>x.fuente),['LibGen','The Pirate Bay']);
assert.equal(await urlArchivo(r.cuerpo.streams[0].archivo),'https://libgen.li/get.php?md5='+h+'&key=demo');
globalThis.fetch=async()=>new Response('error',{status:503});
const e=await addon('/catalog/libro/internacional/search=Example.json');
assert.equal(e.cuerpo.fallos.length,2);
console.log('OK catálogo simulado');
