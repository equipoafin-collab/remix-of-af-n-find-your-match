-- Seguridad · Avisos «cualquiera puede añadir registros a disc_results» y «cualquiera puede añadir archivos a fotos-perfil».
-- La base de datos la comparte la web publicada, que es más antigua: nada de lo que hay aquí rompe lo que ella envía.

-- 1) disc_results: el test es un formulario público, pero la regla ya no acepta cualquier cosa: comprueba el contenido.
--    Vale tanto para lo que envía la web publicada como para la versión nueva.
DROP POLICY IF EXISTS "Anyone can submit disc results" ON public.disc_results;
DROP POLICY IF EXISTS "Envio del test DISC con datos validos" ON public.disc_results;
CREATE POLICY "Envio del test DISC con datos validos" ON public.disc_results
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    char_length(btrim(name)) BETWEEN 1 AND 200
    AND char_length(email) <= 255
    AND email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
    AND (telefono IS NULL OR char_length(telefono) <= 40)
    AND coalesce(btrim(consentimiento_version), '') <> ''
    AND primary_style IN ('D', 'I', 'S', 'C')
    AND secondary_style IN ('D', 'I', 'S', 'C')
    AND score_d BETWEEN 0 AND 100 AND score_i BETWEEN 0 AND 100
    AND score_s BETWEEN 0 AND 100 AND score_c BETWEEN 0 AND 100
    AND percent_d BETWEEN 0 AND 100 AND percent_i BETWEEN 0 AND 100
    AND percent_s BETWEEN 0 AND 100 AND percent_c BETWEEN 0 AND 100
  );

-- 2) La validación de edad añadida el 22/12 rechazaba el test de la web publicada, que todavía no envía la fecha de
--    nacimiento. Hasta que se publique la versión nueva se acepta también ese envío antiguo (sin fecha ni género): se
--    guarda como antes, sin permiso de correos y sin crear perfil. Quien envía fecha o género pasa la validación completa.
--    Para cerrarlo después de publicar: docs/pendiente/cerrar_tras_publicar.sql
CREATE OR REPLACE FUNCTION public.disc_results_validar()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  _hoy date := (now() AT TIME ZONE 'Europe/Madrid')::date;
BEGIN
  IF coalesce(auth.role(), '') = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF auth.uid() IS NOT NULL THEN
    IF public.has_role(auth.uid(), 'admin') THEN
      RETURN NEW;
    END IF;
  END IF;

  IF coalesce(trim(NEW.consentimiento_version), '') = '' THEN
    RAISE EXCEPTION 'consentimiento_obligatorio' USING ERRCODE = 'check_violation';
  END IF;

  -- TRANSITORIO: envío de la web publicada antigua.
  IF NEW.fecha_nacimiento IS NULL AND NEW.genero IS NULL THEN
    NEW.created_at := now();
    NEW.consentimiento_at := now();
    NEW.consentimiento_correos := false;
    NEW.consentimiento_correos_version := NULL;
    NEW.consentimiento_correos_at := NULL;
    RETURN NEW;
  END IF;

  IF NEW.fecha_nacimiento IS NULL THEN
    RAISE EXCEPTION 'fecha_nacimiento_obligatoria' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.fecha_nacimiento > (_hoy - interval '18 years')::date THEN
    RAISE EXCEPTION 'menor_de_edad' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.fecha_nacimiento < (_hoy - interval '120 years')::date THEN
    RAISE EXCEPTION 'fecha_nacimiento_no_valida' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.genero IS NULL OR NEW.genero NOT IN ('chica', 'chico', 'no_binario', 'otro') THEN
    RAISE EXCEPTION 'genero_no_valido' USING ERRCODE = 'check_violation';
  END IF;

  -- Las fechas de cada permiso las pone el servidor, por separado.
  NEW.created_at := now();
  NEW.consentimiento_at := now();
  IF NEW.consentimiento_correos THEN
    NEW.consentimiento_correos_version := coalesce(nullif(trim(NEW.consentimiento_correos_version), ''), NEW.consentimiento_version);
    NEW.consentimiento_correos_at := now();
  ELSE
    NEW.consentimiento_correos_version := NULL;
    NEW.consentimiento_correos_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

-- 3) fotos-perfil: la web publicada sube la foto del cuestionario sin sesión, a perfiles/<uuid>.<ext>. Cerrar esa regla
--    rompería su subida, así que de momento solo se estrecha a ese formato exacto (antes valía cualquier nombre y
--    cualquier subcarpeta dentro de perfiles/). La versión nueva ya sube con un permiso de un solo uso que da pago-web
--    tras comprobar el pago; al publicarla, esta regla se elimina con docs/pendiente/cerrar_tras_publicar.sql
DROP POLICY IF EXISTS "Subida anonima fotos-perfil" ON storage.objects;
CREATE POLICY "Subida anonima fotos-perfil" ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    bucket_id = 'fotos-perfil'
    AND name ~ '^perfiles/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[^/]{1,40}$'
  );
