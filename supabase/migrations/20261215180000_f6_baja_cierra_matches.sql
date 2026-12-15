-- F6.1 (PLAN_FLUJO_CLIENTE) · Al dar de baja a alguien, sus matches que aún no han llegado a la cita se cierran solos y
-- la psicóloga recibe un aviso para decírselo a la otra persona. Si vuelve, no se reabren: los reabre ella si quiere.
-- cambiar_estado_cliente es la de T7.1 con ese paso añadido. Las bajas anteriores a esta migración no se tocan.
CREATE OR REPLACE FUNCTION public.cambiar_estado_cliente(
  _perfil_id uuid,
  _nuevo_estado public.estado_cliente,
  _motivo text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER   -- auditoria no admite INSERT directo; la comprobación de admin va dentro
SET search_path = ''
AS $$
DECLARE
  _anterior public.estado_cliente;
  _motivo_limpio text := nullif(trim(_motivo), '');
  _m public.matches;
  _cerrados uuid[] := '{}';
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Solo una administradora puede cambiar el estado de un cliente' USING ERRCODE = '42501';
  END IF;

  SELECT estado_cliente INTO _anterior FROM public.perfiles WHERE id = _perfil_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No existe el perfil %', _perfil_id USING ERRCODE = 'P0002';
  END IF;
  IF _anterior = _nuevo_estado THEN
    RETURN;
  END IF;

  UPDATE public.perfiles SET estado_cliente = _nuevo_estado WHERE id = _perfil_id;  -- el trigger sella estado_cambiado_at

  -- Pausado/Finalizado: deja de proponerse como candidato, pero conserva sus propias sugerencias.
  -- Baja: sale del matching en los dos sentidos. Reactivar no resucita nada: se recalcula (T4.4).
  IF _nuevo_estado <> 'activo' THEN
    UPDATE public.match_sugerencias SET estado = 'caducada'
    WHERE estado = 'pendiente'
      AND (candidato_id = _perfil_id OR (_nuevo_estado = 'baja' AND perfil_id = _perfil_id));
  END IF;

  -- Baja: se cierran sus matches que aún no han llegado a la cita (los que ya la tuvieron se quedan como están, con su
  -- feedback), se cancelan sus tareas y se resuelven sus alertas (Pausado/Finalizado lo conservan todo).
  IF _nuevo_estado = 'baja' THEN
    FOR _m IN
      SELECT * FROM public.matches
      WHERE _perfil_id IN (perfil_a, perfil_b)
        AND (estado IN ('propuesto', 'informe_enviado') OR (estado = 'cita_agendada' AND (fecha_cita IS NULL OR fecha_cita > now())))
      FOR UPDATE
    LOOP
      UPDATE public.matches SET estado = 'cerrado' WHERE id = _m.id;  -- sus triggers cancelan tareas y propuesta de cita
      UPDATE public.alertas SET estado = 'resuelta' WHERE match_id = _m.id AND estado <> 'resuelta';
      _cerrados := _cerrados || _m.id;

      -- Aviso en la ficha de la otra persona, solo si ya sabía del match.
      INSERT INTO public.alertas (perfil_id, match_id, tipo, severidad, mensaje, clave_unica)
      SELECT otro.id, _m.id, 'otra',
             (CASE WHEN _m.estado = 'cita_agendada' THEN 'urgente' ELSE 'aviso' END)::public.alerta_severidad,
             format('%s se ha dado de baja y su match con %s se ha cerrado. ', yo.nombre_completo, otro.nombre_completo)
             || CASE WHEN _m.estado = 'cita_agendada' AND _m.fecha_cita IS NOT NULL
                  THEN format('Avisa a %s: tenían cita el %s.', otro.nombre_completo, to_char(_m.fecha_cita AT TIME ZONE 'Europe/Madrid', 'DD/MM/YYYY "a las" HH24:MI'))
                  ELSE format('Avisa a %s: ya se lo habías presentado.', otro.nombre_completo) END,
             'match_baja:' || _m.id
      FROM public.perfiles yo, public.perfiles otro
      WHERE yo.id = _perfil_id AND otro.id = CASE WHEN _m.perfil_a = _perfil_id THEN _m.perfil_b ELSE _m.perfil_a END
        AND otro.estado_cliente <> 'baja' AND (_m.presentado_at IS NOT NULL OR _m.estado = 'cita_agendada')
      ON CONFLICT (clave_unica) DO UPDATE
        SET perfil_id = EXCLUDED.perfil_id, severidad = EXCLUDED.severidad, mensaje = EXCLUDED.mensaje, estado = 'abierta', resuelta_at = NULL;
    END LOOP;

    UPDATE public.tareas SET estado = 'cancelada' WHERE perfil_id = _perfil_id AND estado = 'pendiente';
    UPDATE public.alertas SET estado = 'resuelta' WHERE perfil_id = _perfil_id AND estado <> 'resuelta';
  END IF;

  INSERT INTO public.notas_privadas (perfil_id, contenido, automatica)
  VALUES (
    _perfil_id,
    format('Cambio de estado: %s → %s.', _anterior, _nuevo_estado) || coalesce(' Motivo: ' || _motivo_limpio, ''),
    true
  );

  INSERT INTO public.auditoria (user_id, accion, entidad, entidad_id, detalle)
  VALUES (
    auth.uid(), 'cambiar_estado', 'perfiles', _perfil_id,
    jsonb_build_object('de', _anterior, 'a', _nuevo_estado, 'motivo', _motivo_limpio)
      || CASE WHEN cardinality(_cerrados) > 0 THEN jsonb_build_object('matches_cerrados', _cerrados) ELSE '{}'::jsonb END
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.cambiar_estado_cliente(uuid, public.estado_cliente, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cambiar_estado_cliente(uuid, public.estado_cliente, text) TO authenticated;
