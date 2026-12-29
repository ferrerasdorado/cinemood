// CineMood · tv-guia: la programación de la tele para TVMood, y las listas M3U y guías XMLTV que añades tú.
// TDTChannels publica la guía de las cadenas españolas (con carátulas), pero no deja leerla desde una web (CORS) y pesa
// 4 MB: aquí se lee una vez por hora y el móvil pide solo el trozo que va a enseñar. Junto a ella van las guías XMLTV de
// Pluto TV y Plex España (de i.mjh.nz), con sus canales como «plu:<id>» y «plex:<id>». Lo mismo con las listas y guías tuyas
// que no dejan leerse desde la web. Como audio-info: solo responde a una sesión válida de una cuenta autorizada.
// No se guarda ni se registra nada de nadie. Nunca visita direcciones internas.
//
// Puesta en marcha (una vez): supabase functions deploy tv-guia   (o en el panel: Deploy a new function → «tv-guia»)
// Uso desde la web (con Authorization: Bearer <sesión>):
//   GET …/tv-guia?ahora=1                  lo que echan ahora y lo siguiente en cada cadena
//   GET …/tv-guia?desde=<unix>&horas=6     la parrilla de todas las cadenas en esas horas (sin sinopsis)
//   GET …/tv-guia?canal=<id de guía>       el día de una cadena, con sinopsis
//   GET …/tv-guia?buscar=<texto>           programas con ese título en los próximos dos días
//   GET …/tv-guia?m3u=<dirección>          el texto de una lista M3U tuya
//   GET …/tv-guia?xmltv=<dirección>&ids=a,b la guía XMLTV de tus listas (también .gz), solo de esas cadenas
//   GET …/tv-guia?directo=<jmp2.uk/plex-…>  la dirección final de un canal de Plex (la redirección no deja leerse desde la web)

const ALLOWED_USERS = new Set([
  "ad47446f-0c28-475f-8b74-362b908bec24",
  "9ccf2e37-6c4e-495b-a5bf-5542d95fa895",
]);
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Max-Age": "600",
  "X-Content-Type-Options": "nosniff",
};
const reply = (status: number, cuerpo: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...cors, "Content-Type": "application/json", ...extra } });

const UA = { "User-Agent": "Mozilla/5.0 (CineMood TVMood)" };
const EPG_ES = "https://www.tdtchannels.com/epg/TV.json";
const EPG_GRATIS: [string, string][] = [["plu:", "https://i.mjh.nz/PlutoTV/es.xml.gz"], ["plex:", "https://i.mjh.nz/Plex/es.xml.gz"]];
const MAX_LISTA = 12 * 1024 * 1024, MAX_XMLTV = 90 * 1024 * 1024;

const cache = new Map<string, { t: number; d: unknown }>();
const enCurso = new Map<string, Promise<unknown>>();
async function conCache<T>(k: string, ms: number, f: () => Promise<T>): Promise<T> {
  const c = cache.get(k);
  if (c && Date.now() - c.t < (c.d === null ? 10 * 60e3 : ms)) return c.d as T;   // un fallo (null) se reintenta a los 10 min
  const ya = enCurso.get(k);
  if (ya) return await ya as T;
  const p = f().then((d) => {
    if (cache.size > 60) cache.delete(cache.keys().next().value as string);
    cache.set(k, { t: Date.now(), d });
    return d;
  }).finally(() => enCurso.delete(k));
  enCurso.set(k, p);
  return await p;
}

export function esPublica(u: string): boolean {
  let x: URL;
  try { x = new URL(u); } catch { return false; }
  if (x.protocol !== "https:" && x.protocol !== "http:") return false;
  const h = x.hostname.toLowerCase();
  if (h.startsWith("[") || h === "localhost" || !h.includes(".") || /\.(local|internal|localhost|lan|home)$/.test(h)) return false;
  const m = /^(\d+)\.(\d+)\.\d+\.\d+$/.exec(h);
  if (!m) return true;
  const a = +m[1], b = +m[2];
  return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168));
}

