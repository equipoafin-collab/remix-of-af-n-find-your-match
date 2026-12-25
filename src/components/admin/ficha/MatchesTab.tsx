import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Heart, MapPin, FileText, CheckCircle2, MessageSquare } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Constants } from "@/integrations/supabase/types";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { PlanBadge } from "@/components/admin/Badges";
import { useActualizarMatch, useMatches, type MatchConPersonas } from "@/hooks/admin/useMatches";
import type { MatchEstado, Perfil } from "@/types/admin";
import { noRepiten, numeroCita, pendienteDeCita } from "@/lib/citas";
import { ESTADO_MATCH as ESTADO } from "@/lib/matches";
import AceptarRepetir from "@/components/admin/AceptarRepetir";
import FormCita from "./FormCita";
import PanelInforme from "./PanelInforme";
import PanelFeedback from "./PanelFeedback";
import PresentarMatch from "./PresentarMatch";
import CrearMatch from "./CrearMatch";

const badge = "px-2 py-0.5 rounded-full text-xs font-body font-medium border";
const onError = (error: Error) => toast({ title: "Error", description: error.message, variant: "destructive" });

const fechaCita = (iso: string) =>
  new Date(iso).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const Persona = ({ p, children }: { p: MatchConPersonas["a"]; children?: ReactNode }) => (
  <div className="flex items-center gap-3 min-w-0">
    <FotoPerfil path={p?.foto_url} nombre={p?.nombre_completo ?? "?"} className="w-10 h-10 rounded-full text-xs" />
    <div className="min-w-0">
      <Link to={`/admin/perfiles/${p?.id}?tab=matches`} className="block font-body text-sm font-semibold text-foreground truncate hover:text-gold-texto">
        {p?.nombre_completo}
      </Link>
      <p className="font-body text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
        {p?.edad} años · {p?.zona ?? p?.ciudad} <PlanBadge plan={p?.plan ?? null} />
        {children}
      </p>
    </div>
  </div>
);

