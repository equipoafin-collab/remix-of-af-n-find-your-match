// «Lee la mente» (la encuesta semanal) sin test ni registro: validación del formulario, lo que recuerda este
// dispositivo y la descarga de jugadores del panel. Las reglas de verdad las aplica la base de datos (juego_guardar).

import { z } from "zod";
import type { Voto } from "./encuesta";

export type Sexo = "chica" | "chico";

export const PREFIJO_POR_DEFECTO = "+34";

/** Teléfono en formato internacional (+34600000000) o null si no vale. En España: 9 cifras que empiezan por 6, 7, 8 o 9. */
export function normalizarTelefono(prefijo: string, numero: string): string | null {
  const limpio = numero.replace(/[\s().-]/g, "");
  const pre = prefijo.replace(/[\s().-]/g, "").replace(/^00/, "+").replace(/^(?!\+)/, "+");
  const completo = limpio.startsWith("+") ? limpio : limpio.startsWith("00") ? `+${limpio.slice(2)}` : `${pre}${limpio}`;
  if (!/^\+[1-9]\d{7,14}$/.test(completo)) return null;
  if (completo.startsWith("+34") && !/^\+34[6-9]\d{8}$/.test(completo)) return null;
  return completo;
}

const Correo = z.string().trim().toLowerCase().max(255).regex(/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/);

export interface FormularioJugador {
  email: string;
  prefijo: string;
  telefono: string;
  mayorEdad: boolean;
  privacidad: boolean;
  novedades: boolean;
}

export interface DatosJugador {
  email: string;
  telefono: string;
  novedades: boolean;
}

export type ErroresJugador = Partial<Record<"email" | "telefono" | "mayorEdad" | "privacidad", string>>;

/** Correo, teléfono y las dos casillas obligatorias; la de novedades es opcional. */
export function validarJugador(f: FormularioJugador): { datos: DatosJugador | null; errores: ErroresJugador } {
  const errores: ErroresJugador = {};
  const email = Correo.safeParse(f.email);
  const telefono = normalizarTelefono(f.prefijo, f.telefono);
  if (!email.success) errores.email = "Escribe un correo válido.";
  if (!telefono) errores.telefono = "Escribe un teléfono válido, con su prefijo.";
  if (!f.mayorEdad) errores.mayorEdad = "El juego es solo para mayores de 18 años.";
  if (!f.privacidad) errores.privacidad = "Para guardar tu respuesta tienes que aceptar la política de privacidad.";
  const valido = email.success && telefono && f.mayorEdad && f.privacidad;
  return { datos: valido ? { email: email.data, telefono, novedades: f.novedades } : null, errores };
}

// ── Lo que recuerda este dispositivo ───────────────────────────────────────────────────────────────────────────────
// La llave permite votar sin repetir los datos; el servidor nunca devuelve un voto por ella, así que el voto de cada
// pregunta se recuerda aquí para enseñar «respuesta guardada» y, al cierre, si se acertó.

export type VotoLocal = Pick<Voto, "respuesta" | "prediccion_chicos" | "prediccion_chicas"> & { genero: Sexo };

export interface Dispositivo {
  llave: string | null;
  genero: Sexo | null;
  votos: Record<string, VotoLocal>;
}

const CLAVE = "afin-lee-la-mente";
const VACIO: Dispositivo = { llave: null, genero: null, votos: {} };
const esSexo = (v: unknown): v is Sexo => v === "chica" || v === "chico";

export function leerDispositivo(): Dispositivo {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    if (!d || typeof d !== "object") return VACIO;
    const conLlave = typeof d.llave === "string" && esSexo(d.genero);
    return { llave: conLlave ? d.llave : null, genero: conLlave ? d.genero : null, votos: d.votos && typeof d.votos === "object" ? d.votos : {} };
  } catch {
    return VACIO;
  }
}

export function guardarDispositivo(d: Dispositivo) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(d));
  } catch {
    // Sin almacenamiento (modo privado): se juega igual, pero habrá que repetir los datos.
  }
}

/** El voto con la predicción en la columna del grupo que le toca a su sexo. */
export const votoLocal = (genero: Sexo, voto: Pick<Voto, "respuesta" | "prediccion_chicos" | "prediccion_chicas">): VotoLocal => ({
  genero, respuesta: voto.respuesta,
  prediccion_chicos: genero === "chica" ? voto.prediccion_chicos : null,
  prediccion_chicas: genero === "chico" ? voto.prediccion_chicas : null,
});

export const prediccionDe = (v: VotoLocal) => (v.genero === "chica" ? v.prediccion_chicos : v.prediccion_chicas);

// ── Panel: lista de jugadores ──────────────────────────────────────────────────────────────────────────────────────

export interface Jugador {
  id: string;
  created_at: string;
  genero: string;
  email: string;
  telefono: string;
  mayor_edad_at: string;
  privacidad_version: string;
  privacidad_at: string;
  novedades: boolean;
  novedades_at: string | null;
}

export const ETIQUETA_SEXO: Record<string, string> = { chica: "Chica", chico: "Chico" };

const fecha = (iso: string | null) => (iso ? new Date(iso).toLocaleString("es-ES", { timeZone: "Europe/Madrid" }) : "");
/** Entre comillas, y sin dejar que una celda empiece una fórmula en la hoja de cálculo. */
const celda = (v: string) => `"${(/^[=@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

/** CSV para Excel en español: separado por punto y coma, con marca de codificación. */
export function csvJugadores(jugadores: Jugador[]): string {
  const cabecera = ["Fecha", "Sexo", "Correo", "Teléfono", "Mayor de 18 (confirmado)", "Privacidad (versión)", "Privacidad (aceptada)", "Novedades", "Novedades (aceptadas)"];
  const filas = jugadores.map((j) => [
    fecha(j.created_at), ETIQUETA_SEXO[j.genero] ?? j.genero, j.email, j.telefono, fecha(j.mayor_edad_at),
    j.privacidad_version, fecha(j.privacidad_at), j.novedades ? "Sí" : "No", fecha(j.novedades_at),
  ]);
  return "\uFEFF" + [cabecera, ...filas].map((f) => f.map(celda).join(";")).join("\r\n");
}
