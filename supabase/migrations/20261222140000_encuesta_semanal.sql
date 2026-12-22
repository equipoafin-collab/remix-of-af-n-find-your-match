-- Encuesta semanal «Ellas contra ellos» (/encuesta).
-- Cada semana una pregunta con tres opciones: abre el lunes a las 09:00 y cierra el domingo a las 20:00, hora de Madrid.
-- Vota quien ha entrado con el enlace de su correo y tiene género y mayoría de edad en su perfil del test (perfiles_disc).
-- Nadie lee votos ajenos: ni otras personas ni el equipo administrador, que solo ve totales de participación por grupo.
-- Los porcentajes solo salen de encuesta_resultados(), que no devuelve nada hasta el cierre.

CREATE TABLE IF NOT EXISTS public.encuestas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  semana date NOT NULL UNIQUE,
  pregunta text NOT NULL,
  opciones text[] NOT NULL,
  abre_at timestamptz NOT NULL,
  cierra_at timestamptz NOT NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT encuestas_semana_es_lunes CHECK (extract(isodow FROM semana) = 1),
  CONSTRAINT encuestas_tres_opciones CHECK (array_length(opciones, 1) = 3 AND array_position(opciones, NULL) IS NULL),
  CONSTRAINT encuestas_abre_antes_de_cerrar CHECK (abre_at < cierra_at)
);
COMMENT ON COLUMN public.encuestas.semana IS 'Lunes de la semana; abre_at = ese lunes 09:00 y cierra_at = su domingo 20:00, hora de Madrid';
CREATE INDEX IF NOT EXISTS encuestas_abre_at_idx ON public.encuestas (abre_at);

GRANT SELECT ON public.encuestas TO authenticated;
GRANT ALL ON public.encuestas TO service_role;
ALTER TABLE public.encuestas ENABLE ROW LEVEL SECURITY;

-- Las preguntas futuras solo las ve el equipo; se escriben únicamente con guardar_encuesta() y borrar_encuesta().
DROP POLICY IF EXISTS "Preguntas ya abiertas o equipo" ON public.encuestas;
CREATE POLICY "Preguntas ya abiertas o equipo" ON public.encuestas
  FOR SELECT TO authenticated
  USING (abre_at <= now() OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE TABLE IF NOT EXISTS public.encuesta_votos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  encuesta_id uuid NOT NULL REFERENCES public.encuestas(id) ON DELETE RESTRICT,
  perfil_disc_id uuid NOT NULL REFERENCES public.perfiles_disc(id) ON DELETE CASCADE,
  genero text NOT NULL CHECK (genero IN ('chica', 'chico', 'no_binario', 'otro')),
  respuesta smallint NOT NULL CHECK (respuesta BETWEEN 1 AND 3),
  prediccion_chicos smallint CHECK (prediccion_chicos BETWEEN 1 AND 3),
  prediccion_chicas smallint CHECK (prediccion_chicas BETWEEN 1 AND 3),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT encuesta_votos_uno_por_persona UNIQUE (encuesta_id, perfil_disc_id)
);
CREATE INDEX IF NOT EXISTS encuesta_votos_perfil_idx ON public.encuesta_votos (perfil_disc_id);

GRANT SELECT ON public.encuesta_votos TO authenticated;
GRANT ALL ON public.encuesta_votos TO service_role;
ALTER TABLE public.encuesta_votos ENABLE ROW LEVEL SECURITY;

-- Cada persona lee solo sus votos. No hay regla para el equipo: no ve respuestas individuales.
DROP POLICY IF EXISTS "Cada persona ve sus votos" ON public.encuesta_votos;
CREATE POLICY "Cada persona ve sus votos" ON public.encuesta_votos
  FOR SELECT TO authenticated
  USING (perfil_disc_id IN (SELECT p.id FROM public.perfiles_disc p WHERE p.user_id = (SELECT auth.uid())));

