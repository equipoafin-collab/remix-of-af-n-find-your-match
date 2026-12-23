import { describe, expect, it } from "vitest";
import { conversionDisc, pagosCobrados } from "@/lib/embudo";

const pago = (cambios = {}) => ({
  estado: "pagado" as const, caduca_at: null, stripe_checkout_id: null, stripe_payment_intent: null,
  email: "ana@ejemplo.es", perfil_id: null, fecha: "2026-12-10", ...cambios,
});
const test = (email: string, cambios = {}) => ({ email, created_at: "2026-12-01T10:00:00Z", perfiles: [], ...cambios });

describe("pagosCobrados", () => {
  it("deja fuera los pendientes, caducados y reembolsados", () => {
    const pagos = [pago(), pago({ estado: "pendiente" }), pago({ estado: "caducado" }), pago({ estado: "reembolsado" })];
    expect(pagosCobrados(pagos)).toEqual([pagos[0]]);
  });
});

describe("conversionDisc", () => {
  it("cuenta personas, no tests ni pagos repetidos", () => {
    const tests = [test("ana@ejemplo.es"), test(" Ana@Ejemplo.es "), test("eva@ejemplo.es")];
    expect(conversionDisc(tests, [pago(), pago()])).toEqual({ personas: 2, pagaron: 1, porcentaje: 50 });
  });

  it("no cuenta a quien pagó sin hacer el test ni los pagos sin cobrar", () => {
    const pagos = [pago({ email: "otra@ejemplo.es" }), pago({ estado: "pendiente" })];
    expect(conversionDisc([test("ana@ejemplo.es")], pagos).porcentaje).toBe(0);
  });

  it("reconoce el pago por la ficha aunque el email sea otro", () => {
    const tests = [test("ana@ejemplo.es", { perfiles: [{ id: "f1" }] })];
    expect(conversionDisc(tests, [pago({ email: "trabajo@ejemplo.es", perfil_id: "f1" })]).pagaron).toBe(1);
  });

  it("solo cuenta si el pago es del día del primer test o posterior", () => {
    const tests = [test("ana@ejemplo.es", { created_at: "2026-12-20T10:00:00Z" }), test("ana@ejemplo.es", { created_at: "2026-12-10T18:00:00Z" })];
    expect(conversionDisc(tests, [pago({ fecha: "2026-12-10" })]).pagaron).toBe(1);
    expect(conversionDisc(tests, [pago({ fecha: "2026-12-09" })]).pagaron).toBe(0);
  });

  it("sin tests no hay porcentaje", () => {
    expect(conversionDisc([], [pago()]).porcentaje).toBeNull();
  });
});
