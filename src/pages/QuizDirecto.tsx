import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Loader2, LogOut } from "lucide-react";
import AfinLogo from "@/components/AfinLogo";
import CompletarDatos from "@/components/perfil/CompletarDatos";
import PedirEnlace from "@/components/perfil/PedirEnlace";
import JuegoQuiz from "@/components/quiz/JuegoQuiz";
import { supabase } from "@/integrations/supabase/client";
import { useSesion } from "@/hooks/cliente/useMiArea";
import { useEntrarQuiz, useMiQuiz, useResponderQuiz } from "@/hooks/useQuiz";
import { mensajeQuiz, RUTA_QUIZ } from "@/lib/quiz";

const tarjeta = "rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]";
const boton = "inline-flex items-center justify-center gap-2 afin-postit afin-postit-2 min-h-12 rounded-full bg-primary px-7 py-3.5 font-body text-base text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60";
const rotulo = "font-body text-xs uppercase tracking-[0.2em] text-gold-texto";

/** Quiz en directo «Ellas contra ellos». Oculto, solo dice «Muy pronto»; publicado, juega quien entra con su correo. */
const QuizDirecto = () => {
  const sesion = useSesion();
  const userId = sesion?.user.id;
  const { data, isLoading, isError, refetch } = useMiQuiz(userId, sesion !== undefined);
  const responder = useResponderQuiz(userId);
  const entrar = useEntrarQuiz(userId);
  const cargando = sesion === undefined || isLoading;
  const publicado = data?.publicado === true ? data : null;
  const partida = publicado?.estado === "ok" ? publicado.partida : null;

  // Al acabarse el tiempo de la pregunta se pide el resultado sin esperar a la siguiente consulta.
  const fin = partida?.fase === "pregunta" ? partida.fin : null;
  const desfase = data?.desfase ?? 0;
  useEffect(() => {
    if (!fin) return;
    const espera = new Date(fin).getTime() - (Date.now() + desfase) + 300;
    const temporizador = window.setTimeout(() => refetch(), Math.max(0, espera));
    return () => window.clearTimeout(temporizador);
  }, [fin, desfase, refetch]);

  return (
    <main className="afin-home min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-5 py-5">
        <Link to="/" aria-label="Afín · Inicio" className="text-3xl"><AfinLogo /></Link>
        {publicado && (
          <nav className="flex items-center gap-5 font-body text-sm text-muted-foreground">
            <Link to="/mi-perfil" className="transition-colors hover:text-foreground">Mi perfil</Link>
            {sesion && (
              <button type="button" onClick={() => supabase.auth.signOut()} className="inline-flex items-center gap-2 transition-colors hover:text-foreground">
                <LogOut className="h-4 w-4" aria-hidden="true" /> Salir
              </button>
            )}
          </nav>
        )}
      </header>

      <div className="mx-auto max-w-2xl space-y-6 px-5 pb-16 pt-2">
        {cargando ? (
          <p className="flex items-center justify-center gap-2 py-20 font-body text-sm text-muted-foreground" aria-busy="true">
            <Loader2 className="h-4 w-4 animate-spin" /> Cargando…
          </p>
        ) : isError || !data ? (
          <p role="alert" className={`${tarjeta} font-body text-sm text-muted-foreground`}>No hemos podido cargar el quiz. Recarga la página en unos segundos.</p>
        ) : !publicado ? (
          <div className="space-y-3 py-24 text-center">
            <p className={rotulo}>Ellas contra ellos</p>
            <h1 className="font-display text-5xl leading-tight sm:text-6xl">Muy pronto</h1>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <p className={rotulo}>Quiz en directo</p>
              <h1 className="font-display text-4xl leading-tight sm:text-5xl">Ellas contra ellos</h1>
            </div>
            {publicado.estado === "sin_sesion" || publicado.estado === "necesita_enlace" ? (
              <PedirEnlace conSesion={!!sesion} destino={RUTA_QUIZ} rotulo="Para jugar" para="jugar" nivel={2} />
            ) : publicado.estado === "sin_test" ? (
              <section className={`${tarjeta} space-y-3`}>
                <p className="font-body text-base leading-relaxed text-muted-foreground">Para jugar necesitamos tu test: son 9 preguntas y 2 minutos, y con él guardamos tu género y tu edad.</p>
                <Link to="/quiz" className={boton}>Hacer el test</Link>
              </section>
            ) : publicado.estado === "faltan_datos" && userId ? (
              <section className={tarjeta}><CompletarDatos faltan={publicado.faltan} userId={userId} para="jugar" soloMayores="El quiz es solo para mayores de 18 años." /></section>
            ) : publicado.estado === "menor" ? (
              <p role="alert" className={`${tarjeta} font-body text-base text-muted-foreground`}>El quiz es solo para mayores de 18 años.</p>
            ) : partida ? (
              <JuegoQuiz
                vista={partida}
                genero={publicado.genero ?? null}
                desfase={desfase}
                onResponder={(opcion) => responder.mutate(opcion)}
                errorRespuesta={responder.isError ? mensajeQuiz(responder.error, "No hemos podido guardar tu respuesta. Vuelve a tocarla.") : null}
                onOtra={publicado.puede_entrar ? () => entrar.mutate() : undefined}
              />
            ) : null}
          </>
        )}
      </div>
    </main>
  );
};

export default QuizDirecto;
