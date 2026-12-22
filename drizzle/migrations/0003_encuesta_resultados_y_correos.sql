-- Encuesta semanal · Resultados al cierre, historial en «Mi perfil», pista del miércoles y correos (desactivados).
-- Todo el cálculo se hace aquí. Al navegador solo llegan porcentajes de grupos con 30 respuestas o más: nunca recuentos.

-- Mínimo de respuestas de un grupo para enseñar sus porcentajes.
CREATE OR REPLACE FUNCTION public.encuesta_minimo_respuestas()
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public AS $$ SELECT 30 $$;

-- Porcentajes enteros que suman 100 (reparto por mayor resto); NULL si no hay respuestas.
CREATE OR REPLACE FUNCTION public.encuesta_porcentajes(_recuento integer[])
RETURNS integer[]
LANGUAGE sql IMMUTABLE SET search_path = public
AS $$
  SELECT CASE WHEN t.total > 0 THEN (
    SELECT array_agg(q.base + CASE WHEN q.orden <= 100 - q.suma THEN 1 ELSE 0 END ORDER BY q.i)
    FROM (
      SELECT u.i,
             floor(u.n * 100.0 / t.total)::integer AS base,
             row_number() OVER (ORDER BY (u.n * 100.0 / t.total) - floor(u.n * 100.0 / t.total) DESC, u.i) AS orden,
             sum(floor(u.n * 100.0 / t.total)::integer) OVER () AS suma
      FROM unnest(_recuento) WITH ORDINALITY AS u(n, i)
    ) q
  ) END
  FROM (SELECT coalesce(sum(x), 0) AS total FROM unnest(_recuento) AS x) t;
$$;

