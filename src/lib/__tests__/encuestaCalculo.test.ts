import { describe, expect, it } from "vitest";
import { calcularResultado, porcentajesEncuesta, resumenHistorial, votoConAciertos, type VotoSimulado } from "../encuesta";
import { historialDemo, votosDemo } from "../encuestaDemo";

const grupo = (genero: "chica" | "chico", respuestas: number[], predicciones: number[]): VotoSimulado[] =>
  respuestas.map((respuesta, i) => ({
    genero, respuesta,
    prediccion_chicos: genero === "chica" ? predicciones[i] : null,
    prediccion_chicas: genero === "chico" ? predicciones[i] : null,
  }));
const veces = (n: number, valor: number) => Array<number>(n).fill(valor);

describe("cálculo del resultado de la encuesta (mismas reglas que el servidor)", () => {
  it("los porcentajes son enteros y suman 100", () => {
    expect(porcentajesEncuesta([1, 1, 1])).toEqual([34, 33, 33]);
    expect(porcentajesEncuesta([6, 20, 14])).toEqual([15, 50, 35]);
    expect(porcentajesEncuesta([0, 0, 0])).toBeNull();
  });

  it("gana el grupo con más aciertos sobre la opción más votada del otro", () => {
    const r = calcularResultado(votosDemo());
    expect(r.chicas.mas_votadas).toEqual([2]);
    expect(r.chicos.mas_votadas).toEqual([3]);
    expect(r.chicas.aciertos_pct).toBe(35);
    expect(r.chicos.aciertos_pct).toBe(52.5);
    expect(r.ganador).toBe("chicos");
  });

  it("si la opción más votada empata, vale cualquiera de las empatadas", () => {
    const votos = [
      ...grupo("chica", [...veces(15, 1), ...veces(15, 2)], veces(30, 3)),
      ...grupo("chico", veces(30, 3), [...veces(15, 1), ...veces(15, 2)]),
    ];
    const r = calcularResultado(votos);
    expect(r.chicas.mas_votadas).toEqual([1, 2]);
    expect(r.chicos.aciertos_pct).toBe(100);
    expect(r.ganador).toBe("empate");
  });

  it("con menos de 30 respuestas en un grupo no hay porcentajes de ese grupo ni ganador", () => {
    const r = calcularResultado([...grupo("chica", veces(29, 1), veces(29, 1)), ...grupo("chico", veces(30, 1), veces(30, 1))]);
    expect(r.chicas).toEqual({ suficientes: false, porcentajes: null, mas_votadas: null, creen_del_otro: null, aciertos_pct: null });
    expect(r.chicos.porcentajes).toEqual([100, 0, 0]);
    expect(r.chicos.aciertos_pct).toBeNull();
    expect(r.ganador).toBeNull();
  });

  it("mi acierto, mi racha y mi Radar", () => {
    const r = calcularResultado(votosDemo());
    const acierta = votoConAciertos({ respuesta: 2, prediccion_chicos: 3, prediccion_chicas: null }, r);
    expect(acierta.acierto_chicos).toBe(true);
    const falla = votoConAciertos({ respuesta: 2, prediccion_chicos: 1, prediccion_chicas: null }, r);
    expect(falla.acierto_chicos).toBe(false);
    const resumen = resumenHistorial(historialDemo("chica", acierta));
    expect(resumen.racha).toBe(3);
    expect(resumen.radar).toEqual({ aciertos: 2, evaluadas: 3, porcentaje: 67 });
  });
});
