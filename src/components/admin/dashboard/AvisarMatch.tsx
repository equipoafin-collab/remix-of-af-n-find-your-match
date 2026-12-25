import { CheckCircle2 } from "lucide-react";
import CompartirEnlace from "@/components/admin/CompartirEnlace";
import { FormPresentar } from "@/components/admin/ficha/PresentarMatch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { useActualizarMatch, useMotivosSugerencia, type MatchConPersonas } from "@/hooks/admin/useMatches";
import { useCorreoActivo, useEnviarCorreosMatch } from "@/hooks/admin/useCorreosMatch";
import { usePerfil } from "@/hooks/admin/usePerfiles";
import { avisoNuevoMatch, avisoPersona } from "@/lib/matches";
import EnvioAutomatico from "./EnvioAutomatico";

const Persona = ({ match, lado }: { match: MatchConPersonas; lado: "a" | "b" }) => {
  const { data: p } = usePerfil(match[`perfil_${lado}`]); // de v_clientes: trae el email y si tiene área
  const actualizar = useActualizarMatch();
  const avisado = match[`avisado_${lado}_at`];
  const enlace = `${window.location.origin}/mi-area/matches`;
  const problema = p && avisoPersona(p);
  const apuntar = (cuando: string | null) =>
    actualizar.mutate({ id: match.id, cambios: { [`avisado_${lado}_at`]: cuando } }, { onError: (e) => toast({ title: "Error", description: e.message, variant: "destructive" }) });
  return (
    <li className={`rounded-xl border p-4 space-y-3 ${avisado ? "border-emerald-300 bg-emerald-50" : "border-border bg-background"}`}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className={`font-body text-sm font-semibold ${avisado ? "text-emerald-900" : "text-foreground"}`}>{match[lado]?.nombre_completo}</p>
        {avisado ? (
          <span className="inline-flex items-center gap-1.5 font-body text-sm text-emerald-800"><CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Avisado el {new Date(avisado).toLocaleDateString("es-ES")}
            <button onClick={() => apuntar(null)} disabled={actualizar.isPending} className="underline text-xs">Deshacer</button></span>
        ) : (
          <button onClick={() => apuntar(new Date().toISOString())} disabled={actualizar.isPending || !p}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-body text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Ya se lo he enviado
          </button>
        )}
      </div>
      {problema && <p className="font-body text-xs text-amber-800">Ojo: {problema}</p>}
      {!avisado && p && (
        <CompartirEnlace enlace={enlace} email={p.email?.trim() ?? ""} etiqueta={`Enlace para ${p.nombre_completo}`}
          asunto="Tenemos una persona que encaja contigo" cuerpo={avisoNuevoMatch(p.nombre_completo, enlace, !!match.fecha_cita)} />
      )}
    </li>
  );
};

/** Avisar a los dos de que hay una persona que encaja con ellos: primero se presenta en su área y luego se manda el mensaje a cada uno. */
const AvisarMatch = ({ match, abierto, cambiar }: { match: MatchConPersonas; abierto: boolean; cambiar: (abierto: boolean) => void }) => {
  const sugerencia = useMotivosSugerencia(match.sugerencia_id, abierto);
  const activo = useCorreoActivo(abierto).data === true;
  const envio = useEnviarCorreosMatch();
  const avisados = !!match.avisado_a_at && !!match.avisado_b_at;
  const personas = <ul className="space-y-3"><Persona match={match} lado="a" /><Persona match={match} lado="b" /></ul>;
  return (
    <Dialog open={abierto} onOpenChange={cambiar}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">Avisar a los dos</DialogTitle>
          <DialogDescription className="font-body">
            {match.presentado_at && activo ? "Les llega un correo a cada uno por separado, sin el nombre de la otra persona."
              : match.presentado_at ? "El mensaje ya está escrito: ábrelo en tu correo o en WhatsApp, envíalo y márcalo aquí."
              : "Primero escribe por qué encajan. Lo verán en su área al abrir el mensaje."}
          </DialogDescription>
        </DialogHeader>
        {abierto && (match.presentado_at
          ? !activo || avisados ? personas : (
            <div className="space-y-4">
              <EnvioAutomatico match={match} tipo="aviso" texto="Enviar correo a los dos" envio={envio} />
              <details open={envio.data?.some((e) => !e.ok)}>
                <summary className="cursor-pointer font-body text-sm text-muted-foreground">Prefiero mandarlo yo (correo o WhatsApp)</summary>
                <div className="mt-3">{personas}</div>
              </details>
            </div>
          )
          : <FormPresentar match={match} motivosSugerencia={sugerencia.data ?? []} cerrar={() => undefined} />)}
      </DialogContent>
    </Dialog>
  );
};

export default AvisarMatch;
