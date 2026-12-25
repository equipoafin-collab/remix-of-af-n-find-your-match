import { Link } from "react-router-dom";
import { CheckCircle2, Download, Loader2, Send, Sparkles } from "lucide-react";
import CompartirEnlace from "@/components/admin/CompartirEnlace";
import InformeVisual from "@/components/InformeVisual";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { useActualizarMatch, useGenerarInforme, type MatchConPersonas } from "@/hooks/admin/useMatches";
import { useCorreoActivo, useEnviarCorreosMatch, useInformesPorCorreo } from "@/hooks/admin/useCorreosMatch";
import { usePerfil } from "@/hooks/admin/usePerfiles";
import { exportarInformePdf } from "@/lib/informePdf";
import { avisoInforme } from "@/lib/matches";
import { validarInforme } from "../../../../supabase/functions/_shared/informe";
import { veInformeEnArea } from "../../../../supabase/functions/_shared/correosMatch";
import EnvioAutomatico from "./EnvioAutomatico";

const nombre = (p: MatchConPersonas["a"]) => p?.nombre_completo.trim().split(/\s+/)[0] ?? "?";

const Mensaje = ({ perfilId, enviado }: { perfilId: string; enviado: boolean }) => {
  const { data: p } = usePerfil(perfilId);
  if (!p) return null;
  if (enviado) return (
    <li className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-4 font-body text-sm text-emerald-900">
      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" /> <span><strong>{p.nombre_completo}</strong> ya lo tiene en su correo.</span>
    </li>
  );
  const enlace = veInformeEnArea(p) ? `${window.location.origin}/mi-area/matches` : undefined;
  return (
    <li className="rounded-xl border border-border bg-background p-4 space-y-2">
      <p className="font-body text-sm font-semibold text-foreground">{p.nombre_completo}</p>
      <p className={`font-body text-xs ${enlace ? "text-emerald-800" : "text-amber-800"}`}>{enlace ? "Ya puede verlo en su área." : "No lo ve en su área (es solo para Premium): adjunta el PDF al mensaje."}</p>
      <CompartirEnlace enlace={enlace} email={p.email?.trim() ?? ""} etiqueta={`Enlace para ${p.nombre_completo}`} asunto="Vuestro informe de afinidad" cuerpo={avisoInforme(p.nombre_completo, enlace)} />
    </li>
  );
};

/** El informe de afinidad, tal como lo verán, y el botón para enviarlo a los dos. */
const EnviarInforme = ({ match, abierto, cambiar }: { match: MatchConPersonas; abierto: boolean; cambiar: (abierto: boolean) => void }) => {
  const generar = useGenerarInforme();
  const actualizar = useActualizarMatch();
  const activo = useCorreoActivo(abierto).data === true;
  const envio = useEnviarCorreosMatch();
  const porCorreo = useInformesPorCorreo(match.id, abierto).data ?? {};
  const cuantos = [match.perfil_a, match.perfil_b].filter((id) => id in porCorreo).length;
  // Con el informe ya marcado, el botón solo sigue si el envío automático llegó a uno y falta el otro.
  const mandarSolo = activo && (match.informe_enviado_at ? cuantos === 1 : true);
  const informe = validarInforme(match.informe);
  const [a, b] = [nombre(match.a), nombre(match.b)];
  const enviar = () =>
    actualizar.mutate(
      { id: match.id, cambios: { informe_enviado_at: new Date().toISOString(), ...(match.estado === "propuesto" && { estado: "informe_enviado" as const }) } },
      { onError: (e) => toast({ title: "No se pudo enviar", description: e.message, variant: "destructive" }) },
    );
  return (
    <Dialog open={abierto} onOpenChange={cambiar}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">Informe de afinidad de {a} y {b}</DialogTitle>
          <DialogDescription className="font-body">
            {!informe ? "Se prepara con lo que cada uno respondió en su cuestionario y su DISC." : cuantos === 2 ? "Ya lo tienen los dos en su correo." : match.informe_enviado_at ? "Mándales el mensaje a cada uno por separado." : "Así lo verán. Revisa que no aparezca nada de las sesiones ni de tus notas."}
          </DialogDescription>
        </DialogHeader>
        {!informe ? (
          <button onClick={() => generar.mutate(match.id)} disabled={generar.isPending}
            className="w-full py-8 rounded-2xl border-2 border-dashed border-gold bg-gold/10 flex flex-col items-center gap-2 text-foreground disabled:opacity-60">
            {generar.isPending ? <Loader2 className="w-10 h-10 animate-spin" aria-hidden="true" /> : <Sparkles className="w-10 h-10 text-gold" aria-hidden="true" />}
            <strong className="font-display text-lg">{generar.isPending ? "Preparando el informe…" : "Preparar el informe"}</strong>
          </button>
        ) : (
          <div className="space-y-4">
            {match.informe_enviado_at && (
              <>
                <p className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-300 p-3 font-body text-sm text-emerald-900">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" /> {cuantos === 2 ? "Enviado a los dos por correo." : cuantos === 1 ? "Enviado a una de las dos personas. Falta la otra." : `Marcado como enviado el ${new Date(match.informe_enviado_at).toLocaleDateString("es-ES")}. Falta que mandes el mensaje si aún no lo has hecho.`}
                </p>
                <ul className="space-y-3">{[match.perfil_a, match.perfil_b].map((id) => <Mensaje key={id} perfilId={id} enviado={id in porCorreo} />)}</ul>
              </>
            )}
            <InformeVisual informe={informe} nombres={[a, b]} />
            {!match.presentado_at && <p className="font-body text-sm text-amber-800">Primero avísales de su match: hasta entonces no ven nada en su área.</p>}
            <div className="sticky -bottom-6 -mx-6 -mb-6 px-6 py-4 bg-background border-t border-border flex items-center gap-3 flex-wrap">
              {mandarSolo && <EnvioAutomatico match={match} tipo="informe" texto="Enviar informe de afinidad a ambos" envio={envio} desactivado={!match.presentado_at} />}
              {!match.informe_enviado_at && !activo && (
                <button onClick={enviar} disabled={actualizar.isPending || !match.presentado_at}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 text-white font-body text-base font-semibold hover:bg-emerald-800 disabled:opacity-50">
                  <Send className="w-5 h-5" aria-hidden="true" /> Enviar informe de afinidad a ambos
                </button>
              )}
              <button onClick={() => exportarInformePdf(informe, a, b)} className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-border font-body text-sm font-semibold text-foreground hover:bg-muted">
                <Download className="w-4 h-4" aria-hidden="true" /> PDF
              </button>
              <Link to={`/admin/perfiles/${match.perfil_a}?tab=matches`} className="font-body text-sm text-gold-texto hover:underline">Cambiar textos</Link>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default EnviarInforme;
