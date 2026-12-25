import { describe, expect, it } from "vitest";
import { citasDe, gruposMatches, numeroCita, citasPorInformar, noRepiten, opinionesRecibidas, panelCitas, porLlamar, quierenRepetir } from "@/lib/citas";
import type { MatchEstado } from "@/types/admin";

const ahora = new Date("2026-12-24T12:00:00Z");
const m = (estado: MatchEstado, fecha_cita: string | null, valoracion_a: number | null = null, valoracion_b: number | null = null, yoSoyB = false) =>
  ({ perfil_a: yoSoyB ? "otro" : "yo", perfil_b: yoSoyB ? "yo" : "otro", estado, fecha_cita, valoracion_a, valoracion_b });

describe("citasDe", () => {
  it("cuenta las citas hechas, numeradas y con la última primero", () => {
    const r = citasDe([m("feedback_registrado", "2026-12-20T18:00:00Z"), m("cita_realizada", "2026-12-01T18:00:00Z"), m("propuesto", null)], "yo", ahora);
    expect(r.hechas.map((c) => [c.numero, c.match.estado])).toEqual([[2, "feedback_registrado"], [1, "cita_realizada"]]);
  });

  it("un match cerrado solo cuenta si la fecha ya pasó", () => {
    const r = citasDe([m("cerrado", "2026-12-10T18:00:00Z"), m("cerrado", "2026-12-30T18:00:00Z"), m("cerrado", null)], "yo", ahora);
    expect(r.hechas).toHaveLength(1);
  });

  it("no cuenta como hecha una cita agendada, aunque su hora haya pasado", () => {
    const r = citasDe([m("cita_agendada", "2026-12-23T18:00:00Z")], "yo", ahora);
    expect([r.hechas.length, r.agendadas.length]).toEqual([0, 1]);
  });

  it("hace la media con la valoración de su lado, sin las que faltan", () => {
    const r = citasDe([m("cita_realizada", "2026-12-01T18:00:00Z", 5, 1), m("cita_realizada", "2026-12-02T18:00:00Z", 1, 4, true), m("cita_realizada", "2026-12-03T18:00:00Z", null, 2)], "yo", ahora);
    expect([r.media, r.valoradas]).toEqual([4.5, 2]);
    expect(citasDe([], "yo", ahora).media).toBeNull();
  });
});

const pareja = (cambios: Record<string, unknown> = {}) => ({
  perfil_a: "yo", perfil_b: "otro", estado: "feedback_registrado" as MatchEstado, fecha_cita: "2026-12-20T18:00:00Z" as string | null, presentado_at: "2026-12-10T10:00:00Z",
  valoracion_a: 5, valoracion_b: 4, quiere_repetir_a: true as boolean | null, quiere_repetir_b: true as boolean | null, feedback_a: null as string | null, feedback_b: null as string | null, citas_anteriores: [] as unknown, ...cambios,
});
const archivada = { fecha_cita: "2026-12-05T18:00:00Z", lugar: "Café", valoracion_a: 3, valoracion_b: 4, quiere_repetir_a: true, quiere_repetir_b: true };

describe("repetir cita", () => {
  it("solo si los dos quieren y la cita ya se hizo", () => {
    expect(quierenRepetir(pareja(), ahora)).toBe(true);
    expect(quierenRepetir(pareja({ quiere_repetir_b: null }), ahora)).toBe(false);
    expect(quierenRepetir(pareja({ quiere_repetir_a: false }), ahora)).toBe(false);
    expect(quierenRepetir(pareja({ estado: "cita_agendada" }), ahora)).toBe(true);
    expect(quierenRepetir(pareja({ estado: "cita_agendada", fecha_cita: "2026-12-30T18:00:00Z" }), ahora)).toBe(false);
    for (const estado of ["cerrado", "continuan", "propuesto"]) expect(quierenRepetir(pareja({ estado }), ahora)).toBe(false);
  });

  it("la cita archivada sigue contando, con su nota", () => {
    const r = citasDe([pareja({ citas_anteriores: [archivada] })], "yo", ahora);
    expect(r.hechas.map((c) => [c.numero, c.match.valoracion_a])).toEqual([[2, 5], [1, 3]]);
    expect(r.media).toBe(4);
  });

  it("reparte el panel: por aceptar, sin fecha (también las primeras ya presentadas) y con fecha", () => {
    const repite = pareja({ estado: "propuesto", fecha_cita: null, quiere_repetir_a: null, quiere_repetir_b: null, citas_anteriores: [archivada] });
    const primera = { ...repite, citas_anteriores: [] };
    const sinPresentar = { ...primera, presentado_at: null as unknown as string };
    const futura = pareja({ estado: "cita_agendada", fecha_cita: "2026-12-30T18:00:00Z" });
    const p = panelCitas([primera, pareja(), futura, sinPresentar, repite], ahora);
    expect([p.porAceptar.length, p.conFecha.length]).toEqual([1, 1]);
    expect(p.sinFecha.map(numeroCita)).toEqual([2, 1]);
  });
});

