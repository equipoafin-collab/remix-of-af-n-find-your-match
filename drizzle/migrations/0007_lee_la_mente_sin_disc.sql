-- «Lee la mente» (la encuesta semanal) separada del test DISC: se juega sin test y sin registro.
-- Solo se AÑADE: dos tablas y tres funciones nuevas, y mi_encuesta()/votar_encuesta() aceptan además a quien dejó
-- sus datos en el juego. No se borra ni cambia ningún dato, y el guardado de los tests DISC no se toca.
--
-- · juego_jugadores: sexo, correo, teléfono, permisos y fecha de quien juega. Solo lo lee el equipo administrador.
-- · juego_dispositivos: la llave (guardada cifrada) del dispositivo desde el que se dejaron los datos, para no volver
--   a pedirlos. La llave solo sirve para votar: nunca devuelve el voto ni los datos guardados.
-- · Un voto por correo y pregunta: el primero que llega se queda; escribir un correo que ya existe no cambia ni
--   muestra nada, y la respuesta es idéntica exista o no.

CREATE TABLE IF NOT EXISTS public.juego_jugadores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  perfil_disc_id uuid NOT NULL UNIQUE REFERENCES public.perfiles_disc(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  genero text NOT NULL CHECK (genero IN ('chica', 'chico')),
  telefono text NOT NULL CHECK (telefono ~ '^\+[1-9][0-9]{7,14}$'),
  mayor_edad_at timestamptz NOT NULL DEFAULT now(),
  privacidad_version text NOT NULL,
  privacidad_at timestamptz NOT NULL DEFAULT now(),
  novedades boolean NOT NULL DEFAULT false,
  novedades_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.juego_jugadores IS 'Lee la mente: datos de contacto y permisos de quien juega, uno por correo. Lectura solo del equipo; escritura solo con juego_guardar().';
CREATE INDEX IF NOT EXISTS juego_jugadores_created_at_idx ON public.juego_jugadores (created_at DESC, id);

GRANT SELECT ON public.juego_jugadores TO authenticated;
GRANT ALL ON public.juego_jugadores TO service_role;
ALTER TABLE public.juego_jugadores ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Solo el equipo ve a los jugadores" ON public.juego_jugadores;
CREATE POLICY "Solo el equipo ve a los jugadores" ON public.juego_jugadores
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE TABLE IF NOT EXISTS public.juego_dispositivos (
  llave_hash text PRIMARY KEY,
  jugador_id uuid NOT NULL REFERENCES public.juego_jugadores(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.juego_dispositivos IS 'Lee la mente: huella de la llave de cada dispositivo. Nadie la lee; solo la usan las funciones del juego.';
CREATE INDEX IF NOT EXISTS juego_dispositivos_jugador_idx ON public.juego_dispositivos (jugador_id);
GRANT ALL ON public.juego_dispositivos TO service_role;
ALTER TABLE public.juego_dispositivos ENABLE ROW LEVEL SECURITY;

-- Voto de un jugador: el primero que llega se queda (un voto por correo y pregunta).
CREATE OR REPLACE FUNCTION public.juego_anotar_voto(_j public.juego_jugadores, _encuesta_id uuid, _respuesta integer, _prediccion integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.encuestas e WHERE e.id = _encuesta_id AND e.abre_at <= now() AND e.cierra_at > now()) THEN
    RAISE EXCEPTION 'encuesta_cerrada' USING ERRCODE = 'check_violation';
  END IF;
  IF _respuesta IS NULL OR _respuesta NOT BETWEEN 1 AND 3 THEN
    RAISE EXCEPTION 'respuesta_no_valida' USING ERRCODE = 'check_violation';
  END IF;
  IF _prediccion IS NULL OR _prediccion NOT BETWEEN 1 AND 3 THEN
    RAISE EXCEPTION 'prediccion_no_valida' USING ERRCODE = 'check_violation';
  END IF;
  INSERT INTO public.encuesta_votos (encuesta_id, perfil_disc_id, genero, respuesta, prediccion_chicos, prediccion_chicas)
  VALUES (_encuesta_id, _j.perfil_disc_id, _j.genero, _respuesta,
          CASE WHEN _j.genero = 'chica' THEN _prediccion END, CASE WHEN _j.genero = 'chico' THEN _prediccion END)
  ON CONFLICT (encuesta_id, perfil_disc_id) DO NOTHING;
END;
$$;

-- Formulario del juego: guarda los datos (solo si ese correo aún no los tiene) y el voto, y devuelve la llave del
-- dispositivo. La respuesta es igual exista o no el correo; nunca cambia ni devuelve datos ya guardados.
CREATE OR REPLACE FUNCTION public.juego_guardar(
  _email text, _telefono text, _genero text, _mayor_edad boolean, _privacidad boolean, _privacidad_version text,
  _novedades boolean, _encuesta_id uuid, _respuesta integer, _prediccion integer)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _correo text := lower(btrim(coalesce(_email, '')));
  _tel text := regexp_replace(coalesce(_telefono, ''), '[^0-9+]', '', 'g');
  _version text := btrim(coalesce(_privacidad_version, ''));
  _p uuid;
  _j public.juego_jugadores;
  _llave text;
BEGIN
  IF char_length(_correo) > 255 OR _correo !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$' THEN
    RAISE EXCEPTION 'correo_no_valido' USING ERRCODE = 'check_violation';
  END IF;
  IF _tel !~ '^\+[1-9][0-9]{7,14}$' OR (_tel LIKE '+34%' AND _tel !~ '^\+34[6-9][0-9]{8}$') THEN
    RAISE EXCEPTION 'telefono_no_valido' USING ERRCODE = 'check_violation';
  END IF;
  IF _genero IS NULL OR _genero NOT IN ('chica', 'chico') THEN
    RAISE EXCEPTION 'genero_no_valido' USING ERRCODE = 'check_violation';
  END IF;
  IF _mayor_edad IS NOT TRUE THEN
    RAISE EXCEPTION 'menor_de_edad' USING ERRCODE = 'check_violation';
  END IF;
  IF _privacidad IS NOT TRUE OR char_length(_version) NOT BETWEEN 1 AND 40 THEN
    RAISE EXCEPTION 'privacidad_no_aceptada' USING ERRCODE = 'check_violation';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('juego:' || _correo));

  SELECT id INTO _p FROM public.perfiles_disc WHERE email = _correo;
  IF _p IS NULL THEN
    INSERT INTO public.perfiles_disc (email, genero, consentimiento_datos_version, consentimiento_datos_at)
    VALUES (_correo, _genero, _version, now())
    RETURNING id INTO _p;
  END IF;

  INSERT INTO public.juego_jugadores (perfil_disc_id, email, genero, telefono, privacidad_version, novedades, novedades_at)
  VALUES (_p, _correo, _genero, _tel, _version, coalesce(_novedades, false), CASE WHEN _novedades THEN now() END)
  ON CONFLICT DO NOTHING;
  SELECT * INTO _j FROM public.juego_jugadores WHERE perfil_disc_id = _p;

  PERFORM public.juego_anotar_voto(_j, _encuesta_id, _respuesta, _prediccion);

  _llave := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  INSERT INTO public.juego_dispositivos (llave_hash, jugador_id)
  VALUES (encode(sha256(convert_to(_llave, 'UTF8')), 'hex'), _j.id);
  RETURN _llave;
END;
$$;

-- Quien ya dejó sus datos en este dispositivo vota solo con su llave.
CREATE OR REPLACE FUNCTION public.juego_votar(_llave text, _encuesta_id uuid, _respuesta integer, _prediccion integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _j public.juego_jugadores;
BEGIN
  SELECT j.* INTO _j FROM public.juego_dispositivos d JOIN public.juego_jugadores j ON j.id = d.jugador_id
   WHERE d.llave_hash = encode(sha256(convert_to(coalesce(_llave, ''), 'UTF8')), 'hex');
  IF NOT FOUND THEN
    RAISE EXCEPTION 'llave_no_valida' USING ERRCODE = '42501';
  END IF;
  PERFORM public.juego_anotar_voto(_j, _encuesta_id, _respuesta, _prediccion);
END;
$$;

-- ¿Sigue valiendo la llave de este dispositivo? Devuelve solo el sexo con el que juega, o nada.
CREATE OR REPLACE FUNCTION public.juego_dispositivo(_llave text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT j.genero FROM public.juego_dispositivos d JOIN public.juego_jugadores j ON j.id = d.jugador_id
   WHERE d.llave_hash = encode(sha256(convert_to(coalesce(_llave, ''), 'UTF8')), 'hex');
$$;

REVOKE EXECUTE ON FUNCTION public.juego_anotar_voto(public.juego_jugadores, uuid, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.juego_guardar(text, text, text, boolean, boolean, text, boolean, uuid, integer, integer) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.juego_votar(text, uuid, integer, integer) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.juego_dispositivo(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.juego_anotar_voto(public.juego_jugadores, uuid, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.juego_guardar(text, text, text, boolean, boolean, text, boolean, uuid, integer, integer) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.juego_votar(text, uuid, integer, integer) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.juego_dispositivo(text) TO anon, authenticated, service_role;

-- Con la sesión iniciada (enlace del correo): quien dejó sus datos en el juego vota sin test, sin fecha de nacimiento
-- y sin que se le pregunte de nuevo el sexo. Lo demás queda igual que estaba.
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
      FROM (SELECT * FROM public.encuestas WHERE cierra_at <= _ahora ORDER BY cierra_at DESC LIMIT 3) e
    ), '[]'::jsonb)
  );
END;
$$;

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
  _j public.juego_jugadores;
  _genero text;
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
  SELECT * INTO _j FROM public.juego_jugadores WHERE perfil_disc_id = _p.id;
  _genero := coalesce(_p.genero, _j.genero);
  IF _genero IS NULL OR (_p.fecha_nacimiento IS NULL AND _j.id IS NULL) THEN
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

  IF _genero = 'chica' THEN
    _chicas := NULL;
  ELSIF _genero = 'chico' THEN
    _chicos := NULL;
  END IF;
  IF (_genero <> 'chico' AND (_chicos IS NULL OR _chicos NOT BETWEEN 1 AND 3))
     OR (_genero <> 'chica' AND (_chicas IS NULL OR _chicas NOT BETWEEN 1 AND 3)) THEN
    RAISE EXCEPTION 'prediccion_no_valida' USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO public.encuesta_votos (encuesta_id, perfil_disc_id, genero, respuesta, prediccion_chicos, prediccion_chicas)
  VALUES (_encuesta_id, _p.id, _genero, _respuesta, _chicos, _chicas)
  ON CONFLICT (encuesta_id, perfil_disc_id) DO UPDATE SET
    genero = EXCLUDED.genero, respuesta = EXCLUDED.respuesta,
    prediccion_chicos = EXCLUDED.prediccion_chicos, prediccion_chicas = EXCLUDED.prediccion_chicas,
    updated_at = now();
END;
$$;