// Descarga con tope de tamaño y sin seguir saltos a direcciones internas. Descomprime .gz.
async function bajar(url: string, max: number, segundos = 25): Promise<string> {
  let u = url, r: Response | null = null;
  for (let i = 0; i < 6; i++) {
    if (!esPublica(u)) throw new Error("direccion");
    r = await fetch(u, { headers: UA, redirect: "manual", signal: AbortSignal.timeout(segundos * 1000) });
    const sig = r.status >= 300 && r.status < 400 && r.headers.get("location");
    if (!sig) break;
    await r.body?.cancel().catch(() => {});
    u = new URL(sig, u).href; r = null;
  }
  if (!r || !r.ok || !r.body) throw new Error("HTTP " + (r?.status || 0));
  let flujo: ReadableStream<Uint8Array> = r.body;
  const tipo = (r.headers.get("content-type") || "").toLowerCase();
  const gz = /\.gz($|\?)/i.test(u) || tipo.includes("gzip");
  if (gz && !(r.headers.get("content-encoding") || "").includes("gzip")) flujo = flujo.pipeThrough(new DecompressionStream("gzip"));
  const lector = flujo.getReader(), trozos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { value, done } = await lector.read();
    if (done) break;
    total += value.length;
    if (total > max) { await lector.cancel().catch(() => {}); throw new Error("grande"); }
    trozos.push(value);
  }
  const todo = new Uint8Array(total);
  let o = 0;
  for (const t of trozos) { todo.set(t, o); o += t.length; }
  return new TextDecoder("utf-8").decode(todo);
}

// ── La guía de España ──
type Ev = { hi: number; hf: number; t: string; d?: string; g?: string | null; c?: string };
type Canal = { name: string; events: Ev[] };
// [inicio, fin, título, género, carátula]  (y la sinopsis cuando se pide un canal)
type Fila = [number, number, string, string, string] | [number, number, string, string, string, string];
const fila = (e: Ev, conSinopsis = false): Fila => {
  const b: [number, number, string, string, string] = [e.hi, e.hf, e.t, e.g || "", e.c || ""];
  return conSinopsis ? [...b, (e.d || "").slice(0, 900)] : b;
};
const guiaTdt = () => conCache("epg-es", 3600e3, async () => JSON.parse(await bajar(EPG_ES, 30 * 1024 * 1024)) as Canal[]);
// Pluto TV y Plex: si su guía no llega, la de TDTChannels sigue funcionando
const guiaGratis = (pre: string, url: string) => conCache<Canal[] | null>("epg-" + pre, 3600e3, async () => {
  try { return xmltvCanales(await bajar(url, MAX_XMLTV, 20), pre); } catch { return null; }
});
async function guiaEs(): Promise<Canal[]> {
  const [tdt, ...otras] = await Promise.all([guiaTdt(), ...EPG_GRATIS.map(([pre, url]) => guiaGratis(pre, url))]);
  return otras.reduce<Canal[]>((a, l) => l ? a.concat(l) : a, tdt);
}
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

// ── XMLTV (las guías de las listas de reddit, epg.pw, epgshare…) ──
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const desescapar = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e: string) =>
  e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? m).trim();
