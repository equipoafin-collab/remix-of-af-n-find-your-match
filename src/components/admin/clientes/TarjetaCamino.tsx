import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronDown, Loader2, Sparkles } from "lucide-react";
import { EstadoBadge } from "@/components/admin/Badges";
import FotoPerfil from "@/components/admin/FotoPerfil";
import ColorDisc from "@/components/admin/pacientes/ColorDisc";
import { useGenerarResumenGeneral, useResumenGeneral } from "@/hooks/admin/useResumenGeneral";
import type { FilaCamino } from "@/lib/caminoCliente";
import { validarResumenGeneral } from "../../../../supabase/functions/_shared/resumenGeneral";
import DetalleCliente from "./DetalleCliente";
import { ICONO_PASO } from "./iconosPaso";
import ParejasCliente from "./ParejasCliente";

/** El resumen de todas sus sesiones, a la vista; si no está hecho, se hace desde aquí. */
const ResumenCorto = ({ id, ultimaSesion }: { id: string; ultimaSesion: string }) => {
  const { data, error } = useResumenGeneral(id);
  const generar = useGenerarResumenGeneral(id);
  const resumen = data ? validarResumenGeneral(data.resumen) : null;
  const falta = !!data && Date.parse(ultimaSesion) > Date.parse(data.updated_at);
  return (
    <div className="rounded-2xl bg-teal-50 border border-teal-200 p-4 flex items-start gap-3 text-teal-950">
      <span className="w-10 h-10 rounded-full bg-teal-700 text-white flex items-center justify-center shrink-0"><Sparkles className="w-5 h-5" aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <h3 className="font-body text-sm font-semibold">Resumen de sus sesiones{resumen && !data?.revisado && " (falta revisarlo)"}</h3>
        {error ? <p className="font-body text-sm text-rose-700">No se pudo cargar: {error.message}</p>
          : data === undefined ? <p className="font-body text-sm">Cargando…</p>
            : resumen ? <p className="font-body text-sm mt-1 whitespace-pre-line">{resumen.general}</p>
              : <p className="font-body text-sm mt-1">Todavía no está hecho.</p>}
        {falta && resumen && <p className="font-body text-sm font-semibold mt-1">No incluye su última sesión.</p>}
      </div>
      {data !== undefined && (!resumen || falta) && (
        <button onClick={() => { if (!data?.revisado || window.confirm("Se sustituirá el resumen que has revisado por uno nuevo. ¿Seguir?")) generar.mutate(); }} disabled={generar.isPending}
          className="shrink-0 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-teal-700 text-white font-body text-sm font-semibold hover:bg-teal-800 disabled:opacity-50">
          {generar.isPending && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />} {generar.isPending ? "Haciéndolo…" : resumen ? "Actualizar" : "Hacer resumen"}
        </button>
      )}
    </div>
  );
};

/** Una persona con su camino: verde lo que ya ha hecho, rojo donde está ahora y gris lo que falta. */
const TarjetaCamino = ({ fila: { cliente: p, camino, ultimaSesion, parejas } }: { fila: FilaCamino }) => {
  const [abierta, setAbierta] = useState(false);
  return (
    <article className="bg-card border border-border rounded-3xl p-5 space-y-5">
      <div className="flex items-center gap-4 flex-wrap">
        <FotoPerfil path={p.foto_url} nombre={p.nombre_completo} className="w-16 h-16 rounded-full text-xl shrink-0" />
        <div className="flex-1 min-w-[180px]">
          <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2 flex-wrap">
            <Link to={`/admin/perfiles/${p.id}`} className="hover:text-gold-texto">{p.nombre_completo}</Link>
            <ColorDisc disc={p.disc_perfil} /> {p.estado_cliente !== "activo" && <EstadoBadge estado={p.estado_cliente} />}
          </h2>
          <p className="font-body text-base text-foreground flex items-center gap-1.5"><ArrowRight className="w-4 h-4 shrink-0 text-gold" aria-hidden="true" /> {camino.siguiente}</p>
        </div>
      </div>

      <ol className="grid grid-cols-4 lg:grid-cols-8 gap-y-4" aria-label={`Pasos de ${p.nombre_completo}`}>
        {camino.pasos.map((x, i) => {
          const Icon = ICONO_PASO[x.id];
          const color = x.ahora ? "bg-[#FE4042] text-brand-navy ring-4 ring-[#FE4042]/25" : x.hecho ? "bg-emerald-600 text-white" : "bg-muted text-muted-foreground";
          return (
            <li key={x.id} aria-current={x.ahora ? "step" : undefined} className="relative text-center px-1">
              {i > 0 && <span className={`absolute top-7 right-1/2 w-full h-1 -translate-y-1/2 ${i === 4 ? "hidden lg:block" : ""} ${x.hecho || x.ahora ? "bg-emerald-600" : "bg-muted"}`} aria-hidden="true" />}
              <span className={`relative z-10 w-14 h-14 mx-auto rounded-full flex items-center justify-center ${color}`}>
                <Icon className="w-7 h-7" aria-hidden="true" />
                {x.hecho && <span className="absolute -right-1 -bottom-1 w-5 h-5 rounded-full bg-white text-emerald-700 border border-emerald-600 flex items-center justify-center"><Check className="w-3.5 h-3.5" aria-label="Hecho" /></span>}
              </span>
              <strong className="block mt-2 font-body text-sm text-foreground">{x.titulo}</strong>
              <span className={`block font-body text-xs break-words ${x.ahora && !x.detalle ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{x.detalle ?? (x.ahora ? "Ahora" : "Pendiente")}</span>
            </li>
          );
        })}
      </ol>

      {parejas.parejas.length > 0 && <ParejasCliente nombre={p.nombre_completo.split(" ")[0]} resumen={parejas} />}
      {!abierta && ultimaSesion && <ResumenCorto id={p.id} ultimaSesion={ultimaSesion} />}
      {abierta && <DetalleCliente id={p.id} />}
      <button onClick={() => setAbierta(!abierta)} aria-expanded={abierta} className="inline-flex items-center gap-1 font-body text-sm font-semibold text-gold-texto hover:underline">
        {abierta ? "Cerrar" : "Ver todo lo que ha hecho"} <ChevronDown className={`w-4 h-4 transition-transform ${abierta ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
    </article>
  );
};

export default TarjetaCamino;
