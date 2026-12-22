// Demo de la encuesta semanal (/encuesta-demo): una pregunta real con votos simulados, una pista de ejemplo y un
// historial de ejemplo. Nada de esto se guarda ni se pide al servidor.

import type { EncuestaHistorial, Voto, VotoSimulado } from "./encuesta";

export const ENCUESTA_DEMO = {
  id: "demo",
  semana: "2027-02-22",
  pregunta: "¿Quién debería escribir después de la primera cita?",
  opciones: ["Ella", "Él", "Quien tenga ganas"],
  abre_at: "2027-02-22T08:00:00Z",
  cierra_at: "2027-02-28T19:00:00Z",
};

export const PISTA_DEMO = "Ellas y ellos no están contestando lo mismo… y uno de los dos grupos se está equivocando bastante con el otro.";

/** Reparte recuentos por opción en una lista de opciones (1-3). */
const repartir = (recuento: number[]) => recuento.flatMap((n, i) => Array<number>(n).fill(i + 1));

/** 40 chicas y 40 chicos simulados, siempre los mismos para que la demo se pueda repetir. */
export function votosDemo(): VotoSimulado[] {
  const respuestasChicas = repartir([6, 20, 14]);
  const creenDeEllos = repartir([18, 8, 14]);
  const respuestasChicos = repartir([9, 12, 19]);
  const creenDeEllas = repartir([5, 21, 14]);
  return [
    ...respuestasChicas.map((respuesta, i) => ({ genero: "chica", respuesta, prediccion_chicos: creenDeEllos[i], prediccion_chicas: null })),
    ...respuestasChicos.map((respuesta, i) => ({ genero: "chico", respuesta, prediccion_chicos: null, prediccion_chicas: creenDeEllas[i] })),
  ];
}

/** Dos semanas anteriores de ejemplo, para enseñar cómo queda el historial en «Mi perfil». */
export function historialDemo(genero: "chica" | "chico", votoDeEstaSemana: Voto): EncuestaHistorial[] {
  const anterior = (semana: string, pregunta: string, opciones: string[], respuesta: number, prediccion: number, acierto: boolean): EncuestaHistorial => ({
    id: `demo-${semana}`, semana, pregunta, opciones, cierra_at: `${semana}T19:00:00Z`, cerrada: true,
    voto: genero === "chica"
      ? { respuesta, prediccion_chicos: prediccion, prediccion_chicas: null, acierto_chicos: acierto }
      : { respuesta, prediccion_chicos: null, prediccion_chicas: prediccion, acierto_chicas: acierto },
  });
  return [
    { ...ENCUESTA_DEMO, cerrada: true, voto: votoDeEstaSemana },
    anterior("2027-02-15", "¿Se paga a medias en la primera cita?", ["Sí", "Paga quien invita", "Por turnos"], 1, 2, true),
    anterior("2027-02-08", "¿Cuánto tardas en contestar si alguien te gusta?", ["Al momento", "Unas horas", "Al día siguiente"], 2, 1, false),
  ];
}
