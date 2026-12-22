-- Test DISC: edad mínima validada en servidor, género, permisos separados y perfil propio de quien hace el test.
-- No modifica los tests ya guardados: solo añade columnas (vacías en las filas antiguas).

-- 1) Nuevos datos del test ------------------------------------------------------------------------------------------
ALTER TABLE public.disc_results
  ADD COLUMN IF NOT EXISTS fecha_nacimiento date,
  ADD COLUMN IF NOT EXISTS genero text,
  ADD COLUMN IF NOT EXISTS consentimiento_correos boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS consentimiento_correos_version text,
  ADD COLUMN IF NOT EXISTS consentimiento_correos_at timestamptz;

-- Validación en servidor de lo que envía el público (el equipo y las tareas internas no pasan por aquí).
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

DROP TRIGGER IF EXISTS disc_results_a_validar ON public.disc_results;
CREATE TRIGGER disc_results_a_validar
BEFORE INSERT ON public.disc_results
FOR EACH ROW EXECUTE FUNCTION public.disc_results_validar();

-- 2) Perfil de quien hace el test, uno por correo ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.perfiles_disc (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  user_id uuid,
  nombre text,
  fecha_nacimiento date,
  genero text,
  disc_result_id uuid REFERENCES public.disc_results(id) ON DELETE SET NULL,
  consentimiento_datos_version text,
  consentimiento_datos_at timestamptz,
  consentimiento_correos boolean NOT NULL DEFAULT false,
  consentimiento_correos_version text,
  consentimiento_correos_at timestamptz,
  consentimiento_correos_retirado_at timestamptz,
  verificado_at timestamptz,
  borrado_solicitado_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS perfiles_disc_email_key ON public.perfiles_disc (email);
CREATE UNIQUE INDEX IF NOT EXISTS perfiles_disc_user_id_key ON public.perfiles_disc (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS perfiles_disc_disc_result_id_idx ON public.perfiles_disc (disc_result_id);
CREATE INDEX IF NOT EXISTS disc_results_email_lower_idx ON public.disc_results (lower(trim(email)), created_at DESC);

GRANT SELECT ON public.perfiles_disc TO authenticated;
GRANT ALL ON public.perfiles_disc TO service_role;

ALTER TABLE public.perfiles_disc ENABLE ROW LEVEL SECURITY;

-- Cada persona ve solo su perfil; el equipo los ve todos. Nadie escribe directamente: solo con las funciones de abajo.
DROP POLICY IF EXISTS "Cada persona ve su perfil DISC" ON public.perfiles_disc;
CREATE POLICY "Cada persona ve su perfil DISC" ON public.perfiles_disc
FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));

-- Y su resultado vinculado (la regla del equipo sobre disc_results queda como estaba).
DROP POLICY IF EXISTS "Cada persona ve su resultado DISC" ON public.disc_results;
CREATE POLICY "Cada persona ve su resultado DISC" ON public.disc_results
FOR SELECT TO authenticated
USING (id IN (SELECT p.disc_result_id FROM public.perfiles_disc p WHERE p.user_id = (SELECT auth.uid())));

-- 3) Al guardar un test: se crea el perfil si ese correo aún no tiene. Si ya tiene, no se toca nada hasta que su
--    dueña o dueño entre con el enlace enviado a su correo (mi_perfil_disc).
CREATE OR REPLACE FUNCTION public.perfiles_disc_desde_test()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.fecha_nacimiento IS NULL OR coalesce(trim(NEW.email), '') = '' THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.perfiles_disc (
    email, nombre, fecha_nacimiento, genero, disc_result_id,
    consentimiento_datos_version, consentimiento_datos_at,
    consentimiento_correos, consentimiento_correos_version, consentimiento_correos_at
  ) VALUES (
    lower(trim(NEW.email)), NEW.name, NEW.fecha_nacimiento, NEW.genero, NEW.id,
    NEW.consentimiento_version, NEW.consentimiento_at,
    NEW.consentimiento_correos, NEW.consentimiento_correos_version, NEW.consentimiento_correos_at
  )
  ON CONFLICT (email) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.perfiles_disc_desde_test() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS disc_results_perfil_propio ON public.disc_results;
CREATE TRIGGER disc_results_perfil_propio
AFTER INSERT ON public.disc_results
FOR EACH ROW EXECUTE FUNCTION public.perfiles_disc_desde_test();

-- 4) «Mi perfil»: solo con sesión abierta desde un enlace enviado al correo -------------------------------------------
CREATE OR REPLACE FUNCTION public.sesion_por_enlace_de_correo()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) AS a
    WHERE a ->> 'method' IN ('otp', 'magiclink', 'email/signup', 'invite', 'recovery')
  );
