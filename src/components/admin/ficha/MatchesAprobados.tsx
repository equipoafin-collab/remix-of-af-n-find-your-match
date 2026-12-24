import { Link } from "react-router-dom";
import { HeartHandshake } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { useMatches } from "@/hooks/admin/useMatches";
import { ESTADO_MATCH } from "@/lib/matches";
import type { Perfil } from "@/types/admin";
import Tarjeta from "./Tarjeta";

const texto = "font-body text-sm text-muted-foreground";

/** Las personas con las que el equipo ha aprobado un match, y en qué punto está cada uno. */
const MatchesAprobados = ({ perfil }: { perfil: Perfil }) => {
  const { data, error } = useMatches(perfil.id);
  return (
    <Tarjeta id="aprobados" titulo="Matches aprobados" icon={HeartHandshake} color="bg-rose-100 text-rose-700"
      extra={<Link to="?tab=matches" className="font-body text-sm font-semibold text-gold-texto hover:underline">Gestionar</Link>}>
      {error ? <p className="font-body text-sm text-rose-700">No se pudieron cargar: {error.message}</p>
        : !data ? <p className={texto}>Cargando…</p>
          : !data.length ? <p className={texto}>Todavía no hay ningún match aprobado.</p> : (
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.map((m) => {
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
          )}
    </Tarjeta>
  );
};

export default MatchesAprobados;
