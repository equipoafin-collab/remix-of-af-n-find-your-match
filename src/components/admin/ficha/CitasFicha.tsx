import { Link } from "react-router-dom";
import { CalendarClock, CalendarHeart, Hourglass, MapPin, ThumbsDown, ThumbsUp } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { useMatches, type MatchConPersonas } from "@/hooks/admin/useMatches";
import { citasDe, numeroCita, pendienteDeCita } from "@/lib/citas";
import type { Perfil } from "@/types/admin";
import Estrellas from "./Estrellas";
import Tarjeta from "./Tarjeta";

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
const cuando = (iso: string) => new Date(iso).toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const nombre = (p: MatchConPersonas["a"]) => p?.nombre_completo.split(" ")[0] ?? "La otra persona";

const Opinion = ({ match, lado }: { match: MatchConPersonas; lado: "a" | "b" }) => {
  const [valor, repetir, texto] = [match[`valoracion_${lado}`], match[`quiere_repetir_${lado}`], match[`feedback_${lado}`]];
  return (
    <div className="rounded-xl border border-border bg-background p-3 space-y-1.5">
      <p className="font-body text-xs text-muted-foreground">Valoración de {nombre(match[lado])}</p>
      <div className="flex items-center gap-2 flex-wrap">
        {valor ? <><Estrellas valor={valor} /><strong className="font-body text-sm text-foreground">{valor} de 5</strong></> : <span className="font-body text-sm text-amber-800">Falta su valoración</span>}
      </div>
      {repetir !== null && repetir !== undefined && (
        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-body text-xs font-semibold ${repetir ? "bg-emerald-50 text-emerald-800 border-emerald-300" : "bg-rose-50 text-rose-800 border-rose-300"}`}>
          {repetir ? <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" /> : <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />}
          {repetir ? "Quiere repetir" : "No quiere repetir"}
        </span>
      )}
      {texto && <p className="font-body text-sm text-foreground italic whitespace-pre-wrap">«{texto}»</p>}
    </div>
  );
};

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
                {hechas.map(({ match, numero, lado }) => {
                  const suya = lado === "a" ? "b" : "a";
                  const otra = match[suya];
                  return (
                    <li key={`${match.id}-${numero}`} className="rounded-xl border border-border p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <FotoPerfil path={otra?.foto_url} nombre={otra?.nombre_completo ?? "?"} className="w-11 h-11 rounded-full text-sm shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="font-body text-base font-semibold text-foreground">
                            {numero}.ª cita, con <Link to={`/admin/perfiles/${otra?.id}`} className="hover:text-gold-texto">{otra?.nombre_completo}</Link>
                          </p>
                          <p className="font-body text-xs text-muted-foreground flex flex-wrap items-center gap-x-3">
                            <span>{match.fecha_cita ? fecha(match.fecha_cita) : "Sin fecha apuntada"}</span>
                            {match.lugar && <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" aria-hidden="true" /> {match.lugar}</span>}
                          </p>
                        </div>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <Opinion match={match} lado={lado} />
                        <Opinion match={match} lado={suya} />
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
            {data && data.length > 0 && <Link to={`/admin/perfiles/${perfil.id}?tab=matches`} className="inline-block font-body text-sm font-semibold text-gold-texto hover:underline">Apuntar o cambiar valoraciones en Matches</Link>}
          </div>
        )}
    </Tarjeta>
  );
};

export default CitasFicha;
