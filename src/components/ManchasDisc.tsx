import { useState } from "react";
import { FRASE_COLOR, INTRO_COLORES, NOMBRE_COLOR, PISTA_COLORES, type DiscType } from "@/lib/disc";

const COLORES: { tipo: DiscType; clases: string }[] = [
  { tipo: "D", clases: "afin-postit-d afin-postit-1" },
  { tipo: "I", clases: "afin-postit-i afin-postit-2" },
  { tipo: "S", clases: "afin-postit-s afin-postit-3" },
  { tipo: "C", clases: "afin-postit-c afin-postit-4" },
];

/** Los cuatro colores del DISC como post-its que se pulsan: cada uno cuenta, en una frase, qué forma de ser es. */
const ManchasDisc = ({ className = "" }: { className?: string }) => {
  const [abierto, setAbierto] = useState<DiscType | null>(null);
  return (
    <div className={`mx-auto max-w-md text-center ${className}`}>
      <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">{INTRO_COLORES}</p>
      <div className="mt-6 flex items-center justify-center gap-4 sm:gap-5">
        {COLORES.map(({ tipo, clases }) => (
          <button
            key={tipo} type="button" aria-pressed={abierto === tipo} aria-label={`Color ${NOMBRE_COLOR[tipo]}`}
            onClick={() => setAbierto(abierto === tipo ? null : tipo)}
            className={`afin-postit ${clases} flex h-14 w-14 items-center justify-center font-display text-xs capitalize sm:h-[4.5rem] sm:w-[4.5rem] sm:text-sm ${abierto === tipo ? "outline-dotted outline-2 outline-offset-4 outline-brand-papel" : ""}`}
          >
            {NOMBRE_COLOR[tipo]}
          </button>
        ))}
      </div>
      <p role="status" className="mt-5 min-h-14 font-display text-xl leading-snug text-foreground sm:text-2xl">
        {abierto ? FRASE_COLOR[abierto] : <span className="font-body text-sm text-muted-foreground">{PISTA_COLORES}</span>}
      </p>
    </div>
  );
};

export default ManchasDisc;
