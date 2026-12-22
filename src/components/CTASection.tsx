import { useNavigate } from "react-router-dom";
import Dibujo from "@/components/Dibujo";
import { Frase, Rotulador, Seccion, Titular, VerMas } from "@/components/Seccion";

const CTASection = () => {
  const navigate = useNavigate();
  return (
    <Seccion tono="amarillo">
      <Dibujo nombre="corazon" className="mx-auto mb-5 h-12" />
      <Titular>¿Listo para encontrar a tu persona <Rotulador>afín?</Rotulador></Titular>
      <Frase>Regístrate hoy y agenda tu primera entrevista gratuita.</Frase>
      <div className="mx-auto mt-9 flex max-w-md flex-col items-center justify-center gap-6 sm:flex-row">
        <input
          type="email"
          placeholder="tu@email.com"
          aria-label="Tu correo"
          className="min-h-12 w-full flex-1 border-0 border-b-2 border-dotted border-brand-navy bg-transparent px-2 py-3 font-body text-base text-brand-navy placeholder:text-brand-navy/60 focus:outline-none focus:ring-2 focus:ring-brand-navy"
        />
        <button onClick={() => navigate("/quiz")} className="afin-postit afin-postit-naranja afin-postit-4 min-h-16 whitespace-nowrap px-7 pb-3 pt-5 text-2xl">
          Empezar gratis
        </button>
      </div>
      <VerMas className="mt-4"><p>Las mejores conexiones empiezan cuando alguien te escucha de verdad.</p></VerMas>
    </Seccion>
  );
};

export default CTASection;
