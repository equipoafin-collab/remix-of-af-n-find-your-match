import { motion, useReducedMotion } from "framer-motion";
import { Brain, Heart, Shield, Sparkles } from "lucide-react";
import WordReveal from "@/components/motion/WordReveal";
import TiltCard from "@/components/motion/TiltCard";

const features = [
  {
    icon: Brain,
    title: "Entrevistas personales",
    description: "Nuestros especialistas te conocen en persona para entender quién eres de verdad.",
  },
  {
    icon: Heart,
    title: "Sin superficialidad",
    description: "Priorizamos la compatibilidad profunda sobre la apariencia. Las fotos son secundarias.",
  },
  {
    icon: Shield,
    title: "Verificación rigurosa",
    description: "Cada perfil es verificado manualmente. Cero bots, cero perfiles falsos.",
  },
  {
    icon: Sparkles,
    title: "Calidad sobre cantidad",
    description: "Buscamos calidad sobre cantidad. Tu match llegará cuando consideremos que hay un perfil que encaja contigo.",
  },
];

const Differentiators = () => {
  const reduceMotion = useReducedMotion();

  return (
    <section id="diferencia" className="bg-card py-16 md:py-20">
      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.6 }}
          className="mb-12 text-center"
        >
          <p className="mb-4 font-body text-sm font-semibold uppercase tracking-[0.2em] text-gold-texto">Nuestra diferencia</p>
          <WordReveal text="No es una app de citas" className="font-display text-4xl font-bold text-foreground md:text-5xl" />
        </motion.div>

        <div className="grid gap-6 sm:grid-cols-2 md:gap-8">
          {features.map((feature, index) => (
            <TiltCard
              key={feature.title}
              delay={index * 0.09}
              className="afin-shadow-hover rounded-2xl border border-border bg-background transition-colors duration-300 hover:border-gold/40"
            >
              <div className="p-6">
                <motion.div
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.6, rotate: -12 }}
                  whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.15 + index * 0.08 }}
                  className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110"
                >
                  <feature.icon className="h-6 w-6 text-primary" />
                </motion.div>
                <h3 className="mb-2 font-display text-xl font-semibold text-foreground">{feature.title}</h3>
                <p className="font-body leading-relaxed text-muted-foreground">{feature.description}</p>
              </div>
            </TiltCard>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Differentiators;
