import { Heart } from "lucide-react";
import { nivelInforme } from "@/lib/nivelInforme";
import { iconoDe, ICONOS, type Icono } from "../../supabase/functions/_shared/iconosInforme";
import type { InformeCompatibilidad } from "../../supabase/functions/_shared/informe";
import { CIRCULOS, ESTILO_TEMAS } from "../../supabase/functions/_shared/informePdf";

const Dibujo = ({ icono, className }: { icono: Icono; className: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><path d={ICONOS[icono]} /></svg>
);

const Titulo = ({ children }: { children: string }) => <h4 className="font-display text-2xl font-bold text-foreground mb-3">{children}</h4>;

const Tarjetas = ({ titulo, icono, items, tarjeta, circulo }: { titulo: string; icono: Icono; items: string[]; tarjeta: string; circulo: string }) => items.length > 0 && (
  <section>
    <Titulo>{titulo}</Titulo>
    <ul className="grid sm:grid-cols-2 gap-3">
      {items.map((x, i) => (
        <li key={i} className={`rounded-3xl p-4 flex items-center gap-4 text-brand-navy ${tarjeta} ${items.length % 2 && i === items.length - 1 ? "sm:col-span-2" : ""}`}>
          <span className={`w-16 h-16 rounded-full shrink-0 flex items-center justify-center ${circulo}`}><Dibujo icono={iconoDe(x, icono)} className="w-9 h-9" /></span>
          <p className="font-body text-base min-w-0">{x}</p>
        </li>
      ))}
    </ul>
  </section>
);

/** Los dos círculos que se cruzan: en medio, lo que comparten. */
const Circulos = ({ score, nombres }: { score: number; nombres?: [string, string] }) => {
  const { r, d } = CIRCULOS, h = Math.sqrt(r * r - d * d);
  const nombre = (t: string, x: number) => <text x={x} y={54} textAnchor="middle" fontSize={Math.min(13, 72 / Math.max(1, t.length))} fontWeight={700} fill="#0E1424">{t}</text>;
  return (
    <svg viewBox="4 0 152 100" className="w-full max-w-md mx-auto font-display" role="img" aria-label={`${nombres ? `${nombres.join(" y ")}: ` : ""}${score}% de afinidad`}>
      <circle cx={80 - d} cy={50} r={r} fill="#FE4042" />
      <circle cx={80 + d} cy={50} r={r} fill="#FFC83D" />
      <path d={`M80 ${50 - h}A${r} ${r} 0 0 1 80 ${50 + h}A${r} ${r} 0 0 1 80 ${50 - h}Z`} fill="#fff" />
      <path d={ICONOS.corazon} transform="translate(72 24) scale(.667)" fill="#FE4042" />
      <text x={80} y={60} textAnchor="middle" fontSize={17} fontWeight={700} fill="#0E1424">{score}%</text>
      {nombres && nombre(nombres[0], 80 - d - 23)}
      {nombres && nombre(nombres[1], 80 + d + 23)}
    </svg>
  );
};

const Tema = ({ nombre, valor, i }: { nombre: string; valor: number; i: number }) => {
  const { color, icono } = ESTILO_TEMAS[i % ESTILO_TEMAS.length], rgb = `rgb(${color.join(",")})`;
  return (
    <li className="text-center text-foreground">
      <span className="relative block w-24 h-24 mx-auto" style={{ color: rgb }}>
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle cx={50} cy={50} r={42} fill="none" strokeWidth={13} className="stroke-muted" />
          <circle cx={50} cy={50} r={42} fill="none" stroke={rgb} strokeWidth={13} strokeLinecap="round" pathLength={100} strokeDasharray={`${valor} 100`} />
        </svg>
        <Dibujo icono={icono} className="absolute inset-0 m-auto w-9 h-9" />
      </span>
      <strong className="block mt-2 font-display text-2xl tabular-nums">{valor}%</strong>
      <span className="font-body text-sm">{nombre}</span>
    </li>
  );
};

/** El informe de afinidad como lo ven los candidatos (el PDF lleva el mismo diseño). La psicóloga ve lo mismo antes de enviarlo. */
const InformeVisual = ({ informe, nombres }: { informe: InformeCompatibilidad; nombres?: [string, string] }) => {
  const nivel = nivelInforme(informe.nivel);
  const temas = informe.temas ?? [], preguntas = informe.preguntas_sugeridas ?? [];
  return (
    <div className="space-y-8">
      <div className="rounded-3xl bg-brand-navy text-white px-4 py-8 text-center">
        <Circulos score={informe.score} nombres={nombres} />
        {nivel && (
          <>
            <p className="font-display text-3xl font-bold mt-5">{nivel.texto}</p>
            <div className="flex justify-center gap-2 mt-2" aria-hidden="true">
              {[1, 2, 3, 4].map((n) => <Heart key={n} className={`w-8 h-8 ${n <= nivel.pasos ? "fill-[#FE4042] text-[#FE4042]" : "fill-white/20 text-white/20"}`} />)}
            </div>
          </>
        )}
        <p className="font-body text-lg mt-4 max-w-md mx-auto">{informe.resumen}</p>
      </div>
      {temas.length > 0 && (
        <section>
          <Titulo>Vuestra afinidad por temas</Titulo>
          <ul className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-5">{temas.map((t, i) => <Tema key={t.nombre} {...t} i={i} />)}</ul>
        </section>
      )}
      <Tarjetas titulo="Lo que os une" icono="corazon" items={informe.fortalezas ?? []} tarjeta="bg-emerald-100" circulo="bg-emerald-700 text-white" />
      <Tarjetas titulo="A tener en cuenta" icono="idea" items={informe.fricciones ?? []} tarjeta="bg-amber-100" circulo="bg-amber-300 text-brand-navy" />
      {preguntas.length > 0 && (
        <section>
          <Titulo>Para romper el hielo</Titulo>
          <ol className="space-y-3">
            {preguntas.map((x, i) => (
              // Como una conversación: un bocadillo a cada lado.
              <li key={i} className={`w-fit max-w-[88%] rounded-3xl px-5 py-3.5 font-body text-lg font-semibold ${i % 2 ? "ml-auto rounded-br-sm bg-blue-700 text-white" : "rounded-bl-sm bg-blue-100 text-brand-navy"}`}>{x}</li>
            ))}
          </ol>
        </section>
      )}
      {informe.analisis_detallado && (
        <section className="rounded-3xl bg-brand-navy text-white p-6">
          <h4 className="font-display text-2xl font-bold flex items-center gap-3 mb-3">
            <span className="flex -space-x-3 shrink-0" aria-hidden="true"><span className="w-8 h-8 rounded-full bg-[#FE4042]" /><span className="w-8 h-8 rounded-full bg-[#FFC83D]" /></span>
            Cómo podéis ser juntos
          </h4>
          <p className="font-body text-base whitespace-pre-line">{informe.analisis_detallado}</p>
        </section>
      )}
    </div>
  );
};

export default InformeVisual;
