import { useCallback, useEffect, useRef } from "react";
import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import AfinLogo from "@/components/AfinLogo";

const elegantEase: [number, number, number, number] = [0.16, 1, 0.3, 1];

type AfinIntroProps = {
  onFinish: () => void;
};

const AfinIntro = ({ onFinish }: AfinIntroProps) => {
  const controls = useAnimationControls();
  const anchorRef = useRef<HTMLDivElement>(null);
  const finishedRef = useRef(false);
  const reduceMotion = useReducedMotion();

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    controls.stop();
    onFinish();
  }, [controls, onFinish]);

  useEffect(() => {
    if (reduceMotion) {
      finish();
      return;
    }

    let active = true;
    const safetyTimer = window.setTimeout(finish, 2480);

    const play = async () => {
      await controls.start(
        { opacity: 1, scale: 1, z: 0, rotateY: 0, filter: "blur(0px)" },
        { duration: 1.55, ease: elegantEase },
      );
      if (!active) return;
      await controls.start({ scale: [1, 1.045, 1] }, { duration: 0.25, ease: elegantEase });
      if (!active) return;

      const anchor = anchorRef.current?.getBoundingClientRect();
      const target = document.querySelector("[data-afin-intro-target]")?.getBoundingClientRect();
      if (!anchor || !target) {
        finish();
        return;
      }

      const x = target.left + target.width / 2 - (anchor.left + anchor.width / 2);
      const y = target.top + target.height / 2 - (anchor.top + anchor.height / 2);
      const scale = Math.min(target.width / anchor.width, target.height / anchor.height);
      await controls.start({ x, y, scale }, { duration: 0.5, ease: elegantEase });
      if (active) finish();
    };

    void play();
    return () => {
      active = false;
      window.clearTimeout(safetyTimer);
      controls.stop();
    };
  }, [controls, finish, reduceMotion]);

  if (reduceMotion) return null;

  return (
    <motion.div
      role="dialog"
      aria-label="Presentación de Afín"
      aria-modal="true"
      onClick={finish}
      initial={{ opacity: 1 }}
      animate={{ opacity: [1, 1, 0] }}
      transition={{ duration: 2.45, times: [0, 0.91, 1], ease: "linear" }}
      className="fixed inset-0 z-[100] cursor-pointer overflow-hidden bg-brand-navy"
    >
      <button
        type="button"
        autoFocus
        onClick={finish}
        className="absolute right-4 top-4 z-20 rounded-full border border-brand-cream/35 px-4 py-2 text-sm text-brand-cream transition-colors hover:bg-brand-cream/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cream sm:right-6 sm:top-6"
      >
        Saltar
      </button>

      <div ref={anchorRef} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 [perspective:1200px]">
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.05, x: -90 }}
          animate={{ opacity: [0, 0.5, 0], scale: [0.05, 1.5, 1.9], x: [-90, 0, 90] }}
          transition={{ duration: 1.8, ease: elegantEase }}
          className="absolute left-1/2 top-1/2 h-24 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/25 blur-3xl sm:w-80"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.05, z: -1100, rotateY: -24, filter: "blur(20px)" }}
          animate={controls}
          style={{ transformPerspective: 1200, transformStyle: "preserve-3d" }}
          className="afin-brand-glow relative"
        >
          <AfinLogo
            animatedWord
            letterDelay={0.12}
            className="whitespace-nowrap text-6xl text-brand-cream sm:text-7xl"
          />
          <motion.span
            aria-hidden="true"
            initial={{ opacity: 0, x: "-180%" }}
            animate={{ opacity: [0, 0.65, 0], x: "280%" }}
            transition={{ duration: 0.65, delay: 1.45, ease: "easeInOut" }}
            className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-gold/70 to-transparent"
          />
        </motion.div>
      </div>
    </motion.div>
  );
};

export default AfinIntro;
