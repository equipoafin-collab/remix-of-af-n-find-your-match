import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CalendarHeart, CalendarClock, CheckCircle2, Heart, List, ShieldCheck, type LucideIcon } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Constants } from "@/integrations/supabase/types";
import AceptarRepetir from "@/components/admin/AceptarRepetir";
import FotoPerfil from "@/components/admin/FotoPerfil";
import PorAprobar from "@/components/admin/PorAprobar";
import { FilaMatch } from "@/components/admin/ficha/MatchesTab";
import TarjetaCita from "@/components/admin/ficha/TarjetaCita";
import { useActualizarMatch, useMatches, type MatchConPersonas } from "@/hooks/admin/useMatches";
import { useParejasRechazadas, useSugerenciasPendientes } from "@/hooks/admin/useSugerencias";
import { gruposMatches } from "@/lib/citas";
import { ESTADO_MATCH, embudoMatches, parejasPorAprobar } from "@/lib/matches";
import type { MatchEstado } from "@/types/admin";

const selector = "px-3 py-2 rounded-lg border border-border bg-background font-body text-sm";
const aviso = "font-body text-sm text-muted-foreground";
const pct = (parte: number, total: number) => (total ? `${Math.round((parte / total) * 100)} %` : "–");

const VISTAS = [
  { id: "aprobar", titulo: "Pendientes de aprobar", detalle: "Los decide la psicóloga", icon: ShieldCheck, color: "bg-amber-50 text-amber-950 border-amber-300" },
  { id: "cita", titulo: "Pendientes de cita", detalle: "Aprobados, aún no han quedado", icon: CalendarClock, color: "bg-sky-50 text-sky-950 border-sky-300" },
  { id: "hechas", titulo: "Ya han ido a la cita", detalle: "Con la valoración de los dos", icon: CalendarHeart, color: "bg-emerald-50 text-emerald-950 border-emerald-300" },
  { id: "todos", titulo: "Todos", detalle: "Buscar y filtrar", icon: List, color: "bg-card text-foreground border-border" },
] as const satisfies readonly { id: string; titulo: string; detalle: string; icon: LucideIcon; color: string }[];

const Parejita = ({ match }: { match: MatchConPersonas }) => (
  <div className="flex items-center gap-2 flex-wrap">
    {([match.a, match.b] as const).map((p, i) => (
      <span key={i} className="inline-flex items-center gap-2">
        {i === 1 && <Heart className="w-4 h-4 text-gold" aria-label="y" />}
        <Link to={`/admin/perfiles/${p?.id}`} className="inline-flex items-center gap-2 font-body text-base font-semibold text-foreground hover:text-gold-texto">
          <FotoPerfil path={p?.foto_url} nombre={p?.nombre_completo ?? "?"} className="w-11 h-11 rounded-full text-sm shrink-0" /> {p?.nombre_completo}
        </Link>
      </span>
    ))}
  </div>
);

/** La fecha ya pasó y nadie ha dicho si quedaron: al confirmarlo se puede valorar. */
const SinConfirmar = ({ match }: { match: MatchConPersonas }) => {
  const actualizar = useActualizarMatch();
  return (
    <li className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-center justify-between gap-3 flex-wrap text-amber-950">
      <div>
        <Parejita match={match} />
        <p className="mt-1 font-body text-sm">Tenían cita el {new Date(match.fecha_cita!).toLocaleDateString("es-ES", { day: "numeric", month: "long" })}. ¿Han quedado?</p>
      </div>
      <button
        disabled={actualizar.isPending}
        onClick={() => actualizar.mutate({ id: match.id, cambios: { estado: "cita_realizada" } }, { onError: (e) => toast({ title: "Error", description: e.message, variant: "destructive" }) })}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white font-body text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50"
      >
        <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Sí, ya han quedado
      </button>
    </li>
  );
};

/** Todos los matches con filtros y embudo (T9.1). */
const Todos = ({ matches }: { matches: MatchConPersonas[] }) => {
  const [estado, setEstado] = useState<MatchEstado | "abiertos" | "">("");
  const [texto, setTexto] = useState("");
  const embudo = embudoMatches(matches);
  const busqueda = texto.trim().toLowerCase();
  const visibles = matches.filter((m) =>
    (estado === "" || (estado === "abiertos" ? m.estado !== "cerrado" : m.estado === estado)) &&
    (!busqueda || [m.a?.nombre_completo, m.b?.nombre_completo].some((n) => n?.toLowerCase().includes(busqueda))),
  );
  return (
    <div className="-m-5">
      <div className="p-5 space-y-3">
        <p className={aviso}>
          {embudo.propuestos} aprobados · {embudo.conCita} con cita ({pct(embudo.conCita, embudo.propuestos)}) · {embudo.continuan} continúan ({pct(embudo.continuan, embudo.conCita)} de los que tuvieron cita)
        </p>
        <div className="flex gap-3 flex-wrap">
          <input aria-label="Buscar por nombre" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar por nombre…" className={`${selector} flex-1 min-w-48`} />
          <select aria-label="Estado del match" value={estado} onChange={(e) => setEstado(e.target.value as MatchEstado | "abiertos" | "")} className={selector}>
            <option value="">Todos</option>
            <option value="abiertos">Abiertos</option>
            {Constants.public.Enums.match_estado.map((e) => <option key={e} value={e}>{ESTADO_MATCH[e].label}</option>)}
          </select>
        </div>
      </div>
      {visibles.length ? <ul>{visibles.map((m) => <FilaMatch key={m.id} match={m} />)}</ul>
        : <p className={`px-5 py-4 border-t border-border ${aviso}`}>{matches.length ? "No hay matches con estos filtros." : "Aún no hay matches."}</p>}
    </div>
  );
};