// 20261229213000 +0100  →  segundos unix
export function horaXmltv(s: string): number {
  const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?\s*([+-]\d{4})?/.exec(s.trim());
  if (!m) return 0;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)) / 1000;
  if (!m[7]) return t;
  return t - (m[7][0] === "-" ? -1 : 1) * (+m[7].slice(1, 3) * 3600 + +m[7].slice(3, 5) * 60);
}
const GENERO_XMLTV: [RegExp, string][] = [
  [/movie|film|cine|pel[ií]cula/i, "FILM"], [/news|noticia|informativ/i, "NEWS"], [/sport|deporte|f[uú]tbol/i, "SPORTS"],
  [/kid|child|infantil|animaci|animated|cartoon/i, "KIDS"], [/series|serie|drama|sitcom/i, "SERIES"], [/document/i, "DOCUMENTARY"],
  [/music|m[uú]sica|concert/i, "MUSIC"], [/cultur|\barts?\b/i, "CULTURE"], [/entertain|show|entreten|magazine|reality|comed|humor/i, "ENTERTAINMENT"],
];
export function leerXmltv(xml: string, ids: Set<string> | null, desde: number, hasta: number): Record<string, Fila[]> {
  const sal: Record<string, Fila[]> = {};
  const re = /<programme\b([^>]*)>([\s\S]*?)<\/programme>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) {
    const at = m[1], ch = desescapar((/channel="([^"]*)"/.exec(at) || [])[1] || "");
    if (ids && !ids.has(ch)) continue;
    const hi = horaXmltv((/start="([^"]*)"/.exec(at) || [])[1] || ""), hf = horaXmltv((/stop="([^"]*)"/.exec(at) || [])[1] || "");
    if (!hi || !hf || hf < desde || hi > hasta) continue;
    const c = m[2], tit = desescapar((/<title\b[^>]*>([\s\S]*?)<\/title>/.exec(c) || [])[1] || "");
    if (!tit) continue;
    const cat = [...c.matchAll(/<category\b[^>]*>([\s\S]*?)<\/category>/g)].map((x) => desescapar(x[1])).join(" | ");
    const img = desescapar((/<icon\b[^>]*src="(https:[^"]+)"/.exec(c) || [])[1] || "");
    const des = desescapar((/<desc\b[^>]*>([\s\S]*?)<\/desc>/.exec(c) || [])[1] || "").slice(0, 600);
    (sal[ch] ||= []).push([hi, hf, tit.slice(0, 160), (GENERO_XMLTV.find(([r]) => r.test(cat)) || [0, ""])[1] as string, img, des]);
  }
  for (const k in sal) sal[k].sort((a, b) => a[0] - b[0]);
  return sal;
}
// Una guía XMLTV entera como canales de la guía de España (de hace un día a dentro de dos)
export function xmltvCanales(xml: string, pre: string): Canal[] {
  const ya = Math.floor(Date.now() / 1000), g = leerXmltv(xml, null, ya - 26 * 3600, ya + 48 * 3600);
  return Object.entries(g).map(([id, l]) => ({ name: pre + id, events: l.map(([hi, hf, t, gen, c, d]) => ({ hi, hf, t, g: gen || null, c, d })) }));
}

