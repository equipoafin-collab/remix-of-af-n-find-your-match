ALTER TABLE public.perfiles_disc ADD COLUMN IF NOT EXISTS resultados_correo_retirado_at timestamptz;

ALTER TABLE public.encuesta_envios DROP CONSTRAINT IF EXISTS encuesta_envios_tipo_check;
ALTER TABLE public.encuesta_envios ADD CONSTRAINT encuesta_envios_tipo_check CHECK (tipo = ANY (ARRAY['lunes'::text, 'pista'::text, 'resultado'::text, 'mi_resultado'::text]));

INSERT INTO public.configuracion (clave, valor) VALUES ('correos_resultado_juego_activos', 'false'::jsonb) ON CONFLICT (clave) DO NOTHING;

-- ¿Está encendido el envío del resultado? Lo lee el formulario del juego para decir (o no) que llegará un correo.
CREATE OR REPLACE FUNCTION public.juego_resultado_por_correo()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT coalesce((SELECT valor = 'true'::jsonb FROM public.configuracion WHERE clave = 'correos_resultado_juego_activos'), false);
$f$;
REVOKE ALL ON FUNCTION public.juego_resultado_por_correo() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.juego_resultado_por_correo() TO anon, authenticated, service_role;

-- Baja de los correos de resultado con la llave que lleva cada correo. No dice nada de la persona.
CREATE OR REPLACE FUNCTION public.baja_resultados(_token uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
  UPDATE public.perfiles_disc
     SET resultados_correo_retirado_at = now(), updated_at = now()
   WHERE baja_token = _token AND resultados_correo_retirado_at IS NULL;
  RETURN EXISTS (SELECT 1 FROM public.perfiles_disc WHERE baja_token = _token);
END;
$f$;
REVOKE ALL ON FUNCTION public.baja_resultados(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.baja_resultados(uuid) TO anon, authenticated, service_role;

-- Aparta, una sola vez por persona y pregunta, el correo de resultado de quienes votaron en una pregunta cerrada
-- (hasta 7 días después del cierre, es decir, como mucho una pregunta pendiente por persona). Solo el envío.
CREATE OR REPLACE FUNCTION public.reservar_resultados_juego(_encuesta_id uuid)
RETURNS TABLE(envio_id uuid, email text, nombre text, baja_token uuid, voto jsonb)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
  IF NOT public.juego_resultado_por_correo() THEN
    RETURN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.encuestas e WHERE e.id = _encuesta_id AND e.cierra_at <= now() AND e.cierra_at > now() - interval '7 days') THEN
    RETURN;
  END IF;
  RETURN QUERY
  WITH nuevos AS (
    INSERT INTO public.encuesta_envios (encuesta_id, perfil_disc_id, tipo)
    SELECT _encuesta_id, p.id, 'mi_resultado' FROM public.perfiles_disc p
    WHERE p.borrado_solicitado_at IS NULL AND p.resultados_correo_retirado_at IS NULL
      AND EXISTS (SELECT 1 FROM public.encuesta_votos v WHERE v.encuesta_id = _encuesta_id AND v.perfil_disc_id = p.id)
      AND NOT EXISTS (SELECT 1 FROM public.encuesta_envios x WHERE x.encuesta_id = _encuesta_id AND x.perfil_disc_id = p.id AND x.tipo = 'resultado')
    ON CONFLICT ON CONSTRAINT encuesta_envios_sin_duplicados DO NOTHING
    RETURNING id, perfil_disc_id
  )
  SELECT n.id, p.email, p.nombre, p.baja_token,
         public.encuesta_mi_voto(_encuesta_id, p.id) || jsonb_build_object('genero', v.genero)
  FROM nuevos n
  JOIN public.perfiles_disc p ON p.id = n.perfil_disc_id
  JOIN public.encuesta_votos v ON v.encuesta_id = _encuesta_id AND v.perfil_disc_id = p.id;
END;
$f$;
REVOKE ALL ON FUNCTION public.reservar_resultados_juego(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reservar_resultados_juego(uuid) TO service_role;

-- El resultado general no se envía a quien ya tiene su resultado personal de esa pregunta.
CREATE OR REPLACE FUNCTION public.reservar_envios_encuesta(_encuesta_id uuid, _tipo text)
 RETURNS TABLE(envio_id uuid, email text, nombre text, baja_token uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
      AND NOT (_tipo = 'resultado' AND EXISTS (SELECT 1 FROM public.encuesta_envios x WHERE x.encuesta_id = e.id AND x.perfil_disc_id = p.id AND x.tipo = 'mi_resultado'))
    ON CONFLICT ON CONSTRAINT encuesta_envios_sin_duplicados DO NOTHING
    RETURNING id, perfil_disc_id
  )
  SELECT n.id, p.email, p.nombre, p.baja_token FROM nuevos n JOIN public.perfiles_disc p ON p.id = n.perfil_disc_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.encuesta_correos_resumen()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'solo_admin' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'activos', coalesce((SELECT valor = 'true'::jsonb FROM public.configuracion WHERE clave = 'correos_encuesta_activos'), false),
    'destinatarios', (SELECT count(*) FROM public.perfiles_disc
      WHERE consentimiento_correos AND user_id IS NOT NULL AND verificado_at IS NOT NULL AND borrado_solicitado_at IS NULL),
    'resultados_activos', public.juego_resultado_por_correo(),
    'esperando_resultado', (SELECT count(DISTINCT v.perfil_disc_id)
      FROM public.encuesta_votos v
      JOIN public.encuestas e ON e.id = v.encuesta_id
      JOIN public.perfiles_disc p ON p.id = v.perfil_disc_id
      WHERE e.cierra_at > now() - interval '7 days' AND p.borrado_solicitado_at IS NULL AND p.resultados_correo_retirado_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM public.encuesta_envios x WHERE x.encuesta_id = e.id AND x.perfil_disc_id = p.id AND x.tipo IN ('resultado', 'mi_resultado')))
  );
END;
$function$;