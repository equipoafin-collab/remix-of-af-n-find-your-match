import {
  Baby, BookOpen, ChefHat, Dumbbell, Heart, Home, Laugh, Lightbulb, MapPin, MessageCircle, Mountain, Music, PawPrint, Plane, Sparkles, Users,
  type LucideIcon,
} from "lucide-react";
import { nivelInforme } from "@/lib/nivelInforme";
import type { InformeCompatibilidad } from "../../supabase/functions/_shared/informe";

// Un dibujo según de qué habla cada punto; si no se reconoce, el del apartado. Gana el primero que coincida.
const DIBUJOS: [RegExp, LucideIcon][] = [
  [/hij[oa]s|niñ[oa]s|padres|madre/i, Baby], [/viaj/i, Plane], [/montaña|naturaleza|aire libre|senderis/i, Mountain], [/cocin|comer|gastronom/i, ChefHat],
  [/deport|gimnasio|correr/i, Dumbbell], [/músic|concierto|bail/i, Music], [/mascota|perr[oa]|gat[oa]s?\b/i, PawPrint], [/humor|reír|\bris|divert/i, Laugh],
  [/le(er|ctura)|libro|cultura|cine/i, BookOpen], [/hogar|en casa|convivencia/i, Home], [/amig|gente|grupo|social/i, Users], [/ciudad|zona|cerca/i, MapPin],
];
const dibujo = (texto: string, resto: LucideIcon) => DIBUJOS.find(([patron]) => patron.test(texto))?.[1] ?? resto;

const Titulo = ({ children }: { children: string }) => <h4 className="font-display text-xl font-bold text-foreground mb-3">{children}</h4>;

const Tarjetas = ({ titulo, icon, items, tarjeta, circulo }: { titulo: string; icon: LucideIcon; items: string[]; tarjeta: string; circulo: string }) => items.length > 0 && (
  <section>
    <Titulo>{titulo}</Titulo>
    <ul className="grid sm:grid-cols-2 gap-3">
      {items.map((x, i) => {
        const Icon = dibujo(x, icon);
        return (
          <li key={i} className={`rounded-2xl p-4 text-brand-navy ${tarjeta}`}>
            <span className={`w-14 h-14 mb-3 rounded-2xl flex items-center justify-center ${circulo}`} aria-hidden="true"><Icon className="w-8 h-8" /></span>
            <p className="font-body text-sm">{x}</p>
          </li>
        );
      })}
    </ul>
  </section>
);

const Persona = ({ nombre }: { nombre: string }) => (
  <span className="flex flex-col items-center gap-1.5 min-w-0">
    <span className="w-16 h-16 rounded-full bg-white/15 border-2 border-white flex items-center justify-center font-display text-2xl font-bold" aria-hidden="true">{nombre.charAt(0)}</span>
    <span className="font-body text-sm font-semibold break-words">{nombre}</span>
  </span>
);

/** El informe de afinidad como lo ven los candidatos. La psicóloga ve lo mismo antes de enviarlo. */
const InformeVisual = ({ informe, nombres }: { informe: InformeCompatibilidad; nombres?: [string, string] }) => {
  const nivel = nivelInforme(informe.nivel);
  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-brand-navy text-white px-5 py-7 text-center">
        <div className="flex items-center justify-center gap-4 sm:gap-7">
          {nombres && <Persona nombre={nombres[0]} />}
          <span className="w-32 h-32 rounded-full p-2.5 shrink-0" role="img" aria-label={`${informe.score}% de afinidad`}
            style={{ background: `conic-gradient(#FE4042 ${informe.score}%, rgba(255,255,255,.18) 0)` }}>
            <span className="w-full h-full rounded-full bg-brand-navy flex flex-col items-center justify-center">
              <Heart className="w-6 h-6 fill-[#FE4042] text-[#FE4042]" aria-hidden="true" />
              <strong className="font-display text-3xl leading-tight tabular-nums">{informe.score}%</strong>
            </span>
          </span>
          {nombres && <Persona nombre={nombres[1]} />}
        </div>
        {nivel && (
          <>
            <p className="font-display text-2xl font-bold mt-5">{nivel.texto}</p>
            <div className="flex justify-center gap-1.5 mt-2" aria-hidden="true">
              {[1, 2, 3, 4].map((n) => <Heart key={n} className={`w-6 h-6 ${n <= nivel.pasos ? "fill-[#FE4042] text-[#FE4042]" : "text-white/30"}`} />)}
            </div>
          </>
        )}
        <p className="font-body text-base text-white/90 mt-3 max-w-md mx-auto">{informe.resumen}</p>
      </div>
      <Tarjetas titulo="Lo que os une" icon={Heart} items={informe.fortalezas ?? []} tarjeta="bg-emerald-100" circulo="bg-emerald-700 text-white" />
      <Tarjetas titulo="A tener en cuenta" icon={Lightbulb} items={informe.fricciones ?? []} tarjeta="bg-amber-100" circulo="bg-amber-300 text-brand-navy" />
      {(informe.preguntas_sugeridas ?? []).length > 0 && (
        <section>
          <Titulo>Preguntas para vuestra primera cita</Titulo>
          <ol className="space-y-2.5">
            {informe.preguntas_sugeridas.map((x, i) => (
              // Como una conversación: un bocadillo a cada lado.
              <li key={i} className={`flex items-start gap-2.5 w-fit max-w-[88%] rounded-3xl px-4 py-3 font-body text-base ${i % 2 ? "ml-auto rounded-br-md bg-blue-700 text-white" : "rounded-bl-md bg-blue-100 text-brand-navy"}`}>
                <MessageCircle className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" /> {x}
              </li>
            ))}
          </ol>
        </section>
      )}
      {informe.analisis_detallado && (
        <section className="rounded-3xl bg-rose-100 text-brand-navy p-5">
          <h4 className="font-display text-xl font-bold flex items-center gap-2 mb-2"><Sparkles className="w-6 h-6 text-rose-700" aria-hidden="true" /> Cómo podéis ser juntos</h4>
          <p className="font-body text-base whitespace-pre-line">{informe.analisis_detallado}</p>
        </section>
      )}
    </div>
  );
};

export default InformeVisual;
