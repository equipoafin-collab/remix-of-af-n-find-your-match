-- PENDIENTE · Aplicar SOLO después de publicar la web (la versión publicada antigua depende de estas dos aperturas).
-- No está en supabase/migrations a propósito: al aplicarlo, cópialo a un fichero nuevo de migración.

-- 1) Fotos del cuestionario: la versión nueva sube con un permiso de un solo uso (pago-web, acción "foto"),
--    así que ya nadie necesita subir sin identificarse.
DROP POLICY IF EXISTS "Subida anonima fotos-perfil" ON storage.objects;

-- 2) Test DISC: fecha de nacimiento y género vuelven a ser obligatorios para todos los envíos
--    (se quita el bloque «TRANSITORIO» de disc_results_validar).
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
  IF coalesce(trim(NEW.consentimiento_version), '') = '' THEN
    RAISE EXCEPTION 'consentimiento_obligatorio' USING ERRCODE = 'check_violation';
  END IF;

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
