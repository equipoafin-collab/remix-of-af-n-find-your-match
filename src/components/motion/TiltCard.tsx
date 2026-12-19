import type { PointerEvent, ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useFinePointer } from "@/hooks/use-fine-pointer";

type TiltCardProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

const TiltCard = ({ children, className = "", delay = 0 }: TiltCardProps) => {
  const reduceMotion = useReducedMotion();
  const finePointer = useFinePointer();
  const rotateX = useSpring(useMotionValue(0), { stiffness: 260, damping: 24 });
  const rotateY = useSpring(useMotionValue(0), { stiffness: 260, damping: 24 });
  const glowX = useMotionValue(0);
  const glowY = useMotionValue(0);
  const active = finePointer && !reduceMotion;

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!active) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    rotateY.set((px - 0.5) * 7);
    rotateX.set((0.5 - py) * 7);
    glowX.set(event.clientX - rect.left - 130);
    glowY.set(event.clientY - rect.top - 130);
  };

  const reset = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <motion.div
      onPointerMove={move}
      onPointerLeave={reset}
      initial={reduceMotion ? false : { opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: reduceMotion ? 0 : 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
      whileHover={reduceMotion ? undefined : { y: -6 }}
      whileTap={reduceMotion ? undefined : { scale: 0.985 }}
      style={{ rotateX, rotateY, transformPerspective: 900, transformStyle: "preserve-3d" }}
      className={`group relative overflow-hidden ${className}`}
    >
      <motion.div
        aria-hidden="true"
        style={{ x: glowX, y: glowY }}
        className="afin-card-glare pointer-events-none absolute left-0 top-0 z-0 h-64 w-64 rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
};

export default TiltCard;
