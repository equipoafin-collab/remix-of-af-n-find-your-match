import type { Tables } from "@/integrations/supabase/types";
import { normalizarEmail } from "@/lib/disc";
import { estadoVisible } from "@/lib/pagos";

type Pago = Pick<Tables<"pagos">,
  "estado" | "caduca_at" | "stripe_checkout_id" | "stripe_payment_intent" | "email" | "perfil_id" | "fecha">;
type Test = { email: string; created_at: string; perfiles: { id: string }[] };

/** Solo lo cobrado: fuera los enlaces sin pagar o caducados y los reembolsos. */
export const pagosCobrados = <T extends Pago>(pagos: T[]) => pagos.filter((p) => estadoVisible(p) === "pagado");

/**
 * Conversión test DISC → pago, en personas: de quienes hicieron el test, cuántas pagaron ese día o después.
 * Repetir el test o pagar varias veces cuenta una sola vez. El pago se reconoce por la ficha o por el email.
 */
export function conversionDisc(tests: Test[], pagos: Pago[]) {
  const personas = new Map<string, { primerTest: string; fichas: Set<string> }>();
  for (const t of tests) {
    const email = normalizarEmail(t.email);
    const dia = t.created_at.slice(0, 10);
    const persona = personas.get(email) ?? { primerTest: dia, fichas: new Set<string>() };
    if (dia < persona.primerTest) persona.primerTest = dia;
    for (const f of t.perfiles) persona.fichas.add(f.id);
    personas.set(email, persona);
  }

  const cobrados = pagosCobrados(pagos);
  const pagaron = [...personas].filter(([email, { primerTest, fichas }]) =>
    cobrados.some((p) => p.fecha >= primerTest
      && (normalizarEmail(p.email) === email || (p.perfil_id !== null && fichas.has(p.perfil_id))))).length;

  return { personas: personas.size, pagaron, porcentaje: personas.size ? Math.round((pagaron / personas.size) * 100) : null };
}
