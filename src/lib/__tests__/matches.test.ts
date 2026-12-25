import { describe, expect, it } from "vitest";
import { avisoInforme, avisoNuevoMatch, avisoPersona, embudoMatches, nuevoMatchManual, parejasPorAprobar, pasosMatch, conNombres, grupoAfinidad } from "@/lib/matches";
import type { MatchEstado } from "@/types/admin";

describe("embudoMatches", () => {
  it("cuenta los propuestos, los que llegaron a la cita (también cerrados después) y los que continúan", () => {
    const m = (estado: MatchEstado, fecha_cita: string | null = null) => ({ estado, fecha_cita });
    expect(embudoMatches([
      m("propuesto"), m("informe_enviado"), m("cerrado"), // sin cita
      m("cita_agendada", "2026-10-10T19:00:00Z"),
      m("cerrado", "2026-10-01T19:00:00Z"), // se vieron y lo dejaron
      m("continuan"), // pasó a "continúan" sin fecha guardada
    ])).toEqual({ propuestos: 6, conCita: 3, continuan: 1 });
    expect(embudoMatches([])).toEqual({ propuestos: 0, conCita: 0, continuan: 0 });
  });
});

describe("nuevoMatchManual", () => {
  const ahora = new Date("2026-11-11T10:00:00Z");
  const base = { perfilA: "a", perfilB: "b", motivos: ["Los dos queréis formar una familia"], lugar: "  " };

  it("sin fecha: presentado ya y en el estado inicial", () => {
    expect(nuevoMatchManual({ ...base, fechaCita: null }, ahora)).toEqual({
      perfil_a: "a", perfil_b: "b", motivos_cliente: base.motivos, presentado_at: "2026-11-11T10:00:00.000Z",
    });
  });

  it("con fecha: la cita agendada, sin lugar si está en blanco", () => {
    expect(nuevoMatchManual({ ...base, fechaCita: "2026-11-14T19:00:00.000Z" }, ahora)).toMatchObject({
      estado: "cita_agendada", fecha_cita: "2026-11-14T19:00:00.000Z", lugar: null,
    });
  });
});

describe("avisoNuevoMatch", () => {
  it("saluda por el nombre de pila, menciona la cita solo si la hay y lleva el enlace", () => {
    const aviso = avisoNuevoMatch(" Lucía Martín ", "https://afin.app/mi-area/matches", true);
    expect(aviso).toMatch(/^Hola, Lucía:/);
    expect(aviso).toContain("y ya tenéis una cita");
    expect(aviso).toContain("https://afin.app/mi-area/matches");
    expect(avisoNuevoMatch("Lucía", "x", false)).not.toContain("cita");
  });
});

describe("avisoPersona", () => {
  it("avisa si está de baja, finalizada o en pausa, tenga área o no", () => {
    expect(avisoPersona({ estado_cliente: "baja", con_area: false })).toContain("está de baja");
    expect(avisoPersona({ estado_cliente: "finalizado", con_area: false })).toContain("ha finalizado");
    expect(avisoPersona({ estado_cliente: "pausado", con_area: true })).toContain("está en pausa");
  });

  it("si está activa, solo avisa cuando no tiene área", () => {
    expect(avisoPersona({ estado_cliente: "activo", con_area: true })).toBeNull();
    expect(avisoPersona({ estado_cliente: "activo", con_area: false })).toContain("no tiene área");
  });
});

describe("parejasPorAprobar", () => {
  it("una por pareja y ninguna ya decidida, en cualquier orden", () => {
    const s = (perfil_id: string, candidato_id: string) => ({ perfil_id, candidato_id });
    const lista = [s("a", "b"), s("b", "a"), s("a", "c"), s("d", "a"), s("b", "d")];
    expect(parejasPorAprobar(lista, [["c", "a"], ["a", "d"]])).toEqual([s("a", "b"), s("b", "d")]);
  });
});

describe("pasosMatch y avisoInforme", () => {
  const m = { avisado_a_at: null, avisado_b_at: null, informe_enviado_at: null, fecha_cita: null };
  it("cuenta a quién se ha avisado; con cita o si repiten, ya se conocen", () => {
    expect(pasosMatch(m)).toEqual({ avisados: 0, informe: false });
    expect(pasosMatch({ ...m, avisado_b_at: "2026-12-24", informe_enviado_at: "2026-12-24" })).toEqual({ avisados: 1, informe: true });
    expect(pasosMatch({ ...m, fecha_cita: "2026-12-30" }).avisados).toBe(2);
    expect(pasosMatch({ ...m, citas_anteriores: [{}] }).avisados).toBe(2);
  });
  it("sin área, el mensaje habla del PDF y no lleva enlace", () => {
    expect(avisoInforme("Ana Ruiz", "https://afin.app/x")).toContain("https://afin.app/x");
    expect(avisoInforme("Ana Ruiz")).toMatch(/^Hola, Ana:[\s\S]*PDF/);
    expect(avisoInforme("Ana Ruiz")).not.toContain("http");
  });
});

it("conNombres pone el nombre de cada uno y no toca lo demás", () => {
  const a = { nombre_completo: "Laura Ejemplo" }, b = { nombre_completo: "Carlos Prueba" };
  expect(conNombres("Cumple lo que A prefiere en mascotas", a, b)).toBe("Cumple lo que Laura prefiere en mascotas");
  expect(conNombres("Sin dato para comprobar lo que pide B: tabaco", a, b)).toBe("Sin dato para comprobar lo que pide Carlos: tabaco");
  expect(conNombres("A los dos les gusta viajar", a, b)).toBe("A los dos les gusta viajar");
  expect(conNombres("lo que A prefiere", null, b)).toBe("lo que A prefiere");
});

it("grupoAfinidad reparte por porcentaje", () => {
  expect([100, 80, 79, 60, 59, 0].map((n) => grupoAfinidad(n).id)).toEqual(["mucho", "mucho", "bien", "bien", "dudas", "dudas"]);
});