describe("opinionesRecibidas", () => {
  it("coge lo que dice el otro, nunca lo que dice ella, esté en el lado que esté", () => {
    const base = { feedback_a: "dice a", feedback_b: "dice b", valoracion_a: 5, valoracion_b: 2 };
    const r = opinionesRecibidas(citasDe([pareja(base), pareja({ ...base, perfil_a: "otro", perfil_b: "yo" })], "yo", ahora).hechas);
    expect(r.opiniones.map((o) => [o.comentario, o.nota]).sort()).toEqual([["dice a", 5], ["dice b", 2]]);
    expect(r.media).toBe(3.5);
  });

  it("sin respuesta del otro no hay opinión ni media", () => {
    const r = opinionesRecibidas(citasDe([pareja({ valoracion_b: null, quiere_repetir_b: null, feedback_a: "mía", feedback_b: " " })], "yo", ahora).hechas);
    expect(r).toEqual({ opiniones: [], media: null });
  });
});

describe("gruposMatches", () => {
  it("pone cada match en su punto y marca las citas archivadas", () => {
    const repite = pareja({ estado: "propuesto", fecha_cita: null, citas_anteriores: [archivada] });
    const futura = pareja({ estado: "cita_agendada", fecha_cita: "2026-12-30T18:00:00Z" });
    const pasada = pareja({ estado: "cita_agendada" });
    const cerrado = pareja({ estado: "cerrado", fecha_cita: null });
    const g = gruposMatches([repite, futura, pasada, cerrado, pareja()], ahora);
    expect(g.porQuedar).toEqual([repite, futura]);
    expect(g.sinConfirmar).toEqual([pasada]);
    expect(g.hechas.map((h) => [h.archivada, h.match.valoracion_a])).toEqual([[false, 5], [true, 3]]);
  });
});

it("porLlamar: con la cita pasada y hasta que los dos dicen si repiten", () => {
  const falta = pareja({ estado: "cita_agendada", quiere_repetir_b: null });
  const futura = pareja({ estado: "cita_agendada", fecha_cita: "2026-12-30T18:00:00Z", quiere_repetir_a: null, quiere_repetir_b: null });
  const cerrado = pareja({ estado: "cerrado", quiere_repetir_a: null });
  expect(porLlamar([falta, futura, cerrado, pareja(), pareja({ quiere_repetir_a: false })], ahora)).toEqual([falta]);
});

it("noRepiten: solo cuando han respondido los dos y alguno dice que no", () => {
  const de = (quiere_repetir_a: boolean | null, quiere_repetir_b: boolean | null) => noRepiten({ quiere_repetir_a, quiere_repetir_b });
  expect([de(true, false), de(false, true), de(false, false)]).toEqual([true, true, true]);
  expect([de(true, true), de(false, null), de(null, null)]).toEqual([false, false, false]);
});

it("citasPorInformar: con las dos respuestas y sin informe; también archivadas y cerradas", () => {
  const de = (extra: object, enviados: { match_id: string; perfil_id: string; cita: number }[] = []) =>
    citasPorInformar([{ ...pareja({ estado: "cerrado", fecha_cita: "2026-12-05T18:00:00Z", quiere_repetir_a: true, quiere_repetir_b: false, ...extra }), id: "m", perfil_a: "x", perfil_b: "y", feedback_at: null }], enviados, new Date("2026-12-10T12:00:00Z")).map((p) => [p.cita, p.faltan]);
  expect(de({})).toEqual([[1, ["a", "b"]]]);
  expect(de({}, [{ match_id: "m", perfil_id: "x", cita: 1 }])).toEqual([[1, ["b"]]]);
  expect(de({}, [{ match_id: "m", perfil_id: "x", cita: 1 }, { match_id: "m", perfil_id: "y", cita: 1 }])).toEqual([]);
  expect(de({ quiere_repetir_b: null })).toEqual([]);
  expect(de({ fecha_cita: "2026-10-05T18:00:00Z" })).toEqual([]);
  expect(de({ estado: "propuesto", fecha_cita: null, quiere_repetir_a: null, quiere_repetir_b: null, citas_anteriores: [archivada] })).toEqual([[1, ["a", "b"]]]);
});
