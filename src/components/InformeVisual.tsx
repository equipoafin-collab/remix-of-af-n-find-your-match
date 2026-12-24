import { Heart, Lightbulb, MessageCircle, Sparkles, type LucideIcon } from "lucide-react";
import { nivelInforme } from "@/lib/nivelInforme";
import type { InformeCompatibilidad } from "../../supabase/functions/_shared/informe";

const Lista = ({ titulo, icon: Icon, items, tarjeta, circulo, numerada = false }: {
  titulo: string; icon: LucideIcon; items: string[]; tarjeta: string; circulo: string; numerada?: boolean;
}) => items.length > 0 && (
  <section>
    <h4 className="font-display text-lg font-bold text-foreground mb-2">{titulo}</h4>
    <ul className="space-y-2">
      {items.map((x, i) => (
        <li key={i} className={`flex items-center gap-3 rounded-2xl border p-3 text-brand-navy ${tarjeta}`}>
          <span className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center font-display font-bold ${circulo}`} aria-hidden="true">
            {numerada ? i + 1 : <Icon className="w-5 h-5" />}
          </span>
          <span className="font-body text-sm">{x}</span>
        </li>
      ))}
    </ul>
  </section>
);

/** El informe de compatibilidad como lo ven los candidatos. La psicóloga ve lo mismo antes de enviarlo. */
const InformeVisual = ({ informe }: { informe: InformeCompatibilidad }) => {
  const nivel = nivelInforme(informe.nivel);
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-brand-navy text-white p-5 text-center">
        {nivel && (
          <>
            <div className="flex justify-center gap-2 mb-2" aria-hidden="true">
              {[1, 2, 3, 4].map((n) => <Heart key={n} className={`w-8 h-8 ${n <= nivel.pasos ? "fill-[#FE4042] text-[#FE4042]" : "text-white/30"}`} />)}
            </div>
            <p className="font-display text-2xl font-bold">{nivel.texto}</p>
          </>
        )}
        <p className="font-body text-sm text-white/90 mt-2">{informe.resumen}</p>
      </div>
      <Lista titulo="Lo que os une" icon={Heart} items={informe.fortalezas ?? []} tarjeta="border-emerald-200 bg-emerald-50" circulo="bg-emerald-600 text-white" />
      <Lista titulo="A tener en cuenta" icon={Lightbulb} items={informe.fricciones ?? []} tarjeta="border-amber-200 bg-amber-50" circulo="bg-amber-300 text-brand-navy" />
      <Lista titulo="Preguntas para vuestra primera cita" icon={MessageCircle} items={informe.preguntas_sugeridas ?? []} tarjeta="border-blue-200 bg-blue-50" circulo="bg-blue-600 text-white" numerada />
      {informe.analisis_detallado && (
        <section className="rounded-2xl border border-border bg-background p-4">
          <h4 className="font-display text-lg font-bold text-foreground flex items-center gap-2 mb-1"><Sparkles className="w-5 h-5 text-gold" aria-hidden="true" /> Cómo podéis ser juntos</h4>
          <p className="font-body text-sm text-foreground whitespace-pre-line">{informe.analisis_detallado}</p>
        </section>
      )}
    </div>
  );
};

export default InformeVisual;
