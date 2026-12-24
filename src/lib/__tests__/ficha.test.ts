import { describe, expect, it } from "vitest";
import { datosDesdeTest, errorFicha, fichaDesdeTest, sesionesHechas, siguientePaso, situacionPago, type DatosFicha } from "@/lib/ficha";

const persona = {
  estado_cliente: "activo" as const, disc_perfil: "I", plan: "premium" as const, sesiones_realizadas: 1,
  proxima_cita: null, matches_abiertos: 0, sugerencias_pendientes: 0,
};

describe("siguientePaso", () => {
  it.each([
    [{ disc_perfil: null }, "Falta su test DISC"],
    [{ plan: null }, "Contratar un plan"],
    [{ sesiones_realizadas: 0 }, "Programar la primera sesión"],
    [{ sesiones_realizadas: 0, proxima_cita: "2026-12-30T10:00:00Z" }, "Hacer la primera sesión"],
    [{}, "Buscar con quién encaja"],
    [{ sugerencias_pendientes: 2 }, "Revisar con quién encaja"],
    [{ matches_abiertos: 1 }, "Seguir su match"],
  ])("%o → %s", (cambios, paso) => expect(siguientePaso({ ...persona, ...cambios })).toBe(paso));

  it("una baja nunca lleva a buscar candidatos", () => {
    expect(siguientePaso({ ...persona, estado_cliente: "baja", sugerencias_pendientes: 3 })).toBe("De baja: no se sugiere a nadie");
  });
});

describe("sesionesHechas", () => {
  it("solo las realizadas y de la primera a la última", () => {
    const s = (fecha_hora: string, estado: string) => ({ fecha_hora, estado });
    const lista = [s("2026-12-30T10:00:00Z", "programada"), s("2026-12-15T10:00:00Z", "realizada"), s("2026-12-08T10:00:00Z", "no_asistio"), s("2026-12-01T10:00:00Z", "realizada")];
    expect(sesionesHechas(lista).map((x) => x.fecha_hora.slice(0, 10))).toEqual(["2026-12-01", "2026-12-15"]);
  });
});

describe("ficha a partir del test DISC", () => {
  const test = { name: "Ana", email: " ana@ejemplo.es ", telefono: null, genero: "chica", fecha_nacimiento: "1990-06-15" };
  const hoy = new Date(2026, 11, 23);
  const completa: DatosFicha = {
    ...datosDesdeTest(test, hoy), busca_genero: "Hombre", ciudad: "Madrid", zona: "Madrid", tipo_relacion: "Relación estable", hijos: "No tengo",
    edad_min_busca: "30", edad_max_busca: "45", tabaco: "No", alcohol: "Social", mascotas: "Tengo",
  };

  it("aprovecha lo que ya dijo en el test", () => {
    expect(datosDesdeTest(test, hoy)).toMatchObject({ nombre_completo: "Ana", edad: "36", genero: "Mujer" });
    expect(datosDesdeTest({ ...test, genero: null, fecha_nacimiento: null }, hoy)).toMatchObject({ edad: "", genero: "" });
  });

  it("pide lo imprescindible y rangos con sentido", () => {
    expect(errorFicha(completa)).toBeNull();
    expect(errorFicha({ ...completa, hijos: "" })).toBe("Falta su respuesta sobre hijos");
    expect(errorFicha({ ...completa, edad: "17" })).toMatch(/18/);
    expect(errorFicha({ ...completa, edad_min_busca: "50" })).toMatch(/mínima/);
    expect(errorFicha({ ...completa, condiciones: { ...completa.condiciones, tabaco: { importancia: "imprescindible", acepta: [] } } })).toMatch(/tabaco/);
  });

  it("no inventa plan ni sesiones y guarda las condiciones", () => {
    const fila = fichaDesdeTest(test, { ...completa, condiciones: { ...completa.condiciones, tabaco: { importancia: "imprescindible", acepta: ["No"] } } });
    expect(fila).toMatchObject({ email: "ana@ejemplo.es", edad: 36, condiciones: { tabaco: { importancia: "imprescindible", acepta: ["No"] } } });
    expect(fila).not.toHaveProperty("plan");
    expect(fila).not.toHaveProperty("sesiones_contratadas");
  });
});

describe("situacionPago", () => {
  it("distingue quien ha pagado de quien solo ha hecho el test", () => {
    expect(situacionPago({ plan: "premium", disc_perfil: "D" }, true)).toBe("pagado");
    expect(situacionPago({ plan: null, disc_perfil: "D" }, false)).toBe("solo_disc");
    expect(situacionPago({ plan: null, disc_perfil: null }, false)).toBe("sin_disc");
  });

  it("un plan sin pago cobrado no cuenta como pagado", () => {
    expect(situacionPago({ plan: "esencial", disc_perfil: "D" }, false)).toBe("pendiente");
  });
});
