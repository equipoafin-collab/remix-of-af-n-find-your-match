import type { ReactNode } from "react";
import {
  Baby, Ban, Bird, Cake, Church, Cigarette, ClipboardList, Gem, Heart, HeartHandshake, Home, Landmark, Mail, MapPin, PawPrint, PartyPopper,
  PenLine, Phone, Quote, Rocket, Ruler, Shirt, Sparkles, Sun, User, Users, Weight, Wine, Activity, Palette, type LucideIcon,
} from "lucide-react";
import { useTestsDiscDeFicha } from "@/hooks/admin/usePdfDisc";
import { normalizarCondiciones, PREGUNTAS_CONDICION, type ClaveCondicion, type Importancia } from "@/lib/condiciones";
import { calculateDisc, DISC_META, porcentajesEnteros, type DiscType } from "@/lib/disc";
import type { Perfil } from "@/types/admin";
import HistorialDisc from "./HistorialDisc";

const Bloque = ({ titulo, icon: Icon, children }: { titulo: string; icon: LucideIcon; children: ReactNode }) => (
  <section className="bg-card border border-border rounded-2xl p-5">
    <h3 className="font-display text-base font-semibold text-foreground flex items-center gap-2 mb-4">
      <Icon className="w-5 h-5 text-gold" aria-hidden="true" /> {titulo}
    </h3>
    {children}
  </section>
);

type Dato = { icon: LucideIcon; label: string; valor: ReactNode };

/** Respuestas cortas, cada una con su icono. Las que no ha contestado se ven apagadas. */
const Fichas = ({ datos }: { datos: Dato[] }) => (
  <dl className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
    {datos.map(({ icon: Icon, label, valor }) => (
      <div key={label} className={`flex items-center gap-3 rounded-xl border border-border bg-background p-3 ${valor ? "" : "opacity-60"}`}>
        <span className="w-10 h-10 shrink-0 rounded-full bg-gold/15 text-foreground flex items-center justify-center"><Icon className="w-5 h-5" aria-hidden="true" /></span>
        <div className="min-w-0">
          <dt className="font-body text-xs text-muted-foreground">{label}</dt>
          <dd className="font-body text-sm font-semibold text-foreground break-words">{valor || "Sin respuesta"}</dd>
        </div>
      </div>
    ))}
  </dl>
);

const Pastillas = ({ titulo, valores }: { titulo: string; valores: string[] | null }) => (
  <div>
    <p className="font-body text-xs text-muted-foreground mb-2">{titulo}</p>
    {valores?.length ? (
      <ul className="flex flex-wrap gap-2">
        {valores.map((v) => <li key={v} className="px-3 py-1.5 rounded-full bg-gold/15 border border-gold/30 font-body text-sm font-medium text-foreground">{v}</li>)}
      </ul>
    ) : <p className="font-body text-sm text-muted-foreground">Sin respuesta</p>}
  </div>
);

const LETRAS: DiscType[] = ["D", "I", "S", "C"];

