// CineMood · Registro abierto con aprobación manual.
// Cuando alguien crea una cuenta, la web llama aquí (POST) para avisar al administrador por
// email, con un enlace de un solo uso para aprobar o rechazar. Mientras no se apruebe, la cuenta
// existe en Supabase Auth pero no está en «cm_permitidos», así que no puede entrar en CineMood
// (lo comprueba _cmAplicarSesion en nucleo.js).
//
//   POST sin sesión (la apikey basta): {"accion":"solicitar", "user_id":"...", "email":"..."}
//   GET  (el enlace del email):        ?token=...&accion=aprobar|rechazar
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const RESEND_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const EMAIL_ADMIN = "ferrerasdorado@gmail.com";
const EMAIL_DESDE = Deno.env.get("RESEND_FROM") || "CineMood <onboarding@resend.dev>";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };

function html(cuerpo: string, status = 200) {
  return new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>CineMood</title>
    <style>body{font-family:system-ui,sans-serif;background:#121413;color:#ECEBE6;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
    .caja{max-width:420px;text-align:center;padding:32px}h1{font-size:22px}p{color:#AEB1AA}</style></head>
    <body><div class="caja"><h1>CineMood</h1><p>${cuerpo}</p></div></body></html>`,
    { status, headers: { ...CORS, "Content-Type": "text/html; charset=utf-8" } });
}

async function enviarEmail(asunto: string, cuerpoHtml: string) {
  if (!RESEND_KEY) { console.warn("Falta RESEND_API_KEY: no se envía el email, solo se registra la solicitud."); return; }
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: EMAIL_DESDE, to: [EMAIL_ADMIN], subject: asunto, html: cuerpoHtml }),
    });
  } catch (e) { console.error("Error enviando email:", e); }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const sb = createClient(SB_URL, SB_KEY);
  const url = new URL(req.url);

  // ── El enlace del email: aprobar o rechazar ──
  if (req.method === "GET") {
    const token = url.searchParams.get("token") || "";
    const accion = url.searchParams.get("accion") || "";
    if (!token || (accion !== "aprobar" && accion !== "rechazar")) return html("Enlace no válido.", 400);

    const { data: sol } = await sb.from("cm_solicitudes_acceso").select("*").eq("token", token).maybeSingle();
    if (!sol) return html("Ese enlace no existe o ya se usó.", 404);
    if (sol.resuelta) return html(`Esta solicitud ya se resolvió antes (${sol.decision === "aprobada" ? "aprobada" : "rechazada"}).`);

    if (accion === "aprobar") {
      const { error } = await sb.from("cm_permitidos").insert({ user_id: sol.user_id });
      if (error && !/duplicate key/i.test(error.message)) return html("No se ha podido aprobar: " + error.message, 500);
      await sb.from("cm_solicitudes_acceso").update({ resuelta: true, decision: "aprobada", resuelta_en: new Date().toISOString() }).eq("id", sol.id);
      return html(`✅ Cuenta aprobada: <b>${sol.email}</b> ya puede entrar en CineMood.`);
    } else {
      await sb.from("cm_solicitudes_acceso").update({ resuelta: true, decision: "rechazada", resuelta_en: new Date().toISOString() }).eq("id", sol.id);
      // Se borra la cuenta de Auth: si quiere volver a intentarlo, tendrá que registrarse de nuevo
      await sb.auth.admin.deleteUser(sol.user_id).catch(() => {});
      return html(`❌ Solicitud de <b>${sol.email}</b> rechazada. La cuenta se ha eliminado.`);
    }
  }

  // ── Aviso de una cuenta nueva (lo llama la web justo después de crear la cuenta) ──
  const json = (o: any, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
  const cuerpo = await req.json().catch(() => ({}));
  if (cuerpo.accion !== "solicitar" || !cuerpo.user_id || !cuerpo.email) return json({ error: "datos incompletos" }, 400);

  // Se comprueba que esa cuenta existe de verdad en Auth con ese email (no basta con que lo diga el cliente)
  const { data: usuario, error: errUsuario } = await sb.auth.admin.getUserById(String(cuerpo.user_id));
  if (errUsuario || !usuario?.user || usuario.user.email?.toLowerCase() !== String(cuerpo.email).toLowerCase()) {
    return json({ error: "no se pudo verificar la cuenta" }, 400);
  }

  const token = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
  const { error: errIns } = await sb.from("cm_solicitudes_acceso").insert({ user_id: usuario.user.id, email: usuario.user.email, token });
  if (errIns) return json({ error: errIns.message }, 500);

  const base = `${SB_URL}/functions/v1/cinemood-signup`;
  const aprobar = `${base}?token=${token}&accion=aprobar`;
  const rechazar = `${base}?token=${token}&accion=rechazar`;
  await enviarEmail(
    `CineMood · Nueva cuenta pendiente: ${usuario.user.email}`,
    `<div style="font-family:sans-serif">
      <p>Alguien se ha registrado en CineMood: <b>${usuario.user.email}</b></p>
      <p>
        <a href="${aprobar}" style="background:#3d6651;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;margin-right:10px">✅ Aprobar</a>
        <a href="${rechazar}" style="background:#b3261e;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">❌ Rechazar</a>
      </p>
    </div>`,
  );
  return json({ ok: true });
});