-- Recuentos de una encuesta. USO INTERNO: ningún cliente puede llamarla.
--   nc/no_: chicas y chicos que han votado · rc/ro: sus respuestas por opción · pc: lo que ellas creen de ellos ·
--   po: lo que ellos creen de ellas · top_c/top_o: opción u opciones más votadas por cada grupo (todas las empatadas) ·
--   ac/ao: chicas y chicos cuya predicción coincide con alguna de las más votadas del otro grupo.
CREATE OR REPLACE FUNCTION public.encuesta_calculo(_encuesta_id uuid)
RETURNS TABLE (nc integer, no_ integer, rc integer[], ro integer[], pc integer[], po integer[], top_c integer[], top_o integer[], ac integer, ao integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  WITH v AS (
    SELECT genero, respuesta, prediccion_chicos, prediccion_chicas FROM public.encuesta_votos WHERE encuesta_id = _encuesta_id
  ), r AS (
    SELECT
      count(*) FILTER (WHERE genero = 'chica')::integer AS nc,
      count(*) FILTER (WHERE genero = 'chico')::integer AS no_,
      ARRAY[count(*) FILTER (WHERE genero = 'chica' AND respuesta = 1), count(*) FILTER (WHERE genero = 'chica' AND respuesta = 2), count(*) FILTER (WHERE genero = 'chica' AND respuesta = 3)]::integer[] AS rc,
      ARRAY[count(*) FILTER (WHERE genero = 'chico' AND respuesta = 1), count(*) FILTER (WHERE genero = 'chico' AND respuesta = 2), count(*) FILTER (WHERE genero = 'chico' AND respuesta = 3)]::integer[] AS ro,
      ARRAY[count(*) FILTER (WHERE genero = 'chica' AND prediccion_chicos = 1), count(*) FILTER (WHERE genero = 'chica' AND prediccion_chicos = 2), count(*) FILTER (WHERE genero = 'chica' AND prediccion_chicos = 3)]::integer[] AS pc,
      ARRAY[count(*) FILTER (WHERE genero = 'chico' AND prediccion_chicas = 1), count(*) FILTER (WHERE genero = 'chico' AND prediccion_chicas = 2), count(*) FILTER (WHERE genero = 'chico' AND prediccion_chicas = 3)]::integer[] AS po
    FROM v
  ), t AS (
    SELECT r.*,
      coalesce((SELECT array_agg(u.i::integer ORDER BY u.i) FROM unnest(r.rc) WITH ORDINALITY AS u(n, i) WHERE u.n > 0 AND u.n = (SELECT max(x) FROM unnest(r.rc) AS x)), '{}') AS top_c,
      coalesce((SELECT array_agg(u.i::integer ORDER BY u.i) FROM unnest(r.ro) WITH ORDINALITY AS u(n, i) WHERE u.n > 0 AND u.n = (SELECT max(x) FROM unnest(r.ro) AS x)), '{}') AS top_o
    FROM r
  )
  SELECT t.nc, t.no_, t.rc, t.ro, t.pc, t.po, t.top_c, t.top_o,
    (SELECT count(*) FROM v WHERE genero = 'chica' AND prediccion_chicos = ANY (t.top_o))::integer,
    (SELECT count(*) FROM v WHERE genero = 'chico' AND prediccion_chicas = ANY (t.top_c))::integer
  FROM t;
$$;

-- Resultado general de una encuesta cerrada (sin datos personales): NULL mientras esté abierta.
-- De un grupo con menos de 30 respuestas no sale ningún porcentaje, y sin los dos grupos completos no hay ganador.
CREATE OR REPLACE FUNCTION public.resultado_encuesta(_encuesta_id uuid)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  c record;
  m integer := public.encuesta_minimo_respuestas();
  ok_c boolean; ok_o boolean;
  pct_c numeric; pct_o numeric;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.encuestas e WHERE e.id = _encuesta_id AND e.cierra_at <= now()) THEN
    RETURN NULL;
  END IF;
  SELECT * INTO c FROM public.encuesta_calculo(_encuesta_id);
  ok_c := c.nc >= m;
  ok_o := c.no_ >= m;
  IF ok_c AND ok_o THEN
    pct_c := round(c.ac * 100.0 / c.nc, 1);
    pct_o := round(c.ao * 100.0 / c.no_, 1);
  END IF;
  RETURN jsonb_build_object(
    'minimo', m,
    'chicas', jsonb_build_object(
      'suficientes', ok_c,
      'porcentajes', CASE WHEN ok_c THEN to_jsonb(public.encuesta_porcentajes(c.rc)) END,
      'mas_votadas', CASE WHEN ok_c THEN to_jsonb(c.top_c) END,
      'creen_del_otro', CASE WHEN ok_c THEN to_jsonb(public.encuesta_porcentajes(c.pc)) END,
      'aciertos_pct', pct_c),
    'chicos', jsonb_build_object(
      'suficientes', ok_o,
      'porcentajes', CASE WHEN ok_o THEN to_jsonb(public.encuesta_porcentajes(c.ro)) END,
      'mas_votadas', CASE WHEN ok_o THEN to_jsonb(c.top_o) END,
      'creen_del_otro', CASE WHEN ok_o THEN to_jsonb(public.encuesta_porcentajes(c.po)) END,
      'aciertos_pct', pct_o),
    'ganador', CASE WHEN NOT (ok_c AND ok_o) THEN NULL::text WHEN pct_c > pct_o THEN 'chicas' WHEN pct_o > pct_c THEN 'chicos' ELSE 'empate' END
  );
END;
$$;

-- El voto de una persona en una encuesta y, ya cerrada, si acertó cada predicción. USO INTERNO.
-- Acierta si su predicción es la opción más votada por ese grupo (cualquiera de las empatadas).
-- Con menos de 30 respuestas en ese grupo todavía no se sabe: queda en NULL.
CREATE OR REPLACE FUNCTION public.encuesta_mi_voto(_encuesta_id uuid, _perfil_disc_id uuid)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v public.encuesta_votos;
  c record;
  m integer := public.encuesta_minimo_respuestas();
  a_chicos boolean; a_chicas boolean;
