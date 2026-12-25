import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Sparkles, Loader2, AlertTriangle, RefreshCw, Heart } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { PlanBadge } from "@/components/admin/Badges";
import type { Perfil } from "@/types/admin";
import { NOMBRES_DIMENSION } from "@/lib/profileMatching";
import { conNombres } from "@/lib/matches";
import { CruceInnegociables } from "./Innegociables";
import DecidirSugerencia from "./DecidirSugerencia";
import AprendizajeCliente from "./AprendizajeCliente";
import RondaPropuestas from "./RondaPropuestas";
import { useRondas } from "@/hooks/admin/usePropuestas";
import {
  useCalculoAutomatico,
  useRecalcularSugerencias,
  useSugerencias,
  type Sugerencia,
} from "@/hooks/admin/useSugerencias";

const FILTROS = [
  { estado: "pendiente", label: "Pendientes", vacio: "No hay candidatos pendientes. El resto de perfiles no pasa los filtros excluyentes (estado, zona, género, edad, hijos, religión o política) o ya está decidido." },
  { estado: "aceptada", label: "Aceptadas", vacio: "Aún no has aceptado ninguna sugerencia." },
  { estado: "rechazada", label: "Rechazadas", vacio: "Aún no has rechazado ninguna sugerencia." },
] as const;

const fecha = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) : "");

const colorScore = (score: number) =>
  score >= 80 ? "text-emerald-600 border-emerald-200 bg-emerald-50" : score >= 60 ? "text-amber-700 border-amber-200 bg-amber-50" : "text-rose-700 border-rose-200 bg-rose-50";

/** `elegidaEl`: fecha en que el cliente dijo que se ve más con esta persona (T19.4); `destacada`: se llega desde su alerta. */
export const TarjetaSugerencia = ({ s, perfilId, cliente, elegidaEl, destacada = false }: {
  s: Sugerencia; perfilId: string; cliente: ComponentProps<typeof CruceInnegociables>["a"] | null; elegidaEl?: string; destacada?: boolean;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Abajo y no al centro: arriba la tapa la cabecera fija de la ficha.
    if (destacada) ref.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [destacada]);
  const c = s.candidato;
  const desglose = (s.desglose ?? {}) as Record<string, number>;

  return (
    <div ref={ref} className={`bg-background border border-border rounded-xl p-4 space-y-3 ${destacada ? "ring-2 ring-gold" : ""}`}>
      <div className="flex items-center gap-3">
        <FotoPerfil path={c?.foto_url} nombre={c?.nombre_completo ?? "?"} className="w-12 h-12 rounded-full text-sm" />
        <div className="flex-1 min-w-0">
          <Link to={`/admin/perfiles/${s.candidato_id}`} className="block font-body text-sm font-semibold text-foreground truncate hover:text-gold-texto">
            {c?.nombre_completo}
          </Link>
          <p className="font-body text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
            {c?.edad} años · {c?.zona ?? c?.ciudad} <PlanBadge plan={c?.plan ?? null} />
          </p>
        </div>
        <div className="text-right">
          <span className={`px-2.5 py-1 rounded-full text-sm font-display font-bold border ${colorScore(s.score)}`}>{s.score}%</span>
          <p className="font-body text-[10px] text-muted-foreground mt-1" title="Puntuación de la IA y del algoritmo por reglas">
            {s.score_ia === null ? "Solo reglas" : `IA ${s.score_ia} · reglas ${s.score_reglas}`}
          </p>
        </div>
      </div>

      {elegidaEl && (
        <p className="font-body text-xs font-medium text-gold-texto inline-flex items-center gap-1.5">
          <Heart className="w-3.5 h-3.5" /> El cliente se ve más con esta persona (ronda del {fecha(elegidaEl)})
        </p>
      )}

      {cliente && c && <CruceInnegociables a={cliente} b={c} />}

      {(s.motivos.length > 0 || s.riesgos.length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {s.motivos.map((m) => (
            <span key={m} className="px-2 py-0.5 rounded-full text-[11px] font-body bg-emerald-50 text-emerald-700 border border-emerald-200">✓ {conNombres(m, cliente, c)}</span>
          ))}
          {s.riesgos.map((r) => (
            <span key={r} className="px-2 py-0.5 rounded-full text-[11px] font-body bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1">
              <AlertTriangle className="w-2.5 h-2.5" /> {conNombres(r, cliente, c)}
            </span>
          ))}
        </div>
      )}

      <div className="grid grid-cols-3 gap-x-3 gap-y-1.5">
        {Object.entries(NOMBRES_DIMENSION).map(([clave, etiqueta]) => (
          <div key={clave}>
            <div className="flex justify-between font-body text-[10px] text-muted-foreground">
              <span>{etiqueta}</span>
              <span className="tabular-nums">{desglose[clave] ?? 0}</span>
            </div>
            <div className="h-1 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-gold" style={{ width: `${desglose[clave] ?? 0}%` }} />
            </div>
          </div>
        ))}
      </div>

      {s.estado !== "pendiente" ? (
        <p className="font-body text-xs text-muted-foreground">
          {s.estado === "aceptada" ? "Aceptada" : "Rechazada"} el {fecha(s.decidido_at)}
          {s.motivo_decision && ` · ${s.motivo_decision}`}
        </p>
      ) : (
        <DecidirSugerencia id={s.id} perfilId={perfilId} />
      )}
    </div>
  );
};

