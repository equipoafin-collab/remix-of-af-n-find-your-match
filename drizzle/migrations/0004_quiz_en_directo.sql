-- Quiz en directo «Ellas contra ellos»: 10 preguntas de 15 segundos que lleva el equipo desde el panel.
-- El tiempo, los puntos y quién puede jugar se deciden aquí; el navegador solo recibe la opción más votada,
-- nunca respuestas ni recuentos. Las respuestas de una partida se borran al terminarla; queda la puntuación.

-- Interruptor «PUBLICAR QUIZ»: apagado por defecto.
INSERT INTO public.configuracion (clave, valor) VALUES ('quiz_publicado', 'false'::jsonb) ON CONFLICT (clave) DO NOTHING;

-- Las 10 preguntas (siempre 10: se editan, no se añaden ni se quitan).
CREATE TABLE IF NOT EXISTS public.quiz_preguntas (
  orden smallint PRIMARY KEY CHECK (orden BETWEEN 1 AND 10),
  pregunta text NOT NULL CHECK (length(trim(pregunta)) BETWEEN 3 AND 200),
  opciones text[] NOT NULL CHECK (cardinality(opciones) = 3 AND array_position(opciones, NULL) IS NULL AND NOT ('' = ANY (opciones))),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.quiz_preguntas TO authenticated;
GRANT ALL ON public.quiz_preguntas TO service_role;
ALTER TABLE public.quiz_preguntas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Equipo lee las preguntas del quiz" ON public.quiz_preguntas;
CREATE POLICY "Equipo lee las preguntas del quiz" ON public.quiz_preguntas FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
DROP POLICY IF EXISTS "Equipo edita las preguntas del quiz" ON public.quiz_preguntas;
CREATE POLICY "Equipo edita las preguntas del quiz" ON public.quiz_preguntas FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

INSERT INTO public.quiz_preguntas (orden, pregunta, opciones) VALUES
  (1, '¿Plan cerrado o improvisar?', ARRAY['Plan cerrado', 'Improvisar', 'Un poco de cada']),
  (2, '¿Mensaje o llamada?', ARRAY['Mensaje', 'Llamada', 'Nota de voz']),
  (3, '¿Qué enamora más?', ARRAY['El humor', 'La mirada', 'La conversación']),
  (4, '¿Plan de domingo?', ARRAY['Sofá y peli', 'Salir a comer', 'Escapada']),
  (5, '¿Qué perdonas antes?', ARRAY['Llegar tarde', 'Olvidar una fecha', 'Contestar tarde']),
  (6, '¿Primer beso?', ARRAY['En la primera cita', 'En la segunda', 'Cuando surja']),
  (7, '¿Qué miras primero?', ARRAY['La sonrisa', 'Los ojos', 'Cómo viste']),
  (8, '¿Mejor detalle?', ARRAY['Que se acuerde de algo', 'Una sorpresa', 'Que te escuche']),
  (9, '¿Conocer a la familia?', ARRAY['Cuanto antes', 'A los pocos meses', 'Sin prisa']),
  (10, '¿Viaje juntos?', ARRAY['Playa', 'Ciudad', 'Montaña'])
ON CONFLICT (orden) DO NOTHING;

-- Una partida: la sala de espera, el juego y su final. Solo puede haber una sin terminar.
CREATE TABLE IF NOT EXISTS public.quiz_partidas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  estado text NOT NULL DEFAULT 'sala' CHECK (estado IN ('sala', 'jugando', 'terminada')),
  preguntas jsonb NOT NULL DEFAULT '[]'::jsonb,
  pregunta_actual smallint NOT NULL DEFAULT 0,
  pregunta_inicio timestamptz,
  pregunta_fin timestamptz,
  rondas jsonb NOT NULL DEFAULT '[]'::jsonb,
  aciertos_chicas integer NOT NULL DEFAULT 0,
  intentos_chicas integer NOT NULL DEFAULT 0,
  aciertos_chicos integer NOT NULL DEFAULT 0,
  intentos_chicos integer NOT NULL DEFAULT 0,
  ganador text CHECK (ganador IN ('chicas', 'chicos', 'empate')),
  created_at timestamptz NOT NULL DEFAULT now(),
  empezada_at timestamptz,
  terminada_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS quiz_partidas_una_activa ON public.quiz_partidas ((true)) WHERE estado <> 'terminada';
GRANT SELECT ON public.quiz_partidas TO authenticated;
GRANT ALL ON public.quiz_partidas TO service_role;
ALTER TABLE public.quiz_partidas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Equipo lee las partidas del quiz" ON public.quiz_partidas;
CREATE POLICY "Equipo lee las partidas del quiz" ON public.quiz_partidas FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

-- Quién está en cada partida y su puntuación. Cada persona solo lee la suya.
CREATE TABLE IF NOT EXISTS public.quiz_jugadores (
  partida_id uuid NOT NULL REFERENCES public.quiz_partidas(id) ON DELETE CASCADE,
  perfil_disc_id uuid NOT NULL REFERENCES public.perfiles_disc(id) ON DELETE CASCADE,
  genero text NOT NULL CHECK (genero IN ('chica', 'chico', 'no_binario', 'otro')),
  visto_at timestamptz NOT NULL DEFAULT now(),
  jugadas smallint NOT NULL DEFAULT 0,
  aciertos smallint NOT NULL DEFAULT 0,
  intentos smallint NOT NULL DEFAULT 0,
  PRIMARY KEY (partida_id, perfil_disc_id)
);
CREATE INDEX IF NOT EXISTS quiz_jugadores_perfil_idx ON public.quiz_jugadores (perfil_disc_id);
GRANT SELECT ON public.quiz_jugadores TO authenticated;
GRANT ALL ON public.quiz_jugadores TO service_role;
ALTER TABLE public.quiz_jugadores ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Cada persona lee su puntuacion del quiz" ON public.quiz_jugadores;
CREATE POLICY "Cada persona lee su puntuacion del quiz" ON public.quiz_jugadores FOR SELECT TO authenticated
  USING (perfil_disc_id IN (SELECT id FROM public.perfiles_disc WHERE user_id = (SELECT auth.uid())));

-- Respuestas de la partida en curso: nadie las lee (ni el equipo); solo las funciones de abajo.
CREATE TABLE IF NOT EXISTS public.quiz_respuestas (
  partida_id uuid NOT NULL REFERENCES public.quiz_partidas(id) ON DELETE CASCADE,
  pregunta smallint NOT NULL CHECK (pregunta BETWEEN 1 AND 10),
  perfil_disc_id uuid NOT NULL REFERENCES public.perfiles_disc(id) ON DELETE CASCADE,
  genero text NOT NULL,
  respuesta smallint NOT NULL CHECK (respuesta BETWEEN 1 AND 3),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (partida_id, pregunta, perfil_disc_id)
);
CREATE INDEX IF NOT EXISTS quiz_respuestas_perfil_idx ON public.quiz_respuestas (perfil_disc_id);
GRANT ALL ON public.quiz_respuestas TO service_role;
ALTER TABLE public.quiz_respuestas ENABLE ROW LEVEL SECURITY;

-- Reglas fijas.
CREATE OR REPLACE FUNCTION public.quiz_minimo_por_equipo() RETURNS integer LANGUAGE sql IMMUTABLE AS $$ SELECT 5 $$;

CREATE OR REPLACE FUNCTION public.quiz_publicado() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((SELECT valor = 'true'::jsonb FROM public.configuracion WHERE clave = 'quiz_publicado'), false);
$$;

-- Porcentaje de aciertos (un decimal); sin intentos, nada.
CREATE OR REPLACE FUNCTION public.quiz_porcentaje(_aciertos integer, _intentos integer) RETURNS numeric
LANGUAGE sql IMMUTABLE AS $$ SELECT CASE WHEN _intentos > 0 THEN round(100.0 * _aciertos / _intentos, 1) END $$;

-- Cierra la pregunta en curso cuando se acaba su tiempo: calcula la opción más votada del equipo que responde
-- (con empate, todas las empatadas) y reparte los puntos a quien adivinaba. Se puede llamar varias veces.
CREATE OR REPLACE FUNCTION public.quiz_cerrar_pregunta(_partida uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  g public.quiz_partidas;
  _responde text;
  _adivina text;
  _top integer[];
  _a integer := 0;
  _i integer := 0;
BEGIN
  -- Casi siempre no hay nada que cerrar: se mira sin bloquear, y solo entonces se bloquea y se vuelve a mirar.
  IF NOT EXISTS (SELECT 1 FROM public.quiz_partidas p WHERE p.id = _partida AND p.estado = 'jugando'
                   AND now() >= p.pregunta_fin AND jsonb_array_length(p.rondas) < p.pregunta_actual) THEN
    RETURN;
  END IF;
  SELECT * INTO g FROM public.quiz_partidas WHERE id = _partida FOR UPDATE;
  IF NOT FOUND OR g.estado <> 'jugando' OR g.pregunta_fin IS NULL OR now() < g.pregunta_fin
     OR jsonb_array_length(g.rondas) >= g.pregunta_actual THEN
    RETURN;
  END IF;
  _responde := CASE WHEN g.pregunta_actual % 2 = 1 THEN 'chica' ELSE 'chico' END;
  _adivina := CASE WHEN _responde = 'chica' THEN 'chico' ELSE 'chica' END;

  SELECT array_agg(t.respuesta::integer ORDER BY t.respuesta) INTO _top
  FROM (
    SELECT r.respuesta, count(*) AS c, max(count(*)) OVER () AS m
    FROM public.quiz_respuestas r
    WHERE r.partida_id = g.id AND r.pregunta = g.pregunta_actual AND r.genero = _responde
    GROUP BY r.respuesta
  ) t WHERE t.c = t.m;

  UPDATE public.quiz_jugadores j SET
    jugadas = j.jugadas + 1,
    intentos = j.intentos + CASE WHEN r.genero <> _responde AND _top IS NOT NULL THEN 1 ELSE 0 END,
    aciertos = j.aciertos + CASE WHEN r.genero <> _responde AND r.respuesta = ANY (_top) THEN 1 ELSE 0 END
  FROM public.quiz_respuestas r
  WHERE r.partida_id = g.id AND r.pregunta = g.pregunta_actual
    AND j.partida_id = g.id AND j.perfil_disc_id = r.perfil_disc_id;

  IF _top IS NOT NULL THEN
    SELECT count(*) FILTER (WHERE r.respuesta = ANY (_top)), count(*) INTO _a, _i
    FROM public.quiz_respuestas r
    WHERE r.partida_id = g.id AND r.pregunta = g.pregunta_actual AND r.genero = _adivina;
  END IF;

  UPDATE public.quiz_partidas SET
    rondas = rondas || jsonb_build_array(jsonb_build_object('n', g.pregunta_actual, 'mas_votadas', coalesce(to_jsonb(_top), '[]'::jsonb))),
    aciertos_chicas = aciertos_chicas + CASE WHEN _adivina = 'chica' THEN _a ELSE 0 END,
    intentos_chicas = intentos_chicas + CASE WHEN _adivina = 'chica' THEN _i ELSE 0 END,
    aciertos_chicos = aciertos_chicos + CASE WHEN _adivina = 'chico' THEN _a ELSE 0 END,
    intentos_chicos = intentos_chicos + CASE WHEN _adivina = 'chico' THEN _i ELSE 0 END
  WHERE id = g.id;
END;
$$;

-- Termina la partida: ganador por porcentaje de aciertos, y las respuestas se borran (queda la puntuación).
CREATE OR REPLACE FUNCTION public.quiz_finalizar(_partida uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  g public.quiz_partidas;
  _pa numeric;
  _po numeric;
BEGIN
  PERFORM public.quiz_cerrar_pregunta(_partida);
  SELECT * INTO g FROM public.quiz_partidas WHERE id = _partida FOR UPDATE;
  IF NOT FOUND OR g.estado = 'terminada' THEN RETURN; END IF;
  IF g.estado = 'sala' THEN
    DELETE FROM public.quiz_partidas WHERE id = g.id;
    RETURN;
  END IF;
  _pa := public.quiz_porcentaje(g.aciertos_chicas, g.intentos_chicas);
  _po := public.quiz_porcentaje(g.aciertos_chicos, g.intentos_chicos);
  UPDATE public.quiz_partidas SET
    estado = 'terminada', terminada_at = now(),
    ganador = CASE WHEN _pa IS NULL OR _po IS NULL THEN NULL WHEN _pa > _po THEN 'chicas' WHEN _po > _pa THEN 'chicos' ELSE 'empate' END
  WHERE id = g.id;
  DELETE FROM public.quiz_respuestas WHERE partida_id = g.id;
  DELETE FROM public.quiz_jugadores WHERE partida_id = g.id AND jugadas = 0;
END;
$$;

-- Lo que ve una persona de una partida. Nunca devuelve respuestas ajenas ni recuentos de respuestas.
CREATE OR REPLACE FUNCTION public.quiz_vista(_partida uuid, _perfil uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  g public.quiz_partidas;
  j public.quiz_jugadores;
  _fase text;
  _n integer;
  _cerrada boolean;
  _mia integer;
  _top jsonb;
  _adivino boolean;
BEGIN
  SELECT * INTO g FROM public.quiz_partidas WHERE id = _partida;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT * INTO j FROM public.quiz_jugadores WHERE partida_id = g.id AND perfil_disc_id = _perfil;
  _n := g.pregunta_actual;
  _cerrada := jsonb_array_length(g.rondas) >= _n;
  _fase := CASE WHEN g.estado = 'sala' THEN 'sala' WHEN g.estado = 'terminada' THEN 'final'
                WHEN _cerrada THEN 'resultado' ELSE 'pregunta' END;
  IF g.estado = 'jugando' THEN
    SELECT respuesta INTO _mia FROM public.quiz_respuestas WHERE partida_id = g.id AND pregunta = _n AND perfil_disc_id = _perfil;
    _adivino := j.genero IS NOT NULL AND j.genero <> CASE WHEN _n % 2 = 1 THEN 'chica' ELSE 'chico' END;
    IF _cerrada THEN _top := g.rondas -> (_n - 1) -> 'mas_votadas'; END IF;
  END IF;
  RETURN jsonb_build_object(
    'fase', _fase,
    'minimo', public.quiz_minimo_por_equipo(),
    'conectados', (SELECT jsonb_build_object(
        'chicas', count(*) FILTER (WHERE genero = 'chica'), 'chicos', count(*) FILTER (WHERE genero = 'chico'))
      FROM public.quiz_jugadores WHERE partida_id = g.id AND visto_at > now() - interval '25 seconds'),
    'numero', _n,
    'total', 10,
    'pregunta', CASE WHEN g.estado = 'jugando' THEN g.preguntas -> (_n - 1) ->> 'pregunta' END,
    'opciones', CASE WHEN g.estado = 'jugando' THEN g.preguntas -> (_n - 1) -> 'opciones' ELSE '[]'::jsonb END,
    'responde', CASE WHEN g.estado <> 'jugando' THEN NULL WHEN _n % 2 = 1 THEN 'chicas' ELSE 'chicos' END,
    'inicio', CASE WHEN g.estado = 'jugando' THEN g.pregunta_inicio END,
    'fin', CASE WHEN g.estado = 'jugando' THEN g.pregunta_fin END,
    'mi_respuesta', _mia,
    'mas_votadas', _top,
    'acerte', CASE WHEN _top IS NULL OR NOT coalesce(_adivino, false) OR _mia IS NULL OR jsonb_array_length(_top) = 0 THEN NULL
                   ELSE _top @> to_jsonb(_mia) END,
    'marcador', jsonb_build_object(
      'chicas', public.quiz_porcentaje(g.aciertos_chicas, g.intentos_chicas),
      'chicos', public.quiz_porcentaje(g.aciertos_chicos, g.intentos_chicos)),
    'mis_puntos', jsonb_build_object('aciertos', coalesce(j.aciertos, 0), 'intentos', coalesce(j.intentos, 0)),
    'ganador', g.ganador
  );
END;
$$;

-- Estado del quiz para quien abre la página. Apagado, solo dice que no está publicado.
-- Con el quiz publicado y la persona verificada, la mete en la sala (o en la partida en curso) y marca que sigue conectada.
CREATE OR REPLACE FUNCTION public.mi_quiz(_entrar boolean DEFAULT false) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _hoy date := (now() AT TIME ZONE 'Europe/Madrid')::date;
  _p public.perfiles_disc;
  _estado text;
  _faltan text[] := '{}';
  _activa uuid;
  _reciente uuid;
  _dentro boolean := false;
  _mostrar uuid;
  _puede_entrar boolean := false;
BEGIN
  IF NOT public.quiz_publicado() THEN
    RETURN jsonb_build_object('publicado', false);
  END IF;

  IF _uid IS NULL THEN
    _estado := 'sin_sesion';
  ELSIF NOT public.sesion_por_enlace_de_correo() THEN
    _estado := 'necesita_enlace';
  ELSE
    SELECT * INTO _p FROM public.perfiles_disc WHERE user_id = _uid;
    IF NOT FOUND THEN
      PERFORM public.mi_perfil_disc(); -- vincula el perfil a la cuenta la primera vez que entra con el enlace
      SELECT * INTO _p FROM public.perfiles_disc WHERE user_id = _uid;
    END IF;
    IF _p.id IS NULL THEN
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

  IF _estado <> 'ok' THEN
    RETURN jsonb_build_object('publicado', true, 'estado', _estado, 'faltan', to_jsonb(_faltan), 'ahora', clock_timestamp());
  END IF;

  SELECT id INTO _activa FROM public.quiz_partidas WHERE estado <> 'terminada';
  IF _activa IS NOT NULL THEN
    PERFORM public.quiz_cerrar_pregunta(_activa);
    _dentro := EXISTS (SELECT 1 FROM public.quiz_jugadores WHERE partida_id = _activa AND perfil_disc_id = _p.id);
  END IF;

  IF NOT _dentro AND NOT _entrar THEN
    -- Quien acaba de terminar una partida se queda viendo su final hasta que decide volver a jugar.
    SELECT g.id INTO _reciente FROM public.quiz_partidas g
      JOIN public.quiz_jugadores j ON j.partida_id = g.id AND j.perfil_disc_id = _p.id
     WHERE g.estado = 'terminada' AND g.terminada_at > now() - interval '30 minutes'
     ORDER BY g.terminada_at DESC LIMIT 1;
  END IF;

  IF _dentro THEN
    UPDATE public.quiz_jugadores SET visto_at = now()
     WHERE partida_id = _activa AND perfil_disc_id = _p.id AND visto_at < now() - interval '8 seconds';
    _mostrar := _activa;
  ELSIF _reciente IS NOT NULL THEN
    _mostrar := _reciente;
    _puede_entrar := true;
  ELSE
    IF _activa IS NULL THEN
      INSERT INTO public.quiz_partidas DEFAULT VALUES ON CONFLICT DO NOTHING;
      SELECT id INTO _activa FROM public.quiz_partidas WHERE estado <> 'terminada';
    END IF;
    INSERT INTO public.quiz_jugadores (partida_id, perfil_disc_id, genero) VALUES (_activa, _p.id, _p.genero)
    ON CONFLICT (partida_id, perfil_disc_id) DO UPDATE SET visto_at = now();
    _mostrar := _activa;
  END IF;

  RETURN jsonb_build_object(
    'publicado', true, 'estado', 'ok', 'faltan', '[]'::jsonb, 'genero', _p.genero, 'nombre', _p.nombre,
    'ahora', clock_timestamp(), 'puede_entrar', _puede_entrar,
    'partida', public.quiz_vista(_mostrar, _p.id)
  );
END;
$$;

-- Mi respuesta a la pregunta en curso; se puede cambiar mientras quede tiempo. El reloj es el del servidor.
CREATE OR REPLACE FUNCTION public.quiz_responder(_respuesta integer) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  g public.quiz_partidas;
  j public.quiz_jugadores;
BEGIN
  IF _uid IS NULL OR NOT public.sesion_por_enlace_de_correo() THEN
    RAISE EXCEPTION 'correo_no_verificado' USING ERRCODE = '42501';
  END IF;
  IF NOT public.quiz_publicado() THEN
    RAISE EXCEPTION 'quiz_oculto' USING ERRCODE = '42501';
  END IF;
  IF _respuesta IS NULL OR _respuesta NOT BETWEEN 1 AND 3 THEN
    RAISE EXCEPTION 'respuesta_no_valida' USING ERRCODE = 'check_violation';
  END IF;
  SELECT * INTO g FROM public.quiz_partidas WHERE estado = 'jugando' FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'sin_partida' USING ERRCODE = 'check_violation';
  END IF;
  -- Solo juega quien ya está en la partida: al entrar se comprobó su género y su mayoría de edad.
  SELECT q.* INTO j FROM public.quiz_jugadores q JOIN public.perfiles_disc p ON p.id = q.perfil_disc_id
   WHERE q.partida_id = g.id AND p.user_id = _uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'sin_partida' USING ERRCODE = '42501';
  END IF;
  IF now() < g.pregunta_inicio OR now() >= g.pregunta_fin OR jsonb_array_length(g.rondas) >= g.pregunta_actual THEN
    RAISE EXCEPTION 'fuera_de_tiempo' USING ERRCODE = 'check_violation';
  END IF;
  INSERT INTO public.quiz_respuestas (partida_id, pregunta, perfil_disc_id, genero, respuesta)
  VALUES (g.id, g.pregunta_actual, j.perfil_disc_id, j.genero, _respuesta)
  ON CONFLICT (partida_id, pregunta, perfil_disc_id) DO UPDATE SET respuesta = EXCLUDED.respuesta, created_at = now();
END;
$$;

-- «Mi perfil»: mi puntuación en cada partida terminada y si el quiz está publicado (para enseñar el enlace).
CREATE OR REPLACE FUNCTION public.mis_partidas_quiz() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'publicado', public.quiz_publicado(),
    'partidas', CASE WHEN public.sesion_por_enlace_de_correo() THEN coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'id', g.id, 'fecha', g.terminada_at, 'aciertos', j.aciertos, 'intentos', j.intentos, 'ganador', g.ganador
      ) ORDER BY g.terminada_at DESC)
      FROM public.quiz_jugadores j
      JOIN public.perfiles_disc p ON p.id = j.perfil_disc_id AND p.user_id = auth.uid()
      JOIN public.quiz_partidas g ON g.id = j.partida_id AND g.estado = 'terminada'
    ), '[]'::jsonb) ELSE '[]'::jsonb END);
