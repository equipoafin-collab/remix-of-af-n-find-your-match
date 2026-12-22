// Test DISC (/quiz) y «Mi perfil» (/mi-perfil): edad mínima, género y lo que devuelve mi_perfil_disc().
import type { DiscType } from "./disc";

export const EDAD_MINIMA = 18;

/** Fecha local en formato AAAA-MM-DD. */
export const fechaLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Años cumplidos en `hoy` por quien nació en `nacimiento` (AAAA-MM-DD); null si la fecha no vale. */
export function edadCumplida(nacimiento: string, hoy = new Date()): number | null {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(nacimiento);
  if (!partes) return null;
  const [anio, mes, dia] = [Number(partes[1]), Number(partes[2]), Number(partes[3])];
  const fecha = new Date(anio, mes - 1, dia);
  if (fecha.getFullYear() !== anio || fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) return null;
  if (nacimiento > fechaLocal(hoy)) return null;
  let edad = hoy.getFullYear() - anio;
  if (hoy.getMonth() + 1 < mes || (hoy.getMonth() + 1 === mes && hoy.getDate() < dia)) edad -= 1;
  return edad > 120 ? null : edad;
}

/** El test es solo para mayores de 18 años (el servidor lo vuelve a comprobar). */
export const esMayorDeEdad = (nacimiento: string, hoy = new Date()) => {
  const edad = edadCumplida(nacimiento, hoy);
  return edad !== null && edad >= EDAD_MINIMA;
};

export const GENEROS = [
  { valor: "chica", etiqueta: "Chica" },
  { valor: "chico", etiqueta: "Chico" },
  { valor: "no_binario", etiqueta: "No binario" },
  { valor: "otro", etiqueta: "Otro" },
] as const;

export type Genero = (typeof GENEROS)[number]["valor"];

export const etiquetaGenero = (valor: string | null) => GENEROS.find((g) => g.valor === valor)?.etiqueta ?? "—";

export interface PerfilDisc {
  nombre: string | null;
  email: string;
  fecha_nacimiento: string | null;
  genero: string | null;
  consentimiento_datos_at: string | null;
  consentimiento_datos_version: string | null;
  consentimiento_correos: boolean;
  consentimiento_correos_at: string | null;
  consentimiento_correos_version: string | null;
  consentimiento_correos_retirado_at: string | null;
  borrado_solicitado_at: string | null;
}

export interface ResultadoPerfilDisc {
  created_at: string;
  primary_style: DiscType;
  secondary_style: DiscType;
  percent_d: number;
  percent_i: number;
  percent_s: number;
  percent_c: number;
}

export type MiPerfilDisc =
  | { estado: "necesita_enlace" }
  | { estado: "sin_test" }
  | { estado: "ok"; perfil: PerfilDisc; resultado: ResultadoPerfilDisc | null };