BEGIN
  SELECT * INTO v FROM public.encuesta_votos WHERE encuesta_id = _encuesta_id AND perfil_disc_id = _perfil_disc_id;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM public.encuestas e WHERE e.id = _encuesta_id AND e.cierra_at <= now()) THEN
    SELECT * INTO c FROM public.encuesta_calculo(_encuesta_id);
    IF v.prediccion_chicos IS NOT NULL AND c.no_ >= m THEN a_chicos := v.prediccion_chicos = ANY (c.top_o); END IF;
    IF v.prediccion_chicas IS NOT NULL AND c.nc >= m THEN a_chicas := v.prediccion_chicas = ANY (c.top_c); END IF;
  END IF;
  RETURN jsonb_build_object(
    'respuesta', v.respuesta, 'prediccion_chicos', v.prediccion_chicos, 'prediccion_chicas', v.prediccion_chicas,
    'acierto_chicos', a_chicos, 'acierto_chicas', a_chicas, 'updated_at', v.updated_at);
END;
$$;

-- /encuesta: igual que antes, pero las cerradas llevan el resultado ya calculado (visible para cualquiera, porque no
-- tiene datos personales) y, para quien votó, su voto y si acertó.
CREATE OR REPLACE FUNCTION public.mi_encuesta()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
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

-- «Mi perfil»: mis encuestas (respuesta, predicción y si acerté), mi racha de semanas seguidas votando y mi «Radar»
-- (porcentaje de predicciones acertadas). Solo para quien ha entrado con el enlace de su correo; NULL si no.
CREATE OR REPLACE FUNCTION public.mi_historial_encuestas()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _p public.perfiles_disc;
  _historial jsonb;
  _racha integer;
  _evaluadas integer;
  _aciertos integer;
BEGIN
  IF _uid IS NULL OR NOT public.sesion_por_enlace_de_correo() THEN
    RETURN NULL;
  END IF;
  SELECT * INTO _p FROM public.perfiles_disc WHERE user_id = _uid;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', e.id, 'semana', e.semana, 'pregunta', e.pregunta, 'opciones', to_jsonb(e.opciones),
    'cierra_at', e.cierra_at, 'cerrada', e.cierra_at <= now(),
    'voto', public.encuesta_mi_voto(e.id, _p.id)
  ) ORDER BY e.abre_at DESC), '[]'::jsonb)
  INTO _historial
  FROM public.encuestas e
  WHERE EXISTS (SELECT 1 FROM public.encuesta_votos v WHERE v.encuesta_id = e.id AND v.perfil_disc_id = _p.id);

  -- Radar: predicciones acertadas sobre las que ya se pueden valorar (quien predice a los dos grupos suma dos).
  SELECT count(*) FILTER (WHERE a.acierto IS NOT NULL), count(*) FILTER (WHERE a.acierto)
  INTO _evaluadas, _aciertos
  FROM jsonb_array_elements(_historial) h,
       LATERAL (VALUES ((h -> 'voto' ->> 'acierto_chicos')::boolean), ((h -> 'voto' ->> 'acierto_chicas')::boolean)) AS a(acierto);

  -- Racha: encuestas seguidas con voto, de la más reciente hacia atrás. La que sigue abierta sin votar aún no la rompe.
  WITH e AS (
    SELECT e.cierra_at > now() AS abierta,
           EXISTS (SELECT 1 FROM public.encuesta_votos v WHERE v.encuesta_id = e.id AND v.perfil_disc_id = _p.id) AS votada,
           e.abre_at
    FROM public.encuestas e WHERE e.abre_at <= now()
  ), c AS (
    SELECT votada, row_number() OVER (ORDER BY abre_at DESC) AS k FROM e WHERE NOT (abierta AND NOT votada)
  )
  SELECT count(*) INTO _racha FROM c WHERE k < coalesce((SELECT min(k) FROM c WHERE NOT votada), 2147483647);

  RETURN jsonb_build_object(
    'racha', _racha,
    'radar', CASE WHEN _evaluadas > 0 THEN jsonb_build_object('aciertos', _aciertos, 'evaluadas', _evaluadas, 'porcentaje', round(_aciertos * 100.0 / _evaluadas)::integer) END,
    'historial', _historial
  );
END;
$$;

