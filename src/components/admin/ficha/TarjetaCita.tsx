import { useState, type ReactNode } from "react";
import { MapPin, Star, ThumbsDown, ThumbsUp } from "lucide-react";
import type { MatchConPersonas } from "@/hooks/admin/useMatches";
import { noRepiten } from "@/lib/citas";
import Estrellas from "./Estrellas";
import PanelFeedback from "./PanelFeedback";

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
const nombre = (p: MatchConPersonas["a"]) => p?.nombre_completo.split(" ")[0] ?? "La otra persona";

const Opinion = ({ match, lado }: { match: MatchConPersonas; lado: "a" | "b" }) => {
  const [valor, repetir, texto] = [match[`valoracion_${lado}`], match[`quiere_repetir_${lado}`], match[`feedback_${lado}`]];
  return (
    <div className="rounded-xl border border-border bg-background p-3 space-y-1.5">
      <p className="font-body text-xs text-muted-foreground">Valoración de {nombre(match[lado])}</p>
      <div className="flex items-center gap-2 flex-wrap">
        {valor ? <><Estrellas valor={valor} /><strong className="font-body text-sm text-foreground">{valor} de 5</strong></> : <span className="font-body text-sm text-amber-800">Falta su valoración</span>}
      </div>
      {repetir !== null && repetir !== undefined && (
        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-body text-xs font-semibold ${repetir ? "bg-emerald-50 text-emerald-800 border-emerald-300" : "bg-rose-50 text-rose-800 border-rose-300"}`}>
          {repetir ? <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" /> : <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />}
          {repetir ? "Quiere repetir" : "No quiere repetir"}
        </span>
      )}
      {texto && <p className="font-body text-sm text-foreground italic whitespace-pre-wrap">«{texto}»</p>}
    </div>
  );
};

/** Una cita ya hecha: quiénes, cuándo y qué opinó cada uno. Una archivada (la pareja repitió) solo se lee. */
const TarjetaCita = ({ match, archivada, lado = "a", cabecera, children }: {
  match: MatchConPersonas; archivada: boolean; lado?: "a" | "b"; cabecera: ReactNode; children?: ReactNode;
}) => {
  const [valorando, setValorando] = useState(false);
  const completa = match.valoracion_a !== null && match.valoracion_b !== null;
  return (
    <li className="rounded-xl border border-border p-4 space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          {cabecera}
          <p className="mt-1 font-body text-xs text-muted-foreground flex flex-wrap items-center gap-x-3">
            <span>{match.fecha_cita ? fecha(match.fecha_cita) : "Sin fecha apuntada"}</span>
            {match.lugar && <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" aria-hidden="true" /> {match.lugar}</span>}
          </p>
        </div>
        {!archivada && !valorando && (
          <button onClick={() => setValorando(true)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-body text-sm font-semibold ${completa ? "border border-border bg-background text-foreground hover:bg-muted" : "bg-amber-300 text-amber-950 hover:bg-amber-400"}`}>
            <Star className="w-4 h-4" aria-hidden="true" /> {completa ? "Cambiar valoración" : "Poner valoración"}
          </button>
        )}
      </div>
      {valorando ? <PanelFeedback match={match} cerrar={() => setValorando(false)} /> : (
        <div className="grid sm:grid-cols-2 gap-3">
          <Opinion match={match} lado={lado} />
          <Opinion match={match} lado={lado === "a" ? "b" : "a"} />
        </div>
      )}
      {!archivada && noRepiten(match) && <p className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 font-body text-sm font-semibold text-rose-900">Pareja cerrada: no se les vuelve a proponer.</p>}
      {children}
    </li>
  );
};

export default TarjetaCita;
