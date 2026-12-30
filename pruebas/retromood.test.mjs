// RetroMood: reconocer de qué consola es una copia, leer su nombre grabado, su huella (CRC32) y abrir los .zip;
// y que el catálogo homebrew y las listas de juegos conocidos estén bien hechos.
import test from 'node:test';
import A from 'node:assert';
import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import vm from 'node:vm';

const fuente = readFileSync(new URL('../js/retromood.js', import.meta.url), 'utf8');
const ext = fuente.slice(fuente.indexOf('    const RT_EXT ='), fuente.indexOf('\n', fuente.indexOf('    const RT_EXT =')));
const trozo = fuente.slice(fuente.indexOf('    async function rtLeerJuego('), fuente.indexOf('    // ══ LA CONSOLA'));
const R = vm.runInNewContext(ext + '\n' + trozo + '; ({rtLeerJuego, _rtAdivina, _rtCabecera, _rtCrc, _rtZip})',
  { TextDecoder, Blob, Response, DecompressionStream, Uint8Array, Uint32Array, DataView, String });

const archivo = (nombre, datos) => ({ name: nombre, arrayBuffer: async () => datos.buffer.slice(datos.byteOffset, datos.byteOffset + datos.byteLength) });
// Un .zip mínimo: cada entrada [nombre, datos, comprimir]
function zip(entradas) {
  const partes = [], central = []; let off = 0;
  for (const [nombre, datos, comp] of entradas) {
    const n = Buffer.from(nombre), cuerpo = comp ? deflateRawSync(datos) : Buffer.from(datos);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(comp ? 8 : 0, 8); l.writeUInt32LE(cuerpo.length, 18); l.writeUInt32LE(datos.length, 22); l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(comp ? 8 : 0, 10); c.writeUInt32LE(cuerpo.length, 20); c.writeUInt32LE(datos.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42);
    partes.push(l, n, cuerpo); central.push(c, n); off += 30 + n.length + cuerpo.length;
  }
  const cd = Buffer.concat(central), fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(entradas.length, 8); fin.writeUInt16LE(entradas.length, 10); fin.writeUInt32LE(cd.length, 12); fin.writeUInt32LE(off, 16);
  return new Uint8Array(Buffer.concat([...partes, cd, fin]));
}
const rom = (tam, f) => { const d = new Uint8Array(tam); for (let i = 0; i < tam; i++) d[i] = (i * 7) & 255; f(d); return d; };
const escribe = (d, o, t) => { for (let i = 0; i < t.length; i++) d[o + i] = t.charCodeAt(i); };
const gb = (titulo, color) => rom(0x8000, d => { d[0x104] = 0xCE; d[0x105] = 0xED; d.fill(0, 0x134, 0x144); escribe(d, 0x134, titulo); d[0x143] = color ? 0x80 : 0; });

test('huella CRC32 estándar', () => {
  A.strictEqual(R._rtCrc(new TextEncoder().encode('123456789')), 'cbf43926');
  A.strictEqual(R._rtCrc(new Uint8Array(0)), '00000000');
});

test('reconoce la consola por la cabecera, aunque el archivo no tenga extensión conocida', () => {
  A.strictEqual(R._rtAdivina(gb('TOBU', false)), 'gb');
  A.strictEqual(R._rtAdivina(gb('TOBU', true)), 'gbc');
  A.strictEqual(R._rtAdivina(rom(0x400, d => { escribe(d, 0, 'NES\x1a'); })), 'nes');
  A.strictEqual(R._rtAdivina(rom(0x400, d => { d[0x104] = 0; d[0xB2] = 0x96; })), 'gba');
  A.strictEqual(R._rtAdivina(rom(0x400, d => { d[0xB2] = 0; escribe(d, 0x100, 'SEGA MEGA DRIVE'); })), 'md');
  A.strictEqual(R._rtAdivina(rom(0x8000, d => { d[0xB2] = 0; d[0x104] = 0; escribe(d, 0x7FF0, 'TMR SEGA'); d[0x7FFF] = 0x4C; })), 'sms');
  A.strictEqual(R._rtAdivina(rom(0x8000, d => { d[0xB2] = 0; d[0x104] = 0; escribe(d, 0x7FF0, 'TMR SEGA'); d[0x7FFF] = 0x6C; })), 'gg');
  A.strictEqual(R._rtAdivina(new Uint8Array(0x400)), '');
  A.strictEqual(R._rtAdivina(new Uint8Array(10)), '');
});

