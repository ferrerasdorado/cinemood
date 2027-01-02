// Fase 5: vídeo, audio e idioma por separado; filtros «Ocultar MIC», «Solo castellano» y «Origen de audio». Batería compartida con la TV.
const test = require('node:test'), assert = require('node:assert/strict');
const N = require('../js/addons-nucleo.js');
const {casos} = require('./casos/clasificar.json');

for(const c of casos) test('clasificar: ' + c.n, () => {
  const r = N.clasificar(c.t);
  assert.deepEqual(r.audio.map(a => [a.idioma, a.origen, a.codec, a.canales]), c.audio);
  assert.deepEqual(r.subs, c.subs);
  assert.deepEqual([r.video.res, r.video.fuente, r.video.hdr], c.video);
  assert.equal(N.pasaAudio(r, {ocultarMic:true}), c.ocultarMic, 'Ocultar MIC');
  assert.equal(N.pasaAudio(r, {soloCast:true}), c.soloCast, 'Solo castellano');
  assert.equal(N.pasaAudio(r, {ocultarMic:true, soloCast:true}), c.ocultarMicYCast, 'Ocultar MIC + Solo castellano');
  assert.equal(N.pasaAudio(r, {}), true, 'sin filtros, todo pasa (como antes)');
});

test('origen de audio: mic, line, digital y desconocido', () => {
  const mic = N.clasificar('P CAST MIC'), line = N.clasificar('P ES-419 LINE'), dig = N.clasificar('P Castellano Digital'), nada = N.clasificar('P 1080p');
  assert.deepEqual([mic, line, dig, nada].map(c => N.pasaAudio(c, {origen:'line'})), [false, true, false, false]);
  assert.deepEqual([mic, line, dig, nada].map(c => N.pasaAudio(c, {origen:'?'})), [false, false, false, true]);
  assert.deepEqual([mic, line, dig, nada].map(c => N.pasaAudio(c, {origen:'digital'})), [false, false, true, false]);
});

test('las pistas reales mandan y quedan verificadas; el origen sigue saliendo del texto', () => {
  const r = N.clasificar('Pelicula CAST MIC 1080p', [{tipo:'audio', idioma:'spa', codec:'ac3', canales:'2.0'}, {tipo:'audio', idioma:'en', codec:'eac3', canales:'5.1'}, {tipo:'sub', idioma:'es-ES'}]);
  assert.equal(r.verificado, true);
  assert.deepEqual(r.audio.map(a => [a.idioma, a.origen, a.codec, a.canales, a.verificado]), [['es','?','ac3','2.0',true], ['en','?','eac3','5.1',true]]);
  assert.deepEqual(r.subs, ['cast']);
  assert.equal(N.etiquetaPista({idioma:'cast', origen:'mic', codec:'ac3', canales:'5.1'}), 'Castellano · MIC · AC3 5.1');
});
