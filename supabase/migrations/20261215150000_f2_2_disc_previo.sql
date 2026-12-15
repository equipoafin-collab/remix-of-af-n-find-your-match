-- F2.2 (PLAN_FLUJO_CLIENTE) · Quien ya hizo el test DISC de /quiz no repite esas preguntas en el cuestionario.
-- Su ficha llega con disc_perfil y disc_respuestas a NULL y disc_previo = true, y toma el estilo del test de su email.

ALTER TABLE public.perfiles
  ADD COLUMN IF NOT EXISTS disc_previo boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.perfiles.disc_previo IS 'F2.2: en el cuestionario dijo que ya había hecho el test DISC (no respondió esas preguntas).';

-- Los dos triggers de T10.5, que además de enlazar el test rellenan disc_perfil si está vacío (el del cuestionario manda).
-- primary_style y disc_perfil guardan la misma letra; el test llega anónimo y sin validar, así que solo valen D, I, S y C.
-- Los permisos de las funciones no cambian.
CREATE OR REPLACE FUNCTION public.enlazar_disc_con_fichas()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.perfiles SET
    disc_result_id = NEW.id,
    disc_perfil = coalesce(disc_perfil, CASE WHEN NEW.primary_style IN ('D', 'I', 'S', 'C') THEN NEW.primary_style END)
  WHERE lower(trim(email)) = lower(trim(NEW.email));
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.enlazar_ficha_con_disc()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.perfiles p SET
    disc_result_id = d.id,
    disc_perfil = coalesce(p.disc_perfil, CASE WHEN d.primary_style IN ('D', 'I', 'S', 'C') THEN d.primary_style END)
  FROM (
    SELECT r.id, r.primary_style FROM public.disc_results r
    WHERE lower(trim(r.email)) = lower(trim(NEW.email))
    ORDER BY r.created_at DESC LIMIT 1
  ) d
  WHERE p.id = NEW.id;
  RETURN NULL;
END;
$$;

-- v_clientes con la columna nueva de perfiles (p.* las fija al crear la vista). Misma definición que en F1.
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
