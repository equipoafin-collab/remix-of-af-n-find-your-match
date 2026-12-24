import { ChevronDown, X } from "lucide-react";
import { TODOS } from "@/hooks/admin/useClientes";

/**
 * Filtro con forma de botón: enseña su nombre y, al elegir, se pone oscuro con lo elegido y una × para quitarlo.
 * Es un <select> nativo, así que funciona igual con teclado y en el móvil.
 */
const FiltroTabla = ({ label, value, onChange, options, etiquetas = {} }: {
  label: string; value: string; onChange: (v: string) => void; options: readonly string[]; etiquetas?: Record<string, string>;
}) => {
  const activo = value !== TODOS;
  const texto = activo ? etiquetas[value] ?? value : label;
  return (
    <span
      className={`relative inline-flex items-center rounded-full border font-body text-xs font-semibold whitespace-nowrap transition-colors focus-within:ring-2 focus-within:ring-gold/50 ${
        activo ? "bg-foreground text-background border-foreground" : "bg-background text-foreground border-border hover:border-foreground/40"
      }`}
    >
      <span className={`inline-flex items-center gap-1.5 pl-3 py-1.5 first-letter:uppercase ${activo ? "pr-8" : "pr-2.5"}`} aria-hidden="true">
        <span className="first-letter:uppercase inline-block">{texto}</span> {!activo && <ChevronDown className="w-3.5 h-3.5" />}
      </span>
      <select
        aria-label={`Filtrar por ${label.toLowerCase()}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 w-full opacity-0 cursor-pointer text-foreground bg-background"
      >
        <option value={TODOS}>{label}: todos</option>
        {options.map((o) => <option key={o} value={o}>{etiquetas[o] ?? o}</option>)}
      </select>
      {activo && (
        <button onClick={() => onChange(TODOS)} aria-label={`Quitar el filtro de ${label.toLowerCase()}`} className="absolute right-1 p-1 rounded-full hover:bg-background/20">
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
    </span>
  );
};

export default FiltroTabla;
