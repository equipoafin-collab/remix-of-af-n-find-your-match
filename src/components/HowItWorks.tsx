import { useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import Dibujo from "@/components/Dibujo";
import WordReveal from "@/components/motion/WordReveal";
import Parallax from "@/components/motion/Parallax";

const steps = [
  {
    number: "01",
    title: "Perfil profundo",
    description:
      "Completa tu perfil y agenda una entrevista personal con uno de nuestros especialistas. Conocemos tus valores, estilo de vida y lo que realmente buscas.",
  },
  {
    number: "02",
    title: "Entrevista personal",
    description:
      "Nuestro equipo de especialistas te entrevista cara a cara para entender quién eres más allá de lo superficial. Nada de algoritmos, solo personas entendiendo a personas.",
  },
  {
    number: "03",
    title: "Conexiones auténticas",
    description:
      "Nuestros especialistas seleccionan personalmente perfiles compatibles contigo. Cada presentación viene acompañada de un análisis humano de afinidad.",
  },
];

const StepGrid = () => (
  <div className="grid gap-8 md:grid-cols-3 md:gap-12">
    {steps.map((step, index) => (
      <motion.div
        key={step.number}
        initial={{ opacity: 0, y: 26 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.55, delay: index * 0.12 }}
        className="relative rounded-2xl border border-border/60 bg-card/50 p-6"
      >
        <div className="mb-4 font-display text-6xl font-bold text-cream-dark">{step.number}</div>
        <h3 className="mb-3 font-display text-2xl font-semibold text-foreground">{step.title}</h3>
        <p className="font-body leading-relaxed text-muted-foreground">{step.description}</p>
      </motion.div>
    ))}
  </div>
);

const StickySteps = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    setActive(Math.min(steps.length - 1, Math.floor(latest * steps.length)));
  });

  const step = steps[active];

  return (
    <div ref={ref} className="relative h-[230vh]">
      <div className="sticky top-24 flex min-h-[72vh] items-center">
        <div className="grid w-full grid-cols-[0.8fr_1.2fr] items-center gap-16">
          <div className="space-y-7">
            {steps.map((item, index) => (
              <motion.div
                key={item.number}
                animate={{ opacity: index === active ? 1 : 0.35, x: index === active ? 10 : 0, scale: index === active ? 1.03 : 1 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="flex origin-left items-center gap-5"
              >
                <span className={`font-display text-5xl ${index === active ? "text-gold" : "text-cream-dark"}`}>{item.number}</span>
                <span className="font-display text-xl text-foreground">{item.title}</span>
              </motion.div>
            ))}
          </div>
          <div className="relative min-h-[330px] [perspective:1000px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step.number}
                initial={{ opacity: 0, x: 70, rotateY: 10, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, rotateY: 0, scale: 1 }}
                exit={{ opacity: 0, x: -45, rotateY: -7, scale: 0.98 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 flex flex-col justify-center rounded-[2rem] border border-gold/25 bg-card p-12 shadow-[var(--shadow-elevated)]"
              >
                <span className="mb-6 font-display text-7xl text-gold/30">{step.number}</span>
                <h3 className="mb-5 font-display text-4xl text-foreground">{step.title}</h3>
                <p className="max-w-xl font-body text-lg leading-relaxed text-muted-foreground">{step.description}</p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

const HowItWorks = () => {
  const reduceMotion = useReducedMotion();

  return (
    <section id="como-funciona" className="bg-background py-16 md:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.6 }}
          className="mb-12 text-center"
        >
          <p className="mb-4 font-body text-sm font-semibold uppercase tracking-[0.2em] text-gold-texto">El proceso</p>
          <WordReveal text="Cómo funciona" className="font-display text-4xl font-bold text-foreground md:text-5xl" />
          <span aria-hidden="true" className="afin-puntos mx-auto mt-4 w-40" />
          <Dibujo nombre="hablando" className="mx-auto mt-6 h-20 text-foreground md:h-24" />
        </motion.div>

        {reduceMotion ? <StepGrid /> : (
          <>
            <div className="lg:hidden"><StepGrid /></div>
            <div className="hidden lg:block"><StickySteps /></div>
          </>
        )}

        <Parallax distance={18} className="mx-auto mt-14 max-w-3xl">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: reduceMotion ? 0 : 0.65 }}
          >
            <video
              controls
              playsInline
              preload="metadata"
              poster="/videos/como-funciona.jpg"
              aria-label="Vídeo: cómo funciona Afín"
              className="aspect-video w-full rounded-2xl bg-primary shadow-lg"
            >
              <source src="/videos/como-funciona.mp4" type="video/mp4" />
            </video>
          </motion.div>
        </Parallax>
      </div>
    </section>
  );
};

export default HowItWorks;
