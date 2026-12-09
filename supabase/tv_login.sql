-- CineMood · Vincular Android TV por QR (device login)
-- Filas efímeras con la sesión que el móvil entrega a la TV. Solo la Edge Function tv-login
-- (service role) la lee/escribe: RLS activado SIN políticas, así nadie más ve estos tokens.
create table if not exists public.cm_tv_login (
  code text primary key,
  listo boolean not null default false,
  access_token text,
  refresh_token text,
  creado timestamptz not null default now()
);
alter table public.cm_tv_login enable row level security;
revoke all on public.cm_tv_login from anon, authenticated;
