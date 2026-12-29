import test from 'node:test';
import A from 'node:assert';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { esPublica, horaXmltv, leerXmltv } from '../supabase/functions/tv-guia/index.ts';

// El lector de listas M3U vive dentro de js/tvmood.js (script del navegador): se saca tal cual y se prueba aparte
const fuente = readFileSync(new URL('../js/tvmood.js', import.meta.url), 'utf8');
const trozo = fuente.slice(fuente.indexOf('    function tvM3u('), fuente.indexOf('    const _tvListaC'));
const tvM3u = vm.runInNewContext(trozo + '; tvM3u');

const LISTA = `#EXTM3U url-tvg="https://ejemplo.test/guia.xml.gz,https://otra.test/g.xml"
#EXTINF:-1 tvg-id="La1.es" tvg-logo="http://ejemplo.test/la1.png" group-title="Generalistas;Nacionales",La 1
https://ejemplo.test/la1.m3u8
#EXTINF:-1 tvg-name="Sin coma",
https://ejemplo.test/sin.m3u8
#EXTINF:-1 group-title="Música",Canal con "comillas", y coma
https://ejemplo.test/musica.m3u8
#EXTINF:-1,Necesita cabecera
#EXTVLCOPT:http-referrer=https://ejemplo.test/
https://ejemplo.test/ref.m3u8
#EXTINF:-1,En YouTube
https://www.youtube.com/channel/UCabcdefghijklmnopqrstuv
#EXTINF:-1,Sin dirección web
rtmp://ejemplo.test/vivo
#EXTINF:-1,Sin cifrar
http://ejemplo.test/plano.m3u8
`;

test('lista M3U: nombre, logo, grupo, id de la guía y guía de la cabecera', () => {
  const l = tvM3u(LISTA, 'L', 'Mi lista');
  A.deepEqual(l.map(x => x.n), ['La 1', 'Sin coma', 'Canal con "comillas", y coma', 'En YouTube', 'Sin cifrar']);
  const [la1] = l;
  A.equal(la1.tid, 'La1.es');
  A.equal(la1.l, 'https://ejemplo.test/la1.png');
  A.equal(la1.g, 'Generalistas');
  A.equal(la1.xg, 'https://ejemplo.test/guia.xml.gz');
  A.equal(la1.u, 'https://ejemplo.test/la1.m3u8');
  A.equal(l[1].g, 'Mi lista');
});
test('lista M3U: fuera los que piden cabeceras o no son web; YouTube va incrustado', () => {
  const l = tvM3u(LISTA, 'L', 'Mi lista');
  A.ok(!l.some(x => /cabecera|Sin dirección/.test(x.n)));
  const yt = l.find(x => x.n === 'En YouTube');
  A.equal(yt.x, 'yc:UCabcdefghijklmnopqrstuv'); A.equal(yt.u, '');
  A.equal(l.find(x => x.n === 'Sin cifrar').http, true);
});
test('lista M3U: los ids no se repiten aunque se repita el canal', () => {
  const l = tvM3u('#EXTM3U\n#EXTINF:-1,A\nhttps://x.test/a\n#EXTINF:-1,A\nhttps://x.test/a\n', 'L', 'X');
  A.equal(new Set(l.map(x => x.id)).size, 2);
  A.deepEqual(l.map(x => x.n), ['A', 'A · señal 2']);
});

test('hora XMLTV con su zona horaria', () => {
  A.equal(horaXmltv('20261229213000 +0100'), Date.UTC(2026, 11, 29, 20, 30) / 1000);
  A.equal(horaXmltv('20261229213000 -0030'), Date.UTC(2026, 11, 29, 22, 0) / 1000);
  A.equal(horaXmltv('20261229213000'), Date.UTC(2026, 11, 29, 21, 30) / 1000);
});
test('guía XMLTV: solo los canales pedidos y en la franja', () => {
  const xml = `<tv><programme start="20261229200000 +0000" stop="20261229210000 +0000" channel="A"><title>Telediario &amp; más</title><desc>Noticias</desc></programme>
<programme start="20261229200000 +0000" stop="20261229210000 +0000" channel="B"><title>Otro</title></programme>
<programme start="20261230200000 +0000" stop="20261230210000 +0000" channel="A"><title>Mañana</title></programme></tv>`;
  const desde = Date.UTC(2026, 11, 29, 19) / 1000, hasta = Date.UTC(2026, 11, 29, 23) / 1000;
  const r = leerXmltv(xml, new Set(['A']), desde, hasta);
  A.deepEqual(Object.keys(r), ['A']);
  A.equal(r.A.length, 1);
  A.match(JSON.stringify(r.A[0]), /Telediario & más/);
});
test('la función no abre direcciones internas', () => {
  A.ok(esPublica('https://www.tdtchannels.com/lists/tv.m3u8'));
  for (const u of ['http://localhost/x', 'http://127.0.0.1/x', 'http://192.168.1.10/x', 'http://10.0.0.1/x', 'file:///etc/passwd', 'http://[::1]/x']) A.ok(!esPublica(u), u);
});
