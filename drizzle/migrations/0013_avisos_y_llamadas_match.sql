-- Cuándo se ha avisado a cada persona de su match (correo o WhatsApp). Lo apunta la psicóloga: la app aún no envía emails (Fase 12).
-- Sin políticas nuevas: matches ya es solo admin, y mis_matches() no devuelve estas columnas.
ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS avisado_a_at timestamptz,
  ADD COLUMN IF NOT EXISTS avisado_b_at timestamptz;

COMMENT ON COLUMN public.matches.avisado_a_at IS 'Cuándo la psicóloga avisó a perfil_a de este match. NULL = sin avisar.';
COMMENT ON COLUMN public.matches.avisado_b_at IS 'Cuándo la psicóloga avisó a perfil_b de este match. NULL = sin avisar.';

-- Después de cada cita se llama a los dos para preguntarles si repetirían: cuándo se llamó a cada uno.
ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS llamado_a_at timestamptz,
  ADD COLUMN IF NOT EXISTS llamado_b_at timestamptz;

COMMENT ON COLUMN public.matches.llamado_a_at IS 'Cuándo se llamó a perfil_a tras la cita actual. NULL = sin llamar.';
COMMENT ON COLUMN public.matches.llamado_b_at IS 'Cuándo se llamó a perfil_b tras la cita actual. NULL = sin llamar.';

-- Al archivar una cita (aceptar_repetir_cita), las llamadas eran de esa cita: la siguiente empieza sin llamar.
CREATE OR REPLACE FUNCTION public.matches_reiniciar_llamadas()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.llamado_a_at := NULL;
  NEW.llamado_b_at := NULL;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS matches_reiniciar_llamadas ON public.matches;
CREATE TRIGGER matches_reiniciar_llamadas
BEFORE UPDATE OF citas_anteriores ON public.matches
FOR EACH ROW WHEN (jsonb_array_length(NEW.citas_anteriores) > jsonb_array_length(OLD.citas_anteriores))
EXECUTE FUNCTION public.matches_reiniciar_llamadas();
