import { Link } from "react-router-dom";
import { Ban, Check, Heart, Sparkles } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { useCalculoAutomatico, useDecidirSugerencia, useSugerencias } from "@/hooks/admin/useSugerencias";
import type { Perfil } from "@/types/admin";
import { CruceInnegociables } from "./Innegociables";
import Tarjeta from "./Tarjeta";

const MAX = 3;
const texto = "font-body text-sm text-muted-foreground";

/** Las mejores sugerencias pendientes, de un vistazo. Se deciden en la pestaña Compatibilidad. */
const EncajaCon = ({ perfil }: { perfil: Perfil }) => {
  const { data, error } = useSugerencias(perfil.id);
  const calculo = useCalculoAutomatico(perfil.id);
  const decidir = useDecidirSugerencia();
  const pendientes = (data ?? []).filter((s) => s.estado === "pendiente");

  return (
    <Tarjeta id="sugeridos" titulo="Pendientes de aprobar" icon={Sparkles}
      extra={<Link to="?tab=sugerencias" className="font-body text-sm font-semibold text-gold-texto hover:underline">Ver y decidir</Link>}>
      {perfil.estado_cliente !== "activo" ? (
        <p className="flex items-center gap-2 font-body text-sm text-rose-700"><Ban className="w-5 h-5 shrink-0" aria-hidden="true" /> No está activo: no se le propone a nadie ni recibe sugerencias.</p>
      ) : error ? (
        <p className="font-body text-sm text-rose-700">No se pudieron cargar: {error.message}</p>
      ) : pendientes.length ? (
        <ul className="divide-y divide-border">
          {pendientes.slice(0, MAX).map((s) => (
            <li key={s.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
              <div className="flex items-center gap-3">
              <FotoPerfil path={s.candidato?.foto_url} nombre={s.candidato?.nombre_completo ?? "?"} className="w-14 h-14 rounded-full text-base shrink-0" />
              <Link to={`/admin/perfiles/${s.candidato_id}`} className="flex-1 min-w-0 font-body text-base font-semibold text-foreground hover:text-gold-texto">{s.candidato?.nombre_completo}</Link>
              <span role="img" aria-label={`${s.score}% de compatibilidad`} className="w-14 h-14 rounded-full p-1 shrink-0" style={{ background: `conic-gradient(hsl(var(--gold)) ${s.score}%, hsl(var(--muted)) 0)` }}>
                <span className="w-full h-full rounded-full bg-card flex items-center justify-center font-display text-sm font-bold text-foreground tabular-nums">{s.score}%</span>
              </span>
              </div>
              {s.candidato && <CruceInnegociables a={perfil} b={s.candidato} />}
              {s.motivos.length > 0 && (
                <div>
                  <p className="font-body text-xs text-muted-foreground mb-1">Con lo que hacen match</p>
                  <ul className="space-y-0.5">
                    {s.motivos.map((m) => (
                      <li key={m} className="font-body text-sm text-foreground flex items-start gap-1.5"><Heart className="w-3.5 h-3.5 mt-1 shrink-0 text-gold" aria-hidden="true" /> {m}</li>
                    ))}
                  </ul>
                </div>
              )}
              <button
                onClick={() => decidir.mutate({ id: s.id, perfilId: perfil.id, estado: "aceptada", motivo: null })}
                disabled={decidir.isPending}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 text-white font-body text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50"
              >
                <Check className="w-4 h-4" aria-hidden="true" /> Aprobar este match
              </button>
            </li>
          ))}
        </ul>
      ) : !data || calculo.isFetching ? <p className={texto}>Buscando…</p>
        : calculo.error ? <p className="font-body text-sm text-rose-700">No se pudo calcular: {calculo.error.message}</p>
          : <p className={texto}>Ahora mismo no hay nadie pendiente que cumpla lo innegociable.</p>}
    </Tarjeta>
  );
};

export default EncajaCon;
