-- CineMood · Addons: alias y pausa reversible por cuenta (fase 1 del encargo de diagnóstico de addons)
-- Aditiva: solo añade columnas con valor por defecto. Una cuenta sin preferencias sigue con todo activo.
-- SIN APLICAR. Vuelta atrás: supabase/addons_prefs_revertir.sql
--
-- · La identidad de cada instalación es la columna id (uuid) que ya existía: no se crea otra.
-- · alias: opcional, hasta 40 caracteres. activo: true por defecto (la pausa no borra nada).
-- · prefs_at: hora de la última edición de alias/pausa; el cliente solo escribe si la suya es más nueva,
--   así una edición antigua sin conexión no pisa otra más reciente.
-- · Los upserts antiguos (solo transport_url + manifest) no tocan estas columnas: no revierten una pausa.
-- · RLS: la política existente «mis_addons_propios» (user_id = auth.uid(), para todo) ya cubre las columnas nuevas;
--   solo se crea si faltara (no se toca la que hay).

begin;

alter table public.mis_addons
  add column if not exists alias text,
  add column if not exists activo boolean not null default true,
  add column if not exists prefs_at timestamptz;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'mis_addons_alias_largo' and conrelid = 'public.mis_addons'::regclass) then
    alter table public.mis_addons add constraint mis_addons_alias_largo
      check (alias is null or (char_length(alias) between 1 and 40 and alias !~ '[[:cntrl:]]'));
  end if;
end $$;

alter table public.mis_addons enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'mis_addons' and policyname = 'mis_addons_propios') then
    create policy mis_addons_propios on public.mis_addons
      for all to authenticated
      using (user_id = auth.uid())
      with check (user_id = auth.uid());
  end if;
end $$;

commit;

-- Comprobación después de aplicarla (debe salir 0 filas con activo = false en una cuenta que no ha pausado nada):
--   select id, alias, activo, prefs_at from public.mis_addons where user_id = auth.uid();
