import { describe, expect, it } from "vitest";
import { adivina, equipoQueResponde, ganadorDe, JUGADORES_DEMO, masVotadas, porcentajeAciertos, PREGUNTAS_QUIZ, simularRonda, TOTAL_PREGUNTAS } from "../quiz";

describe("quiz en directo · quién responde y quién adivina", () => {
  it("en las impares responden ellas y en las pares, ellos", () => {
    expect([1, 3, 9].map(equipoQueResponde)).toEqual(["chicas", "chicas", "chicas"]);
    expect([2, 4, 10].map(equipoQueResponde)).toEqual(["chicos", "chicos", "chicos"]);
  });
  it("el otro equipo adivina", () => {
    expect(adivina("chico", 1)).toBe(true);
    expect(adivina("chica", 1)).toBe(false);
    expect(adivina("chica", 2)).toBe(true);
    expect(adivina("chico", 2)).toBe(false);
  });
  it("quien es no binario u otro adivina siempre", () => {
    for (const n of [1, 2, 7, 10]) {
      expect(adivina("no_binario", n)).toBe(true);
      expect(adivina("otro", n)).toBe(true);
    }
  });
  it("son 10 preguntas con tres opciones", () => {
    expect(PREGUNTAS_QUIZ).toHaveLength(TOTAL_PREGUNTAS);
    expect(PREGUNTAS_QUIZ.every((p) => p.opciones.length === 3)).toBe(true);
  });
});

describe("quiz en directo · puntos y marcador", () => {
  it("la opción más votada es la que da el punto", () => {
    expect(masVotadas([1, 1, 1, 2, 2, 3])).toEqual([1]);
  });
  it("si hay empate, valen las empatadas", () => {
    expect(masVotadas([1, 1, 2, 2, 3])).toEqual([1, 2]);
    expect(masVotadas([3, 2, 1])).toEqual([1, 2, 3]);
  });
  it("sin respuestas no hay opción más votada", () => {
    expect(masVotadas([])).toEqual([]);
  });
  it("el marcador es el porcentaje de aciertos de cada equipo", () => {
    expect(porcentajeAciertos(2, 4)).toBe(50);
    expect(porcentajeAciertos(4, 6)).toBe(66.7);
    expect(porcentajeAciertos(0, 0)).toBeNull();
  });
  it("gana el equipo con más porcentaje, aunque el otro tenga más gente y más aciertos", () => {
    expect(ganadorDe({ chicas: porcentajeAciertos(3, 5), chicos: porcentajeAciertos(10, 20) })).toBe("chicas");
    expect(ganadorDe({ chicas: 40, chicos: 60 })).toBe("chicos");
    expect(ganadorDe({ chicas: 50, chicos: 50 })).toBe("empate");
    expect(ganadorDe({ chicas: null, chicos: 50 })).toBeNull();
  });
});

describe("demo · equipos simulados", () => {
  const siempre = (v: number) => () => v;
  it("quien adivina suma un punto si coincide con la más votada del otro equipo", () => {
    // Con el azar a 0, el equipo simulado responde siempre la opción 1 y sus compañeros aciertan.
    const ronda = simularRonda(1, "chico", 1, siempre(0));
    expect(ronda.mas_votadas).toEqual([1]);
    expect(ronda.acerte).toBe(true);
    expect(ronda.adivinaba).toBe("chicos");
    expect([ronda.aciertos, ronda.intentos]).toEqual([JUGADORES_DEMO, JUGADORES_DEMO]);
    expect(simularRonda(1, "chico", 2, siempre(0)).acerte).toBe(false);
  });
  it("quien responde no puntúa y quien no contesta no cuenta", () => {
    const responde = simularRonda(1, "chica", 3, siempre(0));
    expect(responde.acerte).toBeNull();
    expect(responde.intentos).toBe(JUGADORES_DEMO);
    const callado = simularRonda(2, "chica", null, siempre(0));
    expect(callado.acerte).toBeNull();
    expect(callado.intentos).toBe(JUGADORES_DEMO - 1);
  });
});
