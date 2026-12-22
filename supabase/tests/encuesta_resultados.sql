-- Prueba de los resultados de la encuesta semanal: cálculos, empates, grupos pequeños, privacidad, racha, «Radar»,
-- pista y correos sin duplicados. NO GUARDA NADA: crea sus propios datos, comprueba y termina a propósito con un
-- error que deshace todo y lleva el informe. Cada línea debe empezar por OK.
DO $t$
DECLARE
  r text := '';
  p1 uuid; p2 uuid; p3 uuid; p4 uuid; fut uuid;
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); n uuid := gen_random_uuid(); adm uuid;
  pa uuid; pb uuid; pn uuid; tok uuid;
  j jsonb; k integer; x text;
  otp text := ',"role":"authenticated","amr":[{"method":"otp","timestamp":1}]}';
BEGIN
  INSERT INTO encuestas (semana, pregunta, opciones, abre_at, cierra_at) VALUES ('2026-11-02','ZZ1', ARRAY['Uno','Dos','Tres'], now()-interval '50 days', now()-interval '44 days') RETURNING id INTO p1;
  INSERT INTO encuestas (semana, pregunta, opciones, abre_at, cierra_at) VALUES ('2026-11-09','ZZ2', ARRAY['Uno','Dos','Tres'], now()-interval '43 days', now()-interval '37 days') RETURNING id INTO p2;
  INSERT INTO encuestas (semana, pregunta, opciones, abre_at, cierra_at) VALUES ('2026-11-16','ZZ3', ARRAY['Uno','Dos','Tres'], now()-interval '36 days', now()-interval '30 days') RETURNING id INTO p3;
  INSERT INTO encuestas (semana, pregunta, opciones, abre_at, cierra_at) VALUES ('2026-11-23','ZZ4', ARRAY['Uno','Dos','Tres'], now()-interval '1 hour', now()+interval '1 day') RETURNING id INTO p4;
  SELECT id INTO fut FROM encuestas WHERE abre_at > now() ORDER BY abre_at LIMIT 1;

  -- 40 chicas (la 1 es A), 31 chicos (el 1 es B) y una persona no binaria (N)
  INSERT INTO perfiles_disc (email, user_id, nombre, fecha_nacimiento, genero)
  SELECT 'zz-chica-'||i||'@example.com', CASE WHEN i = 1 THEN a ELSE gen_random_uuid() END, 'ZZ Chica '||i, '1990-01-01', 'chica' FROM generate_series(1, 40) i;
  INSERT INTO perfiles_disc (email, user_id, nombre, fecha_nacimiento, genero)
  SELECT 'zz-chico-'||i||'@example.com', CASE WHEN i = 1 THEN b ELSE gen_random_uuid() END, 'ZZ Chico '||i, '1990-01-01', 'chico' FROM generate_series(1, 31) i;
  INSERT INTO perfiles_disc (email, user_id, nombre, fecha_nacimiento, genero) VALUES ('zz-nb@example.com', n, 'ZZ Noa', '1990-01-01', 'no_binario');
  SELECT id INTO pa FROM perfiles_disc WHERE user_id = a; SELECT id INTO pb FROM perfiles_disc WHERE user_id = b; SELECT id INTO pn FROM perfiles_disc WHERE user_id = n;

  -- P1: ellas 20/12/8 y predicen a ellos 10→«Dos», 30→«Uno»; ellos 6/18/6 y predicen a ellas 15→«Uno», 15→«Tres»
  INSERT INTO encuesta_votos (encuesta_id, perfil_disc_id, genero, respuesta, prediccion_chicos)
  SELECT p1, d.id, 'chica', CASE WHEN i <= 20 THEN 1 WHEN i <= 32 THEN 2 ELSE 3 END, CASE WHEN i <= 10 THEN 2 ELSE 1 END
  FROM generate_series(1, 40) i JOIN perfiles_disc d ON d.email = 'zz-chica-'||i||'@example.com';
  INSERT INTO encuesta_votos (encuesta_id, perfil_disc_id, genero, respuesta, prediccion_chicas)
  SELECT p1, d.id, 'chico', CASE WHEN i <= 6 THEN 1 WHEN i <= 24 THEN 2 ELSE 3 END, CASE WHEN i <= 15 THEN 1 ELSE 3 END
  FROM generate_series(1, 30) i JOIN perfiles_disc d ON d.email = 'zz-chico-'||i||'@example.com';
  INSERT INTO encuesta_votos (encuesta_id, perfil_disc_id, genero, respuesta, prediccion_chicos, prediccion_chicas) VALUES (p1, pn, 'no_binario', 3, 2, 3);
  -- P2: ellos empatan en cabeza (12/12/6); ellas todas «Uno». A predice «Tres». B no vota.
  INSERT INTO encuesta_votos (encuesta_id, perfil_disc_id, genero, respuesta, prediccion_chicos)
  SELECT p2, d.id, 'chica', 1, CASE WHEN i <= 10 THEN 3 WHEN i <= 20 THEN 2 ELSE 1 END
  FROM generate_series(1, 30) i JOIN perfiles_disc d ON d.email = 'zz-chica-'||i||'@example.com';
  INSERT INTO encuesta_votos (encuesta_id, perfil_disc_id, genero, respuesta, prediccion_chicas)
  SELECT p2, d.id, 'chico', CASE WHEN i <= 13 THEN 1 WHEN i <= 25 THEN 2 ELSE 3 END, CASE WHEN i <= 21 THEN 1 ELSE 2 END
  FROM generate_series(2, 31) i JOIN perfiles_disc d ON d.email = 'zz-chico-'||i||'@example.com';
  -- P3: 30 chicas y solo 29 chicos
  INSERT INTO encuesta_votos (encuesta_id, perfil_disc_id, genero, respuesta, prediccion_chicos)
  SELECT p3, d.id, 'chica', 2, 1 FROM generate_series(1, 30) i JOIN perfiles_disc d ON d.email = 'zz-chica-'||i||'@example.com';
  INSERT INTO encuesta_votos (encuesta_id, perfil_disc_id, genero, respuesta, prediccion_chicas)
  SELECT p3, d.id, 'chico', 1, 2 FROM generate_series(1, 29) i JOIN perfiles_disc d ON d.email = 'zz-chico-'||i||'@example.com';

  -- 1 · cálculo normal
  j := resultado_encuesta(p1);
  r := r || E'\n' || CASE WHEN j = '{"minimo":30,"ganador":"chicos","chicas":{"suficientes":true,"porcentajes":[50,30,20],"mas_votadas":[1],"creen_del_otro":[75,25,0],"aciertos_pct":25.0},"chicos":{"suficientes":true,"porcentajes":[20,60,20],"mas_votadas":[2],"creen_del_otro":[50,0,50],"aciertos_pct":50.0}}'::jsonb THEN 'OK' ELSE 'MAL' END || ' 1 cálculo normal, ganan ellos y el voto no binario no suma a ningún equipo: ' || j::text;
  -- 2 · empate en la opción más votada y empate de la semana
  j := resultado_encuesta(p2);
  r := r || E'\n' || CASE WHEN j = '{"minimo":30,"ganador":"empate","chicas":{"suficientes":true,"porcentajes":[100,0,0],"mas_votadas":[1],"creen_del_otro":[34,33,33],"aciertos_pct":66.7},"chicos":{"suficientes":true,"porcentajes":[40,40,20],"mas_votadas":[1,2],"creen_del_otro":[67,33,0],"aciertos_pct":66.7}}'::jsonb THEN 'OK' ELSE 'MAL' END || ' 2 opción empatada (vale cualquiera) y empate de la semana: ' || j::text;
  -- 3 · grupo pequeño
  j := resultado_encuesta(p3);
  r := r || E'\n' || CASE WHEN j = '{"minimo":30,"ganador":null,"chicas":{"suficientes":true,"porcentajes":[0,100,0],"mas_votadas":[2],"creen_del_otro":[100,0,0],"aciertos_pct":null},"chicos":{"suficientes":false,"porcentajes":null,"mas_votadas":null,"creen_del_otro":null,"aciertos_pct":null}}'::jsonb THEN 'OK' ELSE 'MAL' END || ' 3 con 29 chicos no hay porcentajes de ellos ni ganador: ' || j::text;
  -- 4 · abierta y futura
  r := r || E'\n' || CASE WHEN resultado_encuesta(p4) IS NULL AND resultado_encuesta(fut) IS NULL THEN 'OK' ELSE 'MAL' END || ' 4 sin resultado antes del cierre';
  -- 5 · porcentajes que suman 100
  r := r || E'\n' || CASE WHEN encuesta_porcentajes(ARRAY[1,1,1]) = ARRAY[34,33,33] AND encuesta_porcentajes(ARRAY[0,0,0]) IS NULL AND encuesta_porcentajes(ARRAY[7,11,13]) = ARRAY[23,35,42] THEN 'OK' ELSE 'MAL' END || ' 5 porcentajes suman 100: ' || encuesta_porcentajes(ARRAY[7,11,13])::text;

  -- 6 · historial, racha y Radar de A (chica): P1 acierta, P2 falla, P3 aún no se sabe; la abierta sin votar no rompe la racha
  PERFORM set_config('request.jwt.claims', '{"sub":"'||a||'"'||otp, true);
  j := mi_historial_encuestas();
  r := r || E'\n' || CASE WHEN (j->>'racha')::int = 3 AND j->'radar' = '{"aciertos":1,"evaluadas":2,"porcentaje":50}'::jsonb AND jsonb_array_length(j->'historial') = 3
      AND j->'historial'->2->'voto'->>'acierto_chicos' = 'true' AND j->'historial'->1->'voto'->>'acierto_chicos' = 'false' AND j->'historial'->0->'voto'->'acierto_chicos' = 'null'::jsonb
    THEN 'OK' ELSE 'MAL' END || ' 6 chica: racha=' || (j->>'racha') || ' radar=' || (j->'radar')::text;
  PERFORM votar_encuesta(p4, 1, 2, NULL);
  j := mi_historial_encuestas();
  r := r || E'\n' || CASE WHEN (j->>'racha')::int = 4 AND j->'historial'->0->>'cerrada' = 'false' AND j->'historial'->0->'voto'->'acierto_chicos' = 'null'::jsonb THEN 'OK' ELSE 'MAL' END || ' 6b tras votar la abierta: racha=' || (j->>'racha');
  j := mi_encuesta();
  r := r || E'\n' || CASE WHEN j->'abierta'->'mi_voto'->>'respuesta' = '1' AND NOT (j->'abierta') ? 'resultado' AND jsonb_array_length(j->'cerradas') = 3 AND j->'cerradas'->0->'resultado'->>'ganador' IS NULL AND j->'cerradas'->2->'mi_voto'->>'acierto_chicos' = 'true' THEN 'OK' ELSE 'MAL' END || ' 6c /encuesta: la abierta va sin resultado y las cerradas con el suyo';
  -- 7 · B (chico): votó P1 y P3, no P2 → racha 1; acierta las dos
  PERFORM set_config('request.jwt.claims', '{"sub":"'||b||'"'||otp, true);
  j := mi_historial_encuestas();
  r := r || E'\n' || CASE WHEN (j->>'racha')::int = 1 AND j->'radar' = '{"aciertos":2,"evaluadas":2,"porcentaje":100}'::jsonb THEN 'OK' ELSE 'MAL' END || ' 7 chico: racha=' || (j->>'racha') || ' radar=' || (j->'radar')::text;
  -- 8 · N (no binario): ve sus dos predicciones con su propio acierto
  PERFORM set_config('request.jwt.claims', '{"sub":"'||n||'"'||otp, true);
  j := mi_historial_encuestas();
  r := r || E'\n' || CASE WHEN j->'historial'->0->'voto' @> '{"prediccion_chicos":2,"prediccion_chicas":3,"acierto_chicos":true,"acierto_chicas":false}'::jsonb AND j->'radar' = '{"aciertos":1,"evaluadas":2,"porcentaje":50}'::jsonb THEN 'OK' ELSE 'MAL' END || ' 8 no binario: ' || (j->'historial'->0->'voto')::text;

  -- 9 · privacidad
  PERFORM set_config('request.jwt.claims', '{"sub":"'||a||'","role":"authenticated","amr":[{"method":"password","timestamp":1}]}', true);
  r := r || E'\n' || CASE WHEN mi_historial_encuestas() IS NULL THEN 'OK' ELSE 'MAL' END || ' 9 sin enlace de correo no hay historial';
  PERFORM set_config('request.jwt.claims', '{"sub":"'||a||'"'||otp, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO k FROM encuesta_votos;
  r := r || E'\n' || CASE WHEN k = 4 THEN 'OK' ELSE 'MAL' END || ' 9b cada persona solo lee sus votos: ' || k;
  x := '';
  BEGIN PERFORM * FROM encuesta_calculo(p1); x := x || 'calculo ABIERTO '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM encuesta_mi_voto(p1, pb); x := x || 'voto ajeno ABIERTO '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM encuesta_porcentajes(ARRAY[1,2,3]); x := x || 'porcentajes ABIERTO '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM * FROM reservar_envios_encuesta(p1, 'resultado'); x := x || 'reservar ABIERTO '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM encuestas_admin(); x := x || 'panel ABIERTO '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM guardar_pista(p4, 'x', true); x := x || 'pista ABIERTO '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  SELECT count(*) INTO k FROM encuesta_pistas;
  r := r || E'\n' || CASE WHEN x = '' THEN 'OK' ELSE 'MAL ' || x END || ' 9c recuentos, votos ajenos, panel y envíos cerrados para una usuaria';
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  SET LOCAL ROLE anon;
  j := resultado_encuesta(p3);
  x := j::text;
  r := r || E'\n' || CASE WHEN x !~ '\m29\M' AND j->'chicos'->>'porcentajes' IS NULL AND resultado_encuesta(p4) IS NULL THEN 'OK' ELSE 'MAL' END || ' 9d el resultado público no lleva recuentos ni nada del grupo pequeño';
  RESET ROLE;

  -- 10 · panel: pista y sugerencia sin porcentajes
  SELECT user_id INTO adm FROM user_roles WHERE role = 'admin' LIMIT 1;
  PERFORM set_config('request.jwt.claims', '{"sub":"'||adm||'"'||otp, true);
  PERFORM guardar_pista(p4, '  Ellas van más finas esta semana  ', false);
  j := (SELECT e FROM jsonb_array_elements(encuestas_admin()) e WHERE e->>'id' = p4::text);
  r := r || E'\n' || CASE WHEN j->>'pista' = 'Ellas van más finas esta semana' AND j->>'pista_aprobada_at' IS NULL AND j->'sugerencia' = '{"suficientes":false,"acierta_menos":null}'::jsonb THEN 'OK' ELSE 'MAL' END || ' 10 pista en borrador y abierta con pocos votos: ' || (j->'sugerencia')::text;
  j := (SELECT e FROM jsonb_array_elements(encuestas_admin()) e WHERE e->>'id' = p1::text);
  r := r || E'\n' || CASE WHEN j->'sugerencia' = '{"suficientes":true,"acierta_menos":"chicas"}'::jsonb AND (j->>'chicas')::int = 40 AND (j->>'otros')::int = 1 AND NOT j ? 'porcentajes' THEN 'OK' ELSE 'MAL' END || ' 10b sugerencia: ' || (j->'sugerencia')::text;
  j := (SELECT e FROM jsonb_array_elements(encuestas_admin()) e WHERE e->>'id' = fut::text);
  r := r || E'\n' || CASE WHEN j->'sugerencia' = 'null'::jsonb THEN 'OK' ELSE 'MAL' END || ' 10c pregunta futura sin sugerencia';

  -- 11 · correos: apagados no apartan nada; encendidos, solo a quien dio el permiso y verificó; sin duplicados; baja en un clic
  UPDATE perfiles_disc SET consentimiento_correos = true, verificado_at = now() WHERE id = pa;
  UPDATE perfiles_disc SET consentimiento_correos = true WHERE id = pb;                                        -- sin verificar
  UPDATE perfiles_disc SET consentimiento_correos = true, verificado_at = now(), borrado_solicitado_at = now() WHERE id = pn; -- pidió borrado
  UPDATE perfiles_disc SET verificado_at = now() WHERE email = 'zz-chica-2@example.com';                       -- verificada sin permiso
  SELECT count(*) INTO k FROM reservar_envios_encuesta(p4, 'lunes');
  r := r || E'\n' || CASE WHEN k = 0 AND (encuesta_correos_resumen()->>'activos') = 'false' THEN 'OK' ELSE 'MAL' END || ' 11 interruptor apagado (como está de verdad): no aparta ningún correo';
  UPDATE configuracion SET valor = 'true'::jsonb WHERE clave = 'correos_encuesta_activos';
  x := (SELECT string_agg(email, ',') FROM reservar_envios_encuesta(p4, 'lunes'));
  SELECT count(*) INTO k FROM reservar_envios_encuesta(p4, 'lunes');
  r := r || E'\n' || CASE WHEN x = 'zz-chica-1@example.com' AND k = 0 AND (encuesta_correos_resumen()->>'destinatarios')::int = 1 THEN 'OK' ELSE 'MAL' END || ' 11b encendido: solo permiso + correo verificado, y la segunda vez nadie: ' || coalesce(x, 'nadie');
  SELECT count(*) INTO k FROM reservar_envios_encuesta(p4, 'pista');
  PERFORM guardar_pista(p4, 'Ellas van más finas esta semana', true);
  x := k::text;
  SELECT count(*) INTO k FROM reservar_envios_encuesta(p4, 'pista'); x := x || k;
  SELECT count(*) INTO k FROM reservar_envios_encuesta(p4, 'resultado'); x := x || k;
  SELECT count(*) INTO k FROM reservar_envios_encuesta(p1, 'resultado'); x := x || k;
  SELECT count(*) INTO k FROM reservar_envios_encuesta(p1, 'lunes'); x := x || k;
  r := r || E'\n' || CASE WHEN x = '01010' THEN 'OK' ELSE 'MAL' END || ' 11c pista solo aprobada, resultado solo cerrada, aviso solo abierta: ' || x;
  SELECT baja_token INTO tok FROM perfiles_disc WHERE id = pa;
  PERFORM set_config('request.jwt.claims', '', true);
  x := baja_correos(tok)::text || '/' || baja_correos(gen_random_uuid())::text;
  SELECT count(*) INTO k FROM reservar_envios_encuesta(p2, 'resultado');
  r := r || E'\n' || CASE WHEN x = 'true/false' AND k = 0 AND (SELECT NOT consentimiento_correos AND consentimiento_correos_retirado_at IS NOT NULL FROM perfiles_disc WHERE id = pa) THEN 'OK' ELSE 'MAL' END || ' 11d baja en un clic: deja de recibir (' || x || ')';

  RAISE EXCEPTION 'INFORME (nada se guarda):%', r;
END $t$;