-- Recuentos de una encuesta, solo cuando ya ha cerrado. Uso interno de mi_encuesta().
CREATE OR REPLACE FUNCTION public.encuesta_resultados(_encuesta_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM public.encuestas e WHERE e.id = _encuesta_id AND e.cierra_at <= now()) THEN NULL
  ELSE (
    SELECT jsonb_build_object(
      'respuestas', jsonb_build_object(
        'chicas', jsonb_build_array(count(*) FILTER (WHERE genero = 'chica' AND respuesta = 1), count(*) FILTER (WHERE genero = 'chica' AND respuesta = 2), count(*) FILTER (WHERE genero = 'chica' AND respuesta = 3)),
        'chicos', jsonb_build_array(count(*) FILTER (WHERE genero = 'chico' AND respuesta = 1), count(*) FILTER (WHERE genero = 'chico' AND respuesta = 2), count(*) FILTER (WHERE genero = 'chico' AND respuesta = 3)),
        'otros', jsonb_build_array(count(*) FILTER (WHERE genero IN ('no_binario', 'otro') AND respuesta = 1), count(*) FILTER (WHERE genero IN ('no_binario', 'otro') AND respuesta = 2), count(*) FILTER (WHERE genero IN ('no_binario', 'otro') AND respuesta = 3))
      ),
      'predicciones', jsonb_build_object(
        'sobre_chicos', jsonb_build_array(count(*) FILTER (WHERE prediccion_chicos = 1), count(*) FILTER (WHERE prediccion_chicos = 2), count(*) FILTER (WHERE prediccion_chicos = 3)),
        'sobre_chicas', jsonb_build_array(count(*) FILTER (WHERE prediccion_chicas = 1), count(*) FILTER (WHERE prediccion_chicas = 2), count(*) FILTER (WHERE prediccion_chicas = 3))
      )
    )
    FROM public.encuesta_votos WHERE encuesta_id = _encuesta_id
  ) END;
$$;

-- Todo lo que necesita /encuesta: en qué punto está la persona, la pregunta abierta con su voto, cuándo empieza la
-- siguiente y las últimas cerradas con sus resultados. Sin sesión solo devuelve la pregunta abierta y la fecha siguiente.
CREATE OR REPLACE FUNCTION public.mi_encuesta()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _ahora timestamptz := now();
  _hoy date := (now() AT TIME ZONE 'Europe/Madrid')::date;
  _p public.perfiles_disc;
  _abierta public.encuestas;
  _siguiente timestamptz;
  _estado text;
  _faltan text[] := '{}';
BEGIN
  SELECT * INTO _abierta FROM public.encuestas WHERE abre_at <= _ahora AND cierra_at > _ahora ORDER BY abre_at DESC LIMIT 1;
  SELECT min(abre_at) INTO _siguiente FROM public.encuestas WHERE abre_at > _ahora;

  IF _uid IS NULL THEN
    _estado := 'sin_sesion';
  ELSIF NOT public.sesion_por_enlace_de_correo() THEN
    _estado := 'necesita_enlace';
  ELSE
    PERFORM public.mi_perfil_disc(); -- vincula el perfil a la cuenta la primera vez que entra con el enlace
    SELECT * INTO _p FROM public.perfiles_disc WHERE user_id = _uid;
    IF NOT FOUND THEN
      _estado := 'sin_test';
    ELSE
      IF _p.fecha_nacimiento IS NULL THEN _faltan := array_append(_faltan, 'fecha_nacimiento'); END IF;
      IF _p.genero IS NULL THEN _faltan := array_append(_faltan, 'genero'); END IF;
      IF array_length(_faltan, 1) > 0 THEN
        _estado := 'faltan_datos';
      ELSIF _p.fecha_nacimiento > (_hoy - interval '18 years')::date THEN
        _estado := 'menor';
      ELSE
        _estado := 'ok';
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'estado', _estado,
    'faltan', to_jsonb(_faltan),
    'genero', _p.genero,
    'nombre', _p.nombre,
    'siguiente_abre_at', _siguiente,
    'abierta', CASE WHEN _abierta.id IS NULL THEN NULL ELSE jsonb_build_object(
      'id', _abierta.id, 'pregunta', _abierta.pregunta, 'opciones', to_jsonb(_abierta.opciones),
      'abre_at', _abierta.abre_at, 'cierra_at', _abierta.cierra_at,
      'mi_voto', (
        SELECT jsonb_build_object('respuesta', v.respuesta, 'prediccion_chicos', v.prediccion_chicos, 'prediccion_chicas', v.prediccion_chicas, 'updated_at', v.updated_at)
        FROM public.encuesta_votos v WHERE v.encuesta_id = _abierta.id AND v.perfil_disc_id = _p.id
      )
    ) END,
    'cerradas', CASE WHEN _estado <> 'ok' THEN '[]'::jsonb ELSE coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'id', e.id, 'pregunta', e.pregunta, 'opciones', to_jsonb(e.opciones), 'cierra_at', e.cierra_at,
        'mi_voto', (
          SELECT jsonb_build_object('respuesta', v.respuesta, 'prediccion_chicos', v.prediccion_chicos, 'prediccion_chicas', v.prediccion_chicas, 'updated_at', v.updated_at)
          FROM public.encuesta_votos v WHERE v.encuesta_id = e.id AND v.perfil_disc_id = _p.id
        ),
        'resultados', public.encuesta_resultados(e.id)
      ) ORDER BY e.cierra_at DESC)
      FROM (SELECT * FROM public.encuestas WHERE cierra_at <= _ahora ORDER BY cierra_at DESC LIMIT 3) e
    ), '[]'::jsonb) END
  );
