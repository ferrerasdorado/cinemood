-- pg_net estaba instalado en el esquema public (aviso «extension_in_public» del asesor de Supabase).
-- No admite «alter extension … set schema», así que se reinstala en el esquema extensions.
-- Sus funciones siguen en el esquema net (net.http_post…), así que la tarea programada cinemood-avisos,
-- que llama a net.http_post, sigue igual. Solo se pierden las peticiones que estuvieran en cola en ese momento.
drop extension if exists pg_net;
create extension if not exists pg_net schema extensions;
