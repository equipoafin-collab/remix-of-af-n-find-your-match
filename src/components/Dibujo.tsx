import { useMemo } from "react";
import { caminoSvg, DIBUJOS, manchas, type NombreDibujo } from "@/lib/dibujos";

/**
 * Dibujo de línea de pincel de Afín. El trazo toma el color del texto (blanco, como el logo, en las páginas oscuras)
 * y los detalles, en un gris claro: es de trazo fino y acompaña. Es decorativo: no se anuncia a los lectores de pantalla.
 */
const Dibujo = ({ nombre, className = "" }: { nombre: NombreDibujo; className?: string }) => {
  const d = DIBUJOS[nombre];
  const caminos = useMemo(() => manchas(d).map((m) => ({ d: caminoSvg(m.puntos), detalle: m.detalle })), [d]);
  return (
    <svg viewBox={`0 0 ${d.w} ${d.h}`} aria-hidden="true" focusable="false" className={`pointer-events-none shrink-0 ${className}`}>
      {caminos.map((c, i) => (
        <path key={i} d={c.d} fill={c.detalle ? "hsl(var(--cream-dark))" : "currentColor"} />
      ))}
    </svg>
  );
};

export default Dibujo;
