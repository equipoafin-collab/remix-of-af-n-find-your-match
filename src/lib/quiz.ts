// Quiz en directo «Ellas contra ellos»: reglas del juego (las mismas que aplica el servidor), lo que devuelven
// mi_quiz() y quiz_admin(), y la partida simulada de la demo.
import type { DatoQueFalta } from "./encuesta";

/** Dirección del quiz en directo (/quiz es el test DISC). */
export const RUTA_QUIZ = "/quiz-en-directo";
export const TOTAL_PREGUNTAS = 10;
export const SEGUNDOS_PREGUNTA = 15;
export const MINIMO_POR_EQUIPO = 5;

export type Equipo = "chicas" | "chicos";
export type GanadorQuiz = Equipo | "empate" | null;

export interface PreguntaQuiz {
  pregunta: string;
  opciones: string[];
}

/** Las preguntas con las que nace el quiz (el equipo las edita en el panel) y las de la demo. */
export const PREGUNTAS_QUIZ: PreguntaQuiz[] = [
  { pregunta: "¿Plan cerrado o improvisar?", opciones: ["Plan cerrado", "Improvisar", "Un poco de cada"] },
  { pregunta: "¿Mensaje o llamada?", opciones: ["Mensaje", "Llamada", "Nota de voz"] },
  { pregunta: "¿Qué enamora más?", opciones: ["El humor", "La mirada", "La conversación"] },
  { pregunta: "¿Plan de domingo?", opciones: ["Sofá y peli", "Salir a comer", "Escapada"] },
  { pregunta: "¿Qué perdonas antes?", opciones: ["Llegar tarde", "Olvidar una fecha", "Contestar tarde"] },
  { pregunta: "¿Primer beso?", opciones: ["En la primera cita", "En la segunda", "Cuando surja"] },
  { pregunta: "¿Qué miras primero?", opciones: ["La sonrisa", "Los ojos", "Cómo viste"] },
  { pregunta: "¿Mejor detalle?", opciones: ["Que se acuerde de algo", "Una sorpresa", "Que te escuche"] },
  { pregunta: "¿Conocer a la familia?", opciones: ["Cuanto antes", "A los pocos meses", "Sin prisa"] },
  { pregunta: "¿Viaje juntos?", opciones: ["Playa", "Ciudad", "Montaña"] },
];

export const equipoDe = (genero: string | null | undefined): Equipo | null =>
  genero === "chica" ? "chicas" : genero === "chico" ? "chicos" : null;

/** En las preguntas impares responden ellas lo que piensan; en las pares, ellos. */
export const equipoQueResponde = (numero: number): Equipo => (numero % 2 === 1 ? "chicas" : "chicos");

/** Adivina quien no es del equipo que responde: el otro equipo y quien es no binario u otro (siempre). */
export const adivina = (genero: string | null | undefined, numero: number) => equipoDe(genero) !== equipoQueResponde(numero);

/** La opción más votada; con empate, todas las empatadas. Sin respuestas, ninguna. */
export function masVotadas(respuestas: number[]): number[] {
  const recuento = new Map<number, number>();
  for (const r of respuestas) recuento.set(r, (recuento.get(r) ?? 0) + 1);
  const maximo = Math.max(0, ...recuento.values());
  return [...recuento].filter(([, c]) => c === maximo).map(([o]) => o).sort((a, b) => a - b);
}

/** Marcador de un equipo: porcentaje de aciertos con un decimal, para que sea justo aunque haya más gente en uno. */
export const porcentajeAciertos = (aciertos: number, intentos: number) => (intentos > 0 ? Math.round((1000 * aciertos) / intentos) / 10 : null);

export interface Marcador {
  chicas: number | null;
  chicos: number | null;
}

export function ganadorDe(marcador: Marcador): GanadorQuiz {
  if (marcador.chicas === null || marcador.chicos === null) return null;
  return marcador.chicas > marcador.chicos ? "chicas" : marcador.chicos > marcador.chicas ? "chicos" : "empate";
}

export const titularGanadorQuiz = (ganador: GanadorQuiz) =>
  ganador === "chicas" ? "Ganan ellas" : ganador === "chicos" ? "Ganan ellos" : ganador === "empate" ? "Empate" : "Partida sin ganador";

export const NOMBRE_EQUIPO: Record<Equipo, string> = { chicas: "ellas", chicos: "ellos" };

/** «62 %» o «66,7 %»; sin dato, una raya. */
export const pctQuiz = (n: number | null) => (n === null ? "—" : `${Number.isInteger(n) ? n : n.toFixed(1).replace(".", ",")} %`);

