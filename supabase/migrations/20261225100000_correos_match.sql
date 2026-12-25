-- T12.1/T12.3 (parte de los matches) · Registro de los correos enviados por la app: quién, qué tipo, cuándo y cómo acabó.
-- Solo escribe la Edge Function enviar-correos-match (service role); las administradoras lo leen. Nunca guarda el contenido.
CREATE TABLE IF NOT EXISTS public.emails_enviados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  perfil_id uuid NOT NULL REFERENCES public.perfiles(id) ON DELETE CASCADE,
  match_id uuid NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('aviso', 'informe')),
  estado text NOT NULL DEFAULT 'enviando' CHECK (estado IN ('enviando', 'enviado', 'error')),
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  enviado_at timestamptz
);

-- Un solo correo de cada tipo por persona y match, aunque se pulse dos veces a la vez. Los que fallan no cuentan.
CREATE UNIQUE INDEX IF NOT EXISTS emails_enviados_uno_por_persona
  ON public.emails_enviados (match_id, perfil_id, tipo) WHERE estado <> 'error';
CREATE INDEX IF NOT EXISTS emails_enviados_perfil ON public.emails_enviados (perfil_id, created_at DESC);

ALTER TABLE public.emails_enviados ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.emails_enviados FROM anon, authenticated;
GRANT SELECT ON public.emails_enviados TO authenticated;
GRANT ALL ON public.emails_enviados TO service_role;

DROP POLICY IF EXISTS "Admins leen emails enviados" ON public.emails_enviados;
CREATE POLICY "Admins leen emails enviados" ON public.emails_enviados
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
