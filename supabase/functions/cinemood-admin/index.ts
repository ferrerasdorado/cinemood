// CineMood · panel de usuarios. Solo responde a cuentas que estén en la tabla cm_admins.
// Acciones (POST con JSON): listar · crear {email, password, nombre?} · nombre {id, nombre} · clave {id, password} · bloquear {id, si} · borrar {id}
//   · aprobar_solicitud {id} · rechazar_solicitud {id}  (altas abiertas pendientes de revisar, cm_solicitudes_acceso)
//   · dar_premium {id, dias}  (dias=null → sin caducidad) · quitar_premium {id}
// La clave maestra (service role) solo existe aquí, en el servidor: nunca va dentro de la app.
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const resp = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return resp({ error: "Método no permitido." }, 405);
  try {
    const sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: quien, error: errQuien } = await sb.auth.getUser(token);
    const yo = quien?.user;
    if (errQuien || !yo) return resp({ error: "Inicia sesión en CineMood." }, 401);
    const { data: esAdmin } = await sb.from("cm_admins").select("user_id").eq("user_id", yo.id).maybeSingle();
    if (!esAdmin) return resp({ error: "Esta cuenta no puede gestionar usuarios." }, 403);

    const b = await req.json().catch(() => ({}));
    const id = typeof b.id === "string" ? b.id : "";
    const clave = typeof b.password === "string" ? b.password : "";
    if (["clave", "bloquear", "borrar", "dar_premium", "quitar_premium"].includes(b.accion) && !id) return resp({ error: "Falta el usuario." }, 400);
    if (["bloquear", "borrar"].includes(b.accion) && id === yo.id) return resp({ error: "No puedes hacerte eso a ti mismo." }, 400);
    if (["crear", "clave"].includes(b.accion) && clave.length < 8) return resp({ error: "La contraseña tiene que tener al menos 8 caracteres." }, 400);

    switch (b.accion) {
      case "listar": {
        const todos: any[] = [];
        for (let page = 1; page <= 20; page++) {
          const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
          if (error) throw error;
          todos.push(...data.users);
          if (data.users.length < 200) break;
        }
        const [{ data: accesos }, { data: admins }, { data: pendientes }, { data: premiums }, { data: perfilesTodos }] = await Promise.all([
          sb.from("cm_accesos").select("user_id, ultimo, veces, dispositivo"),
          sb.from("cm_admins").select("user_id"),
          sb.from("cm_solicitudes_acceso").select("id, user_id, email, creada_en").eq("resuelta", false),
          sb.from("premium").select("user_id, origen, vence_en, stripe_subscription_id, codigo_usado"),
          sb.from("cm_perfiles").select("user_id, nombre, avatar, color, orden").order("orden", { ascending: true }),
        ]);
        const idsPendientes = new Set((pendientes || []).map((p: any) => p.user_id));
        // Las cuentas ya creadas antes quedan autorizadas al abrir el panel (p. ej. las que se crean a mano
        // aquí mismo) — las que tienen una ALTA ABIERTA sin resolver se quedan fuera: esas las decides tú.
        await sb.from("cm_permitidos").upsert(
          todos.filter((u: any) => !idsPendientes.has(u.id)).map((u: any) => ({ user_id: u.id })),
          { ignoreDuplicates: true },
        );
        const acc = new Map((accesos || []).map((a: any) => [a.user_id, a]));
        const adm = new Set((admins || []).map((a: any) => a.user_id));
        const prem = new Map((premiums || []).map((p: any) => [p.user_id, p]));
        const perf = new Map<string, any[]>();
        (perfilesTodos || []).forEach((p: any) => { if (!perf.has(p.user_id)) perf.set(p.user_id, []); perf.get(p.user_id)!.push(p); });
        const usuarios = todos.filter((u: any) => !idsPendientes.has(u.id)).map((u: any) => {
          const a: any = acc.get(u.id) || {};
          const p: any = prem.get(u.id);
          const premiumActivo = !!p && (!p.vence_en || new Date(p.vence_en) > new Date());
          return {
            id: u.id, email: u.email, nombre: u.user_metadata?.nombre || "", creado: u.created_at,
            ultimo_login: u.last_sign_in_at || null, ultimo_uso: a.ultimo || null, veces: a.veces || 0, dispositivo: a.dispositivo || "",
            bloqueado: !!(u.banned_until && new Date(u.banned_until) > new Date()), admin: adm.has(u.id), yo: u.id === yo.id,
            premium: premiumActivo,
            premium_origen: p?.origen || null, premium_vence: p?.vence_en || null,
            premium_codigo: p?.codigo_usado || null, premium_stripe: !!p?.stripe_subscription_id,
            perfiles: perf.get(u.id) || [],
          };
        }).sort((x, y) => String(y.ultimo_uso || y.ultimo_login || y.creado).localeCompare(String(x.ultimo_uso || x.ultimo_login || x.creado)));
        const solicitudes = (pendientes || []).map((p: any) => ({ id: p.id, email: p.email, creada: p.creada_en }))
          .sort((x: any, y: any) => String(y.creada).localeCompare(String(x.creada)));
        return resp({ usuarios, solicitudes });
      }
      case "aprobar_solicitud": {
        if (!b.id) return resp({ error: "Falta la solicitud." }, 400);
        const { data: sol } = await sb.from("cm_solicitudes_acceso").select("*").eq("id", b.id).eq("resuelta", false).maybeSingle();
        if (!sol) return resp({ error: "Esa solicitud ya no está pendiente." }, 404);
        const { error } = await sb.from("cm_permitidos").upsert({ user_id: sol.user_id }, { ignoreDuplicates: true });
        if (error) return resp({ error: error.message }, 500);
        await sb.from("cm_solicitudes_acceso").update({ resuelta: true, decision: "aprobada", resuelta_en: new Date().toISOString() }).eq("id", sol.id);
        return resp({ ok: true });
      }
      case "rechazar_solicitud": {
        if (!b.id) return resp({ error: "Falta la solicitud." }, 400);
        const { data: sol } = await sb.from("cm_solicitudes_acceso").select("*").eq("id", b.id).eq("resuelta", false).maybeSingle();
        if (!sol) return resp({ error: "Esa solicitud ya no está pendiente." }, 404);
        await sb.from("cm_solicitudes_acceso").update({ resuelta: true, decision: "rechazada", resuelta_en: new Date().toISOString() }).eq("id", sol.id);
        // Se borra la cuenta de Auth: si quiere volver a intentarlo, tendrá que registrarse de nuevo
        await sb.auth.admin.deleteUser(sol.user_id).catch(() => {});
        return resp({ ok: true });
      }
      case "crear": {
        const email = String(b.email || "").trim().toLowerCase();
        if (!EMAIL.test(email)) return resp({ error: "Ese email no parece válido." }, 400);
        const nombre = String(b.nombre || "").trim().slice(0, 40);
        const { data, error } = await sb.auth.admin.createUser({ email, password: clave, email_confirm: true, user_metadata: nombre ? { nombre } : {} });
        if (error) return resp({ error: /already|registered|exists/i.test(error.message) ? "Ya hay una cuenta con ese email." : error.message }, 400);
        // sin esto la cuenta existe pero la app y el catálogo no la dejan entrar
        const { error: e2 } = await sb.from("cm_permitidos").upsert({ user_id: data.user!.id });
        if (e2) return resp({ error: "Cuenta creada, pero no se ha podido autorizar: " + e2.message }, 500);
        return resp({ ok: true, id: data.user?.id });
      }
      case "clave": {
        const { error } = await sb.auth.admin.updateUserById(id, { password: clave });
        if (error) return resp({ error: error.message }, 400);
        return resp({ ok: true });
      }
      case "nombre": {
        // se mezcla con lo que ya hay en la cuenta (ahí se guardan también notas, motivos, porra…)
        const { data: actual, error: e1 } = await sb.auth.admin.getUserById(id);
        if (e1 || !actual?.user) return resp({ error: "No encuentro ese usuario." }, 404);
        const nombre = String(b.nombre || "").trim().slice(0, 40);
        const meta = { ...(actual.user.user_metadata || {}), nombre };
        const { error } = await sb.auth.admin.updateUserById(id, { user_metadata: meta });
        if (error) return resp({ error: error.message }, 400);
        return resp({ ok: true });
      }
      case "bloquear": {
        const { error } = await sb.auth.admin.updateUserById(id, { ban_duration: b.si ? "876000h" : "none" });
        if (error) return resp({ error: error.message }, 400);
        return resp({ ok: true });
      }
      case "borrar": {
        const { error } = await sb.auth.admin.deleteUser(id);
        if (error) return resp({ error: "No se ha podido borrar (puede que tenga datos enlazados). Puedes bloquearlo en su lugar." }, 400);
        return resp({ ok: true });
      }
      case "dar_premium": {
        // b.dias: número de días desde ahora, o null para que no caduque nunca (como las cuentas fijas)
        const dias = b.dias === null ? null : Number(b.dias);
        if (dias !== null && (!Number.isFinite(dias) || dias <= 0 || dias > 3650)) return resp({ error: "Número de días no válido." }, 400);
        const vence = dias === null ? null : new Date(Date.now() + dias * 86400000).toISOString();
        const { data: actual } = await sb.from("premium").select("*").eq("user_id", id).maybeSingle();
        const fila = {
          user_id: id, origen: actual?.origen || "fijo", vence_en: vence,
          stripe_customer_id: actual?.stripe_customer_id ?? null, stripe_subscription_id: actual?.stripe_subscription_id ?? null,
          codigo_usado: actual?.codigo_usado ?? null,
        };
        const { error } = await sb.from("premium").upsert(fila, { onConflict: "user_id" });
        if (error) return resp({ error: error.message }, 500);
        return resp({ ok: true });
      }
      case "quitar_premium": {
        const { error } = await sb.from("premium").delete().eq("user_id", id);
        if (error) return resp({ error: error.message }, 500);
        return resp({ ok: true });
      }
      default:
        return resp({ error: "Acción desconocida." }, 400);
    }
  } catch (e) {
    return resp({ error: String((e as Error)?.message || e) }, 500);
  }
});
