import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const entrada = "flex min-h-24 items-center justify-center px-3 py-4 text-center font-display text-base leading-snug sm:min-h-28 sm:px-6 sm:text-xl";

/** El juego de la semana: una sola vez en la portada, en un bloque compacto bajo el DISC, que es el protagonista. */
const PlaySection = () => (
  <section id="juega" className="scroll-mt-28 bg-background px-4 py-8 sm:px-6 sm:py-10">
    <div className="mx-auto max-w-3xl rounded-[1.5rem] border border-border bg-card px-4 py-8 text-center sm:px-10 sm:py-10">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">El juego de la semana</p>
      <span aria-hidden="true" className="afin-puntos mx-auto mt-3 w-24" />
      <h2 className="mt-5 font-display text-3xl leading-tight tracking-tight sm:text-5xl">
        Ellos piensan una cosa. Ellas, otra. <span className="whitespace-nowrap text-brand-rojo">¿Y tú?</span>
      </h2>
      <div className="relative mx-auto mt-8 grid max-w-xl grid-cols-2 gap-5 sm:gap-8">
        <Link to="/encuesta" className={`${entrada} afin-postit afin-postit-1`}>¿Sabes cómo piensan ellos?</Link>
        <Link to="/encuesta" className={`${entrada} afin-postit afin-postit-gris afin-postit-4`}>¿Sabes cómo piensan ellas?</Link>
        <span aria-hidden="true" className="absolute left-1/2 top-1/2 z-10 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-dotted border-brand-papel bg-brand-navy font-display text-xs text-brand-cream sm:h-12 sm:w-12 sm:text-sm">
          VS
        </span>
      </div>
      <Button asChild className="afin-postit afin-postit-3 mt-9 h-auto min-h-12 w-full px-8 py-3 text-lg sm:w-auto sm:min-w-60">
        <Link to="/encuesta">Ponte a prueba</Link>
      </Button>
    </div>
  </section>
);

export default PlaySection;
