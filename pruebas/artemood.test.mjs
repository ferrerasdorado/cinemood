// ArteMood: que los datos de los cuadros estén bien hechos (índices, imágenes de Commons, fichas) y que no se cuele
// ninguna obra con derechos de autor; y que las direcciones de las imágenes salgan como las sirve Wikimedia Commons.
import test from 'node:test';
import A from 'node:assert';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const leer = r => JSON.parse(readFileSync(new URL('../datos/arte/' + r, import.meta.url), 'utf8'));
const J = leer('obras.json');
const fuente = readFileSync(new URL('../js/artemood.js', import.meta.url), 'utf8');

test('obras.json: cada cuadro con imagen de Commons, museo, pintor e índices válidos', () => {
  A.ok(J.o.length > 30000, 'faltan cuadros: ' + J.o.length);
  const vistos = new Set();
  for (const o of J.o) {
    const [q, n, a, y, m, f, h, sl, mov, gen, bits, temas, mil] = o;
    A.ok(Number.isInteger(q) && !vistos.has(q), 'Q repetido o raro: ' + q); vistos.add(q);
    A.ok(n && typeof n === 'string', 'sin título: ' + q);
    A.ok(a === -1 || (a >= 0 && a < J.pintores.length), 'pintor fuera de rango: ' + q);
    A.ok(m >= 0 && m < J.museos.length, 'museo fuera de rango: ' + q);
    A.ok(/\.(jpe?g|png|webp)$/i.test(f) && !/\s/.test(f), 'archivo raro: ' + f);
    A.strictEqual(h, createHash('md5').update(f).digest('hex').slice(0, 2), 'carpeta de Commons mal calculada: ' + f);
    A.ok(!y || (y > 0 && y < 1950), 'año raro: ' + q + ' ' + y);   // hay retratos de momias del siglo II
    A.ok(mov.every(i => i < J.movs.length) && gen.every(i => i < J.gens.length) && temas.every(i => i < J.temas.length), 'índice fuera de rango: ' + q);
    A.ok(bits >= 0 && bits < (1 << J.animos.length) && (mil === 0 || mil === 1));
  }
  A.ok(J.cine.every(q => vistos.has(q)), 'un cuadro de película que no está');
});

test('solo obras libres: ningún pintor muerto hace menos de 80 años', () => {
  const tope = new Date().getFullYear() - 81;
  for (const p of J.pintores) A.ok(!p[3] || p[3] <= tope, `${p[1]} murió en ${p[3]}`);
  const nombres = new Set(J.pintores.map(p => p[1]));
  for (const n of ['Pablo Picasso', 'Salvador Dalí', 'Joan Miró', 'Henri Matisse', 'Andy Warhol']) A.ok(!nombres.has(n), n + ' no debería estar');
});

test('los cuadros que tienen que estar, con sus datos', () => {
  const por = q => J.o.find(o => o[0] === q);
  const meninas = por(208758), gioconda = por(12418);
  A.ok(meninas && gioconda, 'faltan Las Meninas o La Gioconda');
  A.strictEqual(J.pintores[meninas[2]][1], 'Diego Velázquez');
  A.strictEqual(J.museos[meninas[4]].n, 'Museo del Prado');
  A.strictEqual(meninas[3], 1656); A.strictEqual(meninas[12], 1);
  const F = leer(`fichas-${208758 % 32}.json`)[208758];
  A.strictEqual(F.al, 318); A.strictEqual(F.an, 276); A.ok(F.wiki, 'sin artículo en español'); A.ok(F.d.length > 5, 'sin «qué aparece»');
  A.ok(J.o.filter(o => o[12]).length > 400, 'faltan de las 1001');
  for (const m of J.museos) A.ok(m.n && (m.la || m.lo), 'museo sin nombre o sin sitio: ' + JSON.stringify(m));
});

test('fichas: cada una en su trozo y de un cuadro que existe', () => {
  const qs = new Set(J.o.map(o => o[0]));
  let n = 0;
  for (let k = 0; k < 32; k++) for (const [q, f] of Object.entries(leer(`fichas-${k}.json`))) {
    A.strictEqual(q % 32, k); A.ok(qs.has(+q), 'ficha de un cuadro que no está: ' + q);
    A.ok(!f.m || f.m.every(i => i < J.museos.length)); if (f.wiki || f.wen) n++;
  }
  A.ok(n > 5000, 'pocas fichas con artículo: ' + n);
});

test('direcciones de las imágenes como las sirve Commons', () => {
  const trozo = fuente.slice(fuente.indexOf('    const _arRuta ='), fuente.indexOf('    // Si Commons no da ese tamaño'));
  const { arImg } = vm.runInNewContext(trozo + '; ({arImg})', { encodeURIComponent });
  const x = { f: 'Las_Meninas,_by_Diego_Velázquez,_from_Prado_in_Google_Earth.jpg', h: '31' };
  A.strictEqual(arImg(x), 'https://upload.wikimedia.org/wikipedia/commons/3/31/Las_Meninas%2C_by_Diego_Vel%C3%A1zquez%2C_from_Prado_in_Google_Earth.jpg');
  A.strictEqual(arImg(x, 330), 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/31/Las_Meninas%2C_by_Diego_Vel%C3%A1zquez%2C_from_Prado_in_Google_Earth.jpg/330px-Las_Meninas%2C_by_Diego_Vel%C3%A1zquez%2C_from_Prado_in_Google_Earth.jpg');
  // Solo anchos que Commons sirve
  for (const w of fuente.matchAll(/arImg\([^,()]+,\s*(\d+)\)|_arImgTag\([^,()]+,\s*(\d+)/g)) A.ok([330, 960, 1280, 1920, 3840].includes(+(w[1] || w[2])), 'ancho que Commons no sirve: ' + w[0]);
});
