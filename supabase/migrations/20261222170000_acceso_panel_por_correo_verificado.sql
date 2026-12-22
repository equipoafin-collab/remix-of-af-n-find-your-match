-- Acceso al panel para un correo concreto, activado solo cuando su dueña demuestra que el buzón es suyo.
-- La lista guarda correos a los que el equipo ha decidido dar acceso y que aún no lo han activado. El rol se
-- concede en el único momento en que Auth marca el correo como verificado (alguien abrió el enlace enviado a
-- ese buzón); una cuenta creada ya verificada por otra vía no lo recibe. La fila se gasta al concederlo.

CREATE TABLE IF NOT EXISTS public.accesos_panel_pendientes (
  email text PRIMARY KEY CHECK (email = lower(btrim(email))),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.accesos_panel_pendientes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.accesos_panel_pendientes FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.accesos_panel_pendientes TO authenticated;
GRANT ALL ON public.accesos_panel_pendientes TO service_role;

DROP POLICY IF EXISTS "Solo el equipo ve los accesos pendientes" ON public.accesos_panel_pendientes;
CREATE POLICY "Solo el equipo ve los accesos pendientes" ON public.accesos_panel_pendientes
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.accesos_panel_pendientes (email) VALUES ('equipo.afin@gmail.com') ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.activar_acceso_panel()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email IS NULL OR NEW.email_confirmed_at IS NULL THEN
    RETURN NEW;
  END IF;
  DELETE FROM public.accesos_panel_pendientes WHERE email = lower(NEW.email);
  IF FOUND THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
      ON CONFLICT (user_id, role) DO NOTHING;
    INSERT INTO public.auditoria (user_id, accion, entidad, entidad_id)
      VALUES (NEW.id, 'acceso_panel_verificado', 'user_roles', NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.activar_acceso_panel() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS activar_acceso_panel_al_verificar ON auth.users;
CREATE TRIGGER activar_acceso_panel_al_verificar
  AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW
  WHEN (OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL)
  EXECUTE FUNCTION public.activar_acceso_panel();
