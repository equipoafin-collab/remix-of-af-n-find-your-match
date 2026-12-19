import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { useFinePointer } from "@/hooks/use-fine-pointer";

const PublicExperience = () => {
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  const finePointer = useFinePointer();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.001 });
  const rawX = useMotionValue(-400);
  const rawY = useMotionValue(-400);
  const cursorX = useSpring(rawX, { stiffness: 180, damping: 24, mass: 0.35 });
  const cursorY = useSpring(rawY, { stiffness: 180, damping: 24, mass: 0.35 });
  const isPublic = !pathname.startsWith("/admin") && !pathname.startsWith("/mi-area");

  useEffect(() => {
    if (!finePointer || reduceMotion || !isPublic) return;
    const move = (event: PointerEvent) => {
      rawX.set(event.clientX);
      rawY.set(event.clientY);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [finePointer, isPublic, rawX, rawY, reduceMotion]);

  if (!isPublic) return null;

  return (
    <>
      <motion.div
        aria-hidden="true"
        style={{ scaleX: reduceMotion ? scrollYProgress : progress }}
        className="fixed inset-x-0 top-0 z-[90] h-[3px] origin-left bg-gold"
      />
      {finePointer && !reduceMotion && (
        <motion.div
          aria-hidden="true"
          style={{ x: cursorX, y: cursorY }}
          className="afin-cursor-glow pointer-events-none fixed left-0 top-0 z-30 -ml-36 -mt-36 h-72 w-72 rounded-full opacity-45 mix-blend-screen"
        />
      )}
    </>
  );
};

export default PublicExperience;
