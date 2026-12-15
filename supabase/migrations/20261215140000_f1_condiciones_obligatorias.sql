-- F1 (PLAN_FLUJO_CLIENTE) · Condiciones de pareja: "Imprescindible / Preferible / Me da igual".
-- condiciones = { "tabaco": { "importancia": "imprescindible", "acepta": ["No"] }, ... } (supabase/functions/_shared/condiciones.ts).
-- Lo imprescindible excluye en el matching en los dos sentidos; lo preferible suma puntos. Los perfiles anteriores quedan
-- con {} (sin condiciones): el matching se comporta como antes para ellos.

ALTER TABLE public.perfiles
  ADD COLUMN IF NOT EXISTS condiciones jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS mascotas text;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'perfiles_condiciones_objeto') THEN
    ALTER TABLE public.perfiles ADD CONSTRAINT perfiles_condiciones_objeto CHECK (jsonb_typeof(condiciones) = 'object');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'perfiles_mascotas_valida') THEN
    ALTER TABLE public.perfiles ADD CONSTRAINT perfiles_mascotas_valida
      CHECK (mascotas IS NULL OR mascotas IN ('Tengo', 'No tengo, pero me gustan', 'No me gustan', 'Tengo alergia'));
  END IF;
END $$;

COMMENT ON COLUMN public.perfiles.condiciones IS 'F1: condiciones de pareja por pregunta (importancia + valores aceptados).';
COMMENT ON COLUMN public.perfiles.mascotas IS 'F1: relación con las mascotas (pregunta del cuestionario).';

-- v_clientes con las columnas nuevas de perfiles (p.* las fija al crear la vista). Misma definición que en T19.2.
DROP VIEW IF EXISTS public.v_clientes;

CREATE VIEW public.v_clientes WITH (security_invoker = true) AS
SELECT
  p.*,
  s.sesiones_realizadas,
  GREATEST(p.sesiones_contratadas - s.sesiones_realizadas, 0)::integer AS sesiones_pendientes,
  LEAST(
    s.proxima_sesion,
    (
      SELECT min(m.fecha_cita) FROM public.matches m
      WHERE (m.perfil_a = p.id OR m.perfil_b = p.id) AND m.estado = 'cita_agendada' AND m.fecha_cita >= now()
    )
  ) AS proxima_cita,
  (
    SELECT count(*)::integer FROM public.match_sugerencias m
    WHERE m.perfil_id = p.id AND m.estado = 'pendiente'
  ) AS sugerencias_pendientes,
  (
    SELECT count(*)::integer FROM public.tareas t
    WHERE t.perfil_id = p.id AND t.estado = 'pendiente'
  ) AS tareas_pendientes,
  (
    SELECT count(*)::integer FROM public.alertas a
    WHERE a.perfil_id = p.id AND a.estado <> 'resuelta'
  ) AS alertas_abiertas,
  (
    SELECT count(*)::integer FROM public.matches m
    WHERE (m.perfil_a = p.id OR m.perfil_b = p.id) AND m.estado <> 'cerrado'
  ) AS matches_abiertos,
  public.perfil_tiene_area(p.id) AS con_area
FROM public.perfiles p
CROSS JOIN LATERAL (
  SELECT
    count(*) FILTER (WHERE estado = 'realizada')::integer AS sesiones_realizadas,
    min(fecha_hora) FILTER (WHERE estado = 'programada' AND fecha_hora >= now()) AS proxima_sesion
  FROM public.sesiones
  WHERE perfil_id = p.id
) s;
