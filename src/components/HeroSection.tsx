import { useEffect, useRef, useState, type PointerEvent } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import AfinLogo from "@/components/AfinLogo";
import logoMaskUrl from "@/assets/afin-logo-manuscrito.svg";
import ConnectionField from "@/components/motion/ConnectionField";
import Magnetic from "@/components/motion/Magnetic";
import HeartExplosion from "@/components/motion/HeartExplosion";
import AnimatedNumber from "@/components/motion/AnimatedNumber";
import { useFinePointer } from "@/hooks/use-fine-pointer";
import { useIsMobile } from "@/hooks/use-mobile";

const elegantEase: [number, number, number, number] = [0.16, 1, 0.3, 1];

type HeroSectionProps = {
  introHidden?: boolean;
  introCompleted?: boolean;
};

const HeroSection = ({ introHidden = false, introCompleted = false }: HeroSectionProps) => {
  const navigate = useNavigate();
  const sectionRef = useRef<HTMLElement>(null);
  const navigationTimer = useRef<number | null>(null);
  const [burst, setBurst] = useState(0);
  const reduceMotion = useReducedMotion();
  const finePointer = useFinePointer();
  const isMobile = useIsMobile();
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  const scrollScale = useTransform(scrollYProgress, [0, 1], [1, isMobile ? 0.58 : 0.38]);
  const scrollY = useTransform(scrollYProgress, [0, 1], [0, isMobile ? -100 : -180]);
  const scrollOpacity = useTransform(scrollYProgress, [0, 0.8, 1], [1, 0.85, 0]);
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 150, damping: 22 });
  const rotateY = useSpring(rawRotateY, { stiffness: 150, damping: 22 });

  useEffect(() => () => {
    if (navigationTimer.current) window.clearTimeout(navigationTimer.current);
  }, []);

  const cascade = (delay: number) => ({
    initial: reduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 22 },
    animate: { opacity: introHidden ? 0 : 1, y: 0 },
    transition: reduceMotion ? { duration: 0 } : { duration: 0.7, delay: introHidden ? 0 : delay, ease: elegantEase },
  });

  const tiltName = (event: PointerEvent<HTMLDivElement>) => {
    if (!finePointer || reduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    rawRotateY.set(((event.clientX - rect.left) / rect.width - 0.5) * 9);
    rawRotateX.set((0.5 - (event.clientY - rect.top) / rect.height) * 7);
  };

  const resetTilt = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  const startQuiz = () => {
    if (reduceMotion) {
      navigate("/quiz");
      return;
    }
    setBurst((value) => value + 1);
    navigationTimer.current = window.setTimeout(() => navigate("/quiz"), 620);
  };

  const copyDelay = (delay: number) => introCompleted ? delay * 0.12 : delay;

  return (
    <section ref={sectionRef} className="relative flex min-h-[100svh] items-center overflow-hidden bg-background px-3 py-24 sm:px-6 sm:py-32">
      <motion.div
        aria-hidden="true"
        className="afin-aurora pointer-events-none absolute -inset-1/4 opacity-70"
        animate={reduceMotion ? undefined : { x: [0, 55, -25, 0], y: [0, -35, 25, 0], scale: [1, 1.08, 0.97, 1] }}
        transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
      />
      <ConnectionField />

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, scale: 0.985 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.9, ease: elegantEase }}
        className="relative z-10 mx-auto w-full max-w-6xl overflow-hidden rounded-[1.75rem] border border-gold/15 bg-card/80 shadow-[var(--shadow-soft)] backdrop-blur-sm sm:rounded-[2rem]"
      >
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full border-[60px] border-gold/10"
          animate={reduceMotion ? undefined : { rotate: [0, 18, 0], scale: [1, 1.05, 1] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="relative z-10 mx-auto max-w-4xl px-4 py-9 text-center sm:px-12 sm:py-14">
          <motion.div
            style={reduceMotion ? undefined : { scale: scrollScale, y: scrollY, opacity: scrollOpacity }}
            className="relative mx-auto mb-7 flex justify-center [perspective:1200px] sm:mb-8"
          >
            <motion.div
              onPointerMove={tiltName}
              onPointerLeave={resetTilt}
              style={{ rotateX, rotateY, transformPerspective: 1200, transformStyle: "preserve-3d" }}
              className="relative"
            >
              <motion.div
                animate={reduceMotion || introHidden ? undefined : { y: [0, -5, 0] }}
                transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
              >
                <motion.div
                  initial={introHidden || (!introCompleted && !reduceMotion)
                    ? { opacity: 0, scale: 0.05, z: -1100, rotateZ: -5, filter: "blur(20px)" }
                    : { opacity: 1, scale: 1, z: 0, rotateZ: 0, filter: "blur(0px)" }}
                  animate={introHidden
                    ? { opacity: 0, scale: 0.05 }
                    : { opacity: 1, scale: 1, z: 0, rotateZ: 0, filter: "blur(0px)" }}
                  transition={introCompleted || reduceMotion
                    ? { duration: reduceMotion ? 0 : 0.3 }
                    : { duration: 2.15, ease: elegantEase }}
                  style={{ transformPerspective: 1200, transformStyle: "preserve-3d" }}
                  className="relative z-10"
                >
                  {!introHidden && !introCompleted && !reduceMotion && (
                    <motion.span
                      aria-hidden="true"
                      initial={{ opacity: 0, scale: 0.05, x: -100 }}
                      animate={{ opacity: [0, 0.5, 0], scale: [0.05, 1.5, 2], x: [-100, 0, 110] }}
                      transition={{ duration: 2.1, ease: elegantEase }}
                      className="absolute left-1/2 top-1/2 -z-10 h-20 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/25 blur-3xl sm:w-80"
                    />
                  )}
                  <AfinLogo className="text-[4rem] sm:text-[5.5rem] lg:text-[7rem]" />
                  {!introHidden && !reduceMotion && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden"
                      style={{
                        WebkitMaskImage: `url("${logoMaskUrl}")`,
                        maskImage: `url("${logoMaskUrl}")`,
                        WebkitMaskSize: "100% 100%",
                        maskSize: "100% 100%",
                        WebkitMaskRepeat: "no-repeat",
                        maskRepeat: "no-repeat",
                      }}
                    >
                      <motion.span
                        initial={{ opacity: 0, x: "-180%" }}
                        animate={{ opacity: [0, 0.9, 0], x: "420%" }}
                        transition={{ duration: 1.6, delay: introCompleted ? 0.4 : 2.2, repeat: Infinity, repeatDelay: 4.2, ease: "easeInOut" }}
                        className="absolute inset-y-0 left-0 block w-1/4 -skew-x-12 bg-gradient-to-r from-transparent via-brand-sky to-transparent"
                      />
                    </span>
                  )}
                </motion.div>
              </motion.div>
            </motion.div>
          </motion.div>

          <motion.div {...cascade(copyDelay(1.15))} className="relative mx-auto mb-5 max-w-lg overflow-hidden">
            <p className="text-gradient-gold text-xs uppercase leading-relaxed tracking-[0.14em] sm:text-sm">
              Detrás de cada conexión hay una entrevista real
            </p>
            {!reduceMotion && (
              <motion.span
                aria-hidden="true"
                animate={{ opacity: [0, 0.45, 0], x: ["-120%", "420%"] }}
                transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 3.5, ease: "easeInOut" }}
                className="absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-gold/40 to-transparent"
              />
            )}
          </motion.div>
          <motion.h1
            {...cascade(copyDelay(1.3))}
            className="font-display text-[1.75rem] leading-[1.25] tracking-tight text-primary sm:text-5xl lg:text-[3.25rem]"
          >
            Te escuchamos, te conocemos
            <span className="mt-3 block text-warm">y encontramos a tu pareja perfecta</span>
          </motion.h1>
          <motion.p {...cascade(copyDelay(1.45))} className="mt-6 text-base leading-relaxed text-muted-foreground sm:text-lg">
            A través de entrevistas personales.<br />
            Porque lo importante no se mide en algoritmos.
          </motion.p>
          <motion.div {...cascade(copyDelay(1.6))} className="mt-8 border-t border-primary/10 pt-7">
            <div className="grid gap-10 md:grid-cols-2 md:gap-0">
              <div className="flex flex-col items-center md:pr-8">
                <p className="mx-auto flex max-w-lg items-center justify-center text-lg leading-relaxed text-primary sm:text-xl md:min-h-24">
                  ¿Quieres saber cuál es tu DISC y cómo eres en pareja?
                </p>
                <Magnetic className="mt-5 w-full lg:w-80">
                  <Button
                    onClick={startQuiz}
                    className="group relative h-auto min-h-16 w-full gap-4 overflow-hidden rounded-full bg-primary px-8 py-5 text-xl text-primary-foreground shadow-[0_8px_24px_hsl(var(--primary)/0.2)] transition-colors duration-300 hover:bg-wine-light lg:w-80 sm:px-9 sm:text-2xl"
                  >
                    <motion.span
                      animate={reduceMotion ? undefined : { rotate: [0, 10, -8, 0], scale: [1, 1.12, 1] }}
                      transition={{ duration: 2.8, repeat: Infinity, repeatDelay: 2.5 }}
                    >
                      <Sparkles className="h-6 w-6 shrink-0" aria-hidden="true" />
                    </motion.span>
                    Pulsa aquí
                    <ArrowRight className="h-6 w-6 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </Button>
                  <HeartExplosion burst={burst} />
                </Magnetic>
                <p className="mt-3 text-sm text-muted-foreground">
                  <AnimatedNumber value={9} /> preguntas · <AnimatedNumber value={2} /> minutos · Descubre tu estilo de querer
                </p>
              </div>
              <div className="flex flex-col items-center md:border-l md:border-primary/10 md:pl-8">
                <p className="mx-auto flex max-w-lg items-center justify-center text-lg leading-relaxed text-primary sm:text-xl md:min-h-24">
                  ¿Te atreves a adivinar lo que piensan ellos y ellas?
                </p>
                <Button
                  onClick={() => document.querySelector("#juega")?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" })}
                  className="mt-5 h-auto min-h-16 w-full rounded-full bg-brand-sand px-8 py-5 text-xl text-brand-navy transition-colors hover:bg-brand-sand/85 lg:w-80 sm:px-9 sm:text-2xl"
                >
                  Juega a Lee la mente
                </Button>
                <p className="mt-3 text-sm text-muted-foreground">
                  Una pregunta a la semana · Ellas contra ellos
                </p>
              </div>
            </div>
            <p className="mx-auto mt-5 max-w-lg text-xs leading-relaxed text-muted-foreground">
              DISC es una metodología usada en RRHH y en Psicología que revela cómo te relacionas, comunicas y conectas con los demás para potenciar tus relaciones personales.
            </p>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
};

export default HeroSection;
