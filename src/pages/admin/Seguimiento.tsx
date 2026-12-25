import { Link } from "react-router-dom";
import FilaPareja from "@/components/admin/seguimiento/FilaPareja";
import { useInformesCita } from "@/hooks/admin/useHistorial";
import { useMatches } from "@/hooks/admin/useMatches";
import { usePorAprobar } from "@/hooks/admin/usePorAprobar";
import { seguimiento, type FilaSeguimiento, type PasoSeguimiento } from "@/lib/seguimiento";

const TAREA: Record<PasoSeguimiento, string> = {
  propuesto: "Avisar de su match",
  informe: "Enviar el informe de afinidad",
  agendada: "Poner día a la cita",
  realizada: "Confirmar si quedaron",
  llamada: "Llamar después de la cita",
  postcita: "Enviar el informe de la cita",
  final: "Decidir si continúan",
};
const grupo = (f: FilaSeguimiento) => (f.espera ? "Esperando al día de la cita" : f.ahora ? TAREA[f.ahora] : "");
const titulo = "font-display text-lg font-semibold text-foreground mb-2";
const caja = "bg-card border border-border rounded-xl";

/** Lo que hay que hacer con cada pareja, junto por tarea y en el orden en que pasan las cosas. */
const Seguimiento = () => {
  const matches = useMatches(), enviados = useInformesCita(), aprobar = usePorAprobar();
  const error = matches.error ?? enviados.error;
  const data = matches.data && enviados.data && seguimiento(matches.data, enviados.data);
  const n = aprobar.data?.length ?? 0;
  const porHacer = (data?.pendientes.filter((f) => !f.espera).length ?? 0) + (n > 0 ? 1 : 0);

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground">Seguimiento</h1>
        {data && <p className="font-body text-base text-muted-foreground mt-1">{porHacer ? `Tienes ${porHacer} ${porHacer === 1 ? "cosa" : "cosas"} por hacer` : "Está todo al día"}</p>}
      </div>

      {error ? <p className="font-body text-sm text-rose-700">No se pudo cargar el seguimiento: {error.message}</p>
        : !data ? <p className="font-body text-sm text-muted-foreground">Cargando…</p> : (
          <>
            {n > 0 && (
              <section>
                <h2 className={titulo}>Aprobar matches</h2>
                <div className={`${caja} p-4 flex items-center justify-between gap-4 flex-wrap`}>
                  <p className="font-body text-base font-semibold text-foreground">{n} {n === 1 ? "pareja" : "parejas"} por revisar</p>
                  <Link to="/admin/compatibilidades" className="px-4 py-2.5 rounded-lg bg-foreground text-background font-body text-sm font-semibold hover:opacity-90">Revisar</Link>
                </div>
              </section>
            )}
            {/* Una sola lista: así una pareja que cambia de tarea con una ventana abierta no la pierde. */}
            <ul className="space-y-2">
              {data.pendientes.map((f, i, todas) => {
                const primera = i === 0 || grupo(todas[i - 1]) !== grupo(f);
                return (
                  <li key={f.clave} className={primera && i > 0 ? "pt-4" : undefined}>
                    {primera && <h2 className={titulo}>{grupo(f)}</h2>}
                    <div className={caja}><FilaPareja fila={f} /></div>
                  </li>
                );
              })}
            </ul>
            {data.terminadas.length > 0 && (
              <details>
                <summary className="cursor-pointer font-body text-base font-semibold text-foreground">Parejas terminadas ({data.terminadas.length})</summary>
                <ul className={`${caja} mt-3 divide-y divide-border`}>
                  {data.terminadas.map((f) => (
                    <li key={f.clave} className="p-4 flex items-center justify-between gap-3 flex-wrap font-body text-sm text-foreground">
                      <span className="font-semibold">{f.match.a?.nombre_completo} y {f.match.b?.nombre_completo}</span> <span>{f.siguiente}</span>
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
