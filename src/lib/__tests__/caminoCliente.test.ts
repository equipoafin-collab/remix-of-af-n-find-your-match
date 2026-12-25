import { describe, expect, it } from "vitest";
import { caminoDe, caminosDe, resumenParejas, type ClienteCamino } from "@/lib/caminoCliente";
import type { MatchConPersonas } from "@/hooks/admin/useMatches";

const HOY = new Date("2026-12-25T12:00:00Z");
const dias = (n: number) => new Date(HOY.getTime() + n * 864e5).toISOString();
const cliente = (c: Partial<ClienteCamino> = {}): ClienteCamino => ({
  id: "yo", nombre_completo: "Laura Ejemplo", foto_url: null, disc_perfil: "I", estado_cliente: "activo", plan: "premium", sesiones_contratadas: 6, created_at: dias(-30),
  pagos: [{ estado: "pagado", pagado_at: dias(-29), fecha: "2026-11-26" }], ...c,
});
const sesion = (n: number, estado: "programada" | "realizada" = "realizada") => ({ perfil_id: "yo", fecha_hora: dias(n), estado });
const match = (c: Partial<MatchConPersonas> = {}) => ({
  perfil_a: "otra", perfil_b: "yo", a: { nombre_completo: "Andrés Invento" }, b: { nombre_completo: "Laura Ejemplo" }, estado: "propuesto", created_at: dias(-9), presentado_at: null,
  avisado_a_at: null, avisado_b_at: null, informe_enviado_at: null, fecha_cita: null, citas_anteriores: [], valoracion_a: null, valoracion_b: null, quiere_repetir_a: null, quiere_repetir_b: null, ...c,
}) as unknown as MatchConPersonas;
const ahora = (c: ClienteCamino, s: ReturnType<typeof sesion>[] = [sesion(-5)], m: MatchConPersonas[] = []) => { const x = caminoDe(c, s, m, HOY); return [x.ahora, x.siguiente]; };

describe("caminoDe", () => {
  it("va paso a paso hasta la primera sesión", () => {
    expect(ahora(cliente({ disc_perfil: null }))[0]).toBe("disc");
    expect(ahora(cliente({ pagos: [{ estado: "pendiente", pagado_at: null, fecha: "2026-12-01" }] }))[0]).toBe("pago");
    expect(ahora(cliente(), [])).toEqual(["sesiones", "Programar su primera sesión"]);
    expect(ahora(cliente(), [sesion(3, "programada")])).toEqual(["sesiones", "Primera sesión el 28 dic"]);
    expect(ahora(cliente())).toEqual(["match", "Buscar con quién encaja"]);
  });

  it("sigue el match abierto, con el nombre de la otra persona", () => {
    const avisado = { avisado_b_at: dias(-8) }, informe = { ...avisado, informe_enviado_at: dias(-7), estado: "informe_enviado" as const };
    expect(ahora(cliente(), undefined, [match()])).toEqual(["aviso", "Avisarle de su match con Andrés"]);
    expect(ahora(cliente(), undefined, [match(avisado)])[0]).toBe("informe");
    expect(ahora(cliente(), undefined, [match(informe)])).toEqual(["cita", "Poner día a su cita con Andrés"]);
    expect(ahora(cliente(), undefined, [match({ ...informe, estado: "cita_agendada", fecha_cita: dias(2) })])[1]).toBe("Cita con Andrés el 27 dic");
    const pasada = { ...informe, estado: "cita_realizada" as const, fecha_cita: dias(-1) };
    expect(ahora(cliente(), undefined, [match(pasada)])).toEqual(["repetir", "Preguntarle si repite con Andrés"]);
    expect(ahora(cliente(), undefined, [match({ ...pasada, quiere_repetir_b: true })])[1]).toBe("Falta la respuesta de Andrés");
    expect(ahora(cliente(), undefined, [match({ ...pasada, quiere_repetir_a: true, quiere_repetir_b: true })])[1]).toContain("Los dos quieren repetir");
  });

  it("si no repiten vuelve a buscar, pero lo ya hecho sigue hecho", () => {
    const c = caminoDe(cliente(), [sesion(-5), sesion(-9)], [match({ estado: "cerrado", avisado_b_at: dias(-8), informe_enviado_at: dias(-7), fecha_cita: dias(-2), quiere_repetir_a: true, quiere_repetir_b: false })], HOY);
    expect([c.ahora, c.siguiente]).toEqual(["match", "Buscarle otra persona"]);
    expect(c.pasos.every((p) => p.hecho)).toBe(true);
    expect(c.pasos.find((p) => p.id === "sesiones")?.detalle).toBe("2 de 6");
    expect(c.pasos.find((p) => p.id === "repetir")?.detalle).toBe("No, con Andrés");
  });

  it("de baja o si continúan juntos no hay paso pendiente", () => {
    expect(ahora(cliente({ estado_cliente: "baja" }))).toEqual([null, "De baja: no se le propone a nadie"]);
    expect(ahora(cliente(), undefined, [match({ estado: "continuan" })])).toEqual([null, "Continúa con Andrés"]);
  });
});

