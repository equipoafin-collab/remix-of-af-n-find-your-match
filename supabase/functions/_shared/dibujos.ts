// Dibujos de línea de pincel de Afín. Cada uno es una lista de trazos sobre una cuadrícula; pincel.ts los convierte
// en manchas. Los usan la web (componente Dibujo) y el PDF del DISC, así que son los mismos en los dos sitios.
import type { Dibujo, Punto, Trazo } from "./pincel.ts";

const G = Math.PI / 180;
/** Óvalo dibujado a mano: empieza en `desde` (grados) y se pasa un poco de la vuelta completa. */
const ovalo = (cx: number, cy: number, rx: number, ry = rx, desde = -110, vuelta = 385): Punto[] =>
  Array.from({ length: 13 }, (_, i): Punto => {
    const a = (desde + (vuelta * i) / 12) * G;
    const k = 1 + 0.035 * Math.sin(i * 2.1);
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
const t = (p: Punto[], g = 1, detalle = false): Trazo => ({ p, g, detalle });
const rojo = (p: Punto[], g = 1): Trazo => t(p, g, true);
const mover = (trazos: Trazo[], dx: number, dy: number, s = 1, espejo = false): Trazo[] =>
  trazos.map((tr) => ({ ...tr, g: (tr.g ?? 1) * s, p: tr.p.map(([x, y]): Punto => [dx + (espejo ? -x : x) * s, dy + y * s]) }));
const corazonP = (cx: number, cy: number, s: number): Punto[] =>
  ([[0, 30], [-22, 8], [-30, -12], [-22, -27], [-8, -27], [0, -12], [8, -27], [22, -27], [30, -12], [22, 8], [2, 28], [-5, 34]] as Punto[])
    .map(([x, y]): Punto => [cx + x * s, cy + y * s]);

/** Persona de palo: cabeza en (0,0); brazos y piernas se dan como puntos desde el hombro (0,13) y la cadera (0,32). */
const persona = (brazoA: Punto[], brazoB: Punto[], piernaA: Punto[], piernaB: Punto[], inclina = 0): Trazo[] => [
  t(ovalo(0, 0, 6.5, 7)),
  t([[0, 8], [inclina * 0.5, 20], [inclina, 32]], 1.1),
  t([[0.3 * inclina, 13], ...brazoA], 0.9),
  t([[0.3 * inclina, 13], ...brazoB], 0.9),
  t([[inclina, 32], ...piernaA]),
  t([[inclina, 32], ...piernaB]),
];

const taza = (): Trazo[] => [
  t([[-15, 0], [-13, 14], [-7, 23], [7, 23], [13, 14], [15, 0]], 1.1),
  t(ovalo(0, 0, 15, 3.6, 170, 370), 0.8),
  t([[14, 4], [23, 3], [25, 11], [19, 17], [12, 17]], 0.9),
  t([[-21, 28], [-8, 30], [10, 30], [22, 27]], 0.9),
];
const vapor = (x: number): Trazo => rojo([[x, -7], [x - 4, -13], [x + 3, -19], [x - 2, -26], [x + 2, -31]], 0.8);

const busto = (): Trazo[] => [t(ovalo(0, 0, 9, 10)), t([[-19, 40], [-16, 22], [-6, 15], [6, 15], [16, 22], [19, 40]], 1.1)];
const perfil: Punto[] = [[20, 96], [19, 82], [11, 70], [9, 54], [15, 40], [29, 33], [42, 38], [47, 50], [46, 57], [52, 65], [46, 68], [47, 73], [45, 78], [38, 80], [36, 87], [37, 96]];

export const DIBUJOS = {
  /** Corazón de un solo trazo. */
  corazon: { w: 80, h: 80, grosor: 2.1, trazos: [t(corazonP(40, 38, 1.1))] },
  /** Dos tazas de café, con el vapor en rojo. */
  tazas: { w: 110, h: 72, grosor: 1.5, trazos: [...mover(taza(), 28, 36, 1, true), ...mover(taza(), 82, 36), ...mover([vapor(0)], 28, 36), ...mover([vapor(0)], 82, 36, 1, true)] },
  /** Dos personas hablando. */
  hablando: {
    w: 120, h: 96, grosor: 1.5,
    trazos: [
      ...mover(busto(), 30, 54), ...mover(busto(), 90, 54),
      t([[40, 30], [34, 22], [36, 8], [50, 4], [64, 8], [66, 20], [56, 27], [47, 27], [40, 30]], 0.85),
      t([[45, 15]], 1.3), t([[51, 15]], 1.3), t([[57, 15]], 1.3),
      rojo([[80, 34], [86, 26], [84, 13], [72, 9], [62, 14]], 0.85), rojo([[80, 34], [77, 28]], 0.85),
      rojo(corazonP(74, 19, 0.16), 0.7),
    ],
  },
  /** Dos cabezas frente a frente con pensamientos que se cruzan. */
  cabezas: {
    w: 124, h: 100, grosor: 1.5,
    trazos: [
      t(perfil), t(perfil.map(([x, y]): Punto => [124 - x, y])),
      t([[27, 26], [30, 13], [44, 7], [60, 14], [76, 22], [90, 17]], 0.8), t(ovalo(97, 12, 5.5, 5), 0.7),
      rojo([[97, 27], [94, 14], [80, 7], [64, 14], [48, 22], [34, 17]], 0.8), rojo(ovalo(27, 12, 5.5, 5), 0.7),
    ],
  },
  /** Flecha curva hecha a mano. */
  flecha: { w: 100, h: 46, grosor: 1.7, trazos: [rojo([[4, 12], [26, 30], [56, 36], [88, 26]]), rojo([[72, 14], [90, 25], [76, 42]], 0.9)] },
  /** Subrayado a mano. */
  subrayado: { w: 100, h: 12, grosor: 1.8, trazos: [rojo([[2, 7], [24, 4], [52, 7], [78, 4], [98, 6]])] },
  /** Estrella de un solo trazo. */
  estrella: { w: 100, h: 100, grosor: 1.7, trazos: [t([[50, 8], [62, 38], [94, 40], [69, 60], [78, 92], [50, 73], [22, 92], [31, 60], [6, 40], [38, 38], [51, 6]].map(([x, y]): Punto => [x, y])), rojo([[84, 10], [88, 20]], 0.8), rojo([[92, 14], [80, 16]], 0.8)] },
  /** Planta que brota. */
  planta: {
    w: 100, h: 100, grosor: 1.6,
    trazos: [
      t([[50, 92], [48, 70], [52, 48], [50, 26]], 1.1),
      t([[50, 62], [34, 58], [22, 44], [20, 34], [34, 38], [46, 50], [50, 62]], 0.9),
      t([[51, 46], [64, 42], [78, 28], [80, 18], [66, 22], [55, 34], [51, 46]], 0.9),
      rojo(corazonP(50, 15, 0.26), 0.8),
      t([[18, 92], [40, 94], [62, 91], [84, 93]], 0.9),
    ],
  },
  /** Bombilla. */
  bombilla: {
    w: 100, h: 100, grosor: 1.6,
    trazos: [
      t([[40, 70], [36, 58], [26, 46], [26, 30], [38, 18], [56, 16], [70, 26], [74, 42], [66, 56], [60, 70]]),
      t([[39, 76], [50, 78], [61, 75]], 0.9), t([[42, 84], [50, 86], [58, 83]], 0.9),
      rojo([[50, 8], [50, 2]], 0.8), rojo([[82, 18], [88, 12]], 0.8), rojo([[90, 44], [97, 44]], 0.8), rojo([[18, 18], [12, 12]], 0.8), rojo([[10, 44], [3, 44]], 0.8),
    ],
  },
  /** Lupa. */
  lupa: { w: 100, h: 100, grosor: 1.7, trazos: [t(ovalo(42, 40, 28)), t([[62, 62], [76, 76], [90, 92]], 1.5), rojo([[28, 34], [34, 24], [44, 20]], 0.8)] },
  /** Dos bocadillos que chocan. */
  bocadillos: {
    w: 110, h: 90, grosor: 1.5,
    trazos: [
      t([[18, 62], [8, 50], [8, 24], [22, 12], [48, 10], [62, 22], [62, 46], [50, 58], [30, 60], [16, 74], [18, 62]]),
      rojo([[92, 78], [102, 66], [102, 44], [90, 32], [70, 30]], 1), rojo([[48, 70], [58, 78], [80, 78], [94, 88], [92, 78]], 1),
      t([[24, 30], [46, 30]], 0.8), t([[24, 42], [40, 42]], 0.8),
    ],
  },
  /** Casa con un corazón dentro. */
  casa: { w: 100, h: 100, grosor: 1.7, trazos: [t([[8, 50], [30, 30], [50, 12], [72, 31], [92, 50]], 1.1), t([[20, 46], [19, 70], [21, 90], [50, 91], [79, 90], [81, 70], [80, 46]]), rojo(corazonP(50, 64, 0.42), 0.8)] },
  /** Escalera que sube, con una flecha. */
  escalera: {
    w: 100, h: 100, grosor: 1.7,
    trazos: [
      t([[6, 94], [7, 78]]), t([[7, 78], [28, 77]]), t([[28, 77], [29, 60]]), t([[29, 60], [50, 59]]), t([[50, 59], [51, 42]]), t([[51, 42], [72, 41]]),
      rojo([[60, 30], [74, 20], [90, 6]], 1), rojo([[76, 5], [91, 5], [91, 21]], 0.9),
    ],
  },
  /** Dominante: abriendo camino, con la bandera por delante. */
  escenaD: {
    w: 110, h: 100, grosor: 1.4,
    trazos: [
      ...mover(persona([[10, 14], [22, 8]], [[-9, 20], [-14, 28]], [[9, 44], [14, 58]], [[-7, 46], [-16, 58]], 3), 46, 26),
      t([[70, 6], [69, 34], [70, 62]], 1), rojo([[70, 7], [90, 13], [71, 24]], 1),
      t([[4, 96], [30, 88], [60, 86], [84, 78], [106, 62]], 1.1),
      rojo([[92, 44], [102, 38]], 0.8), rojo([[94, 52], [106, 50]], 0.8),
    ],
  },
  /** Influyente: con gente y alegría. */
  escenaI: {
    w: 120, h: 100, grosor: 1.4,
    trazos: [
      ...mover(persona([[8, 8], [14, -6]], [[-8, 8], [-14, -6]], [[5, 46], [7, 60]], [[-5, 46], [-7, 60]]), 60, 30),
      ...mover(persona([[8, 10], [15, 0]], [[-8, 16], [-12, 24]], [[5, 46], [8, 60]], [[-4, 46], [-6, 60]]), 24, 44, 0.8),
      ...mover(persona([[8, 16], [12, 24]], [[-8, 10], [-15, 0]], [[4, 46], [6, 60]], [[-5, 46], [-8, 60]]), 96, 44, 0.8),
      rojo(corazonP(60, 9, 0.18), 0.8),
      rojo([[30, 14], [34, 22]], 0.8), rojo([[36, 14], [28, 20]], 0.8), rojo([[88, 12], [92, 20]], 0.8), rojo([[94, 13], [86, 19]], 0.8),
      rojo([[10, 22]], 1.4), rojo([[110, 24]], 1.4), rojo([[44, 6]], 1.2), rojo([[78, 4]], 1.2),
    ],
  },
  /** Estable: dando abrigo. */
  escenaS: {
    w: 110, h: 100, grosor: 1.4,
    trazos: [
      t([[10, 34], [24, 16], [48, 6], [72, 10], [92, 22], [102, 38]], 1.1),
      t([[10, 34], [26, 30], [40, 35], [56, 30], [72, 35], [88, 31], [102, 38]], 0.8),
      t([[56, 6], [56, 30], [57, 52]], 0.9),
      ...mover(persona([[-6, 10], [-10, 16]], [[8, 20], [10, 28]], [[5, 46], [7, 58]], [[-5, 46], [-7, 58]]), 68, 40),
      ...mover(persona([[8, 18], [10, 26]], [[-8, 18], [-10, 26]], [[5, 46], [7, 58]], [[-5, 46], [-7, 58]]), 42, 52, 0.76),
      rojo(corazonP(53, 62, 0.14), 0.7),
      t([[6, 54], [3, 62]], 0.7), t([[104, 56], [101, 64]], 0.7), t([[14, 72], [11, 80]], 0.7),
    ],
  },
  /** Concienzudo: cuidando los detalles. */
  escenaC: {
    w: 120, h: 100, grosor: 1.4,
    trazos: [
      ...mover(persona([[10, 18], [22, 20]], [[-7, 18], [-9, 28]], [[6, 44], [8, 58]], [[-6, 44], [-9, 58]], 4), 34, 30),
      t(ovalo(72, 46, 13), 1), t([[60, 51], [56, 51]], 1.2),
      t([[84, 90], [85, 70], [84, 56]], 0.9),
      t([[85, 74], [96, 70], [102, 62], [92, 62], [85, 74]], 0.8),
      rojo(corazonP(84, 46, 0.2), 0.8),
      t([[14, 92], [50, 94], [80, 91], [110, 93]], 0.9),
      rojo([[104, 30], [108, 38]], 0.7), rojo([[110, 32], [102, 36]], 0.7),
    ],
  },
} satisfies Record<string, Dibujo>;

export type NombreDibujo = keyof typeof DIBUJOS;
