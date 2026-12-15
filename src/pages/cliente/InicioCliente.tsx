import { Link, useOutletContext } from "react-router-dom";
import { CalendarClock, ChevronRight, Loader2 } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { useMiRonda, useMisMatches, usePedirRenovacion } from "@/hooks/cliente/useMiArea";
import { diasParaCaducar } from "@/lib/propuestas";
import { avisarFinPlan, cuandoCita, ESTADO_MATCH_CLIENTE, fechaLarga, puedeAgendar, type ContextoArea, type MiAreaAbierta, type MiMatch } from "@/lib/areaCliente";
import { botonDorado, rotulo, rotuloClaro } from "@/components/cliente/estilos";

const tarjeta = "bg-card border border-border rounded-2xl p-4";

/** Aviso de fin de plan, desde 15 días antes, con "Quiero renovar". */
const FinDelPlan = ({ area }: { area: MiAreaAbierta }) => {
  const pedir = usePedirRenovacion();
  const pedida = area.renovacion_pedida || pedir.isSuccess;
  return (
    <section className="rounded-2xl border border-gold bg-cream/60 p-4 space-y-2">
      <p className="font-display text-lg font-bold text-foreground">Tu plan termina el {fechaLarga(area.plan_fin as string)}</p>
      {pedida ? (
        <p className="font-body text-sm text-muted-foreground">Se lo hemos dicho a tu psicóloga: te enviará el enlace de pago para renovarlo.</p>
      ) : (
        <>
          <p className="font-body text-sm text-muted-foreground">Si quieres seguir, tu psicóloga te enviará el enlace de pago. Después perderás el acceso a tu área.</p>
          <button onClick={() => pedir.mutate()} disabled={pedir.isPending} className={botonDorado}>
            {pedir.isPending && <Loader2 className="w-4 h-4 animate-spin" />} Quiero renovar
          </button>
          {pedir.isError && <p role="alert" className="font-body text-sm text-rose-700">No se pudo enviar. Inténtalo de nuevo.</p>}
        </>
      )}
    </section>
  );
};

/** T19.3 · Aviso de propuesta abierta (aún sin responder). */
const PropuestaNueva = ({ personas, caducaAt, deEjemplo }: { personas: number; caducaAt: string; deEjemplo: boolean }) => {
  const dias = diasParaCaducar(caducaAt);
  return (
    <section className="rounded-2xl border border-gold bg-cream/60 p-4 space-y-2">
      <span className={`${rotuloClaro} inline-block bg-cream px-3 py-1 rounded-full`}>Nueva</span>
      <p className="font-display text-lg font-bold text-foreground">{deEjemplo ? `${personas} perfiles de ejemplo para conocerte mejor` : `${personas} personas elegidas para ti`}</p>
      <p className="font-display italic text-gold-texto">{dias === 1 ? "Queda 1 día para elegir" : `Quedan ${dias} días para elegir`}</p>
      <Link to="/mi-area/propuestas" className={`${botonDorado} w-full`}>Ver propuesta</Link>
    </section>
  );
};

/** F3.2 · Un match le ha propuesto cita y falta que elija. */
const CitaPropuesta = ({ match }: { match: MiMatch }) => (
  <section className="rounded-2xl border border-gold bg-cream/60 p-4 space-y-2">
    <p className="font-display text-lg font-bold text-foreground">{match.otra.nombre} te propone una cita</p>
    <p className="font-body text-sm text-muted-foreground">Elige el día que mejor te vaya o propón otro.</p>
    <Link to="/mi-area/matches" className={`${botonDorado} w-full`}>Elegir día</Link>
  </section>
);

