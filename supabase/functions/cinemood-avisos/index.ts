// CineMood · avisos diarios en el móvil (Web Push).
// - Episodio nuevo hoy de tus series.
// - Algo nuevo en tus plataformas que, según «Le pondrías un…», te va a encantar.
// - Los viernes: el estreno de cine de la semana que más te va a gustar.
// - Episodios nuevos de los podcasts que sigues (podcasts.ts): un solo aviso con todo, solo a quien lo activa.
// La llama pg_cron una vez al día (cabecera x-cron-secret). Con {"prueba":true} y la sesión del usuario, manda solo un aviso de prueba a ese usuario.
// Con {"descarga":{...}} y la clave de servicio, la llama el servicio del NAS al terminar una descarga (nas/cinemood_nas.py).
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";
import { aviso as avisoPodcasts, seguidos, ultimos } from "./podcasts.ts";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
// La clave de TMDB es la misma que usa tmdb-proxy (los secretos se comparten entre funciones): se busca por nombre
const TMDB_SECRETO = (() => { const e = Deno.env.toObject(); const k = Object.keys(e).filter((k) => /TMDB/i.test(k) && e[k]).sort((a, b) => (e[b].startsWith("eyJ") ? 1 : 0) - (e[a].startsWith("eyJ") ? 1 : 0))[0]; return k ? e[k] : ""; })();
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-cron-secret", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const PLATS: Record<string, string> = { "8": "Netflix", "119": "Prime Video", "337": "Disney+", "1899": "Max", "149": "Movistar+", "350": "Apple TV+", "76": "SkyShowtime", "63": "Filmin" };
const W: Record<string, number> = { g: 1, d: 1, e: 0.7, l: 0.6, p: 0.5, t: 0.8, r: 0.5 };
const MAX_AVISOS = 3;

webpush.setVapidDetails("https://ferrerasdorado.github.io/cinemood/", Deno.env.get("VAPID_PUBLICO")!, Deno.env.get("VAPID_PRIVADO")!);

