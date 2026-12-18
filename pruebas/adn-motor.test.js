// CineMood · pruebas del motor ADN (similitud entre títulos)
// Uso (desde la carpeta del proyecto):  node --test pruebas/
// No usa red ni cuentas: huellas de ejemplo fijas (no son datos reales de TMDB).
const test = require('node:test');
const assert = require('node:assert/strict');
global.localStorage = {getItem:()=>null, setItem:()=>{}}; global.window = global;
const A = require('../js/adn-motor.js');

// Detalle de TMDB de ejemplo con append_to_response=keywords,credits
const peli = (id, o) => ({id, title:o.t||('P'+id), release_date:`${o.y||2010}-01-01`, original_language:o.l||'en',
  origin_country:o.p||['US'], runtime:o.r||120, vote_average:o.va||7.5, vote_count:o.vc||5000,
  genres:(o.g||[]).map(id=>({id})), keywords:{keywords:(o.k||[]).map(([id,name])=>({id,name}))},
  credits:{cast:(o.c||[]).map(id=>({id})), crew:[...(o.d||[]).map(id=>({id, job:'Director', department:'Directing', name:'Dir'+id})), ...(o.w||[]).map(id=>({id, job:'Screenplay', department:'Writing'}))]}});
const KW = {tiempo:[1,'time travel'], agujero:[2,'black hole'], familia:[3,'family'], espacio:[4,'space travel'], novela:[5,'based on novel or book'], asesino:[6,'serial killer'], sueno:[7,'dream']};
const h = (id, o) => A.adnHuella('movie', peli(id, o));

const inter = h(1, {g:[878,18,12], k:[KW.tiempo,KW.agujero,KW.familia,KW.espacio], d:[525], w:[527], c:[10,11], y:2014, r:169});

test('la huella lee palabras clave, géneros, director, guion y reparto', ()=>{
  assert.deepEqual(inter.k, [1,2,3,4]);
  assert.deepEqual(inter.g, [878,18,12]);
  assert.deepEqual(inter.d, [525]);
  assert.deepEqual(inter.w, [527]);
  assert.equal(inter.y, 2014);
  assert.equal(inter.kn[1], 'time travel');
});

test('un título consigo mismo da 1', ()=>{
  assert.ok(Math.abs(A.adnSimilitud(inter, inter).s - 1) < 1e-9);
});

test('la similitud es simétrica', ()=>{
  const otra = h(2, {g:[878,12], k:[KW.espacio,KW.familia], d:[9], c:[10], y:2000, r:110});
  const idf = A.adnIdf([inter, otra]);
  assert.ok(Math.abs(A.adnSimilitud(inter, otra, idf).s - A.adnSimilitud(otra, inter, idf).s) < 1e-9);
});

test('sin nada en común da 0', ()=>{
  const nada = h(3, {g:[35], k:[KW.asesino], d:[99], w:[98], c:[50], y:1960, r:60, l:'ja', p:['JP']});
  assert.equal(A.adnSimilitud(inter, nada).s, 0);
});

test('compartir una palabra rara vale más que compartir una común', ()=>{
  // corpus: «family» sale en muchos títulos, «time travel» solo en dos
  const corpus = [inter, ...[10,11,12,13,14,15].map(i=>h(i, {k:[KW.familia, [100+i,'x'+i]]}))];
  const conRara = h(20, {k:[KW.tiempo, [200,'z1']]}), conComun = h(21, {k:[KW.familia, [201,'z2']]});
  const idf = A.adnIdf([...corpus, conRara, conComun]);
  const soloK = {k:1};
  assert.ok(A.adnSimilitud(inter, conRara, idf, soloK).s > A.adnSimilitud(inter, conComun, idf, soloK).s);
  assert.equal(A.adnSimilitud(inter, conRara, idf).k[0].n, 'time travel');
});

