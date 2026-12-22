import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const PlaySection = () => (
  <section id="juega" className="scroll-mt-28 bg-background px-4 py-16 sm:px-6 sm:py-20">
    <div className="mx-auto max-w-4xl rounded-[1.75rem] border border-gold/15 bg-card/80 px-4 py-10 text-center shadow-[var(--shadow-soft)] sm:rounded-[2rem] sm:px-10 sm:py-14">
      <h2 className="font-display text-3xl leading-tight text-primary sm:text-5xl">Juega a saber lo que piensan</h2>
      <div className="mx-auto mt-8 grid max-w-2xl grid-cols-2 gap-3 sm:gap-5">
        <Link
          to="/quiz"
          className="flex min-h-32 items-center justify-center rounded-2xl border border-primary/15 bg-background/60 p-4 font-display text-lg leading-snug text-primary transition-colors hover:border-primary/35 sm:min-h-40 sm:p-7 sm:text-2xl"
        >
          ¿Sabes cómo piensan ellos?
        </Link>
        <Link
          to="/quiz"
          className="flex min-h-32 items-center justify-center rounded-2xl border border-primary/15 bg-background/60 p-4 font-display text-lg leading-snug text-primary transition-colors hover:border-primary/35 sm:min-h-40 sm:p-7 sm:text-2xl"
        >
          ¿Sabes cómo piensan ellas?
        </Link>
      </div>
      <p className="mx-auto mt-7 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
        Cada semana, una pregunta. Ellas responden, ellos adivinan. Y al revés.
      </p>
      <Button asChild className="mt-7 h-auto min-h-14 w-full rounded-full px-8 py-4 text-lg sm:w-auto sm:min-w-64 sm:text-xl">
        <Link to="/quiz">Ponme a prueba</Link>
      </Button>
      <p className="mx-auto mt-5 max-w-xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
        La primera pregunta sale el 22 de febrero. Haz el test para poder jugar.
      </p>
    </div>
  </section>
);

export default PlaySection;
