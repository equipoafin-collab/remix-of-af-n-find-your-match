import { useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import DetallePareja from "@/components/admin/seguimiento/DetallePareja";
import TarjetaTablero from "@/components/admin/seguimiento/TarjetaTablero";
import { useInformesCita } from "@/hooks/admin/useHistorial";
import { useMatches } from "@/hooks/admin/useMatches";
import { usePorAprobar } from "@/hooks/admin/usePorAprobar";
import { columnaDe, PASOS_SEGUIMIENTO, seguimiento, type ColumnaTablero, type FilaSeguimiento } from "@/lib/seguimiento";

const plano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Las terminadas se acumulan: en el tablero, solo las últimas. */
const TOPE_TERMINADAS = 10;

/** Tablero de parejas: una columna por paso y una tarjeta por pareja. */
const Seguimiento = () => {
  const matches = useMatches(), enviados = useInformesCita(), aprobar = usePorAprobar();
  const [texto, setTexto] = useState("");
  const [abierta, setAbierta] = useState<string | null>(null);
  const [encima, setEncima] = useState<ColumnaTablero | null>(null);
  const error = matches.error ?? enviados.error;
  const data = matches.data && enviados.data && seguimiento(matches.data, enviados.data);
  const n = aprobar.data?.length ?? 0;
  const todas = data ? [...data.pendientes, ...data.terminadas] : [];
  const busca = (f: FilaSeguimiento) => plano(`${f.match.a?.nombre_completo} ${f.match.b?.nombre_completo}`).includes(plano(texto.trim()));
  const visibles = [...(data?.pendientes ?? []).filter(busca), ...(data?.terminadas ?? []).filter(busca).slice(0, TOPE_TERMINADAS)];
  const detalle = todas.find((f) => f.clave === abierta);

  // El paso no se cambia a mano: depende de lo que se ha hecho. Al soltar la tarjeta se abre lo que falta para avanzar.
  const soltar = (dato: string, en: ColumnaTablero) => {
    setEncima(null);
    try {
      const { clave, columna } = JSON.parse(dato) as { clave: string; columna: ColumnaTablero };
      if (columna !== en) setAbierta(clave);
    } catch { /* se ha soltado otra cosa */ }
  };

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="font-display text-2xl font-bold text-foreground">Seguimiento</h1>
        <div className="flex items-center gap-2 flex-wrap">
          {n > 0 && <Link to="/admin/compatibilidades" className="px-3 py-2 rounded-lg bg-foreground text-background font-body text-sm font-semibold hover:opacity-90">Aprobar matches ({n})</Link>}
          <label className="relative block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <input type="search" aria-label="Buscar a una persona" placeholder="Buscar" value={texto} onChange={(e) => setTexto(e.target.value)} className="w-52 pl-9 pr-3 py-2 rounded-lg border border-border bg-background font-body text-sm" />
          </label>
        </div>
      </div>

      {error ? <p className="font-body text-sm text-rose-700">No se pudo cargar el seguimiento: {error.message}</p>
        : !data ? <p className="font-body text-sm text-muted-foreground">Cargando…</p> : (
          <div className="flex gap-2 overflow-x-auto pb-3">
            {PASOS_SEGUIMIENTO.map(({ id, titulo }) => {
              const filas = visibles.filter((f) => columnaDe(f) === id);
              return (
                <section key={id} aria-label={titulo}
                  onDragOver={(e) => { e.preventDefault(); if (encima !== id) setEncima(id); }}
                  onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setEncima(null); }}
                  onDrop={(e) => { e.preventDefault(); soltar(e.dataTransfer.getData("text/plain"), id); }}
                  className={`w-52 shrink-0 xl:shrink xl:flex-1 xl:min-w-[150px] min-h-[65vh] rounded-lg p-2 ${encima === id ? "bg-slate-300" : "bg-slate-200/70"}`}>
                  <h2 className="px-1 py-2 min-h-[3.5rem] flex items-start justify-between gap-2 font-body text-sm font-semibold text-slate-800">
                    {titulo} <span className="rounded-full bg-slate-300 px-2 text-xs leading-5 tabular-nums">{filas.length}</span>
                  </h2>
                  <ul className="space-y-2">{filas.map((f) => <li key={f.clave}><TarjetaTablero fila={f} columna={id} abrir={() => setAbierta(f.clave)} /></li>)}</ul>
                  {id === "final" && data.terminadas.length > TOPE_TERMINADAS && <Link to="/admin/matches?ver=todos" className="block mt-3 px-1 font-body text-xs text-slate-800 underline">Ver todas las terminadas</Link>}
                </section>
              );
            })}
          </div>
        )}
      {detalle && <DetallePareja key={detalle.clave} fila={detalle} cerrar={() => setAbierta(null)} />}
    </div>
  );
};

export default Seguimiento;
