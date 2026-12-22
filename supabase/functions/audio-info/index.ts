// CineMood · audio-info: qué suena ahora en una emisora (canción y programa) para RadioMood.
// Las emisoras mandan el título dentro del propio audio (metadatos ICY) y casi ninguna deja leerlo desde una web (CORS),
// así que el navegador pregunta aquí. La programación sale de TDTChannels.
// Como introdb-proxy: solo responde a una sesión válida de una cuenta autorizada. No se guarda ni se registra nada de nadie.
// Emisoras: solo por su identificador en Radio Browser (rb) o TDTChannels (tdt + programa). Con «ep» dice la dirección final
// de un episodio. Nunca visita direcciones internas.
//
// Puesta en marcha (una vez): Supabase → Edge Functions → Deploy a new function → nombre «audio-info» → pega este archivo → Deploy
// Uso desde la web: GET …/functions/v1/audio-info?rb=<uuid>  ·  ?tdt=<nombre>&epg=<id>  (con Authorization: Bearer <sesión>)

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

const UA = { "User-Agent": "CineMood/1.0" };
const cache = new Map<string, { t: number; d: unknown }>();
async function conCache<T>(k: string, ms: number, f: () => Promise<T>): Promise<T> {
  const c = cache.get(k);
  if (c && Date.now() - c.t < ms) return c.d as T;
  const d = await f();
  if (cache.size > 400) cache.delete(cache.keys().next().value as string);
  cache.set(k, { t: Date.now(), d });
  return d;
}
const pedirJson = async (u: string) => {
  const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(9000) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return await r.json();
};

// Radio Browser lo rellena cualquiera: nada de direcciones internas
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

export function leerTitulo(bloque: string): string {
  const m = /StreamTitle='([\s\S]*?)';(?:\s*Stream|\s*$|\0)/.exec(bloque) || /StreamTitle='([\s\S]*?)';/.exec(bloque);
  let t = (m ? m[1] : "").trim();
  // algunas cadenas mandan XML o campos con ~
  const xml = /<DB_DALET_TITLE_NAME>([^<]*)[\s\S]*?<DB_DALET_ARTIST_NAME>([^<]*)/.exec(t);
  if (xml) t = `${xml[2]} - ${xml[1]}`;
  if (/^[-\s~]*$/.test(t) || /^(unknown|untitled|n\/a|https?:\/\/|www\.)/i.test(t)) return "";
  return t.split("~")[0].slice(0, 200).trim();
}

// Escucha solo hasta el primer título y corta
export async function leerIcy(url: string): Promise<string> {
  const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), 8000);
  try {
    let u = url, r: Response | null = null;
    for (let i = 0; i < 5; i++) {
      if (!esPublica(u)) return "";
      r = await fetch(u, { headers: { ...UA, "Icy-MetaData": "1" }, redirect: "manual", signal: corte.signal });
      const sig = r.status >= 300 && r.status < 400 && r.headers.get("location");
      if (!sig) break;
      await r.body?.cancel().catch(() => {});
      u = new URL(sig, u).href; r = null;
    }
    const cada = Number(r?.headers.get("icy-metaint"));
    if (!r || !r.ok || !r.body || !(cada > 0 && cada <= 131072)) return "";
    const lector = r.body.getReader();
    let previo = 0, buf = new Uint8Array(0);
    // hasta 3 bloques: el primero a veces llega vacío
    for (let intento = 0; intento < 3; intento++) {
      const inicio = previo + cada;
      while (buf.length <= inicio || buf.length < inicio + 1 + buf[inicio] * 16) {
        const { value, done } = await lector.read();
        if (done || !value) return "";
        const n = new Uint8Array(buf.length + value.length); n.set(buf); n.set(value, buf.length); buf = n;
      }
      const largo = buf[inicio] * 16, trozo = buf.slice(inicio + 1, inicio + 1 + largo);
      if (largo) {
        let t = new TextDecoder("utf-8").decode(trozo);
        if (t.includes("\uFFFD")) t = new TextDecoder("windows-1252").decode(trozo);
        return leerTitulo(t);
      }
      previo = inicio + 1;
    }
    return "";
  } catch { return ""; } finally { clearTimeout(reloj); corte.abort(); }
}

