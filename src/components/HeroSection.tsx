import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import AfinLogo from "@/components/AfinLogo";

const elegantEase: [number, number, number, number] = [0.16, 1, 0.3, 1];

const HeroSection = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const cascade = (delay: number) => ({
    initial: reduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: reduceMotion ? { duration: 0 } : { duration: 0.7, delay, ease: elegantEase },
  });

  return (
    <section className="relative flex min-h-[100svh] items-center overflow-hidden bg-background px-4 py-28 sm:px-6 sm:py-32">
      <div className="relative mx-auto w-full max-w-6xl overflow-hidden rounded-[2rem] border border-border bg-card shadow-[var(--shadow-soft)]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full border-[60px] border-gold/10" />
        <div className="relative z-10 mx-auto max-w-4xl px-5 py-10 text-center sm:px-12 sm:py-14">
          <div className="relative mx-auto mb-8 flex justify-center [perspective:1200px]">
            <motion.div
              aria-hidden="true"
              initial={reduceMotion ? { opacity: 0.35 } : { opacity: 0, scale: 0.6 }}
              animate={reduceMotion ? { opacity: 0.35 } : { opacity: 0.5, scale: 1 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.8, delay: 1.65, ease: elegantEase }}
              className="absolute left-1/2 top-1/2 h-24 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/20 blur-3xl sm:h-32 sm:w-80"
            />
            <motion.div
              initial={reduceMotion
                ? { opacity: 1, scale: 1, z: 0, filter: "blur(0px)" }
                : { opacity: 0, scale: 0.05, z: -1000, filter: "blur(18px)" }}
              animate={{ opacity: 1, scale: 1, z: 0, filter: "blur(0px)" }}
              transition={reduceMotion ? { duration: 0 } : { duration: 2.25, ease: elegantEase }}
              style={{ transformPerspective: 1200, transformStyle: "preserve-3d" }}
              className="relative z-10"
            >
              <AfinLogo
                className="afin-brand-glow text-6xl sm:text-7xl lg:text-8xl"
                symbolClassName="h-[1.05em] w-[1.05em]"
              />
            </motion.div>
          </div>

          <motion.p
            {...cascade(2.05)}
            className="mx-auto mb-5 max-w-lg text-xs uppercase leading-relaxed tracking-[0.14em] text-gold-texto sm:text-sm"
          >
            Detrás de cada conexión hay una entrevista real
          </motion.p>
          <motion.h1
            {...cascade(2.18)}
            className="font-display text-3xl leading-[1.2] tracking-tight text-primary sm:text-5xl lg:text-[3.25rem]"
          >
            Te escuchamos, te conocemos
            <span className="mt-3 block text-warm">y encontramos a tu pareja perfecta</span>
          </motion.h1>
          <motion.p {...cascade(2.31)} className="mt-6 text-base leading-relaxed text-muted-foreground sm:text-lg">
            A través de entrevistas personales.<br />
            Porque lo importante no se mide en algoritmos.
          </motion.p>
          <motion.div {...cascade(2.44)} className="mt-8 border-t border-primary/10 pt-7">
            <p className="mx-auto max-w-lg text-lg leading-relaxed text-primary sm:text-xl">
              ¿Quieres saber cuál es tu DISC y cómo eres en pareja?
            </p>
            <Button
              onClick={() => navigate("/quiz")}
              className="afin-hover-lift group mt-5 h-auto min-h-16 w-full gap-4 rounded-full bg-primary px-9 py-5 text-xl text-primary-foreground shadow-[0_8px_24px_hsl(var(--primary)/0.2)] transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02] hover:bg-wine-light hover:shadow-[0_14px_34px_hsl(var(--primary)/0.3)] active:translate-y-0 sm:w-auto sm:min-w-72 sm:text-2xl"
            >
              <Sparkles className="h-6 w-6 shrink-0" aria-hidden="true" />
              Pulsa aquí
              <ArrowRight className="h-6 w-6 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Button>
            <p className="mt-3 text-sm text-muted-foreground">9 preguntas · 2 minutos · Descubre tu estilo de querer</p>
            <p className="mx-auto mt-5 max-w-lg text-xs leading-relaxed text-muted-foreground">
              DISC es una metodología usada en RRHH y en Psicología que revela cómo te relacionas, comunicas y conectas con los demás para potenciar tus relaciones personales.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
