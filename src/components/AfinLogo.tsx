import { motion } from "framer-motion";
import logoSvg from "@/assets/afin-logo-3b.svg?raw";

type AfinLogoProps = {
  className?: string;
  symbolClassName?: string;
  wordClassName?: string;
  animatedWord?: boolean;
  letterDelay?: number;
};

const AfinLogo = ({
  className = "",
  symbolClassName = "",
  wordClassName = "",
  animatedWord = false,
  letterDelay = 0,
}: AfinLogoProps) => (
  <span className={`inline-flex items-center gap-[0.22em] text-primary transition-opacity duration-200 ${className}`}>
    <span
      aria-hidden="true"
      className={`afin-logo-symbol block h-[1.25em] w-[1.25em] shrink-0 text-brand-navy ${symbolClassName}`}
      dangerouslySetInnerHTML={{ __html: logoSvg }}
    />
    <span className={`font-display leading-none tracking-tight ${wordClassName}`} aria-label="Afín">
      {animatedWord ? (
        <span className="inline-flex" aria-hidden="true">
          {"Afín".split("").map((letter, index) => (
            <motion.span
              key={`${letter}-${index}`}
              initial={{ opacity: 0, y: 10, filter: "blur(5px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.4, delay: letterDelay + index * 0.09, ease: [0.16, 1, 0.3, 1] }}
              className="inline-block"
            >
              {letter}
            </motion.span>
          ))}
        </span>
      ) : "Afín"}
    </span>
  </span>
);

export default AfinLogo;
