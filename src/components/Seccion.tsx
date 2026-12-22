import { useInView } from "framer-motion";
import { useRef, type ReactNode } from "react";

/** Colores planos de las secciones. Sobre los claros el texto va en azul noche; nunca dos seguidas del mismo color. */
const TONOS = {
  noche: "afin-tono-noche",
  blanco: "afin-claro afin-tono-blanco",
  azul: "afin-claro afin-tono-azul",
  naranja: "afin-claro afin-tono-naranja",
  amarillo: "afin-claro afin-tono-amarillo",
};
export type Tono = keyof typeof TONOS;

/** Una sección de la web pública: casi una pantalla, un color, un titular corto y una frase. */
export const Seccion = ({ id, tono, children, className = "" }: { id?: string; tono: Tono; children: ReactNode; className?: string }) => (
  <section id={id} className={`afin-seccion ${TONOS[tono]} ${className}`}>
    <div className="mx-auto w-full max-w-5xl text-center">{children}</div>
  </section>
);

export const Etiqueta = ({ children }: { children: ReactNode }) => (
  <p className="mb-5 font-body text-xs uppercase tracking-[0.22em]">{children}</p>
);

export const Frase = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <p className={`mx-auto mt-6 max-w-xl font-body text-lg leading-relaxed sm:text-xl ${className}`}>{children}</p>
);

/** El detalle completo, que no se borra: se abre con un «Ver más» discreto. */
export const VerMas = ({ children, etiqueta = "Ver más", className = "" }: { children: ReactNode; etiqueta?: string; className?: string }) => (
  <details className={`afin-vermas ${className}`}>
    <summary>{etiqueta}</summary>
    <div className="mx-auto max-w-xl space-y-3 pb-2 pt-1 font-body text-base leading-relaxed">{children}</div>
  </details>
);

const TRAZOS = {
  rodeo: { caja: "0 0 200 80", d: "M 34 13 C 84 2, 164 4, 189 30 C 205 52, 150 77, 92 76 C 40 76, 2 62, 6 38 C 10 15, 62 5, 134 9" },
  subrayado: { caja: "0 0 200 14", d: "M 4 9 C 40 3, 80 12, 120 6 S 180 4, 196 8" },
};

/**
 * La palabra clave de la sección, rodeada o subrayada con una línea fina de rotulador rojo que se dibuja sola, una vez,
 * al llegar a ella. Con las animaciones reducidas aparece ya dibujada.
 */
export const Rotulador = ({ children, forma = "rodeo" }: { children: ReactNode; forma?: keyof typeof TRAZOS }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const dibujado = useInView(ref, { once: true, amount: 0.9 });
  const { caja, d } = TRAZOS[forma];
  return (
    <span ref={ref} data-dibujado={dibujado} className="relative inline-block whitespace-nowrap">
      {children}
      <svg
        aria-hidden="true" focusable="false" viewBox={caja} preserveAspectRatio="none"
        className={forma === "rodeo"
          ? "afin-trazo pointer-events-none absolute -left-[0.22em] -top-[0.02em] h-[calc(100%+0.12em)] w-[calc(100%+0.44em)] overflow-visible"
          : "afin-trazo pointer-events-none absolute -bottom-[0.06em] left-0 h-[0.2em] w-full overflow-visible"}
      >
        <path d={d} fill="none" stroke="hsl(var(--brand-rojo))" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
};

export const Titular = ({ children, nivel = "h2", className = "" }: { children: ReactNode; nivel?: "h1" | "h2"; className?: string }) => {
  const T = nivel;
  return <T className={`afin-rotulo ${className}`}>{children}</T>;
};
