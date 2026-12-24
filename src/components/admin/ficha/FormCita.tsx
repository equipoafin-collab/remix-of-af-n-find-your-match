import { useState } from "react";
import { toast } from "@/hooks/use-toast";
import { useActualizarMatch, type MatchConPersonas } from "@/hooks/admin/useMatches";
import { aLocal } from "@/lib/matches";

const campo = "mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background font-body text-sm";
const etiqueta = "font-body text-xs text-muted-foreground uppercase tracking-wider";
const onError = (error: Error) => toast({ title: "Error", description: error.message, variant: "destructive" });

/** Fecha y lugar de la cita de un match: al guardar, pasa a "cita agendada". */
const FormCita = ({ match, cerrar, faltaInforme }: { match: MatchConPersonas; cerrar: () => void; faltaInforme: boolean }) => {
  const actualizar = useActualizarMatch();
  const [fecha, setFecha] = useState(match.fecha_cita ? aLocal(match.fecha_cita) : "");
  const [lugar, setLugar] = useState(match.lugar ?? "");

  const guardar = () =>
    actualizar.mutate(
      { id: match.id, cambios: { estado: "cita_agendada", fecha_cita: new Date(fecha).toISOString(), lugar: lugar.trim() || null } },
      { onSuccess: () => { toast({ title: "Cita guardada" }); cerrar(); }, onError },
    );

  return (
    <div className="mt-3 p-4 rounded-xl border border-border bg-background/50 space-y-3">
      {faltaInforme && (
        <p className="font-body text-xs text-amber-700">
          El informe de compatibilidad aún no se ha enviado y hay un cliente Premium. Puedes agendar igualmente.
        </p>
      )}
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className={etiqueta}>Fecha y hora de la cita</label>
          <input aria-label="Fecha y hora de la cita" type="datetime-local" value={fecha} onChange={(e) => setFecha(e.target.value)} className={campo} />
        </div>
        <div>
          <label className={etiqueta}>Lugar</label>
          <input aria-label="Lugar" value={lugar} onChange={(e) => setLugar(e.target.value)} maxLength={200} placeholder="Opcional" className={campo} />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button onClick={cerrar} className="px-3 py-1.5 rounded-lg border border-border font-body text-sm text-muted-foreground hover:text-foreground">
          Cancelar
        </button>
        <button onClick={guardar} disabled={!fecha || actualizar.isPending} className="px-3 py-1.5 rounded-lg bg-foreground text-background font-body text-sm font-semibold disabled:opacity-50">
          Guardar cita
        </button>
      </div>
    </div>
  );
};

export default FormCita;
