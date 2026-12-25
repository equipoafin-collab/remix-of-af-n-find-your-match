import { Check, type LucideIcon } from "lucide-react";

type Paso<Id extends string> = { id: Id; titulo: string; hecho: boolean; ahora: boolean; detalle: string | null };
const COLUMNAS: Record<number, string> = { 7: "lg:grid-cols-7", 8: "lg:grid-cols-8" };

/** Un camino paso a paso: verde lo hecho, rojo lo que toca ahora y gris lo que falta. En móvil, en filas de cuatro. */
export function Pasos<Id extends string>({ pasos, iconos, etiqueta }: { pasos: Paso<Id>[]; iconos: Record<Id, LucideIcon>; etiqueta: string }) {
  return (
    <ol className={`grid grid-cols-4 gap-y-4 ${COLUMNAS[pasos.length]}`} aria-label={etiqueta}>
      {pasos.map((x, i) => {
        const Icon: LucideIcon = iconos[x.id];
        const color = x.ahora ? "bg-[#FE4042] text-brand-navy ring-4 ring-[#FE4042]/25" : x.hecho ? "bg-emerald-600 text-white" : "bg-muted text-muted-foreground";
        return (
          <li key={x.id} aria-current={x.ahora ? "step" : undefined} className="relative text-center px-1">
            {i > 0 && <span className={`absolute top-7 right-1/2 w-full h-1 -translate-y-1/2 ${i === 4 ? "hidden lg:block" : ""} ${x.hecho || x.ahora ? "bg-emerald-600" : "bg-muted"}`} aria-hidden="true" />}
            <span className={`relative z-10 w-14 h-14 mx-auto rounded-full flex items-center justify-center ${color}`}>
              <Icon className="w-7 h-7" aria-hidden="true" />
              {x.hecho && <span className="absolute -right-1 -bottom-1 w-5 h-5 rounded-full bg-white text-emerald-700 border border-emerald-600 flex items-center justify-center"><Check className="w-3.5 h-3.5" aria-label="Hecho" /></span>}
            </span>
            <strong className="block mt-2 font-body text-sm text-foreground">{x.titulo}</strong>
            <span className={`block font-body text-xs break-words ${x.ahora && !x.detalle ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{x.detalle ?? (x.ahora ? "Ahora" : "Pendiente")}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Cuántos hay en cada paso; al pulsar uno se filtra y al volver a pulsarlo se quita. */
export function ContadorPasos<Id extends string>({ pasos, iconos, contar, elegido, elegir }: {
  pasos: readonly { id: Id; titulo: string }[]; iconos: Record<Id, LucideIcon>; contar: (id: Id) => number; elegido: Id | null; elegir: (id: Id | null) => void;
}) {
  return (
    <div className={`grid grid-cols-4 gap-2 ${COLUMNAS[pasos.length]}`}>
      {pasos.map(({ id, titulo }) => {
        const Icon: LucideIcon = iconos[id], n = contar(id);
        return (
          <button key={id} type="button" aria-pressed={elegido === id} onClick={() => elegir(elegido === id ? null : id)}
            className={`rounded-2xl border p-3 text-center transition-colors ${n ? "bg-[#FE4042]/15" : "bg-card"} ${elegido === id ? "border-foreground ring-1 ring-foreground" : `${n ? "border-[#FE4042]/50" : "border-border"} hover:border-foreground/40`}`}>
            <Icon className={`w-7 h-7 mx-auto ${n ? "text-gold-texto" : "text-muted-foreground"}`} aria-hidden="true" />
            <strong className="block font-display text-3xl leading-tight text-foreground tabular-nums">{n}</strong>
            <span className="block font-body text-xs text-foreground">{titulo}</span>
          </button>
        );
      })}
    </div>
  );
}
