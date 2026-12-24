import { useState } from "react";
import { Link } from "react-router-dom";
import { Brain, CalendarHeart, CalendarPlus } from "lucide-react";
import AceptarRepetir from "@/components/admin/AceptarRepetir";
import FormCita from "@/components/admin/ficha/FormCita";
import Tarjeta from "@/components/admin/ficha/Tarjeta";
import { useProximasSesiones } from "@/hooks/admin/useDashboard";
import { useMatches, type MatchConPersonas } from "@/hooks/admin/useMatches";
import { gruposMatches, numeroCita, quierenRepetir } from "@/lib/citas";
import ParejaFotos from "./ParejaFotos";

const cuando = (iso: string) => new Date(iso).toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

const Fila = ({ match, sesion }: { match: MatchConPersonas; sesion: { perfil_id: string; fecha_hora: string } | undefined }) => {
  const [abierto, setAbierto] = useState(false);
  const n = numeroCita(match);
  const quien = sesion?.perfil_id === match.perfil_a ? match.a : match.b;
  return (
    <li className="rounded-2xl border border-border bg-background p-4 space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <ParejaFotos a={match.a} b={match.b} />
        {!abierto && (
          <button onClick={() => setAbierto(true)} className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-body text-sm font-semibold ${match.fecha_cita ? "border border-border text-foreground hover:bg-muted" : "bg-emerald-700 text-white hover:bg-emerald-800"}`}>
            <CalendarPlus className="w-4 h-4" aria-hidden="true" /> {match.fecha_cita ? "Cambiar fecha" : `Agendar la ${n}.ª cita`}
          </button>
        )}
      </div>
      {match.fecha_cita ? (
        <p className="font-body text-sm text-emerald-800">{n}.ª cita: {cuando(match.fecha_cita)}{match.lugar && `, en ${match.lugar}`}</p>
      ) : (
        <p className="flex items-start gap-2 rounded-xl bg-teal-50 border border-teal-200 p-3 font-body text-sm text-teal-950">
          <Brain className="w-5 h-5 shrink-0" aria-hidden="true" />
          {sesion ? <span>Agéndala en la próxima sesión: <Link to={`/admin/perfiles/${sesion.perfil_id}?tab=sesiones`} className="font-semibold underline">{quien?.nombre_completo}</Link>, {cuando(sesion.fecha_hora)}</span>
            : <span>Agéndala en la próxima sesión. Ahora ninguno de los dos tiene una programada.</span>}
        </p>
      )}
      {abierto && <FormCita match={match} cerrar={() => setAbierto(false)} faltaInforme={false} />}
    </li>
  );
};

/** Los dos repiten: la psicóloga agenda su próxima cita en la siguiente sesión de cualquiera de ellos. */
const CitasPorAgendar = () => {
  const { data, error } = useMatches();
  const repiten = gruposMatches(data ?? []).porQuedar.filter((m) => numeroCita(m) > 1);
  const porAceptar = (data ?? []).filter((m) => quierenRepetir(m));
  const sesiones = useProximasSesiones(repiten.flatMap((m) => [m.perfil_a, m.perfil_b]));
  return (
    <Tarjeta id="repiten" titulo="Citas pendientes: los dos repiten" icon={CalendarHeart} color="bg-emerald-100 text-emerald-800">
      {error ? <p className="font-body text-sm text-rose-700">No se pudieron cargar: {error.message}</p>
        : !data ? <p className="font-body text-sm text-muted-foreground">Cargando…</p>
          : !(repiten.length + porAceptar.length) ? <p className="font-body text-sm text-muted-foreground">Cuando los dos digan que repiten, aparecerán aquí.</p> : (
            <ul className="space-y-3">
              {porAceptar.map((m) => <li key={m.id} className="rounded-2xl border border-border bg-background p-4 space-y-3"><ParejaFotos a={m.a} b={m.b} /><AceptarRepetir match={m} /></li>)}
              {repiten.map((m) => <Fila key={m.id} match={m} sesion={sesiones.data?.find((s) => s.perfil_id === m.perfil_a || s.perfil_id === m.perfil_b)} />)}
            </ul>
          )}
      {sesiones.error && <p className="mt-2 font-body text-sm text-rose-700">No se pudieron mirar sus próximas sesiones: {sesiones.error.message}</p>}
    </Tarjeta>
  );
};

export default CitasPorAgendar;
