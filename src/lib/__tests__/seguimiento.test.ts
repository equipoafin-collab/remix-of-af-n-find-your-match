import { describe, expect, it } from "vitest";
import type { MatchConPersonas } from "@/hooks/admin/useMatches";
import { citasHechas } from "@/lib/citas";
import { columnaDe, seguimiento } from "@/lib/seguimiento";

const HOY = new Date("2026-12-25T12:00:00Z");
const dias = (n: number) => new Date(HOY.getTime() + n * 864e5).toISOString();
const match = (c: Partial<MatchConPersonas> = {}) => ({
  id: "m", perfil_a: "a", perfil_b: "b", a: { nombre_completo: "Ana Uno" }, b: { nombre_completo: "Beto Dos" }, estado: "propuesto", created_at: dias(-9), propuesta_por: null, propuesta_franjas: [],
  avisado_a_at: null, avisado_b_at: null, informe_enviado_at: null, fecha_cita: null, feedback_at: null, citas_anteriores: [], quiere_repetir_a: null, quiere_repetir_b: null, ...c,
}) as unknown as MatchConPersonas;
const AVISADO = { avisado_a_at: dias(-8), avisado_b_at: dias(-8) };
const LISTO = { ...AVISADO, informe_enviado_at: dias(-7), estado: "informe_enviado" as const };
const HECHA = { ...LISTO, estado: "cita_realizada" as const, fecha_cita: dias(-1) };
const SI = { quiere_repetir_a: true, quiere_repetir_b: true, feedback_at: dias(0) };
const enviado = (cita = 1) => ["a", "b"].map((perfil_id) => ({ match_id: "m", perfil_id, cita }));
const toca = (c: Partial<MatchConPersonas>, enviados = [] as ReturnType<typeof enviado>) => { const x = seguimiento([match(c)], enviados, HOY); return [...x.pendientes, ...x.terminadas].map((f) => [f.ahora, f.siguiente]); };

describe("seguimiento", () => {
  it("va paso a paso hasta la cita", () => {
    expect(toca({})).toEqual([["propuesto", "Avisar a los dos de que tienen un match"]]);
    expect(toca({ avisado_a_at: dias(-1) })[0][1]).toBe("Falta avisar a una de las dos personas");
    expect(toca(AVISADO)[0][0]).toBe("informe");
    expect(toca(LISTO)[0]).toEqual(["agendada", "Poner día a la cita"]);
    expect(toca({ ...LISTO, propuesta_por: "b" })[0][1]).toBe("Beto ha propuesto días: falta que Ana elija");
    expect(toca({ ...LISTO, estado: "cita_agendada", fecha_cita: dias(2) })[0]).toEqual(["realizada", "Quedan el domingo, 27 de diciembre"]);
  });

  it("con la cita puesta y sin informe, primero el informe; si ya pasó la fecha, confirmar la cita", () => {
    expect(toca({ ...AVISADO, estado: "cita_agendada", fecha_cita: dias(2) })[0][0]).toBe("informe");
    expect(toca({ ...AVISADO, estado: "cita_agendada", fecha_cita: dias(-1) })[0]).toEqual(["realizada", "La fecha ya ha pasado: confirma si quedaron"]);
    expect(toca({ ...AVISADO, estado: "cita_agendada", fecha_cita: dias(-1), quiere_repetir_a: true })[0]).toEqual(["llamada", "Llamar a Beto"]);
  });

  it("después de la cita: llamada, informe y si continúan", () => {
    expect(toca(HECHA)[0][0]).toBe("llamada");
    expect(toca({ ...HECHA, ...SI })[0][0]).toBe("postcita");
    expect(toca({ ...HECHA, ...SI }, enviado().slice(0, 1))[0][1]).toBe("Falta enviar el informe de la cita a uno");
    expect(toca({ ...HECHA, ...SI }, enviado())[0][0]).toBe("final");
    expect(toca({ ...HECHA, ...SI, estado: "continuan" }, enviado())).toEqual([[null, "Sí, continúan"]]);
  });

  it("si no repiten falta su informe, y luego termina", () => {
    const no = { ...HECHA, ...SI, quiere_repetir_b: false, estado: "cerrado" as const };
    expect(toca(no)[0][0]).toBe("postcita");
    expect(toca(no, enviado())).toEqual([[null, "No continúan"]]);
    expect(toca({ estado: "cerrado" })).toEqual([[null, "No continúan"]]);
  });

  it("distingue lo que queda por hacer de lo que ya no se hará", () => {
    const detalle = (c: Partial<MatchConPersonas>, id: string) => { const x = seguimiento([match(c)], [], HOY); return [...x.pendientes, ...x.terminadas][0].pasos.find((p) => p.id === id)?.detalle; };
    expect(detalle(AVISADO, "agendada")).toBeNull();
    expect(detalle({ ...HECHA, informe_enviado_at: null }, "informe")).toBe("No se hizo");
    expect(detalle({ estado: "cerrado" }, "agendada")).toBe("No se hizo");
  });

  it("si repiten sale la cita nueva, y la anterior mientras le falte el informe", () => {
    const repiten = { ...LISTO, estado: "propuesto" as const, citas_anteriores: [{ fecha_cita: dias(-3), ...SI, feedback_at: dias(-2) }] };
    expect(toca(repiten)).toEqual([["postcita", "Enviar a los dos el informe de la cita"], ["agendada", "Repiten: poner día a su 2.ª cita"]].sort());
    expect(toca(repiten, enviado())).toEqual([["agendada", "Repiten: poner día a su 2.ª cita"]]);
  });

  it("deja al final a quienes solo esperan al día de su cita", () => {
    const x = seguimiento([match({ ...LISTO, id: "espera", estado: "cita_agendada", fecha_cita: dias(1), created_at: dias(-30) }), match({ id: "nuevo" })], [], HOY);
    expect(x.pendientes.map((f) => [f.match.id, f.espera, columnaDe(f)])).toEqual([["nuevo", false, "propuesto"], ["espera", true, "agendada"]]);
    expect(columnaDe(seguimiento([match({ estado: "cerrado" })], [], HOY).terminadas[0])).toBe("final");
  });
});

it("si continúan por su cuenta sin otra cita no se cuenta una de más", () => {
  expect(citasHechas([match({ estado: "continuan", citas_anteriores: [{ fecha_cita: dias(-3), ...SI }] })], HOY)).toHaveLength(1);
  expect(citasHechas([match({ estado: "continuan" })], HOY)).toHaveLength(1);
});