/** El estilo DISC en barras: el del test más reciente o, si no hizo el test, el de las preguntas del cuestionario. */
const EstiloDisc = ({ perfil: p }: { perfil: Perfil }) => {
  const { data: tests, isError } = useTestsDiscDeFicha(p);
  const t = tests?.[0];
  const respuestas = p.disc_respuestas as Record<number, DiscType> | null;
  const puntos = t && [t.score_d, t.score_i, t.score_s, t.score_c].some((n) => n > 0)
    ? { D: t.score_d, I: t.score_i, S: t.score_s, C: t.score_c }
    : t ? { D: t.percent_d, I: t.percent_i, S: t.percent_s, C: t.percent_c }
      : respuestas && Object.keys(respuestas).length ? calculateDisc(respuestas).scores : null;
  const porcentajes = puntos && porcentajesEnteros(puntos);
  const principal = p.disc_perfil ? DISC_META[p.disc_perfil as DiscType] : undefined;

  return (
    <Bloque titulo="Cómo es" icon={Sparkles}>
      {principal && (
        <p className="font-body text-sm text-foreground mb-4"><strong className="font-display text-lg">{principal.title}.</strong> {principal.description}</p>
      )}
      {porcentajes ? (
        <ul className="space-y-3">
          {LETRAS.map((l) => (
            <li key={l} className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-3 font-body text-sm text-foreground">
              <span>{DISC_META[l].title}</span>
              <span className="h-4 rounded-full bg-muted overflow-hidden" aria-hidden="true">
                <span className={`block h-full rounded-full ${DISC_META[l].bg}`} style={{ width: `${porcentajes[l]}%` }} />
              </span>
              <strong className="text-right tabular-nums">{porcentajes[l]} %</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-body text-sm text-muted-foreground">
          {isError ? "No se ha podido cargar su test DISC." : tests ? "Todavía no ha hecho el test DISC." : "Cargando…"}
        </p>
      )}
    </Bloque>
  );
};

const ICONO: Record<ClaveCondicion, LucideIcon> = { tabaco: Cigarette, alcohol: Wine, hijos: Baby, mascotas: PawPrint, religion: Church, politica: Landmark };
const IMPORTANCIA: Record<Exclude<Importancia, "igual">, { texto: string; icon: LucideIcon; tarjeta: string; etiqueta: string }> = {
  imprescindible: { texto: "Imprescindible", icon: Ban, tarjeta: "border-rose-200 bg-rose-50", etiqueta: "text-rose-700" },
  preferible: { texto: "Preferible", icon: Heart, tarjeta: "border-amber-200 bg-amber-50", etiqueta: "text-amber-800" },
};

// «Acepta: No» no se entendería.
const TABACO: Record<string, string> = { No: "que no fume", Ocasional: "que fume a veces", Sí: "que fume" };

/** Lo que pide a su pareja, por importancia. Religión y política tienen además su pregunta antigua, que cuenta como imprescindible. */
const QuePide = ({ perfil: p }: { perfil: Perfil }) => {
  const condiciones = normalizarCondiciones(p.condiciones);
  const pide = PREGUNTAS_CONDICION.flatMap(({ clave, etiqueta }) => {
    const c = condiciones[clave];
    return c && c.importancia !== "igual" ? [{ id: clave as string, icon: ICONO[clave], etiqueta, importancia: c.importancia, acepta: c.acepta.map((v) => (clave === "tabaco" ? TABACO[v] ?? v : v)).join(" / ") }] : [];
  });
  if (p.importa_religion && p.religion_pareja) pide.push({ id: "religion_pareja", icon: Church, etiqueta: "Religión", importancia: "imprescindible", acepta: p.religion_pareja });
  if (p.importa_politica && p.politica_pareja) pide.push({ id: "politica_pareja", icon: Landmark, etiqueta: "Política", importancia: "imprescindible", acepta: p.politica_pareja });
  if (p.hijos === "No quiero tener") pide.push({ id: "sin_hijos", icon: Baby, etiqueta: "Hijos", importancia: "imprescindible", acepta: "alguien que no tenga ni quiera tener" });
  if (p.tatuajes_pareja && p.tatuajes_pareja !== "Me da igual") pide.push({ id: "tatuajes", icon: Palette, etiqueta: "Tatuajes", importancia: "preferible", acepta: p.tatuajes_pareja === "Sí" ? "con tatuajes" : "sin tatuajes" });
  if (p.importa_vestir && p.estilo_vestir_pareja) pide.push({ id: "vestir", icon: Shirt, etiqueta: "Forma de vestir", importancia: "preferible", acepta: p.estilo_vestir_pareja });
  pide.sort((a, b) => Number(a.importancia === "preferible") - Number(b.importancia === "preferible"));

  return (
    <Bloque titulo="Qué pide a su pareja" icon={HeartHandshake}>
      {pide.length === 0 ? <p className="font-body text-sm text-muted-foreground">No ha marcado ninguna condición: está abierto/a a todo.</p> : (
        <ul className="space-y-3">
          {pide.map(({ id, icon: Icon, etiqueta, importancia, acepta }) => {
            const estilo = IMPORTANCIA[importancia as Exclude<Importancia, "igual">];
            return (
              <li key={id} className={`flex items-center gap-3 rounded-xl border p-3 ${estilo.tarjeta}`}>
                <Icon className="w-5 h-5 shrink-0 text-brand-navy" aria-hidden="true" />
                <div className="flex-1 min-w-0 font-body text-sm text-brand-navy"><strong>{etiqueta}</strong><br />Acepta: {acepta}</div>
                <span className={`inline-flex items-center gap-1 font-body text-xs font-semibold ${estilo.etiqueta}`}>
                  <estilo.icon className="w-3.5 h-3.5" aria-hidden="true" /> {estilo.texto}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Bloque>
  );
};

const Escala = ({ icon: Icon, label, valor }: { icon: LucideIcon; label: string; valor: number }) => (
  <li className="flex items-center gap-3">
    <Icon className="w-5 h-5 shrink-0 text-muted-foreground" aria-hidden="true" />
    <div className="flex-1">
      <p className="font-body text-sm text-foreground flex justify-between gap-2"><span>{label}</span><strong className="tabular-nums whitespace-nowrap">{valor} de 5</strong></p>
      <div className="mt-1.5 grid grid-cols-5 gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => <span key={n} className={`h-2.5 rounded-full ${n <= valor ? "bg-gold" : "bg-muted"}`} />)}
      </div>
    </div>
  </li>
);

const Cita = ({ pregunta, texto }: { pregunta: string; texto: string | null }) => texto?.trim() ? (
  <figure className="rounded-xl border border-border bg-background p-4">
    <figcaption className="font-body text-xs text-muted-foreground flex items-center gap-1.5 mb-2"><Quote className="w-3.5 h-3.5 text-gold" aria-hidden="true" /> {pregunta}</figcaption>
    <blockquote className="font-body text-sm text-foreground whitespace-pre-wrap">{texto}</blockquote>
  </figure>
) : null;

/** Las respuestas del cuestionario, para entender a la persona de un vistazo. */
const CuestionarioTab = ({ perfil: p }: { perfil: Perfil }) => {
  // Es obligatoria en el cuestionario largo: vacía quiere decir que la ficha se creó desde el test (lib/ficha.ts) y las escalas son neutras.
  const completo = !!p.relacion_sana?.trim();

  return (
    <div className="space-y-6">
      {!completo && (
        <p role="status" className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 font-body text-sm text-amber-900">
          <ClipboardList className="w-5 h-5 shrink-0" aria-hidden="true" />
          Aún no ha rellenado el cuestionario largo. Aquí solo está lo que ya sabemos.
        </p>
      )}

      <Bloque titulo="Qué busca" icon={Heart}>
        <Fichas datos={[
          { icon: HeartHandshake, label: "Tipo de relación", valor: p.tipo_relacion },
          { icon: Users, label: "Busca", valor: p.busca_genero },
          { icon: Cake, label: "Edad que busca", valor: p.edad_min_busca && p.edad_max_busca && `De ${p.edad_min_busca} a ${p.edad_max_busca} años` },
          { icon: Baby, label: "Hijos", valor: p.hijos },
          { icon: Gem, label: "¿Quiere casarse?", valor: p.desea_casarse },
          { icon: MapPin, label: "Zona", valor: `${p.zona ?? p.ciudad}${p.acepta_otras_zonas ? " y otras zonas" : ""}` },
        ]} />
      </Bloque>

      <div className="grid xl:grid-cols-2 gap-6 items-start">
        <EstiloDisc perfil={p} />
        <QuePide perfil={p} />
      </div>

      <Bloque titulo="Su día a día" icon={Sun}>
        <Fichas datos={[
          { icon: Cigarette, label: "Tabaco", valor: p.tabaco },
          { icon: Wine, label: "Alcohol", valor: p.alcohol },
          { icon: PawPrint, label: "Mascotas", valor: p.mascotas },
          { icon: Shirt, label: "Cómo viste", valor: p.estilo_vestir },
          { icon: Palette, label: "Tatuajes", valor: p.tiene_tatuajes === null || p.tiene_tatuajes === undefined ? null : p.tiene_tatuajes ? "Tiene" : "No tiene" },
        ]} />
      </Bloque>

      <Bloque titulo="Lo que le importa" icon={Gem}>
        <div className="space-y-5">
          <Pastillas titulo="Sus valores" valores={p.valores_importantes} />
          <Fichas datos={[
            { icon: Church, label: "Religión o creencia", valor: p.religion },
            { icon: Landmark, label: "Ideología", valor: p.ideologia },
          ]} />
          <div className="grid sm:grid-cols-2 gap-5">
            <Pastillas titulo="Para sentirse querido/a necesita" valores={p.sentirse_querido} />
            <Pastillas titulo="En un conflicto tiende a" valores={p.conflicto} />
          </div>
        </div>
      </Bloque>

      {completo && (
        <>
          <Bloque titulo="Cuánto de cada cosa" icon={Activity}>
            <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-5">
              <Escala icon={Home} label="Deseo de formar familia" valor={p.deseo_familia} />
              <Escala icon={Rocket} label="Ambición profesional" valor={p.ambicion_profesional} />
              <Escala icon={PartyPopper} label="Vida social" valor={p.nivel_social} />
              <Escala icon={Activity} label="Vida activa" valor={p.estilo_vida_activo} />
              <Escala icon={Bird} label="Necesidad de independencia" valor={p.necesidad_independencia} />
            </ul>
          </Bloque>

          <Bloque titulo="En sus palabras" icon={PenLine}>
            <div className="grid sm:grid-cols-2 gap-3">
              <Cita pregunta="Para mí, una relación sana es…" texto={p.relacion_sana} />
              <Cita pregunta="Un fin de semana normal" texto={p.fin_de_semana} />
              <Cita pregunta="Hobbies e intereses" texto={p.hobbies} />
              <Cita pregunta="Dentro de 10 años me veo…" texto={p.vida_en_10_anios} />
              <Cita pregunta="Lo que aprendí de mi última relación" texto={p.aprendizaje_ultima_relacion} />
            </div>
          </Bloque>
        </>
      )}

      <Bloque titulo="Datos personales" icon={User}>
        <Fichas datos={[
          { icon: Mail, label: "Email", valor: p.email },
          { icon: Phone, label: "Teléfono", valor: p.telefono },
          { icon: Cake, label: "Edad", valor: `${p.edad} años` },
          { icon: User, label: "Género", valor: p.genero },
          { icon: MapPin, label: "Ciudad", valor: p.ciudad },
          { icon: Ruler, label: "Estatura", valor: p.estatura && `${p.estatura} cm` },
          { icon: Weight, label: "Peso", valor: p.peso && `${p.peso} kg` },
        ]} />
      </Bloque>

      <HistorialDisc perfil={p} />
    </div>
  );
};

export default CuestionarioTab;
