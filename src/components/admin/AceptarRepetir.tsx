import { CalendarHeart, Loader2 } from "lucide-react";
import { useAceptarRepetir, type MatchConPersonas } from "@/hooks/admin/useMatches";
import { numeroCita, quierenRepetir } from "@/lib/citas";

/** Los dos quieren volver a verse: la psicóloga lo acepta y quedan pendientes de su próxima cita. Si no toca, no sale nada. */
const AceptarRepetir = ({ match }: { match: MatchConPersonas }) => {
  const aceptar = useAceptarRepetir();
  if (!quierenRepetir(match)) return null;
  return (
    <div className="flex items-center justify-between gap-3 flex-wrap rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3">
      <p className="font-body text-sm text-emerald-900 inline-flex items-center gap-2">
        <CalendarHeart className="w-5 h-5 shrink-0" aria-hidden="true" /> <span><strong>Los dos quieren repetir.</strong> ¿Les das otra cita?</span>
      </p>
      <button
        onClick={() => aceptar.mutate(match.id)}
        disabled={aceptar.isPending}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white font-body text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50"
      >
        {aceptar.isPending && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />} Aceptar la {numeroCita(match) + 1}.ª cita
      </button>
    </div>
  );
};

export default AceptarRepetir;
