import { Link } from "react-router-dom";
import { CalendarClock, CalendarHeart, Hourglass } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { useMatches } from "@/hooks/admin/useMatches";
import { citasDe, numeroCita, pendienteDeCita } from "@/lib/citas";
import type { Perfil } from "@/types/admin";
import Estrellas from "./Estrellas";
import Tarjeta from "./Tarjeta";
import TarjetaCita from "./TarjetaCita";

const cuando = (iso: string) => new Date(iso).toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

/** Cuántas citas ha tenido con sus matches y qué valoración tuvo cada una. */
const CitasFicha = ({ perfil }: { perfil: Perfil }) => {
  const { data, isLoading, error } = useMatches(perfil.id);
  const { hechas, agendadas, media, valoradas } = citasDe(data ?? [], perfil.id);

  return (
    <Tarjeta id="citas" titulo="Citas y valoraciones" icon={CalendarHeart} color="bg-violet-100 text-violet-700">
      {error ? <p className="font-body text-sm text-rose-700">No se pudieron cargar las citas: {error.message}</p>
        : isLoading ? <p className="font-body text-sm text-muted-foreground">Cargando citas…</p> : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-10 gap-y-3">
              <p className="flex items-center gap-3">
                <strong className="font-display text-5xl text-foreground tabular-nums">{hechas.length}</strong>
                <span className="font-body text-sm text-muted-foreground">{hechas.length === 1 ? "cita tenida" : "citas tenidas"}</span>
              </p>
              {media !== null && (
                <div>
                  <p className="flex items-center gap-2"><Estrellas valor={media} grande /><strong className="font-display text-2xl text-foreground tabular-nums">{media.toLocaleString("es-ES", { maximumFractionDigits: 1 })}</strong></p>
                  <p className="font-body text-xs text-muted-foreground">Media de {perfil.nombre_completo.split(" ")[0]} en {valoradas} {valoradas === 1 ? "cita valorada" : "citas valoradas"}</p>
                </div>
              )}
            </div>

            {(data ?? []).filter((m) => pendienteDeCita(m) && numeroCita(m) === 1).map((m) => (
              <p key={m.id} className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 font-body text-sm text-amber-900">
                <Hourglass className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Pendiente de cita con <strong>{(m.perfil_a === perfil.id ? m.b : m.a)?.nombre_completo}</strong>: falta poner el día</span>
              </p>
            ))}

            {agendadas.map((m) => (
              <p key={m.id} className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 font-body text-sm text-amber-900">
                <CalendarClock className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>
                  {new Date(m.fecha_cita!) > new Date() ? "Próxima cita" : "Falta confirmar si se hizo la cita"} con <strong>{(m.perfil_a === perfil.id ? m.b : m.a)?.nombre_completo}</strong>: {cuando(m.fecha_cita!)}
                </span>
              </p>
            ))}

            {hechas.length > 0 && (
              <ol className="space-y-4">
                {hechas.map(({ match, archivada, numero, lado }) => {
                  const otra = match[lado === "a" ? "b" : "a"];
                  return (
                    <TarjetaCita key={`${match.id}-${numero}`} match={match} archivada={archivada} lado={lado} cabecera={
                      <div className="flex items-center gap-3">
                        <FotoPerfil path={otra?.foto_url} nombre={otra?.nombre_completo ?? "?"} className="w-11 h-11 rounded-full text-sm shrink-0" />
                        <p className="font-body text-base font-semibold text-foreground">
                          {numero}.ª cita, con <Link to={`/admin/perfiles/${otra?.id}`} className="hover:text-gold-texto">{otra?.nombre_completo}</Link>
                        </p>
                      </div>
                    } />
                  );
                })}
              </ol>
            )}
          </div>
        )}
    </Tarjeta>
  );
};

export default CitasFicha;
