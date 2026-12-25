-- Resumen de todas las sesiones de una persona, hecho con IA a partir de sus notas y resúmenes. Datos de salud: como en
-- leer_sesiones (T14.3), el texto solo se lee con una función que deja la lectura en auditoria.
CREATE TABLE IF NOT EXISTS public.resumenes_generales (
  perfil_id uuid PRIMARY KEY REFERENCES public.perfiles(id) ON DELETE CASCADE,
  resumen jsonb NOT NULL CHECK (jsonb_typeof(resumen) = 'object'),
  huella text NOT NULL,
  revisado boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON COLUMN public.resumenes_generales.huella IS 'De qué notas y resúmenes salió: si ya no coincide con las sesiones, el resumen está desactualizado.';

ALTER TABLE public.resumenes_generales ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.resumenes_generales FROM anon, authenticated;
GRANT SELECT (perfil_id, revisado, updated_at), UPDATE (resumen, revisado, updated_at) ON public.resumenes_generales TO authenticated;
GRANT ALL ON public.resumenes_generales TO service_role;

DROP POLICY IF EXISTS "Admins ven resúmenes generales" ON public.resumenes_generales;
CREATE POLICY "Admins ven resúmenes generales" ON public.resumenes_generales
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins corrigen resúmenes generales" ON public.resumenes_generales;
CREATE POLICY "Admins corrigen resúmenes generales" ON public.resumenes_generales
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.leer_resumen_general(_perfil_id uuid)
RETURNS SETOF public.resumenes_generales
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Solo una administradora puede leer sesiones' USING ERRCODE = '42501';
  END IF;
  PERFORM public.anotar_lectura('leer_sesiones', ARRAY[_perfil_id]);
  RETURN QUERY SELECT * FROM public.resumenes_generales WHERE perfil_id = _perfil_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.leer_resumen_general(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.leer_resumen_general(uuid) TO authenticated;