const hoyMadrid = (d = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(d);
const fmt = (v: number) => v.toFixed(1).replace(".", ",");
// path con el mismo formato que la app: "/tv/123&language=es-ES&page=2"
async function tmdb(path: string): Promise<any> {
  try {
    const [ruta, ...params] = path.split("&");
    const url = new URL("https://api.themoviedb.org/3" + ruta);
    params.forEach((kv) => { const i = kv.indexOf("="); if (i > 0) url.searchParams.set(kv.slice(0, i), decodeURIComponent(kv.slice(i + 1))); });
    const h: Record<string, string> = { accept: "application/json" };
    if (TMDB_SECRETO.startsWith("eyJ")) h.Authorization = `Bearer ${TMDB_SECRETO}`; else url.searchParams.set("api_key", TMDB_SECRETO);
    const r = await fetch(url, { headers: h });
    return r.ok ? await r.json() : {};
  } catch { return {}; }
}
// Mismo cálculo que la app (con los datos de una lista de TMDB: sin director ni duración)
function predecir(m: any, tipo: string, x: any): number {
  const f = x.release_date || x.first_air_date || "", y = f ? Number(f.slice(0, 4)) : 0;
  const r: Record<string, string[]> = {
    g: (x.genre_ids || []).slice(0, 3).map((g: number) => "g" + g), e: y ? ["e" + Math.floor(y / 10) * 10] : [],
    l: x.original_language ? ["l" + x.original_language] : [], p: (x.origin_country || []).slice(0, 2).map((c: string) => "p" + c), t: ["t" + tipo],
  };
  let v = m.media + (x.vote_average > 0 && x.vote_count >= 20 ? m.s * (x.vote_average - m.mva) : 0);
  for (const g in r) if (r[g].length) v += W[g] * r[g].reduce((a, k) => a + (m.ef[k] || 0), 0) / r[g].length;
  return Math.max(1, Math.min(10, v));
}

async function avisosDe(sb: any, uid: string, perfil: any) {
  const tipos: string[] = perfil?.tipos || ["episodios", "llegadas", "estrenos"], hoy = hoyMadrid(), avisos: any[] = [];
  const { data: filas } = await sb.from("mi_biblioteca").select("tmdb_id,tipo,titulo,visto,pendiente,episodios_vistos").eq("user_id", uid);
  const vistos = new Set((filas || []).filter((x: any) => x.visto).map((x: any) => `${x.tmdb_id}-${x.tipo}`));
  // 1 · episodios que salen hoy
  if (tipos.includes("episodios")) {
    const series = (filas || []).filter((x: any) => x.tipo === "tv" && (x.visto || x.pendiente || (x.episodios_vistos && Object.keys(x.episodios_vistos).length))).slice(0, 60);
    for (let i = 0; i < series.length; i += 6) {
      const lote = await Promise.all(series.slice(i, i + 6).map((x: any) => tmdb(`/tv/${x.tmdb_id}&language=es-ES`)));
      lote.forEach((d: any) => {
        const ep = d?.next_episode_to_air;
        if (ep && ep.air_date === hoy) avisos.push({ clave: `ep:${d.id}:${ep.season_number}:${ep.episode_number}`, prio: 3,
          title: `📺 Hoy hay episodio nuevo de ${d.name}`, body: `T${ep.season_number} · E${ep.episode_number}${ep.name && !/^Episodio \d+$/i.test(ep.name) ? ` · ${ep.name}` : ""}`, url: `./?id=${d.id}&tipo=tv`, tag: `ep-${d.id}` });
      });
    }
  }
  const m = perfil?.modelo, umbral = m ? Math.max(8, m.media + 1.2) : 99;
  const estado = perfil?.estado || {};
  // 2 · novedades en tus plataformas que te van a encantar (se compara con lo que había ayer).
  //     Sin plataformas marcadas: en cualquiera de las principales de España.
  if (m && tipos.includes("llegadas")) {
    const nuevoEstado: Record<string, number[]> = {};
    const grupos: string[][] = perfil.plats?.length ? perfil.plats.map((x: string) => [x]) : [Object.keys(PLATS)];
    for (const grupo of grupos) for (const t of ["movie", "tv"]) {
      const sin = t === "movie" ? "99,10770" : "10763,10764,10767,99", n = grupo.length > 1 ? 5 : 3;
      const pags = await Promise.all(Array.from({ length: n }, (_, i) => i + 1).map((pg) => tmdb(`/discover/${t}&language=es-ES&watch_region=ES&with_watch_providers=${grupo.join("|")}&with_watch_monetization_types=flatrate&without_genres=${sin}&sort_by=popularity.desc&vote_count.gte=${t === "movie" ? 80 : 40}&page=${pg}`)));
      const lista = pags.flatMap((d: any) => d.results || []), clave = `${grupo.join("|")}:${t}`, antes = estado.catalogo?.[clave];
      nuevoEstado[clave] = lista.map((x: any) => x.id);
      if (!lista.length) { nuevoEstado[clave] = antes || []; continue; } // TMDB no respondió: se deja como estaba
      if (!antes || !antes.length) continue; // primera vez: solo se guarda lo que hay
      const ya = new Set(antes);
      const mejor = lista.filter((x: any) => !ya.has(x.id) && !vistos.has(`${x.id}-${t}`)).map((x: any) => ({ x, v: predecir(m, t, x) })).sort((a: any, b: any) => b.v - a.v)[0];
      if (!mejor || mejor.v < umbral) continue;
      let donde = grupo.length === 1 ? PLATS[grupo[0]] : "";
      if (!donde) { // en qué plataforma está, para decirlo en el aviso
        const pv = await tmdb(`/${t}/${mejor.x.id}/watch/providers`);
        const f = (pv?.results?.ES?.flatrate || []).find((x: any) => PLATS[String(x.provider_id)]);
        donde = f ? PLATS[String(f.provider_id)] : "tus plataformas";
      }
      avisos.push({ clave: `llega:${t}:${mejor.x.id}`, prio: mejor.v,
        title: `🔮 Llega a ${donde} algo que le pondrías un ${fmt(mejor.v)}`, body: `${mejor.x.title || mejor.x.name}${(mejor.x.release_date || mejor.x.first_air_date || "").slice(0, 4) ? ` (${(mejor.x.release_date || mejor.x.first_air_date).slice(0, 4)})` : ""} · ${t === "tv" ? "serie" : "película"}`, url: `./?id=${mejor.x.id}&tipo=${t}`, tag: `llega-${mejor.x.id}` });
    }
    estado.catalogo = nuevoEstado;
  }
  // 3 · los viernes: el estreno de cine de la semana que más te va a gustar
  const diaSemana = new Date(hoy + "T12:00:00Z").getUTCDay();
  if (m && tipos.includes("estrenos") && diaSemana === 5) {
    const fin = hoyMadrid(new Date(Date.now() + 6 * 864e5)), ini = hoyMadrid(new Date(Date.now() - 2 * 864e5));
    const d = await tmdb(`/discover/movie&language=es-ES&region=ES&with_release_type=3&release_date.gte=${ini}&release_date.lte=${fin}&sort_by=popularity.desc`);
    const mejor = (d.results || []).filter((x: any) => !vistos.has(`${x.id}-movie`)).map((x: any) => ({ x, v: predecir(m, "movie", x) })).sort((a: any, b: any) => b.v - a.v)[0];
    if (mejor && mejor.v >= Math.max(7.5, m.media + 0.8)) avisos.push({ clave: `cine:${mejor.x.id}`, prio: mejor.v - 1,
      title: `🍿 Este finde en cines: ${mejor.x.title}`, body: `Le pondrías un ${fmt(mejor.v)}. Es el estreno de la semana que más encaja contigo.`, url: `./?id=${mejor.x.id}&tipo=movie`, tag: `cine-${mejor.x.id}` });
  }
  return { avisos, estado };
}

async function enviar(sb: any, subs: any[], payload: any) {
  let ok = 0;
  for (const s of subs) {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 6 * 3600 }); ok++; }
    catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await sb.from("push_suscripciones").delete().eq("endpoint", s.endpoint); }
  }
  return ok;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const sb = createClient(SB_URL, SB_KEY);
  const cuerpo = await req.json().catch(() => ({}));
  const json = (o: any, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
  // Aviso de prueba, pedido desde la app por el propio usuario
  if (cuerpo.prueba) {
    const token = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
    const { data } = await sb.auth.getUser(token);
    if (!data?.user) return json({ error: "sin sesión" }, 401);
    const { data: subs } = await sb.from("push_suscripciones").select("*").eq("user_id", data.user.id);
    const n = await enviar(sb, subs || [], { title: "🎬 CineMood", body: "¡Listo! Así te llegarán los avisos.", url: "./" });
    return json({ enviados: n });
  }
  // Descarga terminada en el NAS. Solo la clave de servicio puede usar la API de administración de usuarios:
  // así se comprueba que la llamada viene del servicio del NAS y no de cualquiera.
  if (cuerpo.descarga) {
    const d = cuerpo.descarga, token = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
    if (!token || !d?.user_id) return json({ error: "datos incompletos" }, 400);
    const { error } = await createClient(SB_URL, token).auth.admin.getUserById(String(d.user_id));
    if (error) return json({ error: "no autorizado" }, 401);
    const { data: perfil } = await sb.from("push_perfil").select("tipos").eq("user_id", d.user_id).maybeSingle();
    if ((perfil?.tipos || []).includes("sin-descargas")) return json({ enviados: 0, motivo: "desactivado por el usuario" });
    const { data: subs } = await sb.from("push_suscripciones").select("*").eq("user_id", d.user_id);
    const titulo = String(d.titulo || "Tu descarga").slice(0, 120), detalle = d.detalle ? ` · ${String(d.detalle).slice(0, 60)}` : "";
    const n = await enviar(sb, subs || [], { title: "📥 Descarga terminada", body: `${titulo}${detalle} ya está en el NAS y aparecerá en Plex.`, url: "./?accion=descargas", tag: `nas-${String(d.id || titulo).slice(0, 60)}` });
    return json({ enviados: n });
  }
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) return json({ error: "no autorizado" }, 401);
  if (cuerpo.diagnostico) { const d = await tmdb("/movie/27205&language=es-ES"); return json({ clave_tmdb: !!TMDB_SECRETO, prueba_tmdb: d.title || null }); }
  const { data: todas } = await sb.from("push_suscripciones").select("*");
  const porUsuario: Record<string, any[]> = {};
  (todas || []).forEach((s: any) => (porUsuario[s.user_id] = porUsuario[s.user_id] || []).push(s));
  const resumen: any[] = [];
  for (const [uid, subs] of Object.entries(porUsuario)) {
    try {
      const { data: perfil } = await sb.from("push_perfil").select("*").eq("user_id", uid).maybeSingle();
      const { avisos, estado } = await avisosDe(sb, uid, perfil);
      if (perfil) await sb.from("push_perfil").update({ estado }).eq("user_id", uid);
      const { data: ya } = await sb.from("push_enviados").select("clave").eq("user_id", uid).in("clave", avisos.map((a) => a.clave).concat(["-"]));
      const yaSet = new Set((ya || []).map((x: any) => x.clave));
      const nuevos = avisos.filter((a) => !yaSet.has(a.clave)).sort((a, b) => b.prio - a.prio).slice(0, MAX_AVISOS);
      for (const a of nuevos) { await enviar(sb, subs, { title: a.title, body: a.body, url: a.url, tag: a.tag }); await sb.from("push_enviados").insert({ user_id: uid, clave: a.clave }); }
      let podcasts = 0;
      if ((perfil?.tipos || []).includes("podcasts")) {
        try {
          const { data: u } = await sb.auth.admin.getUserById(uid);
          const eps = await ultimos(seguidos(u?.user?.user_metadata), Date.now() - 26 * 3600e3);
          const { data: yaP } = await sb.from("push_enviados").select("clave").eq("user_id", uid).in("clave", eps.map((x) => `pod:${x.id}`).concat(["-"]));
          const yaPod = new Set((yaP || []).map((x: any) => x.clave)), frescos = eps.filter((x) => !yaPod.has(`pod:${x.id}`)), a = avisoPodcasts(frescos);
          if (a && await enviar(sb, subs, a)) { podcasts = frescos.length; await sb.from("push_enviados").insert(frescos.map((x) => ({ user_id: uid, clave: `pod:${x.id}` }))); }
        } catch (e) { console.error("podcasts", String(e)); }
      }
      resumen.push({ uid: uid.slice(0, 8), avisos: nuevos.length, podcasts });
    } catch (e) { resumen.push({ uid: uid.slice(0, 8), error: String(e) }); }
  }
  return json({ ok: true, resumen });
});
