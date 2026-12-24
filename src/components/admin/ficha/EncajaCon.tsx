import { Link } from "react-router-dom";
import { Heart, Sparkles } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { useCalculoAutomatico, useSugerencias } from "@/hooks/admin/useSugerencias";
import type { Perfil } from "@/types/admin";
import { CruceInnegociables } from "./Innegociables";

const MAX = 3;
const texto = "font-body text-sm text-muted-foreground";

/** Las mejores sugerencias pendientes, de un vistazo. Se deciden en la pestaña Compatibilidad. */
const EncajaCon = ({ perfil }: { perfil: Perfil }) => {
  const { data, error } = useSugerencias(perfil.id);
  const calculo = useCalculoAutomatico(perfil.id);
  const pendientes = (data ?? []).filter((s) => s.estado === "pendiente");

  return (
    <section className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h3 className="font-display text-sm font-semibold text-foreground flex items-center gap-2"><Sparkles className="w-4 h-4 text-gold" /> ¿Con quién encaja?</h3>
        <Link to="?tab=sugerencias" className="font-body text-xs text-gold-texto hover:underline">Ver y decidir</Link>
      </div>
      {perfil.estado_cliente === "baja" ? (
        <p className="font-body text-sm text-rose-700">Está de baja: no se sugiere a nadie ni recibe sugerencias.</p>
      ) : error ? (
        <p className="font-body text-sm text-rose-700">No se pudieron cargar: {error.message}</p>
      ) : pendientes.length ? (
        <ul className="divide-y divide-border">
          {pendientes.slice(0, MAX).map((s) => (
            <li key={s.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
              <div className="flex items-center gap-3">
              <FotoPerfil path={s.candidato?.foto_url} nombre={s.candidato?.nombre_completo ?? "?"} className="w-10 h-10 rounded-full text-sm" />
              <Link to={`/admin/perfiles/${s.candidato_id}`} className="flex-1 min-w-0 font-body text-sm font-semibold text-foreground hover:text-gold-texto">{s.candidato?.nombre_completo}</Link>
              <strong className="font-display text-lg text-foreground tabular-nums">{s.score}%</strong>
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
            </li>
          ))}
        </ul>
      ) : !data || calculo.isFetching ? <p className={texto}>Buscando…</p>
        : calculo.error ? <p className="font-body text-sm text-rose-700">No se pudo calcular: {calculo.error.message}</p>
          : <p className={texto}>Ahora mismo no hay nadie pendiente que cumpla lo innegociable.</p>}
    </section>
  );
};

export default EncajaCon;
