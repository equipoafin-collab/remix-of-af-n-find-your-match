-- PDF del resultado del test DISC, guardado en almacenamiento privado (bucket informes-disc). Solo añadidos.
ALTER TABLE public.disc_results ADD COLUMN IF NOT EXISTS pdf_path text;
COMMENT ON COLUMN public.disc_results.pdf_path IS 'Ruta del PDF del resultado en el bucket privado informes-disc. Solo la escribe la función pdf-disc.';

-- Quien envía el test no puede fijar la ruta: solo el servidor.
CREATE OR REPLACE FUNCTION public.disc_results_sin_pdf_propio()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role' THEN
    NEW.pdf_path := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS disc_results_sin_pdf_propio ON public.disc_results;
CREATE TRIGGER disc_results_sin_pdf_propio
  BEFORE INSERT ON public.disc_results
  FOR EACH ROW EXECUTE FUNCTION public.disc_results_sin_pdf_propio();

-- Solo las administradoras pueden abrir los PDF. Nadie los sube desde la web: lo hace el servidor.
DROP POLICY IF EXISTS "Admin lee informes-disc" ON storage.objects;
CREATE POLICY "Admin lee informes-disc" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'informes-disc' AND (SELECT public.has_role(auth.uid(), 'admin')));