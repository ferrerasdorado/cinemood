-- CineMood · Vuelta atrás de supabase/addons_prefs.sql
-- No borra ningún addon: solo quita las columnas de alias y pausa. Las instalaciones (id, transport_url, manifest)
-- se quedan como estaban. Después de revertir, la web y la tele vuelven a tratar todos los addons como activos
-- (las pausas que quedaran guardadas en cada aparato siguen allí, marcadas «Sin sincronizar»).

begin;
alter table public.mis_addons drop constraint if exists mis_addons_alias_largo;
alter table public.mis_addons
  drop column if exists prefs_at,
  drop column if exists activo,
  drop column if exists alias;
commit;
