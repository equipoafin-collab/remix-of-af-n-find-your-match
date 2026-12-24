import { useState } from "react";
import { Link } from "react-router-dom";
import { Brain, CheckCircle2, Heart } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import Tarjeta from "@/components/admin/ficha/Tarjeta";
import { useAgendaSemana } from "@/hooks/admin/useDashboard";
import { DIAS_AGENDA, proximosDias } from "@/lib/dashboard";

const hora = (iso: string) => new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
const HECHO = ["realizada", "cita_realizada", "feedback_registrado"];

/** Las sesiones (y citas de matches) de cada día: hoy y los seis siguientes. */
const AgendaSemana = () => {
  const { data, error } = useAgendaSemana();
  const [elegido, setElegido] = useState(0);
  const dias = proximosDias(DIAS_AGENDA);
  const del = (d: Date) => (data ?? []).filter((e) => new Date(e.hora).toDateString() === d.toDateString());
  const eventos = del(dias[elegido]);
  return (
    <Tarjeta id="agenda" titulo="Sesiones de cada día" icon={Brain} color="bg-teal-100 text-teal-700">
      <div className="grid grid-cols-7 gap-1.5 mb-4" role="group" aria-label="Día">
        {dias.map((d, i) => {
          const n = del(d).length;
          return (
            <button key={i} type="button" aria-pressed={i === elegido} onClick={() => setElegido(i)}
              aria-label={`${d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}: ${n}`}
              className={`rounded-xl py-2 flex flex-col items-center border ${i === elegido ? "bg-teal-700 text-white border-teal-700" : "bg-background text-foreground border-border hover:border-teal-400"}`}>
              <span className="font-body text-[11px] capitalize">{i === 0 ? "Hoy" : d.toLocaleDateString("es-ES", { weekday: "short" })}</span>
              <strong className="font-display text-lg leading-tight">{d.getDate()}</strong>
              <span className={`mt-1 h-5 min-w-5 px-1 rounded-full font-body text-xs font-bold flex items-center justify-center ${n ? (i === elegido ? "bg-white text-teal-800" : "bg-teal-100 text-teal-800") : "opacity-40"}`}>{data ? n || "·" : "…"}</span>
            </button>
          );
        })}
      </div>
      {error ? <p className="font-body text-sm text-rose-700">No se pudo cargar: {error.message}</p>
        : !data ? <p className="font-body text-sm text-muted-foreground">Cargando…</p>
          : !eventos.length ? <p className="font-body text-sm text-muted-foreground">Nada programado este día.</p> : (
            <ul className="space-y-2">
              {eventos.map((e) => (
                <li key={e.id} className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">
                  <strong className="font-display text-lg text-foreground tabular-nums w-14 shrink-0">{hora(e.hora)}</strong>
                  <span className="flex -space-x-2 shrink-0">
                    {e.personas.map((p) => <FotoPerfil key={p.id} path={p.foto_url} nombre={p.nombre_completo} className="w-10 h-10 rounded-full text-xs border-2 border-background" />)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-body text-sm font-semibold text-foreground">
                      {e.personas.map((p, i) => (
                        <span key={p.id}>{i > 0 && " y "}<Link to={`/admin/perfiles/${p.id}?tab=${e.cita ? "matches" : "sesiones"}`} className="hover:text-gold-texto">{p.nombre_completo}</Link></span>
                      ))}
                    </p>
                    <p className="font-body text-xs text-muted-foreground inline-flex items-center gap-1">{e.cita && <Heart className="w-3 h-3" aria-hidden="true" />}{e.detalle}{e.estado === "no_asistio" && " · No asistió"}</p>
                  </div>
                  {HECHO.includes(e.estado) && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-label="Hecha" />}
                </li>
              ))}
            </ul>
          )}
    </Tarjeta>
  );
};

export default AgendaSemana;
