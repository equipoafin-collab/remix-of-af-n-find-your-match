import { useState } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import Tarjeta from "@/components/admin/ficha/Tarjeta";
import type { useSesionesTodas, Paciente } from "@/hooks/admin/usePacientes";
import ColorDisc from "./ColorDisc";

type Fila = NonNullable<ReturnType<typeof useSesionesTodas>["data"]>[number] & { numero: number };
const TOPE = 8;

/** Sesiones de todas las personas, pendientes o hechas; cada una abre la guía de esa persona. */
const ListaSesiones = ({ id, titulo, icon, color, vacio, sesiones, personas }: {
  id: string; titulo: string; icon: LucideIcon; color: string; vacio: string; sesiones: Fila[]; personas: Map<string, Paciente>;
}) => {
  const [todas, setTodas] = useState(false);
  return (
    <Tarjeta id={id} titulo={titulo} icon={icon} color={color} extra={<span className="font-display text-2xl font-bold tabular-nums text-foreground">{sesiones.length}</span>}>
      {sesiones.length === 0 ? <p className="font-body text-sm text-muted-foreground">{vacio}</p> : (
        <ul className="space-y-2">
          {(todas ? sesiones : sesiones.slice(0, TOPE)).map((s) => {
            const p = personas.get(s.perfil_id);
            const sinMarcar = s.estado === "programada" && new Date(s.fecha_hora) < new Date();
            return (
              <li key={s.id}>
                <Link to={`/admin/pacientes?persona=${s.perfil_id}`} className="flex items-center gap-3 rounded-xl border border-border bg-background p-3 hover:border-foreground/40 transition-colors">
                  <FotoPerfil path={p?.foto_url} nombre={p?.nombre_completo ?? "?"} className="w-10 h-10 rounded-full text-xs shrink-0" />
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-2 flex-wrap font-body text-sm font-semibold text-foreground">{p?.nombre_completo ?? "Persona sin ficha"} <ColorDisc disc={p?.disc_perfil} /></span>
                    <span className="block font-body text-sm text-muted-foreground">
                      {new Date(s.fecha_hora).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </span>
                    {sinMarcar && <span className="block font-body text-xs font-semibold text-amber-800">Ya ha pasado: marca si se hizo</span>}
                  </span>
                  <span className="font-body text-sm font-semibold text-foreground whitespace-nowrap">Sesión {s.numero}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {sesiones.length > TOPE && <button onClick={() => setTodas(!todas)} className="mt-3 font-body text-sm font-semibold text-gold-texto hover:underline">{todas ? "Ver menos" : `Ver las ${sesiones.length}`}</button>}
    </Tarjeta>
  );
};

export default ListaSesiones;
