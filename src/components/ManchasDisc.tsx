import { useState } from "react";
import { DORSO_COLOR, NOMBRE_COLOR, NOMBRE_ESTILO, type DiscType } from "@/lib/disc";

const COLORES: { tipo: DiscType; papel: string; giro: string }[] = [
  { tipo: "D", papel: "afin-postit-d", giro: "-rotate-3" },
  { tipo: "I", papel: "afin-postit-i", giro: "rotate-2" },
  { tipo: "S", papel: "afin-postit-s", giro: "-rotate-1" },
  { tipo: "C", papel: "afin-postit-c", giro: "rotate-3" },
];

/** Los cuatro colores del DISC como post-its que se giran: por delante el color, por detrás qué significa. Dos por fila en móvil. */
const ManchasDisc = ({ className = "" }: { className?: string }) => {
  const [girados, setGirados] = useState<DiscType[]>([]);
  const girar = (tipo: DiscType) => setGirados((g) => (g.includes(tipo) ? g.filter((t) => t !== tipo) : [...g, tipo]));
  return (
    <div className={`mx-auto grid w-full max-w-xs grid-cols-2 gap-5 px-2 md:max-w-3xl md:grid-cols-4 md:gap-7 md:px-0 ${className}`}>
      {COLORES.map(({ tipo, papel, giro }) => {
        const girado = girados.includes(tipo);
        return (
          <button key={tipo} type="button" aria-pressed={girado} onClick={() => girar(tipo)} className={`afin-giro ${giro}`}>
            <span className="afin-giro-dentro">
              <span aria-hidden={girado} className={`afin-giro-cara afin-giro-delante afin-papel ${papel} px-2 pb-3 pt-5`}>
                <span className="font-display text-6xl leading-none">{tipo}</span>
                <span className="afin-mano mt-1 text-2xl capitalize leading-tight">{NOMBRE_COLOR[tipo]}</span>
                <span className="mt-1.5 font-body text-xs">Gírame</span>
              </span>
              <span aria-hidden={!girado} className={`afin-giro-cara afin-giro-detras afin-papel ${papel} px-3 pb-3 pt-6`}>
                <span className="afin-mano text-2xl leading-tight">{NOMBRE_ESTILO[tipo]}</span>
                <span className="mt-1 font-body text-[0.8rem] leading-snug">{DORSO_COLOR[tipo]}</span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default ManchasDisc;
