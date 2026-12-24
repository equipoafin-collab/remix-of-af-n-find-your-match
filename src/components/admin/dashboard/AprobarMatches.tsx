import { Link } from "react-router-dom";
import { Check, ShieldCheck } from "lucide-react";
import Tarjeta from "@/components/admin/ficha/Tarjeta";
import { useDecidirSugerencia } from "@/hooks/admin/useSugerencias";
import { usePorAprobar } from "@/hooks/admin/usePorAprobar";
import ParejaFotos from "./ParejaFotos";

const MAX = 4;

/** Las personas pendientes de que la psicóloga apruebe su match, las que más encajan primero. */
const AprobarMatches = () => {
  const { data, error } = usePorAprobar();
  const decidir = useDecidirSugerencia();
  return (
    <Tarjeta id="aprobar" titulo="Pendientes de aprobar" icon={ShieldCheck} color="bg-amber-100 text-amber-800"
      extra={<Link to="/admin/matches?ver=aprobar" className="font-body text-sm font-semibold text-gold-texto hover:underline">{data && data.length > MAX ? `Ver los ${data.length}` : "Ver por qué encajan"}</Link>}>
      {error ? <p className="font-body text-sm text-rose-700">No se pudieron cargar: {error.message}</p>
        : !data ? <p className="font-body text-sm text-muted-foreground">Cargando…</p>
          : !data.length ? <p className="font-body text-sm text-muted-foreground">No hay ningún match por aprobar.</p> : (
            <ul className="space-y-2">
              {data.slice(0, MAX).map((s) => (
                <li key={s.id} className="rounded-xl border border-border bg-background p-3 flex items-center justify-between gap-3 flex-wrap">
                  <ParejaFotos a={s.cliente} b={s.candidato} />
                  <span className="flex items-center gap-3 ml-auto">
                    <strong className="font-display text-xl text-foreground tabular-nums">{s.score}%</strong>
                    <button onClick={() => decidir.mutate({ id: s.id, perfilId: s.perfil_id, estado: "aceptada", motivo: null })} disabled={decidir.isPending}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white font-body text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50">
                      <Check className="w-4 h-4" aria-hidden="true" /> Aprobar
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
    </Tarjeta>
  );
};

export default AprobarMatches;
