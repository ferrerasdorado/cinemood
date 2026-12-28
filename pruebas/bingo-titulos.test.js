// BingoMood: los títulos originales (campo «al» de bingo/*.json, herramientas/bingo/titulos_originales.py)
// valen como respuesta, y ninguno coincide con el título de otra obra (daría por buena una respuesta equivocada).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(raiz, 'js/bingo.js'), 'utf8');
const ini = src.indexOf('// ─── comparar respuestas (inicio)'), fin = src.indexOf('// ─── comparar respuestas (fin)');
const F = new Function(src.slice(ini, fin) + '\nreturn { parecido, indice, base, titulosDe };')();
const datos = (m) => JSON.parse(fs.readFileSync(path.join(raiz, 'bingo', m + '.json'), 'utf8'));
const pel = datos('peliculas'), ser = datos('series');
const IX = { peliculas: F.indice(pel), series: F.indice(ser) };
const busca = (l, t) => { const x = l.find((y) => y.t === t); assert.ok(x, 'No está: ' + t); return x; };
const responde = (v, it, modo) => {
  const alias = F.titulosDe(it), propios = new Set(alias.map(F.base));
  return alias.some((a) => F.parecido(v, a, false, true, IX[modo], propios));
};

test('el bloque de comparar respuestas sigue marcado en js/bingo.js', () => {
  assert.ok(ini > 0 && fin > ini);
});

test('el título original vale como respuesta', () => {
  assert.equal(responde('the godfather', busca(pel, 'El padrino'), 'peliculas'), true);
  assert.equal(responde('the shining', busca(pel, 'El resplandor'), 'peliculas'), true);
  assert.equal(responde('game of thrones', busca(ser, 'Juego de tronos'), 'series'), true);
});

test('el título original de otra obra no vale', () => {
  assert.equal(responde('the shining', busca(pel, 'El padrino'), 'peliculas'), false);
  assert.equal(responde('the godfather part ii', busca(pel, 'El padrino'), 'peliculas'), false);
});

test('ningún título original coincide con el título u otro alias de otra obra', () => {
  for (const l of [pel, ser]) {
    const de = new Map();
    l.forEach((x) => [x.t, ...(x.al || [])].forEach((s) => { const k = F.base(s); if (!de.has(k)) de.set(k, new Set()); de.get(k).add(x); }));
    const choques = l.filter((x) => (x.al || []).some((a) => de.get(F.base(a)).size > 1)).map((x) => x.t);
    assert.deepEqual(choques, []);
  }
});
