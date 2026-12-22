import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, Gamepad2, Pencil, Play, SkipForward, Square, Users } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAccionQuiz, useGuardarPreguntaQuiz, usePreguntasQuiz, useQuizAdmin, type AccionQuiz, type PreguntaQuizAdmin } from "@/hooks/admin/useQuiz";
import { toast } from "@/hooks/use-toast";
import { equipoQueResponde, mensajeQuiz, pctQuiz, RUTA_QUIZ } from "@/lib/quiz";

const botonGrande = "inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl text-base font-body font-semibold disabled:opacity-40 disabled:cursor-not-allowed";

const FormularioPregunta = ({ inicial, onCerrar }: { inicial: PreguntaQuizAdmin; onCerrar: () => void }) => {
  const guardar = useGuardarPreguntaQuiz();
  const [datos, setDatos] = useState(inicial);
  const listo = datos.pregunta.trim().length >= 3 && datos.opciones.every((o) => o.trim());

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!listo) return;
    guardar.mutate(datos, {
      onSuccess: () => {
        toast({ title: "Pregunta guardada" });
        onCerrar();
      },
      onError: () => toast({ title: "No se ha podido guardar", description: "Inténtalo de nuevo.", variant: "destructive" }),
    });
  };

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="quiz-pregunta" className="font-body text-sm font-medium text-foreground">Pregunta</label>
        <Input id="quiz-pregunta" value={datos.pregunta} maxLength={200} onChange={(e) => setDatos({ ...datos, pregunta: e.target.value })} />
      </div>
      {datos.opciones.map((opcion, i) => (
        <div key={i} className="space-y-1.5">
          <label htmlFor={`quiz-opcion-${i}`} className="font-body text-sm font-medium text-foreground">Opción {i + 1}</label>
          <Input id={`quiz-opcion-${i}`} value={opcion} maxLength={60} onChange={(e) => setDatos({ ...datos, opciones: datos.opciones.map((o, j) => (j === i ? e.target.value : o)) })} />
        </div>
      ))}
      <DialogFooter>
        <button type="button" onClick={onCerrar} className="px-4 py-2 rounded-full text-sm font-body font-medium border border-border text-muted-foreground hover:text-foreground">Cancelar</button>
        <button type="submit" disabled={!listo || guardar.isPending} className="px-4 py-2 rounded-full text-sm font-body font-medium bg-foreground text-background disabled:opacity-50">
          {guardar.isPending ? "Guardando…" : "Guardar cambios"}
        </button>
      </DialogFooter>
    </form>
  );
};

