// Encuesta semanal «Ellas contra ellos» (/encuesta): quién predice a quién, porcentajes y fechas en hora de Madrid.

import type { ResultadoEncuesta } from "./correosEncuesta";

export type { ResultadoEncuesta, ResultadoGrupo } from "./correosEncuesta";

export type Grupo = "chicos" | "chicas";

export const ETIQUETA_GRUPO: Record<Grupo, string> = { chicos: "los chicos", chicas: "las chicas" };

/** Una chica predice a los chicos, un chico a las chicas, y quien es no binario u otro, a los dos grupos. */
export function gruposAPredecir(genero: string | null): Grupo[] {
  if (genero === "chica") return ["chicos"];
  if (genero === "chico") return ["chicas"];
  return genero ? ["chicos", "chicas"] : [];
}

export interface Voto {
  respuesta: number;
  prediccion_chicos: number | null;
  prediccion_chicas: number | null;
  /** Solo con la encuesta cerrada: si acertó cada predicción; null si aún no se sabe (pocas respuestas de ese grupo). */
  acierto_chicos?: boolean | null;
  acierto_chicas?: boolean | null;
  updated_at?: string;
}

export type Acierto = "acierto" | "fallo" | "pendiente";

/** Cómo le fue a cada predicción de un voto ya cerrado (quien predice a los dos grupos tiene dos). */
export function aciertosDe(voto: Voto): { grupo: Grupo; prediccion: number; acierto: Acierto }[] {
  const estado = (a: boolean | null | undefined): Acierto => (a === true ? "acierto" : a === false ? "fallo" : "pendiente");
  return [
    ...(voto.prediccion_chicos ? [{ grupo: "chicos" as const, prediccion: voto.prediccion_chicos, acierto: estado(voto.acierto_chicos) }] : []),
    ...(voto.prediccion_chicas ? [{ grupo: "chicas" as const, prediccion: voto.prediccion_chicas, acierto: estado(voto.acierto_chicas) }] : []),
  ];
}

/** El voto vale cuando lleva la respuesta propia y una predicción por cada grupo que le toca. */
export function votoCompleto(genero: string | null, voto: Partial<Voto>): boolean {
  const valida = (n: number | null | undefined) => n === 1 || n === 2 || n === 3;
  const grupos = gruposAPredecir(genero);
  return grupos.length > 0 && valida(voto.respuesta) && grupos.every((g) => valida(g === "chicos" ? voto.prediccion_chicos : voto.prediccion_chicas));
}

export type EstadoEncuesta = "programada" | "abierta" | "cerrada";

/** Abre a su hora (incluida) y cierra a la suya (excluida). */
export function estadoEncuesta(abreAt: string, cierraAt: string, ahora = new Date()): EstadoEncuesta {
  if (ahora < new Date(abreAt)) return "programada";
  return ahora < new Date(cierraAt) ? "abierta" : "cerrada";
}