/** Los matches por el punto en que están: por aprobar, pendientes de cita y con la cita hecha y valorada. */
const MatchesAprobados = () => {
  const [params, setParams] = useSearchParams();
  const ver = VISTAS.find((v) => v.id === params.get("ver")) ?? VISTAS[0];
  const consulta = useMatches();
  const pendientes = useSugerenciasPendientes();
  const rechazadas = useParejasRechazadas();
  const matches = consulta.data ?? [];
  const { porQuedar, sinConfirmar, hechas } = gruposMatches(matches);
  const porAprobar = parejasPorAprobar(pendientes.data?.sugerencias ?? [], [...matches.map((m) => [m.perfil_a, m.perfil_b] as const), ...(rechazadas.data ?? [])]);

  const listo = !!consulta.data && (ver.id !== "aprobar" || (!!pendientes.data && !!rechazadas.data));
  const error = consulta.error ?? (ver.id === "aprobar" ? pendientes.error ?? rechazadas.error : null);
  const cuantos = {
    aprobar: consulta.data && pendientes.data && rechazadas.data ? porAprobar.length : null,
    cita: consulta.data ? porQuedar.length : null,
    hechas: consulta.data ? hechas.length + sinConfirmar.length : null,
    todos: consulta.data ? matches.length : null,
  };

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-5xl">
      <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-2"><Heart className="w-7 h-7 text-gold" aria-hidden="true" /> Matches</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" role="group" aria-label="Qué matches ver">
        {VISTAS.map(({ id, titulo, detalle, icon: Icon, color }) => (
          <button key={id} type="button" aria-pressed={ver.id === id} onClick={() => setParams({ ver: id }, { replace: true })}
            className={`text-left rounded-2xl border p-4 transition-shadow hover:shadow-md ${color} ${ver.id === id ? "ring-2 ring-foreground" : ""}`}>
            <Icon className="w-6 h-6 mb-2" aria-hidden="true" />
            <strong className="block font-display text-3xl tabular-nums">{cuantos[id] ?? (consulta.error || pendientes.error || rechazadas.error ? "—" : "…")}</strong>
            <span className="block font-body text-sm font-semibold">{titulo}</span>
            <span className="block font-body text-xs">{detalle}</span>
          </button>
        ))}
      </div>

      <section className="bg-card border border-border rounded-2xl p-5 overflow-hidden">
        {ver.id !== "todos" && <h2 className="font-display text-lg font-semibold text-foreground mb-4">{ver.titulo}</h2>}
        {error ? <p className="font-body text-sm text-rose-700">No se pudieron cargar los matches: {error.message}</p>
          : !listo ? <p className={aviso}>Cargando matches…</p>
            : ver.id === "aprobar" ? (porAprobar.length ? <PorAprobar sugerencias={porAprobar} />
              : <p className={aviso}>No hay ninguno por aprobar. Se calculan al abrir la ficha de cada cliente activo y cuando llega un perfil nuevo compatible.</p>)
              : ver.id === "cita" ? (porQuedar.length ? <ul className="-mx-5 -mb-5">{porQuedar.map((m) => <FilaMatch key={m.id} match={m} />)}</ul>
                : <p className={aviso}>Nadie está pendiente de cita.</p>)
                : ver.id === "hechas" ? (hechas.length + sinConfirmar.length ? (
                  <ul className="space-y-4">
                    {sinConfirmar.map((m) => <SinConfirmar key={m.id} match={m} />)}
                    {hechas.map(({ match, archivada }) => (
                      <TarjetaCita key={`${match.id}-${archivada ? match.fecha_cita : "actual"}`} match={match} archivada={archivada} cabecera={<Parejita match={match} />}>
                        {!archivada && <AceptarRepetir match={match} />}
                      </TarjetaCita>
                    ))}
                  </ul>
                ) : <p className={aviso}>Todavía no ha habido ninguna cita.</p>)
                  : <Todos matches={matches} />}
      </section>
    </div>
  );
};

export default MatchesAprobados;