END;
$$;

-- Un voto por persona y semana; se puede cambiar hasta el cierre. Chica predice a los chicos, chico a las chicas,
-- y quien es no binario u otro predice a los dos grupos.
CREATE OR REPLACE FUNCTION public.votar_encuesta(_encuesta_id uuid, _respuesta integer, _prediccion_chicos integer DEFAULT NULL, _prediccion_chicas integer DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _hoy date := (now() AT TIME ZONE 'Europe/Madrid')::date;
  _p public.perfiles_disc;
  _chicos integer := _prediccion_chicos;
  _chicas integer := _prediccion_chicas;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = '42501';
  END IF;
  IF NOT public.sesion_por_enlace_de_correo() THEN
    RAISE EXCEPTION 'correo_no_verificado' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO _p FROM public.perfiles_disc WHERE user_id = _uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'sin_perfil' USING ERRCODE = '42501';
  END IF;
  IF _p.genero IS NULL OR _p.fecha_nacimiento IS NULL THEN
    RAISE EXCEPTION 'faltan_datos' USING ERRCODE = 'check_violation';
  END IF;
  IF _p.fecha_nacimiento > (_hoy - interval '18 years')::date THEN
    RAISE EXCEPTION 'menor_de_edad' USING ERRCODE = 'check_violation';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.encuestas e WHERE e.id = _encuesta_id AND e.abre_at <= now() AND e.cierra_at > now()) THEN
    RAISE EXCEPTION 'encuesta_cerrada' USING ERRCODE = 'check_violation';
  END IF;
  IF _respuesta IS NULL OR _respuesta NOT BETWEEN 1 AND 3 THEN
    RAISE EXCEPTION 'respuesta_no_valida' USING ERRCODE = 'check_violation';
  END IF;

  IF _p.genero = 'chica' THEN
    _chicas := NULL;
  ELSIF _p.genero = 'chico' THEN
    _chicos := NULL;
  END IF;
  IF (_p.genero <> 'chico' AND (_chicos IS NULL OR _chicos NOT BETWEEN 1 AND 3))
     OR (_p.genero <> 'chica' AND (_chicas IS NULL OR _chicas NOT BETWEEN 1 AND 3)) THEN
    RAISE EXCEPTION 'prediccion_no_valida' USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO public.encuesta_votos (encuesta_id, perfil_disc_id, genero, respuesta, prediccion_chicos, prediccion_chicas)
  VALUES (_encuesta_id, _p.id, _p.genero, _respuesta, _chicos, _chicas)
  ON CONFLICT (encuesta_id, perfil_disc_id) DO UPDATE SET
    genero = EXCLUDED.genero, respuesta = EXCLUDED.respuesta,
    prediccion_chicos = EXCLUDED.prediccion_chicos, prediccion_chicas = EXCLUDED.prediccion_chicas,
    updated_at = now();
END;
$$;

