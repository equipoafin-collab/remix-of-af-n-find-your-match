import { motion, useReducedMotion } from "framer-motion";
import { Heart } from "lucide-react";

const phrases = [
  "Personas entendiendo a personas",
  "Conexiones auténticas",
  "Calidad sobre cantidad",
  "Entrevistas personales",
  "Sin superficialidad",
];

const PhraseGroup = ({ hidden = false }: { hidden?: boolean }) => (
  <div aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
    {phrases.map((phrase) => (
      <span key={phrase} className="flex items-center whitespace-nowrap font-display text-sm uppercase tracking-[0.18em] text-gold-texto sm:text-base">
        <span className="px-6 sm:px-10">{phrase}</span>
        <Heart className="h-3.5 w-3.5 text-gold" fill="currentColor" aria-hidden="true" />
      </span>
    ))}
  </div>
);

const AfinMarquee = () => {
  const reduceMotion = useReducedMotion();

  return (
    <div className="overflow-hidden border-y border-gold/20 bg-card/70 py-5" aria-label="Valores de Afín">
      <motion.div
        className="flex w-max"
        animate={reduceMotion ? { x: 0 } : { x: ["0%", "-50%"] }}
        transition={{ duration: 34, repeat: Infinity, ease: "linear" }}
      >
        <PhraseGroup />
        {!reduceMotion && <PhraseGroup hidden />}
      </motion.div>
    </div>
  );
};

export default AfinMarquee;