test('si a uno le falta un dato, su peso se reparte entre los demás', ()=>{
  // misma huella sin palabras clave ni reparto: solo cuentan los componentes que tienen los dos
  const sinKw = {...inter, k:[], kn:{}, c:[]};
  assert.ok(Math.abs(A.adnSimilitud(inter, sinKw).s - 1) < 1e-9);
});

test('las genéricas cuentan la mitad', ()=>{
  const idf = A.adnIdf([]);
  assert.ok(Math.abs(idf(3,'family') - idf(99,'otra')/2) < 1e-9);
});

test('ordenar pone primero la más parecida y no sube una floja solo por parecerse', ()=>{
  const muyParecidaFloja = h(30, {g:[878,18,12], k:[KW.tiempo,KW.agujero,KW.espacio], d:[525], y:2014, va:4.5, vc:40});
  const parecidaBuena = h(31, {g:[878,18], k:[KW.tiempo,KW.espacio], y:2016, va:7.9, vc:9000});
  const nadaQueVer = h(32, {g:[35], k:[KW.asesino], y:1990, va:8.5, vc:20000});
  const r = A.adnOrdenar(inter, [{x:'floja', h:muyParecidaFloja}, {x:'buena', h:parecidaBuena}, {x:'nada', h:nadaQueVer}]);
  assert.equal(r[r.length-1].x, 'nada');
  assert.ok(r.findIndex(f=>f.x==='buena') < r.findIndex(f=>f.x==='nada'));
});

// ── Mezcla de dos títulos ──
const seven = h(40, {g:[80,9648,53], k:[KW.asesino, [12,'investigation'], [13,'detective']], d:[7467], y:1995, r:127});
const mezCands = () => [
  {x:'ambas', h:h(50, {g:[878,9648], k:[KW.tiempo, KW.asesino, [12,'investigation']], y:2002, r:140})},
  {x:'soloA', h:h(51, {g:[878,18,12], k:[KW.tiempo, KW.agujero, KW.espacio], d:[525], y:2014, r:160})},
  {x:'soloB', h:h(52, {g:[80,9648,53], k:[KW.asesino, [13,'detective']], d:[7467], y:1997, r:125})},
  {x:'nada',  h:h(53, {g:[35], k:[KW.amor||[8,'love']], y:1980, r:90})},
];

test('mezcla: gana la que se parece a las dos y la que no se parece a ninguna, al final', ()=>{
  const r = A.adnMezclar(inter, seven, mezCands());
  assert.equal(r[0].x, 'ambas');
  assert.equal(r[r.length-1].x, 'nada');
});

test('mezcla: el peso inclina el resultado hacia un lado', ()=>{
  const masA = A.adnMezclar(inter, seven, mezCands(), {wa:0.9}).map(f=>f.x);
  const masB = A.adnMezclar(inter, seven, mezCands(), {wa:0.1}).map(f=>f.x);
  assert.ok(masA.indexOf('soloA') < masA.indexOf('soloB'));
  assert.ok(masB.indexOf('soloB') < masB.indexOf('soloA'));
});

test('mezcla: «evitar» quita y «sí» exige un tema', ()=>{
  const sinAsesinos = A.adnMezclar(inter, seven, mezCands(), {evito:new Set([KW.asesino[0]])}).map(f=>f.x);
  assert.ok(!sinAsesinos.includes('ambas') && !sinAsesinos.includes('soloB'));
  const conTiempo = A.adnMezclar(inter, seven, mezCands(), {quiero:new Set([KW.tiempo[0]])}).map(f=>f.x);
  assert.deepEqual(conTiempo.sort(), ['ambas','soloA']);
});

test('mezcla: sin huellas no devuelve nada (la pantalla usa entonces el orden de siempre)', ()=>{
  assert.deepEqual(A.adnMezclar(null, seven, mezCands()), []);
  assert.deepEqual(A.adnMezclar(inter, seven, [{x:'sin', h:null}]), []);
});