const PARTES = new Intl.DateTimeFormat("es-ES", {
  timeZone: "Europe/Madrid", weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

/** «lunes 22 de febrero de 2027 a las 09:00», siempre en hora de Madrid. */
export function fechaHoraMadrid(iso: string): string {
  const p = Object.fromEntries(PARTES.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.weekday} ${p.day} de ${p.month} de ${p.year} a las ${p.hour}:${p.minute}`;
}

/** Suma días a una fecha AAAA-MM-DD sin depender de la zona horaria del navegador. */
export function sumarDias(dia: string, dias: number): string {
  const d = new Date(`${dia}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export const esLunes = (dia: string) => /^\d{4}-\d{2}-\d{2}$/.test(dia) && new Date(`${dia}T00:00:00Z`).getUTCDay() === 1;

/** Lunes de la semana de `dia` (AAAA-MM-DD). */
export function lunesDe(dia: string): string {
  const diaSemana = new Date(`${dia}T00:00:00Z`).getUTCDay();
  return sumarDias(dia, -((diaSemana + 6) % 7));
}

/** Primer lunes sin pregunta, desde la semana que viene. */
export function siguienteLunesLibre(hoy: string, ocupados: string[]): string {
  let lunes = sumarDias(lunesDe(hoy), 7);
  while (ocupados.includes(lunes)) lunes = sumarDias(lunes, 7);
  return lunes;
}

export interface EncuestaAbierta {
  id: string;
  pregunta: string;
  opciones: string[];
  abre_at: string;
  cierra_at: string;
  mi_voto: Voto | null;
}

export interface EncuestaCerrada {
  id: string;
  pregunta: string;
  opciones: string[];
  cierra_at: string;
  mi_voto: Voto | null;
  /** Calculado en el servidor al cierre; nunca recuentos. */
  resultado: ResultadoEncuesta | null;
}

export type DatoQueFalta = "fecha_nacimiento" | "genero";

export interface MiEncuesta {
  estado: "sin_sesion" | "necesita_enlace" | "sin_test" | "faltan_datos" | "menor" | "ok";
  faltan: DatoQueFalta[];
  genero: string | null;
  nombre: string | null;
  siguiente_abre_at: string | null;
  abierta: EncuestaAbierta | null;
  cerradas: EncuestaCerrada[];
}

export interface EncuestaAdmin {
  id: string;
  semana: string;
  pregunta: string;
  opciones: string[];
  abre_at: string;
  cierra_at: string;
  chicas: number;
  chicos: number;
  otros: number;
  /** Pista del miércoles, escrita por el equipo. */
  pista: string | null;
  pista_aprobada_at: string | null;
  /** Ayuda para escribir la pista, sin porcentajes; null si la pregunta aún no ha abierto. */
  sugerencia: { suficientes: boolean; acierta_menos: "chicas" | "chicos" | "igual" | null } | null;
}

export interface EncuestaHistorial {
  id: string;
  semana: string;
  pregunta: string;
  opciones: string[];
  cierra_at: string;
  cerrada: boolean;
  voto: Voto;
}

/** «Mi perfil»: mis encuestas, mi racha de semanas seguidas votando y mi «Radar» (porcentaje de aciertos). */
export interface MiHistorial {
  racha: number;
  radar: { aciertos: number; evaluadas: number; porcentaje: number } | null;
  historial: EncuestaHistorial[];
}

const MENSAJES: Record<string, string> = {
  encuesta_cerrada: "Esta encuesta ya ha cerrado.",
  correo_no_verificado: "Entra con el enlace de tu correo para poder votar.",
  no_autenticado: "Entra con el enlace de tu correo para poder votar.",
  sin_perfil: "Antes de votar necesitamos tu test.",
  faltan_datos: "Nos falta algún dato tuyo antes de votar.",
  menor_de_edad: "La encuesta es solo para mayores de 18 años.",
  fecha_nacimiento_no_valida: "Revisa la fecha de nacimiento.",
  genero_no_valido: "Elige una de las opciones de género.",
  prediccion_no_valida: "Te falta alguna predicción.",
  respuesta_no_valida: "Elige tu respuesta.",
  semana_ocupada: "Esa semana ya tiene una pregunta. Elige otro lunes.",
  semana_pasada: "Esa semana ya ha terminado. Elige un lunes posterior.",
  semana_no_es_lunes: "La semana tiene que empezar en lunes.",
  encuesta_con_votos: "Esta pregunta ya tiene votos: solo se puede corregir el texto de la pregunta.",
  pregunta_no_valida: "Escribe la pregunta (entre 5 y 200 caracteres).",
  opciones_no_validas: "Escribe tres opciones distintas, de hasta 60 caracteres.",
  pista_no_valida: "La pista no puede pasar de 400 caracteres.",
  solo_admin: "Solo el equipo de Afín puede cambiar las preguntas.",
};

/** Mensaje para la persona a partir del código que devuelve la base de datos. */
export const mensajeEncuesta = (error: unknown, porDefecto: string) => {
  const texto = error instanceof Error ? error.message : typeof error === "object" && error && "message" in error ? String((error as { message: unknown }).message) : "";
  return Object.entries(MENSAJES).find(([codigo]) => texto.includes(codigo))?.[1] ?? porDefecto;
};
