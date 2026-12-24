import { Star } from "lucide-react";

const Estrellas = ({ valor, grande = false }: { valor: number; grande?: boolean }) => (
  <span role="img" aria-label={`${valor.toLocaleString("es-ES", { maximumFractionDigits: 1 })} de 5`} className="inline-flex gap-0.5">
    {[1, 2, 3, 4, 5].map((n) => {
      const talla = grande ? "w-7 h-7" : "w-5 h-5";
      return (
        <span key={n} className="relative inline-block" aria-hidden="true">
          <Star className={`${talla} text-muted-foreground/40`} />
          <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${Math.min(1, Math.max(0, valor - n + 1)) * 100}%` }}>
            <Star className={`${talla} max-w-none fill-amber-400 text-amber-500`} />
          </span>
        </span>
      );
    })}
  </span>
);

export default Estrellas;
