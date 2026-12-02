-- CineMood · Listas de TV (M3U) de cada cuenta
-- Se añaden desde la web (Tú → Listas de TV) y la app de Android TV las enseña en «En directo».
-- Cada cuenta solo ve, crea y borra las suyas.

create table if not exists public.mis_listas_tv (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 60),
  url text not null check (char_length(url) between 8 and 2000 and url ~* '^https?://'),
  creado timestamptz not null default now()
);
create index if not exists mis_listas_tv_usuario on public.mis_listas_tv (user_id, creado);

alter table public.mis_listas_tv enable row level security;
drop policy if exists "listas propias: ver" on public.mis_listas_tv;
drop policy if exists "listas propias: crear" on public.mis_listas_tv;
drop policy if exists "listas propias: cambiar" on public.mis_listas_tv;
drop policy if exists "listas propias: borrar" on public.mis_listas_tv;
create policy "listas propias: ver"     on public.mis_listas_tv for select using (auth.uid() = user_id);
create policy "listas propias: crear"   on public.mis_listas_tv for insert with check (auth.uid() = user_id);
create policy "listas propias: cambiar" on public.mis_listas_tv for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "listas propias: borrar"  on public.mis_listas_tv for delete using (auth.uid() = user_id);
