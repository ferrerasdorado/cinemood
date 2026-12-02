// CineMood · Premium: canjear un código promocional y comprobar el estado premium.
// El cliente NUNCA escribe directamente en «premium»: todo pasa por aquí, con la clave de servicio,
// para que nadie pueda regalarse el premium a sí mismo saltándose la comprobación del código.
//
// POST con sesión del usuario (cabecera Authorization):
//   {"accion":"canjear", "codigo":"AMIGOS2026"} → canjea el código y activa premium para ese usuario
//   {"accion":"estado"}                          → {"premium": true|false, "origen": "...", "vence_en": "..."}
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const sb = createClient(SB_URL, SB_KEY);
  const json = (o: any, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

  const token = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
  const { data: sesion } = await sb.auth.getUser(token);
  if (!sesion?.user) return json({ error: "sin sesión" }, 401);
  const uid = sesion.user.id;

  const cuerpo = await req.json().catch(() => ({}));

  if (cuerpo.accion === "estado") {
    const { data } = await sb.from("premium").select("origen,vence_en").eq("user_id", uid).maybeSingle();
    const activo = !!data && (data.vence_en == null || new Date(data.vence_en) > new Date());
    return json({ premium: activo, origen: data?.origen ?? null, vence_en: data?.vence_en ?? null });
  }

  if (cuerpo.accion === "canjear") {
    const codigo = String(cuerpo.codigo || "").trim().toUpperCase();
    if (!codigo) return json({ error: "Escribe un código." }, 400);

    const { data: fila, error: errCod } = await sb.from("codigos_promocionales").select("*").eq("codigo", codigo).maybeSingle();
    if (errCod || !fila) return json({ error: "Ese código no existe." }, 404);
    if (!fila.activo) return json({ error: "Ese código ya no está activo." }, 400);
    if (fila.usos_actuales >= fila.usos_maximos) return json({ error: "Ese código ya se ha usado el máximo de veces permitido." }, 400);

    // Ya es premium (fijo, por Stripe o por otro código): no hace falta gastar el código
    const { data: actual } = await sb.from("premium").select("user_id").eq("user_id", uid).maybeSingle();
    if (actual) return json({ ok: true, ya_era_premium: true });

    const { error: errInc } = await sb.from("codigos_promocionales")
      .update({ usos_actuales: fila.usos_actuales + 1 }).eq("codigo", codigo).eq("usos_actuales", fila.usos_actuales);
    if (errInc) return json({ error: "No se ha podido canjear el código. Inténtalo de nuevo." }, 500);

    const { error: errPrem } = await sb.from("premium").insert({ user_id: uid, origen: "codigo", vence_en: null, codigo_usado: codigo });
    if (errPrem) return json({ error: "No se ha podido activar el premium. Inténtalo de nuevo." }, 500);

    return json({ ok: true });
  }

  return json({ error: "acción no reconocida" }, 400);
});
