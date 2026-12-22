import { useNavigate } from "react-router-dom";
import { Check, BookOpen, Heart, Compass, Users, FileText } from "lucide-react";
import { RESERVA_DESCUBRIMIENTO } from "@/lib/enlaces";
import { PRECIOS_PUBLICOS } from "@/lib/preciosPublicos";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

// La sección de precios no lleva movimiento: tarjetas e importes se ven quietos desde el principio y los botones
// solo cambian suavemente de color al pasar por encima.

const plans = [
  {
    name: "Esencial",
    price: PRECIOS_PUBLICOS.esencial,
    period: "/mes",
    features: [
      "1 sesión mensual de 60 minutos — Proceso de autoconocimiento guiado por psicólogos especializados en relaciones",
      "Presentaciones a candidatos compatibles contigo en restaurantes de tu ciudad",
    ],
    highlighted: true,
    cta: "Elegir Esencial",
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
    highlighted: false,
    cta: "Elegir Premium",
  },
];

const interviewItems = [
  { icon: BookOpen, titulo: "Su historia" },
  { icon: Heart, titulo: "Sus valores" },
  { icon: Compass, titulo: "Qué busca realmente" },
  { icon: Users, titulo: "Qué relación quiere construir" },
];

const Pricing = () => {
  return (
    <section id="precios" className="bg-card py-10 md:py-14">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-10 text-center">
          <p className="mb-4 font-body text-sm font-semibold uppercase tracking-[0.2em] text-gold-texto">Planes</p>
          <h2 className="mb-6 font-display text-3xl font-bold leading-tight text-foreground md:text-5xl">
            ¿Y si por el precio de una sesión de psicología pudieras dar un paso{" "}
            <span className="font-extrabold italic text-gold-texto underline decoration-gold-texto/40 decoration-[3px] underline-offset-8">mucho más grande</span>{" "}
            en tu vida sentimental?
          </h2>
          <Accordion type="single" collapsible className="mx-auto max-w-2xl text-left">
            <AccordionItem value="como-lo-hacemos" className="border-border">
              <AccordionTrigger className="font-display text-2xl text-foreground">Cómo lo hacemos</AccordionTrigger>
              <AccordionContent>
                <div className="space-y-6 pt-2 font-body text-base leading-relaxed text-muted-foreground">
                  <p className="text-center font-display text-lg font-semibold text-foreground md:text-xl">
                    Antes de que conozcas a alguien, hablamos con esa persona.
                  </p>
                  <p className="text-center">La entrevistamos para conocer:</p>
                  <div className="grid grid-cols-2 gap-3">
                    {interviewItems.map(({ icon: Icon, titulo }) => (
                      <div
                        key={titulo}
                        className="flex flex-col items-center gap-2 rounded-xl border border-border bg-background px-3 py-4 text-center"
                      >
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold/15">
                          <Icon className="h-5 w-5 text-gold-texto" />
                        </span>
                        <span className="font-body text-sm font-medium text-foreground">{titulo}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-center italic">
                    De esta forma, cuando dos personas se encuentran, no necesitan convertir la cita en una entrevista.
                  </p>
                  <div className="space-y-2 rounded-xl border-2 border-gold/50 bg-gold/10 px-5 py-4 text-center">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gold/20">
                      <FileText className="h-5 w-5 text-gold-texto" />
                    </span>
                    <h3 className="font-display text-lg font-semibold text-foreground">Antes de quedar recibirás un pequeño informe</h3>
                    <p className="text-sm">
                      Sus inquietudes, intereses y su forma de ver las relaciones. No es un currículum:
                      es una forma de que la conversación empiece desde un lugar más natural.
                    </p>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
          <p className="mt-6 font-display text-2xl font-extrabold text-gold-texto md:text-3xl">Tu próxima relación puede empezar aquí.</p>
        </div>

        <div className="afin-home-inverse mx-auto mb-8 max-w-3xl rounded-2xl border-2 border-gold bg-primary text-center shadow-[var(--shadow-elevated)]">
          <div className="px-6 py-10 md:p-12">
            <div className="mb-3 inline-block rounded-full bg-gold/15 px-4 py-1 text-xs font-medium uppercase tracking-[0.15em] text-gold">Recomendado</div>
            <h3 className="mb-4 font-display text-3xl font-semibold text-primary-foreground md:text-4xl">Empieza sin compromiso</h3>
            <p className="mb-3 font-display text-2xl font-bold text-gold md:text-3xl">
              Primera sesión gratis de 20 minutos
            </p>
            <p className="mb-5 font-body text-sm text-primary-foreground/80">Entrevista personal · 20 minutos</p>
            <p className="mx-auto mb-7 max-w-2xl font-body text-base leading-relaxed text-primary-foreground/80">
              Diagnóstico DISC y entrevista personal de 20 minutos con un especialista. Clarifica qué buscas y si Afín es para ti.
            </p>
            <ul className="mb-7 flex flex-col justify-center gap-3 font-body text-sm text-primary-foreground sm:flex-row">
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-gold" />Diagnóstico DISC</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-gold" />Sin tarjeta de crédito</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-gold" />Sin compromiso</li>
            </ul>
            <a href={RESERVA_DESCUBRIMIENTO} target="_blank" rel="noopener noreferrer" className="afin-postit afin-postit-2 afin-postit-quieto inline-block rounded-full bg-gold px-8 py-3.5 text-sm font-medium text-accent-foreground shadow-lg transition-colors duration-200 hover:bg-gold/85">
              Reservar sesión gratis
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export const PaidPlans = () => {
  const navigate = useNavigate();

  return (
    <div className="grid items-stretch gap-6 md:grid-cols-2 md:gap-8">
      {plans.map((plan) => (
        <div
          key={plan.name}
          className={`border ${plan.highlighted
            ? "border-primary bg-primary text-primary-foreground shadow-[var(--shadow-elevated)]"
            : "border-border bg-background text-foreground"} rounded-2xl`}
        >
          <div className="flex h-full flex-col p-6 sm:p-8">
            <h3 className="mb-4 font-display text-2xl font-semibold">{plan.name}</h3>
            <div className="mb-8">
              <span className="font-display text-5xl font-bold">€{plan.price}</span>
              <span className={`font-body text-sm ${plan.highlighted ? "text-primary-foreground/60" : "text-muted-foreground"}`}>{plan.period}</span>
            </div>
            <ul className="mb-8 flex-1 space-y-3">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-3 font-body text-sm">
                  <Check className={`mt-0.5 h-4 w-4 shrink-0 ${plan.highlighted ? "text-gold" : "text-primary"}`} />
                  <span className={plan.highlighted ? "text-primary-foreground/90" : ""}>{feature}</span>
                </li>
              ))}
            </ul>
            <Button
              onClick={() => navigate(`/perfil?plan=${plan.name.toLowerCase()}`)}
              className={`afin-postit afin-postit-quieto ${plan.highlighted ? "afin-postit-3" : "afin-postit-4"} w-full rounded-full py-3.5 text-sm font-medium transition-colors duration-200 ${plan.highlighted ? "bg-gold text-accent-foreground hover:bg-gold/85" : "bg-primary text-primary-foreground hover:bg-primary/85"}`}
            >
              {plan.cta}
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default Pricing;
