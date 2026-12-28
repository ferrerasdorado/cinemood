// CineMood · Vincular Android TV por QR (device login)
//
// La TV enseña un QR. El móvil (ya con sesión iniciada) lo abre y confirma: entonces esta función
// crea una sesión NUEVA e independiente para la TV (sin tocar la del móvil) y la guarda un ratito.
// La TV la recoge y queda dentro. El código es de un solo uso y caduca a los 5 minutos.
// Cada tele vinculada queda apuntada en cm_teles (con el id de su sesión) para poder verla y quitarla desde el móvil.
//
// Acciones (POST JSON { accion, code, ... }):
//   crear    -> la TV reserva un código nuevo.            (sin sesión; con límite por IP y total)
//   sondear  -> la TV pregunta si el móvil ya ha vinculado. (sin sesión) Devuelve tokens una sola vez.
//   vincular -> el móvil autoriza ese código.               (requiere Authorization: Bearer <sesión del móvil>)
//   listar   -> el móvil pide sus teles vinculadas.         (requiere sesión)
//   quitar   -> el móvil quita una tele { id }: se borra su sesión y deja de poder renovarla. (requiere sesión)
//
// Claves de error: metodo, json, accion, code, sin_sesion, sesion_invalida, codigo_desconocido, caducado,
//   ya_vinculado (409), demasiados (429), id, no_encontrada (404), no_codigo, no_enlace, no_sesion, no_guardado, fallo.
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { LIMITES, esUuid, huellaIp, ipCliente, limiteCrear, nombreTele, sessionIdDeJwt, yaVinculado } from './logica.ts'

const URL = Deno.env.get('SUPABASE_URL')!
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
// Cliente SOLO para la base de datos (service role). Nunca se le llama a auth: verifyOtp le cambiaría
// la sesión en memoria y las escrituras dejarían de ir como service role (y RLS las bloquearía sin aviso).
const db = () => createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } })
// Cliente aparte para auth (verifyOtp le cambia la sesión: no se usa para la BD)
const clienteAuth = () => createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } })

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
const hace = (ms: number) => new Date(Date.now() - ms).toISOString()

