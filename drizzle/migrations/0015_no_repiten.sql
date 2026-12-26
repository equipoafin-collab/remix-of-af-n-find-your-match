-- Si tras la cita los dos han respondido y alguno no quiere repetir, la pareja se cierra y no se vuelve a proponer nunca.

-- 1. El match se cierra solo, lo diga el cliente en su área o lo apunte la psicóloga, y no se puede reabrir mientras
--    conste ese «no». Si la respuesta se apuntó mal, corregirla lo reabre (salvo que alguno esté de baja).
CREATE OR REPLACE FUNCTION public.matches_no_repiten()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF (NEW.quiere_repetir_a AND NEW.quiere_repetir_b) IS FALSE
     AND NEW.quiere_repetir_a IS NOT NULL AND NEW.quiere_repetir_b IS NOT NULL THEN
    IF NEW.estado NOT IN ('cerrado', 'continuan') THEN
      NEW.estado := 'cerrado';
      -- matches_tareas solo salta si el UPDATE nombra estado: aquí puede no hacerlo.
      UPDATE public.tareas SET estado = 'cancelada' WHERE match_id = NEW.id AND estado = 'pendiente' AND origen = 'auto';
    END IF;
  ELSIF OLD.estado = 'cerrado' AND NEW.estado = 'cerrado'
     AND OLD.quiere_repetir_a IS NOT NULL AND OLD.quiere_repetir_b IS NOT NULL AND NOT (OLD.quiere_repetir_a AND OLD.quiere_repetir_b)
     AND NOT EXISTS (SELECT 1 FROM public.perfiles WHERE id IN (NEW.perfil_a, NEW.perfil_b) AND estado_cliente = 'baja') THEN
    NEW.estado := 'cita_realizada';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS matches_no_repiten ON public.matches;
CREATE TRIGGER matches_no_repiten
BEFORE UPDATE OF estado, quiere_repetir_a, quiere_repetir_b ON public.matches
FOR EACH ROW EXECUTE FUNCTION public.matches_no_repiten();

-- 2. Una pareja que ya tiene match (abierto o cerrado) no vuelve a salir como sugerencia, venga de donde venga.
--    Se salta la fila en vez de dar error, para no parar el cálculo de los demás.
CREATE OR REPLACE FUNCTION public.match_sugerencias_sin_repetidas()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.matches m
    WHERE LEAST(m.perfil_a, m.perfil_b) = LEAST(NEW.perfil_id, NEW.candidato_id)
      AND GREATEST(m.perfil_a, m.perfil_b) = GREATEST(NEW.perfil_id, NEW.candidato_id)
  ) THEN
    RETURN NULL;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.match_sugerencias_sin_repetidas() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS match_sugerencias_sin_repetidas ON public.match_sugerencias;
CREATE TRIGGER match_sugerencias_sin_repetidas
BEFORE INSERT OR UPDATE ON public.match_sugerencias
FOR EACH ROW WHEN (NEW.estado = 'pendiente') EXECUTE FUNCTION public.match_sugerencias_sin_repetidas();

-- 3. Tampoco en las rondas de propuestas que ve el cliente en su área.
CREATE OR REPLACE FUNCTION public.propuestas_rondas_sin_repetidas()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.matches m
    WHERE (m.perfil_a = NEW.perfil_id AND m.perfil_b = ANY (NEW.candidatos))
       OR (m.perfil_b = NEW.perfil_id AND m.perfil_a = ANY (NEW.candidatos))
  ) THEN
    RAISE EXCEPTION 'Con una de esas personas ya hubo un match: elige a otra' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS propuestas_rondas_sin_repetidas ON public.propuestas_rondas;
CREATE TRIGGER propuestas_rondas_sin_repetidas
BEFORE INSERT ON public.propuestas_rondas
FOR EACH ROW EXECUTE FUNCTION public.propuestas_rondas_sin_repetidas();

-- 4. Lo que ya hay: se cierran las parejas en las que alguno dijo que no, y caducan las sugerencias de quien ya tiene match.
UPDATE public.matches SET estado = 'cerrado'
WHERE quiere_repetir_a IS NOT NULL AND quiere_repetir_b IS NOT NULL AND NOT (quiere_repetir_a AND quiere_repetir_b)
  AND estado IN ('cita_agendada', 'cita_realizada', 'feedback_registrado');

UPDATE public.match_sugerencias s SET estado = 'caducada'
WHERE s.estado = 'pendiente' AND EXISTS (
  SELECT 1 FROM public.matches m
  WHERE LEAST(m.perfil_a, m.perfil_b) = LEAST(s.perfil_id, s.candidato_id)
    AND GREATEST(m.perfil_a, m.perfil_b) = GREATEST(s.perfil_id, s.candidato_id)
);
