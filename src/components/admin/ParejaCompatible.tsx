import { Link } from "react-router-dom";
import { AlertTriangle, Check, ChevronDown, Compass, Coffee, Gem, Heart, HelpCircle, MapPin, SlidersHorizontal, Smile, X, type LucideIcon } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { PlanBadge } from "@/components/admin/Badges";
import DecidirSugerencia from "@/components/admin/ficha/DecidirSugerencia";
import { TIPO_PAREJA } from "@/components/admin/ficha/Innegociables";
import { ICONO_CONDICION } from "@/components/admin/ficha/iconosCondicion";
import type { SugerenciaConCliente } from "@/hooks/admin/useSugerencias";
import { NOMBRE_COLOR, parejaColores, type Color } from "@/lib/coloresDisc";
import { DISC_META, type DiscType } from "@/lib/disc";
import { cumpleInnegociables } from "@/lib/innegociables";
import { conNombres, grupoAfinidad } from "@/lib/matches";
import { NOMBRES_DIMENSION, type Dimension } from "@/lib/profileMatching";

type Persona = NonNullable<SugerenciaConCliente["cliente"]>;
const pila = (p: Persona) => p.nombre_completo.trim().split(/\s+/)[0];

const ICONO_TEMA: Record<Dimension, LucideIcon> = { objetivos: Compass, valores: Gem, estiloVida: Coffee, personalidad: Smile, geografia: MapPin, preferencias: SlidersHorizontal };
const TONO = { mucho: "text-emerald-600", bien: "text-amber-500", dudas: "text-rose-600" };

const Foto = ({ p }: { p: Persona }) => (
  <Link to={`/admin/perfiles/${p.id}`} className="flex-1 min-w-0 flex flex-col items-center text-center text-white hover:underline underline-offset-4">
    <span className={`p-1.5 rounded-full ${p.disc_perfil ? DISC_META[p.disc_perfil as DiscType].bg : "bg-white/25"}`}>
      <span className="block rounded-full bg-white"><FotoPerfil path={p.foto_url} nombre={p.nombre_completo} className="w-24 h-24 rounded-full text-3xl text-brand-navy" /></span>
    </span>
    <strong className="mt-2 font-display text-xl leading-tight break-words max-w-full">{p.nombre_completo}</strong>
    <span className="font-body text-sm">{p.edad} años · {p.zona ?? p.ciudad}</span>
    <span className="mt-1.5 inline-flex rounded-full bg-white"><PlanBadge plan={p.plan} /></span>
  </Link>
);

