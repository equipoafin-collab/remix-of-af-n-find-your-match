import { useQuery } from "@tanstack/react-query";
import { llamarFuncion } from "./accesoCliente";

// F7.1 · Elegir plan y pagar antes del cuestionario (Edge Function pública pago-web).
export type PlanWeb = "esencial" | "premium";

export interface Precios {
  meses: number;
  /** Euros al mes con IVA incluido. */
  precioMes: Record<PlanWeb, number>;
}

export type EstadoPago =
  | { pagado: false }
  | { pagado: true; nombre: string; email: string; telefono: string; /** Ya envió el cuestionario. */ enviado: boolean; /** Hay un test DISC con su email. */ disc: boolean; session_id: string };

const llamar = <T>(body: Record<string, string>) => llamarFuncion<T>("pago-web", body, "No se pudo conectar con el pago.");

export const usePrecios = () =>
  useQuery({ queryKey: ["precios-web"], queryFn: () => llamar<Precios>({ accion: "precios" }), retry: 1, staleTime: Infinity });

/** Dirección de Stripe para pagar el plan. */
export const crearPagoWeb = (datos: { plan: PlanWeb; nombre: string; email: string; telefono: string }) =>
  llamar<{ enlace: string }>({ accion: "crear", ...datos });

/** El pago con el que vuelve de Stripe: /perfil?pago=<llave>. */
export const useEstadoPago = (llave: string) =>
  useQuery({ queryKey: ["pago-web", llave], queryFn: () => llamar<EstadoPago>({ accion: "estado", pago: llave }), enabled: !!llave, retry: false, staleTime: Infinity });

/** Permiso de un solo uso para subir la foto del cuestionario; solo con el pago cobrado y el cuestionario sin enviar. */
export const pedirSubidaFoto = (llave: string, tipo: string) => llamarFuncion<{ ruta: string; token: string }>("foto-cuestionario", { pago: llave, tipo }, "No se pudo subir la foto.");
