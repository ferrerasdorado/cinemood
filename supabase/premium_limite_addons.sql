-- CineMood · Candado en el servidor: una cuenta gratis solo puede tener 1 addon.
-- Premium (código sin caducidad o suscripción de Stripe vigente) = sin límite.
-- Re-sincronizar un addon que ya se tiene se permite siempre.
create or replace function public.limite_addons_gratis()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  es_premium boolean;
  cuantos int;
begin
  select exists(
    select 1 from public.premium p
    where p.user_id = NEW.user_id
      and (p.vence_en is null or p.vence_en > now())
  ) into es_premium;
  if es_premium then
    return NEW;
  end if;

  if exists(
    select 1 from public.mis_addons a
    where a.user_id = NEW.user_id and a.transport_url = NEW.transport_url
  ) then
    return NEW;   -- re-sincronización del mismo addon
  end if;

  select count(*) from public.mis_addons a where a.user_id = NEW.user_id into cuantos;
  if cuantos >= 1 then
    raise exception 'Necesitas CineMood Premium para tener más de un addon.'
      using errcode = 'check_violation';
  end if;

  return NEW;
end;
$$;

drop trigger if exists mis_addons_limite_gratis on public.mis_addons;
create trigger mis_addons_limite_gratis
  before insert on public.mis_addons
  for each row execute function public.limite_addons_gratis();
