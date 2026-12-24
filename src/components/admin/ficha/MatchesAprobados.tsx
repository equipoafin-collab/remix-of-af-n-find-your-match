import { Link } from "react-router-dom";
import { HeartHandshake } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { useMatches, type MatchConPersonas } from "@/hooks/admin/useMatches";
import { citasHechas } from "@/lib/citas";
import { ESTADO_MATCH } from "@/lib/matches";
import type { Perfil } from "@/types/admin";
import Tarjeta from "./Tarjeta";

const texto = "font-body text-sm text-muted-foreground";

/** Las personas con las que el equipo ha aprobado un match, y en qué punto está cada uno. */
const MatchesAprobados = ({ perfil }: { perfil: Perfil }) => {
  const { data, error } = useMatches(perfil.id);
  // Un grupo por punto del camino; quien repite está pendiente de cita, y su cita anterior sigue en «Citas y valoraciones».
  const abierta = (m: MatchConPersonas) => ["propuesto", "informe_enviado", "cita_agendada"].includes(m.estado);
  const grupos = [
    { titulo: "Pendientes de cita", lista: (data ?? []).filter(abierta) },
    { titulo: "Ya han ido a la cita", lista: (data ?? []).filter((m) => !abierta(m) && citasHechas([m]).length > 0) },
    { titulo: "Cerrados sin cita", lista: (data ?? []).filter((m) => !abierta(m) && !citasHechas([m]).length) },
  ].filter((g) => g.lista.length);
  return (
    <Tarjeta id="aprobados" titulo="Matches aprobados" icon={HeartHandshake} color="bg-rose-100 text-rose-700"
      extra={<Link to="?tab=matches" className="font-body text-sm font-semibold text-gold-texto hover:underline">Gestionar</Link>}>
      {error ? <p className="font-body text-sm text-rose-700">No se pudieron cargar: {error.message}</p>
        : !data ? <p className={texto}>Cargando…</p>
          : !data.length ? <p className={texto}>Todavía no hay ningún match aprobado.</p> : (
            <div className="space-y-4">{grupos.map(({ titulo, lista }) => (
            <div key={titulo}>
            <h4 className="font-body text-sm font-semibold text-foreground mb-2">{titulo} ({lista.length})</h4>
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {lista.map((m) => {
                const otra = m.perfil_a === perfil.id ? m.b : m.a;
                const estado = ESTADO_MATCH[m.estado];
                return (
                  <li key={m.id}>
                    <Link to={`/admin/perfiles/${otra?.id}`} className={`h-full flex items-center gap-3 rounded-xl border border-border bg-background p-3 hover:border-gold ${m.estado === "cerrado" ? "opacity-70" : ""}`}>
                      <FotoPerfil path={otra?.foto_url} nombre={otra?.nombre_completo ?? "?"} className="w-14 h-14 rounded-full text-base shrink-0" />
                      <span className="min-w-0">
                        <strong className="block font-body text-base text-foreground">{otra?.nombre_completo}</strong>
                        <span className="block font-body text-xs text-muted-foreground">{[otra?.edad && `${otra.edad} años`, otra?.zona ?? otra?.ciudad].filter(Boolean).join(" · ")}</span>
                        <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full border font-body text-xs font-semibold ${estado.color}`}>{estado.label}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            </div>))}</div>
          )}
    </Tarjeta>
  );
};

export default MatchesAprobados;
