import { NOMBRE_COLOR, type Color } from "@/lib/coloresDisc";
import { DISC_META } from "@/lib/disc";

export const colorDe = (disc: string | null | undefined): Color | null => (disc && disc in NOMBRE_COLOR ? (disc as Color) : null);

/** Su color del DISC en una etiqueta; acompaña siempre al nombre. */
const ColorDisc = ({ disc }: { disc: string | null | undefined }) => {
  const c = colorDe(disc);
  return c ? <span className={`inline-block px-2 py-0.5 rounded-full font-body text-xs font-semibold ${DISC_META[c].bg} ${DISC_META[c].text}`}>{NOMBRE_COLOR[c]}</span>
    : <span className="inline-block px-2 py-0.5 rounded-full border border-border font-body text-xs text-muted-foreground">Sin DISC</span>;
};

export default ColorDisc;
