import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarClock, CalendarPlus, Heart, Hourglass, MapPin } from "lucide-react";
import AceptarRepetir from "@/components/admin/AceptarRepetir";
import FotoPerfil from "@/components/admin/FotoPerfil";
import FormCita from "@/components/admin/ficha/FormCita";
import { useMatches, type MatchConPersonas } from "@/hooks/admin/useMatches";
import { numeroCita, panelCitas } from "@/lib/citas";

const cuando = (iso: string) => new Date(iso).toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

const Persona = ({ p }: { p: MatchConPersonas["a"] }) => (
  <Link to={`/admin/perfiles/${p?.id}?tab=matches`} className="inline-flex items-center gap-2 font-body text-sm font-semibold text-foreground hover:text-gold-texto">
    <FotoPerfil path={p?.foto_url} nombre={p?.nombre_completo ?? "?"} className="w-9 h-9 rounded-full text-xs shrink-0" /> {p?.nombre_completo}
  </Link>
);

export const Pareja = ({ match, children }: { match: MatchConPersonas; children?: ReactNode }) => (
  <li className="px-5 py-4 border-t border-border first:border-t-0 space-y-3">
    <div className="flex items-center gap-3 flex-wrap">
      <Persona p={match.a} /> <Heart className="w-4 h-4 text-gold shrink-0" aria-label="y" /> <Persona p={match.b} />
      <span className="px-2.5 py-0.5 rounded-full border border-border bg-background font-body text-xs font-semibold text-foreground">{numeroCita(match)}.ª cita</span>
    </div>
    {children}
  </li>
);

export const SinFecha = ({ match }: { match: MatchConPersonas }) => {
  const [abierto, setAbierto] = useState(false);
  const propone = match.propuesta_por && (match.propuesta_por === match.perfil_a ? match.a : match.b);
  const elige = match.propuesta_por === match.perfil_a ? match.b : match.a;
  return (
    <Pareja match={match}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="font-body text-sm text-amber-800 inline-flex items-center gap-1.5">
          <Hourglass className="w-4 h-4 shrink-0" aria-hidden="true" />
          {propone ? `${propone.nombre_completo} ya ha propuesto día: falta que elija ${elige?.nombre_completo}` : "Pendientes de cita: falta poner el día"}
        </p>
        {!abierto && (
          <button onClick={() => setAbierto(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background font-body text-sm font-semibold hover:opacity-90">
            <CalendarPlus className="w-4 h-4" aria-hidden="true" /> Poner fecha
          </button>
        )}
      </div>
      {abierto && <FormCita match={match} cerrar={() => setAbierto(false)} faltaInforme={false} />}
    </Pareja>
  );
};

const Grupo = ({ titulo, cuantos, children }: { titulo: string; cuantos: number; children: ReactNode }) =>
  cuantos === 0 ? null : (
    <div className="border-t border-border">
      <h3 className="px-5 py-2 bg-muted/50 font-body text-xs font-semibold text-muted-foreground">{titulo} ({cuantos})</h3>
      <ul>{children}</ul>
    </div>
  );

/** Las citas entre personas que están por cerrar: aceptar que repitan, poner fecha y las próximas ya puestas. */
const CitasPendientes = () => {
  const { data, isLoading, error } = useMatches();
  const { porAceptar, sinFecha, conFecha } = panelCitas(data ?? []);
  const total = porAceptar.length + sinFecha.length + conFecha.length;
  return (
    <section id="citas" className="bg-card border border-border rounded-2xl overflow-hidden scroll-mt-4">
      <div className="px-5 py-4 flex items-center justify-between gap-3">
        <h2 className="font-display font-semibold text-foreground flex items-center gap-2"><CalendarClock className="w-4 h-4 text-gold" aria-hidden="true" /> Citas pendientes</h2>
        <Link to="/admin/matches?ver=cita" className="font-body text-xs text-gold-texto hover:underline inline-flex items-center gap-1">Ver todos los matches <ArrowRight className="w-3 h-3" aria-hidden="true" /></Link>
      </div>
      {error ? <p className="px-5 pb-4 font-body text-sm text-rose-700">No se pudieron cargar las citas: {error.message}</p>
        : isLoading ? <p className="px-5 pb-4 font-body text-sm text-muted-foreground">Cargando…</p>
          : total === 0 && <p className="px-5 pb-4 font-body text-sm text-muted-foreground">No hay ninguna cita pendiente.</p>}
      <Grupo titulo="Quieren repetir: falta que lo aceptes" cuantos={porAceptar.length}>
        {porAceptar.map((m) => <Pareja key={m.id} match={m}><AceptarRepetir match={m} /></Pareja>)}
      </Grupo>
      <Grupo titulo="Pendientes de cita" cuantos={sinFecha.length}>{sinFecha.map((m) => <SinFecha key={m.id} match={m} />)}</Grupo>
      <Grupo titulo="Con fecha puesta" cuantos={conFecha.length}>
        {conFecha.map((m) => (
          <Pareja key={m.id} match={m}>
            <p className="font-body text-sm text-foreground flex items-center gap-x-4 gap-y-1 flex-wrap">
              <span className="first-letter:uppercase inline-block">{cuando(m.fecha_cita!)}</span>
              {m.lugar && <span className="inline-flex items-center gap-1 text-muted-foreground"><MapPin className="w-3.5 h-3.5" aria-hidden="true" /> {m.lugar}</span>}
            </p>
          </Pareja>
        ))}
      </Grupo>
    </section>
  );
};

export default CitasPendientes;
