import { Phone, PhoneCall, Star, ThumbsDown, ThumbsUp } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { toast } from "@/hooks/use-toast";
import { useAceptarRepetir, useActualizarMatch, type MatchConPersonas } from "@/hooks/admin/useMatches";
import { noRepiten, quierenRepetir } from "@/lib/citas";
import AceptarRepetir from "./AceptarRepetir";

type Lado = "a" | "b";

/** Tras la cita se llama a los dos: si ya se ha hablado con cada uno, qué nota le pone y si repetiría. */
const LlamarTrasCita = ({ match }: { match: MatchConPersonas }) => {
  const actualizar = useActualizarMatch();
  const aceptar = useAceptarRepetir();
  const ocupado = actualizar.isPending || aceptar.isPending;

  const guardar = (cambios: Parameters<typeof actualizar.mutate>[0]["cambios"]) =>
    actualizar.mutate({ id: match.id, cambios }, {
      onSuccess: () => {
        const nuevo = { ...match, ...cambios };
        if (noRepiten(nuevo)) toast({ title: "No repiten: pareja cerrada", description: "No se les vuelve a proponer. Si es un error, cámbialo en Matches, en la valoración de su cita." });
        // Con las dos notas puestas pasan solos a citas pendientes. Sin ellas no: al archivar la cita ya no se podrían poner.
        if (quierenRepetir(nuevo) && nuevo.valoracion_a && nuevo.valoracion_b) aceptar.mutate(match.id);
      },
      onError: (e) => toast({ title: "No se pudo guardar", description: e.message, variant: "destructive" }),
    });
  // Lo que cuenta en la llamada confirma que han quedado, y pasa a ser de la psicóloga (como en useGuardarFeedback).
  const responder = (lado: Lado, cambios: Parameters<typeof guardar>[0]) =>
    guardar({ ...cambios, [`feedback_${lado}_cliente`]: false, feedback_at: new Date().toISOString(), ...(match.estado === "cita_agendada" && { estado: "cita_realizada" as const }) });

  return (
    <div className="space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        {(["a", "b"] as const).map((lado) => {
          const p = match[lado];
          const nombre = p?.nombre_completo.trim().split(/\s+/)[0] ?? "?";
          const [llamado, repite, nota] = [match[`llamado_${lado}_at`], match[`quiere_repetir_${lado}`], match[`valoracion_${lado}`]];
          return (
            <div key={lado} className="rounded-xl border border-border bg-card p-3 space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <FotoPerfil path={p?.foto_url} nombre={p?.nombre_completo ?? "?"} className="w-10 h-10 rounded-full text-xs shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-body text-sm font-semibold text-foreground">{nombre}</p>
                  {p?.telefono ? <a href={`tel:${p.telefono.replace(/[^\d+]/g, "")}`} className="font-body text-xs text-gold-texto hover:underline">{p.telefono}</a>
                    : <span className="font-body text-xs text-muted-foreground">Sin teléfono</span>}
                </div>
                <button type="button" disabled={ocupado} aria-pressed={!!llamado} title={llamado ? "Pulsa si aún no le has llamado" : "Pulsa cuando le hayas llamado"}
                  onClick={() => guardar({ [`llamado_${lado}_at`]: llamado ? null : new Date().toISOString() })}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg font-body text-sm font-semibold disabled:opacity-50 ${llamado ? "bg-emerald-100 text-emerald-900" : "bg-foreground text-background hover:opacity-90"}`}>
                  {llamado ? <PhoneCall className="w-4 h-4" aria-hidden="true" /> : <Phone className="w-4 h-4" aria-hidden="true" />} {llamado ? "Ya llamado" : "Llamar"}
                </button>
              </div>
              <div className="flex" role="group" aria-label={`Nota que pone ${nombre}`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" disabled={ocupado} aria-label={`${n} de 5`} aria-pressed={nota === n} onClick={() => responder(lado, { [`valoracion_${lado}`]: n })} className="p-0.5">
                    <Star className={`w-7 h-7 ${n <= (nota ?? 0) ? "fill-amber-400 text-amber-500" : "text-muted-foreground/50"}`} aria-hidden="true" />
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label={`¿${nombre} repite?`}>
                {([[true, "Repite", ThumbsUp, "bg-emerald-700 border-emerald-700 text-white"], [false, "No repite", ThumbsDown, "bg-rose-700 border-rose-700 text-white"]] as const).map(([valor, texto, Icon, color]) => (
                  <button key={texto} type="button" disabled={ocupado} aria-pressed={repite === valor} onClick={() => responder(lado, { [`quiere_repetir_${lado}`]: valor })}
                    className={`inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg border font-body text-sm font-semibold disabled:opacity-50 ${repite === valor ? color : "border-border bg-background text-foreground hover:bg-muted"}`}>
                    <Icon className="w-4 h-4" aria-hidden="true" /> {texto}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {quierenRepetir(match) && !aceptar.isPending && (
        <>
          {!(match.valoracion_a && match.valoracion_b) && <p className="font-body text-sm text-amber-800">Pon la nota de los dos y pasarán solos a citas pendientes. Si sigues sin ella, luego ya no podrás ponerla.</p>}
          <AceptarRepetir match={match} />
        </>
      )}
    </div>
  );
};

export default LlamarTrasCita;
