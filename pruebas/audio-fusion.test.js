const test = require('node:test'), A = require('node:assert');
const {auFusionar:F, auHuella:H} = require('../js/audio-fusion.js');
const pr = (s,t,x)=>({v:{s, d:3000, t, ...x}, t}), r = (clave, valor, t, borrado=false)=>({clave, valor, borrado, t});
test('primera vez: une lo de los dos sitios y no borra nada', ()=>{
  const x = F({'guardados:1':{v:{id:'1'}}}, {}, [r('guardados:2',{id:'2'},5)], 100);
  A.deepEqual(x.aplicar['guardados:2'].v, {id:'2'}); A.deepEqual(x.subir.map(y=>y.clave), ['guardados:1']); A.ok(!x.subir.some(y=>y.borrado));
});
test('nada cambió: ni sube ni aplica', ()=>{ const v = {id:'1'}, x = F({'guardados:1':{v}}, {'guardados:1':H('guardados:1',v)}, [r('guardados:1',{id:'1'},5)], 9); A.deepEqual([x.subir, x.aplicar], [[],{}]); });
test('progreso en los dos: gana el más reciente', ()=>{
  const b = {'prog:1':H('prog:1',{s:10,d:3000})};
  A.equal(F({'prog:1':pr(50,100)}, b, [r('prog:1',{s:900,d:3000,t:200},200)], 300).aplicar['prog:1'].v.s, 900);
  const y = F({'prog:1':pr(950,250)}, b, [r('prog:1',{s:900,d:3000,t:200},200)], 300); A.deepEqual(y.aplicar, {}); A.equal(y.subir[0].valor.s, 950);
});
test('quitado aquí: se avisa a la cuenta', ()=>{ const x = F({}, {'guardados:1':'x'}, [], 9); A.deepEqual(x.subir, [{clave:'guardados:1', valor:null, borrado:true, t:9}]); A.deepEqual(x.base, {}); });
test('quitado fuera: se quita aquí, y no se vuelve a subir', ()=>{ const v = {id:'1'}, x = F({'guardados:1':{v}}, {'guardados:1':H('guardados:1',v)}, [r('guardados:1',null,5,true)], 9); A.equal(x.aplicar['guardados:1'], null); A.deepEqual(x.subir, []); A.deepEqual(x.base, {}); });
test('quitado en los dos: silencio', ()=>{ const x = F({}, {'guardados:1':'x'}, [r('guardados:1',null,5,true)], 9); A.deepEqual([x.subir, x.aplicar, x.base], [[],{},{}]); });
test('quitado aquí y tocado fuera: gana quitar', ()=>{ const x = F({}, {'guardados:1':'x'}, [r('guardados:1',{id:'1',z:1},5)], 9); A.equal(x.subir[0].borrado, true); A.deepEqual(x.aplicar, {}); });
test('gustos: el valor más alto de cada tema', ()=>{ const x = F({'gpod:_':{v:{1:5,2:1}}}, {}, [r('gpod:_',{1:2,3:7},5)], 9); A.deepEqual(x.aplicar['gpod:_'].v, {1:5,2:1,3:7}); A.deepEqual(x.subir[0].valor, {1:5,2:1,3:7}); });
test('el orden de las claves que devuelve Postgres no cuenta', ()=>A.equal(H('cola:_',[{a:1,b:2}]), H('cola:_',[{b:2,a:1}])));
test('dos aparatos acaban igual', ()=>{
  let nube = {}, t = 1; const D = [{l:{}, b:{}}, {l:{}, b:{}}];
  const sinc = d=>{ const x = F(d.l, d.b, Object.values(nube), ++t); for(const k in x.aplicar){ if(x.aplicar[k]) d.l[k] = x.aplicar[k]; else delete d.l[k]; } d.b = x.base; x.subir.forEach(s=>nube[s.clave] = JSON.parse(JSON.stringify(s))); };
  let s = 7; const az = n=>(s = (s*16807)%2147483647)%n;
  for(let i=0;i<600;i++){ const d = D[az(2)], k = (az(2)?'prog:':'guardados:')+az(6); ++t; if(az(4)) d.l[k] = k[0]==='p' ? pr(az(3000),t) : {v:{id:k,n:az(3)},t}; else delete d.l[k]; if(!az(3)) sinc(d); }
  sinc(D[0]); sinc(D[1]); sinc(D[0]); sinc(D[1]);
  const foto = d=>Object.keys(d.l).sort().map(k=>k+H(k,d.l[k].v)); A.deepEqual(foto(D[0]), foto(D[1]));
});
