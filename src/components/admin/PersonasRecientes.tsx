import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronRight, Lock, Users } from "lucide-react";
import CrearFicha from "@/components/admin/CrearFicha";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { PagoBadge, PlanBadge } from "@/components/admin/Badges";
import { useUltimasFichas } from "@/hooks/admin/useFichas";
import { useLeadsDisc } from "@/hooks/admin/useLeadsDisc";
import { DISC_META, normalizarEmail, type DiscType } from "@/lib/disc";
import { siguientePaso, situacionPago } from "@/lib/ficha";
import { innegociablesDe } from "@/lib/innegociables";
import type { Cliente } from "@/types/admin";

const MAX_SIN_FICHA = 5;
const estilo = (letra: string | null) => (letra ? DISC_META[letra as DiscType]?.title ?? letra : "Sin DISC");
const fila = "px-5 py-3 border-t border-border flex items-center gap-4";
const texto = "px-5 py-4 border-t border-border font-body text-sm";

const Innegociable = ({ persona }: { persona: Cliente }) => {
  const lista = innegociablesDe(persona);
  return lista.length ? (
    <p className="mt-0.5 font-body text-xs font-semibold text-rose-700 flex items-start gap-1">
      <Lock className="w-3 h-3 mt-0.5 shrink-0" aria-hidden="true" /> <span><span className="sr-only">Innegociable: </span>{lista.map((i) => `${i.etiqueta}: ${i.texto}`).join(" · ")}</span>
    </p>
  ) : null;
};

const Persona = ({ p, pagado }: { p: Cliente; pagado: boolean }) => (
  <li>
    <Link to={`/admin/perfiles/${p.id}`} className={`${fila} hover:bg-muted/40 transition-colors`}>
      <FotoPerfil path={p.foto_url} nombre={p.nombre_completo} className="w-10 h-10 rounded-full text-sm" />
      <div className="flex-1 min-w-0 grid gap-x-4 gap-y-1 items-center xl:grid-cols-[1fr_11rem_13rem]">
      <div className="min-w-0">
        <p className="font-body text-sm font-medium text-foreground truncate">{p.nombre_completo}</p>
        <p className="font-body text-xs text-muted-foreground">{p.edad} años · {p.ciudad} · {estilo(p.disc_perfil)}</p>
        <Innegociable persona={p} />
      </div>
      <div className="font-body text-xs text-muted-foreground">
        <PagoBadge situacion={situacionPago(p, pagado)} />{p.plan && <span className="ml-1"><PlanBadge plan={p.plan} /></span>}
        {(p.plan || p.sesiones_contratadas > 0) && <span className="block mt-1 tabular-nums">{p.sesiones_realizadas}/{p.sesiones_contratadas} sesiones</span>}
      </div>
      <p className={`font-body text-sm ${p.estado_cliente === "baja" ? "text-rose-700" : "text-foreground"}`}>{siguientePaso(p)}</p>
      </div>
      <ChevronRight className="w-4 h-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  </li>
);

const Grupo = ({ titulo, nota, color, enlace, children }: { titulo: string; nota: string; color: string; enlace: string; children: ReactNode }) => (
  <div>
    <div className={`px-5 py-2.5 border-t border-border flex items-center justify-between gap-3 ${color}`}>
      <h3 className="font-body text-sm font-bold">{titulo} <span className="font-normal">· {nota}</span></h3>
      <Link to={enlace} className="font-body text-xs font-semibold hover:underline whitespace-nowrap">Ver todos</Link>
    </div>
    {children}
  </div>
);

/** Dashboard: las últimas personas, con su estilo, su plan, sus sesiones y lo siguiente que toca; y quien hizo el test y aún no tiene ficha. */
const PersonasRecientes = () => {
  const fichas = useUltimasFichas();
  const tests = useLeadsDisc();
  // Quien repitió el test sale una vez, con el más reciente (vienen ordenados).
  const sinFicha = (tests.data ?? []).filter((t, i, todos) =>
    !t.ficha && todos.findIndex((x) => normalizarEmail(x.email) === normalizarEmail(t.email)) === i);

  const sinPagar = fichas.data?.sinPagar ?? [];
  const soloDisc = sinPagar.filter((p) => situacionPago(p, false) === "solo_disc");
  const otros = sinPagar.filter((p) => !soloDisc.includes(p));

  return (
    <section className="bg-card border border-border rounded-2xl overflow-hidden">
      <div className="px-5 py-4 flex items-center justify-between gap-3">
        <h2 className="font-display font-semibold text-foreground flex items-center gap-2"><Users className="w-4 h-4 text-gold" /> Personas</h2>
        <Link to="/admin/perfiles" className="font-body text-xs text-gold-texto hover:underline inline-flex items-center gap-1">
          Ver todas <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {tests.error && <p className={`${texto} text-rose-700`}>No se pudieron cargar los tests: {tests.error.message}</p>}
      {fichas.error && <p className={`${texto} text-rose-700`}>No se pudieron cargar las fichas: {fichas.error.message}</p>}
      {!fichas.data ? !fichas.error && <p className={`${texto} text-muted-foreground`}>Cargando…</p> : (
        <>
          <Grupo titulo="Han pagado" nota="clientes" color="bg-emerald-50 text-emerald-900" enlace="/admin/perfiles?pago=pagado">
            {fichas.data.pagados.length === 0 && <p className={`${texto} text-muted-foreground`}>Todavía no ha pagado nadie.</p>}
            <ul>{fichas.data.pagados.map((p) => <Persona key={p.id} p={p} pagado />)}</ul>
          </Grupo>
          <Grupo titulo="Solo han hecho el DISC" nota="aún no han pagado" color="bg-violet-50 text-violet-900" enlace="/admin/perfiles?pago=solo_disc">
            {soloDisc.length + sinFicha.length === 0 && <p className={`${texto} text-muted-foreground`}>No hay nadie pendiente de pagar.</p>}
          {sinFicha.length > 0 && (
            <ul>
              {sinFicha.slice(0, MAX_SIN_FICHA).map((t) => (
                <li key={t.id} className={`${fila} bg-gold/5`}>
                  <FotoPerfil path={null} nombre={t.name} className="w-10 h-10 rounded-full text-sm" />
                  <div className="flex-1 min-w-0">
                    <p className="font-body text-sm font-medium text-foreground truncate">{t.name}</p>
                    <p className="font-body text-xs text-muted-foreground">{estilo(t.primary_style)} · Ha hecho el test, falta su ficha</p>
                  </div>
                  <CrearFicha test={t} />
                </li>
              ))}
              {sinFicha.length > MAX_SIN_FICHA && (
                <li className={fila}><Link to="/admin/disc" className="font-body text-xs text-gold-texto hover:underline">Ver las {sinFicha.length} personas sin ficha</Link></li>
              )}
            </ul>
          )}
            <ul>{soloDisc.map((p) => <Persona key={p.id} p={p} pagado={false} />)}</ul>
          </Grupo>
          {otros.length > 0 && (
            <Grupo titulo="Otros sin pagar" nota="con plan pendiente de pago o sin test DISC" color="bg-muted text-foreground" enlace="/admin/perfiles">
              <ul>{otros.map((p) => <Persona key={p.id} p={p} pagado={false} />)}</ul>
            </Grupo>
          )}
        </>
      )}
    </section>
  );
};

export default PersonasRecientes;
