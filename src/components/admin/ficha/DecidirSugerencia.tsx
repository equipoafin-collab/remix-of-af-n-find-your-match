import { useState } from "react";
import { Check, X } from "lucide-react";
import { useDecidirSugerencia } from "@/hooks/admin/useSugerencias";
import { MOTIVOS_RECHAZO as MOTIVOS } from "../../../../supabase/functions/_shared/aprendizaje";

// Chips de la sección 3.2; se guardan en motivo_decision ("Distancia, Edad — texto") y el aprendizaje los lee (T5.3).
const MOTIVOS_RECHAZO = Object.keys(MOTIVOS);

/** Aprobar o rechazar una sugerencia pendiente; al rechazar se puede decir por qué. */
const DecidirSugerencia = ({ id, perfilId }: { id: string; perfilId: string }) => {
  const decidir = useDecidirSugerencia();
  const [rechazando, setRechazando] = useState(false);
  const [motivos, setMotivos] = useState<string[]>([]);
  const [texto, setTexto] = useState("");
  const alternarMotivo = (m: string) => setMotivos((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));
  const rechazar = () =>
    decidir.mutate({ id, perfilId, estado: "rechazada", motivo: [motivos.join(", "), texto.trim()].filter(Boolean).join(" — ") || null });

  if (rechazando) return (
    <div className="space-y-2 border-t border-border pt-3">
      <p className="font-body text-xs font-medium text-foreground">¿Por qué no encaja? (opcional)</p>
      <div className="flex flex-wrap gap-1.5">
        {MOTIVOS_RECHAZO.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => alternarMotivo(m)}
            className={`px-2.5 py-1 rounded-full text-xs font-body border transition-colors ${motivos.includes(m) ? "bg-rose-600 text-white border-rose-600" : "bg-card text-foreground border-border hover:border-rose-300"}`}
          >
            {m}
          </button>
        ))}
      </div>
      <input
        aria-label="Otro motivo de rechazo"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        maxLength={300}
        placeholder="Otro motivo…"
        className="w-full px-3 py-2 rounded-lg border border-border bg-card font-body text-sm"
      />
      <div className="flex justify-end gap-2">
        <button onClick={() => setRechazando(false)} className="px-3 py-1.5 rounded-lg border border-border font-body text-sm text-muted-foreground hover:text-foreground">
          Cancelar
        </button>
        <button onClick={rechazar} disabled={decidir.isPending} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-body text-sm font-semibold disabled:opacity-50">
          Confirmar rechazo
        </button>
      </div>
    </div>
  );
  return (
    <div className="flex gap-2">
      <button
        onClick={() => decidir.mutate({ id, perfilId, estado: "aceptada", motivo: null })}
        disabled={decidir.isPending}
        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white font-body text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
      >
        <Check className="w-4 h-4" /> Aprobar
      </button>
      <button
        onClick={() => setRechazando(true)}
        disabled={decidir.isPending}
        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 text-rose-700 font-body text-sm font-semibold hover:bg-rose-50 disabled:opacity-50"
      >
        <X className="w-4 h-4" /> Rechazar
      </button>
    </div>
  );
};

export default DecidirSugerencia;
