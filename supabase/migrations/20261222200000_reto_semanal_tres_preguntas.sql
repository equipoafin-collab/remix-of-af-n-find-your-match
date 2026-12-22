-- Lee la mente pasa a ser un reto semanal de tres preguntas. Solo añadidos: las funciones que usa la web publicada
-- (mi_encuesta, juego_guardar, juego_votar, votar_encuesta) conservan su firma y siguen funcionando con una pregunta.
ALTER TABLE public.encuestas ADD COLUMN IF NOT EXISTS orden smallint NOT NULL DEFAULT 1;
ALTER TABLE public.encuestas ADD COLUMN IF NOT EXISTS borrador boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.encuestas.orden IS 'Lugar de la pregunta dentro del reto de su semana (1 a 3).';
COMMENT ON COLUMN public.encuestas.borrador IS 'Pregunta guardada sin programar: no se abre, no se muestra y no cuenta en ningún reto.';
ALTER TABLE public.encuestas DROP CONSTRAINT IF EXISTS encuestas_orden_valido;
ALTER TABLE public.encuestas ADD CONSTRAINT encuestas_orden_valido CHECK (orden BETWEEN 1 AND 3);
ALTER TABLE public.encuestas DROP CONSTRAINT IF EXISTS encuestas_semana_key;

-- Agrupa las preguntas ya escritas, en su orden, de tres en tres; las dos últimas quedan como borrador.
-- El reto 1 conserva su apertura adelantada y cierra el domingo 24 de enero a las 20:00 (Madrid).
WITH n AS (SELECT id, abre_at, row_number() OVER (ORDER BY semana) AS k, min(abre_at) OVER () AS primera FROM public.encuestas WHERE NOT EXISTS (SELECT 1 FROM public.encuestas WHERE orden > 1 OR borrador)),
     r AS (SELECT id, k, primera, ((k - 1) / 3)::int AS reto FROM n)
UPDATE public.encuestas e SET
  borrador = r.k > 15,
  orden = CASE WHEN r.k > 15 THEN 1 ELSE ((r.k - 1) % 3 + 1)::smallint END,
  semana = CASE WHEN r.k > 15 THEN e.semana ELSE (date '2027-01-18' + r.reto * 7) END,
  abre_at = CASE WHEN r.k > 15 THEN e.abre_at WHEN r.reto = 0 THEN r.primera ELSE ((date '2027-01-18' + r.reto * 7) + time '09:00') AT TIME ZONE 'Europe/Madrid' END,
  cierra_at = CASE WHEN r.k > 15 THEN e.cierra_at ELSE ((date '2027-01-18' + r.reto * 7 + 6) + time '20:00') AT TIME ZONE 'Europe/Madrid' END,
  updated_at = now()
FROM r WHERE r.id = e.id;

CREATE UNIQUE INDEX IF NOT EXISTS encuestas_semana_orden_key ON public.encuestas (semana, orden) WHERE NOT borrador;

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
    IF (SELECT count(*) FROM public.encuestas WHERE semana = _semana AND NOT borrador) >= 3 THEN
      RAISE EXCEPTION 'semana_ocupada' USING ERRCODE = 'unique_violation';
    END IF;
    INSERT INTO public.encuestas (semana, orden, pregunta, opciones, abre_at, cierra_at, created_by)
    VALUES (_semana, (SELECT coalesce(max(orden), 0) + 1 FROM public.encuestas WHERE semana = _semana AND NOT borrador), _texto, _ops, _abre, _cierra, _uid)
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
    IF (SELECT count(*) FROM public.encuestas WHERE semana = _semana AND NOT borrador) >= 3 THEN
      RAISE EXCEPTION 'semana_ocupada' USING ERRCODE = 'unique_violation';
    END IF;
  END IF;
  -- Si no cambia de semana, conserva su horario (el primer reto se abrió antes de su lunes) y su sitio en el reto.
  IF _actual.semana = _semana THEN
    UPDATE public.encuestas SET pregunta = _texto, opciones = _ops, updated_at = now() WHERE id = _id;
  ELSE
    UPDATE public.encuestas SET semana = _semana, pregunta = _texto, opciones = _ops, abre_at = _abre, cierra_at = _cierra, borrador = false,
           orden = (SELECT coalesce(max(orden), 0) + 1 FROM public.encuestas WHERE semana = _semana AND NOT borrador), updated_at = now()
    WHERE id = _id;
  END IF;
  RETURN _id;
END;
$$;

