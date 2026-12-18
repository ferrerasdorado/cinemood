// Bloque 4 del ADN: los temas (palabras clave de TMDB) dentro de la nota «Para ti».
// Carga js/prediccion.js en un contexto aislado (sin navegador) y lo prueba con notas inventadas.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), vm = require('vm'), path = require('path');

function cargar(){
  const nada = new Proxy(function(){}, {get:(t,k)=>k===Symbol.toPrimitive ? ()=>'' : nada, apply:()=>nada, construct:()=>nada});
  const almacen = {};
  const ctx = {console, Math, JSON, Date, Number, String, Object, Array, Set, Map, Promise, Intl, setTimeout:()=>0, clearTimeout:()=>{},
    localStorage:{getItem:k=>almacen[k]??null, setItem:(k,v)=>{ almacen[k]=String(v); }, removeItem:k=>{ delete almacen[k]; }},
    document:nada, navigator:nada, location:nada, matchMedia:()=>({matches:false, addEventListener(){}}), addEventListener(){},
    _TEMAS_ES:{'time travel':'viajes en el tiempo', 'zombie':'zombis', 'family':'familia', 'police':'policía', 'dragon':'dragones'},
    _TEMAS_FUERA:new Set(['sequel'])};
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/prediccion.js'), 'utf8') + '\n;globalThis.__p = {_notaEntrenar, _notaPredecir, _notaTemasMedir, _notaRasgos, _notaSinTemas};', ctx);
  return ctx.__p;
}
const P = cargar();

// Generador determinista (sin Math.random, para que la prueba dé siempre lo mismo)
function azar(semilla){ let s = semilla; return () => (s = (s*16807) % 2147483647) / 2147483647; }
const TEMAS = [[1,'time travel'],[2,'zombie'],[3,'family'],[4,'police'],[5,'dragon']];
function muestras(n, explican, semilla){
  const r = azar(semilla), xs = [];
  for(let i=0; i<n; i++){
    const k = TEMAS.filter(()=>r()<0.35);
    const g = [[28,18,35,878][Math.floor(r()*4)]];
    let nota = 6.5 + (r()-0.5)*2;
    if(explican){ if(k.some(t=>t[0]===1)) nota += 2.5; if(k.some(t=>t[0]===2)) nota -= 2.5; }
    xs.push({tipo:'movie', puntuacion: Math.max(1, Math.min(10, Math.round(nota*2)/2)), info:{v:2, g, y:2000+Math.floor(r()*20), l:'en', p:['US'], va:7, vc:500, r:110, d:{id:100+i}, a:[], s:null, k}});
  }
  return xs;
}

test('si tus notas dependen de los temas, la medición los activa y el error baja', ()=>{
  const d = P._notaTemasMedir(muestras(80, true, 7));
  assert.ok(d, 'hay medición');
  assert.equal(d.on, true);
  assert.ok(d.con < d.sin - 0.02, `con temas ${d.con} < sin temas ${d.sin}`);
});

test('si los temas no tienen que ver con tus notas, se quedan fuera', ()=>{
  const d = P._notaTemasMedir(muestras(80, false, 11));
  assert.ok(d);
  assert.equal(d.on, false);
});

test('con temas, el modelo sube lo que te encanta y baja lo que no', ()=>{
  const fit = P._notaEntrenar(muestras(80, true, 7), {temas:true});
  const base = {v:2, g:[18], y:2010, l:'en', p:['US'], va:7, vc:500, r:110, d:{id:9999}, a:[], s:null};
  const viaje = P._notaPredecir(fit, 'movie', {...base, k:[[1,'time travel']]});
  const zombi = P._notaPredecir(fit, 'movie', {...base, k:[[2,'zombie']]});
  assert.ok(viaje.nota - zombi.nota > 1, `${viaje.nota} frente a ${zombi.nota}`);
  assert.ok(viaje.partes.some(p=>p.k==='k1' && p.a>0));
  assert.equal(fit.kn[1], 'viajes en el tiempo');
});

test('sin temas activados, el modelo es el de siempre (no los mira)', ()=>{
  const xs = muestras(80, true, 7);
  const fit = P._notaEntrenar(xs);
  assert.equal(fit.temas, false);
  assert.ok(!Object.keys(fit.ef).some(k=>k[0]==='k'));
  const base = {v:2, g:[18], y:2010, l:'en', p:['US'], va:7, vc:500, r:110, d:{id:9999}, a:[], s:null};
  assert.equal(P._notaPredecir(fit, 'movie', {...base, k:[[1,'time travel']]}).nota, P._notaPredecir(fit, 'movie', {...base, k:[[2,'zombie']]}).nota);
});

test('un tema sin nombre en español o en menos de 3 títulos no cuenta', ()=>{
  const r = P._notaRasgos('movie', {k:[[1,'time travel'],[77,'untranslated thing']]}, true);
  assert.deepEqual([...r.k], ['k1']);
  const xs = muestras(40, true, 3).map(x=>({...x, info:{...x.info, k:[]}}));
  xs[0].info.k = [[5,'dragon']]; xs[1].info.k = [[5,'dragon']];
  const fit = P._notaEntrenar(xs, {temas:true});
  assert.ok(!('k5' in fit.ef), 'con solo 2 títulos no aprende nada del tema');
});

test('pocas notas o sin temas guardados: no se mide (se queda como está)', ()=>{
  assert.equal(P._notaTemasMedir(muestras(20, true, 5)), null);
  const viejas = muestras(60, true, 5).map(x=>{ const {k, ...resto} = x.info; return {...x, info:resto}; });
  assert.equal(P._notaTemasMedir(viejas), null);
  assert.equal(P._notaSinTemas(viejas[0].info), true);
});
