import { describe, expect, it } from "vitest";
import { PRECIOS_PUBLICOS } from "../preciosPublicos";

describe("Precios publicados", () => {
  it("fija Esencial en 99 euros al mes, IVA incluido", () => {
    expect(PRECIOS_PUBLICOS.esencial).toBe(99);
  });
  it("fija Premium en 169 euros al mes, IVA incluido", () => {
    expect(PRECIOS_PUBLICOS.premium).toBe(169);
  });
});