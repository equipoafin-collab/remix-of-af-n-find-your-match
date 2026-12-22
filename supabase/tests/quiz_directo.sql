-- Prueba del quiz en directo: quién entra, mínimo por equipo, tiempo, opción más votada, empates, puntos, marcador,
-- ganador, privacidad y puntuación en «Mi perfil». NO GUARDA NADA: crea sus propios datos, comprueba y termina a
-- propósito con un error que deshace todo y lleva el informe. Cada línea debe empezar por OK.
-- El reloj no avanza dentro de la prueba: el tiempo de cada pregunta se mueve a mano.
DO $t$
DECLARE
  r text := '';
  uc uuid[] := ARRAY(SELECT gen_random_uuid() FROM generate_series(1, 6));
  uo uuid[] := ARRAY(SELECT gen_random_uuid() FROM generate_series(1, 5));
  un uuid := gen_random_uuid(); um uuid := gen_random_uuid(); ux uuid := gen_random_uuid(); adm uuid;
  g uuid; j jsonb; k integer; x text; i integer;
  otp text := ',"role":"authenticated","amr":[{"method":"otp","timestamp":1}]}';
  rc integer[]; ro integer[];
BEGIN
  SELECT user_id INTO adm FROM user_roles WHERE role = 'admin' LIMIT 1;
  INSERT INTO perfiles_disc (email, user_id, nombre, fecha_nacimiento, genero)
  SELECT 'zz-quiz-chica-'||n||'@example.com', uc[n], 'ZZ Chica '||n, '1990-01-01', 'chica' FROM generate_series(1, 6) n;
  INSERT INTO perfiles_disc (email, user_id, nombre, fecha_nacimiento, genero)
  SELECT 'zz-quiz-chico-'||n||'@example.com', uo[n], 'ZZ Chico '||n, '1990-01-01', 'chico' FROM generate_series(1, 5) n;
  INSERT INTO perfiles_disc (email, user_id, nombre, fecha_nacimiento, genero) VALUES
    ('zz-quiz-nb@example.com', un, 'ZZ Noa', '1990-01-01', 'no_binario'),
    ('zz-quiz-menor@example.com', um, 'ZZ Menor', (now() - interval '17 years')::date, 'chica');

  -- 1 · apagado: solo «no publicado» y nadie juega
  PERFORM set_config('request.jwt.claims', '', true);
  x := mi_quiz()::text;
  PERFORM set_config('request.jwt.claims', '{"sub":"'||uc[1]||'"'||otp, true);
  x := x || mi_quiz()::text;
  BEGIN PERFORM quiz_responder(1); x := x || ' RESPONDE'; EXCEPTION WHEN OTHERS THEN x := x || ' ' || SQLERRM; END;
  SELECT count(*) INTO k FROM quiz_partidas;
  r := r || E'\n' || CASE WHEN x = '{"publicado": false}{"publicado": false} quiz_oculto' AND k = 0 THEN 'OK' ELSE 'MAL' END || ' 1 apagado: ' || x;

  -- 2 · publicar; quién puede entrar
  PERFORM set_config('request.jwt.claims', '{"sub":"'||adm||'"'||otp, true);
  PERFORM quiz_publicar(true);
  BEGIN PERFORM quiz_empezar(); x := 'EMPIEZA'; EXCEPTION WHEN OTHERS THEN x := SQLERRM; END;
  PERFORM set_config('request.jwt.claims', '', true);
  x := x || '/' || (mi_quiz()->>'estado');
  PERFORM set_config('request.jwt.claims', '{"sub":"'||uc[1]||'","role":"authenticated","amr":[{"method":"password","timestamp":1}]}', true);
  x := x || '/' || (mi_quiz()->>'estado');
  PERFORM set_config('request.jwt.claims', '{"sub":"'||um||'"'||otp, true);
  x := x || '/' || (mi_quiz()->>'estado');
  PERFORM set_config('request.jwt.claims', '{"sub":"'||ux||'"'||otp, true);
  x := x || '/' || (mi_quiz()->>'estado');
  SELECT count(*) INTO k FROM quiz_jugadores;
  r := r || E'\n' || CASE WHEN x = 'faltan_jugadores/sin_sesion/necesita_enlace/menor/sin_test' AND k = 0 THEN 'OK' ELSE 'MAL' END || ' 2 solo entra quien tiene correo verificado, test y mayoría de edad: ' || x;

  -- 3 · sala: 5 chicas (una desconectada) y 5 chicos no bastan
  FOR i IN 1..5 LOOP PERFORM set_config('request.jwt.claims', '{"sub":"'||uc[i]||'"'||otp, true); j := mi_quiz(); END LOOP;
  FOR i IN 1..5 LOOP PERFORM set_config('request.jwt.claims', '{"sub":"'||uo[i]||'"'||otp, true); j := mi_quiz(); END LOOP;
  SELECT id INTO g FROM quiz_partidas WHERE estado = 'sala';
  UPDATE quiz_jugadores SET visto_at = now() - interval '1 minute' WHERE perfil_disc_id = (SELECT id FROM perfiles_disc WHERE user_id = uc[5]);
  PERFORM set_config('request.jwt.claims', '{"sub":"'||adm||'"'||otp, true);
  x := (quiz_admin()->'conectados')::text;
  BEGIN PERFORM quiz_empezar(); x := x || ' EMPIEZA'; EXCEPTION WHEN OTHERS THEN x := x || ' ' || SQLERRM; END;
  r := r || E'\n' || CASE WHEN x = '{"otros": 0, "chicas": 4, "chicos": 5} faltan_jugadores' THEN 'OK' ELSE 'MAL' END || ' 3 hacen falta 5 conectados por equipo: ' || x;

  -- 4 · con 6 chicas, 5 chicos y una persona no binaria, empieza; recargar no duplica
  FOR i IN 1..6 LOOP PERFORM set_config('request.jwt.claims', '{"sub":"'||uc[i]||'"'||otp, true); j := mi_quiz(); j := mi_quiz(); END LOOP;
  PERFORM set_config('request.jwt.claims', '{"sub":"'||un||'"'||otp, true); j := mi_quiz();
  PERFORM set_config('request.jwt.claims', '{"sub":"'||adm||'"'||otp, true);
  PERFORM quiz_empezar();
  SELECT count(*) INTO k FROM quiz_jugadores WHERE partida_id = g;
  PERFORM set_config('request.jwt.claims', '{"sub":"'||uo[1]||'"'||otp, true);
  j := mi_quiz();
  BEGIN PERFORM quiz_responder(1); x := 'RESPONDE'; EXCEPTION WHEN OTHERS THEN x := SQLERRM; END;
  r := r || E'\n' || CASE WHEN k = 12 AND j->'partida'->>'fase' = 'pregunta' AND j->'partida'->>'pregunta' = '¿Plan cerrado o improvisar?' AND j->'partida'->>'responde' = 'chicas'
    AND (j->'partida'->>'fin')::timestamptz - (j->'partida'->>'inicio')::timestamptz = interval '15 seconds' AND x = 'fuera_de_tiempo' AND j->'partida'->'mas_votadas' = 'null'::jsonb
    THEN 'OK' ELSE 'MAL' END || ' 4 empieza con 12 personas, 15 segundos por pregunta y no se responde antes de tiempo: ' || k || ' ' || x;

  -- 5 · pregunta 1 (responden ellas 1,1,1,2,2,3; ellos adivinan 1,1,2,3 y uno no contesta; N adivina 1)
  UPDATE quiz_partidas SET pregunta_inicio = now() - interval '5 seconds', pregunta_fin = now() + interval '10 seconds' WHERE id = g;
  rc := ARRAY[1,1,1,2,2,3]; ro := ARRAY[1,1,2,3];
  PERFORM set_config('request.jwt.claims', '{"sub":"'||uc[1]||'"'||otp, true); PERFORM quiz_responder(3);
  FOR i IN 1..6 LOOP PERFORM set_config('request.jwt.claims', '{"sub":"'||uc[i]||'"'||otp, true); PERFORM quiz_responder(rc[i]); END LOOP;
  FOR i IN 1..4 LOOP PERFORM set_config('request.jwt.claims', '{"sub":"'||uo[i]||'"'||otp, true); PERFORM quiz_responder(ro[i]); END LOOP;
  PERFORM set_config('request.jwt.claims', '{"sub":"'||un||'"'||otp, true); PERFORM quiz_responder(1);
  PERFORM set_config('request.jwt.claims', '{"sub":"'||adm||'"'||otp, true);
  BEGIN PERFORM quiz_siguiente(); x := 'SIGUE'; EXCEPTION WHEN OTHERS THEN x := SQLERRM; END;
  UPDATE quiz_partidas SET pregunta_fin = now() - interval '1 second' WHERE id = g;
  PERFORM set_config('request.jwt.claims', '{"sub":"'||uo[1]||'"'||otp, true);
  BEGIN PERFORM quiz_responder(2); x := x || '/RESPONDE'; EXCEPTION WHEN OTHERS THEN x := x || '/' || SQLERRM; END;
  j := mi_quiz()->'partida';
  x := x || ' ' || (j->>'fase') || (j->'mas_votadas')::text || (j->>'acerte') || (j->'marcador')::text || (j->'mis_puntos')::text;
  PERFORM set_config('request.jwt.claims', '{"sub":"'||uo[3]||'"'||otp, true); x := x || ' o3:' || coalesce(mi_quiz()->'partida'->>'acerte', 'nulo');
  PERFORM set_config('request.jwt.claims', '{"sub":"'||uo[5]||'"'||otp, true); x := x || ' o5:' || coalesce(mi_quiz()->'partida'->>'acerte', 'nulo');
  PERFORM set_config('request.jwt.claims', '{"sub":"'||uc[1]||'"'||otp, true); x := x || ' c1:' || coalesce(mi_quiz()->'partida'->>'acerte', 'nulo');
  PERFORM set_config('request.jwt.claims', '{"sub":"'||un||'"'||otp, true); x := x || ' n:' || coalesce(mi_quiz()->'partida'->>'acerte', 'nulo');
  r := r || E'\n' || CASE WHEN x = 'pregunta_en_curso/fuera_de_tiempo resultado[1]true{"chicas": null, "chicos": 50.0}{"aciertos": 1, "intentos": 1} o3:false o5:nulo c1:nulo n:true' THEN 'OK' ELSE 'MAL' END || ' 5 pregunta 1, opción más votada, aciertos y marcador: ' || x;
  r := r || E'\n' || CASE WHEN (SELECT array_agg(c ORDER BY c) FROM jsonb_object_keys(j) c) = ARRAY['acerte','conectados','fase','fin','ganador','inicio','marcador','mas_votadas','mi_respuesta','minimo','mis_puntos','numero','opciones','pregunta','responde','total'] THEN 'OK' ELSE 'MAL' END || ' 5b al navegador no llegan respuestas ni recuentos de respuestas';

  -- 6 · pregunta 2 (responden ellos 1,1,2,2,3: empate entre 1 y 2; ellas adivinan 1,2,2,3,3,1; N adivina 3)
  PERFORM set_config('request.jwt.claims', '{"sub":"'||adm||'"'||otp, true);
  PERFORM quiz_siguiente();
  UPDATE quiz_partidas SET pregunta_inicio = now() - interval '5 seconds', pregunta_fin = now() + interval '10 seconds' WHERE id = g;
  rc := ARRAY[1,2,2,3,3,1]; ro := ARRAY[1,1,2,2,3];
  FOR i IN 1..6 LOOP PERFORM set_config('request.jwt.claims', '{"sub":"'||uc[i]||'"'||otp, true); PERFORM quiz_responder(rc[i]); END LOOP;
  FOR i IN 1..5 LOOP PERFORM set_config('request.jwt.claims', '{"sub":"'||uo[i]||'"'||otp, true); PERFORM quiz_responder(ro[i]); END LOOP;
  PERFORM set_config('request.jwt.claims', '{"sub":"'||un||'"'||otp, true); PERFORM quiz_responder(3);
  UPDATE quiz_partidas SET pregunta_fin = now() - interval '1 second' WHERE id = g;
  PERFORM set_config('request.jwt.claims', '{"sub":"'||uc[2]||'"'||otp, true);
  j := mi_quiz()->'partida';
  x := (j->>'numero') || (j->>'responde') || (j->'mas_votadas')::text || (j->>'acerte') || (j->'marcador')::text;
  PERFORM set_config('request.jwt.claims', '{"sub":"'||uc[4]||'"'||otp, true); x := x || ' c4:' || (mi_quiz()->'partida'->>'acerte');
  r := r || E'\n' || CASE WHEN x = '2chicos[1, 2]true{"chicas": 66.7, "chicos": 50.0} c4:false' THEN 'OK' ELSE 'MAL' END || ' 6 pregunta 2, con empate valen las empatadas: ' || x;

  -- 7 · pregunta 3: el equipo que responde no contesta → nadie puntúa
  PERFORM set_config('request.jwt.claims', '{"sub":"'||adm||'"'||otp, true);
  PERFORM quiz_siguiente();
  UPDATE quiz_partidas SET pregunta_inicio = now() - interval '5 seconds', pregunta_fin = now() + interval '10 seconds' WHERE id = g;
  PERFORM set_config('request.jwt.claims', '{"sub":"'||uo[1]||'"'||otp, true); PERFORM quiz_responder(1);
  UPDATE quiz_partidas SET pregunta_fin = now() - interval '1 second' WHERE id = g;
  j := mi_quiz()->'partida';
  x := (j->'mas_votadas')::text || coalesce(j->>'acerte', 'nulo') || (j->'marcador')::text || (j->'mis_puntos')::text;
  r := r || E'\n' || CASE WHEN x = '[]nulo{"chicas": 66.7, "chicos": 50.0}{"aciertos": 1, "intentos": 1}' THEN 'OK' ELSE 'MAL' END || ' 7 sin respuestas del equipo que responde, nadie puntúa: ' || x;

  -- 8 · privacidad con la sesión de un jugador y sin sesión
  x := '';
  SET LOCAL ROLE authenticated;
  BEGIN SELECT count(*) INTO k FROM quiz_respuestas; x := x || 'respuestas LEGIBLES '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  SELECT count(*) INTO k FROM quiz_jugadores; IF k <> 1 THEN x := x || 'jugadores ajenos ' || k || ' '; END IF;
  SELECT count(*) INTO k FROM quiz_partidas; IF k <> 0 THEN x := x || 'partidas legibles '; END IF;
  SELECT count(*) INTO k FROM quiz_preguntas; IF k <> 0 THEN x := x || 'preguntas legibles '; END IF;
  UPDATE quiz_preguntas SET pregunta = 'ZZ cambiada' WHERE orden = 1; GET DIAGNOSTICS k = ROW_COUNT; IF k <> 0 THEN x := x || 'preguntas editables '; END IF;
  BEGIN PERFORM quiz_cerrar_pregunta(g); x := x || 'cerrar ABIERTO '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM quiz_finalizar(g); x := x || 'finalizar ABIERTO '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM quiz_vista(g, (SELECT perfil_disc_id FROM quiz_jugadores LIMIT 1)); x := x || 'vista ABIERTA '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM quiz_admin(); x := x || 'panel ABIERTO '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM quiz_empezar(); x := x || 'empezar ABIERTO '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM quiz_siguiente(); x := x || 'siguiente ABIERTO '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM quiz_terminar(); x := x || 'terminar ABIERTO '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM quiz_publicar(false); x := x || 'publicar ABIERTO '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  SET LOCAL ROLE anon;
  BEGIN PERFORM quiz_responder(1); x := x || 'anon responde '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM mis_partidas_quiz(); x := x || 'anon partidas '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN SELECT count(*) INTO k FROM quiz_jugadores; x := x || 'anon jugadores '; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RESET ROLE;
  r := r || E'\n' || CASE WHEN x = '' THEN 'OK' ELSE 'MAL' END || ' 8 privacidad: nadie lee respuestas, cada persona solo su puntuación y solo el equipo maneja la partida ' || x;

  -- 9 · terminar: gana quien más porcentaje acierta, se borran las respuestas y queda la puntuación
  PERFORM set_config('request.jwt.claims', '{"sub":"'||adm||'"'||otp, true);
  PERFORM quiz_terminar();
  SELECT count(*) INTO k FROM quiz_respuestas;
  PERFORM set_config('request.jwt.claims', '{"sub":"'||un||'"'||otp, true);
  j := mi_quiz();
  x := k || (j->'partida'->>'fase') || (j->'partida'->>'ganador') || (j->>'puede_entrar') || (j->'partida'->'mis_puntos')::text || (mis_partidas_quiz()->'partidas'->0->>'aciertos') || '/' || (mis_partidas_quiz()->'partidas'->0->>'intentos');
  r := r || E'\n' || CASE WHEN x = '0finalchicastrue{"aciertos": 1, "intentos": 2}1/2' THEN 'OK' ELSE 'MAL' END || ' 9 final, ganador, respuestas borradas y puntuación en «Mi perfil»: ' || x;

  -- 10 · segunda partida con empate (los dos equipos aciertan el 100 %)
  UPDATE quiz_partidas SET terminada_at = now() - interval '5 minutes' WHERE estado = 'terminada';
  FOR i IN 1..5 LOOP PERFORM set_config('request.jwt.claims', '{"sub":"'||uc[i]||'"'||otp, true); j := mi_quiz(true); END LOOP;
  FOR i IN 1..5 LOOP PERFORM set_config('request.jwt.claims', '{"sub":"'||uo[i]||'"'||otp, true); j := mi_quiz(true); END LOOP;
  x := j->'partida'->>'fase';
  PERFORM set_config('request.jwt.claims', '{"sub":"'||adm||'"'||otp, true);
  PERFORM quiz_empezar();
  SELECT id INTO g FROM quiz_partidas WHERE estado = 'jugando';
  FOR k IN 1..2 LOOP
    UPDATE quiz_partidas SET pregunta_inicio = now() - interval '5 seconds', pregunta_fin = now() + interval '10 seconds' WHERE id = g;
    FOR i IN 1..5 LOOP PERFORM set_config('request.jwt.claims', '{"sub":"'||uc[i]||'"'||otp, true); PERFORM quiz_responder(k); END LOOP;
    FOR i IN 1..5 LOOP PERFORM set_config('request.jwt.claims', '{"sub":"'||uo[i]||'"'||otp, true); PERFORM quiz_responder(k); END LOOP;
    UPDATE quiz_partidas SET pregunta_fin = now() - interval '1 second' WHERE id = g;
    PERFORM set_config('request.jwt.claims', '{"sub":"'||adm||'"'||otp, true);
    IF k = 1 THEN PERFORM quiz_siguiente(); END IF;
  END LOOP;
  PERFORM quiz_terminar();
  PERFORM set_config('request.jwt.claims', '{"sub":"'||uc[1]||'"'||otp, true);
  j := mi_quiz();
  x := x || (j->'partida'->>'ganador') || (j->'partida'->'marcador')::text || jsonb_array_length(mis_partidas_quiz()->'partidas');
  r := r || E'\n' || CASE WHEN x = 'salaempate{"chicas": 100.0, "chicos": 100.0}2' THEN 'OK' ELSE 'MAL' END || ' 10 segunda partida y empate: ' || x;

  -- 11 · ocultar: se vacía la sala y nadie juega
  j := mi_quiz(true);
  PERFORM set_config('request.jwt.claims', '{"sub":"'||adm||'"'||otp, true);
  PERFORM quiz_publicar(false);
  SELECT count(*) INTO k FROM quiz_partidas WHERE estado <> 'terminada';
  PERFORM set_config('request.jwt.claims', '{"sub":"'||uc[1]||'"'||otp, true);
  x := k || mi_quiz()::text || (mis_partidas_quiz()->>'publicado');
  r := r || E'\n' || CASE WHEN x = '0{"publicado": false}false' THEN 'OK' ELSE 'MAL' END || ' 11 al ocultar se cierra todo: ' || x;

  RAISE EXCEPTION 'INFORME (nada se guarda):%', r;
END $t$;
