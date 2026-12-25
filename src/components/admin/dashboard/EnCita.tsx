import { useState } from "react";
import { CalendarHeart, MapPin } from "lucide-react";
import FormCita from "@/components/admin/ficha/FormCita";
import Tarjeta from "@/components/admin/ficha/Tarjeta";
import { useMatches, type MatchConPersonas } from "@/hooks/admin/useMatches";
import { numeroCita, panelCitas } from "@/lib/citas";
import ParejaFotos from "./ParejaFotos";

const faltan = (iso: string) => {
  const dias = Math.round((new Date(iso).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
  return dias <= 0 ? "Hoy" : dias === 1 ? "Mañana" : `En ${dias} días`;
};

const Fila = ({ match }: { match: MatchConPersonas }) => {
  const [abierto, setAbierto] = useState(false);
  const fecha = new Date(match.fecha_cita!);
  return (
    <li className="rounded-2xl border border-border bg-background p-4">
      <div className="flex items-center gap-4 flex-wrap">
        <span className="w-16 rounded-xl bg-orange-100 text-orange-950 text-center py-2 shrink-0">
          <strong className="block font-display text-2xl leading-none tabular-nums">{fecha.getDate()}</strong>
          <span className="font-body text-xs">{fecha.toLocaleDateString("es-ES", { month: "short" })}</span>
        </span>
        <div className="flex-1 min-w-[220px] space-y-2">
          <ParejaFotos a={match.a} b={match.b} />
          <p className="font-body text-sm text-muted-foreground flex flex-wrap items-center gap-x-3">
            <strong className="text-foreground">{faltan(match.fecha_cita!)}, a las {fecha.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}</strong>
            <span>{numeroCita(match)}.ª cita</span>
            {match.lugar && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" aria-hidden="true" /> {match.lugar}</span>}
          </p>
        </div>
        {!abierto && <button onClick={() => setAbierto(true)} className="px-3 py-2 rounded-lg border border-border font-body text-sm font-semibold text-foreground hover:bg-muted">Cambiar fecha</button>}
      </div>
      {abierto && <FormCita match={match} cerrar={() => setAbierto(false)} faltaInforme={false} />}
    </li>
  );
};

/** Parejas con la cita ya puesta y que aún no han quedado, la más próxima primero. */
const EnCita = () => {
  const { data, error } = useMatches();
  const lista = panelCitas(data ?? []).conFecha;
  return (
    <Tarjeta id="en-cita" titulo="En cita" icon={CalendarHeart} color="bg-orange-100 text-orange-800">
      {error ? <p className="font-body text-sm text-rose-700">No se pudieron cargar: {error.message}</p>
        : !data ? <p className="font-body text-sm text-muted-foreground">Cargando…</p>
          : !lista.length ? <p className="font-body text-sm text-muted-foreground">Ninguna pareja tiene cita puesta ahora.</p>
            : <ul className="space-y-3">{lista.map((m) => <Fila key={m.id} match={m} />)}</ul>}
    </Tarjeta>
  );
};

export default EnCita;