CREATE OR REPLACE FUNCTION public.encuestas_admin()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  m integer := public.encuesta_minimo_respuestas();
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'solo_admin' USING ERRCODE = '42501';
  END IF;
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object(
      'id', e.id, 'semana', e.semana, 'pregunta', e.pregunta, 'opciones', to_jsonb(e.opciones),
      'abre_at', e.abre_at, 'cierra_at', e.cierra_at, 'orden', e.orden, 'borrador', e.borrador,
      'chicas', c.nc, 'chicos', c.no_,
      'otros', (SELECT count(*) FROM public.encuesta_votos v WHERE v.encuesta_id = e.id AND v.genero IN ('no_binario', 'otro')),
      'pista', p.texto, 'pista_aprobada_at', p.aprobada_at,
      'sugerencia', CASE WHEN e.abre_at <= now() THEN jsonb_build_object(
        'suficientes', c.nc >= m AND c.no_ >= m,
        'acierta_menos', CASE
          WHEN NOT (c.nc >= m AND c.no_ >= m) THEN NULL::text
          WHEN c.ac::numeric * c.no_ < c.ao::numeric * c.nc THEN 'chicas'
          WHEN c.ac::numeric * c.no_ > c.ao::numeric * c.nc THEN 'chicos'
          ELSE 'igual' END
      ) END
    ) ORDER BY e.borrador, e.semana, e.orden)
    FROM public.encuestas e
    CROSS JOIN LATERAL public.encuesta_calculo(e.id) c
    LEFT JOIN public.encuesta_pistas p ON p.encuesta_id = e.id
  ), '[]'::jsonb);
END;
$$;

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
  _j public.juego_jugadores;
  _genero text;
  _abierta public.encuestas;
  _siguiente timestamptz;
  _estado text;
  _faltan text[] := '{}';
BEGIN
  SELECT * INTO _abierta FROM public.encuestas WHERE NOT borrador AND abre_at <= _ahora AND cierra_at > _ahora ORDER BY abre_at DESC, orden LIMIT 1;
  SELECT min(abre_at) INTO _siguiente FROM public.encuestas WHERE NOT borrador AND abre_at > _ahora;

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
      SELECT * INTO _j FROM public.juego_jugadores WHERE perfil_disc_id = _p.id;
      _genero := coalesce(_p.genero, _j.genero);
      IF _p.fecha_nacimiento IS NULL AND _j.id IS NULL THEN _faltan := array_append(_faltan, 'fecha_nacimiento'); END IF;
      IF _genero IS NULL THEN _faltan := array_append(_faltan, 'genero'); END IF;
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
    'genero', _genero,
    'nombre', _p.nombre,
    'siguiente_abre_at', _siguiente,
    'abierta', CASE WHEN _abierta.id IS NULL THEN NULL ELSE jsonb_build_object(
      'id', _abierta.id, 'pregunta', _abierta.pregunta, 'opciones', to_jsonb(_abierta.opciones),
      'abre_at', _abierta.abre_at, 'cierra_at', _abierta.cierra_at,
      'mi_voto', public.encuesta_mi_voto(_abierta.id, _p.id)
    ) END,
    'cerradas', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'id', e.id, 'pregunta', e.pregunta, 'opciones', to_jsonb(e.opciones), 'cierra_at', e.cierra_at,
        'mi_voto', public.encuesta_mi_voto(e.id, _p.id),
        'resultado', public.resultado_encuesta(e.id)
      ) ORDER BY e.cierra_at DESC)
      FROM (SELECT * FROM public.encuestas WHERE NOT borrador AND cierra_at <= _ahora ORDER BY cierra_at DESC, orden LIMIT 3) e
    ), '[]'::jsonb),
    -- El reto de la semana: las tres preguntas que comparten lunes. «abierta» (arriba) se conserva para la web anterior.
    'reto', CASE WHEN _abierta.id IS NULL THEN NULL ELSE jsonb_build_object(
      'semana', _abierta.semana, 'abre_at', _abierta.abre_at, 'cierra_at', _abierta.cierra_at,
      'preguntas', (SELECT jsonb_agg(jsonb_build_object(
          'id', q.id, 'pregunta', q.pregunta, 'opciones', to_jsonb(q.opciones), 'mi_voto', public.encuesta_mi_voto(q.id, _p.id)) ORDER BY q.orden)
        FROM public.encuestas q WHERE q.semana = _abierta.semana AND NOT q.borrador)
    ) END,
    'retos_cerrados', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'semana', r.semana, 'cierra_at', r.cierra_at,
        'preguntas', (SELECT jsonb_agg(jsonb_build_object(
            'id', q.id, 'pregunta', q.pregunta, 'opciones', to_jsonb(q.opciones), 'cierra_at', q.cierra_at,
            'mi_voto', public.encuesta_mi_voto(q.id, _p.id), 'resultado', public.resultado_encuesta(q.id)) ORDER BY q.orden)
          FROM public.encuestas q WHERE q.semana = r.semana AND NOT q.borrador)
      ) ORDER BY r.cierra_at DESC)
      FROM (SELECT x.semana, max(x.cierra_at) AS cierra_at FROM public.encuestas x WHERE NOT x.borrador
            GROUP BY x.semana HAVING max(x.cierra_at) <= _ahora ORDER BY 2 DESC LIMIT 2) r
    ), '[]'::jsonb)
  );
