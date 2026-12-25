create table public.cm_libro_cola (
  ticket uuid primary key default gen_random_uuid(),
  perfil uuid not null references public.cm_perfiles(id) on delete cascade,
  huella text not null check(huella ~ '^[0-9a-f]{64}$'),
  vence timestamptz not null default (now()+interval '30 days'),
  unique(perfil,huella)
);
alter table public.cm_libro_cola enable row level security;
revoke all on public.cm_libro_cola from public,anon,authenticated;
create function public.cm_libro_encolar(p_perfil uuid,p_huella text) returns uuid
language plpgsql security definer set search_path='' as $$
declare t uuid;
begin
  if auth.uid() is distinct from 'ad47446f-0c28-475f-8b74-362b908bec24'::uuid
    or p_perfil is null or p_perfil not in ('774056ea-3002-425d-86bf-f07f07ca7824','b0f417cd-c7ea-46d4-9a63-85b3a9ba7697')
    or not exists(select 1 from public.cm_perfiles where id=p_perfil and user_id=auth.uid())
  then return null; end if;

  delete from public.cm_libro_cola where vence<now();
  insert into public.cm_libro_cola(perfil,huella) values(p_perfil,p_huella)
  on conflict(perfil,huella) do update set vence=excluded.vence returning ticket into t;
  return t;
end $$;
revoke all on function public.cm_libro_encolar(uuid,text) from public,anon;
grant execute on function public.cm_libro_encolar(uuid,text) to authenticated;
create function public.cm_libro_validar(p_ticket uuid,p_huella text) returns uuid
language sql stable security definer set search_path='' as $$
  select c.perfil from public.cm_libro_cola c join public.cm_perfiles p on p.id=c.perfil
  where c.ticket=p_ticket and c.huella=p_huella and c.vence>now()
  and p.user_id='ad47446f-0c28-475f-8b74-362b908bec24'
$$;
revoke all on function public.cm_libro_validar(uuid,text) from public,authenticated;
grant execute on function public.cm_libro_validar(uuid,text) to anon;