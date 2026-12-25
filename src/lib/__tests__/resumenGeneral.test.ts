import { describe, expect, it } from "vitest";
import { huellaSesiones, materialSesiones, MAX_NOTAS, validarResumenGeneral, type SesionParaResumir } from "../../../supabase/functions/_shared/resumenGeneral";

const RESUMEN = { estado_emocional: "Tranquila", temas_tratados: [], avances: [], objetivos: [], proximos_pasos: [], preferencias_detectadas: [] };
const sesion = (id: string, dia: number, cambios: Partial<SesionParaResumir> = {}): SesionParaResumir =>
  ({ id, fecha_hora: `2026-12-${String(dia).padStart(2, "0")}T10:00:00+00:00`, estado: "realizada", notas_brutas: `notas ${id}`, resumen_ia: null, resumen_estado: "sin_generar", ...cambios });

describe("materialSesiones", () => {
  it("numera las hechas por fecha y deja fuera las que no tienen nada escrito", () => {
    const m = materialSesiones([sesion("c", 9), sesion("a", 1), sesion("b", 5, { notas_brutas: " " }), sesion("x", 3, { estado: "cancelada" })]);
    expect(m.map((s) => [s.id, s.numero])).toEqual([["a", 1], ["c", 3]]);
  });

  it("manda el resumen revisado; un borrador, solo si no hay notas o son demasiado largas", () => {
    const texto = (cambios: Partial<SesionParaResumir>) => materialSesiones([sesion("a", 1, { resumen_ia: RESUMEN, ...cambios })])[0];
    expect(texto({ resumen_estado: "revisado" }).texto).toContain("Tranquila");
    expect(texto({ resumen_estado: "borrador" }).texto).toBe("notas a");
    expect(texto({ resumen_estado: "borrador", notas_brutas: null }).texto).toContain("Tranquila");
    const larga = "x".repeat(MAX_NOTAS + 1);
    expect(texto({ resumen_estado: "borrador", notas_brutas: larga })).toMatchObject({ cortada: false });
    expect(texto({ resumen_ia: null, notas_brutas: larga })).toMatchObject({ cortada: true, texto: "x".repeat(MAX_NOTAS) });
  });
});

it("la huella cambia con una nota o una sesión nueva, y no con el orden ni con las programadas", () => {
  const base = [sesion("a", 1), sesion("b", 5)], h = huellaSesiones(base);
  expect(huellaSesiones([...base].reverse())).toBe(h);
  expect(huellaSesiones([...base, sesion("p", 20, { estado: "programada" })])).toBe(h);
  expect(huellaSesiones([sesion("a", 1, { notas_brutas: "otra cosa" }), base[1]])).not.toBe(h);
  expect(huellaSesiones([...base, sesion("c", 9)])).not.toBe(h);
});

describe("validarResumenGeneral", () => {
  it("limpia, ordena y descarta sesiones que no existen o repetidas", () => {
    const evolucion = [{ sesion: 2, frase: " Mejor " }, { sesion: "1", frase: "Nerviosa" }, { sesion: 9, frase: "Inventada" }, { sesion: 1, frase: "Otra vez" }, null];
    expect(validarResumenGeneral({ general: " Va bien ", evolucion, temas: ["Ruptura", " ", 3] }, [1, 2])).toEqual({
      general: "Va bien", evolucion: [{ sesion: 1, frase: "Nerviosa" }, { sesion: 2, frase: "Mejor" }], temas: ["Ruptura"], avances: [], pendiente: [], busca: [],
    });
  });
  it("sin texto principal no vale", () => {
    expect(validarResumenGeneral({ general: " ", temas: ["x"] })).toBeNull();
    expect(validarResumenGeneral(null)).toBeNull();
  });
});
