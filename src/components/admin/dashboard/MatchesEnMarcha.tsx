import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, CalendarPlus, Check, FileHeart, HeartHandshake, Mail, type LucideIcon } from "lucide-react";
import FormCita from "@/components/admin/ficha/FormCita";
import Tarjeta from "@/components/admin/ficha/Tarjeta";
import { useMatches, type MatchConPersonas } from "@/hooks/admin/useMatches";
import { gruposMatches, numeroCita } from "@/lib/citas";
import { pasosMatch } from "@/lib/matches";
import AvisarMatch from "./AvisarMatch";
import EnviarInforme from "./EnviarInforme";
import ParejaFotos from "./ParejaFotos";

/** Un paso del match: verde si está hecho; si no, es el botón para hacerlo. */
const Paso = ({ hecho, icon: Icon, texto, detalle, alPulsar }: { hecho: boolean; icon: LucideIcon; texto: string; detalle?: string; alPulsar?: () => void }) => {
  const clase = `flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left font-body text-sm font-semibold ${hecho ? "bg-emerald-50 border-emerald-300 text-emerald-900" : "bg-foreground border-foreground text-background hover:opacity-90"}`;
  const dentro = (
    <>
      {hecho ? <Check className="w-5 h-5 shrink-0" aria-hidden="true" /> : <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />}
      <span>{texto}{detalle && <span className="block text-xs font-normal">{detalle}</span>}</span>
    </>
  );
  return alPulsar ? <button type="button" onClick={alPulsar} className={clase}>{dentro}</button> : <span className={clase}>{dentro}</span>;
};

const Fila = ({ match }: { match: MatchConPersonas }) => {
  const [ver, setVer] = useState<"aviso" | "informe" | "cita" | null>(null);
  const pasos = pasosMatch(match);
  const cambiar = (que: "aviso" | "informe") => (abierto: boolean) => setVer(abierto ? que : null);
  return (
    <li className="rounded-2xl border border-border bg-background p-4 space-y-3">
      <ParejaFotos a={match.a} b={match.b} />
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-2">
        <Paso hecho icon={HeartHandshake} texto="Match aprobado" />
        <Paso hecho={pasos.avisados === 2} icon={Mail} texto={pasos.avisados === 2 ? "Los dos avisados" : "Avisar a los dos"} detalle={pasos.avisados === 1 ? "Falta uno" : undefined} alPulsar={() => setVer("aviso")} />
        <Paso hecho={pasos.informe} icon={FileHeart} texto={pasos.informe ? "Informe enviado" : "Enviar informe de afinidad a ambos"} alPulsar={() => setVer("informe")} />
        <Paso hecho={!!match.fecha_cita} icon={match.fecha_cita ? CalendarClock : CalendarPlus} texto={match.fecha_cita ? "Cita puesta" : "Poner la cita"}
          detalle={match.fecha_cita ? new Date(match.fecha_cita).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : undefined} alPulsar={() => setVer(ver === "cita" ? null : "cita")} />
      </div>
      {ver === "cita" && <FormCita match={match} cerrar={() => setVer(null)} faltaInforme={false} />}
      <AvisarMatch match={match} abierto={ver === "aviso"} cambiar={cambiar("aviso")} />
      <EnviarInforme match={match} abierto={ver === "informe"} cambiar={cambiar("informe")} />
    </li>
  );
};

/** Los matches aprobados que aún no han quedado, con lo que falta en cada uno. */
const MatchesEnMarcha = () => {
  const { data, error } = useMatches();
  const porQuedar = gruposMatches(data ?? []).porQuedar.filter((m) => numeroCita(m) === 1 && !(m.fecha_cita && pasosMatch(m).informe));
  return (
    <Tarjeta id="aprobados" titulo="Matches aprobados" icon={HeartHandshake} color="bg-rose-100 text-rose-700"
      extra={<Link to="/admin/matches?ver=cita" className="font-body text-sm font-semibold text-gold-texto hover:underline">Ver todos</Link>}>
      {error ? <p className="font-body text-sm text-rose-700">No se pudieron cargar: {error.message}</p>
        : !data ? <p className="font-body text-sm text-muted-foreground">Cargando…</p> : (
          <div className="space-y-3">
            {porQuedar.length > 0 && <ul className="space-y-3">{porQuedar.map((m) => <Fila key={m.id} match={m} />)}</ul>}
            {porQuedar.length === 0 && <p className="font-body text-sm text-muted-foreground">Ahora mismo no hay ninguno en marcha. Aprueba uno para empezar.</p>}
          </div>
        )}
    </Tarjeta>
  );
};

export default MatchesEnMarcha;