/** En la ficha (perfilId) se ve el otro de la pareja; en la página Matches (T9.1), los dos. */
export const FilaMatch = ({ match, perfilId }: { match: MatchConPersonas; perfilId?: string }) => {
  const actualizar = useActualizarMatch();
  const [editandoCita, setEditandoCita] = useState(false);
  const [verInforme, setVerInforme] = useState(false);
  const [verFeedback, setVerFeedback] = useState(false);
  // Feedback en cuanto la cita se ha hecho (o si ya hay alguno guardado).
  const conFeedback = !!match.feedback_at || ["cita_realizada", "feedback_registrado", "continuan", "cerrado"].includes(match.estado);
  // T6.4 · Bloqueo suave: con un lado Premium la tarea "Enviar informe" sigue pendiente hasta marcarlo como enviado.
  const faltaInforme = !match.informe_enviado_at && (match.a?.plan === "premium" || match.b?.plan === "premium");

  const cambiarEstado = (estado: MatchEstado) => {
    // Agendar pide fecha y lugar: el estado se guarda con el formulario.
    if (estado === "cita_agendada") return setEditandoCita(true);
    actualizar.mutate(
      {
        id: match.id,
        cambios: { estado, ...(estado === "informe_enviado" && !match.informe_enviado_at && { informe_enviado_at: new Date().toISOString() }) },
      },
      { onError },
    );
  };

  return (
    <li className="px-5 py-4 border-t border-border">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex-1 min-w-[260px]">
          <div className="flex items-center gap-3 flex-wrap">
            {perfilId ? (
              <Persona p={match.perfil_a === perfilId ? match.b : match.a}>
                <span>· {!match.sugerencia_id ? "creado a mano" : match.perfil_a === perfilId ? "lo propuso este cliente" : "lo propuso el otro cliente"}</span>
              </Persona>
            ) : (
              <>
                <Persona p={match.a} />
                <Heart className="w-4 h-4 text-gold shrink-0" />
                <Persona p={match.b} />
              </>
            )}
          </div>
          {match.fecha_cita && (
            <p className="font-body text-xs text-foreground mt-2 flex items-center gap-3 flex-wrap">
              <span className="inline-flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5 text-gold" /> {fechaCita(match.fecha_cita)}</span>
              {match.lugar && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-gold" /> {match.lugar}</span>}
              {match.estado === "cita_agendada" && !editandoCita && (
                <button onClick={() => setEditandoCita(true)} className="text-muted-foreground hover:text-foreground underline">Cambiar</button>
              )}
            </p>
          )}
        </div>
        {pendienteDeCita(match) && !editandoCita && (
          <button onClick={() => setEditandoCita(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background font-body text-sm font-semibold hover:opacity-90">
            <CalendarDays className="w-4 h-4" aria-hidden="true" /> Poner fecha
          </button>
        )}
        <PresentarMatch match={match} />
        <button
          onClick={() => setVerInforme(!verInforme)}
          className={`inline-flex items-center gap-1 ${badge} py-1 ${match.informe_enviado_at ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-background text-foreground border-border hover:bg-muted"}`}
          title="Informe de compatibilidad"
        >
          {match.informe_enviado_at ? <CheckCircle2 className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
          {match.informe_enviado_at ? "Informe enviado" : match.informe ? "Informe" : "Informe (sin generar)"}
        </button>
        {conFeedback && (
          <button
            onClick={() => setVerFeedback(!verFeedback)}
            className={`inline-flex items-center gap-1 ${badge} py-1 ${match.feedback_at ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-background text-foreground border-border hover:bg-muted"}`}
            title="Feedback tras la cita"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            {match.feedback_at
              ? `Feedback ${match.valoracion_a ?? "–"}/5 · ${match.valoracion_b ?? "–"}/5`
              : "Registrar feedback"}
          </button>
        )}
        <select
          value={match.estado}
          disabled={actualizar.isPending || (match.estado === "cerrado" && noRepiten(match))}
          onChange={(e) => cambiarEstado(e.target.value as MatchEstado)}
          className={`${badge} py-1 ${ESTADO[match.estado].color}`}
          title="Cambiar estado"
        >
          {Constants.public.Enums.match_estado.map((e) => <option key={e} value={e}>{ESTADO[e].label}</option>)}
        </select>
      </div>
      {match.estado === "cerrado" && noRepiten(match) && <p className="font-body text-sm text-rose-800 mt-2">No repiten: no se les vuelve a proponer.</p>}
      {numeroCita(match) > 1 && pendienteDeCita(match) && (
        <p className="font-body text-sm font-semibold text-amber-800 mt-2 inline-flex items-center gap-1.5"><CalendarDays className="w-4 h-4" aria-hidden="true" /> Pendientes de su {numeroCita(match)}.ª cita</p>
      )}
      <div className="mt-3 empty:hidden"><AceptarRepetir match={match} /></div>
      {match.propuesta_por && (
        <p className="font-body text-xs text-amber-700 mt-2">
          {(match.propuesta_por === match.perfil_a ? match.a : match.b)?.nombre_completo} propone {match.propuesta_franjas.map(fechaCita).join(" · ")}, en {match.propuesta_lugar}. Falta que {(match.propuesta_por === match.perfil_a ? match.b : match.a)?.nombre_completo} elija.
        </p>
      )}
      {editandoCita && <FormCita match={match} faltaInforme={faltaInforme} cerrar={() => setEditandoCita(false)} />}
      {verInforme && <PanelInforme match={match} />}
      {verFeedback && <PanelFeedback match={match} />}
    </li>
  );
};

// T6.1 · Los matches se crean al aceptar una sugerencia (trigger en la BD) o a mano (T6.6), con su informe (T6.3) y feedback (T6.5).
const MatchesTab = ({ perfil }: { perfil: Perfil }) => {
  const { data: matches = [], isLoading, error } = useMatches(perfil.id);

  return (
    <section className="bg-card border border-border rounded-2xl overflow-hidden">
      <div className="p-5 flex items-center justify-between gap-3">
        <h3 className="font-display text-sm font-semibold text-foreground flex items-center gap-2">
          <Heart className="w-4 h-4 text-gold" /> Matches
        </h3>
        <CrearMatch perfilId={perfil.id} />
      </div>
      {error ? (
        <p className="px-5 py-4 border-t border-border font-body text-sm text-rose-700">No se pudieron cargar los matches: {error.message}</p>
      ) : isLoading ? (
        <p className="px-5 py-4 border-t border-border font-body text-sm text-muted-foreground">Cargando matches…</p>
      ) : matches.length === 0 ? (
        <p className="px-5 py-4 border-t border-border font-body text-sm text-muted-foreground">
          Aún no hay matches. Se crean al aceptar una sugerencia en Compatibilidad o con "Crear match".
        </p>
      ) : (
        <ul>{matches.map((m) => <FilaMatch key={m.id} match={m} perfilId={perfil.id} />)}</ul>
      )}
    </section>
  );
};

export default MatchesTab;
