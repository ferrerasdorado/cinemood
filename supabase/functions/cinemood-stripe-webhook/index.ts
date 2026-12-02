// CineMood · Stripe webhook: Stripe avisa aquí cuando se paga, se renueva o se cancela una suscripción,
// y esta función activa o quita el Premium en la tabla «premium» (con la clave de servicio).
// verify_jwt = false (lo llama Stripe, no un usuario): la autenticidad se comprueba con la firma de Stripe.
import Stripe from 'https://esm.sh/stripe@16.12.0?target=deno'
import { createClient } from 'jsr:@supabase/supabase-js@2'

const SB_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const STRIPE_KEY = Deno.env.get('STRIPE_SECRET_KEY') || ''
const WEBHOOK_SECRET = Deno.env.get('STRIPE_WEBHOOK_SECRET') || ''

const stripe = new Stripe(STRIPE_KEY, { apiVersion: '2025-03-31.basil' as any, httpClient: Stripe.createFetchHttpClient() })
const cryptoProvider = Stripe.createSubtleCryptoProvider()
const sb = () => createClient(SB_URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } })

function finDePeriodo(sub: any): string | null {
  const t = sub?.current_period_end || sub?.items?.data?.[0]?.current_period_end
  return t ? new Date(t * 1000).toISOString() : null
}

// Activa/actualiza o quita el premium según el estado de la suscripción
async function aplicar(uid: string | null | undefined, sub: any) {
  const db = sb()
  const subId = sub?.id
  if (!uid && subId) {
    const { data } = await db.from('premium').select('user_id').eq('stripe_subscription_id', subId).maybeSingle()
    uid = data?.user_id
  }
  if (!uid) return
  const vivo = ['active', 'trialing', 'past_due'].includes(sub?.status)
  if (vivo) {
    await db.from('premium').upsert({
      user_id: uid,
      origen: 'stripe',
      vence_en: finDePeriodo(sub),
      stripe_customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer?.id ?? null,
      stripe_subscription_id: subId,
    }, { onConflict: 'user_id' })
  } else {
    // cancelada / impagada / expirada: se quita el premium
    if (subId) await db.from('premium').delete().eq('stripe_subscription_id', subId)
    else await db.from('premium').delete().eq('user_id', uid)
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('metodo', { status: 405 })
  if (!STRIPE_KEY || !WEBHOOK_SECRET) return new Response('Stripe no configurado', { status: 503 })

  const firma = req.headers.get('stripe-signature') || ''
  const cuerpo = await req.text()
  let evento: any
  try {
    evento = await stripe.webhooks.constructEventAsync(cuerpo, firma, WEBHOOK_SECRET, undefined, cryptoProvider)
  } catch (e) {
    return new Response('Firma no válida: ' + String((e as Error)?.message || e), { status: 400 })
  }

  try {
    switch (evento.type) {
      case 'checkout.session.completed': {
        const s = evento.data.object
        const uid = s.client_reference_id || s.metadata?.user_id
        if (s.subscription) {
          const sub = await stripe.subscriptions.retrieve(String(s.subscription))
          await aplicar(uid, sub)
        }
        break
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const sub = evento.data.object
        await aplicar(sub?.metadata?.user_id, sub)
        break
      }
      case 'invoice.paid':
      case 'invoice.payment_succeeded': {
        const inv = evento.data.object
        const subId = inv.subscription
        if (subId) {
          const sub = await stripe.subscriptions.retrieve(String(subId))
          await aplicar(sub?.metadata?.user_id, sub)
        }
        break
      }
    }
  } catch (e) {
    // Si algo falla al escribir, devolvemos 500 para que Stripe lo reintente
    return new Response('error: ' + String((e as Error)?.message || e), { status: 500 })
  }
  return new Response(JSON.stringify({ recibido: true }), { status: 200, headers: { 'Content-Type': 'application/json' } })
})
