import { useMemo, useState } from "react";
import { ArrowRight, Lightbulb, Mail, MessagesSquare, RotateCcw } from "lucide-react";
import AfinLogo from "@/components/AfinLogo";
import { useNoIndexar } from "@/hooks/useNoIndexar";
import { correoLunes, correoPista, correoResultado, type Correo } from "@/lib/correosEncuesta";
import { calcularResultado, fechaHoraMadrid, resumenHistorial, votoConAciertos, type Voto } from "@/lib/encuesta";
import { ENCUESTA_DEMO, historialDemo, PISTA_DEMO, votosDemo } from "@/lib/encuestaDemo";
import { Cerrada, FormularioVoto } from "./Encuesta";
import { HistorialEncuestas } from "./MiPerfil";

const tarjeta = "rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]";
const boton = "inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 font-body text-sm text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60";
const rotulo = "font-body text-xs uppercase tracking-[0.2em] text-gold-texto";

const PASOS = ["Lunes", "Miércoles", "Domingo", "Mi perfil"] as const;
const EXPLICACION = [
  "El lunes a las 09:00 se abre la pregunta de la semana. Respondes tú y adivinas qué dirá el otro grupo.",
  "El miércoles llega una pista, escrita por el equipo, para afinar la predicción. Aún no se ve ningún porcentaje.",
  "El domingo a las 20:00 se cierra la encuesta y se descubre el resultado.",
  "En «Mi perfil» queda tu historial, tu racha y tu Radar. Aquí, con dos semanas anteriores de ejemplo.",
];

/** El correo de ese día, pintado en pantalla tal como llegaría. No se envía nada. */
const CorreoDelDia = ({ correo }: { correo: Correo }) => {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className="space-y-3">
      <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} className="inline-flex items-center gap-2 font-body text-sm text-gold-texto underline underline-offset-4">
        <Mail className="h-4 w-4" aria-hidden="true" /> {abierto ? "Ocultar el correo" : "Ver el correo de este día"}
      </button>
      {abierto && (
        <div className="space-y-2">
          <p className="font-body text-sm text-muted-foreground">Así es el correo de este día. Es solo una vista: no se envía.</p>
          <p className="font-body text-sm text-muted-foreground"><span className="text-foreground">Asunto:</span> {correo.asunto}</p>
          <iframe title={`Correo: ${correo.asunto}`} srcDoc={correo.html} sandbox="" className="h-[34rem] w-full rounded-xl border border-border bg-[#1B2540]" />
        </div>
      )}
    </div>
  );
};

