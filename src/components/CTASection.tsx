import Dibujo from "@/components/Dibujo";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import WordReveal from "@/components/motion/WordReveal";
import Magnetic from "@/components/motion/Magnetic";
import Parallax from "@/components/motion/Parallax";

const CTASection = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  return (
    <section className="afin-home-inverse relative overflow-hidden bg-primary py-10 md:py-14">
      <Parallax distance={45} className="absolute inset-0">
        <motion.div
          className="hidden absolute right-0 top-0 h-96 w-96 -translate-y-1/2 translate-x-1/2 rounded-full bg-gold/10"
          animate={reduceMotion ? undefined : { scale: [1, 1.12, 1], opacity: [0.5, 0.9, 0.5] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="hidden absolute bottom-0 left-0 h-64 w-64 -translate-x-1/2 translate-y-1/2 rounded-full bg-gold/5" />
      </Parallax>

      <div className="relative z-10 mx-auto max-w-3xl px-6 text-center">
        <Dibujo nombre="corazon" className="mx-auto mb-4 h-12 text-foreground" />
        <WordReveal
          text="¿Listo para encontrar a tu persona afín?"
          className="mb-6 font-display text-4xl font-bold text-primary-foreground md:text-5xl"
          accentPhrase="afín?"
          accentClassName="font-normal italic text-gold"
        />
        <motion.p
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.6, delay: 0.15 }}
          className="mx-auto mb-6 max-w-xl font-body text-lg text-primary-foreground/70"
        >
          Regístrate hoy y agenda tu primera entrevista gratuita.
          Las mejores conexiones empiezan cuando alguien te escucha de verdad.
        </motion.p>
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.6, delay: 0.3 }}
          className="mx-auto flex max-w-md flex-col justify-center gap-4 sm:flex-row"
        >
          <input
            type="email"
            placeholder="tu@email.com"
            className="flex-1 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-5 py-3.5 font-body text-sm text-primary-foreground placeholder:text-primary-foreground/40 focus:outline-none focus:ring-2 focus:ring-gold/50"
          />
          <Magnetic>
            <button onClick={() => navigate("/quiz")} className="afin-postit afin-postit-4 whitespace-nowrap rounded-full bg-gold px-7 py-3.5 text-sm font-medium text-accent-foreground shadow-lg">
              Empezar gratis
            </button>
          </Magnetic>
        </motion.div>
      </div>
    </section>
  );
};

export default CTASection;
