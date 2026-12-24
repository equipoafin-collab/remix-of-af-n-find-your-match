import { describe, expect, it } from "vitest";
import { parejaColores } from "@/lib/coloresDisc";
import { findMatchesFor, matchProfiles } from "@/lib/profileMatching";
import { ana, luis } from "./fixtures";

const puntos = (a: string, b: string) => parejaColores(a, b)!.puntos;

describe("parejas de colores", () => {
  it("van antes Rojo + Amarillo y Verde + Azul, luego vecinos, iguales y opuestos", () => {
    expect([puntos("D", "I"), puntos("S", "C")]).toEqual([100, 100]);
    for (const vecina of [puntos("I", "S"), puntos("C", "D")]) {
      expect(vecina).toBeLessThan(100);
      expect(vecina).toBeGreaterThan(puntos("S", "S"));
    }
    expect(puntos("S", "S")).toBeGreaterThan(puntos("D", "S"));
    expect(puntos("D", "S")).toBe(puntos("I", "C"));
  });

  it("no depende del orden y es null sin DISC", () => {
    expect(parejaColores("C", "S")).toEqual(parejaColores("S", "C"));
    expect(parejaColores("I", "D")?.nombre).toBe("Rojo + Amarillo");
    expect(parejaColores(null, "D")).toBeNull();
    expect(parejaColores("X", "D")).toBeNull();
  });

  it("ordena a los candidatos por color cuando lo demás es igual", () => {
    const pool = ["D", "I", "S", "C"].map((disc_perfil) => ({ ...luis, id: disc_perfil, disc_perfil }));
    const orden = (disc_perfil: string) => findMatchesFor({ ...ana, disc_perfil }, pool).map((m) => m.perfilB.id);
    expect(orden("D")).toEqual(["I", "C", "D", "S"]);
    expect(orden("S")).toEqual(["C", "I", "S", "D"]);
  });

  it("los opuestos se proponen con aviso y lo innegociable manda sobre el color", () => {
    const opuestos = matchProfiles({ ...ana, disc_perfil: "I" }, { ...luis, disc_perfil: "C" });
    expect(opuestos.excluded).toBeUndefined();
    expect(opuestos.warnings.some((w) => w.startsWith("Amarillo + Azul"))).toBe(true);
    const exige = { ...ana, disc_perfil: "D", condiciones: { tabaco: { importancia: "imprescindible", acepta: ["No"] } } };
    expect(matchProfiles(exige, { ...luis, disc_perfil: "I", tabaco: "Sí" }).excluded).toBeTruthy();
  });
});