// Las guardadas salen al instante; la ficha lanza el recálculo en segundo plano al abrirse (useCalculoAutomatico).
const SugerenciasTab = ({ perfil }: { perfil: Perfil }) => {
  const { data: sugerencias = [], isLoading } = useSugerencias(perfil.id);
  const calculo = useCalculoAutomatico(perfil.id);
  const recalcular = useRecalcularSugerencias();
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]["estado"]>("pendiente");
  const calculando = calculo.isFetching || recalcular.isPending;
  const visibles = sugerencias.filter((s) => s.estado === filtro);
  // T19.4: a quién eligió el cliente en sus rondas (la más reciente manda) y la sugerencia a la que lleva su alerta.
  const { data: rondas = [] } = useRondas(perfil.id);
  const elegidas = new Map(rondas.filter((r) => r.elegido_id && r.respondida_at).reverse().map((r) => [r.elegido_id, r.respondida_at]));
  const destacada = useSearchParams()[0].get("sugerencia");
  const estadoDestacada = sugerencias.find((s) => s.id === destacada)?.estado;
  useEffect(() => {
    const f = FILTROS.find((x) => x.estado === estadoDestacada);
    if (f) setFiltro(f.estado);
  }, [estadoDestacada]);

  return (
    <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h2 className="font-display text-lg font-semibold text-foreground flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-gold" /> Candidatos sugeridos
        </h2>
        <div className="flex items-center gap-3 flex-wrap">
          <RondaPropuestas perfilId={perfil.id} sugerencias={sugerencias} />
          {calculando && (
            <span className="font-body text-xs text-muted-foreground inline-flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Actualizando…
            </span>
          )}
          <button
            onClick={() => recalcular.mutate(perfil.id)}
            disabled={calculando}
            className="bg-gold text-accent-foreground hover:bg-gold/90 transition-colors px-4 py-2 rounded-xl font-body text-sm font-semibold inline-flex items-center gap-2 shadow-sm disabled:opacity-50"
          >
            <RefreshCw className="w-4 h-4" /> Recalcular
          </button>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {FILTROS.map((f) => (
          <button
            key={f.estado}
            onClick={() => setFiltro(f.estado)}
            className={`px-3 py-1.5 rounded-full font-body text-xs font-medium border transition-colors ${filtro === f.estado ? "bg-foreground text-background border-foreground" : "bg-background text-muted-foreground border-border hover:text-foreground"}`}
          >
            {f.label} ({sugerencias.filter((s) => s.estado === f.estado).length})
          </button>
        ))}
      </div>

      <AprendizajeCliente perfilId={perfil.id} />

      {perfil.estado_cliente !== "activo" && (
        <p className="font-body text-xs text-muted-foreground">El cliente no está activo: conserva sus sugerencias, pero no recibe nuevas.</p>
      )}
      {calculo.error && (
        <p className="font-body text-xs text-rose-700">No se pudieron actualizar las sugerencias ({calculo.error.message}). Se muestran las guardadas.</p>
      )}

      {isLoading ? (
        <p className="font-body text-sm text-muted-foreground">Cargando sugerencias…</p>
      ) : visibles.length === 0 ? (
        <p className="font-body text-sm text-muted-foreground">
          {filtro === "pendiente" && calculando ? "Calculando sugerencias…" : FILTROS.find((f) => f.estado === filtro)?.vacio}
        </p>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {visibles.map((s) => (
            <TarjetaSugerencia
              key={s.id}
              s={s}
              perfilId={perfil.id}
              cliente={perfil}
              elegidaEl={elegidas.get(s.candidato_id) ?? undefined}
              destacada={s.id === destacada}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default SugerenciasTab;
