import { Check, HelpCircle, Lock, X } from "lucide-react";
import { parejaColores } from "@/lib/coloresDisc";
import { DISC_META, type DiscType } from "@/lib/disc";
import { cumpleInnegociables, filtrosBasicos, innegociablesDe, type PersonaInnegociable } from "@/lib/innegociables";
import type { Perfil } from "@/types/admin";
import { ICONO_CONDICION } from "./iconosCondicion";


/** Lo innegociable de la persona, lo primero que se ve en su ficha. */
const Innegociables = ({ perfil }: { perfil: Perfil }) => {
  const lista = innegociablesDe(perfil);
  const basicos = filtrosBasicos(perfil);
  return (
    <section id="ficha-innegociables" className="scroll-mt-4 rounded-2xl border-2 border-rose-300 bg-rose-50 p-5">
      <h3 className="font-display text-lg font-semibold text-rose-900 flex items-center gap-3 mb-4"><span className="w-11 h-11 rounded-xl bg-rose-700 text-white flex items-center justify-center"><Lock className="w-6 h-6" aria-hidden="true" /></span> Innegociable</h3>
      {lista.length ? (
        <ul className="grid grid-cols-2 gap-3">
          {lista.map((i) => {
            const Icon = ICONO_CONDICION[i.clave];
            return (
              <li key={i.id} className="rounded-xl border border-rose-200 bg-white p-4 text-brand-navy">
                <Icon className="w-9 h-9 mb-2 text-rose-700" aria-hidden="true" />
                <p className="font-body text-xs text-muted-foreground">{i.etiqueta}</p>
                <p className="font-body text-base font-semibold break-words">{i.texto}</p>
              </li>
            );
          })}
        </ul>
      ) : <p className="font-body text-sm text-rose-900">No ha marcado nada como innegociable.</p>}
      {basicos.length > 0 && <p className="mt-3 font-body text-sm text-rose-900">Además, siempre se respeta que sea {basicos.join(", ")}.</p>}
    </section>
  );
};

type Persona = PersonaInnegociable & { nombre_completo: string; disc_perfil: string | null };

export const TIPO_PAREJA = { preferida: "Pareja preferida", vecina: "Colores vecinos", igual: "Mismo color", opuesta: "Colores opuestos" };

/** Los colores del DISC de los dos: qué aportan juntos y qué cuidar. */
const Colores = ({ a, b }: { a: Persona; b: Persona }) => {
  const pareja = parejaColores(a.disc_perfil, b.disc_perfil);
  if (!pareja) return <p className="font-body text-xs text-muted-foreground">Colores: falta el DISC de alguno de los dos.</p>;
  return (
    <div className="flex items-start gap-2.5">
      <span className="flex -space-x-1.5 mt-0.5 shrink-0" aria-hidden="true">
        {[a, b].map((p, i) => <span key={i} className={`w-5 h-5 rounded-full border-2 border-card ${DISC_META[p.disc_perfil as DiscType].bg}`} />)}
      </span>
      <p className="font-body text-sm text-foreground">
        <strong>{pareja.nombre}</strong> · {TIPO_PAREJA[pareja.tipo]}
        <span className="block text-xs text-muted-foreground">
          <span className="inline-block first-letter:uppercase">{pareja.aFavor}.</span>{pareja.cuidar && ` Conviene ${pareja.cuidar}.`}
        </span>
      </p>
    </div>
  );
};
const nombre = (p: Persona) => p.nombre_completo.split(" ")[0];

const Lado = ({ quien, otro }: { quien: Persona; otro: Persona }) => {
  const lista = cumpleInnegociables(quien, otro);
  if (!lista.length) return <p className="font-body text-xs text-muted-foreground">{nombre(quien)} no tiene nada innegociable.</p>;
  return (
    <div>
      <p className="font-body text-xs text-muted-foreground mb-1">Innegociable para {nombre(quien)}</p>
      <ul className="flex flex-wrap gap-1.5">
        {lista.map(({ id, etiqueta, texto, cumple }) => {
          const [Icon, color, aviso] = cumple === null ? [HelpCircle, "bg-amber-50 text-amber-800 border-amber-300", " · falta preguntarlo"] as const
            : cumple ? [Check, "bg-emerald-50 text-emerald-800 border-emerald-300", ""] as const : [X, "bg-rose-50 text-rose-800 border-rose-300", " · no lo cumple"] as const;
          return (
            <li key={id} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-body text-xs font-semibold ${color}`}>
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {etiqueta}: {texto}{aviso}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

/** Lo innegociable de los dos, si el otro lo cumple, y su pareja de colores. */
export const CruceInnegociables = ({ a, b }: { a: Persona; b: Persona }) => (
  <div className="space-y-2">
    <Lado quien={a} otro={b} />
    <Lado quien={b} otro={a} />
    <Colores a={a} b={b} />
  </div>
);

export default Innegociables;
