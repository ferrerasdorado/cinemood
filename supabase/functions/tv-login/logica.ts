// CineMood · tv-login: piezas sin red ni base de datos (se prueban con node --test en pruebas/tv-login.test.mjs)

/** Límites para pedir códigos ('crear' va sin sesión): por IP y en total, contando las filas recientes */
export const LIMITES = {
  ventanaMs: 10 * 60 * 1000,   // se cuentan los códigos de los últimos 10 minutos
  porIp: 6,                    // una tele normal pide uno cada 5 minutos como mucho
  global: 120,
  limpiezaMs: 60 * 60 * 1000,  // las filas de más de una hora se borran solas
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const esUuid = (v: unknown): v is string => typeof v === 'string' && UUID.test(v)

/**
 * IP de quien llama, tal como la dejan los proxies delante de la función. '' si no viene.
 */
export function ipCliente(cab: { get(n: string): string | null }): string {
  const cf = (cab.get('cf-connecting-ip') || '').trim()
  if (cf) return cf
  const xff = (cab.get('x-forwarded-for') || '').split(',')[0].trim()
  if (xff) return xff
  return (cab.get('x-real-ip') || '').trim()
}

/**
 * La IP no se guarda tal cual: solo su huella (y la fila se borra en menos de una hora)
 */
export async function huellaIp(ip: string): Promise<string> {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('cinemood-tv|' + (ip || 'desconocida')))
  return Array.from(new Uint8Array(b).slice(0, 16), x => x.toString(16).padStart(2, '0')).join('')
}

/**
 * Lee el claim session_id de un access token de Supabase (sin verificar: el token lo acaba de emitir la propia función)
 */
export function sessionIdDeJwt(jwt: string): string | null {
  try {
    const p = String(jwt || '').split('.')[1]
    if (!p) return null
    const b64 = p.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((p.length + 3) % 4)
    const bin = atob(b64)
    const datos = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))))
    return esUuid(datos.session_id) ? datos.session_id : null
  } catch { return null }
}

/**
 * Nombre con el que se verá la tele en la lista del móvil. La app de Android TV no manda nombre (todavía):
 * si llega uno en 'crear' se usa, limpio y corto; si no, se deduce del navegador/cliente que llama (cabecera User-Agent).
 */
export function nombreTele(nombre: unknown, agente: string | null): string {
  if (typeof nombre === 'string') {
    const n = nombre.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40).trim()
    if (n) return n
  }
  if (/okhttp|android/i.test(agente || '')) return 'Android TV'
  return 'Tele'
}

/** ¿Hay que rechazar un código nuevo? Devuelve la clave de error o null */
export function limiteCrear(recientesIp: number, recientesTotal: number): 'demasiados' | null {
  if (recientesIp >= LIMITES.porIp || recientesTotal >= LIMITES.global) return 'demasiados'
  return null
}

/** ¿Ese código ya se usó para vincular? (no se pisa una vinculación hecha) */
export const yaVinculado = (fila: { listo?: boolean | null, access_token?: string | null, refresh_token?: string | null } | null): boolean => !!(fila && (fila.listo || fila.access_token || fila.refresh_token))
