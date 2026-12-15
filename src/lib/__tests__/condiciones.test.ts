import { describe, expect, it } from "vitest";
import { describirCondiciones, errorCondiciones, incumplidas, normalizarCondiciones } from "@/lib/condiciones";
import { efectoCondiciones, matchProfiles } from "@/lib/profileMatching";
import { ana, luis } from "./fixtures";

const noFumador = { tabaco: { importancia: "imprescindible", acepta: ["No"] } };

describe("normalizarCondiciones", () => {
  it("ignora claves desconocidas, importancias inválidas y opciones que no existen", () => {
    expect(normalizarCondiciones({
      tabaco: { importancia: "imprescindible", acepta: ["No", "Puros", "No"] },
      altura: { importancia: "imprescindible", acepta: ["Alto"] },
      alcohol: { importancia: "muchísimo", acepta: ["Nunca"] },
    })).toEqual({ tabaco: { importancia: "imprescindible", acepta: ["No"] } });
  });

  it("exigir algo sin marcar qué se acepta cuenta como 'me da igual'", () => {
    expect(normalizarCondiciones({ tabaco: { importancia: "imprescindible", acepta: [] } }))
      .toEqual({ tabaco: { importancia: "igual", acepta: [] } });
  });

  it("valores vacíos o raros devuelven {}", () => {
    expect(normalizarCondiciones(null)).toEqual({});
    expect(normalizarCondiciones("hola")).toEqual({});
  });
});

describe("errorCondiciones (formulario)", () => {
  const todas = (c: Record<string, unknown>) => normalizarCondiciones({
    tabaco: { importancia: "igual", acepta: [] }, alcohol: { importancia: "igual", acepta: [] },
    hijos: { importancia: "igual", acepta: [] }, mascotas: { importancia: "igual", acepta: [] }, ...c,
  });

  it("pide responder todas las preguntas del bloque", () => {
    expect(errorCondiciones({})).toMatch(/tabaco/);
    expect(errorCondiciones(todas({}))).toBeNull();
  });

  it("si importa, hay que marcar qué se acepta", () => {
    expect(errorCondiciones({ ...todas({}), alcohol: { importancia: "preferible", acepta: [] } })).toMatch(/Marca qué aceptas/);
  });

  it("aceptarlo todo es 'me da igual'", () => {
    expect(errorCondiciones(todas({ tabaco: { importancia: "imprescindible", acepta: ["No", "Ocasional", "Sí"] } }))).toMatch(/Me da igual/);
  });
});

describe("incumplidas", () => {
  it("separa las que fallan, las que se cumplen y las que no se pueden comprobar", () => {
    const quien = { condiciones: { ...noFumador, mascotas: { importancia: "imprescindible", acepta: ["Tengo"] } } };
    expect(incumplidas(quien, { tabaco: "Sí", mascotas: null }, "imprescindible")).toEqual({
      fallan: [{ clave: "tabaco", etiqueta: "Tabaco", valor: "Sí" }], sinDato: ["mascotas"], cumplen: [],
    });
  });

  it("política se compara con la ideología del otro", () => {
    const quien = { condiciones: { politica: { importancia: "imprescindible", acepta: ["Centro"] } } };
    expect(incumplidas(quien, { ideologia: "Izquierdas" }, "imprescindible").fallan).toHaveLength(1);
    expect(incumplidas(quien, { ideologia: "Centro" }, "imprescindible").cumplen).toEqual(["politica"]);
  });
});

describe("matching con condiciones", () => {
  it("'no fumador' imprescindible excluye a un fumador", () => {
    const m = matchProfiles({ ...ana, condiciones: noFumador }, { ...luis, tabaco: "Sí" });
    expect(m.excluded).toBe("No cumple una condición imprescindible de A: tabaco (Sí)");
    expect(m.score).toBe(0);
  });

  it("funciona en los dos sentidos: lo que exige el candidato también excluye", () => {
    const m = matchProfiles({ ...ana, tabaco: "Sí" }, { ...luis, condiciones: noFumador });
    expect(m.excluded).toBe("No cumple una condición imprescindible de B: tabaco (Sí)");
  });

  it("si el otro cumple la condición, no se excluye", () => {
    expect(matchProfiles({ ...ana, condiciones: noFumador }, { ...luis, tabaco: "No" }).excluded).toBeUndefined();
  });

  it("'ocasional' no vale si solo se acepta 'No'", () => {
    expect(matchProfiles({ ...ana, condiciones: noFumador }, { ...luis, tabaco: "Ocasional" }).excluded).toBeDefined();
  });

  it("alergia a las mascotas: excluye a quien tiene", () => {
    const alergica = { ...ana, mascotas: "Tengo alergia", condiciones: { mascotas: { importancia: "imprescindible", acepta: ["No tengo, pero me gustan", "No me gustan", "Tengo alergia"] } } };
    expect(matchProfiles(alergica, { ...luis, mascotas: "Tengo" }).excluded).toMatch(/mascotas \(Tengo\)/);
  });

  it("sin dato del otro no excluye, pero avisa a la psicóloga", () => {
    const m = matchProfiles({ ...ana, condiciones: { mascotas: { importancia: "imprescindible", acepta: ["Tengo"] } } }, { ...luis, mascotas: null });
    expect(m.excluded).toBeUndefined();
    expect(m.warnings).toContain("Sin dato para comprobar lo que pide A: mascotas");
  });

  it("'preferible' no excluye, pero baja la puntuación y lo avisa", () => {
    const prefiere = { ...ana, condiciones: { alcohol: { importancia: "preferible", acepta: ["Nunca"] } } };
    const cumple = matchProfiles(prefiere, { ...luis, alcohol: "Nunca" });
    const noCumple = matchProfiles(prefiere, { ...luis, alcohol: "Habitual" });
    expect(noCumple.excluded).toBeUndefined();
    expect(cumple.breakdown.preferencias).toBeGreaterThan(noCumple.breakdown.preferencias);
    expect(noCumple.warnings).toContain("No cumple lo que A prefiere en alcohol (Habitual)");
    expect(cumple.highlights).toContain("Cumple lo que A prefiere en alcohol");
  });

  it("'me da igual' y perfiles sin condiciones se comportan como antes", () => {
    const antes = matchProfiles(ana, { ...luis, tabaco: "Sí" });
    const igual = matchProfiles({ ...ana, condiciones: { tabaco: { importancia: "igual", acepta: [] } } }, { ...luis, tabaco: "Sí" });
    expect(igual.score).toBe(antes.score);
    expect(antes.excluded).toBeUndefined();
  });
});

describe("describirCondiciones", () => {
  it("lista solo las que cuentan", () => {
    expect(describirCondiciones({ ...noFumador, alcohol: { importancia: "igual", acepta: [] } })).toEqual(["Tabaco: imprescindible (No)"]);
  });
});

describe("efectoCondiciones (aviso de pocos candidatos)", () => {
  const pool = Array.from({ length: 8 }, (_, i) => ({ ...luis, id: `c${i}`, tabaco: i < 2 ? "No" : "Sí" }));

  it("avisa si las condiciones dejan menos de 5 y son ellas las que recortan", () => {
    expect(efectoCondiciones({ ...ana, condiciones: noFumador }, pool)).toEqual({ con: 2, sin: 8, aviso: true });
  });

  it("no avisa sin condiciones, aunque haya pocos", () => {
    expect(efectoCondiciones(ana, pool.slice(0, 2))).toEqual({ con: 2, sin: 2, aviso: false });
  });
});
