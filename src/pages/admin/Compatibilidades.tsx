import { useState } from "react";
import { Heart, HelpCircle, Sparkles, ThumbsUp, type LucideIcon } from "lucide-react";
import PorAprobar from "@/components/admin/PorAprobar";
import { usePorAprobar } from "@/hooks/admin/usePorAprobar";
import { useSugerenciasPendientes } from "@/hooks/admin/useSugerencias";
import { GRUPOS_AFINIDAD, grupoAfinidad } from "@/lib/matches";

type Grupo = (typeof GRUPOS_AFINIDAD)[number]["id"];
const ESTILO: Record<Grupo, { icon: LucideIcon; color: string; rango: string }> = {
  mucho: { icon: Heart, color: "bg-emerald-100 text-emerald-800", rango: "80% o más" },
  bien: { icon: ThumbsUp, color: "bg-amber-100 text-amber-800", rango: "Del 60 al 79%" },
  dudas: { icon: HelpCircle, color: "bg-rose-100 text-rose-800", rango: "Menos del 60%" },
};

// T9.1 · Parejas sugeridas pendientes, cada una una sola vez y las mejores primero. Aprobar crea el match (trigger de T6.1).
const Compatibilidades = () => {
  const { data, error } = usePorAprobar();
  const pendientes = useSugerenciasPendientes().data;
  const [grupo, setGrupo] = useState<Grupo | null>(null);
  const visibles = (data ?? []).filter((s) => !grupo || grupoAfinidad(s.score).id === grupo);

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-6xl">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-2"><Sparkles className="w-7 h-7 text-gold" aria-hidden="true" /> Compatibilidades</h1>
        {data && (
          <p className="font-body text-sm text-muted-foreground mt-1">
            {data.length} pareja{data.length === 1 ? "" : "s"} por decidir
            {pendientes && pendientes.total > pendientes.sugerencias.length && " · se muestran las que más encajan"}
          </p>
        )}
      </div>

      {error ? (
        <p className="font-body text-sm text-rose-700">No se pudieron cargar las sugerencias: {error.message}</p>
      ) : !data ? (
        <p className="font-body text-sm text-muted-foreground">Cargando sugerencias…</p>
      ) : data.length === 0 ? (
        <p className="font-body text-sm text-muted-foreground">
          No hay parejas por decidir. Se calculan al abrir la ficha de cada cliente activo y cuando llega un perfil nuevo compatible.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            {GRUPOS_AFINIDAD.map(({ id, titulo }) => {
              const { icon: Icon, color, rango } = ESTILO[id];
              return (
                <button key={id} type="button" onClick={() => setGrupo(grupo === id ? null : id)} aria-pressed={grupo === id}
                  className={`flex flex-col sm:flex-row items-start sm:items-center gap-3 rounded-2xl border bg-card p-3 sm:p-4 text-left transition-colors ${grupo === id ? "border-foreground ring-1 ring-foreground" : "border-border hover:border-foreground/40"}`}>
                  <span className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${color}`}><Icon className="w-6 h-6" aria-hidden="true" /></span>
                  <span className="min-w-0">
                    <strong className="block font-display text-3xl leading-none text-foreground tabular-nums">{data.filter((s) => grupoAfinidad(s.score).id === id).length}</strong>
                    <span className="block font-body text-sm font-semibold text-foreground mt-1">{titulo}</span>
                    <span className="block font-body text-xs text-muted-foreground">{rango}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {visibles.length ? <PorAprobar sugerencias={visibles} /> : <p className="font-body text-sm text-muted-foreground">No hay ninguna pareja en este grupo.</p>}
        </>
      )}
    </div>
  );
};

export default Compatibilidades;
