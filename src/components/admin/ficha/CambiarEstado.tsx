import { useState } from "react";
import { Ban, CheckCircle2, Flag, PauseCircle, type LucideIcon } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Constants } from "@/integrations/supabase/types";
import { toast } from "@/hooks/use-toast";
import { useCambiarEstado } from "@/hooks/admin/usePerfiles";
import type { EstadoCliente, Perfil } from "@/types/admin";

// Reglas de cambiar_estado_cliente (T1.5), contadas a la psicóloga antes de confirmar.
const CONSECUENCIAS: Record<EstadoCliente, string> = {
  activo: "Vuelve a entrar en el matching. Todo su historial (sesiones, notas, matches) sigue intacto.",
  pausado:
    "Deja de aparecer en nuevos matches y caducan las sugerencias pendientes donde es candidato. Conserva sus tareas y su historial, y se puede reactivar cuando quieras.",
  baja:
    "Sale del matching: se cancelan sus tareas pendientes, caducan sus sugerencias y se cierran sus alertas. También se cierran sus matches que aún no han tenido la cita, y te avisamos para que se lo digas a la otra persona. No se borra nada: sesiones, notas y matches se conservan y se puede reactivar.",
  finalizado:
    "Plan terminado o pareja encontrada. Igual que Pausado a efectos de matching y no genera alertas. Conserva tareas e historial.",
};

const BOTON: Record<EstadoCliente, { icon: LucideIcon; color: string }> = {
  activo: { icon: CheckCircle2, color: "bg-emerald-700 text-white border-emerald-700" },
  pausado: { icon: PauseCircle, color: "bg-amber-300 text-amber-950 border-amber-300" },
  baja: { icon: Ban, color: "bg-rose-700 text-white border-rose-700" },
  finalizado: { icon: Flag, color: "bg-blue-700 text-white border-blue-700" },
};

const CambiarEstado = ({ perfil }: { perfil: Perfil }) => {
  const [destino, setDestino] = useState<EstadoCliente | null>(null);
  const [motivo, setMotivo] = useState("");
  const cambiarEstado = useCambiarEstado();

  const cerrar = () => {
    setDestino(null);
    setMotivo("");
  };

  const confirmar = () => {
    if (!destino) return;
    cambiarEstado.mutate(
      { perfilId: perfil.id, estado: destino, motivo },
      {
        onSuccess: () => {
          toast({ title: "Estado actualizado", description: `${perfil.nombre_completo} pasa a ${destino}.` });
          cerrar();
        },
        onError: (error) => toast({ title: "Error", description: error.message, variant: "destructive" }),
      },
    );
  };

  return (
    <div>
      <p id="estado-cliente" className="font-body text-xs text-muted-foreground uppercase tracking-wider">Estado del cliente</p>
      {/* Elegir otro abre la confirmación; el marcado es siempre el guardado. */}
      <div role="group" aria-labelledby="estado-cliente" className="mt-1.5 grid grid-cols-2 gap-1.5">
        {Constants.public.Enums.estado_cliente.map((s) => {
          const { icon: Icon, color } = BOTON[s];
          const puesto = perfil.estado_cliente === s;
          return (
            <button key={s} type="button" aria-pressed={puesto} onClick={() => !puesto && setDestino(s)}
              className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border font-body text-xs font-semibold capitalize ${puesto ? color : "border-border bg-background text-muted-foreground hover:text-foreground"}`}>
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" /> {s}
            </button>
          );
        })}
      </div>

      <AlertDialog open={destino !== null} onOpenChange={(abierto) => !abierto && cerrar()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">
              ¿Pasar a <span className="capitalize">{destino}</span> a {perfil.nombre_completo}?
            </AlertDialogTitle>
            <AlertDialogDescription className="font-body">{destino && CONSECUENCIAS[destino]}</AlertDialogDescription>
          </AlertDialogHeader>
          <textarea
            aria-label="Motivo del cambio de estado"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            rows={3}
            placeholder="Motivo (opcional, queda registrado)"
            className="w-full px-3 py-2 rounded-lg border border-border bg-background font-body text-sm resize-y"
          />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cambiarEstado.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={cambiarEstado.isPending}
              onClick={(e) => {
                e.preventDefault(); // se cierra al terminar, no al pulsar
                confirmar();
              }}
              className={destino === "baja" ? "bg-rose-600 hover:bg-rose-700" : undefined}
            >
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default CambiarEstado;
