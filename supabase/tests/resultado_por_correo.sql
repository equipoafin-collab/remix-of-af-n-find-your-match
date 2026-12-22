-- Prueba del correo de resultado de «Lee la mente»: apagado no aparta nada; encendido, un solo envío por persona y
-- pregunta, solo a quien votó, cada cual con su propio voto, respetando la baja, el mínimo por grupo y sin doble
-- correo con el resultado general; la lista solo la puede pedir el envío.
-- NO GUARDA NADA NI ENVÍA NADA: crea sus datos, comprueba y termina a propósito con un error que deshace todo y
-- lleva el informe. Cada línea debe empezar por OK.
DO $t$
DECLARE
  r text := ''; p uuid; k integer; k2 integer; j jsonb; tok uuid; adm uuid; ana uuid; x text;
BEGIN
  INSERT INTO encuestas (semana, pregunta, opciones, abre_at, cierra_at) VALUES ('2026-11-23', 'ZZ', ARRAY['Uno','Dos','Tres'], now() - interval '2 days', now() - interval '1 hour') RETURNING id INTO p;
  -- 30 chicas (responden 2, creen que ellos dirán 1) y 2 chicos (responden 1, creen que ellas dirán 3); una persona sin voto
  INSERT INTO perfiles_disc (email) SELECT 'zz-a' || g || '@ejemplo-zz.com' FROM generate_series(1, 30) g;
  INSERT INTO perfiles_disc (email) SELECT 'zz-o' || g || '@ejemplo-zz.com' FROM generate_series(1, 2) g;
  INSERT INTO perfiles_disc (email) VALUES ('zz-nadie@ejemplo-zz.com');
  INSERT INTO encuesta_votos (encuesta_id, perfil_disc_id, genero, respuesta, prediccion_chicos) SELECT p, id, 'chica', 2, 1 FROM perfiles_disc WHERE email LIKE 'zz-a%@ejemplo-zz.com';
  INSERT INTO encuesta_votos (encuesta_id, perfil_disc_id, genero, respuesta, prediccion_chicas) SELECT p, id, 'chico', 1, 3 FROM perfiles_disc WHERE email LIKE 'zz-o%@ejemplo-zz.com';
  SELECT id, baja_token INTO ana, tok FROM perfiles_disc WHERE email = 'zz-a1@ejemplo-zz.com';

  -- 1 apagado
  SELECT count(*) INTO k FROM reservar_resultados_juego(p);
  SELECT count(*) INTO k2 FROM encuesta_envios WHERE encuesta_id = p;
  r := r || E'\n' || CASE WHEN k = 0 AND k2 = 0 AND NOT juego_resultado_por_correo() THEN 'OK' ELSE 'MAL' END || ' 1 apagado: no aparta ni anota nada';

  -- 2 panel: cuántas esperan
  SELECT user_id INTO adm FROM user_roles WHERE role = 'admin' LIMIT 1;
  PERFORM set_config('request.jwt.claims', '{"sub":"' || adm || '","role":"authenticated"}', true);
  j := encuesta_correos_resumen();
  r := r || E'\n' || CASE WHEN (j->>'esperando_resultado')::int = 32 AND (j->>'resultados_activos') = 'false' THEN 'OK' ELSE 'MAL' END || ' 2 el panel cuenta 32 personas esperando (' || (j->>'esperando_resultado') || ')';
  PERFORM set_config('request.jwt.claims', '', true);

  -- 3 baja con la llave del correo
  k := CASE WHEN baja_resultados(tok) AND NOT baja_resultados(gen_random_uuid()) THEN 1 ELSE 0 END; -- en su propia sentencia: el cambio se ve en la siguiente
  r := r || E'\n' || CASE WHEN k = 1 AND (SELECT count(*) = 1 AND bool_and(id = ana) FROM perfiles_disc WHERE resultados_correo_retirado_at IS NOT NULL) THEN 'OK' ELSE 'MAL' END || ' 3 la baja marca solo a esa persona';

  -- 4 encendido: una vez a cada participante, menos la baja
  UPDATE configuracion SET valor = 'true' WHERE clave = 'correos_resultado_juego_activos';
  SELECT count(*), count(*) FILTER (WHERE (voto->>'genero' = 'chica' AND voto->>'respuesta' = '2' AND voto->>'prediccion_chicos' = '1' AND email LIKE 'zz-a%')
                                       OR (voto->>'genero' = 'chico' AND voto->>'respuesta' = '1' AND voto->>'prediccion_chicas' = '3' AND email LIKE 'zz-o%'))
    INTO k, k2 FROM reservar_resultados_juego(p);
  r := r || E'\n' || CASE WHEN k = 31 AND k2 = 31 THEN 'OK' ELSE 'MAL' END || ' 4a 31 correos (32 votantes menos la baja), cada uno con su propio voto (' || k || '/' || k2 || ')';
  SELECT count(*) INTO k FROM encuesta_envios e JOIN perfiles_disc d ON d.id = e.perfil_disc_id WHERE e.encuesta_id = p AND (d.email = 'zz-nadie@ejemplo-zz.com' OR d.id = ana);
  r := r || E'\n' || CASE WHEN k = 0 THEN 'OK' ELSE 'MAL' END || ' 4b nada para quien no votó ni para quien se dio de baja';
  SELECT count(*) INTO k FROM reservar_resultados_juego(p);
  SELECT count(*) INTO k2 FROM encuesta_envios WHERE encuesta_id = p AND tipo = 'mi_resultado';
  r := r || E'\n' || CASE WHEN k = 0 AND k2 = 31 THEN 'OK' ELSE 'MAL' END || ' 4c la segunda vez no aparta a nadie: uno por persona y pregunta';

  -- 5 mínimos: ellos son 2, así que nadie sabe si acertó sobre ellos y el resultado no trae sus cifras
  j := encuesta_mi_voto(p, (SELECT id FROM perfiles_disc WHERE email = 'zz-a2@ejemplo-zz.com'));
  r := r || E'\n' || CASE WHEN j->'acierto_chicos' = 'null'::jsonb AND resultado_encuesta(p)->'chicos'->'porcentajes' = 'null'::jsonb AND resultado_encuesta(p)->'chicas'->'porcentajes' = '[0, 100, 0]'::jsonb THEN 'OK' ELSE 'MAL' END || ' 5 grupo con pocas respuestas: sin cifras ni acierto';

  -- 6 quien recibe su resultado no recibe además el resultado general
  UPDATE configuracion SET valor = 'true' WHERE clave = 'correos_encuesta_activos';
  UPDATE perfiles_disc SET consentimiento_correos = true, user_id = gen_random_uuid(), verificado_at = now() WHERE email IN ('zz-a2@ejemplo-zz.com', 'zz-nadie@ejemplo-zz.com');
  SELECT count(*), min(email) INTO k, x FROM reservar_envios_encuesta(p, 'resultado') WHERE email LIKE 'zz-%';
  r := r || E'\n' || CASE WHEN k = 1 AND x = 'zz-nadie@ejemplo-zz.com' THEN 'OK' ELSE 'MAL' END || ' 6 el resultado general solo va a quien no tiene el suyo (' || k || ')';

  -- 7 pasados 7 días ya no se envía
  UPDATE encuestas SET abre_at = now() - interval '10 days', cierra_at = now() - interval '8 days' WHERE id = p;
  DELETE FROM encuesta_envios WHERE encuesta_id = p;
  SELECT count(*) INTO k FROM reservar_resultados_juego(p);
  r := r || E'\n' || CASE WHEN k = 0 THEN 'OK' ELSE 'MAL' END || ' 7 una pregunta cerrada hace más de 7 días no se envía';

  -- 8 la lista solo la pide el envío
  SELECT count(*) INTO k FROM (VALUES ('anon'), ('authenticated')) q(rol) WHERE has_function_privilege(q.rol, 'public.reservar_resultados_juego(uuid)', 'EXECUTE');
  r := r || E'\n' || CASE WHEN k = 0 AND has_function_privilege('service_role', 'public.reservar_resultados_juego(uuid)', 'EXECUTE') THEN 'OK' ELSE 'MAL' END || ' 8 ni visitantes ni personas con sesión pueden pedir la lista';

  RAISE EXCEPTION 'INFORME (nada se guarda):%', r;
END $t$;
