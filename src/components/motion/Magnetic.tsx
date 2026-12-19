import type { PointerEvent, ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useFinePointer } from "@/hooks/use-fine-pointer";

type MagneticProps = {
  children: ReactNode;
  className?: string;
  strength?: number;
};

const Magnetic = ({ children, className = "", strength = 0.16 }: MagneticProps) => {
  const reduceMotion = useReducedMotion();
  const finePointer = useFinePointer();
  const x = useSpring(useMotionValue(0), { stiffness: 240, damping: 18, mass: 0.45 });
  const y = useSpring(useMotionValue(0), { stiffness: 240, damping: 18, mass: 0.45 });
  const active = finePointer && !reduceMotion;

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!active) return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - rect.left - rect.width / 2) * strength);
    y.set((event.clientY - rect.top - rect.height / 2) * strength);
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      onPointerMove={move}
      onPointerLeave={reset}
      style={{ x, y }}
      initial="rest"
      whileHover="hover"
      whileTap={reduceMotion ? undefined : { scale: 0.96 }}
      className={`relative inline-flex ${className}`}
    >
      {children}
      <motion.span
        aria-hidden="true"
        variants={{ rest: { opacity: 0, x: "-180%" }, hover: { opacity: [0, 0.42, 0], x: "180%" } }}
        transition={{ duration: 0.85, ease: "easeInOut" }}
        className="pointer-events-none absolute inset-y-0 left-0 z-20 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-gold/70 to-transparent"
      />
    </motion.div>
  );
};

export default Magnetic;
