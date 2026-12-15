-- F3.2 (PLAN_FLUJO_CLIENTE) · Las dos personas de un match presentado acuerdan su cita desde su área: una propone hasta
-- 3 días y horas y un sitio, y la otra elige uno o propone otros. Al elegir, el match pasa a cita_agendada como si lo
-- hubiera hecho la psicóloga, que recibe un aviso en cada paso y puede poner o cambiar la fecha como hasta ahora.

-- 1. La propuesta pendiente: solo una por match; proponer otra vez (cualquiera de los dos) sustituye a la anterior.
ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS propuesta_por uuid,
  ADD COLUMN IF NOT EXISTS propuesta_franjas timestamptz[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS propuesta_lugar text;

ALTER TABLE public.matches DROP CONSTRAINT IF EXISTS matches_propuesta_valida;
ALTER TABLE public.matches ADD CONSTRAINT matches_propuesta_valida
  CHECK ((propuesta_por IS NULL OR propuesta_por IN (perfil_a, perfil_b)) AND cardinality(propuesta_franjas) <= 3);

-- 2. La propuesta se borra, y su aviso se resuelve, en cuanto se acepta, la psicóloga pone o cambia la fecha, o el
--    match pasa a una fase en la que ya no se agenda.
CREATE OR REPLACE FUNCTION public.matches_cerrar_propuesta()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.propuesta_por := NULL;
  NEW.propuesta_franjas := '{}';
  NEW.propuesta_lugar := NULL;
  UPDATE public.alertas SET estado = 'resuelta' WHERE clave_unica = 'cita_propuesta:' || NEW.id AND estado <> 'resuelta';
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS matches_cerrar_propuesta ON public.matches;
CREATE TRIGGER matches_cerrar_propuesta
BEFORE UPDATE ON public.matches
FOR EACH ROW
WHEN (
  OLD.propuesta_por IS NOT NULL AND (
    NEW.propuesta_por IS NULL OR NEW.fecha_cita IS DISTINCT FROM OLD.fecha_cita
    OR NEW.estado NOT IN ('propuesto', 'informe_enviado', 'cita_agendada')
  )
)
EXECUTE FUNCTION public.matches_cerrar_propuesta();

-- 3. El match, si es suyo, está presentado y todavía se puede agendar (sin cita, o con una que aún no ha pasado:
--    las mismas reglas que puedeAgendar en src/lib/areaCliente.ts). Lo bloquea hasta el final. Solo el servidor.
CREATE OR REPLACE FUNCTION public.match_para_agendar(_match_id uuid, _perfil_id uuid)
RETURNS public.matches
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _m public.matches;
BEGIN
  IF _perfil_id IS NULL OR NOT public.perfil_tiene_area(_perfil_id) THEN
    RAISE EXCEPTION 'Tu área no está activa' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO _m FROM public.matches
  WHERE id = _match_id AND presentado_at IS NOT NULL AND _perfil_id IN (perfil_a, perfil_b)
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Match no encontrado' USING ERRCODE = 'P0002';
  END IF;
  IF NOT (_m.estado IN ('propuesto', 'informe_enviado') OR (_m.estado = 'cita_agendada' AND _m.fecha_cita > now())) THEN
    RAISE EXCEPTION 'Ahora no se puede agendar una cita con este match' USING ERRCODE = '22023';
  END IF;
  RETURN _m;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.match_para_agendar(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- 4. Proponer: de 1 a 3 días y horas distintos en los próximos 90 días, y dónde (MAX_FRANJAS, DIAS_FRANJAS y
--    errorPropuestaCita en src/lib/areaCliente.ts). Si la otra persona no tiene el área activa, no puede elegir: el
--    aviso se lo dice a la psicóloga para que la ponga ella.
CREATE OR REPLACE FUNCTION public.proponer_cita(_match_id uuid, _franjas timestamptz[], _lugar text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _yo uuid := public.mi_perfil_id();
  _m public.matches := public.match_para_agendar(_match_id, _yo);
  _otro uuid := CASE WHEN _m.perfil_a = _yo THEN _m.perfil_b ELSE _m.perfil_a END;
  _nombre text := (SELECT nombre_completo FROM public.perfiles WHERE id = _yo);
  _nombre_otro text := (SELECT nombre_completo FROM public.perfiles WHERE id = _otro);
BEGIN
  IF coalesce(cardinality(_franjas), 0) NOT BETWEEN 1 AND 3
     OR EXISTS (SELECT 1 FROM unnest(_franjas) f WHERE f IS NULL OR f <= now() OR f > now() + interval '90 days')
     OR (SELECT count(DISTINCT f) FROM unnest(_franjas) f) < cardinality(_franjas) THEN
    RAISE EXCEPTION 'Propón de 1 a 3 días y horas distintos, a partir de ahora y en los próximos 90 días' USING ERRCODE = '22023';
  END IF;
  IF length(trim(coalesce(_lugar, ''))) NOT BETWEEN 3 AND 200 THEN
    RAISE EXCEPTION 'Di dónde podríais quedar (hasta 200 caracteres)' USING ERRCODE = '22023';
  END IF;

  UPDATE public.matches
  SET propuesta_por = _yo, propuesta_franjas = ARRAY(SELECT f FROM unnest(_franjas) f ORDER BY f), propuesta_lugar = trim(_lugar)
  WHERE id = _m.id;

  INSERT INTO public.alertas (perfil_id, match_id, tipo, severidad, mensaje, clave_unica)
  VALUES (_otro, _m.id, 'otra', 'aviso',
          format('%s propone cita a %s. %s', _nombre, _nombre_otro,
                 CASE WHEN public.perfil_tiene_area(_otro) THEN 'Avísale para que elija día en su área.'
                      ELSE 'No tiene el área activa y no puede elegir: pon tú la fecha en el match.' END),
          'cita_propuesta:' || _m.id)
  ON CONFLICT (clave_unica) DO UPDATE SET perfil_id = EXCLUDED.perfil_id, mensaje = EXCLUDED.mensaje, estado = 'abierta', resuelta_at = NULL;
  INSERT INTO public.auditoria (user_id, accion, entidad, entidad_id)
  VALUES (auth.uid(), 'cliente_propone_cita', 'matches', _m.id);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.proponer_cita(uuid, timestamptz[], text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.proponer_cita(uuid, timestamptz[], text) TO authenticated;

-- 5. Aceptar una de las horas que propuso la otra persona (nunca las propias, ni una que ya haya pasado o cambiado).
CREATE OR REPLACE FUNCTION public.aceptar_cita(_match_id uuid, _franja timestamptz)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _yo uuid := public.mi_perfil_id();
  _m public.matches := public.match_para_agendar(_match_id, _yo);
BEGIN
  IF _m.propuesta_por IS NULL OR _m.propuesta_por = _yo OR _franja IS NULL OR _franja <= now()
     OR NOT (_franja = ANY (_m.propuesta_franjas)) THEN
    RAISE EXCEPTION 'Esa propuesta ha cambiado. Vuelve a cargar la página para ver la última' USING ERRCODE = '22023';
  END IF;

  -- Quitar propuesta_por dispara matches_cerrar_propuesta, que limpia el resto y resuelve su aviso.
  UPDATE public.matches
  SET estado = 'cita_agendada', fecha_cita = _franja, lugar = _m.propuesta_lugar, propuesta_por = NULL
  WHERE id = _m.id;

  INSERT INTO public.alertas (perfil_id, match_id, tipo, severidad, mensaje, clave_unica)
  SELECT _m.propuesta_por, _m.id, 'otra', 'info',
         format('%s acepta la cita con %s: %s, en %s. Avisa a quien la propuso.', yo.nombre_completo, p.nombre_completo,
                to_char(_franja AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY "a las" HH24:MI'), _m.propuesta_lugar),
         'cita_acordada:' || _m.id
  FROM public.perfiles p, public.perfiles yo
  WHERE p.id = _m.propuesta_por AND yo.id = _yo
  ON CONFLICT (clave_unica) DO UPDATE SET perfil_id = EXCLUDED.perfil_id, mensaje = EXCLUDED.mensaje, estado = 'abierta', resuelta_at = NULL;
  INSERT INTO public.auditoria (user_id, accion, entidad, entidad_id)
  VALUES (auth.uid(), 'cliente_acepta_cita', 'matches', _m.id);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.aceptar_cita(uuid, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.aceptar_cita(uuid, timestamptz) TO authenticated;

-- 6. mis_matches (T19.7) igual, con la propuesta pendiente: de quién es, las horas que no han pasado y el sitio.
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