test('lee el nombre grabado en el cartucho', () => {
  A.strictEqual(R._rtCabecera(gb('TOBU TOBU GIRL', false), 'gb'), 'TOBU TOBU GIRL');
  A.strictEqual(R._rtCabecera(rom(0x400, d => { d.fill(0, 0xA0, 0xAC); escribe(d, 0xA0, 'UCITY ADV'); }), 'gba'), 'UCITY ADV');
  A.strictEqual(R._rtCabecera(rom(0x400, d => { d.fill(32, 0x150, 0x180); escribe(d, 0x150, '240P   TEST  SUITE'); }), 'md'), '240P TEST SUITE');
  const snes = rom(0x10000, d => { d.fill(32, 0x7FC0, 0x7FD5); escribe(d, 0x7FC0, '240P TEST SUITE SNES'); });
  A.strictEqual(R._rtCabecera(snes, 'snes'), '240P TEST SUITE SNES');
  // con la cabecera de 512 bytes de las copiadoras antiguas
  const conCab = new Uint8Array(snes.length + 512); conCab.set(snes, 512);
  A.strictEqual(R._rtCabecera(conCab, 'snes'), '240P TEST SUITE SNES');
  A.strictEqual(R._rtCabecera(rom(0x400, () => {}), 'nes'), '');
});

test('archivo suelto: consola por la extensión y huella sin la cabecera de NES', async () => {
  const cuerpo = rom(0x8000, () => {}), nes = new Uint8Array(16 + cuerpo.length); nes.set([0x4E, 0x45, 0x53, 0x1A]); nes.set(cuerpo, 16);
  const r = await R.rtLeerJuego(archivo('Mi juego.nes', nes));
  A.strictEqual(r.c, 'nes'); A.strictEqual(r.crc, R._rtCrc(cuerpo));
  const g = await R.rtLeerJuego(archivo('copia.gb', gb('LIBBET', false)));
  A.strictEqual(g.c, 'gb'); A.strictEqual(g.interno, 'LIBBET');
});

test('.zip: abre el juego aunque vaya comprimido y con otros archivos delante', async () => {
  const juego = gb('DEADEUS', true);
  const z = zip([['LEEME.txt', new TextEncoder().encode('hola'), true], ['fuente/', new Uint8Array(0), false], ['Deadeus (World).gbc', juego, true]]);
  const r = await R.rtLeerJuego(archivo('Deadeus.zip', z));
  A.strictEqual(r.c, 'gbc'); A.strictEqual(r.interno, 'DEADEUS'); A.strictEqual(r.crc, R._rtCrc(juego));
  const sinComprimir = await R.rtLeerJuego(archivo('x.zip', zip([['x.gba', rom(0x400, d => { d[0xB2] = 0x96; d.fill(0, 0xA0, 0xAC); escribe(d, 0xA0, 'GBA'); }), false]])));
  A.strictEqual(sinComprimir.c, 'gba'); A.strictEqual(sinComprimir.interno, 'GBA');
});

test('.zip sin ningún juego dentro, o que no es un zip: no inventa nada', async () => {
  A.strictEqual(JSON.stringify(await R.rtLeerJuego(archivo('fotos.zip', zip([['foto.jpg', new Uint8Array(50), true]])))), '{}');
  A.strictEqual(JSON.stringify(await R.rtLeerJuego(archivo('roto.zip', new Uint8Array(100)))), '{}');
  A.strictEqual(JSON.stringify(await R.rtLeerJuego(archivo('juego.7z', new Uint8Array(100)))), '{}');
});

const cat = JSON.parse(readFileSync(new URL('../datos/retro.json', import.meta.url), 'utf8'));
test('catálogo homebrew: consolas, archivos jugables y sin juegos de franquicias ajenas', () => {
  A.ok(cat.juegos.length > 500);
  const ids = new Set();
  for (const j of cat.juegos) {
    A.ok(['gb', 'gbc', 'gba', 'nes'].includes(j.c), j.s);
    A.match(j.f, /\.(gb|gbc|cgb|gba|nes)$/i, j.s);
    A.ok(j.t && j.t.trim(), j.s);
    A.ok(!ids.has(j.s), 'repetido ' + j.s); ids.add(j.s);
    A.doesNotMatch(j.t, /pok[eé]mon|\bmario\b|zelda|sonic|tetris|pac-?man|kirby|metroid|donkey kong|star wars|minecraft/i, j.t);
  }
  for (const d of cat.destacados) A.ok(ids.has(d), 'destacado sin juego ' + d);
  A.ok(Object.values(cat.bases).every(b => /^database-(gb|gba|nes)$/.test(b)));
});

test('listas para reconocer copias: una por consola, con nombre en cada juego', () => {
  for (const c of ['gb', 'gbc', 'gba', 'nes', 'snes', 'md', 'sms', 'gg']) {
    const L = JSON.parse(readFileSync(new URL(`../datos/retro-ids/${c}.json`, import.meta.url), 'utf8'));
    const v = Object.entries(L.j);
    A.ok(L.sistema && v.length > 300, c);
    for (const [k, x] of v.slice(0, 2000)) { A.match(k, /^[0-9A-F]{8}$/); A.ok(typeof x[0] === 'string' && x[0].length > 0); }
  }
});
