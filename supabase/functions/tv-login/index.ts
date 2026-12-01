// CineMood · Vincular Android TV por QR (device login)
//
// La TV enseña un QR. El móvil (ya con sesión iniciada) lo abre y confirma: entonces esta función
// crea una sesión NUEVA e independiente para la TV (sin tocar la del móvil) y la guarda un ratito.
// La TV la recoge y queda dentro. El código es de un solo uso y caduca a los 5 minutos.
//
// Acciones (POST JSON { accion, code, ... }):
//   crear    -> la TV reserva un código nuevo.            (sin sesión)
//   sondear  -> la TV pregunta si el móvil ya ha vinculado. (sin sesión) Devuelve tokens una sola vez.
//   vincular -> el móvil autoriza ese código.               (requiere Authorization: Bearer <sesión del móvil>)
import { createClient } from 'jsr:@supabase/supabase-js@2'

const URL = Deno.env.get('SUPABASE_URL')!
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
// Cliente SOLO para la base de datos (service role). Nunca se le llama a auth: verifyOtp le cambiaría
// la sesión en memoria y las escrituras dejarían de ir como service role (y RLS las bloquearía sin aviso).
const db = () => createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } })

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const CADUCA_MS = 5 * 60 * 1000
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

// Código legible y suficientemente aleatorio (sin 0/O/1/I para que se lea bien en pantalla)
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function codigoNuevo(): string {
  const b = new Uint8Array(8); crypto.getRandomValues(b)
  return Array.from(b, x => ALFABETO[x % ALFABETO.length]).join('')
}
const codigoValido = (c: unknown): c is string => typeof c === 'string' && /^[A-Z0-9]{6,12}$/.test(c)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'metodo' }, 405)

  let cuerpo: Record<string, unknown>
  try { cuerpo = await req.json() } catch { return json({ error: 'json' }, 400) }
  const accion = String(cuerpo.accion || '')

  try {
    if (accion === 'crear') {
      const admin = db()
      for (let i = 0; i < 5; i++) {
        const code = codigoNuevo()
        const { error } = await admin.from('cm_tv_login').insert({ code, listo: false })
        if (!error) return json({ code })
      }
      return json({ error: 'no_codigo' }, 500)
    }

    if (accion === 'sondear') {
      const code = cuerpo.code
      if (!codigoValido(code)) return json({ error: 'code' }, 400)
      const admin = db()
      const { data } = await admin.from('cm_tv_login').select('listo, access_token, refresh_token, creado').eq('code', code).maybeSingle()
      if (!data) return json({ estado: 'expirado' })
      if (Date.now() - new Date(data.creado).getTime() > CADUCA_MS) {
        await admin.from('cm_tv_login').delete().eq('code', code)
        return json({ estado: 'expirado' })
      }
      if (!data.listo) return json({ estado: 'pendiente' })
      await admin.from('cm_tv_login').delete().eq('code', code)   // de un solo uso
      return json({ estado: 'ok', access_token: data.access_token, refresh_token: data.refresh_token })
    }

    if (accion === 'vincular') {
      const code = cuerpo.code
      if (!codigoValido(code)) return json({ error: 'code' }, 400)
      const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
      if (!jwt) return json({ error: 'sin_sesion' }, 401)

      // Cliente aparte para auth (verifyOtp le cambia la sesión: no se usa para la BD)
      const auth = createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } })
      const { data: u, error: eU } = await auth.auth.getUser(jwt)
      if (eU || !u?.user?.email) return json({ error: 'sesion_invalida' }, 401)
      const email = u.user.email

      const admin = db()   // cliente limpio SOLO para la BD
      const { data: fila } = await admin.from('cm_tv_login').select('creado').eq('code', code).maybeSingle()
      if (!fila) return json({ error: 'codigo_desconocido' }, 404)
      if (Date.now() - new Date(fila.creado).getTime() > CADUCA_MS) {
        await admin.from('cm_tv_login').delete().eq('code', code)
        return json({ error: 'caducado' }, 410)
      }

      // Sesión NUEVA e independiente para la TV (no toca la del móvil)
      const { data: link, error: eL } = await auth.auth.admin.generateLink({ type: 'magiclink', email })
      if (eL || !link?.properties?.hashed_token) return json({ error: 'no_enlace' }, 500)
      const { data: ses, error: eV } = await auth.auth.verifyOtp({ type: 'email', token_hash: link.properties.hashed_token })
      if (eV || !ses?.session) return json({ error: 'no_sesion' }, 500)

      const { error: eUpd } = await admin.from('cm_tv_login').update({
        listo: true,
        access_token: ses.session.access_token,
        refresh_token: ses.session.refresh_token,
      }).eq('code', code)
      if (eUpd) return json({ error: 'no_guardado', detalle: eUpd.message }, 500)
      return json({ estado: 'vinculado' })
    }

    return json({ error: 'accion' }, 400)
  } catch (e) {
    return json({ error: 'fallo', detalle: String(e) }, 500)
  }
})