$$;
REVOKE EXECUTE ON FUNCTION public.sesion_por_enlace_de_correo() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sesion_por_enlace_de_correo() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.mi_perfil_disc()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _email text;
  _p public.perfiles_disc;
  _r public.disc_results;
  _vinculado_at timestamptz;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'no_autenticado' USING ERRCODE = '42501';
  END IF;
  -- El correo solo cuenta como verificado si se ha entrado con el enlace enviado a ese correo.
  IF NOT public.sesion_por_enlace_de_correo() THEN
    RETURN jsonb_build_object('estado', 'necesita_enlace');
  END IF;

  SELECT lower(trim(u.email)) INTO _email FROM auth.users u WHERE u.id = _uid AND u.email_confirmed_at IS NOT NULL;
  IF _email IS NULL THEN
    RETURN jsonb_build_object('estado', 'necesita_enlace');
  END IF;

  SELECT * INTO _p FROM public.perfiles_disc WHERE user_id = _uid;
  IF NOT FOUND THEN
    UPDATE public.perfiles_disc
       SET user_id = _uid, verificado_at = now(), updated_at = now()
     WHERE email = _email AND user_id IS NULL
    RETURNING * INTO _p;
  END IF;
  IF _p.id IS NULL THEN
    RETURN jsonb_build_object('estado', 'sin_test');
  END IF;

  -- Ya verificado: se aplica el último test hecho con este correo, si es posterior al que tenía.
  SELECT * INTO _r FROM public.disc_results
   WHERE lower(trim(email)) = _p.email AND fecha_nacimiento IS NOT NULL
   ORDER BY created_at DESC LIMIT 1;
  IF FOUND AND _r.id IS DISTINCT FROM _p.disc_result_id THEN
    SELECT created_at INTO _vinculado_at FROM public.disc_results WHERE id = _p.disc_result_id;
    IF _vinculado_at IS NULL OR _r.created_at > _vinculado_at THEN
      UPDATE public.perfiles_disc SET
        disc_result_id = _r.id,
        nombre = _r.name,
        fecha_nacimiento = _r.fecha_nacimiento,
        genero = _r.genero,
        consentimiento_datos_version = _r.consentimiento_version,
        consentimiento_datos_at = _r.consentimiento_at,
        consentimiento_correos = CASE WHEN _r.consentimiento_correos
          AND (consentimiento_correos_retirado_at IS NULL OR _r.created_at > consentimiento_correos_retirado_at)
          THEN true ELSE consentimiento_correos END,
        consentimiento_correos_version = CASE WHEN _r.consentimiento_correos
          AND (consentimiento_correos_retirado_at IS NULL OR _r.created_at > consentimiento_correos_retirado_at)
          THEN _r.consentimiento_correos_version ELSE consentimiento_correos_version END,
        consentimiento_correos_at = CASE WHEN _r.consentimiento_correos
          AND (consentimiento_correos_retirado_at IS NULL OR _r.created_at > consentimiento_correos_retirado_at)
          THEN _r.consentimiento_correos_at ELSE consentimiento_correos_at END,
        consentimiento_correos_retirado_at = CASE WHEN _r.consentimiento_correos
          AND (consentimiento_correos_retirado_at IS NULL OR _r.created_at > consentimiento_correos_retirado_at)
          THEN NULL ELSE consentimiento_correos_retirado_at END,
        updated_at = now()
      WHERE id = _p.id
      RETURNING * INTO _p;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'estado', 'ok',
    'perfil', jsonb_build_object(
      'nombre', _p.nombre,
      'email', _p.email,
      'fecha_nacimiento', _p.fecha_nacimiento,
      'genero', _p.genero,
      'consentimiento_datos_at', _p.consentimiento_datos_at,
      'consentimiento_datos_version', _p.consentimiento_datos_version,
      'consentimiento_correos', _p.consentimiento_correos,
      'consentimiento_correos_at', _p.consentimiento_correos_at,
      'consentimiento_correos_version', _p.consentimiento_correos_version,
      'consentimiento_correos_retirado_at', _p.consentimiento_correos_retirado_at,
      'borrado_solicitado_at', _p.borrado_solicitado_at
    ),
    'resultado', (
      SELECT jsonb_build_object(
        'created_at', d.created_at,
        'primary_style', d.primary_style, 'secondary_style', d.secondary_style,
        'percent_d', d.percent_d, 'percent_i', d.percent_i, 'percent_s', d.percent_s, 'percent_c', d.percent_c
      )
      FROM public.disc_results d WHERE d.id = _p.disc_result_id
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.retirar_permiso_correos()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _n integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.sesion_por_enlace_de_correo() THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = '42501';
  END IF;
  UPDATE public.perfiles_disc
     SET consentimiento_correos = false, consentimiento_correos_retirado_at = now(), updated_at = now()
   WHERE user_id = auth.uid() AND consentimiento_correos;
  GET DIAGNOSTICS _n = ROW_COUNT;
  RETURN _n > 0;
END;
$$;

CREATE OR REPLACE FUNCTION public.solicitar_borrado_datos()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _n integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.sesion_por_enlace_de_correo() THEN
    RAISE EXCEPTION 'no_autorizado' USING ERRCODE = '42501';
  END IF;
  -- Quien pide el borrado tampoco quiere correos.
  UPDATE public.perfiles_disc
     SET borrado_solicitado_at = now(),
         consentimiento_correos_retirado_at = CASE WHEN consentimiento_correos THEN now() ELSE consentimiento_correos_retirado_at END,
         consentimiento_correos = false,
         updated_at = now()
   WHERE user_id = auth.uid() AND borrado_solicitado_at IS NULL;
  GET DIAGNOSTICS _n = ROW_COUNT;
  RETURN _n > 0;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.mi_perfil_disc(), public.retirar_permiso_correos(), public.solicitar_borrado_datos() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mi_perfil_disc(), public.retirar_permiso_correos(), public.solicitar_borrado_datos() TO authenticated, service_role;
