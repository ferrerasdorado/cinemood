-- CineMood · Historial de visionados, revisión de series y episodios saltados
-- Una sola columna jsonb en mi_biblioteca (la web la usa solo si existe):
--   v    : [{f:'2026-12-13', n:9}]      cada vez que la terminaste (fecha y nota de ese momento)
--   rev  : {f:'2026-12-13', eps:{1:[1,2]}}  revisión en curso de una serie («Volviendo a verla»);
--          episodios_vistos se queda con la primera vez, intacto
--   salt : {1:[3]}                      episodios saltados a propósito
alter table public.mi_biblioteca add column if not exists historial jsonb;
