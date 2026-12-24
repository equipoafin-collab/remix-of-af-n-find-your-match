import { Brain, FileHeart, Mail, PhoneCall, ShieldCheck, type LucideIcon } from "lucide-react";
import { useAgendaSemana } from "@/hooks/admin/useDashboard";
import { useMatches } from "@/hooks/admin/useMatches";
import { usePorAprobar } from "@/hooks/admin/usePorAprobar";
import { gruposMatches, numeroCita, porLlamar } from "@/lib/citas";
import { pasosMatch } from "@/lib/matches";

const Dato = ({ ir, icon: Icon, valor, error, texto, color }: { ir: string; icon: LucideIcon; valor: number | undefined; error: Error | null; texto: string; color: string }) => (
  <button type="button" onClick={() => document.getElementById(`ficha-${ir}`)?.scrollIntoView({ block: "start", behavior: "smooth" })}
    className={`text-left rounded-2xl p-5 hover:shadow-md transition-shadow ${color}`}>
    <Icon className="w-7 h-7 mb-2" aria-hidden="true" />
    <strong className="block font-display text-4xl leading-tight tabular-nums">{valor ?? (error ? "—" : "…")}</strong>
    <span className="font-body text-sm font-semibold">{texto}</span>
  </button>
);

/** Lo que tiene hoy la psicóloga, en cinco números. */
const ResumenDia = () => {
  const agenda = useAgendaSemana();
  const aprobar = usePorAprobar();
  const matches = useMatches();
  const pasos = matches.data && gruposMatches(matches.data).porQuedar.filter((m) => numeroCita(m) === 1).map(pasosMatch);
  const hoy = new Date().toDateString();
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      <Dato ir="agenda" icon={Brain} error={agenda.error} valor={agenda.data?.filter((e) => !e.cita && new Date(e.hora).toDateString() === hoy).length} texto="sesiones hoy" color="bg-teal-100 text-teal-950" />
      <Dato ir="aprobar" icon={ShieldCheck} error={aprobar.error} valor={aprobar.data?.length} texto="por aprobar" color="bg-amber-100 text-amber-950" />
      <Dato ir="aprobados" icon={Mail} error={matches.error} valor={pasos?.filter((p) => p.avisados < 2).length} texto="por avisar" color="bg-rose-100 text-rose-950" />
      <Dato ir="aprobados" icon={FileHeart} error={matches.error} valor={pasos?.filter((p) => !p.informe).length} texto="informes por enviar" color="bg-violet-100 text-violet-950" />
      <Dato ir="llamar" icon={PhoneCall} error={matches.error} valor={matches.data && porLlamar(matches.data).length} texto="parejas por llamar" color="bg-sky-100 text-sky-950" />
    </div>
  );
};

export default ResumenDia;
