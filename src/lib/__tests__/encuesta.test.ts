import { describe, expect, it } from "vitest";
import { esLunes, estadoEncuesta, fechaHoraMadrid, gruposAPredecir, lunesDe, opcionGanadora, porcentajes, siguienteLunesLibre, votoCompleto } from "../encuesta";

describe("encuesta semanal · quién predice a quién", () => {
  it("una chica predice lo que dirán los chicos", () => {
    expect(gruposAPredecir("chica")).toEqual(["chicos"]);
  });
  it("un chico predice lo que dirán las chicas", () => {
    expect(gruposAPredecir("chico")).toEqual(["chicas"]);
  });
  it("quien es no binario u otro predice a los dos grupos", () => {
    expect(gruposAPredecir("no_binario")).toEqual(["chicos", "chicas"]);
    expect(gruposAPredecir("otro")).toEqual(["chicos", "chicas"]);
  });
  it("sin género guardado no se puede votar", () => {
    expect(gruposAPredecir(null)).toEqual([]);
    expect(votoCompleto(null, { respuesta: 1, prediccion_chicos: 1, prediccion_chicas: 1 })).toBe(false);
  });
  it("el voto necesita la respuesta propia y cada predicción que toca", () => {
    expect(votoCompleto("chica", { respuesta: 2, prediccion_chicos: 3 })).toBe(true);
    expect(votoCompleto("chica", { respuesta: 2 })).toBe(false);
    expect(votoCompleto("chico", { prediccion_chicas: 1 })).toBe(false);
    expect(votoCompleto("otro", { respuesta: 1, prediccion_chicos: 2 })).toBe(false);
    expect(votoCompleto("otro", { respuesta: 1, prediccion_chicos: 2, prediccion_chicas: 3 })).toBe(true);
    expect(votoCompleto("chico", { respuesta: 4, prediccion_chicas: 1 })).toBe(false);
  });
});

describe("encuesta semanal · horario", () => {
  // 22 de febrero de 2027: Madrid va una hora por delante de UTC.
  const abre = "2027-02-22T08:00:00Z";
  const cierra = "2027-02-28T19:00:00Z";
  it("abre el lunes a las 09:00 y cierra el domingo a las 20:00, hora de Madrid", () => {
    expect(fechaHoraMadrid(abre)).toBe("lunes 22 de febrero de 2027 a las 09:00");
    expect(fechaHoraMadrid(cierra)).toBe("domingo 28 de febrero de 2027 a las 20:00");
  });
  it("está programada antes de abrir, abierta hasta el cierre y cerrada desde el cierre", () => {
    expect(estadoEncuesta(abre, cierra, new Date("2027-02-22T07:59:59Z"))).toBe("programada");
    expect(estadoEncuesta(abre, cierra, new Date(abre))).toBe("abierta");
    expect(estadoEncuesta(abre, cierra, new Date("2027-02-28T18:59:59Z"))).toBe("abierta");
    expect(estadoEncuesta(abre, cierra, new Date(cierra))).toBe("cerrada");
  });
  it("las semanas empiezan en lunes", () => {
    expect(esLunes("2027-02-22")).toBe(true);
    expect(esLunes("2027-02-23")).toBe(false);
    expect(lunesDe("2027-02-28")).toBe("2027-02-22");
    expect(lunesDe("2027-02-22")).toBe("2027-02-22");
    expect(siguienteLunesLibre("2027-02-17", ["2027-02-22", "2027-03-01"])).toBe("2027-03-08");
  });
});

describe("encuesta semanal · resultados", () => {
  it("los porcentajes suman 100", () => {
    expect(porcentajes([1, 1, 1])).toEqual([34, 33, 33]);
    expect(porcentajes([3, 1, 0])).toEqual([75, 25, 0]);
  });
  it("sin respuestas no hay porcentajes ni opción ganadora", () => {
    expect(porcentajes([0, 0, 0])).toBeNull();
    expect(opcionGanadora([0, 0, 0])).toBeNull();
  });
  it("la opción ganadora es la más elegida, y no hay ganadora con empate", () => {
    expect(opcionGanadora([1, 5, 2])).toBe(1);
    expect(opcionGanadora([2, 2, 1])).toBeNull();
  });
});
