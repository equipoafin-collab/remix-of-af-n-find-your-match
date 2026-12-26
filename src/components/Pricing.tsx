import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PAGOS_ACTIVOS, RESERVA_DESCUBRIMIENTO } from "@/lib/enlaces";
import { PRECIOS_PUBLICOS } from "@/lib/preciosPublicos";
import { Etiqueta, Frase, Rotulador, Seccion, Titular, VerMas } from "@/components/Seccion";

// Los precios están escondidos bajo un post-it con el nombre del plan: se levanta al pulsar. Cifras y condiciones,
// las de siempre.

const plans = [
  {
    name: "Esencial",
    price: PRECIOS_PUBLICOS.esencial,
    period: "/mes",
    features: [
      "1 sesión mensual de 60 minutos — Proceso de autoconocimiento guiado por psicólogos especializados en relaciones",
      "Presentaciones a candidatos compatibles contigo en restaurantes de tu ciudad",
    ],
    cta: "Elegir Esencial",
    papel: "afin-postit-naranja afin-postit-1",
  },
  {
    name: "Premium",
    price: PRECIOS_PUBLICOS.premium,
    period: "/mes",
    features: [
      "2 sesiones mensuales — Proceso de autoconocimiento guiado por psicólogos especializados en relaciones",
      "Presentaciones prioritarias frente a candidatos con perfil similar",
      "Feedback detallado y recomendaciones personalizadas tras cada cita",
      "Formulario de compatibilidad con cada persona que te vamos a presentar",
    ],
    cta: "Elegir Premium",
    papel: "afin-postit-palido afin-postit-4",
  },
];

const interviewItems = ["Su historia", "Sus valores", "Qué busca realmente", "Qué relación quiere construir"];

const PlanEscondido = ({ plan }: { plan: (typeof plans)[number] }) => {
  const navigate = useNavigate();
  const [abierto, setAbierto] = useState(false);
  return (
    <div className="relative">
      <div aria-hidden={!abierto} className={`afin-papel afin-postit-blanco flex h-full flex-col px-6 pb-7 pt-10 text-left [--doblez:1.4rem] ${abierto ? "" : "invisible"}`}>
        <h3 className="afin-mano text-4xl leading-none">{plan.name}</h3>
        <p className="mt-3">
          <span className="font-display text-5xl">€{plan.price}</span>
          <span className="font-body text-sm">{plan.period}</span>
        </p>
        <p className="font-body text-sm">IVA incluido</p>
        <ul className="mb-7 mt-5 flex-1 space-y-3">
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-3 font-body text-sm leading-relaxed">
              <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-navy" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
        <button onClick={() => { if (PAGOS_ACTIVOS) navigate(`/perfil?plan=${plan.name.toLowerCase()}`); else window.open(RESERVA_DESCUBRIMIENTO, "_blank", "noopener"); }} className="afin-postit afin-postit-naranja afin-postit-quieto afin-postit-3 min-h-14 w-full px-5 pb-2 pt-4 text-2xl">
          {PAGOS_ACTIVOS ? plan.cta : "Reservar llamada gratis"}
        </button>
        <button type="button" onClick={() => setAbierto(false)} className="mx-auto mt-4 min-h-11 font-body text-sm underline decoration-dotted underline-offset-4">
          Ocultar precio
        </button>
      </div>
      <button
        type="button" aria-expanded={abierto} onClick={() => setAbierto(true)}
        className={`afin-postit afin-tapa ${plan.papel} absolute inset-0 z-10 flex h-full w-full flex-col items-center justify-center gap-3 px-4`}
      >
        <span className="text-6xl leading-none">{plan.name}</span>
        <span className="font-body text-sm underline decoration-dotted underline-offset-4">Pulsa para ver el precio</span>
      </button>
    </div>
  );
};

const Pricing = () => (
  <Seccion id="precios" tono="azul">
    <Etiqueta>Planes</Etiqueta>
    <Titular>Tu próxima relación puede empezar <Rotulador>aquí.</Rotulador></Titular>
    <Frase>Primera sesión gratis de 20 minutos. Sin tarjeta de crédito. Sin compromiso.</Frase>
    <a href={RESERVA_DESCUBRIMIENTO} target="_blank" rel="noopener noreferrer" className="afin-postit afin-postit-naranja afin-postit-3 mt-9 inline-flex min-h-20 items-center justify-center px-8 pb-3 pt-5 text-3xl">
      Reservar sesión gratis
    </a>
    <div>
      <VerMas className="mt-5 [&>div]:text-left">
        <p className="font-display text-xl leading-snug">¿Y si por el precio de una sesión de psicología pudieras dar un paso mucho más grande en tu vida sentimental?</p>
        <p><strong>Empieza sin compromiso.</strong> Entrevista personal · 20 minutos. Diagnóstico DISC y entrevista personal de 20 minutos con un especialista. Clarifica qué buscas y si Afín es para ti.</p>
        <p><strong>Cómo lo hacemos.</strong> Antes de que conozcas a alguien, hablamos con esa persona. La entrevistamos para conocer:</p>
        <ul className="list-disc space-y-1 pl-6">
          {interviewItems.map((titulo) => <li key={titulo}>{titulo}</li>)}
        </ul>
        <p>De esta forma, cuando dos personas se encuentran, no necesitan convertir la cita en una entrevista.</p>
        <p><strong>Antes de quedar recibirás un pequeño informe.</strong> Sus inquietudes, intereses y su forma de ver las relaciones. No es un currículum: es una forma de que la conversación empiece desde un lugar más natural.</p>
      </VerMas>
    </div>
    <div className="mx-auto mt-10 grid max-w-sm items-stretch gap-10 md:max-w-3xl md:grid-cols-2 md:gap-12">
      {plans.map((plan) => <PlanEscondido key={plan.name} plan={plan} />)}
    </div>
  </Seccion>
);

export default Pricing;
