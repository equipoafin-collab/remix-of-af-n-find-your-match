import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

const elegantEase: [number, number, number, number] = [0.16, 1, 0.3, 1];

type ScrollRevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

const ScrollReveal = ({ children, className = "", delay = 0 }: ScrollRevealProps) => {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.75, delay, ease: elegantEase }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export default ScrollReveal;
