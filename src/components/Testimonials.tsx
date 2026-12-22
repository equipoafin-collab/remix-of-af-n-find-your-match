import { motion, useReducedMotion } from "framer-motion";
import { Quote } from "lucide-react";
import WordReveal from "@/components/motion/WordReveal";
import TiltCard from "@/components/motion/TiltCard";

const testimonials = [
  {
    quote: "Estaba cansada de las apps de citas y quería que alguien entendiera realmente quién soy. Necesitaba que expertos en compatibilidad de parejas me conocieran de manera personal, para poder ir a mis citas con más confianza y seguridad.",
    name: "Lucía M.",
    detail: "Madrid",
  },
  {
    quote: "La entrevista personal fue reveladora. Los especialistas de Afín me conectaron con alguien que complementa mi vida perfectamente.",
    name: "Carlos R.",
    detail: "Barcelona",
  },
  {
    quote: "Después de años en apps superficiales, Afín me devolvió la esperanza. Hablar con un especialista que te entiende cambia todo.",
    name: "Marta S.",
    detail: "Valencia",
  },
];

const Testimonials = () => {
  const reduceMotion = useReducedMotion();

  return (
    <section id="testimonios" className="bg-background py-10 md:py-14">
      <div className="mx-auto max-w-6xl px-6">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.6 }}
          className="mb-8 text-center"
        >
          <p className="mb-4 font-body text-sm font-semibold uppercase tracking-[0.2em] text-gold-texto">Historias reales</p>
          <WordReveal text="Conexiones que perduran" className="font-display text-4xl font-bold text-foreground md:text-5xl" />
          <span aria-hidden="true" className="afin-puntos mx-auto mt-4 w-40" />
        </motion.div>

        <div className="grid gap-5 md:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <TiltCard
              key={testimonial.name}
              delay={index * 0.12}
              className="afin-shadow-hover rounded-2xl border border-border bg-card transition-colors duration-300 hover:border-gold/40"
            >
              <blockquote className="relative p-6">
                <motion.div
                  aria-hidden="true"
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.5, rotate: -15 }}
                  whileInView={{ opacity: 0.18, scale: 1, rotate: 0 }}
                  viewport={{ once: true }}
                  className="absolute right-5 top-5 text-gold"
                >
                  <Quote className="h-8 w-8" fill="currentColor" />
                </motion.div>
                <p className="mb-4 pr-5 font-body text-sm italic leading-relaxed text-foreground">"{testimonial.quote}"</p>
                <footer>
                  <div className="font-display font-semibold text-foreground">{testimonial.name}</div>
                  <div className="font-body text-sm text-muted-foreground">{testimonial.detail}</div>
                </footer>
              </blockquote>
            </TiltCard>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