-- Pista del miércoles: la escribe y la aprueba el equipo. Tabla aparte porque las preguntas abiertas las lee cualquiera
-- con sesión y la pista en borrador no debe verse.
CREATE TABLE IF NOT EXISTS public.encuesta_pistas (
  encuesta_id uuid PRIMARY KEY REFERENCES public.encuestas(id) ON DELETE CASCADE,
  texto text NOT NULL,
  aprobada_at timestamptz,
  aprobada_por uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.encuesta_pistas TO authenticated;
GRANT ALL ON public.encuesta_pistas TO service_role;
ALTER TABLE public.encuesta_pistas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Equipo lee pistas" ON public.encuesta_pistas;
CREATE POLICY "Equipo lee pistas" ON public.encuesta_pistas
  FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.guardar_pista(_encuesta_id uuid, _texto text, _aprobada boolean)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _t text := btrim(coalesce(_texto, ''));
BEGIN
  IF _uid IS NULL OR NOT public.has_role(_uid, 'admin') THEN
    RAISE EXCEPTION 'solo_admin' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.encuestas WHERE id = _encuesta_id) THEN
    RAISE EXCEPTION 'encuesta_no_encontrada' USING ERRCODE = 'no_data_found';
  END IF;
  IF _t = '' THEN
    DELETE FROM public.encuesta_pistas WHERE encuesta_id = _encuesta_id;
    RETURN;
  END IF;
  IF char_length(_t) > 400 THEN
    RAISE EXCEPTION 'pista_no_valida' USING ERRCODE = 'check_violation';
  END IF;
  INSERT INTO public.encuesta_pistas (encuesta_id, texto, aprobada_at, aprobada_por)
  VALUES (_encuesta_id, _t, CASE WHEN _aprobada THEN now() END, CASE WHEN _aprobada THEN _uid END)
  ON CONFLICT (encuesta_id) DO UPDATE SET
    texto = EXCLUDED.texto, aprobada_at = EXCLUDED.aprobada_at, aprobada_por = EXCLUDED.aprobada_por, updated_at = now();
END;
$$;

-- Panel: además de la participación, la pista y una sugerencia para escribirla que no revela porcentajes:
-- si ya hay suficientes votos en los dos grupos y cuál de los dos está acertando menos.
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
      'abre_at', e.abre_at, 'cierra_at', e.cierra_at,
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
    ) ORDER BY e.semana)
    FROM public.encuestas e
    CROSS JOIN LATERAL public.encuesta_calculo(e.id) c
    LEFT JOIN public.encuesta_pistas p ON p.encuesta_id = e.id
  ), '[]'::jsonb);
END;
$$;

-- Correos de la encuesta. DESACTIVADOS: interruptor general en configuracion, apagado.
INSERT INTO public.configuracion (clave, valor) VALUES ('correos_encuesta_activos', 'false'::jsonb)
ON CONFLICT (clave) DO NOTHING;

-- Enlace de baja en un clic: una llave por perfil, que solo sirve para retirar el permiso de correos.
ALTER TABLE public.perfiles_disc ADD COLUMN IF NOT EXISTS baja_token uuid NOT NULL DEFAULT gen_random_uuid();
CREATE UNIQUE INDEX IF NOT EXISTS perfiles_disc_baja_token_idx ON public.perfiles_disc (baja_token);

CREATE OR REPLACE FUNCTION public.baja_correos(_token uuid)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE public.perfiles_disc
     SET consentimiento_correos = false, consentimiento_correos_retirado_at = now(), updated_at = now()
   WHERE baja_token = _token AND consentimiento_correos;
  RETURN EXISTS (SELECT 1 FROM public.perfiles_disc WHERE baja_token = _token);
END;
$$;

-- Un correo de cada tipo por persona y encuesta, como mucho.
CREATE TABLE IF NOT EXISTS public.encuesta_envios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  encuesta_id uuid NOT NULL REFERENCES public.encuestas(id) ON DELETE CASCADE,
  perfil_disc_id uuid NOT NULL REFERENCES public.perfiles_disc(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('lunes', 'pista', 'resultado')),
  created_at timestamptz NOT NULL DEFAULT now(),
  enviado_at timestamptz,
  error text,
  CONSTRAINT encuesta_envios_sin_duplicados UNIQUE (encuesta_id, tipo, perfil_disc_id)
);
CREATE INDEX IF NOT EXISTS encuesta_envios_perfil_idx ON public.encuesta_envios (perfil_disc_id);
GRANT SELECT ON public.encuesta_envios TO authenticated;
GRANT ALL ON public.encuesta_envios TO service_role;
ALTER TABLE public.encuesta_envios ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Equipo lee envios" ON public.encuesta_envios;
CREATE POLICY "Equipo lee envios" ON public.encuesta_envios
  FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

