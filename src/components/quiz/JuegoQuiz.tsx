import { useEffect, useState } from "react";
import { Check, Download, Loader2, Share2, Trophy, Users } from "lucide-react";
import { entregarFichero, puedeCompartir } from "@/lib/descargas";
import { crearImagenQuiz } from "@/lib/imagenResultado";
import { adivina, NOMBRE_EQUIPO, pctQuiz, SEGUNDOS_PREGUNTA, titularGanadorQuiz, type VistaPartida } from "@/lib/quiz";

const tarjeta = "rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]";
const boton = "inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 font-body text-sm text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60";
const botonSecundario = "inline-flex items-center justify-center gap-2 rounded-full border border-border px-6 py-3 font-body text-sm text-foreground transition-colors hover:bg-muted disabled:opacity-60";
const rotulo = "font-body text-xs uppercase tracking-[0.2em] text-gold-texto";

interface Props {
  vista: VistaPartida;
  genero: string | null;
  /** Diferencia entre el reloj del servidor y el de este dispositivo, en milisegundos. */
  desfase?: number;
  onResponder: (opcion: number) => void;
  errorRespuesta?: string | null;
  /** Volver a la sala tras el final. */
  onOtra?: () => void;
  /** En la demo no hay equipo al mando: quien juega pulsa los botones. */
  demo?: { onEmpezar: () => void; onSiguiente: () => void };
}

/** Hora del servidor, al día cuatro veces por segundo mientras hay una pregunta abierta. */
function useReloj(desfase: number, activo: boolean) {
  const [ahora, setAhora] = useState(() => Date.now() + desfase);
  useEffect(() => {
    setAhora(Date.now() + desfase);
    if (!activo) return;
    const intervalo = window.setInterval(() => setAhora(Date.now() + desfase), 250);
    return () => window.clearInterval(intervalo);
  }, [desfase, activo]);
  return ahora;
}

const Marcador = ({ vista }: { vista: VistaPartida }) => (
  <dl className="grid grid-cols-2 gap-3" aria-label="Marcador: porcentaje de aciertos de cada equipo">
    {(["chicas", "chicos"] as const).map((equipo) => (
      <div key={equipo} className="rounded-xl border border-border bg-background px-4 py-3 text-center">
        <dt className="font-body text-xs uppercase tracking-[0.2em] text-muted-foreground">{equipo === "chicas" ? "Ellas" : "Ellos"}</dt>
        <dd className="font-display text-3xl text-foreground tabular-nums">{pctQuiz(vista.marcador[equipo])}</dd>
        <dd className="font-body text-xs text-muted-foreground">de aciertos</dd>
      </div>
    ))}
  </dl>
);

const Sala = ({ vista, demo }: Pick<Props, "vista" | "demo">) => {
  const { conectados, minimo } = vista;
  const listos = conectados.chicas >= minimo && conectados.chicos >= minimo;
  return (
    <section className={`${tarjeta} space-y-5`}>
      <div className="space-y-2">
        <p className={rotulo}>Sala de espera</p>
        <h2 className="font-display text-3xl leading-tight">{listos ? "Todo listo: la partida empieza enseguida" : "Esperando a que llegue más gente"}</h2>
        <p className="font-body text-base leading-relaxed text-muted-foreground">
          Son 10 preguntas de 15 segundos. Un equipo responde lo que piensa y el otro adivina qué dirá la mayoría. No cierres esta página.
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-3">
        {(["chicas", "chicos"] as const).map((equipo) => (
          <div key={equipo} className="rounded-xl border border-border bg-background px-4 py-3">
            <dt className="flex items-center gap-2 font-body text-sm text-muted-foreground"><Users className="h-4 w-4 text-gold-texto" aria-hidden="true" /> {equipo === "chicas" ? "Ellas" : "Ellos"}</dt>
            <dd className="font-display text-3xl text-foreground tabular-nums">{conectados[equipo]}</dd>
            <dd className="font-body text-xs text-muted-foreground">{conectados[equipo] >= minimo ? "equipo completo" : `faltan ${minimo - conectados[equipo]} para empezar`}</dd>
          </div>
        ))}
      </dl>
      {demo ? (
        <button type="button" onClick={demo.onEmpezar} className={`${boton} w-full sm:w-auto`}>Empezar partida</button>
      ) : (
        <p role="status" className="font-body text-sm text-muted-foreground">
          Hacen falta al menos {minimo} personas por equipo. La partida la pone en marcha el equipo de Afín.
        </p>
      )}
    </section>
  );
};

