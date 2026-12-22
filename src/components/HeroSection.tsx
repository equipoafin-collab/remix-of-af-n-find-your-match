import { useRef, type PointerEvent } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { useNavigate } from "react-router-dom";
import AfinLogo from "@/components/AfinLogo";
import logoMaskUrl from "@/assets/afin-logo-manuscrito.svg";
import { Frase, Rotulador, Titular, VerMas } from "@/components/Seccion";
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

  const copyDelay = (delay: number) => introCompleted ? delay * 0.12 : delay;

  return (
    <section ref={sectionRef} className="afin-seccion afin-tono-noche relative min-h-[100svh] overflow-hidden">
      <div className="relative z-10 mx-auto w-full max-w-5xl text-center">
          <motion.div
            style={reduceMotion ? undefined : { scale: scrollScale, y: scrollY, opacity: scrollOpacity }}
            className="relative mx-auto mb-6 flex justify-center [perspective:1200px]"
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
                      className="absolute left-1/2 top-1/2 -z-10 h-20 w-52 -translate-x-1/2 -translate-y-1/2 hidden rounded-full bg-gold/25 blur-3xl sm:w-80"
                    />
                  )}
                  <AfinLogo className="text-[4rem] sm:text-[5rem]" />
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

          <motion.div {...cascade(copyDelay(1.2))}>
            <Titular nivel="h1">Te escuchamos y encontramos a tu <Rotulador>pareja perfecta</Rotulador></Titular>
          </motion.div>
          <motion.div {...cascade(copyDelay(1.4))}>
            <Frase className="text-muted-foreground">A través de entrevistas personales. Porque lo importante no se mide en algoritmos.</Frase>
            <button onClick={() => navigate("/quiz")} className="afin-postit afin-postit-naranja afin-postit-1 mt-9 inline-flex min-h-20 w-56 items-center justify-center px-6 pb-3 pt-5 text-3xl">
              Comenzar
            </button>
            <div>
              <VerMas className="mt-4 text-muted-foreground">
                <p>Te escuchamos, te conocemos y encontramos a tu pareja perfecta. Detrás de cada conexión hay una entrevista real.</p>
              </VerMas>
            </div>
          </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
