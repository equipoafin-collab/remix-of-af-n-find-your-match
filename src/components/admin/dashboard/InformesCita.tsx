import { useState } from "react";
import { CheckCircle2, ClipboardCheck, Send } from "lucide-react";
import CompartirEnlace from "@/components/admin/CompartirEnlace";
import Tarjeta from "@/components/admin/ficha/Tarjeta";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCorreoActivo, useEnviarCorreosMatch } from "@/hooks/admin/useCorreosMatch";
import { useApuntarInformeCita, useInformesCita } from "@/hooks/admin/useHistorial";
import { useMatches, type MatchConPersonas } from "@/hooks/admin/useMatches";
import { usePerfil } from "@/hooks/admin/usePerfiles";
import { citasPorInformar } from "@/lib/citas";
import { ASUNTOS, avisoCita } from "../../../../supabase/functions/_shared/correosMatch";
import EnvioAutomatico from "./EnvioAutomatico";
import ParejaFotos from "./ParejaFotos";

type Pendiente = ReturnType<typeof citasPorInformar<MatchConPersonas>>[number];

const Persona = ({ p: { match, cita, faltan }, lado }: { p: Pendiente; lado: "a" | "b" }) => {
  const { data: perfil } = usePerfil(match[`perfil_${lado}`]);
  const apuntar = useApuntarInformeCita();
  if (!perfil) return null;
  if (!faltan.includes(lado)) return (
    <li className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-4 font-body text-sm text-emerald-900">
      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" /> <span><strong>{perfil.nombre_completo}</strong> ya lo tiene.</span>
    </li>
  );
  const texto = avisoCita(perfil.nombre_completo, match[lado === "a" ? "b" : "a"]?.nombre_completo ?? "", { ...match, cita }, lado);
  return (
    <li className="rounded-xl border border-border bg-background p-4 space-y-3">
      <p className="font-body text-sm font-semibold text-foreground">Para {perfil.nombre_completo}</p>
      <p className="font-body text-sm text-foreground whitespace-pre-line rounded-lg bg-card border border-border p-3">{texto}</p>
      <details>
        <summary className="cursor-pointer font-body text-sm text-muted-foreground">Mandarlo yo (correo o WhatsApp)</summary>
        <div className="mt-3 space-y-3">
          <CompartirEnlace email={perfil.email?.trim() ?? ""} etiqueta="" asunto={ASUNTOS.informe_cita} cuerpo={texto} />
          <button onClick={() => apuntar.mutate({ matchId: match.id, perfilId: perfil.id, cita })} disabled={apuntar.isPending}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 text-white font-body text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Ya se lo he enviado
          </button>
        </div>
      </details>
    </li>
  );
};

/** Botón y ventana para mandar a cada uno el informe de su cita. */
export const EnviarInformeCita = ({ p }: { p: Pendiente }) => {
  const [abierto, setAbierto] = useState(false);
  const activo = useCorreoActivo(abierto).data === true;
  const envio = useEnviarCorreosMatch();
  return (
    <>
      <button onClick={() => setAbierto(true)} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-foreground text-background font-body text-sm font-semibold hover:opacity-90">
        <Send className="w-4 h-4" aria-hidden="true" /> Enviar informe de la cita
      </button>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">Informe de la cita</DialogTitle>
            <DialogDescription className="font-body">Esto es lo que recibe cada uno. No incluye lo que ha dicho la otra persona.</DialogDescription>
          </DialogHeader>
          {abierto && <ul className="space-y-3"><Persona p={p} lado="a" /><Persona p={p} lado="b" /></ul>}
          {activo && <EnvioAutomatico match={p.match} tipo="informe_cita" cita={p.cita} texto="Enviar a los dos" envio={envio} />}
        </DialogContent>
      </Dialog>
    </>
  );
};

const Fila = ({ p }: { p: Pendiente }) => {
  const repiten = p.match.quiere_repetir_a && p.match.quiere_repetir_b;
  return (
    <li className="rounded-2xl border border-border bg-background p-4 flex items-center justify-between gap-4 flex-wrap">
      <div className="space-y-2">
        <ParejaFotos a={p.match.a} b={p.match.b} />
        <p className="font-body text-sm text-muted-foreground flex items-center gap-2 flex-wrap">
          {p.cita}.ª cita{p.match.fecha_cita && `, ${new Date(p.match.fecha_cita).toLocaleDateString("es-ES", { day: "numeric", month: "long" })}`}
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${repiten ? "bg-emerald-100 text-emerald-900" : "bg-rose-100 text-rose-900"}`}>{repiten ? "Los dos repiten" : "No repiten"}</span>
          {p.faltan.length === 1 && <span className="text-amber-800">Falta uno</span>}
        </p>
      </div>
      <EnviarInformeCita p={p} />
    </li>
  );
};

/** Ya han contado cómo fue la cita: falta mandarles a los dos su informe. */
const InformesCita = () => {
  const matches = useMatches(), enviados = useInformesCita();
  const error = matches.error ?? enviados.error;
  const lista = matches.data && enviados.data && citasPorInformar(matches.data, enviados.data);
  return (
    <Tarjeta id="informe-cita" titulo="Informe de la cita, después del feedback" icon={ClipboardCheck} color="bg-indigo-100 text-indigo-800">
      {error ? <p className="font-body text-sm text-rose-700">No se pudieron cargar: {error.message}</p>
        : !lista ? <p className="font-body text-sm text-muted-foreground">Cargando…</p>
          : !lista.length ? <p className="font-body text-sm text-muted-foreground">Cuando los dos te digan si repiten, aparecerán aquí.</p>
            : <ul className="space-y-3">{lista.map((p) => <Fila key={`${p.match.id}-${p.cita}`} p={p} />)}</ul>}
    </Tarjeta>
  );
};

export default InformesCita;
