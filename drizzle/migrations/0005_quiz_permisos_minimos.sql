-- Quiz en directo: permisos mínimos sobre sus tablas. Las reglas de acceso ya lo impedían; así, además, quien no
-- ha entrado no puede ni consultarlas y nadie puede tocar las respuestas fuera de las funciones del quiz.
REVOKE ALL ON public.quiz_respuestas FROM anon, authenticated;
REVOKE ALL ON public.quiz_partidas, public.quiz_jugadores, public.quiz_preguntas FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.quiz_partidas, public.quiz_jugadores FROM authenticated;
REVOKE INSERT, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.quiz_preguntas FROM authenticated;
