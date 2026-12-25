// Los dibujos del informe de afinidad, los mismos en pantalla (SVG) y en el PDF. Trazos de Lucide (licencia ISC), en 24 x 24.
export const ICONOS = {
  baby: "M9 12h.01M15 12h.01M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1",
  viaje: "M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z",
  montana: "M0 0m8 3 4 8 5-5 5 15H2L8 3z",
  cocina: "M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1ZM6 17h12",
  deporte: "M14.4 14.4 9.6 9.6M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829zM0 0m21.5 21.5-1.4-1.4M3.9 3.9 2.5 2.5M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z",
  musica: "M9 18V5l12-2v13M3 18A3 3 0 1 1 9 18A3 3 0 1 1 3 18ZM15 16A3 3 0 1 1 21 16A3 3 0 1 1 15 16Z",
  mascota: "M9 4A2 2 0 1 1 13 4A2 2 0 1 1 9 4ZM16 8A2 2 0 1 1 20 8A2 2 0 1 1 16 8ZM18 16A2 2 0 1 1 22 16A2 2 0 1 1 18 16ZM9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z",
  humor: "M2 12A10 10 0 1 1 22 12A10 10 0 1 1 2 12ZM18 13a6 6 0 0 1-6 5 6 6 0 0 1-6-5h12ZM9 9L9.01 9M15 9L15.01 9",
  lectura: "M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z",
  hogar: "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  gente: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M5 7A4 4 0 1 1 13 7A4 4 0 1 1 5 7ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  ciudad: "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0M9 10A3 3 0 1 1 15 10A3 3 0 1 1 9 10Z",
  corazon: "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",
  idea: "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4",
  tiempo: "M2 12A10 10 0 1 1 22 12A10 10 0 1 1 2 12ZM12 6 12 12 16 14",
  calma: "M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10ZM2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12",
  charla: "M7.9 20A9 9 0 1 0 4 16.1L2 22Z",
  anillo: "M6 3h12l4 6-10 13L2 9ZM11 3 8 9l4 13 4-13-3-6M2 9h20",
  brujula: "M0 0m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265zM2 12A10 10 0 1 1 22 12A10 10 0 1 1 2 12Z",
  sonrisa: "M2 12A10 10 0 1 1 22 12A10 10 0 1 1 2 12ZM8 14s1.5 2 4 2 4-2 4-2M9 9L9.01 9M15 9L15.01 9",
  cafe: "M10 2v2M14 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1M6 2v2",
};
export type Icono = keyof typeof ICONOS;

// De qué habla cada frase; si no se reconoce, el dibujo del apartado. Gana el primero que coincida.
const TEMAS: [RegExp, Icono][] = [
  [/hij[oa]s|niñ[oa]s|padres|madre/i, "baby"], [/viaj/i, "viaje"], [/montaña|naturaleza|aire libre|senderis/i, "montana"], [/cocin|comer|gastronom/i, "cocina"],
  [/deport|gimnasio|correr/i, "deporte"], [/músic|concierto|bail/i, "musica"], [/mascota|perr[oa]|gat[oa]s?\b/i, "mascota"], [/humor|reír|\bris|divert/i, "humor"],
  [/le(er|ctura)|libro|cultura|cine/i, "lectura"], [/hogar|en casa|convivencia/i, "hogar"], [/amig|gente|grupo|social/i, "gente"], [/ciudad|zona|cerca/i, "ciudad"],
  [/casar|matrimonio|estable|compromiso/i, "anillo"], [/tiempo|horario|ritmo|decid/i, "tiempo"], [/calma|tranquil|sereni/i, "calma"], [/habl|comunica|escuch/i, "charla"],
];
export const iconoDe = (texto: string, resto: Icono): Icono => TEMAS.find(([patron]) => patron.test(texto))?.[1] ?? resto;

type Punto = [number, number];

