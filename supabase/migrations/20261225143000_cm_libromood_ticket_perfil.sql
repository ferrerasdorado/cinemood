create table public.cm_traduccion_ticket (
  perfil uuid primary key references public.cm_perfiles(id) on delete cascade,
  ticket uuid unique not null, vence timestamptz not null
);
alter table public.cm_traduccion_ticket enable row level security;
revoke all on public.cm_traduccion_ticket from public, anon, authenticated;

create function public.cm_pedir_traduccion(p_perfil uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare t uuid := gen_random_uuid();
begin
  if auth.uid() is distinct from 'ad47446f-0c28-475f-8b74-362b908bec24'::uuid
    or p_perfil is null or p_perfil not in ('774056ea-3002-425d-86bf-f07f07ca7824','b0f417cd-c7ea-46d4-9a63-85b3a9ba7697')
    or not exists(select 1 from public.cm_perfiles where id=p_perfil and user_id=auth.uid())
  then return null; end if;
  insert into public.cm_traduccion_ticket(perfil,ticket,vence)
  values(p_perfil,t,now()+interval '45 seconds')
  on conflict(perfil) do update set ticket=excluded.ticket,vence=excluded.vence;
  return t;
end $$;
revoke all on function public.cm_pedir_traduccion(uuid) from public, anon;
grant execute on function public.cm_pedir_traduccion(uuid) to authenticated;

create function public.cm_canjear_traduccion(p_ticket uuid) returns uuid
language sql security definer set search_path = '' as $$
  delete from public.cm_traduccion_ticket where ticket=p_ticket and vence>now()
    and exists(select 1 from public.cm_perfiles p where p.id=perfil and p.user_id='ad47446f-0c28-475f-8b74-362b908bec24')
  returning perfil;
$$;
revoke all on function public.cm_canjear_traduccion(uuid) from public, authenticated;
grant execute on function public.cm_canjear_traduccion(uuid) to anon;