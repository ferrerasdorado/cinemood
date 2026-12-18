// Calibración de «Para ti» con predicciones reales (js/prediccion.js), sin navegador.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), vm = require('vm'), path = require('path');

function cargar(){
  const nada = new Proxy(function(){}, {get:(t,k)=>k===Symbol.toPrimitive ? ()=>'' : nada, apply:()=>nada, construct:()=>nada});
  const ctx = {console, Math, JSON, Date, Number, String, Object, Array, Set, Map, Promise, Intl, setTimeout:()=>0, clearTimeout:()=>{},
    localStorage:{getItem:()=>null, setItem(){}, removeItem(){}}, document:nada, navigator:nada, location:nada,
    matchMedia:()=>({matches:false, addEventListener(){}}), addEventListener(){}, _TEMAS_ES:{}, _TEMAS_FUERA:new Set()};
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/prediccion.js'), 'utf8') + '\n;globalThis.__p = {_calPares, _calAjustar, _calMedir, _calReales, _notaEntrenar, _notaPredecir};', ctx);
  return ctx.__p;
}
const P = cargar();
function azar(semilla){ let s = semilla; return () => (s = (s*16807) % 2147483647) / 2147483647; }
// filas como las de mi_biblioteca: la predicción guardada y tu nota
function filas(n, sesgo, semilla, sesgoTerror){
  const r = azar(semilla);
  return [...Array(n)].map((_,i)=>{
    const g = r()<0.3 ? 27 : 18, b = 5 + r()*4;
    const real = Math.max(1, Math.min(10, Math.round(b + sesgo + (g===27 ? (sesgoTerror||0) : 0) + (r()-0.5)*1.2)));
    return {tipo: r()<0.5 ? 'movie' : 'tv', puntuacion: real, info:{g:[g]}, nota_prevista:{p: Math.round(b*10)/10, b, r: real, t: 1000+i}};
  });
}

test('las parejas se leen en orden y sin las que no tienen predicción o ya no tienen nota', ()=>{
  const fs_ = filas(5, 0, 1);
  fs_.push({tipo:'movie', puntuacion:8, info:{g:[18]}, nota_prevista:null});
  fs_.push({tipo:'movie', puntuacion:null, info:{g:[18]}, nota_prevista:{p:7, b:7, r:8, t:1}});
  fs_[0].nota_prevista.t = 99999;
  const pares = P._calPares(fs_);
  assert.equal(pares.length, 5);
  assert.equal(pares[pares.length-1].t, 99999);
});

test('si siempre puntúas por encima de lo previsto, el ajuste se activa y sube la nota (con tope de 0,5)', ()=>{
  const pares = P._calPares(filas(60, 1.2, 3));
  const m = P._calMedir(pares);
  assert.equal(m.on, true, JSON.stringify(m));
  assert.ok(m.con < m.sin - 0.10);
  const aj = P._calAjustar(pares)('movie', 18);
  assert.ok(aj > 0 && aj <= 0.5, String(aj));
});

test('sin desvío, el ajuste no se activa', ()=>{
  assert.equal(P._calMedir(P._calPares(filas(80, 0, 5))).on, false);
});

test('con menos de 30 parejas solo se recogen datos', ()=>{
  const m = P._calMedir(P._calPares(filas(29, 1.5, 7)));
  assert.equal(m.on, false); assert.equal(m.n, 29);
});

test('aprende desvíos por género: el terror baja y el drama no', ()=>{
  const aj = P._calAjustar(P._calPares(filas(120, 0, 9, -1.5)));
  assert.ok(aj('movie', 27) < -0.2, String(aj('movie', 27)));
  assert.ok(Math.abs(aj('movie', 18)) < 0.2, String(aj('movie', 18)));
});

test('la predicción con ajuste guarda también la nota sin ajuste (para no corregir dos veces)', ()=>{
  const muestras = [...Array(20)].map((_,i)=>({tipo:'movie', puntuacion: 5 + (i%5), info:{g:[18], y:2000, va:7, vc:100}}));
  const fit = P._notaEntrenar(muestras);
  const sin = P._notaPredecir(fit, 'movie', {g:[18], y:2000, va:7, vc:100});
  fit.calib = () => 0.4;
  const con = P._notaPredecir(fit, 'movie', {g:[18], y:2000, va:7, vc:100});
  assert.equal(con.base, sin.nota);
  assert.ok(Math.abs(con.nota - sin.nota - 0.4) < 1e-9);
  assert.equal(con.calib, 0.4);
});

test('«Predicciones reales» compara la nota que se vio con la que pusiste', ()=>{
  const r = P._calReales([{p:8, r:9}, {p:7, r:7}, {p:6, r:9}]);
  assert.equal(r.n, 3);
  assert.ok(Math.abs(r.err - 4/3) < 1e-9);
  assert.ok(Math.abs(r.cerca - 2/3) < 1e-9);
  assert.deepEqual({...P._calReales([])}, {n:0, err:null, cerca:null});
});
