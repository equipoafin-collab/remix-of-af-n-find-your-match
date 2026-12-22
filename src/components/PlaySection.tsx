import { Link } from "react-router-dom";
import { Brain, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";

const PlaySection = () => (
  <section id="juega" className="scroll-mt-28 bg-background px-4 py-16 sm:px-6 sm:py-20">
    <div className="mx-auto max-w-5xl rounded-[1.75rem] border border-brand-sky/30 bg-card px-4 py-10 text-center shadow-[var(--shadow-elevated)] sm:rounded-[2rem] sm:px-10 sm:py-14">
      <p className="mx-auto inline-flex rounded-full bg-brand-sand px-4 py-2 text-xs uppercase tracking-[0.16em] text-brand-navy sm:text-sm">
        El juego de Afín · Lee la mente
      </p>
      <h2 className="mt-5 font-display text-5xl leading-[0.95] tracking-tight sm:text-7xl">
        Ellos piensan una cosa. Ellas, otra.
        <span className="block text-brand-sand">¿Y tú?</span>
      </h2>
      <p className="mt-4 font-display text-xl text-brand-sky sm:text-2xl">Juega a saber lo que piensan</p>
      <div className="relative mx-auto mt-9 grid max-w-3xl grid-cols-2 gap-3 sm:gap-6">
        <Link
          to="/quiz"
          className="flex min-h-48 flex-col items-center justify-center gap-4 rounded-2xl bg-brand-sky p-4 text-center font-display text-xl leading-snug text-brand-navy shadow-lg transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:min-h-64 sm:p-7 sm:text-3xl"
        >
          <Brain className="h-10 w-10 sm:h-16 sm:w-16" strokeWidth={1.5} aria-hidden="true" />
          ¿Sabes cómo piensan ellos?
        </Link>
        <Link
          to="/quiz"
          className="flex min-h-48 flex-col items-center justify-center gap-4 rounded-2xl bg-brand-sand p-4 text-center font-display text-xl leading-snug text-brand-navy shadow-lg transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:min-h-64 sm:p-7 sm:text-3xl"
        >
          <Heart className="h-10 w-10 sm:h-16 sm:w-16" strokeWidth={1.5} aria-hidden="true" />
          ¿Sabes cómo piensan ellas?
        </Link>
        <span aria-hidden="true" className="absolute left-1/2 top-1/2 z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-card bg-brand-navy font-display text-sm text-brand-cream shadow-lg sm:h-16 sm:w-16 sm:text-lg">
          VS
        </span>
      </div>
      <p className="mx-auto mt-7 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
        Cada semana, una pregunta. Ellas responden, ellos adivinan. Y al revés.
      </p>
      <Button asChild className="mt-7 h-auto min-h-14 w-full rounded-full bg-brand-sand px-8 py-4 text-lg text-brand-navy transition-colors hover:bg-brand-sand/85 sm:w-auto sm:min-w-64 sm:text-xl">
        <Link to="/quiz">Ponte a prueba</Link>
      </Button>
      <p className="mx-auto mt-5 max-w-xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
        La primera pregunta sale el 22 de febrero. Haz el test para poder jugar.
      </p>
    </div>
  </section>
);

export default PlaySection;
