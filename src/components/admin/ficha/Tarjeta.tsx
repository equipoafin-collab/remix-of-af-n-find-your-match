import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** Bloque de la ficha: icono grande en color, título y, a la derecha, cuántos hay o un enlace. */
const Tarjeta = ({ id, titulo, icon: Icon, color = "bg-gold/15 text-gold-texto", extra, children }: {
  id?: string; titulo: string; icon: LucideIcon; color?: string; extra?: ReactNode; children: ReactNode;
}) => (
  <section id={id && `ficha-${id}`} className="scroll-mt-4 bg-card border border-border rounded-2xl p-5">
    <div className="flex items-center gap-3 mb-4">
      <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${color}`}><Icon className="w-6 h-6" aria-hidden="true" /></span>
      <h3 className="font-display text-lg font-semibold text-foreground flex-1 min-w-0">{titulo}</h3>
      {extra}
    </div>
    {children}
  </section>
);

export default Tarjeta;
