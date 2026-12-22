import { describe, expect, it } from "vitest";
import { edadCumplida, esMayorDeEdad, etiquetaGenero } from "../perfilDisc";

const hoy = new Date(2026, 11, 22); // 22 de diciembre de 2026

describe("edad mínima del test DISC", () => {
  it("deja continuar a quien cumple 18 hoy o antes", () => {
    expect(esMayorDeEdad("2008-12-22", hoy)).toBe(true);
    expect(esMayorDeEdad("1990-05-01", hoy)).toBe(true);
  });

  it("no deja continuar a menores de 18", () => {
    expect(esMayorDeEdad("2008-12-23", hoy)).toBe(false);
    expect(esMayorDeEdad("2015-01-01", hoy)).toBe(false);
  });

  it("rechaza fechas vacías, futuras o imposibles", () => {
    expect(esMayorDeEdad("", hoy)).toBe(false);
    expect(esMayorDeEdad("2027-01-01", hoy)).toBe(false);
    expect(esMayorDeEdad("2000-02-30", hoy)).toBe(false);
    expect(esMayorDeEdad("1800-01-01", hoy)).toBe(false);
  });

  it("cuenta los años cumplidos", () => {
    expect(edadCumplida("2000-12-23", hoy)).toBe(25);
    expect(edadCumplida("2000-12-22", hoy)).toBe(26);
  });
});

describe("género", () => {
  it("muestra las cuatro opciones del test", () => {
    expect(["chica", "chico", "no_binario", "otro"].map(etiquetaGenero)).toEqual(["Chica", "Chico", "No binario", "Otro"]);
  });
});
