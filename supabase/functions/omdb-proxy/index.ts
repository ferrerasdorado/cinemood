// CineMood · omdb-proxy: notas de IMDb, Rotten Tomatoes y Metacritic (OMDb) sin que la clave llegue al navegador.
// Igual que tmdb-proxy: solo responde a una sesión válida de una cuenta autorizada, y la clave vive en los
// secretos de Supabase (OMDB_API_KEY). No se guarda ni se registra el token de nadie.
//
// Puesta en marcha (una vez):
//   1. Supabase → Edge Functions → Secrets → añade OMDB_API_KEY con tu clave de omdbapi.com
//   2. Supabase → Edge Functions → Deploy a new function → nombre «omdb-proxy» → pega este archivo → Deploy
// Uso desde la web: GET …/functions/v1/omdb-proxy?i=tt0133093  (con Authorization: Bearer <sesión>)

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
const cache = new Map<string, { t: number; d: unknown }>();   // respuestas de OMDb (12 h): el cupo gratuito es de 1.000 al día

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
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY"), clave = Deno.env.get("OMDB_API_KEY");
  if (!url || !anon) return reply(503, { error: "Servicio de autenticación no disponible." });
  if (!clave) return reply(503, { error: "Falta el secreto OMDB_API_KEY." });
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
  const imdb = new URL(req.url).searchParams.get("i") || "";
  if (!/^tt\d{5,12}$/.test(imdb)) return reply(400, { error: "Id de IMDb no válido." });
  const c = cache.get(imdb);
  if (c && Date.now() - c.t < 12 * 3600_000) return reply(200, c.d, { "Cache-Control": "private, max-age=43200" });
  try {
    const r = await fetch(`https://www.omdbapi.com/?i=${imdb}&apikey=${encodeURIComponent(clave)}`, { signal: AbortSignal.timeout(10000) });
    const d = await r.json();
    if (d && d.Response === "True") { cache.set(imdb, { t: Date.now(), d }); if (cache.size > 3000) cache.clear(); }
    return reply(r.ok ? 200 : 502, d, { "Cache-Control": "private, max-age=43200" });
  } catch { return reply(502, { error: "No se pudo contactar con OMDb." }); }
});
