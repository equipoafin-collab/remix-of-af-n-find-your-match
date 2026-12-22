import { useMemo, useState } from "react";
import { ArrowRight, Lightbulb, Mail, MessagesSquare, RotateCcw } from "lucide-react";
import AfinLogo from "@/components/AfinLogo";
import { useNoIndexar } from "@/hooks/useNoIndexar";
import { correoLunes, correoMiReto, correoPista, correoResultado, type Correo } from "@/lib/correosEncuesta";
import { calcularResultado, resumenHistorial, votoConAciertos, type Voto } from "@/lib/encuesta";
import { ENCUESTA_DEMO, historialDemo, PISTA_DEMO, RETO_DEMO, votosDemo } from "@/lib/encuestaDemo";
import { votoLocal, type Sexo } from "@/lib/juego";
import { RecorridoJuego, RetoCerradoVista } from "./Encuesta";
import { HistorialEncuestas } from "./MiPerfil";

const tarjeta = "rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]";
const boton = "inline-flex items-center justify-center gap-2 afin-postit afin-postit-4 min-h-12 rounded-full bg-primary px-7 py-3.5 font-body text-base text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60";
const rotulo = "font-body text-xs uppercase tracking-[0.2em] text-gold-texto";

const PASOS = ["Lunes", "Miércoles", "Domingo", "Mi perfil"] as const;
const EXPLICACION = [
  "El lunes a las 09:00 se abre el reto de la semana: tres preguntas seguidas. Dices si eres chica o chico, en cada una respondes y adivinas qué dirá el otro grupo, y al final dejas tus datos una sola vez.",
  "El miércoles llega una pista, escrita por el equipo, para afinar la predicción. Aún no se ve ningún porcentaje.",
  "El domingo a las 20:00 se cierra el reto y se descubre el resultado de las tres preguntas y cuántas has acertado.",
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
          <iframe title={`Correo: ${correo.asunto}`} srcDoc={correo.html} sandbox="" className="h-[34rem] w-full rounded-xl border border-border bg-[#0E1424]" />
        </div>
      )}
    </div>
  );
};

/** Demo de la encuesta semanal: la semana entera en cuatro pasos, con votos simulados, sin entrar con correo y sin guardar nada. */
const EncuestaDemo = () => {
  useNoIndexar("Demo · Encuesta semanal");
  const [paso, setPaso] = useState(0);
  const [genero, setGenero] = useState<Sexo>("chica");
  const [vuelta, setVuelta] = useState(0);
  const [votos, setVotos] = useState<Voto[] | null>(null);
  const voto = votos?.[0] ?? null;

  // Cada pregunta del reto con los mismos votos simulados más el mío.
  const resultados = useMemo(() => RETO_DEMO.preguntas.map((_, n) => calcularResultado(votos ? [...votosDemo(), { genero, ...votos[n] }] : votosDemo())), [genero, votos]);
  const resultado = resultados[0];
  const misVotos = votos ? votos.map((v, n) => votoConAciertos(v, resultados[n])) : null;
  const miVoto = misVotos?.[0] ?? null;
  const datosCorreo = { nombre: null, pregunta: ENCUESTA_DEMO.pregunta, opciones: ENCUESTA_DEMO.opciones, bajaToken: "00000000-0000-4000-8000-000000000000", origen: window.location.origin };
  const correoReto = correoMiReto({
    ...datosCorreo,
    preguntas: RETO_DEMO.preguntas.map((q, n) => ({ pregunta: q.pregunta, opciones: q.opciones, resultado: resultados[n], voto: misVotos ? { ...misVotos[n], genero } : null })),
  });
  const correos = [correoLunes(datosCorreo), correoPista({ ...datosCorreo, pista: PISTA_DEMO }), misVotos ? correoReto : correoResultado({ ...datosCorreo, resultado })];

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
          <p className={rotulo}>Lee la mente · demo</p>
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
          <RecorridoJuego
            key={`juego-${vuelta}`}
            reto={RETO_DEMO}
            generoConocido={null}
            guardado={votos ? votos.map((v) => votoLocal(genero, v)) : null}
            nota="Esto es una demo: lo que escribas aquí no se guarda ni se envía a ningún sitio."
            onVotar={() => undefined}
            onRegistrar={(vs) => { setGenero(vs[0].genero); setVotos(vs); }}
          />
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
          <RetoCerradoVista genero={genero} reto={{ semana: RETO_DEMO.semana, cierra_at: RETO_DEMO.cierra_at, preguntas: RETO_DEMO.preguntas.map((q, n) => ({ ...q, cierra_at: RETO_DEMO.cierra_at, mi_voto: misVotos?.[n] ?? null, resultado: resultados[n] })) }} />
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
            <button type="button" onClick={() => { setVotos(null); setVuelta((n) => n + 1); ir(0); }} className={`${boton} w-full sm:w-auto`}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Volver a empezar
            </button>
          )}
          {!voto && <p className="font-body text-sm text-muted-foreground">Responde las tres preguntas y guarda tus respuestas para seguir.</p>}
        </div>
      </div>
    </main>
  );
};

export default EncuestaDemo;
