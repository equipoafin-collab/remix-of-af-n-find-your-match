import { describe, expect, it } from "vitest";
import { historialDisc, pasoSiguiente } from "../flujoCuestionario";

const test = (id: string, created_at: string, primary_style: string, secondary_style = "C") => ({ id, created_at, primary_style, secondary_style });
const respuestas = { 0: "S", 1: "S", 2: "I", 3: "S" } as const; // principal S, secundario I

describe("historialDisc", () => {
  it("mezcla tests y cuestionario, del más reciente al más antiguo", () => {
    const { resultados } = historialDisc(
      [test("viejo", "2026-10-01T10:00:00+00:00", "S"), test("nuevo", "2026-12-01T10:00:00.123+00:00", "S")],
      { fecha: "2026-11-01T10:00:00+00:00", respuestas },
    );
    expect(resultados.map((r) => r.id)).toEqual(["nuevo", "cuestionario", "viejo"]);
    expect(resultados[1]).toMatchObject({ origen: "cuestionario", principal: "S", secundario: "I" });
  });

  it("avisa solo si cambia el estilo principal, no el secundario", () => {
    const cuestionario = { fecha: "2026-11-01T10:00:00+00:00", respuestas };
    expect(historialDisc([test("t", "2026-10-01T10:00:00+00:00", "S", "D")], cuestionario).distintos).toBe(false);
    expect(historialDisc([test("t", "2026-10-01T10:00:00+00:00", "D", "S")], cuestionario).distintos).toBe(true);
  });

  it("sin preguntas DISC en el cuestionario solo salen los tests; sin nada, lista vacía y sin aviso", () => {
    const fecha = "2026-11-01T10:00:00+00:00";
    expect(historialDisc([test("t", fecha, "D")], { fecha, respuestas: null }).resultados.map((r) => r.id)).toEqual(["t"]);
    expect(historialDisc([], { fecha, respuestas: {} })).toEqual({ resultados: [], distintos: false });
  });
});

describe("pasoSiguiente", () => {
  it("con el DISC hecho se salta los pasos 7 y 8 en los dos sentidos", () => {
    expect(pasoSiguiente(6, 1, true, 10)).toBe(9);
    expect(pasoSiguiente(9, -1, true, 10)).toBe(6);
  });

  it("sin el DISC hecho va paso a paso", () => {
    expect([6, 7, 8].map((p) => pasoSiguiente(p, 1, false, 10))).toEqual([7, 8, 9]);
    expect([9, 8, 7].map((p) => pasoSiguiente(p, -1, false, 10))).toEqual([8, 7, 6]);
  });

  it("no se sale del cuestionario", () => {
    expect(pasoSiguiente(0, -1, true, 10)).toBe(0);
    expect(pasoSiguiente(10, 1, true, 10)).toBe(10);
  });
});
