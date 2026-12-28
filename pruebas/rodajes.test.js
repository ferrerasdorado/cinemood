// Comprueba los datos de Cine a tu alrededor (datos/rodajes.json) y de La cartelera del día que naciste (datos/cartelera.json),
// y que sus huellas (?v=) coinciden con lo que piden js/rodajes.js y js/cartelera.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const raiz = path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(raiz, f));
const huella = f => crypto.createHash('sha1').update(leer(f).toString('latin1').replace(/\r\n/g, '\n'), 'latin1').digest('hex').slice(0, 8);
const RD = JSON.parse(leer('datos/rodajes.json'));
const CT = JSON.parse(leer('datos/cartelera.json'));
const anio = new Date().getFullYear();

test('rodajes: cada lugar tiene coordenadas, nombre, clase, país y títulos válidos', () => {
  assert.ok(RD.l.length > 4000, 'muy pocos lugares');
  for(const l of RD.l){
    const [lat, lon, n, c, p, tipo, tit] = l;
    assert.ok(lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180, `coordenadas imposibles: ${n}`);
    assert.ok(n && typeof n === 'string', `lugar sin nombre en ${lat},${lon}`);
    assert.ok([0, 1, 2].includes(c), `clase rara: ${n}`);
    assert.ok(p === -1 || (Number.isInteger(p) && p >= 0 && p < RD.p.length), `país fuera de rango: ${n}`);
    assert.strictEqual(typeof tipo, 'string');
    assert.ok(Array.isArray(tit) && tit.length, `lugar sin títulos: ${n}`);
    for(const i of tit) assert.ok(Number.isInteger(i) && i >= 0 && i < RD.t.length, `título fuera de rango en ${n}`);
  }
});

test('rodajes: los títulos tienen id de TMDB, año y nombre, sin repetir', () => {
  const vistos = new Set();
  for(const t of RD.t){
    const [id, serie, y, nom, paises] = t;
    const k = (serie ? 'tv' : '') + id;
    assert.ok(!vistos.has(k), `repetido: ${nom}`); vistos.add(k);
    assert.ok(Number.isInteger(id) && id > 0, `id raro: ${nom}`);
    assert.ok([0, 1].includes(serie), `marca de serie rara: ${nom}`);
    assert.ok(y == null || (y >= 1874 && y <= anio), `año raro: ${nom} (${y})`);   // el cine más antiguo conservado es de 1874-1888
    assert.ok(nom && typeof nom === 'string', `sin título: ${id}`);
    if(paises) for(const p of paises) assert.ok(p >= 0 && p < RD.p.length, `país fuera de rango: ${nom}`);
  }
});

test('rodajes: las regiones no figuran como sitio exacto', () => {
  const raros = RD.l.filter(l => l[3] === 0 && /cordillera|sujeto federal|estado federado|provincia|comunidad autónoma|condado/i.test(l[5]));
  assert.deepStrictEqual(raros.map(l => l[2]), []);
});

test('rodajes: títulos clave con sus lugares', () => {
  const lugaresDe = (id, serie) => {
    const i = RD.t.findIndex(t => t[0] === id && t[1] === (serie ? 1 : 0));
    assert.ok(i >= 0, `falta el título ${id}`);
    return RD.l.filter(l => l[6].includes(i)).map(l => l[2]);
  };
  assert.ok(lugaresDe(671, false).some(n => /Leavesden/.test(n)), 'Harry Potter y la piedra filosofal sin Leavesden');
  assert.ok(lugaresDe(1399, true).includes('Dubrovnik'), 'Juego de tronos sin Dubrovnik');
  assert.ok(lugaresDe(1399, true).includes('Gaztelugatxe'), 'Juego de tronos sin Gaztelugatxe');
  assert.ok(lugaresDe(71446, true).includes('Nuevos Ministerios'), 'La casa de papel sin Nuevos Ministerios');
  assert.ok(lugaresDe(11, false).includes('Tikal'), 'La guerra de las galaxias sin Tikal');
});

test('rodajes: no hay programas de televisión (solo ficción)', () => {
  const nombres = new Set(RD.t.filter(t => t[1]).map(t => t[3].toLowerCase()));
  for(const n of ['telediario', 'el hormiguero', 'saturday night live', 'top gear', 'the grand tour', 'operación triunfo', 'the oprah winfrey show', 'planeta tierra'])
    assert.ok(!nombres.has(n), `se coló ${n}`);
});

test('rodajes: costas en décimas de grado', () => {
  assert.ok(Array.isArray(RD.costa) && RD.costa.length > 100);
  for(const r of RD.costa){
    assert.ok(r.length % 2 === 0 && r.length >= 8);
    for(let i = 0; i < r.length; i += 2) assert.ok(Math.abs(r[i]) <= 900 && Math.abs(r[i + 1]) <= 1800, 'punto de costa fuera del mundo');
  }
});

test('cartelera: Óscar a mejor película por año, sin huecos', () => {
  const ys = Object.keys(CT.oscar).map(Number).sort((a, b) => a - b);
  assert.strictEqual(ys[0], 1928);
  // la clave es el año anterior a la gala; en 1933 no hubo gala (se pasó de noviembre de 1932 a marzo de 1934)
  for(let y = ys[0]; y <= ys[ys.length - 1]; y++) if(y !== 1932) assert.ok(CT.oscar[y], `falta el Óscar de ${y}`);
  for(const y of ys){ const [id, t] = CT.oscar[y]; assert.ok(Number.isInteger(id) && id > 0 && t, `Óscar raro en ${y}`); }
  assert.strictEqual(CT.oscar[1943][0], 289, 'Casablanca (gala de 1944)');
  assert.strictEqual(CT.oscar[1997][0], 597, 'Titanic');
  assert.strictEqual(CT.oscar[1999][0], 14, 'American Beauty');
  assert.strictEqual(CT.oscar[2023][0], 872585, 'Oppenheimer');
});

test('las huellas de los datos coinciden con lo que piden los scripts', () => {
  assert.ok(leer('js/rodajes.js').toString().includes(`datos/rodajes.json?v=${huella('datos/rodajes.json')}`), 'rodajes.json sin versionar: python herramientas/versionar.py');
  assert.ok(leer('js/cartelera.js').toString().includes(`datos/cartelera.json?v=${huella('datos/cartelera.json')}`), 'cartelera.json sin versionar: python herramientas/versionar.py');
  const html = leer('index.html').toString();
  for(const f of ['js/rodajes.js', 'js/cartelera.js', 'css/experiencias.css', 'js/ficha.js'])
    assert.ok(html.includes(`${f}?v=${huella(f)}`), `${f} sin versionar en index.html`);
});
