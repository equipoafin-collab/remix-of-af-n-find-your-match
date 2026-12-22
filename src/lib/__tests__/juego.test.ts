import { describe, expect, it } from "vitest";
import { csvJugadores, normalizarTelefono, prediccionDe, validarJugador, votoLocal, type Jugador } from "@/lib/juego";

describe("normalizarTelefono", () => {
  it("usa el prefijo +34 por defecto y quita espacios", () => {
    expect(normalizarTelefono("+34", "600 000 001")).toBe("+34600000001");
    expect(normalizarTelefono("34", "600-000-001")).toBe("+34600000001");
  });
  it("acepta un número que ya trae su prefijo", () => {
    expect(normalizarTelefono("+34", "+44 7911 123456")).toBe("+447911123456");
    expect(normalizarTelefono("+34", "0034 600000001")).toBe("+34600000001");
  });
  it("rechaza teléfonos españoles que no tienen 9 cifras o no empiezan por 6-9", () => {
    expect(normalizarTelefono("+34", "60000000")).toBeNull();
    expect(normalizarTelefono("+34", "123456789")).toBeNull();
    expect(normalizarTelefono("+34", "6000000011")).toBeNull();
  });
  it("rechaza letras y números demasiado cortos", () => {
    expect(normalizarTelefono("+34", "abc")).toBeNull();
    expect(normalizarTelefono("+1", "12345")).toBeNull();
  });
});

describe("validarJugador", () => {
  const base = { email: " Ana@Ejemplo.com ", prefijo: "+34", telefono: "600000001", mayorEdad: true, privacidad: true, novedades: false };
  it("da los datos limpios cuando todo lo obligatorio está", () => {
    expect(validarJugador(base)).toEqual({ datos: { email: "ana@ejemplo.com", telefono: "+34600000001", novedades: false }, errores: {} });
  });
  it("las novedades son opcionales y se respetan si se marcan", () => {
    expect(validarJugador({ ...base, novedades: true }).datos?.novedades).toBe(true);
  });
  it("exige correo, teléfono, mayoría de edad y privacidad", () => {
    const { datos, errores } = validarJugador({ ...base, email: "ana", telefono: "1", mayorEdad: false, privacidad: false });
    expect(datos).toBeNull();
    expect(Object.keys(errores).sort()).toEqual(["email", "mayorEdad", "privacidad", "telefono"]);
  });
});

describe("votoLocal", () => {
  it("una chica predice a los chicos y un chico a las chicas", () => {
    const chica = votoLocal("chica", { respuesta: 1, prediccion_chicos: 2, prediccion_chicas: 3 });
    expect(chica).toEqual({ genero: "chica", respuesta: 1, prediccion_chicos: 2, prediccion_chicas: null });
    expect(prediccionDe(chica)).toBe(2);
    expect(prediccionDe(votoLocal("chico", { respuesta: 1, prediccion_chicos: 2, prediccion_chicas: 3 }))).toBe(3);
  });
});

describe("csvJugadores", () => {
  const j: Jugador = {
    id: "1", created_at: "2027-02-22T09:30:00Z", genero: "chica", email: "=cmd\"x@ejemplo.com", telefono: "+34600000001",
    mayor_edad_at: "2027-02-22T09:30:00Z", privacidad_version: "2026-12-22", privacidad_at: "2027-02-22T09:30:00Z", novedades: true, novedades_at: null,
  };
  it("lleva cabecera, una fila por jugador y separa con punto y coma", () => {
    const lineas = csvJugadores([j, { ...j, id: "2", genero: "chico", email: "b@ejemplo.com", novedades: false }]).split("\r\n");
    expect(lineas).toHaveLength(3);
    expect(lineas[0]).toContain('"Sexo";"Correo";"Teléfono"');
    expect(lineas[2]).toContain('"Chico";"b@ejemplo.com";"+34600000001"');
    expect(lineas[2]).toContain('"No"');
  });
  it("escapa las comillas y no deja empezar una fórmula", () => {
    expect(csvJugadores([j])).toContain(`"'=cmd""x@ejemplo.com"`);
  });
});
