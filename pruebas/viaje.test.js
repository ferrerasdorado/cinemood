// Comprueba los datos de la Máquina del tiempo (datos/viaje.json) y las paradas del viaje guiado (js/viaje.js)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..');
const D = JSON.parse(fs.readFileSync(path.join(raiz, 'datos/viaje.json'), 'utf8'));
const js = fs.readFileSync(path.join(raiz, 'js/viaje.js'), 'utf8');
const clave = p => (p.s ? 'tv' : '') + p.id;
const porId = new Map(D.pel.map(p => [clave(p), p]));

test('cada película tiene título, años en orden y clase válida', () => {
  for(const p of D.pel){
    assert.ok(p.t && typeof p.t === 'string', `sin título: ${p.id}`);
    assert.ok(Number.isInteger(p.a) && Number.isInteger(p.b) && p.a <= p.b, `años mal: ${p.t} ${p.a}-${p.b}`);
    assert.notStrictEqual(p.a, 0, `año 0 no existe: ${p.t}`);
    assert.ok(['p', 'f'].includes(p.c), `clase rara: ${p.t}`);
    if(p.c === 'p') assert.ok(p.b <= p.y, `«pasado» que pasa después de su estreno: ${p.t}`);
  }
});

test('los lugares tienen coordenadas reales y las películas del pasado tienen al menos uno', () => {
  for(const p of D.pel){
    for(const [n, la, lo] of p.l){
      assert.ok(n && la >= -90 && la <= 90 && lo >= -180 && lo <= 180, `lugar mal: ${p.t} ${n} ${la},${lo}`);
    }
    if(p.c === 'p') assert.ok(p.l.length > 0, `sin lugar: ${p.t}`);
  }
});

test('no hay películas repetidas', () => {
  assert.strictEqual(porId.size, D.pel.length);
});

test('las paradas del viaje guiado existen y su año cae dentro de la época de la película', () => {
  const bloque = js.slice(js.indexOf('const PARADAS = ['), js.indexOf('];', js.indexOf('const PARADAS = [')));
  const paradas = [...bloque.matchAll(/\{(mundo:'[\w-]+', )?id:(\d+), y:(-?\d+|Infinity)/g)].map(m => ({mundo: !!m[1], id: +m[2], y: m[3] === 'Infinity' ? Infinity : +m[3]}));
  assert.ok(paradas.length >= 30, 'pocas paradas');
  let anterior = -Infinity;
  for(const P of paradas){
    assert.ok(P.y >= anterior, `paradas fuera de orden en ${P.id}`); anterior = P.y;
    if(P.mundo){ assert.ok(D.mundos.some(m => m.pel.some(q => q.id === P.id && !q.s)), `mundo sin la película ${P.id}`); continue; }
    const p = porId.get(String(P.id));
    assert.ok(p, `parada sin película en los datos: ${P.id}`);
    assert.ok(P.y >= p.a && P.y <= p.b || Math.abs(P.y - p.a) <= 40, `año de la parada ${P.y} lejos de ${p.t} (${p.a}-${p.b})`);
  }
});

test('las otras épocas de un título están bien formadas', () => {
  let n = 0;
  for(const p of D.pel){
    for(const o of (p.o || [])){
      n++;
      const [a, b, c, l] = o;
      assert.ok(Number.isInteger(a) && Number.isInteger(b) && a <= b && a !== 0, `época extra mal: ${p.t}`);
      assert.ok(['p', 'f'].includes(c), `clase rara en época extra: ${p.t}`);
      assert.ok(Array.isArray(l) && l.length > 0, `época extra sin lugar: ${p.t}`);
      assert.ok(!(a <= p.b && b >= p.a), `época extra que se solapa con la principal: ${p.t}`);
    }
  }
  assert.ok(n >= 20, 'pocas épocas extra');
});

test('las series y los títulos clave están', () => {
  for(const k of ['105', '165', '218', '769', '597', 'tv1891', 'tv44217', 'tv65494', 'tv87108', 'tv4613']) assert.ok(porId.has(k), `falta ${k}`);
  assert.strictEqual(porId.get('165').a, 2015, 'Regreso al futuro II debe estar en 2015');
  assert.strictEqual(porId.get('105').a, 1955, 'Regreso al futuro debe estar en 1955');
});

test('la tierra en puntos está completa', () => {
  assert.ok(D.tierra.length > 8000 && D.tierra.length % 2 === 0);
  for(let i = 0; i < D.tierra.length; i += 2) assert.ok(Math.abs(D.tierra[i]) <= 900 && Math.abs(D.tierra[i+1]) <= 1800);
});