/** Demo de la encuesta semanal: la semana entera en cuatro pasos, con votos simulados, sin entrar con correo y sin guardar nada. */
const EncuestaDemo = () => {
  useNoIndexar("Demo · Encuesta semanal");
  const [paso, setPaso] = useState(0);
  const [genero, setGenero] = useState<"chica" | "chico">("chica");
  const [voto, setVoto] = useState<Voto | null>(null);

  const resultado = useMemo(() => calcularResultado(voto ? [...votosDemo(), { genero, ...voto }] : votosDemo()), [genero, voto]);
  const miVoto = voto ? votoConAciertos(voto, resultado) : null;
  const datosCorreo = { nombre: null, pregunta: ENCUESTA_DEMO.pregunta, opciones: ENCUESTA_DEMO.opciones, bajaToken: "00000000-0000-4000-8000-000000000000", origen: window.location.origin };
  const correos = [correoLunes(datosCorreo), correoPista({ ...datosCorreo, pista: PISTA_DEMO }), correoResultado({ ...datosCorreo, resultado })];

  const elegirGenero = (valor: "chica" | "chico") => {
    setGenero(valor);
    setVoto(null);
  };
  const ir = (n: number) => {
    setPaso(n);
    window.scrollTo({ top: 0 });
  };

  return (
    <main className="afin-home min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-5 py-5">
        <span className="text-3xl"><AfinLogo /></span>
        <span className="rounded-full border border-primary px-4 py-1.5 font-body text-sm uppercase tracking-[0.2em] text-gold-texto">Demo</span>
      </header>
      <div className="mx-auto max-w-2xl space-y-6 px-5 pb-16 pt-2">
        <div className="space-y-2">
          <p className={rotulo}>Encuesta semanal · demo</p>
          <h1 className="font-display text-4xl leading-tight sm:text-5xl">Ellas contra ellos</h1>
          <p className="font-body text-base leading-relaxed text-muted-foreground">
            Esto es una demostración: los votos de los dos grupos son simulados y no se guarda nada.
          </p>
        </div>

        <div className="space-y-2">
          <ol className="flex flex-wrap gap-2" aria-label="Pasos de la demo">
            {PASOS.map((nombre, i) => (
              <li key={nombre} aria-current={i === paso ? "step" : undefined} className={`rounded-full border px-4 py-1.5 font-body text-xs ${i === paso ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}>
                {i + 1}. {nombre}
              </li>
            ))}
          </ol>
          <p className="font-body text-sm leading-relaxed text-muted-foreground">{EXPLICACION[paso]}</p>
        </div>

        {paso === 0 && (
          <>
            <fieldset className="space-y-3">
              <legend className="font-body text-sm text-foreground">Quiero jugar como</legend>
              <div className="flex flex-wrap gap-2">
                {([["chica", "Chica"], ["chico", "Chico"]] as const).map(([valor, etiqueta]) => (
                  <label key={valor} className={`cursor-pointer rounded-full border px-6 py-3 font-body text-sm transition-colors focus-within:ring-2 focus-within:ring-ring ${genero === valor ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground"}`}>
                    <input type="radio" name="genero-demo" className="sr-only" checked={genero === valor} onChange={() => elegirGenero(valor)} />
                    {etiqueta}
                  </label>
                ))}
              </div>
            </fieldset>
            <section className={`${tarjeta} space-y-6`}>
              <div className="space-y-2">
                <p className={rotulo}>Pregunta de la semana · cierra el {fechaHoraMadrid(ENCUESTA_DEMO.cierra_at)}</p>
                <h2 className="font-display text-3xl leading-tight">{ENCUESTA_DEMO.pregunta}</h2>
              </div>
              <FormularioVoto key={genero} encuesta={{ opciones: ENCUESTA_DEMO.opciones, mi_voto: voto }} genero={genero} onGuardar={setVoto} />
            </section>
          </>
        )}

        {paso === 1 && (
          <section className={`${tarjeta} space-y-4`}>
            <p className={rotulo}>Pista del miércoles · ejemplo</p>
            <h2 className="font-display text-2xl leading-tight">{ENCUESTA_DEMO.pregunta}</h2>
            <p className="flex items-start gap-3 font-display text-xl leading-snug text-foreground">
              <Lightbulb className="mt-1 h-5 w-5 shrink-0 text-gold-texto" aria-hidden="true" /> {PISTA_DEMO}
            </p>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">Hasta el domingo a las 20:00 todavía se puede votar o cambiar el voto.</p>
          </section>
        )}

        {paso === 2 && (
          <Cerrada encuesta={{ ...ENCUESTA_DEMO, mi_voto: miVoto, resultado }} genero={genero} />
        )}

        {paso === 3 && miVoto && (
          <section className={`${tarjeta} space-y-4`}>
            <h2 className="flex items-center gap-2 font-display text-xl"><MessagesSquare className="h-5 w-5 text-gold-texto" aria-hidden="true" /> Ellas contra ellos</h2>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              Cada semana, una pregunta: responde tú y adivina qué dirá el otro grupo. Aquí guardamos tus respuestas; solo las ves tú.
            </p>
            <HistorialEncuestas datos={resumenHistorial(historialDemo(genero, miVoto))} />
          </section>
        )}

        {paso < 3 && <CorreoDelDia key={paso} correo={correos[paso]} />}

        <div className="space-y-2 border-t border-border pt-6">
          {paso < 3 ? (
            <button type="button" onClick={() => ir(paso + 1)} disabled={!voto} className={`${boton} w-full sm:w-auto`}>
              Siguiente <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button type="button" onClick={() => { setVoto(null); ir(0); }} className={`${boton} w-full sm:w-auto`}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Volver a empezar
            </button>
          )}
          {!voto && <p className="font-body text-sm text-muted-foreground">Guarda tu voto para seguir.</p>}
        </div>
      </div>
    </main>
  );
};

export default EncuestaDemo;
