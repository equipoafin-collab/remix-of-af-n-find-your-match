import type { ReactNode } from "react";
import { CalendarHeart, HeartHandshake, Palette, Star, type LucideIcon } from "lucide-react";
import { useMatches } from "@/hooks/admin/useMatches";
import { citasDe, opinionesRecibidas } from "@/lib/citas";
import { NOMBRE_COLOR, type Color } from "@/lib/coloresDisc";
import { DISC_META, type DiscType } from "@/lib/disc";
import type { Perfil } from "@/types/admin";

const Dato = ({ ir, icon: Icon, valor, texto, color }: { ir: string; icon: LucideIcon; valor: ReactNode; texto: string; color: string }) => (
  <button
    type="button"
    onClick={() => document.getElementById(`ficha-${ir}`)?.scrollIntoView({ block: "start", behavior: "smooth" })}
    className={`text-left rounded-2xl p-4 border hover:shadow-md transition-shadow ${color}`}
  >
    <Icon className="w-6 h-6 mb-2" aria-hidden="true" />
    <strong className="block font-display text-3xl leading-tight tabular-nums">{valor}</strong>
    <span className="font-body text-sm">{texto}</span>
  </button>
);

/** Lo principal de la persona en cuatro tarjetas; cada una baja a su bloque. */
const DeUnVistazo = ({ perfil }: { perfil: Perfil }) => {
  const { data } = useMatches(perfil.id);
  const disc = perfil.disc_perfil && perfil.disc_perfil in NOMBRE_COLOR ? (perfil.disc_perfil as Color & DiscType) : null;
  const citas = citasDe(data ?? [], perfil.id).hechas;
  const { media } = opinionesRecibidas(citas);
  const contar = (n: number) => (data ? n : "…");
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <Dato ir="disc" icon={Palette} valor={disc ? NOMBRE_COLOR[disc] : "Sin color"} texto={disc ? `DISC · ${DISC_META[disc].title}` : "Falta su test DISC"}
        color={disc ? `${DISC_META[disc].bg} ${DISC_META[disc].text} border-transparent` : "bg-muted text-foreground border-border"} />
      <Dato ir="aprobados" icon={HeartHandshake} valor={contar(data?.length ?? 0)} texto={data?.length === 1 ? "match aprobado" : "matches aprobados"} color="bg-rose-50 text-rose-900 border-rose-200" />
      <Dato ir="citas" icon={CalendarHeart} valor={contar(citas.length)} texto={citas.length === 1 ? "cita tenida" : "citas tenidas"} color="bg-violet-50 text-violet-900 border-violet-200" />
      <Dato ir="opiniones" icon={Star} valor={data ? (media?.toLocaleString("es-ES", { maximumFractionDigits: 1 }) ?? "—") : "…"} texto={media === null ? "aún sin valorar" : "nota que le ponen, de 5"} color="bg-amber-50 text-amber-900 border-amber-200" />
    </div>
  );
};

export default DeUnVistazo;
