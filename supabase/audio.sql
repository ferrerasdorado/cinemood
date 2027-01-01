-- CineMood · RadioMood y PodcastMood en tu cuenta: por dónde vas en cada episodio, guardados, cola, canciones y temas que te gustan.
-- Una fila por dato y perfil. Cada cual solo ve y toca lo suyo. Ejecutar una vez.
create table if not exists public.mi_audio (
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  perfil      text not null check (char_length(perfil) between 1 and 60),
  clave       text not null check (char_length(clave) between 3 and 300 and clave ~ '^(prog|guardados|canciones|cola|gpod|vfav):'),
  valor       jsonb check (valor is null or pg_column_size(valor) <= 120000),
  borrado     boolean not null default false,
  t           bigint not null default 0,          -- cuándo cambió en el aparato (ms)
  actualizado timestamptz not null default now(), -- cuándo llegó aquí (lo pone el servidor)
  primary key (user_id, perfil, clave)
);
create index if not exists mi_audio_reciente on public.mi_audio (user_id, perfil, actualizado);

create or replace function public.mi_audio_fecha() returns trigger language plpgsql set search_path = '' as $$
begin new.actualizado := now(); return new; end $$;
drop trigger if exists mi_audio_fecha on public.mi_audio;
create trigger mi_audio_fecha before insert or update on public.mi_audio for each row execute function public.mi_audio_fecha();

alter table public.mi_audio enable row level security;
drop policy if exists "audio propio" on public.mi_audio;
create policy "audio propio" on public.mi_audio for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.mi_audio from anon;
grant select, insert, update, delete on public.mi_audio to authenticated;
-- VideoMood: tus ♥ (vfav:<id de YouTube>), iguales en la web y la tele. En una tabla ya creada:
alter table public.mi_audio drop constraint if exists mi_audio_clave_check;
alter table public.mi_audio add constraint mi_audio_clave_check check (char_length(clave) between 3 and 300 and clave ~ '^(prog|guardados|canciones|cola|gpod|vfav):');
notify pgrst, 'reload schema';
