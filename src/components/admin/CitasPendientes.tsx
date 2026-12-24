import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { CalendarPlus, Heart, Hourglass } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import FormCita from "@/components/admin/ficha/FormCita";
import type { MatchConPersonas } from "@/hooks/admin/useMatches";
import { numeroCita } from "@/lib/citas";

const Persona = ({ p }: { p: MatchConPersonas["a"] }) => (
  <Link to={`/admin/perfiles/${p?.id}?tab=matches`} className="inline-flex items-center gap-2 font-body text-sm font-semibold text-foreground hover:text-gold-texto">
    <FotoPerfil path={p?.foto_url} nombre={p?.nombre_completo ?? "?"} className="w-9 h-9 rounded-full text-xs shrink-0" /> {p?.nombre_completo}
  </Link>
);

export const Pareja = ({ match, children }: { match: MatchConPersonas; children?: ReactNode }) => (
  <li className="px-5 py-4 border-t border-border first:border-t-0 space-y-3">
    <div className="flex items-center gap-3 flex-wrap">
      <Persona p={match.a} /> <Heart className="w-4 h-4 text-gold shrink-0" aria-label="y" /> <Persona p={match.b} />
      <span className="px-2.5 py-0.5 rounded-full border border-border bg-background font-body text-xs font-semibold text-foreground">{numeroCita(match)}.ª cita</span>
    </div>
    {children}
  </li>
);

export const SinFecha = ({ match }: { match: MatchConPersonas }) => {
  const [abierto, setAbierto] = useState(false);
  const propone = match.propuesta_por && (match.propuesta_por === match.perfil_a ? match.a : match.b);
  const elige = match.propuesta_por === match.perfil_a ? match.b : match.a;
  return (
    <Pareja match={match}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="font-body text-sm text-amber-800 inline-flex items-center gap-1.5">
          <Hourglass className="w-4 h-4 shrink-0" aria-hidden="true" />
          {propone ? `${propone.nombre_completo} ya ha propuesto día: falta que elija ${elige?.nombre_completo}` : "Pendientes de cita: falta poner el día"}
        </p>
        {!abierto && (
          <button onClick={() => setAbierto(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background font-body text-sm font-semibold hover:opacity-90">
            <CalendarPlus className="w-4 h-4" aria-hidden="true" /> Poner fecha
          </button>
        )}
      </div>
      {abierto && <FormCita match={match} cerrar={() => setAbierto(false)} faltaInforme={false} />}
    </Pareja>
  );
};