export async function guia(p: URLSearchParams): Promise<{ estado: number; cuerpo: unknown }> {
  const malo = { estado: 400, cuerpo: { error: "Parámetros no válidos." } };
  const ya = Math.floor(Date.now() / 1000);
  try {
    if (p.has("m3u")) {
      const u = p.get("m3u") || "";
      if (u.length > 2000 || !esPublica(u)) return malo;
      const texto = await conCache("m3u:" + u, 15 * 60e3, () => bajar(u, MAX_LISTA));
      if (!/#EXTM3U|#EXTINF/i.test(texto.slice(0, 4096))) return { estado: 422, cuerpo: { error: "Eso no es una lista M3U." } };
      return { estado: 200, cuerpo: { m3u: texto } };
    }
    if (p.has("directo")) {
      const u = p.get("directo") || "";
      if (!/^https:\/\/jmp2\.uk\/plex-[0-9a-f-]{20,60}\.m3u8$/.test(u)) return malo;
      const fin = await conCache("dir:" + u, 30 * 60e3, async () => {
        const r = await fetch(u, { headers: UA, redirect: "manual", signal: AbortSignal.timeout(10000) });
        await r.body?.cancel().catch(() => {});
        const l = r.headers.get("location") || "";
        if (!/^https:\/\/[a-z0-9.-]+\.plex\.tv\//i.test(l)) throw new Error("HTTP " + r.status);
        return l;
      });
      return { estado: 200, cuerpo: { u: fin } };
    }
    if (p.has("xmltv")) {
      const u = p.get("xmltv") || "", ids = new Set((p.get("ids") || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 500));
      if (u.length > 2000 || !esPublica(u) || !ids.size) return malo;
      const xml = await conCache("xml:" + u, 3600e3, () => bajar(u, MAX_XMLTV, 40));
      return { estado: 200, cuerpo: { c: leerXmltv(xml, ids, ya - 4 * 3600, ya + 36 * 3600) } };
    }
    const G = await guiaEs();
    if (p.has("ahora")) {
      const c: Record<string, Fila[]> = {};
      for (const x of G) {
        const i = x.events.findIndex((e) => e.hi <= ya && e.hf > ya);
        if (i >= 0) c[x.name] = x.events.slice(i, i + 2).map((e) => fila(e));
      }
      return { estado: 200, cuerpo: { t: ya, c } };
    }
    if (p.has("desde")) {
      const desde = Math.max(ya - 26 * 3600, Math.floor(+(p.get("desde") || 0))), horas = Math.min(12, Math.max(1, +(p.get("horas") || 6)));
      if (!isFinite(desde)) return malo;
      const hasta = desde + horas * 3600, c: Record<string, Fila[]> = {};
      for (const x of G) {
        const l = x.events.filter((e) => e.hf > desde && e.hi < hasta).map((e) => fila(e));
        if (l.length) c[x.name] = l;
      }
      return { estado: 200, cuerpo: { t: ya, desde, hasta, c } };
    }
    if (p.has("canal")) {
      const x = G.find((g) => g.name === p.get("canal"));
      if (!x) return { estado: 404, cuerpo: { error: "Esa cadena no tiene guía." } };
      return { estado: 200, cuerpo: { t: ya, l: x.events.filter((e) => e.hf > ya - 3 * 3600 && e.hi < ya + 40 * 3600).map((e) => fila(e, true)) } };
    }
    if (p.has("buscar")) {
      const q = norm(p.get("buscar") || "");
      if (q.length < 2 || q.length > 80) return malo;
      const l: [string, ...Fila][] = [];
      for (const x of G) for (const e of x.events) if (e.hf > ya && e.hi < ya + 48 * 3600 && norm(e.t).includes(q)) l.push([x.name, ...fila(e, true)]);
      l.sort((a, b) => a[1] - b[1]);
      return { estado: 200, cuerpo: { t: ya, l: l.slice(0, 80) } };
    }
    return malo;
  } catch (e) {
    const m = String((e as Error)?.message || "");
    if (m === "direccion") return malo;
    if (m === "grande") return { estado: 413, cuerpo: { error: "Es demasiado grande." } };
    return { estado: 502, cuerpo: { error: "No se ha podido leer." } };
  }
}

const permitidos = new Map<string, number>();   // cuentas ya comprobadas (5 min)
async function estaPermitido(url: string, anon: string, authorization: string, id: string): Promise<boolean> {
  if (ALLOWED_USERS.has(id)) return true;
  if ((permitidos.get(id) || 0) > Date.now()) return true;
  try {
    const r = await fetch(`${url}/rest/v1/cm_permitidos?select=user_id&user_id=eq.${encodeURIComponent(id)}`, {
      headers: { authorization, apikey: anon, accept: "application/json" }, signal: AbortSignal.timeout(10000),
    });
    const filas = r.ok ? await r.json() : [];
    const si = Array.isArray(filas) && filas.some((f: { user_id?: string }) => f?.user_id === id);
    if (si) permitidos.set(id, Date.now() + 5 * 60_000);
    return si;
  } catch { return false; }
}

// (en el ordenador, herramientas/servidor-local.mjs usa guia() directamente)
if ("Deno" in globalThis) {
  // deno-lint-ignore no-explicit-any
  const D = (globalThis as any).Deno;
  D.serve(async (req: Request) => {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "GET") return reply(405, { error: "Método no permitido." });
    const authorization = req.headers.get("authorization") || "";
    if (!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(authorization)) return reply(401, { error: "Debes iniciar sesión." });
    const url = D.env.get("SUPABASE_URL"), anon = D.env.get("SUPABASE_ANON_KEY");
    if (!url || !anon) return reply(503, { error: "Servicio de autenticación no disponible." });
    let user;
    try {
      const r = await fetch(`${url}/auth/v1/user`, { headers: { authorization, apikey: anon }, signal: AbortSignal.timeout(10000) });
      if (r.status === 401 || r.status === 403) return reply(401, { error: "Sesión no válida." });
      if (!r.ok) return reply(503, { error: "No se pudo comprobar la sesión." });
      user = await r.json();
    } catch { return reply(503, { error: "No se pudo comprobar la sesión." }); }
    if (!user?.id || user.is_anonymous === true || !(await estaPermitido(url, anon, authorization, user.id))) {
      return reply(403, { error: "Esta cuenta no tiene acceso a CineMood." });
    }
    const r = await guia(new URL(req.url).searchParams);
    // La guía cambia poco: el navegador puede reutilizarla un rato
    const cache = r.estado === 200 ? { "Cache-Control": "private, max-age=" + (new URL(req.url).searchParams.has("m3u") ? 600 : 300) } : {};
    return reply(r.estado, r.cuerpo, cache);
  });
}