$$;

-- PANEL ----------------------------------------------------------------------------------------------------

-- Lo que ve el equipo: interruptor, fase y personas conectadas por equipo. Sin respuestas.
CREATE OR REPLACE FUNCTION public.quiz_admin() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  g public.quiz_partidas;
  _c jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'solo_equipo' USING ERRCODE = '42501';
  END IF;
  PERFORM public.quiz_cerrar_pregunta(id) FROM public.quiz_partidas WHERE estado = 'jugando';
  SELECT * INTO g FROM public.quiz_partidas WHERE estado <> 'terminada';
  SELECT jsonb_build_object(
    'chicas', count(*) FILTER (WHERE genero = 'chica'),
    'chicos', count(*) FILTER (WHERE genero = 'chico'),
    'otros', count(*) FILTER (WHERE genero NOT IN ('chica', 'chico')))
    INTO _c FROM public.quiz_jugadores WHERE partida_id = g.id AND visto_at > now() - interval '25 seconds';
  RETURN jsonb_build_object(
    'publicado', public.quiz_publicado(),
    'ahora', clock_timestamp(),
    'minimo', public.quiz_minimo_por_equipo(),
    'conectados', _c,
    'fase', CASE WHEN g.id IS NULL OR g.estado = 'sala' THEN 'sala'
                 WHEN jsonb_array_length(g.rondas) >= g.pregunta_actual THEN 'resultado' ELSE 'pregunta' END,
    'numero', coalesce(g.pregunta_actual, 0),
    'total', 10,
    'inicio', CASE WHEN g.estado = 'jugando' THEN g.pregunta_inicio END,
    'fin', CASE WHEN g.estado = 'jugando' THEN g.pregunta_fin END,
    'marcador', jsonb_build_object(
      'chicas', public.quiz_porcentaje(g.aciertos_chicas, g.intentos_chicas),
      'chicos', public.quiz_porcentaje(g.aciertos_chicos, g.intentos_chicos))
  );
