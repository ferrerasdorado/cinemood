// CineMood · introdb-proxy: tramos de intro, resumen, créditos y escena postcréditos de cada capítulo (IntroDB).
// IntroDB solo deja que la llame su propia web (CORS), así que el navegador pregunta aquí. No hace falta clave.
// Como omdb-proxy: solo responde a una sesión válida de una cuenta autorizada. No se guarda ni se registra el token de nadie.
//
// Puesta en marcha (una vez): Supabase → Edge Functions → Deploy a new function → nombre «introdb-proxy» → pega este archivo → Deploy
// Uso desde la web: GET …/functions/v1/introdb-proxy?i=tt0903747&s=1&e=2  (con Authorization: Bearer <sesión>)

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

const permitidos = new Map<string, number>();   // cuentas ya comprobadas (5 min)
const cache = new Map<string, { t: number; d: unknown }>();   // respuestas de IntroDB (12 h)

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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "GET") return reply(405, { error: "Método no permitido." });
  const authorization = req.headers.get("authorization") || "";
  if (!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(authorization)) return reply(401, { error: "Debes iniciar sesión." });
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !anon) return reply(503, { error: "Servicio de autenticación no disponible." });
  // La sesión la comprueba Auth (firma, caducidad y usuario): no se confía en decodificar el token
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
  const p = new URL(req.url).searchParams;
  const imdb = p.get("i") || "", s = p.get("s") || "", e = p.get("e") || "";
  if (!/^tt\d{5,12}$/.test(imdb) || !/^\d{1,3}$/.test(s) || !/^\d{1,4}$/.test(e)) return reply(400, { error: "Parámetros no válidos." });
  const k = `${imdb}:${s}:${e}`;
  const c = cache.get(k);
  if (c && Date.now() - c.t < 12 * 3600_000) return reply(200, c.d, { "Cache-Control": "private, max-age=43200" });
  try {
    const r = await fetch(`https://api.introdb.app/segments?imdb_id=${imdb}&season=${s}&episode=${e}`, { headers: { "User-Agent": "CineMood" }, signal: AbortSignal.timeout(10000) });
    if (r.status === 404) return reply(200, {}, { "Cache-Control": "private, max-age=43200" });
    if (!r.ok) return reply(502, { error: "IntroDB no responde." });
    const t = await r.json();
    // Solo los tramos: nada más pasa al navegador
    const tramo = (x: any) => x && typeof x.start_ms === "number" ? { ini: x.start_ms, fin: typeof x.end_ms === "number" ? x.end_ms : null } : null;
    const d = { intro: tramo(t?.intro), resumen: tramo(t?.recap), creditos: tramo(t?.outro), post: tramo(t?.post_credits) };
    cache.set(k, { t: Date.now(), d }); if (cache.size > 5000) cache.clear();
    return reply(200, d, { "Cache-Control": "private, max-age=43200" });
  } catch { return reply(502, { error: "No se pudo contactar con IntroDB." }); }
});