// Dirección final de un episodio: algunos podcasts (SER) solo dejan descargar desde ella, no pasando por sus saltos.
// Devuelve únicamente la dirección; el audio no pasa por aquí.
export async function destino(url: string): Promise<string> {
  let u = url;
  for (let i = 0; i < 8; i++) {
    if (!esPublica(u) || !u.startsWith("https:")) return "";
    const r = await fetch(u, { headers: UA, redirect: "manual", signal: AbortSignal.timeout(8000) });
    const sig = r.status >= 300 && r.status < 400 && r.headers.get("location");
    const audio = r.ok && /^(audio|video|application\/octet-stream|binary)/i.test(r.headers.get("content-type") || "");
    await r.body?.cancel().catch(() => {});
    if (!sig) return audio ? u : "";
    u = new URL(sig, u).href.replace(/^http:/, "https:");
  }
  return "";
}

type Prog = { name: string; events: { hi: number; hf: number; t: string; d?: string }[] };
type Canal = { name: string; options: { format: string; url: string }[] };

export async function info(p: URLSearchParams): Promise<{ estado: number; cuerpo: unknown }> {
  const ep = p.get("ep") || "";
  if (ep) return ep.length < 2000 ? { estado: 200, cuerpo: { url: await destino(ep).catch(() => "") } } : { estado: 400, cuerpo: { error: "Parámetros no válidos." } };
  const rb = p.get("rb") || "", tdt = p.get("tdt") || "", epg = p.get("epg") || "";
  if (rb ? !/^[0-9a-f-]{36}$/i.test(rb) : !(tdt && tdt.length < 90)) return { estado: 400, cuerpo: { error: "Parámetros no válidos." } };
  const cancion = async () => {
    let urls: string[] = [];
    if (rb) {
      const e = await conCache(`rb:${rb}`, 6 * 3600e3, () => pedirJson(`https://de1.api.radio-browser.info/json/stations/byuuid/${rb}`)) as { url_resolved?: string; url?: string }[];
      urls = [e?.[0]?.url_resolved || e?.[0]?.url || ""];
    } else {
      const j = await conCache("tdt", 12 * 3600e3, () => pedirJson("https://www.tdtchannels.com/lists/radio.json")) as { countries: { ambits: { channels: Canal[] }[] }[] };
      const c = j.countries.flatMap((x) => x.ambits).flatMap((x) => x.channels).find((x) => x.name === tdt);
      urls = (c?.options || []).filter((o) => o.format !== "m3u8").map((o) => o.url).slice(0, 2);
    }
    for (const u of urls.filter(Boolean)) { const t = await leerIcy(u); if (t) return t; }
    return "";
  };
  const programa = async () => {
    if (!epg) return null;
    const j = await conCache("epg", 3600e3, () => pedirJson("https://www.tdtchannels.com/epg/RADIO.json")) as Prog[];
    const ev = j.find((x) => x.name === epg)?.events || [], ahora = Date.now() / 1000;
    const i = ev.findIndex((x) => x.hi <= ahora && x.hf > ahora);
    if (i < 0) return null;
    const f = (x?: Prog["events"][0]) => x && { t: x.t, d: x.d || "", hi: x.hi, hf: x.hf };
    return { ahora: f(ev[i]), luego: f(ev[i + 1]) || null };
  };
  const [c, g] = await Promise.all([
    conCache(`c:${rb || tdt}`, 15e3, cancion).catch(() => ""),
    programa().catch(() => null),
  ]);
  return { estado: 200, cuerpo: { titulo: c, programa: g } };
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

// (en el ordenador, herramientas/servidor-local.mjs usa info() directamente)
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
    const r = await info(new URL(req.url).searchParams);
    return reply(r.estado, r.cuerpo);
  });
}