it("caminosDe pone primero a los activos y más avanzados y reparte a cada uno lo suyo", () => {
  const filas = caminosDe([cliente({ id: "x", estado_cliente: "baja", created_at: dias(0) }), cliente({ id: "nuevo", pagos: [], created_at: dias(0) }), cliente()], [sesion(-5), sesion(-2)], [], HOY);
  expect(filas.map((f) => [f.cliente.id, f.ultimaSesion])).toEqual([["yo", dias(-2)], ["nuevo", null], ["x", null]]);
});

describe("resumenParejas", () => {
  it("cuenta cada cita con lo que dijo cada lado, también las anteriores de la misma pareja", () => {
    const anterior = { fecha_cita: dias(-20), lugar: "Café", feedback_at: dias(-19), feedback_a: "Bien", valoracion_a: 3, quiere_repetir_a: true, feedback_b: " Genial ", valoracion_b: 5, quiere_repetir_b: true };
    const r = resumenParejas([match({ id: "m1", estado: "cerrado", fecha_cita: dias(-2), citas_anteriores: [anterior], valoracion_a: 4, valoracion_b: 2, quiere_repetir_a: true, quiere_repetir_b: false })], "yo", HOY);
    expect(r).toMatchObject({ citas: 2, media: 3.5, mediaRecibida: 3.5 });
    expect(r.parejas[0]).toMatchObject({ situacion: "No repiten", tono: "mal", otra: { nombre_completo: "Andrés Invento" } });
    expect(r.parejas[0].citas.map((c) => [c.cita, c.suya.nota, c.suya.comentario, c.otra.nota])).toEqual([[2, 2, null, 4], [1, 5, "Genial", 3]]);
  });

  it("dice cómo está cada pareja", () => {
    const situacion = (c: Partial<MatchConPersonas>) => resumenParejas([match(c)], "yo", HOY).parejas[0].situacion;
    expect(situacion({})).toBe("Pendiente de cita");
    expect(situacion({ citas_anteriores: [{ fecha_cita: dias(-9) }] })).toBe("Pendiente de su 2.ª cita");
    expect(situacion({ estado: "cita_agendada", fecha_cita: dias(2) })).toBe("Cita el 27 dic");
    expect(situacion({ estado: "cita_agendada", fecha_cita: dias(-1) })).toBe("Falta confirmar si quedaron");
    expect(situacion({ estado: "cita_realizada", fecha_cita: dias(-1), quiere_repetir_a: true })).toBe("Falta saber si repiten");
    expect(situacion({ estado: "feedback_registrado", fecha_cita: dias(-1), quiere_repetir_a: true, quiere_repetir_b: true })).toBe("Los dos quieren repetir");
    expect(situacion({ estado: "continuan", fecha_cita: dias(-1) })).toBe("Siguen juntos");
    expect(situacion({ estado: "cerrado" })).toBe("Cerrado sin cita");
  });
});
