import { describe, expect, it } from "vitest";
import { avisoCita } from "../../../supabase/functions/_shared/correosMatch";
import { correoQueToca, impedimentoSesion, textoSesion } from "../../../supabase/functions/_shared/correosSesion";

const ahora = new Date("2026-12-25T12:00:00Z"), dia = "2026-12-30T10:00:00Z", otro = "2026-12-31T10:00:00Z";

describe("correoQueToca", () => {
  const de = (estado: string, fecha_hora: string, ultimo: [string, string] | null) => correoQueToca({ estado, fecha_hora }, ultimo && { tipo: ultimo[0], fecha_sesion: ultimo[1] }, ahora);
  it("programada, cambiada y cancelada, una vez cada una", () => {
    expect(de("programada", dia, null)).toBe("sesion");
    expect(de("programada", "2026-12-30T10:00:00+00:00", ["sesion", dia])).toBeNull();
    expect(de("programada", otro, ["sesion", dia])).toBe("sesion_cambio");
    expect(de("cancelada", dia, ["sesion", dia])).toBe("sesion_cancelada");
    expect(de("cancelada", dia, ["sesion_cancelada", dia])).toBeNull();
    expect(de("programada", dia, ["sesion_cancelada", dia])).toBe("sesion");
  });
  it("nada si ya ha pasado o ya se hizo", () => {
    expect(de("cancelada", "2026-12-20T10:00:00Z", null)).toBeNull();
    expect(de("realizada", dia, null)).toBeNull();
  });
});

it("la hora va en horario de España", () => expect(textoSesion("sesion", "Ana Ruiz", dia, 60)).toMatch(/miércoles, 30 de diciembre.*11:00/));

it("no escribe a quien está de baja o no tiene correo", () => {
  expect(impedimentoSesion({ email: "a@x.es", estado_cliente: "pausado" })).toBeNull();
  expect(impedimentoSesion({ email: "a@x.es", estado_cliente: "baja" })).toContain("baja");
  expect(impedimentoSesion({ email: null, estado_cliente: "activo" })).toContain("correo");
});

it("el informe de la cita no cuenta lo que dijo la otra persona ni quién no quiso repetir", () => {
  const cita = { cita: 1, fecha_cita: "2026-12-20T18:00:00Z", lugar: "Café", valoracion_a: 5, valoracion_b: 2, quiere_repetir_a: true, quiere_repetir_b: false };
  const texto = avisoCita("Ana Ruiz", "Luis Gil", cita, "a");
  expect(texto).toContain("Tu valoración: 5 de 5");
  expect(texto).toContain("no habrá otra cita");
  expect(texto).not.toMatch(/2 de 5|Gil|no quiere/);
  expect(avisoCita("Ana", "Luis", { ...cita, quiere_repetir_b: true }, "a")).toContain("Los dos queréis volver a veros");
});
