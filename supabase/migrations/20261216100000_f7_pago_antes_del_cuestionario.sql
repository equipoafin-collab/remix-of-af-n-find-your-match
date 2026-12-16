-- F7.1 (PLAN_FLUJO_CLIENTE) · El cliente elige plan y paga en la web ANTES de rellenar el cuestionario.
-- El pago nace sin ficha (Edge Function pago-web) y reserva el id que tendrá: perfil_previsto. Solo lo recibe quien paga,
-- en la vuelta de Stripe (/perfil?pago=<id>); al enviar el cuestionario la ficha nace con ese id, el pago se une a ella y
-- el plan se activa. Los pagos de la ficha (T11) y los manuales siguen igual.

ALTER TABLE public.pagos ADD COLUMN IF NOT EXISTS perfil_previsto uuid UNIQUE;
COMMENT ON COLUMN public.pagos.perfil_previsto IS 'F7.1: id que tendrá la ficha cuando quien pagó en la web envíe el cuestionario. Es la llave de /perfil?pago=…';

-- Un pago puede estar sin ficha si se suprimió (T9.3) o si se espera su cuestionario.
ALTER TABLE public.pagos DROP CONSTRAINT IF EXISTS pagos_perfil_obligatorio;
ALTER TABLE public.pagos ADD CONSTRAINT pagos_perfil_obligatorio
  CHECK (perfil_id IS NOT NULL OR perfil_suprimido_at IS NOT NULL OR perfil_previsto IS NOT NULL) NOT VALID;

-- 1. Activar el plan: lo que hacía confirmar_pago_stripe (T11.3), ahora en un trigger, para que ocurra una sola vez, sea
--    al cobrar (si ya hay ficha) o al unir el pago cobrado a su ficha (cuestionario, o "Vincular" en Pagos).
CREATE OR REPLACE FUNCTION public.activar_plan_pagado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _sesiones_mes integer;
  _fin date;
BEGIN
  SELECT (valor ->> NEW.plan::text)::integer INTO _sesiones_mes
  FROM public.configuracion WHERE clave = 'sesiones_por_plan';

  -- Sin plan en curso, empieza hoy; con plan en curso, se alarga. Las sesiones se suman: las realizadas se cuentan
  -- desde siempre (v_clientes), así que las contratadas también.
  UPDATE public.perfiles p
  SET plan_inicio = CASE WHEN p.plan_fin IS NULL OR p.plan_fin < current_date THEN current_date ELSE p.plan_inicio END,
      plan_fin = (greatest(coalesce(p.plan_fin, current_date), current_date) + make_interval(months => coalesce(NEW.meses, 1)))::date,
      sesiones_contratadas = p.sesiones_contratadas + coalesce(_sesiones_mes, 1) * coalesce(NEW.meses, 1)
  WHERE p.id = NEW.perfil_id
  RETURNING p.plan_fin INTO _fin;

  INSERT INTO public.notas_privadas (perfil_id, contenido, automatica)
  VALUES (NEW.perfil_id,
          format('Pago con Stripe: plan %s, %s %s, %s €. Plan hasta el %s.',
                 initcap(NEW.plan::text), NEW.meses, CASE WHEN NEW.meses = 1 THEN 'mes' ELSE 'meses' END,
                 replace(to_char(NEW.importe, 'FM999990.00'), '.', ','), to_char(_fin, 'DD/MM/YYYY')),
          true);

  -- El aviso del pago sin cuestionario queda en su ficha: lleva sus datos y, si se suprime, se borra con ella (T9.3).
  UPDATE public.alertas SET perfil_id = NEW.perfil_id, estado = 'resuelta', resuelta_at = coalesce(resuelta_at, now())
  WHERE clave_unica = 'pago_web:' || NEW.id;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS pagos_activar_plan ON public.pagos;
CREATE TRIGGER pagos_activar_plan
AFTER UPDATE OF estado, perfil_id ON public.pagos
FOR EACH ROW
WHEN (
  NEW.origen = 'stripe' AND NEW.estado = 'pagado' AND NEW.perfil_id IS NOT NULL AND NEW.perfil_suprimido_at IS NULL
  AND (OLD.estado = 'pendiente' OR OLD.perfil_id IS NULL)
)
EXECUTE FUNCTION public.activar_plan_pagado();

-- 2. Pago completado (aviso de Stripe o vuelta del cliente). Igual de idempotente que antes. Si aún no hay ficha, un
--    aviso para la psicóloga, que se resuelve solo al llegar el cuestionario.
CREATE OR REPLACE FUNCTION public.confirmar_pago_stripe(_checkout_id text, _payment_intent text)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  _pago public.pagos;
BEGIN
  UPDATE public.pagos
  SET estado = 'pagado', pagado_at = now(), fecha = current_date, stripe_payment_intent = _payment_intent
  WHERE stripe_checkout_id = _checkout_id AND estado = 'pendiente'
  RETURNING * INTO _pago;                     -- los triggers copian el plan a la ficha y lo activan
  IF NOT FOUND THEN
    RETURN jsonb_build_object('activado', false);
  END IF;

  IF _pago.perfil_id IS NULL THEN
    INSERT INTO public.alertas (tipo, severidad, mensaje, clave_unica)
    VALUES ('otra', 'aviso',
            format('%s ha pagado en la web el plan %s y aún no ha enviado el cuestionario (%s, %s). Puedes copiarle el enlace desde Pagos.',
                   _pago.nombre_completo, initcap(_pago.plan::text), _pago.email, coalesce(_pago.telefono, 'sin teléfono')),
            'pago_web:' || _pago.id)
    ON CONFLICT (clave_unica) DO NOTHING;
  END IF;

  INSERT INTO public.auditoria (user_id, accion, entidad, entidad_id, detalle)
  VALUES (NULL, 'pago_stripe', 'pagos', _pago.id, jsonb_build_object('importe', _pago.importe, 'meses', _pago.meses));

  RETURN jsonb_build_object('activado', _pago.perfil_id IS NOT NULL, 'pago_id', _pago.id, 'perfil_id', _pago.perfil_id);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.confirmar_pago_stripe(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirmar_pago_stripe(text, text) TO service_role;

-- 3. El cuestionario llega con el id reservado: se une a su pago. SECURITY DEFINER: el formulario inserta sin sesión.
CREATE OR REPLACE FUNCTION public.enlazar_ficha_con_pago()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.pagos SET perfil_id = NEW.id
  WHERE perfil_previsto = NEW.id AND perfil_id IS NULL AND perfil_suprimido_at IS NULL;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS perfiles_enlazar_pago ON public.perfiles;
CREATE TRIGGER perfiles_enlazar_pago
AFTER INSERT ON public.perfiles
FOR EACH ROW EXECUTE FUNCTION public.enlazar_ficha_con_pago();

REVOKE EXECUTE ON FUNCTION public.activar_plan_pagado() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enlazar_ficha_con_pago() FROM PUBLIC, anon, authenticated;