-- Quién recibiría correos: permiso opcional aceptado, correo verificado y sin petición de borrado.
CREATE OR REPLACE FUNCTION public.encuesta_correos_resumen()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'solo_admin' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'activos', coalesce((SELECT valor = 'true'::jsonb FROM public.configuracion WHERE clave = 'correos_encuesta_activos'), false),
    'destinatarios', (SELECT count(*) FROM public.perfiles_disc
      WHERE consentimiento_correos AND user_id IS NOT NULL AND verificado_at IS NOT NULL AND borrado_solicitado_at IS NULL)
  );
END;
$$;

-- Aparta los correos de un tipo que aún no se han enviado y devuelve a quién mandarlos. Solo la usa el envío
-- automático (nunca un cliente). Con el interruptor apagado no devuelve nada. Llamarla dos veces no repite a nadie.
CREATE OR REPLACE FUNCTION public.reservar_envios_encuesta(_encuesta_id uuid, _tipo text)
RETURNS TABLE (envio_id uuid, email text, nombre text, baja_token uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  e public.encuestas;
BEGIN
  IF NOT coalesce((SELECT valor = 'true'::jsonb FROM public.configuracion WHERE clave = 'correos_encuesta_activos'), false) THEN
    RETURN;
  END IF;
  SELECT * INTO e FROM public.encuestas WHERE id = _encuesta_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;
  IF (_tipo = 'lunes' AND NOT (e.abre_at <= now() AND e.cierra_at > now()))
     OR (_tipo = 'pista' AND NOT (e.abre_at <= now() AND e.cierra_at > now()
         AND EXISTS (SELECT 1 FROM public.encuesta_pistas p WHERE p.encuesta_id = e.id AND p.aprobada_at IS NOT NULL)))
     OR (_tipo = 'resultado' AND NOT (e.cierra_at <= now()))
     OR _tipo NOT IN ('lunes', 'pista', 'resultado') THEN
    RETURN;
  END IF;
  RETURN QUERY
  WITH nuevos AS (
    INSERT INTO public.encuesta_envios (encuesta_id, perfil_disc_id, tipo)
    SELECT e.id, p.id, _tipo FROM public.perfiles_disc p
    WHERE p.consentimiento_correos AND p.user_id IS NOT NULL AND p.verificado_at IS NOT NULL AND p.borrado_solicitado_at IS NULL
    ON CONFLICT ON CONSTRAINT encuesta_envios_sin_duplicados DO NOTHING
    RETURNING id, perfil_disc_id
  )
  SELECT n.id, p.email, p.nombre, p.baja_token FROM nuevos n JOIN public.perfiles_disc p ON p.id = n.perfil_disc_id;
END;
$$;

-- La función anterior de resultados devolvía recuentos: ya no existe.
DROP FUNCTION IF EXISTS public.encuesta_resultados(uuid);

REVOKE EXECUTE ON FUNCTION public.encuesta_minimo_respuestas() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.encuesta_porcentajes(integer[]) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.encuesta_calculo(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.encuesta_mi_voto(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.resultado_encuesta(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.mi_historial_encuestas() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.guardar_pista(uuid, text, boolean) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.baja_correos(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.encuesta_correos_resumen() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.reservar_envios_encuesta(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.encuesta_minimo_respuestas() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.encuesta_porcentajes(integer[]) TO service_role;
GRANT EXECUTE ON FUNCTION public.encuesta_calculo(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.encuesta_mi_voto(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.resultado_encuesta(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.mi_historial_encuestas() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.guardar_pista(uuid, text, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.baja_correos(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.encuesta_correos_resumen() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reservar_envios_encuesta(uuid, text) TO service_role;
