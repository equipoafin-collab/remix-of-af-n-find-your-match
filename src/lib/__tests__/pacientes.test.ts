import { describe, expect, it } from "vitest";
import { agendaSesiones, enElAire, movimientosDe, recorridoMatch, type DatosMovimientos } from "@/lib/pacientes";

const ahora = new Date("2026-12-25T12:00:00Z");
const s = (id: string, perfil_id: string, dia: string, estado: "realizada" | "programada" | "cancelada" | "no_asistio") => ({ id, perfil_id, fecha_hora: `2026-12-${dia}T10:00:00Z`, estado });

it("agendaSesiones numera por persona y ordena pendientes y hechas", () => {
  const { pendientes, hechas } = agendaSesiones([s("1", "a", "01", "realizada"), s("2", "a", "10", "realizada"), s("3", "a", "05", "cancelada"), s("4", "a", "30", "programada"), s("5", "b", "28", "programada")]);
  expect(pendientes.map((x) => [x.id, x.numero])).toEqual([["5", 1], ["4", 3]]);
  expect(hechas.map((x) => [x.id, x.numero])).toEqual([["2", 2], ["1", 1]]);
});

const match = (extra: object) => ({
  id: "m", perfil_a: "a", perfil_b: "b", a: { nombre_completo: "Ana Ruiz" }, b: { nombre_completo: "Luis Gil" }, estado: "cita_realizada", created_at: "2026-12-10T10:00:00Z",
  fecha_cita: "2026-12-20T18:00:00Z", feedback_at: "2026-12-21T10:00:00Z", citas_anteriores: [], informe_enviado_at: null, avisado_a_at: null, avisado_b_at: null, propuesta_por: null,
  feedback_a: "Muy bien", feedback_b: null, valoracion_a: 5, valoracion_b: null, quiere_repetir_a: true, quiere_repetir_b: null, feedback_a_cliente: true, feedback_b_cliente: false, ...extra,
}) as unknown as DatosMovimientos["matches"][number];
const datos = (matches: DatosMovimientos["matches"]): DatosMovimientos => ({
  perfil: { id: "a", created_at: "2026-12-01T10:00:00Z", estado_cliente: "activo", estado_cambiado_at: "2026-12-01T10:00:00Z" },
  tests: [{ created_at: "2026-11-30T10:00:00Z", primary_style: "I" }], pagos: [], sesiones: [s("1", "a", "12", "realizada"), s("2", "a", "30", "programada")], rondas: [], correos: [], matches,
});

describe("movimientosDe", () => {
  it("lo último primero, sin lo que aún no ha pasado", () => {
    expect(movimientosDe(datos([match({})]), ahora).map((m) => m.texto)).toEqual([
      "Acepta repetir con Luis Gil", "Cita 1, con Luis Gil", "Sesión 1 con la psicóloga", "Match aprobado con Luis Gil", "Alta de su ficha en Afín", "Hizo el test DISC: Amarillo",
    ]);
  });
  it("cuenta la nota, el comentario y quién lo apuntó", () =>
    expect(movimientosDe(datos([match({})]), ahora)[0]).toMatchObject({ tipo: "repite", detalle: "Le puso un 5 de 5 · «Muy bien» · Lo dijo en su área" }));
  it("distingue el no de la otra persona", () => {
    const textos = movimientosDe(datos([match({ quiere_repetir_a: false, quiere_repetir_b: true })]), ahora).map((m) => m.texto);
    expect(textos).toContain("No quiere repetir con Luis Gil");
    expect(textos).toContain("Luis Gil acepta repetir");
    expect(textos).toContain("Pareja cerrada con Luis Gil: no se les vuelve a proponer");
  });
});

it("enElAire dice qué falta en cada match abierto", () => {
  const de = (extra: object) => enElAire(datos([match(extra)]), ahora);
  expect(de({ quiere_repetir_a: null })).toEqual(["Falta que diga si repite con Luis Gil"]);
  expect(de({})[0]).toContain("falta la respuesta de la otra persona");
  expect(de({ quiere_repetir_b: true })[0]).toContain("Los dos quieren repetir");
  expect(de({ quiere_repetir_a: false })).toEqual([]);
  expect(de({ fecha_cita: null, propuesta_por: "b" })).toEqual(["Luis Gil le ha propuesto días y falta que elija"]);
  expect(de({ estado: "cerrado", quiere_repetir_a: null })).toEqual([]);
});

it("recorridoMatch: hecho con fecha, lo que falta sin ella, y cada cita suma sus pasos", () => {
  const correo = { match_id: "m", perfil_id: "a", tipo: "informe_cita", cita: 1, fecha_sesion: null, enviado_at: "2026-12-22T10:00:00Z" };
  const pasos = recorridoMatch(match({}), "a", [correo], ahora);
  expect(pasos.map((p) => [p.texto, !!p.fecha])).toEqual([["Match aprobado", true], ["Avisado", false], ["Informe de afinidad", false], ["Cita", true], ["Feedback", true], ["Informe de la cita", true]]);
  const repite = match({ estado: "propuesto", fecha_cita: null, quiere_repetir_a: null, citas_anteriores: [{ fecha_cita: "2026-12-11T10:00:00Z", quiere_repetir_a: true, quiere_repetir_b: true, feedback_at: null }] });
  expect(recorridoMatch(repite, "a", [], ahora).slice(3).map((p) => [p.texto, !!p.fecha])).toEqual([["Cita", true], ["Feedback", true], ["Informe de la cita", false], ["Cita 2", false]]);
});

it("los correos de sesión y el informe de la cita salen en los movimientos", () => {
  const correos = [{ match_id: null, perfil_id: "a", tipo: "sesion", cita: 0, fecha_sesion: "2026-12-30T10:00:00Z", enviado_at: "2026-12-24T10:00:00Z" }, { match_id: "m", perfil_id: "a", tipo: "informe_cita", cita: 1, fecha_sesion: null, enviado_at: "2026-12-23T10:00:00Z" }];
  expect(movimientosDe({ ...datos([match({})]), correos }, ahora).slice(0, 2).map((m) => m.texto)).toEqual(["Correo: su sesión del 30 de diciembre", "Se le envió el informe de la cita con Luis Gil"]);
});
