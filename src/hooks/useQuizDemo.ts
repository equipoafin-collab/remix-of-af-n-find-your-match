import { useCallback, useEffect, useRef, useState } from "react";
import {
  ganadorDe, JUGADORES_DEMO, MINIMO_POR_EQUIPO, porcentajeAciertos, PREGUNTAS_QUIZ, SEGUNDOS_PREGUNTA, simularRonda, TOTAL_PREGUNTAS,
  equipoQueResponde, type Equipo, type VistaPartida,
} from "@/lib/quiz";

type Cuenta = { aciertos: number; intentos: number };
type Estado = Pick<VistaPartida, "fase" | "numero" | "inicio" | "fin" | "mi_respuesta" | "mas_votadas" | "acerte"> & {
  equipos: Record<Equipo, Cuenta>;
  mios: Cuenta;
};

const PREPARACION_MS = 3000;
const INICIAL: Estado = {
  fase: "sala", numero: 0, inicio: null, fin: null, mi_respuesta: null, mas_votadas: null, acerte: null,
  equipos: { chicas: { aciertos: 0, intentos: 0 }, chicos: { aciertos: 0, intentos: 0 } },
  mios: { aciertos: 0, intentos: 0 },
};

const pregunta = (numero: number): Partial<Estado> => {
  const inicio = Date.now() + PREPARACION_MS;
  return {
    fase: "pregunta", numero, inicio: new Date(inicio).toISOString(), fin: new Date(inicio + SEGUNDOS_PREGUNTA * 1000).toISOString(),
    mi_respuesta: null, mas_votadas: null, acerte: null,
  };
};

/** Demo del quiz: la misma partida, con equipos simulados y sin guardar nada. Quien juega lleva también los botones. */
export function useQuizDemo(genero: "chica" | "chico") {
  const [estado, setEstado] = useState<Estado>(INICIAL);
  const generoRef = useRef(genero);
  generoRef.current = genero;

  // Al acabarse el tiempo, se cierra la pregunta con las respuestas simuladas.
  const { fase, fin } = estado;
  useEffect(() => {
    if (fase !== "pregunta" || !fin) return;
    const temporizador = window.setTimeout(() => {
      setEstado((e) => {
        if (e.fase !== "pregunta") return e;
        const ronda = simularRonda(e.numero, generoRef.current, e.mi_respuesta);
        const equipo = e.equipos[ronda.adivinaba];
        return {
          ...e, fase: "resultado", mas_votadas: ronda.mas_votadas, acerte: ronda.acerte,
          equipos: { ...e.equipos, [ronda.adivinaba]: { aciertos: equipo.aciertos + ronda.aciertos, intentos: equipo.intentos + ronda.intentos } },
          mios: ronda.acerte === null ? e.mios : { aciertos: e.mios.aciertos + (ronda.acerte ? 1 : 0), intentos: e.mios.intentos + 1 },
        };
      });
    }, Math.max(0, new Date(fin).getTime() - Date.now()));
    return () => window.clearTimeout(temporizador);
  }, [fase, fin]);

  const empezar = useCallback(() => setEstado({ ...INICIAL, ...pregunta(1) }), []);
  const siguiente = useCallback(
    () => setEstado((e) => (e.fase !== "resultado" ? e : e.numero >= TOTAL_PREGUNTAS ? { ...e, fase: "final" } : { ...e, ...pregunta(e.numero + 1) })),
    [],
  );
  const responder = useCallback((opcion: number) => {
    setEstado((e) => {
      const ahora = Date.now();
      if (e.fase !== "pregunta" || !e.inicio || !e.fin || ahora < new Date(e.inicio).getTime() || ahora >= new Date(e.fin).getTime()) return e;
      // En la demo no hay que esperar a nadie: al responder, la pregunta se cierra en un par de segundos.
      const fin = Math.min(new Date(e.fin).getTime(), ahora + 2000);
      return { ...e, mi_respuesta: opcion, fin: new Date(fin).toISOString() };
    });
  }, []);
  const reiniciar = useCallback(() => setEstado(INICIAL), []);

  const marcador = {
    chicas: porcentajeAciertos(estado.equipos.chicas.aciertos, estado.equipos.chicas.intentos),
    chicos: porcentajeAciertos(estado.equipos.chicos.aciertos, estado.equipos.chicos.intentos),
  };
  const enJuego = estado.fase === "pregunta" || estado.fase === "resultado";
  const vista: VistaPartida = {
    fase: estado.fase, minimo: MINIMO_POR_EQUIPO, conectados: { chicas: JUGADORES_DEMO, chicos: JUGADORES_DEMO },
    numero: estado.numero, total: TOTAL_PREGUNTAS,
    pregunta: enJuego ? PREGUNTAS_QUIZ[estado.numero - 1].pregunta : null,
    opciones: enJuego ? PREGUNTAS_QUIZ[estado.numero - 1].opciones : [],
    responde: enJuego ? equipoQueResponde(estado.numero) : null,
    inicio: estado.inicio, fin: estado.fin, mi_respuesta: estado.mi_respuesta, mas_votadas: estado.mas_votadas, acerte: estado.acerte,
    marcador, mis_puntos: estado.mios, ganador: estado.fase === "final" ? ganadorDe(marcador) : null,
  };
  return { vista, empezar, siguiente, responder, reiniciar };
}
