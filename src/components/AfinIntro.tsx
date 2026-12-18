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
    const safetyTimer = window.setTimeout(finish, 2450);

    const play = async () => {
      await controls.start({
        opacity: 1,
        scale: 1,
        z: 0,
        filter: "blur(0px)",
      }, { duration: 1.7, ease: elegantEase });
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

      await controls.start({ x, y, scale }, { duration: 0.65, ease: elegantEase });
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
      transition={{ duration: 2.3, times: [0, 0.72, 1], ease: "linear" }}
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
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: [0, 0.75, 0], scale: [0.5, 1.1, 1.35] }}
          transition={{ duration: 0.6, delay: 1.45, ease: elegantEase }}
          className="absolute left-1/2 top-1/2 h-28 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-cream/25 blur-3xl sm:w-80"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.05, z: -1000, filter: "blur(20px)" }}
          animate={controls}
          style={{ transformPerspective: 1200, transformStyle: "preserve-3d" }}
          className="relative"
        >
          <AfinLogo
            animatedWord
            letterDelay={1.2}
            className="afin-brand-glow whitespace-nowrap text-6xl text-brand-cream sm:text-7xl"
            symbolClassName="h-[1.1em] w-[1.1em]"
          />
        </motion.div>
      </div>
    </motion.div>
  );
};

export default AfinIntro;
