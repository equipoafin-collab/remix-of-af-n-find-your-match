-- Repetir cita: cuando los dos quieren volver a verse, la psicóloga lo acepta y el match vuelve a estar pendiente de cita
-- para los dos. La cita anterior, con sus valoraciones, se archiva en matches.citas_anteriores: no se pierde nada.

ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS citas_anteriores jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.matches DROP CONSTRAINT IF EXISTS matches_citas_anteriores_lista;
ALTER TABLE public.matches ADD CONSTRAINT matches_citas_anteriores_lista CHECK (jsonb_typeof(citas_anteriores) = 'array');

-- Mismas condiciones que quierenRepetir en src/lib/citas.ts. Sin SECURITY DEFINER: valen los permisos de la admin.
CREATE OR REPLACE FUNCTION public.aceptar_repetir_cita(_match_id uuid)
RETURNS void
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  _m public.matches;
  _n integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Solo el equipo puede aceptar que repitan' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO _m FROM public.matches WHERE id = _match_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Match no encontrado' USING ERRCODE = 'P0002';
  END IF;
  IF _m.quiere_repetir_a IS NOT TRUE OR _m.quiere_repetir_b IS NOT TRUE
     OR NOT (_m.estado IN ('cita_realizada', 'feedback_registrado')
             OR (_m.estado = 'cita_agendada' AND coalesce(_m.fecha_cita <= now(), false))) THEN
    RAISE EXCEPTION 'Para repetir, los dos tienen que haber dicho que quieren volver a verse' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (SELECT 1 FROM public.perfiles WHERE id IN (_m.perfil_a, _m.perfil_b) AND estado_cliente = 'baja') THEN
    RAISE EXCEPTION 'Una de las dos personas está de baja' USING ERRCODE = '22023';
  END IF;

  _n := jsonb_array_length(_m.citas_anteriores) + 1;

  UPDATE public.matches SET
    citas_anteriores = _m.citas_anteriores || jsonb_build_array(jsonb_build_object(
      'fecha_cita', _m.fecha_cita, 'lugar', _m.lugar, 'feedback_at', _m.feedback_at,
      'feedback_a', _m.feedback_a, 'valoracion_a', _m.valoracion_a, 'quiere_repetir_a', _m.quiere_repetir_a,
      'feedback_b', _m.feedback_b, 'valoracion_b', _m.valoracion_b, 'quiere_repetir_b', _m.quiere_repetir_b)),
    estado = 'propuesto', fecha_cita = NULL, lugar = NULL, feedback_at = NULL,
    feedback_a = NULL, valoracion_a = NULL, quiere_repetir_a = NULL, feedback_a_cliente = false,
    feedback_b = NULL, valoracion_b = NULL, quiere_repetir_b = NULL, feedback_b_cliente = false
  WHERE id = _m.id;

  -- Lo que quedaba de la cita anterior ya no aplica. Su clave se libera para que la próxima cita cree sus propias
  -- tareas de feedback (matches_tareas_automaticas no repite una clave).
  UPDATE public.tareas SET estado = 'cancelada'
  WHERE match_id = _m.id AND tipo = 'registrar_feedback' AND origen = 'auto' AND estado = 'pendiente';
  UPDATE public.tareas SET clave_unica = clave_unica || ':cita' || _n
  WHERE match_id = _m.id AND clave_unica IN ('feedback:' || _m.id || ':' || _m.perfil_a, 'feedback:' || _m.id || ':' || _m.perfil_b);
  UPDATE public.alertas SET estado = 'resuelta'
  WHERE match_id = _m.id AND estado <> 'resuelta'
    AND (tipo = 'feedback_pendiente' OR clave_unica LIKE 'feedback_cliente:%' OR clave_unica LIKE 'cita_acordada:%');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.aceptar_repetir_cita(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.aceptar_repetir_cita(uuid) TO authenticated;

-- mis_matches (F3.2) igual, con cuántas citas ha tenido ya la pareja: la persona ve que toca la siguiente.
CREATE OR REPLACE FUNCTION public.mis_matches()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id,
    'estado', m.estado,
    'presentado_at', m.presentado_at,
    'fecha_cita', m.fecha_cita,
    'lugar', m.lugar,
    'propuesta', (
      SELECT CASE WHEN count(*) > 0 THEN
        jsonb_build_object('mia', m.propuesta_por = yo.id, 'franjas', jsonb_agg(f ORDER BY f), 'lugar', m.propuesta_lugar) END
      FROM unnest(m.propuesta_franjas) f
      WHERE m.propuesta_por IS NOT NULL AND f > now()
    ),
    'motivos', m.motivos_cliente,
    'citas_anteriores', jsonb_array_length(m.citas_anteriores),
    'otra', jsonb_build_object(
      'nombre', split_part(trim(o.nombre_completo), ' ', 1),
      'edad', o.edad,
      'zona', o.zona,
      'aficiones', o.hobbies,
      'foto_url', o.foto_url
    ),
    'informe', CASE WHEN m.informe_enviado_at IS NOT NULL AND yo.plan = 'premium' THEN m.informe END,
    'mi_feedback', CASE
      WHEN m.perfil_a = yo.id AND m.feedback_a_cliente
        THEN jsonb_build_object('valoracion', m.valoracion_a, 'quiere_repetir', m.quiere_repetir_a, 'comentario', m.feedback_a)
      WHEN m.perfil_b = yo.id AND m.feedback_b_cliente
        THEN jsonb_build_object('valoracion', m.valoracion_b, 'quiere_repetir', m.quiere_repetir_b, 'comentario', m.feedback_b)
      ELSE jsonb_build_object('valoracion', NULL, 'quiere_repetir', NULL, 'comentario', NULL)
    END
  ) ORDER BY m.presentado_at DESC), '[]'::jsonb)
  FROM public.perfiles yo
  JOIN public.matches m ON (m.perfil_a = yo.id OR m.perfil_b = yo.id) AND m.presentado_at IS NOT NULL
  JOIN public.perfiles o ON o.id = CASE WHEN m.perfil_a = yo.id THEN m.perfil_b ELSE m.perfil_a END
  WHERE yo.user_id = auth.uid() AND public.perfil_tiene_area(yo.id);
