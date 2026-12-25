import { Link } from "react-router-dom";
import { Brain, CalendarHeart, ClipboardCheck, FileHeart, Mail, PhoneCall, ShieldCheck, type LucideIcon } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { useAgendaSemana } from "@/hooks/admin/useDashboard";
import { useInformesCita } from "@/hooks/admin/useHistorial";
import { useMatches, type MatchConPersonas } from "@/hooks/admin/useMatches";
import { usePorAprobar } from "@/hooks/admin/usePorAprobar";
import { citasPorInformar, gruposMatches, numeroCita, panelCitas, porLlamar } from "@/lib/citas";
import { pasosMatch } from "@/lib/matches";

type Persona = { id: string; nombre_completo: string; foto_url: string | null };
const TOPE = 4;

const Dato = ({ ir, icon: Icon, valor, error, texto, detalle, color, personas = [], tab }: {
  ir: string; icon: LucideIcon; valor: number | undefined; error: Error | null; texto: string; detalle?: string; color: string; personas?: Persona[]; tab?: string;
}) => {
  const caras = [...new Map(personas.map((p) => [p.id, p])).values()];
  return (
    <div className={`rounded-2xl p-5 flex flex-col hover:shadow-md transition-shadow ${color}`}>
      <button type="button" onClick={() => document.getElementById(`ficha-${ir}`)?.scrollIntoView({ block: "start", behavior: "smooth" })} className="text-left flex-1 flex flex-col items-start">
        <Icon className="w-7 h-7 mb-2" aria-hidden="true" />
        <strong className="block font-display text-4xl leading-tight tabular-nums">{valor ?? (error ? "—" : "…")}</strong>
        <span className="block font-body text-sm font-semibold">{texto}</span>
        {detalle && <span className="block font-body text-xs">{detalle}</span>}
      </button>
      {caras.length > 0 && (
        <span className="mt-3 flex items-center gap-1.5 flex-wrap">
          {caras.slice(0, TOPE).map((p) => (
            <Link key={p.id} to={`/admin/perfiles/${p.id}${tab ? `?tab=${tab}` : ""}`} title={p.nombre_completo} aria-label={`Ir al perfil de ${p.nombre_completo}`} className="rounded-full hover:ring-2 hover:ring-current">
              <FotoPerfil path={p.foto_url} nombre={p.nombre_completo} className="w-9 h-9 rounded-full text-xs border-2 border-white" />
            </Link>
          ))}
          {caras.length > TOPE && <span className="font-body text-xs font-semibold">+{caras.length - TOPE}</span>}
        </span>
      )}
    </div>
  );
};

const deMatches = (lista: MatchConPersonas[] | undefined) => lista?.flatMap((m) => [m.a, m.b]).filter((p) => !!p);

/** El camino de cada pareja en siete casillas, desde la sesión hasta el informe de la cita. Las caras llevan a su perfil. */
const ResumenDia = () => {
  const agenda = useAgendaSemana();
  const aprobar = usePorAprobar();
  const { data, error } = useMatches();
  const enviados = useInformesCita();
  const hoy = new Date().toDateString();
  const sesiones = agenda.data?.filter((e) => !e.cita && new Date(e.hora).toDateString() === hoy);
  const nuevos = data && gruposMatches(data).porQuedar.filter((m) => numeroCita(m) === 1);
  const avisar = nuevos?.filter((m) => pasosMatch(m).avisados < 2), informe = nuevos?.filter((m) => !pasosMatch(m).informe);
  const enCita = data && panelCitas(data).conFecha, llamar = data && porLlamar(data);
  const informar = data && enviados.data && citasPorInformar(data, enviados.data);
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      <Dato ir="agenda" icon={Brain} error={agenda.error} valor={sesiones?.length} personas={sesiones?.flatMap((s) => s.personas)} tab="sesiones" texto="sesiones de hoy" color="bg-teal-100 text-teal-950" />
      <Dato ir="aprobar" icon={ShieldCheck} error={aprobar.error} valor={aprobar.data?.length} texto="matches por aprobar" color="bg-amber-100 text-amber-950" />
      <Dato ir="aprobados" icon={Mail} error={error} valor={avisar?.length} personas={deMatches(avisar)} tab="historial" texto="por avisar" detalle="Tenemos un match para ellos" color="bg-rose-100 text-rose-950" />
      <Dato ir="aprobados" icon={FileHeart} error={error} valor={informe?.length} personas={deMatches(informe)} tab="historial" texto="informes antes de la cita" detalle="Por qué son compatibles" color="bg-violet-100 text-violet-950" />
      <Dato ir="en-cita" icon={CalendarHeart} error={error} valor={enCita?.length} personas={deMatches(enCita)} tab="historial" texto="en cita" detalle="Ya tienen día puesto" color="bg-orange-100 text-orange-950" />
      <Dato ir="llamar" icon={PhoneCall} error={error} valor={llamar?.length} personas={deMatches(llamar)} tab="historial" texto="parejas por llamar" detalle="Feedback después de la cita" color="bg-sky-100 text-sky-950" />
      <Dato ir="informe-cita" icon={ClipboardCheck} error={error ?? enviados.error} valor={informar?.length} personas={deMatches(informar?.map((i) => i.match))} tab="historial" texto="informes de la cita" detalle="Después del feedback" color="bg-indigo-100 text-indigo-950" />
    </div>
  );
};

export default ResumenDia;