/** Quiz en directo «Ellas contra ellos»: publicar u ocultar, llevar la partida con tres botones y editar las preguntas. */
const Quiz = () => {
  const { data: quiz, isLoading, isError } = useQuizAdmin();
  const { data: preguntas = [] } = usePreguntasQuiz();
  const accion = useAccionQuiz();
  const [editando, setEditando] = useState<PreguntaQuizAdmin | null>(null);

  // Segundos que quedan de la pregunta, con el reloj del servidor.
  const [ahora, setAhora] = useState(Date.now());
  useEffect(() => {
    const intervalo = window.setInterval(() => setAhora(Date.now()), 500);
    return () => window.clearInterval(intervalo);
  }, []);

  const hacer = (que: AccionQuiz) =>
    accion.mutate(que, { onError: (error) => toast({ title: "No se ha podido hacer", description: mensajeQuiz(error, "Inténtalo de nuevo en unos segundos."), variant: "destructive" }) });

  if (isLoading) return <p className="p-8 font-body text-sm text-muted-foreground">Cargando…</p>;
  if (isError || !quiz) return <p className="p-8 font-body text-sm text-rose-600">No se ha podido cargar el quiz. Recarga la página.</p>;

  const { conectados, minimo } = quiz;
  const jugando = quiz.numero > 0;
  const quedan = quiz.fin ? Math.max(0, Math.ceil((new Date(quiz.fin).getTime() - (ahora + quiz.desfase)) / 1000)) : 0;
  const enCurso = jugando && quiz.fase === "pregunta";
  const equiposListos = conectados.chicas >= minimo && conectados.chicos >= minimo;
  const ultima = quiz.numero >= quiz.total;
  const ocupado = accion.isPending;

  const estado = !quiz.publicado
    ? "El quiz está oculto: la página solo dice «Muy pronto» y nadie puede jugar."
    : !jugando
      ? equiposListos
        ? "Los dos equipos están completos. Pulsa «Empezar partida»."
        : `Esperando jugadores: hacen falta al menos ${minimo} personas conectadas en cada equipo.`
      : enCurso
        ? `Pregunta ${quiz.numero} de ${quiz.total} en marcha · quedan ${Math.min(quedan, 15)} segundos.`
        : ultima
          ? "Se acabó la última pregunta. Pulsa «Terminar» para enseñar el resultado final."
          : `Pregunta ${quiz.numero} de ${quiz.total} terminada. Pulsa «Siguiente pregunta».`;

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-4xl">
      <header>
        <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
          <Gamepad2 className="w-6 h-6 text-gold" /> Quiz
        </h1>
        <p className="font-body text-sm text-muted-foreground mt-1">
          «Ellas contra ellos» en directo · 10 preguntas de 15 segundos · se juega en <span className="text-foreground">{RUTA_QUIZ}</span>
        </p>
      </header>

      <section className={`border rounded-2xl p-5 space-y-4 ${quiz.publicado ? "border-emerald-300 bg-emerald-50" : "border-border bg-card"}`}>
        <p className="font-body text-sm text-foreground">
          <strong>{quiz.publicado ? "El quiz está PUBLICADO." : "El quiz está OCULTO."}</strong>{" "}
          {quiz.publicado ? "Se puede jugar y el enlace aparece en «Mi perfil»." : "La página solo dice «Muy pronto» y el enlace no aparece en «Mi perfil»."}
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button disabled={ocupado} className={`${botonGrande} w-full sm:w-auto ${quiz.publicado ? "bg-background border border-border text-foreground" : "bg-foreground text-background"}`}>
              {quiz.publicado ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />} {quiz.publicado ? "OCULTAR QUIZ" : "PUBLICAR QUIZ"}
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{quiz.publicado ? "¿Ocultar el quiz?" : "¿Publicar el quiz?"}</AlertDialogTitle>
              <AlertDialogDescription>
                {quiz.publicado
                  ? "La página volverá a decir «Muy pronto» y el enlace desaparecerá de «Mi perfil». Si hay una partida en marcha, se termina ahora."
                  : "Cualquier persona con su correo verificado podrá entrar en la sala, y el enlace aparecerá en «Mi perfil». No se envía ningún correo."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={() => hacer(quiz.publicado ? "ocultar" : "publicar")}>{quiz.publicado ? "Sí, ocultar" : "Sí, publicar"}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>

      <section className="border border-border rounded-2xl p-5 space-y-5 bg-card">
        <p role="status" className="font-body text-base font-medium text-foreground">{estado}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <button onClick={() => hacer("empezar")} disabled={ocupado || !quiz.publicado || jugando || !equiposListos} className={`${botonGrande} bg-foreground text-background`}>
            <Play className="w-5 h-5" /> Empezar partida
          </button>
          <button onClick={() => hacer("siguiente")} disabled={ocupado || !jugando || enCurso || ultima} className={`${botonGrande} bg-foreground text-background`}>
            <SkipForward className="w-5 h-5" /> Siguiente pregunta
          </button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button disabled={ocupado || !jugando} className={`${botonGrande} border border-border text-foreground`}>
                <Square className="w-5 h-5" /> Terminar
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>¿Terminar la partida?</AlertDialogTitle>
                <AlertDialogDescription>
                  {ultima && !enCurso ? "Todos verán el equipo ganador y su puntuación." : `Quedan preguntas por jugar (va por la ${quiz.numero} de ${quiz.total}). Si terminas ahora, se enseña el resultado con lo jugado hasta aquí.`}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={() => hacer("terminar")}>Sí, terminar</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        <dl className="grid gap-3 sm:grid-cols-2">
          {(["chicas", "chicos"] as const).map((equipo) => (
            <div key={equipo} className="border border-border rounded-xl px-4 py-3">
              <dt className="flex items-center gap-2 font-body text-sm text-muted-foreground"><Users className="w-4 h-4" /> {equipo === "chicas" ? "Ellas" : "Ellos"} · personas conectadas</dt>
              <dd className="font-display text-3xl font-bold text-foreground tabular-nums">{conectados[equipo]}</dd>
              <dd className="font-body text-xs text-muted-foreground">
                {jugando ? `Marcador: ${pctQuiz(quiz.marcador[equipo])} de aciertos` : conectados[equipo] >= minimo ? "Equipo completo" : `Faltan ${minimo - conectados[equipo]} para empezar`}
              </dd>
            </div>
          ))}
        </dl>
        {conectados.otros > 0 && (
          <p className="font-body text-xs text-muted-foreground">Además, {conectados.otros} {conectados.otros === 1 ? "persona no binaria o de otro género, que adivina siempre y tiene puntuación propia" : "personas no binarias o de otro género, que adivinan siempre y tienen puntuación propia"}.</p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-foreground">Preguntas</h2>
        <p className="font-body text-sm text-muted-foreground">Los cambios valen para la siguiente partida que empiece.</p>
        <ol className="border border-border rounded-2xl bg-card divide-y divide-border">
          {preguntas.map((p) => (
            <li key={p.orden} className="flex items-start gap-3 px-4 py-3">
              <span className="font-body text-sm text-muted-foreground tabular-nums w-6 pt-0.5">{p.orden}.</span>
              <div className="flex-1 min-w-0">
                <p className="font-body text-sm text-foreground">{p.pregunta}</p>
                <p className="font-body text-xs text-muted-foreground mt-0.5">{p.opciones.join(" · ")}</p>
                <p className="font-body text-xs text-muted-foreground mt-0.5">Responden {equipoQueResponde(p.orden) === "chicas" ? "ellas" : "ellos"} y adivinan {equipoQueResponde(p.orden) === "chicas" ? "ellos" : "ellas"}</p>
              </div>
              <button onClick={() => setEditando({ ...p, opciones: [...p.opciones] })} aria-label={`Editar la pregunta ${p.orden}`} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted">
                <Pencil className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ol>
      </section>

      <Dialog open={!!editando} onOpenChange={(abierto) => !abierto && setEditando(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar pregunta {editando?.orden}</DialogTitle>
            <DialogDescription>Una pregunta con tres opciones.</DialogDescription>
          </DialogHeader>
          {editando && <FormularioPregunta key={editando.orden} inicial={editando} onCerrar={() => setEditando(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Quiz;
