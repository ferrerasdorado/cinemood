-- CineMood · Calibración de «Para ti» (predicciones reales)
-- Una columna jsonb en mi_biblioteca. Solo se rellena al poner la primera nota desde una ficha que enseñaba la predicción:
--   p : la nota prevista que se vio («Le pondrías un…»)
--   b : la misma sin el ajuste de calibración (con ella se aprende el ajuste, para no corregir dos veces)
--   r : la primera nota real que pusiste (si luego la cambias, esta se queda)
--   t : cuándo (ms), para evaluar en orden
-- Aplicada el 2026-12-18. La app de la tele no la usa.
alter table public.mi_biblioteca add column if not exists nota_prevista jsonb;
