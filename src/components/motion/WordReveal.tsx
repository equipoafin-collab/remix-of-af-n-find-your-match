import { motion, useReducedMotion } from "framer-motion";

const tags = {
  h1: motion.h1,
  h2: motion.h2,
  h3: motion.h3,
  p: motion.p,
};

type WordRevealProps = {
  text: string;
  as?: keyof typeof tags;
  className?: string;
  delay?: number;
  accentPhrase?: string;
  accentClassName?: string;
};

const WordReveal = ({
  text,
  as = "h2",
  className = "",
  delay = 0,
  accentPhrase,
  accentClassName = "",
}: WordRevealProps) => {
  const reduceMotion = useReducedMotion();
  const Component = tags[as];
  const words = text.split(" ");
  const accentWords = accentPhrase?.split(" ") ?? [];
  const accentStart = accentWords.length
    ? words.findIndex((_, start) => accentWords.every((word, offset) => words[start + offset] === word))
    : -1;

  return (
    <Component
      aria-label={text}
      initial={reduceMotion ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: true, amount: 0.4 }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: reduceMotion ? 0 : 0.055, delayChildren: delay } },
      }}
      className={className}
    >
      {words.map((word, index) => {
        const accented = accentStart >= 0 && index >= accentStart && index < accentStart + accentWords.length;
        return (
          <motion.span
            key={`${word}-${index}`}
            aria-hidden="true"
            className={`inline-block ${accented ? accentClassName : ""}`}
            variants={{
              hidden: { opacity: 0, y: 24, rotateX: -35 },
              visible: {
                opacity: 1,
                y: 0,
                rotateX: 0,
                transition: { duration: reduceMotion ? 0 : 0.65, ease: [0.16, 1, 0.3, 1] },
              },
            }}
          >
            {word}{index < words.length - 1 ? "\u00a0" : ""}
          </motion.span>
        );
      })}
    </Component>
  );
};

export default WordReveal;
