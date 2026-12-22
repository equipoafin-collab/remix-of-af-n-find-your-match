import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import AfinLogo from "@/components/AfinLogo";

const slowApproach: [number, number, number, number] = [0.33, 0, 0.1, 1];
const softLanding: [number, number, number, number] = [0.4, 0, 0.2, 1];
const APPROACH_SECONDS = 2.6;
const FLY_SECONDS = 0.8;
const TOTAL_SECONDS = 3.5;

type AfinIntroProps = {
  onFinish: () => void;
};

type Flight = { x: number; y: number; scale: number };

const AfinIntro = ({ onFinish }: AfinIntroProps) => {
  const anchorRef = useRef<HTMLDivElement>(null);
  const finishedRef = useRef(false);
  const [flight, setFlight] = useState<Flight | null>(null);
  const reduceMotion = useReducedMotion();

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish();
  }, [onFinish]);

  useEffect(() => {
    if (reduceMotion) {
      finish();
      return;
    }
    // Red de seguridad: la presentación nunca tapa la web más de lo previsto.
    const safetyTimer = window.setTimeout(finish, TOTAL_SECONDS * 1000 + 300);
    return () => window.clearTimeout(safetyTimer);
  }, [finish, reduceMotion]);

  const flyToHeader = () => {
    const anchor = anchorRef.current?.getBoundingClientRect();
    const target = document.querySelector("[data-afin-intro-target]")?.getBoundingClientRect();
    if (!anchor || !target) {
      finish();
      return;
    }
    setFlight({
      x: target.left + target.width / 2 - (anchor.left + anchor.width / 2),
      y: target.top + target.height / 2 - (anchor.top + anchor.height / 2),
      scale: Math.min(target.width / anchor.width, target.height / anchor.height),
    });
  };

  if (reduceMotion) return null;

  return (
    <motion.div
      role="dialog"
      aria-label="Presentación de Afín"
      aria-modal="true"
      onClick={finish}
      initial={{ opacity: 1 }}
      animate={{ opacity: flight ? 0 : 1 }}
      transition={{ duration: FLY_SECONDS, ease: "easeInOut" }}
      className="fixed inset-0 z-[100] cursor-pointer overflow-hidden bg-brand-navy"
    >
      <button
        type="button"
        autoFocus
        onClick={finish}
        className="absolute right-4 top-4 z-20 rounded-full border border-brand-cream/35 px-5 py-2.5 text-sm text-brand-cream transition-colors hover:bg-brand-cream/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cream sm:right-6 sm:top-6"
      >
        Saltar
      </button>

      <div ref={anchorRef} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 [perspective:1200px]">
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: [0, 0.55, 0], scale: [0.4, 1.15, 1.35] }}
          transition={{ duration: TOTAL_SECONDS - 0.3, times: [0, 0.72, 1], ease: "easeInOut" }}
          className="absolute left-1/2 top-1/2 -ml-36 -mt-20 h-40 w-72 hidden rounded-full bg-brand-sky/20 blur-3xl sm:-ml-60 sm:-mt-28 sm:h-56 sm:w-[30rem]"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.05, x: 0, y: 0, z: -1100, filter: "blur(20px)" }}
          animate={flight
            ? { opacity: 1, z: 0, filter: "blur(0px)", ...flight }
            : { opacity: 1, scale: 1, x: 0, y: 0, z: 0, filter: "blur(0px)" }}
          transition={flight
            ? { duration: FLY_SECONDS, ease: softLanding }
            : { duration: APPROACH_SECONDS, ease: slowApproach }}
          onAnimationComplete={flight ? finish : flyToHeader}
          style={{ transformPerspective: 1200, transformStyle: "preserve-3d" }}
          className="relative"
        >
          <AfinLogo className="text-[5.5rem] text-brand-cream sm:text-[8rem]" />
        </motion.div>
      </div>
    </motion.div>
  );
};

export default AfinIntro;
