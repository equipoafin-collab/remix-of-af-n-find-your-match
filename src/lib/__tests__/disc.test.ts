import { describe, expect, it } from "vitest";
import { calculateDisc } from "@/components/DiscSurvey";
import { DISC_META, conFicha, porcentajesEnteros, resumenDisc } from "../disc";

describe("resumenDisc", () => {
  it("principal y secundario por puntuación, con porcentajes enteros que suman 100", () => {
    const r = resumenDisc({ D: 1, I: 4, S: 2, C: 1 });
    expect(r.primary).toBe("I");
    expect(r.secondary).toBe("S");
    expect(r.percents).toEqual({ D: 13, I: 50, S: 25, C: 12 });
  });

  it("los porcentajes son siempre enteros y suman exactamente 100, con cualquier reparto de 9 respuestas", () => {
    for (let d = 0; d <= 9; d++) for (let i = 0; i <= 9 - d; i++) for (let s = 0; s <= 9 - d - i; s++) {
      const p = porcentajesEnteros({ D: d, I: i, S: s, C: 9 - d - i - s });
      expect(Object.values(p).every(Number.isInteger)).toBe(true);
      expect(p.D + p.I + p.S + p.C).toBe(100);
    }
    expect(porcentajesEnteros({ D: 4, I: 3, S: 1, C: 1 })).toEqual({ D: 45, I: 33, S: 11, C: 11 });
    expect(porcentajesEnteros({ D: 3, I: 3, S: 3, C: 0 })).toEqual({ D: 34, I: 33, S: 33, C: 0 });
  });

  it("da los mismos números a partir de porcentajes con decimales (tests ya guardados)", () => {
    expect(porcentajesEnteros({ D: 44.444, I: 33.333, S: 11.111, C: 11.111 })).toEqual({ D: 45, I: 33, S: 11, C: 11 });
  });

  it("los empates van en el orden D, I, S, C, igual que calculateDisc", () => {
    const respuestas = { 0: "S", 1: "C", 2: "S", 3: "C" } as const;
    const { perfil, scores } = calculateDisc(respuestas);
    const r = resumenDisc(scores);
    expect(r.primary).toBe(perfil);
    expect([r.primary, r.secondary]).toEqual(["S", "C"]);
  });

  it("sin respuestas: D e I al 0 %, sin dividir entre cero", () => {
    expect(resumenDisc(null)).toEqual({ primary: "D", secondary: "I", percents: { D: 0, I: 0, S: 0, C: 0 } });
    expect(resumenDisc({ D: 0, I: 0, S: 0, C: 0 }).percents).toEqual({ D: 0, I: 0, S: 0, C: 0 });
  });

  it("hay textos de los cuatro tipos", () => {
    expect(Object.keys(DISC_META).sort()).toEqual(["C", "D", "I", "S"]);
    expect(DISC_META.I.title).toBe("Influyente");
  });

  it("cada tipo explica cómo quiere, con el verbo querer", () => {
    (["D", "I", "S", "C"] as const).forEach((t) => {
      expect(DISC_META[t].querer).toMatch(/quieres/i);
    });
    const textos = Object.values(DISC_META).flatMap((m) => [
      m.description, m.enPareja, m.querer, m.conflicto, ...m.fortalezas, ...m.mejoras, ...m.necesidades,
    ]);
    expect(textos.some((s) => /\bamar\b|\bamor\b|\bama\b|\bamando\b|\bamado\b/i.test(s))).toBe(false);
  });
});

describe("conFicha", () => {
  it("un test repetido lleva a la ficha enlazada al último; sin ficha, null", () => {
    const tests = [
      { email: "Ana@Ej.com ", perfiles: [{ id: "f-ana" }] },
      { email: "ana@ej.com", perfiles: [] },
      { email: "dani@ej.com", perfiles: [] },
    ];
    expect(conFicha(tests).map((t) => t.ficha)).toEqual(["f-ana", "f-ana", null]);
  });
});
