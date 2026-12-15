import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import AfinLogo from "@/components/AfinLogo";

const HeroSection = () => {
  const navigate = useNavigate();
  return (
    <section className="relative overflow-hidden bg-background px-4 pb-8 pt-28 sm:px-6 sm:pt-32">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] border border-border bg-cream/40 shadow-[var(--shadow-soft)]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full border-[60px] border-gold/10" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 mx-auto max-w-4xl px-6 py-10 text-center sm:px-12 sm:py-14"
        >
          <AfinLogo className="mb-7 text-4xl sm:text-5xl" />
          <p className="mx-auto mb-5 max-w-lg text-xs leading-relaxed tracking-[0.14em] text-gold-texto uppercase sm:text-sm">
            Detrás de cada conexión hay una entrevista real
          </p>
          <h1 className="font-display text-3xl leading-[1.2] tracking-tight text-primary sm:text-5xl lg:text-[3.25rem]">
            Te escuchamos, te conocemos
            <span className="mt-3 block text-warm">y encontramos a tu pareja perfecta</span>
          </h1>
          <p className="mt-6 text-base leading-relaxed text-muted-foreground sm:text-lg">
            A través de entrevistas personales.<br />
            Porque lo importante no se mide en algoritmos.
          </p>
          <div className="mt-8 border-t border-primary/10 pt-7">
            <p className="mx-auto max-w-lg text-lg leading-relaxed text-primary sm:text-xl">
              ¿Quieres saber cuál es tu DISC y cómo eres en pareja?
            </p>
            <Button
              onClick={() => navigate("/quiz")}
              className="group mt-5 h-auto min-h-16 w-full gap-4 rounded-full bg-primary px-9 py-5 text-xl text-primary-foreground shadow-[0_8px_24px_hsl(var(--primary)/0.2)] transition-all duration-300 hover:bg-wine-light hover:shadow-[0_12px_30px_hsl(var(--primary)/0.25)] sm:min-w-72 sm:w-auto sm:text-2xl"
            >
              <Sparkles className="h-6 w-6 shrink-0" aria-hidden="true" />
              Pulsa aquí
              <ArrowRight className="h-6 w-6 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Button>
            <p className="mt-3 text-sm text-muted-foreground">9 preguntas · 2 minutos · Descubre tu estilo de querer</p>
            <p className="mx-auto mt-5 max-w-lg text-xs leading-relaxed text-muted-foreground">
              DISC es una metodología usada en RRHH y en Psicología que revela cómo te relacionas, comunicas y conectas con los demás para potenciar tus relaciones personales.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