/** Lo que pide uno, con su dibujo y si el otro lo cumple. */
const Pide = ({ quien, otro }: { quien: Persona; otro: Persona }) => {
  const lista = cumpleInnegociables(quien, otro);
  return (
    <div className="min-w-0">
      <p className="font-body text-sm font-semibold text-foreground mb-2">{pila(quien)} pide</p>
      {!lista.length && <p className="font-body text-sm text-muted-foreground">Nada innegociable</p>}
      <ul className="space-y-2">
        {lista.map(({ id, clave, etiqueta, texto, cumple }) => {
          const Icon = ICONO_CONDICION[clave];
          const [Marca, color, aviso] = cumple === null ? [HelpCircle, "bg-amber-600", "Falta preguntarlo"] as const : cumple ? [Check, "bg-emerald-600", "Lo cumple"] as const : [X, "bg-rose-600", "No lo cumple"] as const;
          return (
            <li key={id} className="flex items-center gap-3">
              <span className="relative w-11 h-11 rounded-xl bg-muted text-foreground flex items-center justify-center shrink-0">
                <Icon className="w-6 h-6" aria-hidden="true" />
                <span className={`absolute -right-1.5 -bottom-1.5 w-5 h-5 rounded-full text-white flex items-center justify-center ${color}`} title={aviso}><Marca className="w-3.5 h-3.5" aria-label={aviso} /></span>
              </span>
              <span className="font-body text-sm text-foreground min-w-0 break-words">{etiqueta}: {texto}{cumple === null && <span className="block text-xs text-amber-700">{aviso}</span>}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

const Tema = ({ tema, valor }: { tema: Dimension; valor: number }) => {
  const Icon = ICONO_TEMA[tema];
  return (
    <li className="text-center">
      <span className={`relative block w-20 h-20 mx-auto ${TONO[grupoAfinidad(valor).id]}`}>
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle cx={50} cy={50} r={43} fill="none" strokeWidth={12} className="stroke-muted" />
          {valor > 0 && <circle cx={50} cy={50} r={43} fill="none" stroke="currentColor" strokeWidth={12} strokeLinecap="round" pathLength={100} strokeDasharray={`${valor} 100`} />}
        </svg>
        <Icon className="absolute inset-0 m-auto w-8 h-8" aria-hidden="true" />
      </span>
      <strong className="block mt-1 font-display text-base text-foreground tabular-nums">{valor}%</strong>
      <span className="block font-body text-xs text-muted-foreground">{NOMBRES_DIMENSION[tema]}</span>
    </li>
  );
};

/** Una pareja sugerida, para decidir de un vistazo: quiénes son, cuánto encajan, en qué y si cumplen lo innegociable. */
const ParejaCompatible = ({ s }: { s: SugerenciaConCliente }) => {
  const { cliente: a, candidato: b } = s;
  if (!a || !b) return null;
  const desglose = (s.desglose ?? {}) as Partial<Record<Dimension, number>>;
  const colores = parejaColores(a.disc_perfil, b.disc_perfil);
  const grupo = grupoAfinidad(s.score);
  return (
    <article className="h-full flex flex-col rounded-3xl border border-border bg-card overflow-hidden">
      <div className="bg-brand-navy px-4 py-6 flex items-start gap-2">
        <Foto p={a} />
        <div className="shrink-0 pt-3 text-center text-white">
          <Heart className="w-9 h-9 mx-auto fill-[#FE4042] text-[#FE4042]" aria-hidden="true" />
          <strong className="block font-display text-4xl leading-tight tabular-nums">{s.score}%</strong>
          <span className="font-body text-sm">{grupo.titulo}</span>
        </div>
        <Foto p={b} />
      </div>

      <div className="flex-1 flex flex-col gap-6 p-5">
        <ul className="grid grid-cols-3 gap-x-2 gap-y-4">
          {(Object.keys(NOMBRES_DIMENSION) as Dimension[]).map((d) => <Tema key={d} tema={d} valor={Math.round(desglose[d] ?? 0)} />)}
        </ul>

        <div className="grid grid-cols-2 gap-4"><Pide quien={a} otro={b} /><Pide quien={b} otro={a} /></div>

        {colores ? (
          <div className="flex items-center gap-4">
            <span className="flex -space-x-4 shrink-0" aria-hidden="true">
              {[a, b].map((p) => <span key={p.id} className={`w-12 h-12 rounded-full border-4 border-card ${DISC_META[p.disc_perfil as DiscType].bg}`} />)}
            </span>
            <p className="font-body text-sm text-foreground">
              <strong className="block font-display text-lg leading-tight">{NOMBRE_COLOR[a.disc_perfil as Color]} + {NOMBRE_COLOR[b.disc_perfil as Color]}</strong>
              {TIPO_PAREJA[colores.tipo]}: {colores.aFavor}
            </p>
          </div>
        ) : <p className="font-body text-sm text-muted-foreground">Falta el test DISC de alguno de los dos.</p>}

        {s.riesgos.length > 0 && (
          <ul className="space-y-1.5" aria-label="A tener en cuenta">
            {s.riesgos.map((x) => <li key={x} className="flex items-start gap-2 font-body text-sm text-foreground"><AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" aria-hidden="true" /> {conNombres(x, a, b)}</li>)}
          </ul>
        )}

        <div className="mt-auto space-y-4">
          <details className="group">
            <summary className="inline-flex items-center gap-1 cursor-pointer list-none [&::-webkit-details-marker]:hidden font-body text-sm font-semibold text-gold-texto">
              Por qué encajan <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <ul className="mt-2 space-y-1.5">
              {s.motivos.map((x) => <li key={x} className="flex items-start gap-2 font-body text-sm text-foreground"><Check className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" /> {conNombres(x, a, b)}</li>)}
              <li className="font-body text-xs text-muted-foreground">{s.score_ia === null ? "Porcentaje calculado con las reglas, sin IA" : `IA ${s.score_ia} · reglas ${s.score_reglas}`}</li>
            </ul>
          </details>
          <DecidirSugerencia id={s.id} perfilId={s.perfil_id} />
        </div>
      </div>
    </article>
  );
};

export default ParejaCompatible;
