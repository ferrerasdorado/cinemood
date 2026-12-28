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

-- ── Añadido el 2026-12-28 (igual que supabase/migrations/20261228120000_cm_teles_tv.sql) ──

-- Códigos: huella de la IP (para el límite por IP; nunca la IP en claro) y nombre de la tele
alter table public.cm_tv_login add column if not exists ip text;
alter table public.cm_tv_login add column if not exists nombre text;
create index if not exists cm_tv_login_creado_idx on public.cm_tv_login(creado);
create index if not exists cm_tv_login_ip_creado_idx on public.cm_tv_login(ip, creado);

-- Teles vinculadas: una fila por sesión entregada a una tele
create table if not exists public.cm_teles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null unique,
  nombre text not null default 'Tele' check (char_length(nombre) between 1 and 40),
  creado_en timestamptz not null default now()
);
create index if not exists cm_teles_user_idx on public.cm_teles(user_id);
alter table public.cm_teles enable row level security;
revoke all on public.cm_teles from public, anon, authenticated;
grant select on public.cm_teles to authenticated;
grant all on public.cm_teles to service_role;
drop policy if exists cm_teles_ver_propias on public.cm_teles;
create policy cm_teles_ver_propias on public.cm_teles for select to authenticated
  using (user_id = (select auth.uid()));

-- Cierra una sesión de ese usuario: al borrarla se borran sus refresh tokens (el access token
-- que ya tenga la tele sigue valiendo hasta que caduque, una hora como mucho)
create or replace function public.cm_tele_revocar_sesion(p_user uuid, p_session uuid) returns void
language sql security definer set search_path = '' as $$
  delete from auth.sessions where id = p_session and user_id = p_user;
$$;
revoke all on function public.cm_tele_revocar_sesion(uuid, uuid) from public, anon, authenticated;
grant execute on function public.cm_tele_revocar_sesion(uuid, uuid) to service_role;

-- Quita una tele del usuario: cierra su sesión y borra la fila. false si no es suya o no existe.
create or replace function public.cm_tele_quitar(p_user uuid, p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_session uuid;
begin
  select t.session_id into v_session from public.cm_teles t where t.id = p_id and t.user_id = p_user;
  if v_session is null then return false; end if;
  delete from auth.sessions s where s.id = v_session and s.user_id = p_user;
  delete from public.cm_teles t where t.id = p_id;
  return true;
end $$;
revoke all on function public.cm_tele_quitar(uuid, uuid) from public, anon, authenticated;
grant execute on function public.cm_tele_quitar(uuid, uuid) to service_role;

-- Teles del usuario, de la más reciente a la más antigua. Antes borra las que ya no tienen sesión
-- (caducó, se cerró desde la tele o se quitó). ultimo_uso = última vez que la sesión se renovó.
create or replace function public.cm_teles_listar(p_user uuid)
returns table(id uuid, nombre text, creado_en timestamptz, ultimo_uso timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.cm_teles t
  where t.user_id = p_user
    and not exists (select 1 from auth.sessions s
                    where s.id = t.session_id and (s.not_after is null or s.not_after > now()));
  return query
    select t.id, t.nombre, t.creado_en, s.updated_at::timestamptz
    from public.cm_teles t join auth.sessions s on s.id = t.session_id
    where t.user_id = p_user
    order by t.creado_en desc;
end $$;
revoke all on function public.cm_teles_listar(uuid) from public, anon, authenticated;
grant execute on function public.cm_teles_listar(uuid) to service_role;
