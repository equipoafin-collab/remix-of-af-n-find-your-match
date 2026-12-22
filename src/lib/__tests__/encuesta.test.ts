import { describe, expect, it } from "vitest";
import { aciertosDe, esLunes, estadoEncuesta, fechaHoraMadrid, gruposAPredecir, lunesDe, siguienteLunesLibre, votoCompleto } from "../encuesta";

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

describe("encuesta semanal · mis aciertos", () => {
  it("una chica tiene una predicción, sobre los chicos", () => {
    expect(aciertosDe({ respuesta: 1, prediccion_chicos: 2, prediccion_chicas: null, acierto_chicos: true, acierto_chicas: null }))
      .toEqual([{ grupo: "chicos", prediccion: 2, acierto: "acierto" }]);
  });
  it("quien es no binario u otro ve sus dos predicciones, cada una con su acierto", () => {
    expect(aciertosDe({ respuesta: 3, prediccion_chicos: 2, prediccion_chicas: 3, acierto_chicos: true, acierto_chicas: false }))
      .toEqual([{ grupo: "chicos", prediccion: 2, acierto: "acierto" }, { grupo: "chicas", prediccion: 3, acierto: "fallo" }]);
  });
  it("si el otro grupo no llegó al mínimo de respuestas, el acierto queda pendiente", () => {
    expect(aciertosDe({ respuesta: 1, prediccion_chicos: null, prediccion_chicas: 1, acierto_chicas: null })[0].acierto).toBe("pendiente");
  });
});

describe("aciertos del reto", () => {
  it("cuenta las preguntas acertadas de tres y deja fuera las que aún no se pueden valorar", async () => {
    const { aciertosDelReto } = await import("@/lib/encuesta");
    const v = (a: boolean | null) => ({ respuesta: 1, prediccion_chicos: 2, prediccion_chicas: null, acierto_chicos: a });
    expect(aciertosDelReto([v(true), v(false), v(true)])).toEqual({ aciertos: 2, sabidas: 3, total: 3 });
    expect(aciertosDelReto([v(true), v(null), null])).toEqual({ aciertos: 1, sabidas: 1, total: 3 });
  });
});