END;
$$;

-- Las tres respuestas de un reto: comprueba que son, en orden, las tres preguntas del reto abierto.
CREATE OR REPLACE FUNCTION public.reto_validar(_votos jsonb)
RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _ids uuid[];
BEGIN
  IF _votos IS NULL OR jsonb_typeof(_votos) <> 'array' OR jsonb_array_length(_votos) <> 3 THEN
    RAISE EXCEPTION 'reto_no_valido' USING ERRCODE = 'check_violation';
  END IF;
  BEGIN
    SELECT array_agg((v ->> 'encuesta_id')::uuid ORDER BY n) INTO _ids FROM jsonb_array_elements(_votos) WITH ORDINALITY AS t(v, n);
  EXCEPTION WHEN others THEN
    RAISE EXCEPTION 'reto_no_valido' USING ERRCODE = 'check_violation';
  END;
  IF _ids IS DISTINCT FROM (
    SELECT array_agg(q.id ORDER BY q.orden) FROM public.encuestas q
     WHERE NOT q.borrador AND q.abre_at <= now() AND q.cierra_at > now()
       AND q.semana = (SELECT s.semana FROM public.encuestas s WHERE s.id = _ids[1])) THEN
    RAISE EXCEPTION 'reto_no_valido' USING ERRCODE = 'check_violation';
  END IF;
END;
$$;

-- Guarda los datos de quien juega y sus tres respuestas de una vez. Un solo intento por correo y reto:
-- lo ya respondido no se cambia.
CREATE OR REPLACE FUNCTION public.juego_guardar_reto(
  _email text, _telefono text, _genero text, _mayor_edad boolean, _privacidad boolean, _privacidad_version text,
  _novedades boolean, _votos jsonb)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _llave text;
  _j public.juego_jugadores;
  _v jsonb;
BEGIN
  PERFORM public.reto_validar(_votos);
  _v := _votos -> 0;
  _llave := public.juego_guardar(_email, _telefono, _genero, _mayor_edad, _privacidad, _privacidad_version, _novedades,
                                 (_v ->> 'encuesta_id')::uuid, (_v ->> 'respuesta')::integer, (_v ->> 'prediccion')::integer);
  SELECT j.* INTO _j FROM public.juego_dispositivos d JOIN public.juego_jugadores j ON j.id = d.jugador_id
   WHERE d.llave_hash = encode(sha256(convert_to(_llave, 'UTF8')), 'hex');
  FOR _v IN SELECT t.v FROM jsonb_array_elements(_votos) WITH ORDINALITY AS t(v, n) WHERE t.n > 1 ORDER BY t.n LOOP
    PERFORM public.juego_anotar_voto(_j, (_v ->> 'encuesta_id')::uuid, (_v ->> 'respuesta')::integer, (_v ->> 'prediccion')::integer);
  END LOOP;
  RETURN _llave;
END;
$$;

-- Quien ya dejó sus datos en este dispositivo responde el reto con su llave.
CREATE OR REPLACE FUNCTION public.juego_votar_reto(_llave text, _votos jsonb)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _v jsonb;
BEGIN
  PERFORM public.reto_validar(_votos);
  FOR _v IN SELECT t.v FROM jsonb_array_elements(_votos) WITH ORDINALITY AS t(v, n) ORDER BY t.n LOOP
    PERFORM public.juego_votar(_llave, (_v ->> 'encuesta_id')::uuid, (_v ->> 'respuesta')::integer, (_v ->> 'prediccion')::integer);
  END LOOP;
END;
$$;

-- Quien entra con el enlace de su correo responde el reto con su sesión. Un solo intento: si ya respondió, no cambia nada.
CREATE OR REPLACE FUNCTION public.votar_reto(_votos jsonb)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _v jsonb;
BEGIN
  PERFORM public.reto_validar(_votos);
  IF EXISTS (SELECT 1 FROM public.encuesta_votos x JOIN public.perfiles_disc p ON p.id = x.perfil_disc_id
              WHERE p.user_id = auth.uid() AND x.encuesta_id IN (SELECT (t.v ->> 'encuesta_id')::uuid FROM jsonb_array_elements(_votos) AS t(v))) THEN
    RAISE EXCEPTION 'reto_ya_respondido' USING ERRCODE = 'unique_violation';
  END IF;
  FOR _v IN SELECT t.v FROM jsonb_array_elements(_votos) WITH ORDINALITY AS t(v, n) ORDER BY t.n LOOP
    PERFORM public.votar_encuesta((_v ->> 'encuesta_id')::uuid, (_v ->> 'respuesta')::integer,
                                  (_v ->> 'prediccion_chicos')::integer, (_v ->> 'prediccion_chicas')::integer);
  END LOOP;
