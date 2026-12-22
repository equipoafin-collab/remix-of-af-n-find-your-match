-- Prueba de «Lee la mente» sin test DISC: datos y voto con el formulario, un voto por correo, nada se cambia ni se
-- muestra al repetir un correo, llave de dispositivo, sesión por enlace, lectura solo del equipo y test DISC intacto.
-- NO GUARDA NADA: crea sus propios datos, comprueba y termina a propósito con un error que deshace todo y lleva el
-- informe. Cada línea debe empezar por OK.
DO $t$
DECLARE
  r text := '';
  p uuid; a uuid := gen_random_uuid(); adm uuid;
  l1 text; l2 text; l3 text; x text; k integer; j jsonb; n0 integer;
  otp text := ',"role":"authenticated","amr":[{"method":"otp","timestamp":1}]}';
BEGIN
  INSERT INTO encuestas (semana, pregunta, opciones, abre_at, cierra_at) VALUES ('2026-11-23','ZZ', ARRAY['Uno','Dos','Tres'], now()-interval '1 hour', now()+interval '1 day') RETURNING id INTO p;
  PERFORM set_config('request.jwt.claims', '', true);

  -- 1 formulario: guarda datos y voto
  l1 := juego_guardar(' Ana@Ejemplo-zz.com ', '+34 600 000 001', 'chica', true, true, 'v1', true, p, 1, 2);
  SELECT count(*) INTO k FROM juego_jugadores WHERE email = 'ana@ejemplo-zz.com' AND telefono = '+34600000001' AND genero = 'chica' AND novedades AND novedades_at IS NOT NULL AND privacidad_version = 'v1';
  r := r || E'\n' || CASE WHEN length(l1) = 64 AND k = 1 THEN 'OK' ELSE 'MAL' END || ' 1a datos guardados y llave devuelta';
  SELECT count(*) INTO k FROM encuesta_votos v JOIN perfiles_disc d ON d.id = v.perfil_disc_id WHERE v.encuesta_id = p AND d.email = 'ana@ejemplo-zz.com' AND v.genero = 'chica' AND v.respuesta = 1 AND v.prediccion_chicos = 2 AND v.prediccion_chicas IS NULL;
  r := r || E'\n' || CASE WHEN k = 1 THEN 'OK' ELSE 'MAL' END || ' 1b voto guardado con su sexo y su predicción';
  SELECT count(*) INTO k FROM juego_dispositivos WHERE llave_hash = l1;
  r := r || E'\n' || CASE WHEN k = 0 THEN 'OK' ELSE 'MAL' END || ' 1c la llave no se guarda en claro';

  -- 2 mismo correo desde otro dispositivo con otros datos: nada cambia, respuesta igual de forma
  l2 := juego_guardar('ana@ejemplo-zz.com', '+34611111111', 'chico', true, true, 'v1', false, p, 3, 3);
  SELECT count(*) INTO k FROM juego_jugadores WHERE email = 'ana@ejemplo-zz.com' AND telefono = '+34600000001' AND genero = 'chica' AND novedades;
  r := r || E'\n' || CASE WHEN length(l2) = 64 AND l2 <> l1 AND k = 1 THEN 'OK' ELSE 'MAL' END || ' 2a correo repetido: datos intactos y misma forma de respuesta';
  SELECT count(*) INTO k FROM encuesta_votos v WHERE v.encuesta_id = p;
  SELECT respuesta::text INTO x FROM encuesta_votos v WHERE v.encuesta_id = p;
  r := r || E'\n' || CASE WHEN k = 1 AND x = '1' THEN 'OK' ELSE 'MAL' END || ' 2b un solo voto por correo y pregunta, el primero';

  -- 3 llave del dispositivo
  r := r || E'\n' || CASE WHEN juego_dispositivo(l1) = 'chica' AND juego_dispositivo('nada') IS NULL AND juego_dispositivo(NULL) IS NULL THEN 'OK' ELSE 'MAL' END || ' 3a la llave solo devuelve el sexo';
  PERFORM juego_votar(l1, p, 2, 1);
  SELECT respuesta::text INTO x FROM encuesta_votos v WHERE v.encuesta_id = p;
  r := r || E'\n' || CASE WHEN x = '1' THEN 'OK' ELSE 'MAL' END || ' 3b votar otra vez con la llave no duplica ni cambia';
  BEGIN PERFORM juego_votar('falsa', p, 1, 1); x := 'pasa'; EXCEPTION WHEN OTHERS THEN x := SQLERRM; END;
  r := r || E'\n' || CASE WHEN x = 'llave_no_valida' THEN 'OK' ELSE 'MAL' END || ' 3c llave falsa rechazada (' || x || ')';

  -- 4 validaciones
  BEGIN PERFORM juego_guardar('b@ejemplo-zz.com', '+34 123', 'chico', true, true, 'v1', false, p, 1, 1); x := 'pasa'; EXCEPTION WHEN OTHERS THEN x := SQLERRM; END;
  r := r || E'\n' || CASE WHEN x = 'telefono_no_valido' THEN 'OK' ELSE 'MAL' END || ' 4a teléfono (' || x || ')';
  BEGIN PERFORM juego_guardar('b@ejemplo-zz.com', '+34600000002', 'chico', false, true, 'v1', false, p, 1, 1); x := 'pasa'; EXCEPTION WHEN OTHERS THEN x := SQLERRM; END;
  r := r || E'\n' || CASE WHEN x = 'menor_de_edad' THEN 'OK' ELSE 'MAL' END || ' 4b mayor de edad (' || x || ')';
  BEGIN PERFORM juego_guardar('b@ejemplo-zz.com', '+34600000002', 'chico', true, false, 'v1', false, p, 1, 1); x := 'pasa'; EXCEPTION WHEN OTHERS THEN x := SQLERRM; END;
  r := r || E'\n' || CASE WHEN x = 'privacidad_no_aceptada' THEN 'OK' ELSE 'MAL' END || ' 4c privacidad (' || x || ')';
  BEGIN PERFORM juego_guardar('no-es-correo', '+34600000002', 'chico', true, true, 'v1', false, p, 1, 1); x := 'pasa'; EXCEPTION WHEN OTHERS THEN x := SQLERRM; END;
  r := r || E'\n' || CASE WHEN x = 'correo_no_valido' THEN 'OK' ELSE 'MAL' END || ' 4d correo (' || x || ')';
  BEGIN PERFORM juego_guardar('b@ejemplo-zz.com', '+34600000002', 'otro', true, true, 'v1', false, p, 1, 1); x := 'pasa'; EXCEPTION WHEN OTHERS THEN x := SQLERRM; END;
  r := r || E'\n' || CASE WHEN x = 'genero_no_valido' THEN 'OK' ELSE 'MAL' END || ' 4e sexo (' || x || ')';
  BEGIN PERFORM juego_guardar('b@ejemplo-zz.com', '+34600000002', 'chico', true, true, 'v1', false, gen_random_uuid(), 1, 1); x := 'pasa'; EXCEPTION WHEN OTHERS THEN x := SQLERRM; END;
  SELECT count(*) INTO k FROM juego_jugadores WHERE email = 'b@ejemplo-zz.com';
  r := r || E'\n' || CASE WHEN x = 'encuesta_cerrada' AND k = 0 THEN 'OK' ELSE 'MAL' END || ' 4f sin pregunta abierta no se guarda nada (' || x || ')';

  -- 5 correo que ya tenía perfil del test: el perfil no se toca
  INSERT INTO perfiles_disc (email, nombre, genero) VALUES ('disc@ejemplo-zz.com', 'Zeta', 'no_binario');
  l3 := juego_guardar('disc@ejemplo-zz.com', '+447911123456', 'chico', true, true, 'v1', false, p, 2, 2);
  SELECT count(*) INTO k FROM perfiles_disc d JOIN juego_jugadores g ON g.perfil_disc_id = d.id WHERE d.email = 'disc@ejemplo-zz.com' AND d.nombre = 'Zeta' AND d.genero = 'no_binario' AND d.consentimiento_datos_at IS NULL AND g.genero = 'chico' AND g.telefono = '+447911123456' AND NOT g.novedades;
  r := r || E'\n' || CASE WHEN k = 1 THEN 'OK' ELSE 'MAL' END || ' 5 perfil del test intacto y jugador aparte';

  -- 6 el test DISC se sigue guardando, también con el correo de una jugadora
  SELECT count(*) INTO n0 FROM disc_results;
  BEGIN
    INSERT INTO disc_results SELECT (jsonb_populate_record(NULL::disc_results, to_jsonb(d) || jsonb_build_object('id', gen_random_uuid(), 'email', 'ana@ejemplo-zz.com', 'created_at', now()))).* FROM (SELECT * FROM disc_results ORDER BY created_at DESC LIMIT 1) d;
    x := 'guardado';
  EXCEPTION WHEN OTHERS THEN x := SQLERRM; END;
  SELECT count(*) - n0 INTO k FROM disc_results;
  r := r || E'\n' || CASE WHEN k = 1 THEN 'OK' ELSE 'MAL' END || ' 6 test DISC guardado como antes (' || x || ')';

  -- 7 con sesión por enlace: juega sin test ni fecha de nacimiento y puede cambiar su voto
  UPDATE perfiles_disc SET user_id = a WHERE email = 'ana@ejemplo-zz.com';
  PERFORM set_config('request.jwt.claims', '{"sub":"'||a||'"'||otp, true);
  j := mi_encuesta();
  r := r || E'\n' || CASE WHEN j->>'estado' = 'ok' AND j->>'genero' = 'chica' AND j->'abierta'->'mi_voto'->>'respuesta' = '1' THEN 'OK' ELSE 'MAL' END || ' 7a sesión: ve la pregunta directamente (' || (j->>'estado') || ')';
  PERFORM votar_encuesta(p, 3, 1, NULL);
  SELECT respuesta::text || '/' || prediccion_chicos::text INTO x FROM encuesta_votos v JOIN perfiles_disc d ON d.id = v.perfil_disc_id WHERE v.encuesta_id = p AND d.email = 'ana@ejemplo-zz.com';
  SELECT count(*) INTO k FROM encuesta_votos v WHERE v.encuesta_id = p;
  r := r || E'\n' || CASE WHEN x = '3/1' AND k = 2 THEN 'OK' ELSE 'MAL' END || ' 7b sesión: cambia su voto sin duplicar (' || x || ')';
  PERFORM set_config('request.jwt.claims', '', true);
  j := mi_encuesta();
  r := r || E'\n' || CASE WHEN j->>'estado' = 'sin_sesion' AND j->'abierta'->'mi_voto' = 'null'::jsonb AND j->>'genero' IS NULL THEN 'OK' ELSE 'MAL' END || ' 7c sin sesión no se ve ningún voto';

  -- 8 quién puede leer
  r := r || E'\n' || CASE WHEN NOT has_table_privilege('anon', 'public.juego_jugadores', 'select') AND NOT has_table_privilege('anon', 'public.juego_dispositivos', 'select')
    AND NOT has_table_privilege('authenticated', 'public.juego_dispositivos', 'select') AND NOT has_table_privilege('authenticated', 'public.juego_jugadores', 'insert,update,delete') THEN 'OK' ELSE 'MAL' END || ' 8a sin permisos de lectura para visitantes ni de escritura para nadie';
  PERFORM set_config('request.jwt.claims', '{"sub":"'||a||'"'||otp, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO k FROM juego_jugadores;
  RESET ROLE;
  r := r || E'\n' || CASE WHEN k = 0 THEN 'OK' ELSE 'MAL' END || ' 8b una persona con sesión no ve jugadores (' || k || ')';
  SELECT user_id INTO adm FROM user_roles WHERE role = 'admin' LIMIT 1;
  PERFORM set_config('request.jwt.claims', '{"sub":"'||adm||'"'||otp, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO k FROM juego_jugadores WHERE email LIKE '%@ejemplo-zz.com';
  RESET ROLE;
  r := r || E'\n' || CASE WHEN k = 2 THEN 'OK' ELSE 'MAL' END || ' 8c el equipo sí los ve (' || k || ')';

  RAISE EXCEPTION 'INFORME (nada se guarda):%', r;
END $t$;
