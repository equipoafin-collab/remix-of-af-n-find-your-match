import { useState } from "react";
import { Route as Camino, Search } from "lucide-react";
import { ICONO_PASO } from "@/components/admin/clientes/iconosPaso";
import TarjetaCamino from "@/components/admin/clientes/TarjetaCamino";
import { useCaminos } from "@/hooks/admin/useCaminos";
import { PASOS_CAMINO, type PasoId } from "@/lib/caminoCliente";

const TANDA = 10;
const plano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Todas las personas y los pasos que ha dado cada una, con el resumen de sus sesiones. */
const Clientes = () => {
  const { data, error } = useCaminos();
  const [paso, setPaso] = useState<PasoId | null>(null);
  const [texto, setTexto] = useState("");
  const [tope, setTope] = useState(TANDA);
  const visibles = (data ?? []).filter((f) => (!paso || f.camino.ahora === paso) && plano(f.cliente.nombre_completo).includes(plano(texto.trim())));

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-6xl">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-2"><Camino className="w-7 h-7 text-gold" aria-hidden="true" /> Clientes</h1>
          <p className="font-body text-sm text-muted-foreground mt-1">Los pasos que ha dado cada persona, sus matches, cómo han ido sus citas y el resumen de sus sesiones</p>
        </div>
        <label className="relative block w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
          <input type="search" aria-label="Buscar a una persona" placeholder="Buscar a una persona" value={texto} onChange={(e) => { setTexto(e.target.value); setTope(TANDA); }}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-border bg-card font-body text-sm" />
        </label>
      </div>

      {error ? <p className="font-body text-sm text-rose-700">No se pudieron cargar los clientes: {error.message}</p>
        : !data ? <p className="font-body text-sm text-muted-foreground">Cargando…</p> : (
          <>
            <section>
              <h2 className="font-display text-lg font-semibold text-foreground mb-3">En qué paso está cada uno</h2>
              <div className="grid grid-cols-4 lg:grid-cols-8 gap-2">
                {PASOS_CAMINO.map(({ id, titulo }) => {
                  const Icon = ICONO_PASO[id], n = data.filter((f) => f.camino.ahora === id).length;
                  return (
                    <button key={id} type="button" aria-pressed={paso === id} onClick={() => { setPaso(paso === id ? null : id); setTope(TANDA); }}
                      className={`rounded-2xl border p-3 text-center transition-colors ${paso === id ? "border-foreground ring-1 ring-foreground bg-card" : "border-border bg-card hover:border-foreground/40"}`}>
                      <Icon className={`w-6 h-6 mx-auto ${n ? "text-gold-texto" : "text-muted-foreground"}`} aria-hidden="true" />
                      <strong className="block font-display text-2xl text-foreground tabular-nums">{n}</strong>
                      <span className="block font-body text-xs text-foreground">{titulo}</span>
                    </button>
                  );
                })}
              </div>
            </section>
            {visibles.length ? (
              <ul className="space-y-4">{visibles.slice(0, tope).map((f) => <li key={f.cliente.id}><TarjetaCamino fila={f} /></li>)}</ul>
            ) : <p className="font-body text-sm text-muted-foreground">{data.length ? "No hay nadie aquí ahora mismo." : "Aún no hay clientes."}</p>}
            {visibles.length > tope && <button onClick={() => setTope(tope + TANDA)} className="px-4 py-2 rounded-xl border border-border bg-card font-body text-sm font-semibold text-foreground hover:bg-muted">Ver más ({visibles.length - tope})</button>}
          </>
        )}
    </div>
  );
};

export default Clientes;
