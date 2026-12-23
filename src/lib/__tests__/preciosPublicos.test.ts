import { describe, expect, it } from "vitest";
import { PRECIOS_PUBLICOS } from "../preciosPublicos";

describe("Precios publicados", () => {
  it("fija Esencial en 119 euros al mes, IVA incluido", () => {
    expect(PRECIOS_PUBLICOS.esencial).toBe(119);
  });
  it("fija Premium en 199 euros al mes, IVA incluido", () => {
    expect(PRECIOS_PUBLICOS.premium).toBe(199);
  });
});