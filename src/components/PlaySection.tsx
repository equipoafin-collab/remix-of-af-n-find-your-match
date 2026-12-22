import { Link } from "react-router-dom";
import { Etiqueta, Frase, Rotulador, Seccion, Titular } from "@/components/Seccion";

const entrada = "flex aspect-square w-full max-w-48 items-center justify-center px-3 pb-3 pt-6 text-center text-2xl leading-none sm:max-w-56 sm:px-5 sm:text-4xl";

/** El juego de la semana: una sola vez en la portada. */
const PlaySection = () => (
  <Seccion id="juega" tono="amarillo">
    <Etiqueta>El juego de la semana</Etiqueta>
    <Titular>Ellos piensan una cosa. Ellas, otra. <Rotulador>¿Y tú?</Rotulador></Titular>
    <Frase>Juega a saber lo que piensan</Frase>
    <div className="relative mx-auto mt-10 grid max-w-lg grid-cols-2 justify-items-center gap-6 sm:gap-12">
      <Link to="/encuesta" className={`${entrada} afin-postit afin-postit-azul afin-postit-1`}>¿Sabes cómo piensan ellos?</Link>
      <Link to="/encuesta" className={`${entrada} afin-postit afin-postit-naranja afin-postit-4`}>¿Sabes cómo piensan ellas?</Link>
      <span aria-hidden="true" className="afin-mano absolute left-1/2 top-1/2 z-10 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-dotted border-brand-navy bg-brand-papel text-lg text-brand-navy sm:h-14 sm:w-14 sm:text-2xl">
        VS
      </span>
    </div>
    <Link to="/encuesta" className="afin-postit afin-postit-naranja afin-postit-3 mt-11 inline-flex min-h-20 w-60 items-center justify-center px-6 pb-3 pt-5 text-3xl">
      Ponte a prueba
    </Link>
  </Seccion>
);

export default PlaySection;
