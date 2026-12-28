// Comprueba los datos del Calendario de la ficción (datos/ficcion.json), El cielo de tu cine (datos/cielo.json)
// y que las huellas (?v=) de esos datos coinciden con lo que piden js/ficcion.js y js/cielo.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const raiz = path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(raiz, f));
const FC = JSON.parse(leer('datos/ficcion.json'));
const CI = JSON.parse(leer('datos/cielo.json'));
const huella = f => crypto.createHash('sha1').update(leer(f).toString('latin1').replace(/\r\n/g, '\n'), 'latin1').digest('hex').slice(0, 8);
const DIAS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

test('calendario: cada título tiene id, título, año de estreno y fechas válidas', () => {
  const vistos = new Set();
  for(const t of FC.titulos){
    const k = (t.s ? 'tv' : '') + t.id;
    assert.ok(!vistos.has(k), `repetido: ${t.t}`); vistos.add(k);
    assert.ok(Number.isInteger(t.id) && t.id > 0, `id raro: ${t.t}`);
    assert.ok(t.t && typeof t.t === 'string', `sin título: ${t.id}`);
    assert.ok(Number.isInteger(t.e) && t.e >= 1900 && t.e <= 2026, `estreno raro: ${t.t}`);
    assert.ok(Array.isArray(t.f) && t.f.length, `sin fechas: ${t.t}`);
    for(const f of t.f){
      const [m, d] = f, y = f.length === 4 ? f[2] : null, txt = f[f.length - 1];   // sin año: [mes, día, texto]
      assert.ok(m >= 1 && m <= 12 && d >= 1 && d <= DIAS[m - 1], `fecha imposible en ${t.t}: ${m}/${d}`);
      if(y != null) assert.ok(Number.isInteger(y) && y !== 0, `año raro en ${t.t}`);
      if(y != null && m === 2 && d === 29) assert.ok(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0), `29 de febrero en año no bisiesto: ${t.t}`);
      assert.ok(txt && txt.length > 10 && txt.length < 160, `texto raro en ${t.t}`);
    }
  }
});

test('calendario: están las fechas más conocidas', () => {
  const tiene = (id, m, d, y) => FC.titulos.some(t => t.id === id && !t.s && t.f.some(f => f[0] === m && f[1] === d && (y === undefined || (f.length === 4 && f[2] === y))));
  assert.ok(tiene(562, 12, 24), 'La jungla de cristal, 24 de diciembre');
  assert.ok(tiene(137, 2, 2), 'Atrapado en el tiempo, 2 de febrero');
  assert.ok(tiene(165, 10, 21, 2015), 'Regreso al futuro II, 21 de octubre de 2015');
  assert.ok(tiene(105, 11, 5, 1955), 'Regreso al futuro, 5 de noviembre de 1955');
  assert.ok(tiene(602, 7, 4), 'Independence Day, 4 de julio');
});

test('calendario: los enlaces a la Máquina del tiempo existen', () => {
  const V = JSON.parse(leer('datos/viaje.json'));
  const claves = new Set(V.pel.map(p => (p.s ? 'tv' : '') + p.id));
  for(const t of FC.titulos.filter(t => t.vr)){
    assert.ok(claves.has((t.s ? 'tv' : '') + t.id), `${t.t} enlaza a la Máquina del tiempo y no está allí`);
    for(const [a, b] of t.vr) assert.ok(a <= b, `épocas al revés: ${t.t}`);
  }
});

test('cielo: constelaciones con nombre único, entre 3 y 14 películas, sin repetir', () => {
  const nombres = new Set(), ids = new Set();
  assert.ok(CI.c.length >= 60, 'pocas constelaciones');
  for(const c of CI.c){
    assert.ok(!ids.has(c.id), `id repetido: ${c.id}`); ids.add(c.id);
    assert.ok(c.n && !nombres.has(c.n), `nombre vacío o repetido: ${c.n}`); nombres.add(c.n);
    assert.ok(c.p.length >= 3 && c.p.length <= 14, `${c.n}: ${c.p.length} películas`);
    assert.strictEqual(new Set(c.p.map(p => p[0])).size, c.p.length, `${c.n}: película repetida`);
    for(const [id, y, t] of c.p){
      assert.ok(Number.isInteger(id) && id > 0, `${c.n}: id raro`);
      assert.ok(y >= 1895 && y <= 2026, `${c.n}: año raro en ${t}`);
      assert.ok(t && !/\(película/i.test(t), `${c.n}: título raro «${t}»`);
    }
  }
});

test('cielo: directores clave con sus películas', () => {
  const de = n => CI.c.find(c => c.n === n);
  const nolan = de('Nolan'); assert.ok(nolan, 'falta Nolan');
  for(const id of [155, 27205, 157336, 872585]) assert.ok(nolan.p.some(p => p[0] === id), `a Nolan le falta ${id}`);
  assert.ok(de('Tarantino').p.some(p => p[0] === 680), 'a Tarantino le falta Pulp Fiction');
  assert.ok(!de('Cameron').p.some(p => p[0] === 24982), 'Cameron no debe llevar el documental');
  assert.ok(de('Pixar').p.some(p => p[0] === 862), 'a Pixar le falta Toy Story');
});

test('las huellas de los datos coinciden con lo que piden los scripts', () => {
  assert.ok(leer('js/ficcion.js').toString().includes(`datos/ficcion.json?v=${huella('datos/ficcion.json')}`), 'ficcion.json sin versionar: python herramientas/versionar.py');
  assert.ok(leer('js/cielo.js').toString().includes(`datos/cielo.json?v=${huella('datos/cielo.json')}`), 'cielo.json sin versionar: python herramientas/versionar.py');
  const html = leer('index.html').toString();
  for(const f of ['css/experiencias.css', 'js/experiencias.js', 'js/ficcion.js', 'js/sensaciones.js', 'js/cielo.js'])
    assert.ok(html.includes(`${f}?v=${huella(f)}`), `${f} sin versionar en index.html: python herramientas/versionar.py`);
});
