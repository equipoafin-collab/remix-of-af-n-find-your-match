import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import ParejaFotos from "@/components/admin/dashboard/ParejaFotos";
import { ContadorPasos } from "@/components/admin/Pasos";
import FilaPareja from "@/components/admin/seguimiento/FilaPareja";
import { ICONO_SEGUIMIENTO } from "@/components/admin/seguimiento/iconosSeguimiento";
import { useInformesCita } from "@/hooks/admin/useHistorial";
import { useMatches } from "@/hooks/admin/useMatches";
import { usePorAprobar } from "@/hooks/admin/usePorAprobar";
import { PASOS_SEGUIMIENTO, seguimiento, type PasoSeguimiento } from "@/lib/seguimiento";

/** Cada pareja con sus pasos, del match propuesto a si continúan, y el botón de lo que falta por hacer. */
const Seguimiento = () => {
  const matches = useMatches(), enviados = useInformesCita(), aprobar = usePorAprobar();
  const [paso, setPaso] = useState<PasoSeguimiento | null>(null);
  const [fija, setFija] = useState<string | null>(null);
  const error = matches.error ?? enviados.error;
  const data = matches.data && enviados.data && seguimiento(matches.data, enviados.data);
  const visibles = data?.pendientes.filter((f) => !paso || f.ahora === paso || f.clave === fija) ?? [];
  const n = aprobar.data?.length ?? 0;

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-6xl">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-2"><CheckCircle2 className="w-7 h-7 text-gold" aria-hidden="true" /> Seguimiento</h1>
        <p className="font-body text-sm text-muted-foreground mt-1">En qué paso está cada pareja y qué falta por hacer</p>
      </div>

      {n > 0 && (
        <Link to="/admin/compatibilidades" className="flex items-center gap-3 rounded-2xl bg-amber-100 text-amber-950 p-4 font-body text-sm font-semibold hover:shadow-md transition-shadow">
          <ShieldCheck className="w-6 h-6 shrink-0" aria-hidden="true" /> <span className="flex-1">{n} {n === 1 ? "match por aprobar" : "matches por aprobar"} antes de empezar</span> <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
        </Link>
      )}

      {error ? <p className="font-body text-sm text-rose-700">No se pudo cargar el seguimiento: {error.message}</p>
        : !data ? <p className="font-body text-sm text-muted-foreground">Cargando…</p> : (
          <>
            <section>
              <h2 className="font-display text-lg font-semibold text-foreground mb-3">Pendiente en cada paso <span className="block font-body text-sm font-normal text-muted-foreground">Pulsa un paso para ver solo esas parejas</span></h2>
              <ContadorPasos pasos={PASOS_SEGUIMIENTO} iconos={ICONO_SEGUIMIENTO} contar={(id) => data.pendientes.filter((f) => f.ahora === id).length} elegido={paso} elegir={setPaso} />
            </section>
            {visibles.length ? <ul className="space-y-4">{visibles.map((f) => <li key={f.clave}><FilaPareja fila={f} fijar={setFija} /></li>)}</ul>
              : <p className="font-body text-sm text-muted-foreground">{paso ? "No hay ninguna pareja en este paso." : "No hay nada pendiente ahora mismo."}</p>}
            {data.terminadas.length > 0 && (
              <details className="bg-card border border-border rounded-2xl p-5">
                <summary className="cursor-pointer font-display text-lg font-semibold text-foreground">Terminadas ({data.terminadas.length})</summary>
                <ul className="mt-4 space-y-3">
                  {data.terminadas.map((f) => (
                    <li key={f.clave} className="flex items-center justify-between gap-3 flex-wrap rounded-2xl border border-border bg-background p-4">
                      <ParejaFotos a={f.match.a} b={f.match.b} />
                      <span className={`rounded-full px-3 py-1 font-body text-sm font-semibold ${f.match.estado === "continuan" ? "bg-emerald-100 text-emerald-900" : "bg-rose-100 text-rose-900"}`}>{f.siguiente}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </>
        )}
    </div>
  );
};

export default Seguimiento;
