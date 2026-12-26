-- Informe de la cita (tras el feedback) y correos de las sesiones: todo queda en emails_enviados, que alimenta el historial.
ALTER TABLE public.emails_enviados
  ALTER COLUMN match_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS sesion_id uuid REFERENCES public.sesiones(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS fecha_sesion timestamptz,
  ADD COLUMN IF NOT EXISTS cita integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS a_mano boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.emails_enviados.cita IS 'Informe de la cita: de qué cita de la pareja es (1, 2…). 0 en los demás correos.';
COMMENT ON COLUMN public.emails_enviados.fecha_sesion IS 'La fecha de la sesión que se comunicó: si cambia, se avisa otra vez.';
COMMENT ON COLUMN public.emails_enviados.a_mano IS 'Lo mandó la psicóloga por su cuenta y lo apuntó.';

ALTER TABLE public.emails_enviados DROP CONSTRAINT IF EXISTS emails_enviados_tipo_check;
ALTER TABLE public.emails_enviados ADD CONSTRAINT emails_enviados_tipo_check
  CHECK (tipo IN ('aviso', 'informe', 'informe_cita', 'sesion', 'sesion_cambio', 'sesion_cancelada'));
ALTER TABLE public.emails_enviados DROP CONSTRAINT IF EXISTS emails_enviados_de_que;
ALTER TABLE public.emails_enviados ADD CONSTRAINT emails_enviados_de_que CHECK (num_nonnulls(match_id, sesion_id) = 1);

-- El informe de la cita es uno por persona y cita. De una sesión puede haber varios correos (cambios), pero no dos a la vez.
DROP INDEX IF EXISTS public.emails_enviados_uno_por_persona;
CREATE UNIQUE INDEX emails_enviados_uno_por_persona
  ON public.emails_enviados (match_id, perfil_id, tipo, cita) WHERE estado <> 'error' AND match_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS emails_enviados_sesion_en_curso
  ON public.emails_enviados (sesion_id) WHERE estado = 'enviando' AND sesion_id IS NOT NULL;

-- El equipo solo puede apuntar (y deshacer) el informe de la cita que ha mandado a mano.
GRANT INSERT, DELETE ON public.emails_enviados TO authenticated;
DROP POLICY IF EXISTS "Admins apuntan informes a mano" ON public.emails_enviados;
CREATE POLICY "Admins apuntan informes a mano" ON public.emails_enviados FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') AND a_mano AND tipo = 'informe_cita' AND estado = 'enviado');
DROP POLICY IF EXISTS "Admins deshacen informes a mano" ON public.emails_enviados;
CREATE POLICY "Admins deshacen informes a mano" ON public.emails_enviados FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') AND a_mano AND tipo = 'informe_cita');

-- Al archivar una cita, cuándo se llamó a cada uno se guarda con ella; la siguiente empieza sin llamar.
CREATE OR REPLACE FUNCTION public.matches_reiniciar_llamadas()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  _ultima text := (jsonb_array_length(NEW.citas_anteriores) - 1)::text;
BEGIN
  NEW.citas_anteriores := jsonb_set(NEW.citas_anteriores, ARRAY[_ultima],
    (NEW.citas_anteriores -> _ultima::integer) || jsonb_build_object('llamado_a_at', OLD.llamado_a_at, 'llamado_b_at', OLD.llamado_b_at));
  NEW.llamado_a_at := NULL;
  NEW.llamado_b_at := NULL;
  RETURN NEW;
END;
$$;
