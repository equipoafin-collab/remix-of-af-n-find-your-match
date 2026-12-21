import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Check, BookOpen, Heart, Compass, Users, FileText } from "lucide-react";
import { RESERVA_DESCUBRIMIENTO } from "@/lib/enlaces";
import { PRECIOS_PUBLICOS } from "@/lib/preciosPublicos";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import WordReveal from "@/components/motion/WordReveal";
import TiltCard from "@/components/motion/TiltCard";
import Magnetic from "@/components/motion/Magnetic";
import AnimatedNumber from "@/components/motion/AnimatedNumber";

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
  const reduceMotion = useReducedMotion();

  return (
    <section id="precios" className="bg-card py-10 md:py-14">
      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.6 }}
          className="mb-10 text-center"
        >
          <p className="mb-4 font-body text-sm font-semibold uppercase tracking-[0.2em] text-gold-texto">Planes</p>
          <WordReveal
            text="¿Y si por el precio de una sesión de psicología pudieras dar un paso mucho más grande en tu vida sentimental?"
            className="mb-6 font-display text-3xl font-bold leading-tight text-foreground md:text-5xl"
            accentPhrase="mucho más grande"
            accentClassName="font-extrabold italic text-gold-texto underline decoration-gold-texto/40 decoration-[3px] underline-offset-8"
          />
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
                    {interviewItems.map(({ icon: Icon, titulo }, index) => (
                      <motion.div
                        key={titulo}
                        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.4, delay: index * 0.08 }}
                        whileHover={reduceMotion ? undefined : { y: -4 }}
                        whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                        className="afin-shadow-hover flex flex-col items-center gap-2 rounded-xl border border-border bg-background px-3 py-4 text-center hover:border-gold/40"
                      >
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold/15 transition-transform duration-300 hover:rotate-6 hover:scale-110">
                          <Icon className="h-5 w-5 text-gold-texto" />
                        </span>
                        <span className="font-body text-sm font-medium text-foreground">{titulo}</span>
                      </motion.div>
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
          <WordReveal
            as="p"
            text="Tu próxima relación puede empezar aquí."
            className="mt-6 font-display text-2xl font-extrabold text-gold-texto md:text-3xl"
          />
        </motion.div>

        <TiltCard className="afin-home-inverse mx-auto mb-8 max-w-3xl rounded-2xl border-2 border-gold bg-primary text-center shadow-[var(--shadow-elevated)]">
          <div className="px-6 py-10 md:p-12">
            <div className="mb-3 inline-block rounded-full bg-gold/15 px-4 py-1 text-xs font-medium uppercase tracking-[0.15em] text-gold">Recomendado</div>
            <h3 className="mb-4 font-display text-3xl font-semibold text-primary-foreground md:text-4xl">Empieza sin compromiso</h3>
            <p className="mb-3 font-display text-2xl font-bold text-gold md:text-3xl">
              Primera sesión gratis de <AnimatedNumber value={20} /> minutos
            </p>
            <p className="mb-5 font-body text-sm text-primary-foreground/80">Entrevista personal · <AnimatedNumber value={20} /> minutos</p>
            <p className="mx-auto mb-7 max-w-2xl font-body text-base leading-relaxed text-primary-foreground/80">
              Diagnóstico DISC y entrevista personal de 20 minutos con un especialista. Clarifica qué buscas y si Afín es para ti.
            </p>
            <ul className="mb-7 flex flex-col justify-center gap-3 font-body text-sm text-primary-foreground sm:flex-row">
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-gold" />Diagnóstico DISC</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-gold" />Sin tarjeta de crédito</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-gold" />Sin compromiso</li>
            </ul>
            <Magnetic>
              <a href={RESERVA_DESCUBRIMIENTO} target="_blank" rel="noopener noreferrer" className="inline-block rounded-full bg-gold px-8 py-3.5 text-sm font-medium text-accent-foreground shadow-lg">
                Reservar sesión gratis
              </a>
            </Magnetic>
          </div>
        </TiltCard>
      </div>
    </section>
  );
};

export const PaidPlans = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  return (
    <div className="grid items-stretch gap-6 md:grid-cols-2 md:gap-8">
      {plans.map((plan, index) => (
        <TiltCard
          key={plan.name}
          delay={index * 0.12}
          className={`afin-shadow-hover border ${plan.highlighted
            ? "border-primary bg-primary text-primary-foreground shadow-[var(--shadow-elevated)]"
            : "border-border bg-background text-foreground"} rounded-2xl`}
        >
          <div className="flex h-full flex-col p-6 sm:p-8">
            <h3 className="mb-4 font-display text-2xl font-semibold">{plan.name}</h3>
            <div className="mb-8">
              <AnimatedNumber value={plan.price} prefix="€" className="font-display text-5xl font-bold" />
              <span className={`font-body text-sm ${plan.highlighted ? "text-primary-foreground/60" : "text-muted-foreground"}`}>{plan.period}</span>
            </div>
            <ul className="mb-8 flex-1 space-y-3">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-3 font-body text-sm">
                  <motion.span whileHover={reduceMotion ? undefined : { scale: 1.25, rotate: 8 }}>
                    <Check className={`mt-0.5 h-4 w-4 shrink-0 ${plan.highlighted ? "text-gold" : "text-primary"}`} />
                  </motion.span>
                  <span className={plan.highlighted ? "text-primary-foreground/90" : ""}>{feature}</span>
                </li>
              ))}
            </ul>
            <Magnetic className="w-full">
              <Button
                onClick={() => navigate(`/perfil?plan=${plan.name.toLowerCase()}`)}
                className={`w-full rounded-full py-3.5 text-sm font-medium ${plan.highlighted ? "bg-gold text-accent-foreground" : "bg-primary text-primary-foreground"}`}
              >
                {plan.cta}
              </Button>
            </Magnetic>
          </div>
        </TiltCard>
      ))}
    </div>
  );
};

export default Pricing;
