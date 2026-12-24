import { CalendarClock, Repeat } from "lucide-react";
import AceptarRepetir from "@/components/admin/AceptarRepetir";
import { Pareja, SinFecha } from "@/components/admin/CitasPendientes";
import { useMatches } from "@/hooks/admin/useMatches";
import { numeroCita, panelCitas } from "@/lib/citas";
import type { Perfil } from "@/types/admin";
import Tarjeta from "./Tarjeta";

/** Cuando a los dos les ha ido bien y quieren volver a verse: aceptar, poner día y la fecha ya puesta. */
const RepetirCita = ({ perfil }: { perfil: Perfil }) => {
  const { data } = useMatches(perfil.id);
  const { porAceptar, ...resto } = panelCitas(data ?? []);
  const repite = (m: { citas_anteriores?: unknown }) => numeroCita(m) > 1;
  const [sinFecha, conFecha] = [resto.sinFecha.filter(repite), resto.conFecha.filter(repite)];
  const hay = porAceptar.length + sinFecha.length + conFecha.length > 0;
  return (
    <Tarjeta id="repetir" titulo="Repetir cita" icon={Repeat} color="bg-emerald-100 text-emerald-700">
      {!hay ? <p className="font-body text-sm text-muted-foreground">Aparecerán aquí las parejas en las que los dos quieran volver a verse.</p> : (
        <ul className="-mx-5 -mb-5 border-t border-border">
          {porAceptar.map((m) => <Pareja key={m.id} match={m}><AceptarRepetir match={m} /></Pareja>)}
          {sinFecha.map((m) => <SinFecha key={m.id} match={m} />)}
          {conFecha.map((m) => (
            <Pareja key={m.id} match={m}>
              <p className="font-body text-sm text-foreground inline-flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                Ya tienen día: {new Date(m.fecha_cita!).toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
              </p>
            </Pareja>
          ))}
        </ul>
      )}
    </Tarjeta>
  );
};

export default RepetirCita;