const Pregunta = ({ vista, genero, desfase = 0, onResponder, errorRespuesta }: Props) => {
  const ahora = useReloj(desfase, true);
  const [elegida, setElegida] = useState<{ numero: number; opcion: number } | null>(null);
  const inicio = new Date(vista.inicio ?? 0).getTime();
  const fin = new Date(vista.fin ?? 0).getTime();
  const preparando = ahora < inicio;
  const terminada = ahora >= fin;
  const quedan = Math.max(0, Math.ceil((fin - ahora) / 1000));
  const marcada = elegida?.numero === vista.numero ? elegida.opcion : vista.mi_respuesta;
  const adivino = adivina(genero, vista.numero);
  const responde = vista.responde ? NOMBRE_EQUIPO[vista.responde] : "";

  const elegir = (opcion: number) => {
    setElegida({ numero: vista.numero, opcion });
    onResponder(opcion);
  };

  return (
    <section className={`${tarjeta} space-y-5`}>
      <div className="flex items-baseline justify-between gap-3">
        <p className={rotulo}>Pregunta {vista.numero} de {vista.total}</p>
        <p className="font-display text-2xl tabular-nums text-foreground" role="timer" aria-label="Segundos que quedan">
          {preparando ? `Empieza en ${Math.ceil((inicio - ahora) / 1000)}` : `${quedan} s`}
        </p>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="h-full rounded-full bg-primary transition-[width] duration-300 ease-linear" style={{ width: `${preparando ? 100 : Math.max(0, Math.min(100, ((fin - ahora) / (SEGUNDOS_PREGUNTA * 1000)) * 100))}%` }} />
      </div>
      <div className="space-y-2">
        <h2 className="font-display text-3xl leading-tight">{vista.pregunta}</h2>
        <p className="font-body text-base leading-relaxed text-gold-texto">
          {adivino ? `Adivina: ¿qué dirá la mayoría de ${responde}?` : "Responde lo que piensas tú."}
        </p>
      </div>
      <div className="grid gap-2">
        {vista.opciones.map((opcion, i) => {
          const activa = marcada === i + 1;
          return (
            <button
              key={opcion} type="button" disabled={preparando || terminada} aria-pressed={activa} onClick={() => elegir(i + 1)}
              className={`flex min-h-14 items-center gap-3 rounded-xl border px-4 py-3 text-left font-body text-base transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 ${
                activa ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:border-primary/60"
              }`}
            >
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${activa ? "border-primary-foreground" : "border-muted-foreground/60"}`} aria-hidden="true">
                {activa && <Check className="h-3.5 w-3.5" />}
              </span>
              {opcion}
            </button>
          );
        })}
      </div>
      <p role="status" className="min-h-5 font-body text-sm text-muted-foreground">
        {errorRespuesta
          ? errorRespuesta
          : preparando
            ? "¡Preparados!"
            : terminada
              ? "¡Tiempo! Contando respuestas…"
              : marcada
                ? "Respuesta guardada. Puedes cambiarla mientras quede tiempo."
                : "Toca una opción antes de que se acabe el tiempo."}
      </p>
    </section>
  );
};

const lista = (textos: string[]) => (textos.length <= 1 ? textos.join("") : `${textos.slice(0, -1).join(", ")} y ${textos[textos.length - 1]}`);

const Resultado = ({ vista, genero, demo }: Props) => {
  const responde = vista.responde ? NOMBRE_EQUIPO[vista.responde] : "";
  const top = (vista.mas_votadas ?? []).map((n) => `«${vista.opciones[n - 1]}»`);
  const adivino = adivina(genero, vista.numero);
  const ultima = vista.numero >= vista.total;
  return (
    <section className={`${tarjeta} space-y-5`}>
      <div className="space-y-2">
        <p className={rotulo}>Pregunta {vista.numero} de {vista.total} · resultado</p>
        <h2 className="font-display text-2xl leading-tight">{vista.pregunta}</h2>
      </div>
      <div className="space-y-1 rounded-xl border border-border bg-background px-4 py-4">
        {top.length === 0 ? (
          <p className="font-body text-base text-foreground">Nadie de {responde} respondió a tiempo: esta pregunta no puntúa.</p>
        ) : (
          <>
            <p className="font-body text-sm text-muted-foreground">{top.length === 1 ? `La opción más votada por ${responde}` : `Empate entre las más votadas por ${responde}`}</p>
            <p className="font-display text-2xl text-foreground">{lista(top)}</p>
          </>
        )}
      </div>
      <p role="status" className="font-display text-xl text-gold-texto">
        {!adivino
          ? "Esta vez respondía tu equipo."
          : top.length === 0
            ? "Nadie suma punto."
            : vista.acerte === true
              ? "¡Acertaste! Sumas un punto."
              : vista.acerte === false
                ? "Esta vez no acertaste."
                : "No respondiste a tiempo."}
      </p>
      <Marcador vista={vista} />
      {demo ? (
        <button type="button" onClick={demo.onSiguiente} className={`${boton} w-full sm:w-auto`}>{ultima ? "Terminar" : "Siguiente pregunta"}</button>
      ) : (
        <p className="font-body text-sm text-muted-foreground">{ultima ? "Era la última pregunta. Enseguida, el resultado final." : "Enseguida llega la siguiente pregunta."}</p>
      )}
    </section>
  );
};

const NOMBRE_IMAGEN = "afin-quiz-ellas-contra-ellos.png";

const Final = ({ vista, onOtra, demo }: Props) => {
  const { aciertos, intentos } = vista.mis_puntos;
  const titular = titularGanadorQuiz(vista.ganador);
  const puntuacion = intentos > 0 ? `Acerté ${aciertos} de ${intentos}` : null;
  const [imagen, setImagen] = useState<Blob | null>(null);
  const [chicas, chicos] = [pctQuiz(vista.marcador.chicas), pctQuiz(vista.marcador.chicos)];
  const esDemo = !!demo;

  // La imagen se prepara al llegar al final: el botón de compartir tiene que actuar en el mismo toque.
  useEffect(() => {
    let vigente = true;
    crearImagenQuiz({ titular, marcador: { chicas, chicos }, puntuacion, demo: esDemo })
      .then((blob) => vigente && setImagen(blob))
      .catch(() => undefined);
    return () => { vigente = false; };
  }, [titular, chicas, chicos, puntuacion, esDemo]);
  const compartible = !!imagen && puedeCompartir(imagen, NOMBRE_IMAGEN);

  return (
    <section className={`${tarjeta} space-y-5`}>
      <div className="space-y-2">
        <p className={rotulo}>Final de la partida</p>
        <h2 className="flex items-center gap-3 font-display text-4xl leading-tight">
          {vista.ganador && vista.ganador !== "empate" && <Trophy className="h-8 w-8 shrink-0 text-gold-texto" aria-hidden="true" />} {titular}
        </h2>
      </div>
      <Marcador vista={vista} />
      <div className="rounded-xl border border-border bg-background px-4 py-4">
        <p className="font-body text-sm text-muted-foreground">Tu puntuación</p>
        <p className="font-display text-2xl text-foreground">
          {intentos > 0 ? `${aciertos} de ${intentos} ${intentos === 1 ? "acierto" : "aciertos"}` : "No llegaste a adivinar ninguna"}
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" disabled={!imagen} onClick={() => imagen && entregarFichero(imagen, NOMBRE_IMAGEN, "Ellas contra ellos · Afín")} className={boton}>
          {!imagen ? <Loader2 className="h-4 w-4 animate-spin" /> : compartible ? <Share2 className="h-4 w-4" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
          {compartible ? "Compartir resultado" : "Descargar resultado"}
        </button>
        {onOtra && <button type="button" onClick={onOtra} className={botonSecundario}>Jugar otra partida</button>}
      </div>
    </section>
  );
};

/** La partida del quiz en directo, tal como la ve una persona: sala, pregunta, resultado y final. La usa también la demo. */
const JuegoQuiz = (props: Props) => {
  const { fase } = props.vista;
  return fase === "sala" ? <Sala vista={props.vista} demo={props.demo} />
    : fase === "pregunta" ? <Pregunta key={props.vista.numero} {...props} />
    : fase === "resultado" ? <Resultado {...props} />
    : <Final {...props} />;
};

export default JuegoQuiz;
