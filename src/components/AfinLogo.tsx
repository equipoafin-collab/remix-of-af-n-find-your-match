import { motion, useReducedMotion } from "framer-motion";
import logoSvg from "@/assets/afin-logo-3b.svg?raw";

type AfinLogoProps = {
  className?: string;
  symbolClassName?: string;
  wordClassName?: string;
  animatedWord?: boolean;
  letterDelay?: number;
};

const ease = [0.16, 1, 0.3, 1] as const;

const AfinLogo = ({
  className = "",
  symbolClassName = "",
  wordClassName = "",
  animatedWord = false,
  letterDelay = 0,
}: AfinLogoProps) => {
  const reduceMotion = useReducedMotion();
  const animateLetters = animatedWord && !reduceMotion;
  const symbolClasses = `afin-logo-symbol block h-[0.82em] w-[0.9em] shrink-0 text-brand-navy ${symbolClassName}`;

  return (
    <span
      role="img"
      aria-label="Afín"
      className={`afin-wordmark inline-flex items-end justify-center gap-0 text-primary transition-opacity duration-200 ${className}`}
    >
      {animateLetters ? (
        <motion.span
          aria-hidden="true"
          className={symbolClasses}
          dangerouslySetInnerHTML={{ __html: logoSvg }}
          initial={{ opacity: 0, scale: 0.05, z: -900, rotateY: -28, filter: "blur(16px)" }}
          animate={{ opacity: 1, scale: [0.05, 1.07, 1], z: [-900, 25, 0], rotateY: [-28, 3, 0], filter: "blur(0px)" }}
          transition={{ duration: 1.35, delay: letterDelay, times: [0, 0.82, 1], ease }}
          style={{ transformPerspective: 1200 }}
        />
      ) : (
        <span
          aria-hidden="true"
          className={symbolClasses}
          dangerouslySetInnerHTML={{ __html: logoSvg }}
        />
      )}
      <span aria-hidden="true" className={`ml-[0.015em] inline-flex font-display leading-none tracking-tight ${wordClassName}`}>
        {animateLetters ? (
          "fín".split("").map((letter, index) => (
            <motion.span
              key={`${letter}-${index}`}
              initial={{ opacity: 0, scale: 0.05, z: -700, rotateY: 24, filter: "blur(12px)" }}
              animate={{ opacity: 1, scale: [0.05, 1.08, 1], z: [-700, 20, 0], rotateY: [24, -3, 0], filter: "blur(0px)" }}
              transition={{ duration: 1.15, delay: letterDelay + 0.22 + index * 0.11, times: [0, 0.82, 1], ease }}
              style={{ transformPerspective: 1200 }}
              className="inline-block"
            >
              {letter}
            </motion.span>
          ))
        ) : "fín"}
      </span>
    </span>
  );
};

export default AfinLogo;