END;
$$;

-- Panel: crea un reto nuevo (tres preguntas, cada una con tres opciones) en un lunes libre.
CREATE OR REPLACE FUNCTION public.guardar_reto(_semana date, _preguntas jsonb)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _q jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'solo_admin' USING ERRCODE = '42501';
  END IF;
  IF _preguntas IS NULL OR jsonb_typeof(_preguntas) <> 'array' OR jsonb_array_length(_preguntas) <> 3 THEN
    RAISE EXCEPTION 'reto_no_valido' USING ERRCODE = 'check_violation';
  END IF;
  IF EXISTS (SELECT 1 FROM public.encuestas WHERE semana = _semana AND NOT borrador) THEN
    RAISE EXCEPTION 'semana_ocupada' USING ERRCODE = 'unique_violation';
  END IF;
  FOR _q IN SELECT t.v FROM jsonb_array_elements(_preguntas) WITH ORDINALITY AS t(v, n) ORDER BY t.n LOOP
    PERFORM public.guardar_encuesta(NULL, _semana, _q ->> 'pregunta',
      ARRAY(SELECT jsonb_array_elements_text(CASE WHEN jsonb_typeof(_q -> 'opciones') = 'array' THEN _q -> 'opciones' ELSE '[]'::jsonb END)));
  END LOOP;
END;
$$;

-- Correo de resultado del reto: uno por persona y reto (se anota en su primera pregunta), con sus tres respuestas.
CREATE OR REPLACE FUNCTION public.reservar_resultados_reto(_encuesta_id uuid)
RETURNS TABLE(envio_id uuid, email text, nombre text, baja_token uuid, genero text, votos jsonb)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _e public.encuestas;
BEGIN
  IF NOT public.juego_resultado_por_correo() THEN
    RETURN;
  END IF;
  SELECT * INTO _e FROM public.encuestas e
   WHERE e.id = _encuesta_id AND e.orden = 1 AND NOT e.borrador AND e.cierra_at <= now() AND e.cierra_at > now() - interval '7 days';
  IF NOT FOUND THEN
    RETURN;
  END IF;
  RETURN QUERY
  WITH nuevos AS (
    INSERT INTO public.encuesta_envios (encuesta_id, perfil_disc_id, tipo)
    SELECT _encuesta_id, p.id, 'mi_resultado' FROM public.perfiles_disc p
    WHERE p.borrado_solicitado_at IS NULL AND p.resultados_correo_retirado_at IS NULL
      AND EXISTS (SELECT 1 FROM public.encuesta_votos v JOIN public.encuestas q ON q.id = v.encuesta_id
                   WHERE q.semana = _e.semana AND NOT q.borrador AND v.perfil_disc_id = p.id)
      AND NOT EXISTS (SELECT 1 FROM public.encuesta_envios x WHERE x.encuesta_id = _encuesta_id AND x.perfil_disc_id = p.id AND x.tipo = 'resultado')
    ON CONFLICT ON CONSTRAINT encuesta_envios_sin_duplicados DO NOTHING
    RETURNING id, perfil_disc_id
  )
  SELECT n.id, p.email, p.nombre, p.baja_token,
         (SELECT v.genero FROM public.encuesta_votos v JOIN public.encuestas q ON q.id = v.encuesta_id
           WHERE q.semana = _e.semana AND NOT q.borrador AND v.perfil_disc_id = p.id ORDER BY q.orden LIMIT 1),
         (SELECT jsonb_agg(jsonb_build_object('encuesta_id', q.id, 'voto', public.encuesta_mi_voto(q.id, p.id)) ORDER BY q.orden)
            FROM public.encuestas q WHERE q.semana = _e.semana AND NOT q.borrador)
  FROM nuevos n
  JOIN public.perfiles_disc p ON p.id = n.perfil_disc_id;
END;
$$;

REVOKE ALL ON FUNCTION public.reto_validar(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.juego_guardar_reto(text, text, text, boolean, boolean, text, boolean, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.juego_votar_reto(text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.votar_reto(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.guardar_reto(date, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.reservar_resultados_reto(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reto_validar(jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.juego_guardar_reto(text, text, text, boolean, boolean, text, boolean, jsonb) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.juego_votar_reto(text, jsonb) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.votar_reto(jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.guardar_reto(date, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reservar_resultados_reto(uuid) TO service_role;