$$;

-- mis_citas (T18.2) igual, con las citas archivadas: siguen en su calendario como hechas.
CREATE OR REPLACE FUNCTION public.mis_citas()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT coalesce(jsonb_agg(c.cita ORDER BY c.fecha), '[]'::jsonb)
  FROM (
    SELECT s.fecha_hora AS fecha, jsonb_build_object(
      'id', s.id, 'fecha_hora', s.fecha_hora, 'duracion_min', s.duracion_min, 'tipo', s.tipo, 'estado', s.estado
    ) AS cita
    FROM public.perfiles p
    JOIN public.sesiones s ON s.perfil_id = p.id
    WHERE p.user_id = auth.uid() AND public.perfil_tiene_area(p.id)
    UNION ALL
    SELECT m.fecha_cita, jsonb_build_object(
      'id', m.id, 'fecha_hora', m.fecha_cita, 'duracion_min', NULL, 'tipo', 'match',
      'estado', CASE
        WHEN m.estado = 'cita_agendada' THEN 'programada'
        WHEN m.estado = 'cerrado' AND m.fecha_cita > now() THEN 'cancelada'
        ELSE 'realizada'
      END,
      'con', split_part(trim(o.nombre_completo), ' ', 1),
      'lugar', m.lugar
    )
    FROM public.perfiles p
    JOIN public.matches m ON (m.perfil_a = p.id OR m.perfil_b = p.id)
    JOIN public.perfiles o ON o.id = CASE WHEN m.perfil_a = p.id THEN m.perfil_b ELSE m.perfil_a END
    WHERE p.user_id = auth.uid() AND public.perfil_tiene_area(p.id)
      AND m.presentado_at IS NOT NULL AND m.fecha_cita IS NOT NULL
      AND m.estado NOT IN ('propuesto', 'informe_enviado')
    UNION ALL
    -- Las citas ya hechas de una pareja que repite.
    SELECT (h.cita ->> 'fecha_cita')::timestamptz, jsonb_build_object(
      'id', m.id::text || ':' || h.n, 'fecha_hora', (h.cita ->> 'fecha_cita')::timestamptz, 'duracion_min', NULL, 'tipo', 'match',
      'estado', 'realizada', 'con', split_part(trim(o.nombre_completo), ' ', 1), 'lugar', h.cita ->> 'lugar'
    )
    FROM public.perfiles p
    JOIN public.matches m ON (m.perfil_a = p.id OR m.perfil_b = p.id)
    JOIN public.perfiles o ON o.id = CASE WHEN m.perfil_a = p.id THEN m.perfil_b ELSE m.perfil_a END
    CROSS JOIN LATERAL jsonb_array_elements(m.citas_anteriores) WITH ORDINALITY AS h(cita, n)
    WHERE p.user_id = auth.uid() AND public.perfil_tiene_area(p.id)
      AND m.presentado_at IS NOT NULL AND h.cita ->> 'fecha_cita' IS NOT NULL
  ) c;
$$;
