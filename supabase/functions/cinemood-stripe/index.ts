// CineMood · Stripe: crear el pago (Checkout) y el portal para gestionar la suscripción.
// Suscripción mensual o anual, con 7 días de prueba. El estado premium lo activa el webhook
// (cinemood-stripe-webhook) cuando Stripe confirma el pago; aquí solo se crea la sesión.
//
// POST con sesión del usuario (Authorization: Bearer <token>):
//   {"accion":"checkout","plan":"mensual"|"anual"} -> {url}  (redirige a Stripe)
//   {"accion":"portal"}                              -> {url}  (gestionar/cancelar)
import Stripe from 'https://esm.sh/stripe@16.12.0?target=deno'
import { createClient } from 'jsr:@supabase/supabase-js@2'

const SB_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const STRIPE_KEY = Deno.env.get('STRIPE_SECRET_KEY') || ''
const PRICE_MENSUAL = Deno.env.get('STRIPE_PRICE_MENSUAL') || ''
const PRICE_ANUAL = Deno.env.get('STRIPE_PRICE_ANUAL') || ''
const APP_URL = (Deno.env.get('APP_URL') || 'https://ferrerasdorado.github.io/cinemood/').replace(/#.*$/, '')

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (!STRIPE_KEY) return json({ error: 'Stripe aún no está configurado (falta STRIPE_SECRET_KEY).' }, 503)

  const stripe = new Stripe(STRIPE_KEY, { apiVersion: '2025-03-31.basil' as any, httpClient: Stripe.createFetchHttpClient() })
  const sb = createClient(SB_URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } })

  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
  const { data: ses } = await sb.auth.getUser(token)
  if (!ses?.user) return json({ error: 'sin sesión' }, 401)
  const uid = ses.user.id
  const email = ses.user.email || undefined

  const cuerpo = await req.json().catch(() => ({} as Record<string, unknown>))

  try {
    const { data: fila } = await sb.from('premium').select('stripe_customer_id').eq('user_id', uid).maybeSingle()
    const customer = fila?.stripe_customer_id || undefined

    if (cuerpo.accion === 'checkout') {
      const plan = cuerpo.plan === 'anual' ? 'anual' : 'mensual'
      const price = plan === 'anual' ? PRICE_ANUAL : PRICE_MENSUAL
      if (!price) return json({ error: `Falta el precio de Stripe (${plan}). Configúralo en los secretos.` }, 503)
      const sesion = await stripe.checkout.sessions.create({
        mode: 'subscription',
        line_items: [{ price, quantity: 1 }],
        ...(customer ? { customer } : { customer_email: email }),
        client_reference_id: uid,
        subscription_data: { trial_period_days: 7, metadata: { user_id: uid } },
        allow_promotion_codes: true,
        success_url: APP_URL + '#premium-ok',
        cancel_url: APP_URL + '#premium',
      })
      return json({ url: sesion.url })
    }

    if (cuerpo.accion === 'portal') {
      if (!customer) return json({ error: 'No tienes ninguna suscripción que gestionar.' }, 400)
      const portal = await stripe.billingPortal.sessions.create({ customer, return_url: APP_URL + '#premium' })
      return json({ url: portal.url })
    }

    return json({ error: 'acción no reconocida' }, 400)
  } catch (e) {
    return json({ error: 'Stripe: ' + String((e as Error)?.message || e) }, 500)
  }
})
