#!/usr/bin/env node
// VideoMood · antes y después con la misma muestra SIMULADA (no son mediciones de aparatos reales).
// Carga los scripts de una carpeta «antes» (p. ej. los de origin/main) y los de este repositorio en el arnés de
// pruebas, con el catálogo real, y les pasa la misma cola y los mismos fallos de YouTube, decididos por el ID:
//   node herramientas/videomood-comparar.js <carpeta-antes> [canciones=300] [semilla=7]
// La carpeta «antes» tiene que tener js/videomood.js, js/videomood-jukebox.js y js/videomood-canal.js.
const path = require('node:path');
const { crear } = require('../pruebas/arnes-videomood.js');
const J = require('../datos/videomood.json');

const [antes, N = 300, SEM = 7] = process.argv.slice(2);
if (!antes) { console.error('Uso: node herramientas/videomood-comparar.js <carpeta-antes> [canciones] [semilla]'); process.exit(1); }

const hash = s => { let h = 2166136261 ^ SEM; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
// Reparto de lo que le pasa a cada vídeo (supuesto, para comparar; ajústalo con las métricas reales cuando las haya)
const REPARTO = [['ok', .70], ['5-una-vez', .08], ['5', .04], ['153', .03], ['100', .04], ['150', .06], ['autoplay', .03], ['sin-respuesta', .02]];
function destino(vid) { let r = hash(vid), a = 0; for (const [k, p] of REPARTO) { a += p; if (r < a) return k; } return 'ok'; }

async function correr(raiz) {
  const H = crear({ raiz, clips: J });
  const D = await H.run('vmDatos()');
  // cola fija: mismas canciones y mismo orden para las dos versiones
  const cola = D.C.filter(x => hash('c' + x.id) < (Number(N) * 1.2) / D.C.length).slice(0, Number(N));
  H.ctx.vmPoner(cola, 0, 'Comparación');
  const R = { canciones: cola.length, sonaron: new Set(), alternativa: 0, saltosPorFallo: 0, avancesDobles: 0, paradas: 0, toques: 0, porQue: {}, traza: [] };
  const intentos = {}; let hechos = 0, pasos = 0, iAnt = -1;
  const I = () => H.run('VM.i'), vid = () => { const m = /embed\/([\w-]{11})/.exec((H.iframes[H.iframes.length - 1] || {}).src || ''); return m && m[1]; };
  const avanceTras = (fn) => { const a = I(); fn(); const b = I(); if (b - a > 1) R.avancesDobles++; };
  while (pasos++ < Number(N) * 8 && R.sonaron.size + R.saltosPorFallo < Number(N) - 1) {
    if (H.iframes.length > hechos) {
      hechos = H.iframes.length; const v = vid(), i = I(), d = destino(v); intentos[v] = (intentos[v] || 0) + 1; if (process.env.TRAZA) R.traza.push(i + ':' + d);
      if (iAnt >= 0 && i > iAnt && !R.sonaron.has(iAnt)) R.saltosPorFallo += i - iAnt; iAnt = i;
      const fr = H.fr(); if (d !== 'sin-respuesta') H.cargar(fr);   // sin respuesta: el iframe ni siquiera avisa de que está listo
      const suena = () => { R.sonaron.add(I()); if (v !== (cola[I()] || {}).id) R.alternativa++; H.avanzar(1000); avanceTras(() => { H.estado(0, fr); H.avanzar(2000); H.yt('infoDelivery', { playerState: 0 }, fr); }); };
      if (d === 'ok' || (d === '5-una-vez' && intentos[v] > 1)) { H.estado(1, fr); suena(); }
      else if (d === 'autoplay') { H.estado(-1, fr); H.avanzar(9000); R.toques++; if (H.ctx.document.getElementById('vmv-aviso')) H.ctx.vmAccion('tocar'); H.estado(1, fr); suena(); }
      else if (d === 'sin-respuesta') H.avanzar(9000);
      else H.yt('onError', d === '5-una-vez' ? 5 : +d, fr);
      continue;
    }
    for (let t = 0; t < 25000 && H.iframes.length === hechos; t += 250) H.avanzar(250);   // como una persona esperando
    if (H.iframes.length === hechos) {   // nada nuevo: la cola se ha quedado parada y la persona pulsa Siguiente
      if (process.env.TRAZA) R.traza.push('PARADA'); R.paradas++; const av = H.ctx.document.getElementById('vmv-aviso'), st = H.run('typeof VMC!=="undefined" && VMC.estado() ? VMC.estado().estado + ":" + (VMC.estado().vid||"") : null'); const m = st ? st.split(':')[0] : 'sin aviso'; R.porQue[m] = (R.porQue[m]||0) + 1; const i = I(); if (!R.sonaron.has(i)) R.saltosPorFallo++;
      (H.ctx.vmSiguienteManual || H.ctx.vmSiguiente)(); iAnt = I();
    }
  }
  if (process.env.TRAZA) console.log(R.traza.slice(0, 80).join(' '));
  const viejos = H.leer('vrotos') || [], pen = (H.leer('vpen') || { ids: {} }).ids || {};
  return { canciones: R.canciones, sonaron: R.sonaron.size, saltosPorFallo: R.saltosPorFallo, avancesDobles: R.avancesDobles,
    colaParada: R.paradas, paradaPorMotivo: JSON.stringify(R.porQue), exclusionesPermanentes: viejos.length, penalizacionesTemporales: Object.keys(pen).length, reportesServidor: H.subidas.length };
}

(async () => {
  const a = await correr(path.resolve(antes)), d = await correr(path.join(__dirname, '..'));
  const filas = Object.keys(a).map(k => [k, a[k], d[k]]);
  console.log('Muestra simulada · reparto: ' + REPARTO.map(([k, p]) => `${k} ${Math.round(p * 100)}%`).join(', '));
  console.log('indicador'.padEnd(26) + 'antes'.padStart(8) + 'después'.padStart(9));
  for (const [k, x, y] of filas) console.log(k.padEnd(26) + String(x).padStart(8) + String(y).padStart(9));
})();