/** Un trazo SVG convertido en líneas de puntos, que es lo que sabe dibujar el PDF. */
export function aPuntos(d: string): Punto[][] {
  const trozos: Punto[][] = [];
  let i = 0, orden = "", antes = "", x = 0, y = 0, x0 = 0, y0 = 0, cx = 0, cy = 0;
  const saltar = () => { while (i < d.length && /[\s,]/.test(d[i])) i++; };
  const num = () => { saltar(); const m = /^-?(\d+\.?\d*|\.\d+)(e-?\d+)?/.exec(d.slice(i)); if (!m) throw new Error(`Trazo no válido en ${i}`); i += m[0].length; return Number(m[0]); };
  const bandera = () => { saltar(); return d[i++] === "1"; };
  const ir = (nx: number, ny: number) => { x = nx; y = ny; trozos[trozos.length - 1].push([x, y]); };
  for (saltar(); i < d.length; saltar()) {
    if (/[a-z]/i.test(d[i])) orden = d[i++];
    const rel = orden === orden.toLowerCase(), bx = rel ? x : 0, by = rel ? y : 0, tipo = orden.toUpperCase();
    if (!/[CS]/.test(antes)) { cx = x; cy = y; }
    if (tipo === "M") { x = bx + num(); y = by + num(); x0 = x; y0 = y; trozos.push([[x, y]]); orden = rel ? "l" : "L"; }
    else if (tipo === "Z") { ir(x0, y0); trozos.push([[x, y]]); }
    else if (tipo === "L") { const nx = bx + num(); ir(nx, by + num()); }
    else if (tipo === "H") ir(bx + num(), y);
    else if (tipo === "V") ir(x, by + num());
    else if (tipo === "C" || tipo === "S") {
      const [ax, ay] = [x, y], p1 = tipo === "C" ? [bx + num(), by + num()] : [2 * x - cx, 2 * y - cy];
      const p2 = [bx + num(), by + num()], fin = [bx + num(), by + num()];
      for (let k = 1; k <= 8; k++) {
        const t = k / 8, u = 1 - t, b = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
        ir(b[0] * ax + b[1] * p1[0] + b[2] * p2[0] + b[3] * fin[0], b[0] * ay + b[1] * p1[1] + b[2] * p2[1] + b[3] * fin[1]);
      }
      [cx, cy] = p2;
    } else if (tipo === "Q") {
      const [ax, ay] = [x, y], qx = bx + num(), qy = by + num(), fx = bx + num(), fy = by + num();
      for (let k = 1; k <= 8; k++) { const t = k / 8, u = 1 - t; ir(u * u * ax + 2 * u * t * qx + t * t * fx, u * u * ay + 2 * u * t * qy + t * t * fy); }
    } else if (tipo === "A") {
      // Arco por centro (apéndice B.2.4 de SVG). Los iconos no llevan elipses giradas.
      let rx = num(), ry = num(); num();
      const grande = bandera(), horario = bandera(), fx = bx + num(), fy = by + num();
      const [mx, my] = [(x - fx) / 2, (y - fy) / 2], escala = Math.sqrt((mx / rx) ** 2 + (my / ry) ** 2);
      if (escala > 1) { rx *= escala; ry *= escala; }
      const den = (rx * my) ** 2 + (ry * mx) ** 2, k = (grande === horario ? -1 : 1) * Math.sqrt(Math.max(0, ((rx * ry) ** 2 - den) / (den || 1)));
      const [ux, uy] = [(k * rx * my) / ry, (-k * ry * mx) / rx], ox = ux + (x + fx) / 2, oy = uy + (y + fy) / 2;
      const desde = Math.atan2((my - uy) / ry, (mx - ux) / rx);
      let giro = Math.atan2((-my - uy) / ry, (-mx - ux) / rx) - desde;
      if (horario && giro < 0) giro += 2 * Math.PI;
      if (!horario && giro > 0) giro -= 2 * Math.PI;
      const pasos = Math.max(2, Math.ceil(Math.abs(giro) / 0.3));
      for (let n = 1; n <= pasos; n++) ir(n === pasos ? fx : ox + rx * Math.cos(desde + (giro * n) / pasos), n === pasos ? fy : oy + ry * Math.sin(desde + (giro * n) / pasos));
    } else throw new Error(`Orden ${orden} no prevista`);
    antes = tipo;
  }
  return trozos.filter((t) => t.length > 1);
}
