import { Link } from "react-router-dom";
import ManchasDisc from "@/components/ManchasDisc";
import { Frase, Rotulador, Seccion, Titular, VerMas } from "@/components/Seccion";
import { INTRO_COLORES } from "@/lib/disc";

/** El test DISC en la portada: la pregunta, los cuatro colores que se giran y el botón. */
const DiscColores = () => (
  <Seccion id="test" tono="blanco">
    <Titular>¿De qué <Rotulador>color</Rotulador> eres?</Titular>
    <Frase>Averigua tu color y te diremos cómo quieres, según el DISC</Frase>
    <ManchasDisc className="mt-10" />
    <Link to="/quiz" className="afin-postit afin-postit-naranja afin-postit-1 mt-11 inline-flex min-h-24 w-60 items-center justify-center px-6 pb-4 pt-6 text-4xl">
      Pulsa aquí
    </Link>
    <p className="mt-5 font-body text-sm">9 preguntas · 2 minutos</p>
    <VerMas className="mt-1"><p>{INTRO_COLORES}</p></VerMas>
  </Seccion>
);

export default DiscColores;
