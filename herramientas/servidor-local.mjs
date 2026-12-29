// CineMood · servidor local para probar la app con RadioMood y LibroMood completos («qué suena» y el addon de libros incluidos), sin desplegar nada.
//   node herramientas/servidor-local.mjs [puerto]     → http://localhost:8842
// Solo escucha en este ordenador.
import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { info } from '../supabase/functions/audio-info/index.ts';
import { addon, archivo } from '../supabase/functions/libros-addon/index.ts';
import { guia } from '../supabase/functions/tv-guia/index.ts';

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
    if (u.pathname === '/tv-guia') {
      const r = await guia(u.searchParams);
      res.writeHead(r.estado, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(JSON.stringify(r.cuerpo));
    }
    if (u.pathname.startsWith('/libros-addon/')) {
      const ruta = u.pathname.slice('/libros-addon'.length);
      if (ruta.startsWith('/archivo/')) {
        const a = await archivo(ruta).catch(() => null);
        if (!a) { res.writeHead(502); return res.end(); }
        res.writeHead(a.status, Object.fromEntries(a.headers));
        return Readable.fromWeb(a.body).on('error', () => res.destroy()).pipe(res);
      }
      const r = await addon(ruta);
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
