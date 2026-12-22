// CineMood · servidor local para probar la app con RadioMood completo («qué suena» incluido), sin desplegar nada.
//   node herramientas/servidor-local.mjs [puerto]     → http://localhost:8842
// Solo escucha en este ordenador.
import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { info } from '../supabase/functions/audio-info/index.ts';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PUERTO = Number(process.argv[2]) || 8842;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/audio-info') {
      const r = await info(u.searchParams);
      res.writeHead(r.estado, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(JSON.stringify(r.cuerpo));
    }
    let f = path.join(RAIZ, decodeURIComponent(u.pathname));
    if (f.endsWith(path.sep)) f += 'index.html';
    if (!(f + path.sep).startsWith(RAIZ + path.sep) || /[\\/]\.git([\\/]|$)/.test(f) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(f).pipe(res);
  } catch (e) { res.writeHead(500); res.end(); }
}).listen(PUERTO, '127.0.0.1', () => console.log(`CineMood en http://localhost:${PUERTO}`));
