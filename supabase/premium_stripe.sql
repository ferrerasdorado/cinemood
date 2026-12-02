-- CineMood · Premium con Stripe (suscripción mensual/anual)
-- La tabla public.premium ya tiene stripe_customer_id y stripe_subscription_id.
-- Índice para que el webhook encuentre rápido la fila por suscripción.
create index if not exists premium_stripe_sub on public.premium (stripe_subscription_id);

-- Secretos necesarios (Supabase → Project Settings → Edge Functions → Secrets):
--   STRIPE_SECRET_KEY       (sk_test_… o sk_live_…)
--   STRIPE_WEBHOOK_SECRET   (whsec_… del endpoint del webhook)
--   STRIPE_PRICE_MENSUAL    (price_… del precio 1,99 €/mes)
--   STRIPE_PRICE_ANUAL      (price_… del precio 9,99 €/año)
--   APP_URL (opcional)      (por defecto https://ferrerasdorado.github.io/cinemood/)
