import { AlertTriangle, Loader2, Send } from "lucide-react";
import type { useEnviarCorreosMatch } from "@/hooks/admin/useCorreosMatch";
import type { MatchConPersonas } from "@/hooks/admin/useMatches";
import type { TipoCorreoMatch } from "../../../../supabase/functions/_shared/correosMatch";

/** El botón que manda el correo a los dos y, si a alguien no le ha llegado, por qué. */
const EnvioAutomatico = ({ match, tipo, cita, texto, envio, desactivado }: {
  match: MatchConPersonas; tipo: TipoCorreoMatch; cita?: number; texto: string; envio: ReturnType<typeof useEnviarCorreosMatch>; desactivado?: boolean;
}) => {
  const fallos = envio.data?.filter((e) => !e.ok) ?? [];
  return (
    <div className="flex-1 space-y-3">
      <button onClick={() => envio.mutate({ matchId: match.id, tipo, cita })} disabled={envio.isPending || desactivado}
        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 text-white font-body text-base font-semibold hover:bg-emerald-800 disabled:opacity-50">
        {envio.isPending ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : <Send className="w-5 h-5" aria-hidden="true" />}
        {envio.isPending ? "Enviando…" : fallos.length ? "Volver a intentarlo" : texto}
      </button>
      {fallos.map((f) => (
        <p key={f.lado} role="alert" className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-300 p-3 font-body text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" /> <span>A {match[f.lado]?.nombre_completo} no se le ha enviado: {f.motivo}.</span>
        </p>
      ))}
    </div>
  );
};

export default EnvioAutomatico;
