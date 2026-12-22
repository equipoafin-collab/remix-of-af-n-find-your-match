// Trazo de pincel hecho con geometría: cada línea de un dibujo se convierte en una mancha de grosor variable
// (entra gruesa, tiembla un poco y sale afinándose), como el logo manuscrito de Afín. Devuelve polígonos, para que
// la web (SVG) y el PDF pinten exactamente los mismos dibujos.

export type Punto = [number, number];
/** Una línea del dibujo: por dónde pasa, su grosor relativo y si es un detalle (en rojo). Un solo punto es un topo. */
export interface Trazo { p: Punto[]; g?: number; detalle?: boolean }
export interface Dibujo { w: number; h: number; grosor: number; trazos: Trazo[] }
export interface Mancha { puntos: Punto[]; detalle: boolean }

/** Ruido repetible: el mismo dibujo sale siempre igual. */
const ruido = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Curva suave (Catmull-Rom) que pasa por todos los puntos. */
export function curva(p: Punto[], pasos = 10): Punto[] {
  if (p.length < 3) return p.slice();
  const res: Punto[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let j = 0; j < pasos; j++) {
      const t = j / pasos, t2 = t * t, t3 = t2 * t;
      res.push([
        0.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * t3),
        0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t3),
      ]);
    }
  }
  res.push(p[p.length - 1]);
  return res;
}

/** Contorno de una pincelada que sigue la línea dada. */
export function pincelada(t: Trazo, grosor: number, semilla = 1): Punto[] {
  const g = grosor * (t.g ?? 1);
  if (t.p.length === 1) {
    const [x, y] = t.p[0];
    return Array.from({ length: 14 }, (_, i): Punto => {
      const a = (i / 14) * Math.PI * 2;
      const r = (g / 2) * (0.9 + 0.2 * ruido(semilla + i));
      return [x + Math.cos(a) * r * 1.08, y + Math.sin(a) * r];
    });
  }
  const c = curva(t.p);
  const largo: number[] = [0];
  for (let i = 1; i < c.length; i++) largo.push(largo[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
  const total = largo[largo.length - 1] || 1;
  const f1 = 5 + ruido(semilla) * 4, f2 = 11 + ruido(semilla + 1) * 6;
  const ancho = (u: number) => {
    const entra = 0.6 + 0.4 * Math.min(1, u / 0.18);
    const sale = u > 0.6 ? 1 - 0.72 * Math.pow((u - 0.6) / 0.4, 1.3) : 1;
    const tiembla = 1 + 0.13 * Math.sin(u * f1 + semilla) + 0.06 * Math.sin(u * f2 + semilla * 2.3);
    return (g / 2) * entra * sale * tiembla;
  };
  const izq: Punto[] = [], der: Punto[] = [];
  for (let i = 0; i < c.length; i++) {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
    const w = ancho(largo[i] / total);
    izq.push([c[i][0] - (dy / n) * w, c[i][1] + (dx / n) * w]);
    der.push([c[i][0] + (dy / n) * w, c[i][1] - (dx / n) * w]);
  }
  // Extremos redondeados.
  const tapa = (centro: Punto, hacia: Punto, r: number, desde: Punto): Punto[] => {
    const dx = centro[0] - hacia[0], dy = centro[1] - hacia[1], n = Math.hypot(dx, dy) || 1;
    const base = Math.atan2(desde[1] - centro[1], desde[0] - centro[0]);
    const giro = (dx / n) * (desde[1] - centro[1]) - (dy / n) * (desde[0] - centro[0]) > 0 ? -1 : 1;
    return [1, 2, 3, 4, 5].map((k): Punto => [centro[0] + Math.cos(base + giro * (k / 6) * Math.PI) * r, centro[1] + Math.sin(base + giro * (k / 6) * Math.PI) * r]);
  };
  const ult = c.length - 1;
  return [
    ...izq,
    ...tapa(c[ult], c[ult - 1], ancho(1), izq[ult]),
    ...der.reverse(),
    ...tapa(c[0], c[1], ancho(0), der[der.length - 1]),
  ];
}

/** Todas las manchas de un dibujo, en sus propias medidas (0…w, 0…h). */
export const manchas = (d: Dibujo): Mancha[] =>
  d.trazos.map((t, i) => ({ puntos: pincelada(t, d.grosor, i * 7.3 + t.p.length), detalle: !!t.detalle }));

/**
 * Brochazo ancho para poner detrás de un texto (300 × 100): bordes irregulares y puntas deshilachadas.
 * Cada semilla da uno distinto, para que no parezcan copiados.
 */
export function brochazo(semilla: number): Punto[] {
  const r = (n: number) => ruido(semilla * 13.7 + n);
  const cae = (r(1) - 0.5) * 16; // ligera inclinación
  const arriba: Punto[] = [], abajo: Punto[] = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const x = 16 + (268 * i) / n;
    const k = i / n;
    arriba.push([x, 13 + cae * (k - 0.5) + (r(10 + i) - 0.5) * 13 + 12 * Math.sin(k * Math.PI) * (r(2) - 0.5)]);
    abajo.push([x, 87 + cae * (k - 0.5) + (r(30 + i) - 0.5) * 13 + 10 * Math.sin(k * Math.PI) * (r(3) - 0.5)]);
  }
  const punta = (x0: number, dir: number, base: number): Punto[] => {
    const pelos = 4 + Math.floor(r(base) * 2);
    const res: Punto[] = [];
    for (let i = 0; i < pelos; i++) {
      const y0 = 14 + (72 * i) / pelos, y1 = 14 + (72 * (i + 1)) / pelos;
      const sale = 4 + r(base + i) * 15;
      res.push([x0 + dir * sale, y0 + (y1 - y0) * 0.3], [x0 + dir * (sale + 1), y0 + (y1 - y0) * 0.62], [x0 - dir * (2 + r(base + 9 + i) * 7), y1 - 1]);
    }
    return res.slice(0, -1);
  };
  const dcha = punta(284, 1, 50);
  const izda = punta(16, -1, 70).map(([x, y]): Punto => [x, 100 - y]);
  return [...curva(arriba, 6), ...dcha, ...curva(abajo.reverse(), 6), ...izda];
}

/** Camino SVG de un polígono. */
export const caminoSvg = (puntos: Punto[]) => `M${puntos.map(([x, y]) => `${+x.toFixed(1)} ${+y.toFixed(1)}`).join("L")}Z`;
