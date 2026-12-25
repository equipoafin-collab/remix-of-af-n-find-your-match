import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Dashboard from "@/pages/admin/Dashboard";

const consulta = (cambios = {}) => ({ data: undefined, error: null, isLoading: false, ...cambios });
const estado = vi.hoisted(() => ({ pagos: {} as object, tests: {} as object }));

vi.mock("@/hooks/admin/useDashboard", () => ({
  useDashboardResumen: () => ({ data: undefined, error: null, isLoading: true }),
  useSinRevisar: () => ({ data: 3, error: null, isLoading: false }),
}));
vi.mock("@/hooks/admin/useAlertas", () => ({ useAlertas: () => ({ data: [], error: null, isLoading: false }) }));
vi.mock("@/hooks/admin/useTareas", () => ({ useTareas: () => ({ data: [], error: null, isLoading: false }) }));
vi.mock("@/components/admin/dashboard/AgendaSemana", () => ({ default: () => null }));
vi.mock("@/components/admin/dashboard/AprobarMatches", () => ({ default: () => null }));
vi.mock("@/components/admin/dashboard/MatchesEnMarcha", () => ({ default: () => null }));
vi.mock("@/components/admin/dashboard/CitasPorAgendar", () => ({ default: () => null }));
vi.mock("@/components/admin/dashboard/LlamadasPendientes", () => ({ default: () => null }));
vi.mock("@/components/admin/dashboard/EnCita", () => ({ default: () => null }));
vi.mock("@/components/admin/dashboard/InformesCita", () => ({ default: () => null }));
vi.mock("@/components/admin/dashboard/ResumenDia", () => ({ default: () => null }));
vi.mock("@/hooks/admin/usePagos", () => ({ usePagos: () => estado.pagos }));
vi.mock("@/hooks/admin/useTestsEmbudo", () => ({ useTestsEmbudo: () => estado.tests }));
vi.mock("@/components/admin/PersonasRecientes", () => ({ default: () => null }));
vi.mock("@/components/admin/alertas/ListaAlertas", () => ({ ListaAlertas: () => null }));
vi.mock("@/components/admin/tareas/ListaTareas", () => ({ ListaTareas: () => null }));

const enlace = (nombre: RegExp) => [...document.querySelectorAll("a")].find((a) => nombre.test(a.textContent ?? ""))?.textContent;
const pintar = () => { document.body.innerHTML = renderToStaticMarkup(<MemoryRouter><Dashboard /></MemoryRouter>); };

describe("cifras de la cabecera del Dashboard", () => {
  beforeEach(() => {
    const pago = { estado: "pagado", caduca_at: null, email: "ana@ejemplo.es", perfil_id: null, fecha: "2026-12-10" };
    estado.pagos = consulta({ data: [pago, { ...pago, estado: "pendiente" }] });
    estado.tests = consulta({ data: ["ana@ejemplo.es", "eva@ejemplo.es"].map((email) => ({ email, created_at: "2026-12-01T10:00:00Z", perfiles: [] })) });
  });

  it("cuentan solo lo cobrado y personas", () => {
    pintar();
    expect(enlace(/Pagos cobrados/)).toBe("Pagos cobrados: 1");
    expect(enlace(/Conversión/)).toBe("Conversión test DISC → pago: 50 %");
  });

  it("si algo falla dicen que no está disponible, no cero", () => {
    estado.pagos = consulta({ error: new Error("sin conexión") });
    pintar();
    expect(enlace(/Pagos cobrados/)).toBe("Pagos cobrados: no disponible");
    expect(enlace(/Conversión/)).toBe("Conversión test DISC → pago: no disponible");
    expect(enlace(/sin revisar/)).toBe("Perfiles sin revisar: 3");
  });

  it("mientras cargan no enseñan un cero", () => {
    estado.tests = consulta({ isLoading: true });
    pintar();
    expect(enlace(/Conversión/)).toBe("Conversión test DISC → pago: …");
  });
});