/** T18.2 · Su último match presentado, con la cita si la hay. */
const UltimoMatch = ({ match }: { match: MiMatch }) => (
  <Link to="/mi-area/matches" className={`${tarjeta} flex items-center gap-3 hover:bg-muted/40 transition-colors`}>
    <FotoPerfil path={match.otra.foto_url} nombre={match.otra.nombre} className="w-10 h-10 rounded-full text-sm shrink-0" />
    <div className="flex-1 min-w-0">
      <p className={rotuloClaro}>Tu último match</p>
      <p className="font-body text-sm font-semibold text-foreground">{match.otra.nombre}, {match.otra.edad}</p>
      <p className="font-body text-sm text-muted-foreground first-letter:uppercase">
        {match.estado === "cita_agendada" && match.fecha_cita ? `Cita ${cuandoCita(match.fecha_cita)}` : ESTADO_MATCH_CLIENTE[match.estado].texto}
      </p>
    </div>
    <ChevronRight className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
  </Link>
);

/** T15.2 · Inicio del área: saludo, próxima sesión, sesiones que quedan, fin del plan, propuesta nueva (T19.3), citas por elegir (F3.2) y su último match (T18.2). */
const InicioCliente = () => {
  const { area, userId } = useOutletContext<ContextoArea>();
  const matches = useMisMatches(userId).data ?? [];
  const ultimo = matches[0];
  const ronda = useMiRonda(userId).data;
  const cita = area.proxima_sesion;

  return (
    <div className="space-y-4">
      <section className="bg-primary rounded-3xl px-5 py-7 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-gold/10 -translate-y-1/2 translate-x-1/3" />
        <p className={`${rotulo} relative`}>Tu área privada</p>
        <h1 className="relative mt-2 font-display text-4xl font-bold text-primary-foreground leading-tight">
          Hola{area.nombre ? <>, <em className="italic font-normal">{area.nombre}</em></> : ""}
        </h1>
        <p className="relative mt-2 font-body text-primary-foreground/70">
          Aquí tienes tus citas, tus matches y tu perfil.
        </p>
      </section>

      {avisarFinPlan(area.plan_fin) && <FinDelPlan area={area} />}
      {ronda?.estado === "abierta" && ronda.personas.length > 0 && <PropuestaNueva personas={ronda.personas.length} caducaAt={ronda.caduca_at} deEjemplo={!!ronda.de_ejemplo} />}

      {matches.filter((m) => m.propuesta && !m.propuesta.mia && puedeAgendar(m)).map((m) => <CitaPropuesta key={m.id} match={m} />)}

      <div className="grid grid-cols-2 gap-3">
        <section className={tarjeta}>
          <p className={rotuloClaro}>Sesiones que quedan</p>
          <p className="mt-1 font-display text-3xl font-bold text-foreground">{area.sesiones_pendientes}</p>
          <p className="font-body text-xs text-muted-foreground">de {area.sesiones_contratadas} contratadas</p>
        </section>
        <section className={tarjeta}>
          <p className={rotuloClaro}>Plan {area.plan === "premium" ? "Premium" : "Esencial"}</p>
          {area.plan_fin ? (
            <>
              <p className="mt-1 font-display text-xl font-bold text-foreground">{fechaLarga(area.plan_fin)}</p>
              <p className="font-body text-xs text-muted-foreground">fin del plan</p>
            </>
          ) : (
            <p className="mt-1 font-display text-xl font-bold text-foreground">En curso</p>
          )}
        </section>
      </div>

      <section className={`${tarjeta} flex items-center gap-3`}>
        <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
          <CalendarClock className="w-5 h-5 text-foreground" aria-hidden="true" />
        </div>
        {cita ? (
          <div>
            <p className="font-body text-sm font-semibold text-foreground">
              {cita.tipo === "primera" ? "Primera sesión" : "Sesión de seguimiento"} con tu psicóloga
            </p>
            <p className="font-body text-sm text-muted-foreground first-letter:uppercase">
              {cuandoCita(cita.fecha_hora)} · {cita.duracion_min} min
            </p>
          </div>
        ) : (
          <div>
            <p className="font-body text-sm font-semibold text-foreground">Sin sesiones programadas</p>
            <p className="font-body text-sm text-muted-foreground">Cuando tu psicóloga te dé cita, la verás aquí.</p>
          </div>
        )}
      </section>

      {ultimo && <UltimoMatch match={ultimo} />}
    </div>
  );
};

export default InicioCliente;
