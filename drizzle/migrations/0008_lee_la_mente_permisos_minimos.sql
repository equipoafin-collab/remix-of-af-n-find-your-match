-- «Lee la mente»: las tablas nuevas nacen con permisos por defecto para visitantes; se quitan todos.
-- Solo queda la lectura de jugadores para personas con sesión, que la regla de acceso limita al equipo administrador.
REVOKE ALL ON public.juego_jugadores, public.juego_dispositivos FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.juego_jugadores TO authenticated;
