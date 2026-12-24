import { describe, expect, it } from "vitest";
import { cumpleInnegociables, filtrosBasicos, innegociablesDe, type PersonaInnegociable } from "@/lib/innegociables";
import { matchProfiles } from "@/lib/profileMatching";
import { crearPerfil } from "./fixtures";

const persona = (cambios: Partial<PersonaInnegociable> = {}): PersonaInnegociable => ({
  condiciones: {}, tabaco: "No", alcohol: "Social", hijos: "No tengo", mascotas: null, religion: null, ideologia: null,
  importa_religion: false, religion_pareja: null, importa_politica: false, politica_pareja: null, ...cambios,
});
const exige = (clave: string, acepta: string[], importancia = "imprescindible") => ({ [clave]: { importancia, acepta } });

describe("innegociables", () => {
  it("solo cuenta lo imprescindible, no lo preferible", () => {
    const p = persona({ condiciones: { ...exige("tabaco", ["No"]), ...exige("mascotas", ["Tengo"], "preferible") } });
    expect(innegociablesDe(p).map((i) => `${i.etiqueta}: ${i.texto}`)).toEqual(["Tabaco: que no fume"]);
  });

  it("incluye religión y política antiguas y no querer hijos", () => {
    const p = persona({ importa_religion: true, religion_pareja: "Ateo", importa_politica: true, politica_pareja: "Centro", hijos: "No quiero tener" });
    expect(innegociablesDe(p).map((i) => i.id)).toEqual(["religion_pareja", "politica_pareja", "sin_hijos"]);
  });

  it("dice si se cumple, si no, o si falta el dato", () => {
    const p = persona({ condiciones: { ...exige("tabaco", ["No"]), ...exige("mascotas", ["Tengo"]) } });
    expect(cumpleInnegociables(p, persona()).map((c) => c.cumple)).toEqual([true, null]);
    expect(cumpleInnegociables(p, persona({ tabaco: "Sí", mascotas: "Tengo" })).map((c) => c.cumple)).toEqual([false, true]);
  });

  it.each([
    [{ condiciones: exige("tabaco", ["No"]) }, { tabaco: "Sí" }],
    [{ condiciones: exige("tabaco", ["No"]) }, { tabaco: "No" }],
    [{ importa_religion: true, religion_pareja: "Ateo" }, { religion: "Catolicismo" }],
    [{ importa_politica: true, politica_pareja: "Centro" }, { ideologia: "Centro" }],
    [{ hijos: "No quiero tener" }, { hijos: "Tengo" }],
    [{ hijos: "No quiero tener" }, { hijos: "No tengo" }],
    [{ hijos: "No quiero tener", condiciones: exige("hijos", ["Tengo", "No quiero tener"]) }, { hijos: "Tengo" }],
    [{ importa_religion: true, religion: "Ateo" }, { religion: "Catolicismo" }],
  ])("coincide con lo que excluye el matching: %o y %o", (a, b) => {
    const [x, y] = [persona(a), persona(b)];
    const excluido = !!matchProfiles(crearPerfil({ id: "a", ...x }), crearPerfil({ id: "b", genero: "Hombre", busca_genero: "Mujer", ...y })).excluded;
    expect(cumpleInnegociables(x, y).some((c) => c.cumple === false)).toBe(excluido);
  });

  it("resume los filtros básicos", () => {
    const p = { busca_genero: "Hombre", edad_min_busca: 30, edad_max_busca: 45, zona: "Madrid", ciudad: "Madrid", acepta_otras_zonas: false };
    expect(filtrosBasicos(p)).toEqual(["hombre", "de 30 a 45 años", "de Madrid"]);
  });
});