-- Si al perfil le falta la fecha de nacimiento o el género, la persona los completa antes de votar.
-- Solo rellena lo que falta: no cambia lo que ya estaba guardado.
CREATE OR REPLACE FUNCTION public.completar_mi_perfil_disc(_fecha_nacimiento date DEFAULT NULL, _genero text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _hoy date := (now() AT TIME ZONE 'Europe/Madrid')::date;
  _p public.perfiles_disc;
BEGIN
  IF _uid IS NULL OR NOT public.sesion_por_enlace_de_correo() THEN
    RAISE EXCEPTION 'correo_no_verificado' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO _p FROM public.perfiles_disc WHERE user_id = _uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'sin_perfil' USING ERRCODE = '42501';
  END IF;
  IF _p.fecha_nacimiento IS NULL THEN
    IF _fecha_nacimiento IS NULL OR _fecha_nacimiento < (_hoy - interval '120 years')::date THEN
      RAISE EXCEPTION 'fecha_nacimiento_no_valida' USING ERRCODE = 'check_violation';
    END IF;
    IF _fecha_nacimiento > (_hoy - interval '18 years')::date THEN
      RAISE EXCEPTION 'menor_de_edad' USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  IF _p.genero IS NULL AND (_genero IS NULL OR _genero NOT IN ('chica', 'chico', 'no_binario', 'otro')) THEN
    RAISE EXCEPTION 'genero_no_valido' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE public.perfiles_disc SET
    fecha_nacimiento = coalesce(fecha_nacimiento, _fecha_nacimiento),
    genero = coalesce(genero, _genero),
    updated_at = now()
  WHERE id = _p.id;
END;
$$;

-- Panel: crear, editar y programar una pregunta. La semana se indica con su lunes.
CREATE OR REPLACE FUNCTION public.guardar_encuesta(_id uuid, _semana date, _pregunta text, _opciones text[])
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _texto text := btrim(coalesce(_pregunta, ''));
  _ops text[];
  _abre timestamptz;
  _cierra timestamptz;
  _actual public.encuestas;
  _nuevo uuid;
BEGIN
  IF _uid IS NULL OR NOT public.has_role(_uid, 'admin') THEN
    RAISE EXCEPTION 'solo_admin' USING ERRCODE = '42501';
  END IF;
  IF _semana IS NULL OR extract(isodow FROM _semana) <> 1 THEN
    RAISE EXCEPTION 'semana_no_es_lunes' USING ERRCODE = 'check_violation';
  END IF;
  IF char_length(_texto) NOT BETWEEN 5 AND 200 THEN
    RAISE EXCEPTION 'pregunta_no_valida' USING ERRCODE = 'check_violation';
  END IF;
  SELECT array_agg(btrim(o) ORDER BY n) INTO _ops FROM unnest(_opciones) WITH ORDINALITY AS t(o, n);
  IF _ops IS NULL OR array_length(_ops, 1) <> 3
     OR EXISTS (SELECT 1 FROM unnest(_ops) o WHERE o IS NULL OR char_length(o) NOT BETWEEN 1 AND 60)
     OR (SELECT count(DISTINCT lower(o)) FROM unnest(_ops) o) <> 3 THEN
    RAISE EXCEPTION 'opciones_no_validas' USING ERRCODE = 'check_violation';
  END IF;

  _abre := (_semana + time '09:00') AT TIME ZONE 'Europe/Madrid';
  _cierra := ((_semana + 6) + time '20:00') AT TIME ZONE 'Europe/Madrid';

  IF _id IS NULL THEN
    IF _cierra <= now() THEN
      RAISE EXCEPTION 'semana_pasada' USING ERRCODE = 'check_violation';
    END IF;
    IF EXISTS (SELECT 1 FROM public.encuestas WHERE semana = _semana) THEN
      RAISE EXCEPTION 'semana_ocupada' USING ERRCODE = 'unique_violation';
    END IF;
    INSERT INTO public.encuestas (semana, pregunta, opciones, abre_at, cierra_at, created_by)
    VALUES (_semana, _texto, _ops, _abre, _cierra, _uid)
    RETURNING id INTO _nuevo;
    RETURN _nuevo;
  END IF;

  SELECT * INTO _actual FROM public.encuestas WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'encuesta_no_encontrada' USING ERRCODE = 'no_data_found';
  END IF;
  IF _actual.semana <> _semana OR _actual.opciones <> _ops THEN
    IF EXISTS (SELECT 1 FROM public.encuesta_votos WHERE encuesta_id = _id) THEN
      RAISE EXCEPTION 'encuesta_con_votos' USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  IF _actual.semana <> _semana THEN
    IF _cierra <= now() THEN
      RAISE EXCEPTION 'semana_pasada' USING ERRCODE = 'check_violation';
    END IF;
    IF EXISTS (SELECT 1 FROM public.encuestas WHERE semana = _semana) THEN
      RAISE EXCEPTION 'semana_ocupada' USING ERRCODE = 'unique_violation';
    END IF;
  END IF;
  UPDATE public.encuestas SET semana = _semana, pregunta = _texto, opciones = _ops, abre_at = _abre, cierra_at = _cierra, updated_at = now()
  WHERE id = _id;
  RETURN _id;
END;
$$;

-- Panel: borrar una pregunta que todavía no tiene votos.
CREATE OR REPLACE FUNCTION public.borrar_encuesta(_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'solo_admin' USING ERRCODE = '42501';
  END IF;
  IF EXISTS (SELECT 1 FROM public.encuesta_votos WHERE encuesta_id = _id) THEN
    RAISE EXCEPTION 'encuesta_con_votos' USING ERRCODE = 'check_violation';
  END IF;
  DELETE FROM public.encuestas WHERE id = _id;
END;
$$;

-- Panel: todas las preguntas con los totales de participación por grupo. Nunca respuestas ni porcentajes.
CREATE OR REPLACE FUNCTION public.encuestas_admin()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'solo_admin' USING ERRCODE = '42501';
  END IF;
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object(
      'id', e.id, 'semana', e.semana, 'pregunta', e.pregunta, 'opciones', to_jsonb(e.opciones),
      'abre_at', e.abre_at, 'cierra_at', e.cierra_at,
      'chicas', (SELECT count(*) FROM public.encuesta_votos v WHERE v.encuesta_id = e.id AND v.genero = 'chica'),
      'chicos', (SELECT count(*) FROM public.encuesta_votos v WHERE v.encuesta_id = e.id AND v.genero = 'chico'),
      'otros', (SELECT count(*) FROM public.encuesta_votos v WHERE v.encuesta_id = e.id AND v.genero IN ('no_binario', 'otro'))
    ) ORDER BY e.semana)
    FROM public.encuestas e
  ), '[]'::jsonb);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.encuesta_resultados(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mi_encuesta() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.votar_encuesta(uuid, integer, integer, integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.completar_mi_perfil_disc(date, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.guardar_encuesta(uuid, date, text, text[]) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.borrar_encuesta(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.encuestas_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.encuesta_resultados(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.mi_encuesta() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.votar_encuesta(uuid, integer, integer, integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.completar_mi_perfil_disc(date, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.guardar_encuesta(uuid, date, text, text[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.borrar_encuesta(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.encuestas_admin() TO authenticated, service_role;

-- Preguntas de 2027 (cada fecha es el lunes de su semana).
INSERT INTO public.encuestas (semana, pregunta, opciones, abre_at, cierra_at)
SELECT s, p, o, (s + time '09:00') AT TIME ZONE 'Europe/Madrid', ((s + 6) + time '20:00') AT TIME ZONE 'Europe/Madrid'
FROM (VALUES
  (date '2027-02-22', '¿Quién debería escribir después de la primera cita?', ARRAY['Ella', 'Él', 'Quien tenga ganas']),
  (date '2027-03-01', '¿Se paga a medias en la primera cita?', ARRAY['Sí', 'Paga quien invita', 'Por turnos']),
  (date '2027-03-08', '¿Cuánto tardas en contestar si alguien te gusta?', ARRAY['Al momento', 'Unas horas', 'Al día siguiente']),
  (date '2027-03-15', '¿Se puede ser amigo de un ex?', ARRAY['Sí', 'No', 'Depende del ex']),
  (date '2027-03-22', '¿Qué te quita antes las ganas?', ARRAY['Que llegue tarde', 'Que mire el móvil', 'Que solo hable de sí']),
  (date '2027-03-29', '¿Qué te conquista antes?', ARRAY['Que me haga reír', 'Que me escuche', 'Que tenga un plan']),
  (date '2027-04-05', '¿Cuándo presentas a esa persona a tus amigos?', ARRAY['El primer mes', 'A los tres meses', 'Cuando sea oficial']),
  (date '2027-04-12', '¿Cuál es la mejor primera cita?', ARRAY['Un café', 'Una cena', 'Un plan distinto']),
  (date '2027-04-19', '¿Qué haces si te dejan en visto?', ARRAY['Escribo otra vez', 'Espero', 'Paso página']),
  (date '2027-04-26', '¿Quién suele enamorarse antes?', ARRAY['Ellas', 'Ellos', 'Igual']),
  (date '2027-05-03', '¿Miras sus redes antes de la primera cita?', ARRAY['Siempre', 'Un poco', 'Nunca']),
  (date '2027-05-10', '¿Qué te da más celos?', ARRAY['Su ex', 'Sus redes', 'No soy de celos']),
  (date '2027-05-17', 'Tras una discusión, ¿qué necesitas?', ARRAY['Hablarlo ya', 'Un rato a solas', 'Un abrazo']),
  (date '2027-05-24', '¿Cada cuánto quieres ver a tu pareja?', ARRAY['Casi a diario', 'Fines de semana', 'Según la semana']),
  (date '2027-05-31', '¿Qué detalle vale más?', ARRAY['Un mensaje', 'Una sorpresa', 'Ayuda en un mal día']),
  (date '2027-06-07', '¿Cuándo sabes que alguien te gusta de verdad?', ARRAY['El primer día', 'En unas semanas', 'Cuando le echo de menos']),
  (date '2027-06-14', '¿Un amor de verano puede durar?', ARRAY['Sí', 'No', 'Si los dos quieren'])
) AS v(s, p, o)
ON CONFLICT (semana) DO NOTHING;
