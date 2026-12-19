import { motion, useReducedMotion } from "framer-motion";
import { Heart } from "lucide-react";

const hearts = Array.from({ length: 12 }, (_, index) => {
  const angle = (index / 12) * Math.PI * 2;
  const distance = 62 + (index % 3) * 24;
  return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, rotate: index * 31 - 90 };
});

const HeartExplosion = ({ burst }: { burst: number }) => {
  const reduceMotion = useReducedMotion();
  if (!burst || reduceMotion) return null;

  return (
    <span key={burst} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-40">
      {hearts.map((heart, index) => (
        <motion.span
          key={index}
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.2 }}
          animate={{ opacity: [0, 1, 0], x: heart.x, y: heart.y, scale: [0.2, 1, 0.5], rotate: heart.rotate }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="absolute text-gold"
        >
          <Heart className="h-4 w-4" fill="currentColor" />
        </motion.span>
      ))}
    </span>
  );
};

export default HeartExplosion;