/** Lo que ve una persona de una partida: nunca respuestas ajenas, solo la opción más votada. */
export interface VistaPartida {
  fase: "sala" | "pregunta" | "resultado" | "final";
  minimo: number;
  conectados: { chicas: number; chicos: number };
  numero: number;
  total: number;
  pregunta: string | null;
  opciones: string[];
  responde: Equipo | null;
  inicio: string | null;
  fin: string | null;
  mi_respuesta: number | null;
  mas_votadas: number[] | null;
  acerte: boolean | null;
  marcador: Marcador;
  mis_puntos: { aciertos: number; intentos: number };
  ganador: GanadorQuiz;
}

export type MiQuiz =
  | { publicado: false }
  | {
      publicado: true;
      estado: "sin_sesion" | "necesita_enlace" | "sin_test" | "faltan_datos" | "menor" | "ok";
      faltan: DatoQueFalta[];
      /** Hora del servidor al responder: el reloj de la pregunta es el suyo. */
      ahora: string;
      genero?: string | null;
      nombre?: string | null;
      /** Está viendo el final de una partida y puede volver a la sala. */
      puede_entrar?: boolean;
      partida?: VistaPartida | null;
    };

export interface QuizAdmin {
  publicado: boolean;
  ahora: string;
  minimo: number;
  conectados: { chicas: number; chicos: number; otros: number };
  fase: "sala" | "pregunta" | "resultado";
  /** 0 mientras no hay partida empezada. */
  numero: number;
  total: number;
  inicio: string | null;
  fin: string | null;
  marcador: Marcador;
}

export interface PartidaJugada {
  id: string;
  fecha: string;
  aciertos: number;
  intentos: number;
  ganador: GanadorQuiz;
}

const MENSAJES: Record<string, string> = {
  faltan_jugadores: "Todavía no hay 5 personas conectadas en cada equipo.",
  pregunta_en_curso: "La pregunta sigue abierta: espera a que se acabe el tiempo.",
  no_hay_mas_preguntas: "Era la última pregunta: pulsa «Terminar».",
  partida_en_curso: "Ya hay una partida en marcha.",
  sin_partida: "Ahora mismo no hay ninguna partida en marcha.",
  quiz_oculto: "El quiz está oculto: publícalo primero.",
  fuera_de_tiempo: "Se acabó el tiempo de esta pregunta.",
  faltan_preguntas: "Faltan preguntas: tiene que haber 10.",
  solo_equipo: "Solo el equipo de Afín puede hacer esto.",
  correo_no_verificado: "Entra con el enlace de tu correo para poder jugar.",
};

export const mensajeQuiz = (error: unknown, porDefecto: string) => {
  const texto = error instanceof Error ? error.message : typeof error === "object" && error && "message" in error ? String((error as { message: unknown }).message) : "";
  return Object.entries(MENSAJES).find(([codigo]) => texto.includes(codigo))?.[1] ?? porDefecto;
};

// --- Demo: una sola persona juega contra equipos simulados. Nada sale del navegador. -------------------------------

export const JUGADORES_DEMO = 6;
const ACIERTO_SIMULADO = 0.55;

export interface RondaDemo {
  mas_votadas: number[];
  acerte: boolean | null;
  /** Aciertos e intentos que suma el equipo que adivinaba. */
  adivinaba: Equipo;
  aciertos: number;
  intentos: number;
}

/** Cierra una pregunta de la demo: el equipo que responde y los compañeros de quien juega son simulados. */
export function simularRonda(numero: number, genero: "chica" | "chico", miRespuesta: number | null, azar: () => number = Math.random): RondaDemo {
  const responde = equipoQueResponde(numero);
  const adivinaba: Equipo = responde === "chicas" ? "chicos" : "chicas";
  const yoRespondo = equipoDe(genero) === responde;
  const favorita = 1 + Math.floor(azar() * 3);
  const simulada = () => (azar() < 0.5 ? favorita : 1 + Math.floor(azar() * 3));
  const respuestas = Array.from({ length: JUGADORES_DEMO - (yoRespondo ? 1 : 0) }, simulada);
  if (yoRespondo && miRespuesta !== null) respuestas.push(miRespuesta);
  const top = masVotadas(respuestas);

  let aciertos = 0;
  let intentos = 0;
  for (let i = 0; i < JUGADORES_DEMO - (yoRespondo ? 0 : 1); i += 1) {
    intentos += 1;
    if (azar() < ACIERTO_SIMULADO) aciertos += 1;
  }
  let acerte: boolean | null = null;
  if (!yoRespondo && miRespuesta !== null) {
    acerte = top.includes(miRespuesta);
    intentos += 1;
    if (acerte) aciertos += 1;
  }
  return { mas_votadas: top, acerte, adivinaba, aciertos, intentos };
}
