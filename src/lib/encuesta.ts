// Encuesta semanal «Ellas contra ellos» (/encuesta): quién predice a quién, porcentajes y fechas en hora de Madrid.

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
  updated_at?: string;
}

/** El voto vale cuando lleva la respuesta propia y una predicción por cada grupo que le toca. */
export function votoCompleto(genero: string | null, voto: Partial<Voto>): boolean {
  const valida = (n: number | null | undefined) => n === 1 || n === 2 || n === 3;
  const grupos = gruposAPredecir(genero);
  return grupos.length > 0 && valida(voto.respuesta) && grupos.every((g) => valida(g === "chicos" ? voto.prediccion_chicos : voto.prediccion_chicas));
}

/** Porcentajes enteros que suman 100 (reparto por mayor resto); null si nadie ha respondido. */
export function porcentajes(recuento: number[]): number[] | null {
  const total = recuento.reduce((a, b) => a + b, 0);
  if (total <= 0) return null;
  const exactos = recuento.map((n) => (n * 100) / total);
  const enteros = exactos.map(Math.floor);
  let resto = 100 - enteros.reduce((a, b) => a + b, 0);
  const orden = exactos.map((v, i) => ({ i, decimal: v - Math.floor(v) })).sort((a, b) => b.decimal - a.decimal || a.i - b.i);
  for (const { i } of orden) {
    if (resto <= 0) break;
    enteros[i] += 1;
    resto -= 1;
  }
  return enteros;
}

/** Posición (0-2) de la opción más elegida; null si nadie ha respondido o hay empate en cabeza. */
export function opcionGanadora(recuento: number[]): number | null {
  const maximo = Math.max(...recuento);
  if (!(maximo > 0) || recuento.filter((n) => n === maximo).length > 1) return null;
  return recuento.indexOf(maximo);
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

export interface Resultados {
  respuestas: { chicas: number[]; chicos: number[]; otros: number[] };
  predicciones: { sobre_chicos: number[]; sobre_chicas: number[] };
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
  resultados: Resultados | null;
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
  solo_admin: "Solo el equipo de Afín puede cambiar las preguntas.",
};

/** Mensaje para la persona a partir del código que devuelve la base de datos. */
export const mensajeEncuesta = (error: unknown, porDefecto: string) => {
  const texto = error instanceof Error ? error.message : typeof error === "object" && error && "message" in error ? String((error as { message: unknown }).message) : "";
  return Object.entries(MENSAJES).find(([codigo]) => texto.includes(codigo))?.[1] ?? porDefecto;
};