// Usuario de la sesión del móvil (Authorization: Bearer …), o la respuesta de error
async function usuarioDe(req: Request): Promise<{ id: string, email: string } | Response> {
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
  if (!jwt) return json({ error: 'sin_sesion' }, 401)
  const { data: u, error } = await clienteAuth().auth.getUser(jwt)
  if (error || !u?.user?.id || !u.user.email) return json({ error: 'sesion_invalida' }, 401)
  return { id: u.user.id, email: u.user.email }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'metodo' }, 405)

  let cuerpo: Record<string, unknown>
  try { cuerpo = await req.json() } catch { return json({ error: 'json' }, 400) }
  if (!cuerpo || typeof cuerpo !== 'object') return json({ error: 'json' }, 400)
  const accion = String(cuerpo.accion || '')

  try {
    if (accion === 'crear') {
      const admin = db()
      // Limpieza de paso: códigos y tokens que nadie recogió
      await admin.from('cm_tv_login').delete().lt('creado', hace(LIMITES.limpiezaMs))

      const ip = await huellaIp(ipCliente(req.headers))
      const desde = hace(LIMITES.ventanaMs)
      const [porIp, total] = await Promise.all([
        admin.from('cm_tv_login').select('code', { count: 'exact', head: true }).eq('ip', ip).gte('creado', desde),
        admin.from('cm_tv_login').select('code', { count: 'exact', head: true }).gte('creado', desde),
      ])
      if (porIp.error || total.error) throw porIp.error || total.error
      const limite = limiteCrear(porIp.count ?? 0, total.count ?? 0)
      // La TV trata cualquier respuesta que no sea 200 como «sin conexión» y lo reintenta a los pocos segundos
      if (limite) return json({ error: limite }, 429)

      const nombre = nombreTele(cuerpo.nombre, req.headers.get('user-agent'))
      for (let i = 0; i < 5; i++) {
        const code = codigoNuevo()
        const { error } = await admin.from('cm_tv_login').insert({ code, listo: false, ip, nombre })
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
      const u = await usuarioDe(req)
      if (u instanceof Response) return u

      const admin = db()   // cliente limpio SOLO para la BD
      const { data: fila } = await admin.from('cm_tv_login').select('creado, listo, access_token, refresh_token, nombre').eq('code', code).maybeSingle()
      if (!fila) return json({ error: 'codigo_desconocido' }, 404)
      if (yaVinculado(fila)) return json({ error: 'ya_vinculado' }, 409)   // no se pisa una vinculación ya hecha
      if (Date.now() - new Date(fila.creado).getTime() > CADUCA_MS) {
        await admin.from('cm_tv_login').delete().eq('code', code)
        return json({ error: 'caducado' }, 410)
      }

      // Sesión NUEVA e independiente para la TV (no toca la del móvil)
      const auth = clienteAuth()
      const { data: link, error: eL } = await auth.auth.admin.generateLink({ type: 'magiclink', email: u.email })
      if (eL || !link?.properties?.hashed_token) { console.error('tv-login generateLink', eL); return json({ error: 'no_enlace' }, 500) }
      const { data: ses, error: eV } = await auth.auth.verifyOtp({ type: 'email', token_hash: link.properties.hashed_token })
      if (eV || !ses?.session) { console.error('tv-login verifyOtp', eV); return json({ error: 'no_sesion' }, 500) }

      // Se apunta la tele (con el id de su sesión) antes de entregar los tokens: así siempre se puede quitar
      const sessionId = sessionIdDeJwt(ses.session.access_token)
      let teleId: string | null = null
      if (sessionId) {
        const { data: t, error: eT } = await admin.from('cm_teles')
          .insert({ user_id: u.id, session_id: sessionId, nombre: fila.nombre || 'Tele' }).select('id').single()
        if (eT || !t) {
          console.error('tv-login cm_teles', eT)
          await admin.rpc('cm_tele_revocar_sesion', { p_user: u.id, p_session: sessionId })
          return json({ error: 'no_guardado' }, 500)
        }
        teleId = t.id
      } else console.error('tv-login: el access token no trae session_id; la tele no saldrá en la lista')

      // Solo si sigue sin vincular (dos móviles a la vez con el mismo código: gana el primero)
      const { data: hecho, error: eUpd } = await admin.from('cm_tv_login').update({
        listo: true,
        access_token: ses.session.access_token,
        refresh_token: ses.session.refresh_token,
      }).eq('code', code).eq('listo', false).select('code')
      if (eUpd || !hecho?.length) {
        if (eUpd) console.error('tv-login update', eUpd)
        if (teleId) await admin.rpc('cm_tele_quitar', { p_user: u.id, p_id: teleId })
        else if (sessionId) await admin.rpc('cm_tele_revocar_sesion', { p_user: u.id, p_session: sessionId })
        return eUpd ? json({ error: 'no_guardado' }, 500) : json({ error: 'ya_vinculado' }, 409)
      }
      return json({ estado: 'vinculado' })
    }

    if (accion === 'listar') {
      const u = await usuarioDe(req)
      if (u instanceof Response) return u
      // La función borra de paso las teles cuya sesión ya no existe (caducó o se cerró)
      const { data, error } = await db().rpc('cm_teles_listar', { p_user: u.id })
      if (error) throw error
      return json({ teles: data || [] })
    }

    if (accion === 'quitar') {
      const id = cuerpo.id
      if (!esUuid(id)) return json({ error: 'id' }, 400)
      const u = await usuarioDe(req)
      if (u instanceof Response) return u
      const { data: ok, error } = await db().rpc('cm_tele_quitar', { p_user: u.id, p_id: id })
      if (error) throw error
      if (!ok) return json({ error: 'no_encontrada' }, 404)
      return json({ estado: 'quitada' })
    }

    return json({ error: 'accion' }, 400)
  } catch (e) {
    console.error('tv-login', accion, e)   // el detalle se queda en los logs, no se manda al cliente
    return json({ error: 'fallo' }, 500)
  }
})
