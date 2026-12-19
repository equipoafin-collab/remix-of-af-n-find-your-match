import { useEffect, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useIsMobile } from "@/hooks/use-mobile";

const points = [
  [8, 20], [18, 72], [25, 36], [34, 84], [40, 14], [48, 57],
  [55, 29], [62, 76], [69, 10], [73, 46], [82, 67], [91, 25],
  [13, 49], [31, 59], [52, 89], [64, 54], [86, 89], [94, 55],
] as const;

const links = [[0, 2], [0, 12], [1, 2], [1, 3], [2, 4], [2, 13], [3, 13], [4, 6], [5, 7], [5, 13], [5, 15], [6, 8], [6, 9], [7, 10], [7, 14], [8, 9], [9, 11], [9, 15], [10, 16], [10, 17], [11, 17], [12, 13], [14, 15], [15, 17]];

type ParticleProps = {
  index: number;
  x: number;
  y: number;
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
  still: boolean;
};

const Particle = ({ index, x, y, pointerX, pointerY, still }: ParticleProps) => {
  const depth = 5 + (index % 4) * 4;
  const reactX = useTransform(pointerX, (value) => value * depth);
  const reactY = useTransform(pointerY, (value) => value * depth);

  return (
    <motion.span
      className="absolute"
      style={{ left: `${x}%`, top: `${y}%` }}
      animate={still ? undefined : { x: [0, index % 2 ? 9 : -9, 0], y: [0, index % 3 ? -7 : 7, 0] }}
      transition={{ duration: 7 + (index % 5), repeat: Infinity, ease: "easeInOut" }}
    >
      <motion.span
        style={still ? undefined : { x: reactX, y: reactY }}
        className="block h-1.5 w-1.5 rounded-full bg-gold shadow-[0_0_14px_hsl(var(--gold)/0.65)] sm:h-2 sm:w-2"
      />
    </motion.span>
  );
};

const ConnectionField = () => {
  const ref = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const reduceMotion = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const pointerX = useSpring(rawX, { stiffness: 90, damping: 22 });
  const pointerY = useSpring(rawY, { stiffness: 90, damping: 22 });
  const visiblePoints = isMobile ? points.slice(0, 9) : points;
  const visibleLinks = links.filter(([a, b]) => a < visiblePoints.length && b < visiblePoints.length);
  const still = Boolean(reduceMotion);

  useEffect(() => {
    if (reduceMotion) return;
    const move = (event: globalThis.PointerEvent) => {
      const rect = ref.current?.getBoundingClientRect();
      if (!rect) return;
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
        rawX.set(0);
        rawY.set(0);
        return;
      }
      rawX.set(((event.clientX - rect.left) / rect.width - 0.5) * 2);
      rawY.set(((event.clientY - rect.top) / rect.height - 0.5) * 2);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [rawX, rawY, reduceMotion]);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {visibleLinks.map(([from, to], index) => {
        const a = visiblePoints[from];
        const b = visiblePoints[to];
        const distance = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) * (180 / Math.PI);
        return (
          <motion.span
            key={`${from}-${to}`}
            className="absolute left-0 top-0 block h-px origin-left bg-gold/20"
            style={{ left: `${a[0]}%`, top: `${a[1]}%`, width: `${distance}%`, rotate: angle }}
            animate={still ? { opacity: 0.14 } : { opacity: [0.07, 0.24, 0.07] }}
            transition={{ duration: 5 + (index % 4), repeat: Infinity, ease: "easeInOut" }}
          />
        );
      })}
      {visiblePoints.map(([x, y], index) => (
        <Particle key={`${x}-${y}`} index={index} x={x} y={y} pointerX={pointerX} pointerY={pointerY} still={still} />
      ))}
    </div>
  );
};

export default ConnectionField;