END;
$$;

-- Interruptor «PUBLICAR QUIZ» / «OCULTAR QUIZ». Al ocultar, la partida en curso se termina.
CREATE OR REPLACE FUNCTION public.quiz_publicar(_publicado boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'solo_equipo' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.configuracion (clave, valor) VALUES ('quiz_publicado', to_jsonb(coalesce(_publicado, false)))
  ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor;
  IF NOT coalesce(_publicado, false) THEN
    PERFORM public.quiz_finalizar(id) FROM public.quiz_partidas WHERE estado <> 'terminada';
  END IF;
END;
$$;

-- «Empezar partida»: hacen falta al menos 5 personas conectadas por equipo.
CREATE OR REPLACE FUNCTION public.quiz_empezar() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  g public.quiz_partidas;
  _chicas integer;
  _chicos integer;
  _preguntas jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'solo_equipo' USING ERRCODE = '42501';
  END IF;
  IF NOT public.quiz_publicado() THEN
    RAISE EXCEPTION 'quiz_oculto' USING ERRCODE = 'check_violation';
  END IF;
  SELECT * INTO g FROM public.quiz_partidas WHERE estado <> 'terminada' FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'faltan_jugadores' USING ERRCODE = 'check_violation';
  END IF;
  IF g.estado = 'jugando' THEN
    RAISE EXCEPTION 'partida_en_curso' USING ERRCODE = 'check_violation';
  END IF;
  DELETE FROM public.quiz_jugadores WHERE partida_id = g.id AND visto_at <= now() - interval '25 seconds';
  SELECT count(*) FILTER (WHERE genero = 'chica'), count(*) FILTER (WHERE genero = 'chico') INTO _chicas, _chicos
    FROM public.quiz_jugadores WHERE partida_id = g.id;
  IF _chicas < public.quiz_minimo_por_equipo() OR _chicos < public.quiz_minimo_por_equipo() THEN
    RAISE EXCEPTION 'faltan_jugadores' USING ERRCODE = 'check_violation';
  END IF;
  SELECT jsonb_agg(jsonb_build_object('pregunta', pregunta, 'opciones', to_jsonb(opciones)) ORDER BY orden) INTO _preguntas FROM public.quiz_preguntas;
  IF _preguntas IS NULL OR jsonb_array_length(_preguntas) <> 10 THEN
    RAISE EXCEPTION 'faltan_preguntas' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE public.quiz_partidas SET
    estado = 'jugando', preguntas = _preguntas, pregunta_actual = 1, empezada_at = now(),
    pregunta_inicio = now() + interval '4 seconds', pregunta_fin = now() + interval '19 seconds'
  WHERE id = g.id;
END;
$$;

-- «Siguiente pregunta»: solo cuando se ha acabado el tiempo de la actual.
CREATE OR REPLACE FUNCTION public.quiz_siguiente() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  g public.quiz_partidas;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'solo_equipo' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO g FROM public.quiz_partidas WHERE estado = 'jugando' FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'sin_partida' USING ERRCODE = 'check_violation';
  END IF;
  IF now() < g.pregunta_fin THEN
    RAISE EXCEPTION 'pregunta_en_curso' USING ERRCODE = 'check_violation';
  END IF;
  IF g.pregunta_actual >= 10 THEN
    RAISE EXCEPTION 'no_hay_mas_preguntas' USING ERRCODE = 'check_violation';
  END IF;
  PERFORM public.quiz_cerrar_pregunta(g.id);
  UPDATE public.quiz_partidas SET
    pregunta_actual = pregunta_actual + 1,
    pregunta_inicio = now() + interval '4 seconds', pregunta_fin = now() + interval '19 seconds'
  WHERE id = g.id;
END;
$$;

-- «Terminar»: cierra la partida (o vacía la sala si aún no había empezado).
CREATE OR REPLACE FUNCTION public.quiz_terminar() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'solo_equipo' USING ERRCODE = '42501';
  END IF;
  PERFORM public.quiz_finalizar(id) FROM public.quiz_partidas WHERE estado <> 'terminada';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.quiz_publicado() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.quiz_cerrar_pregunta(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.quiz_finalizar(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.quiz_vista(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mi_quiz(boolean) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.quiz_responder(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.mis_partidas_quiz() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.quiz_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.quiz_publicar(boolean) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.quiz_empezar() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.quiz_siguiente() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.quiz_terminar() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.quiz_publicado(), public.quiz_cerrar_pregunta(uuid), public.quiz_finalizar(uuid), public.quiz_vista(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.mi_quiz(boolean) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.quiz_responder(integer), public.mis_partidas_quiz(), public.quiz_admin(), public.quiz_publicar(boolean), public.quiz_empezar(), public.quiz_siguiente(), public.quiz_terminar() TO authenticated, service_role;
