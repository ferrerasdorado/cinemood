// CineMood · portadas de los temas de «Explorar libros» → datos/explora-libros.json
//   node herramientas/explora-libros.mjs      (de vez en cuando, para renovarlas)
import { readFileSync, writeFileSync } from 'node:fs';
import { addon } from '../supabase/functions/libros-addon/index.ts';

const js = readFileSync(new URL('../js/libromood.js', import.meta.url), 'utf8');
const temas = [...js.match(/const LIB_TEMAS = (\[\[.*?\]\]);/)[1].matchAll(/\['[^']+','([^']+)'\]/g)].map(m => m[1]);
const listas = await Promise.all(temas.map(async g => [g, (await addon(`/catalog/libro/tema/genre=${encodeURIComponent(g)}.json`)).cuerpo.metas || []]));
const vistos = new Set(), out = {};
for (const [g, l] of listas) out[g] = { l: l.map(x => x.poster).filter(p => p && !vistos.has(p)).slice(0, 3).map(p => (vistos.add(p), p.replace('-L.jpg', '-M.jpg'))) };
writeFileSync(new URL('../datos/explora-libros.json', import.meta.url), JSON.stringify(out) + '\n');
console.log(Object.entries(out).map(([g, x]) => `${g}: ${x.l.length}`).join('\n'));
process.exit(0);
