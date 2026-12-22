import { useEffect, useState } from "react";
import AfinLogo from "@/components/AfinLogo";
import JuegoQuiz from "@/components/quiz/JuegoQuiz";
import { useQuizDemo } from "@/hooks/useQuizDemo";

const rotulo = "font-body text-xs uppercase tracking-[0.2em] text-gold-texto";

/** Demo del quiz en directo: una sola persona, equipos simulados, sin entrar con correo y sin guardar nada. */
const QuizDemo = () => {
  const [genero, setGenero] = useState<"chica" | "chico">("chica");
  const demo = useQuizDemo(genero);
  const enSala = demo.vista.fase === "sala";

  // Página de prueba: que los buscadores no la indexen.
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    const titulo = document.title;
    document.title = "Demo · Ellas contra ellos";
    return () => {
      meta.remove();
      document.title = titulo;
    };
  }, []);

  return (
    <main className="afin-home min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-5 py-5">
        <span className="text-3xl"><AfinLogo /></span>
        <span className="rounded-full border border-primary px-4 py-1.5 font-body text-sm uppercase tracking-[0.2em] text-gold-texto">Demo</span>
      </header>
      <div className="mx-auto max-w-2xl space-y-6 px-5 pb-16 pt-2">
        <div className="space-y-2">
          <p className={rotulo}>Quiz en directo · demo</p>
          <h1 className="font-display text-4xl leading-tight sm:text-5xl">Ellas contra ellos</h1>
          <p className="font-body text-base leading-relaxed text-muted-foreground">
            Esto es una demostración: los dos equipos son simulados y no se guarda nada.
          </p>
        </div>
        {enSala ? (
          <fieldset className="space-y-3">
            <legend className="font-body text-sm text-foreground">Quiero jugar como</legend>
            <div className="flex flex-wrap gap-2">
              {([["chica", "Chica"], ["chico", "Chico"]] as const).map(([valor, etiqueta]) => (
                <label key={valor} className={`cursor-pointer rounded-full border px-6 py-3 font-body text-sm transition-colors focus-within:ring-2 focus-within:ring-ring ${genero === valor ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground"}`}>
                  <input type="radio" name="genero-demo" className="sr-only" checked={genero === valor} onChange={() => setGenero(valor)} />
                  {etiqueta}
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <p className="font-body text-sm text-muted-foreground">Juegas como {genero}.</p>
        )}
        <JuegoQuiz
          vista={demo.vista}
          genero={genero}
          onResponder={demo.responder}
          onOtra={demo.reiniciar}
          demo={{ onEmpezar: demo.empezar, onSiguiente: demo.siguiente }}
        />
      </div>
    </main>
  );
};

export default QuizDemo;
