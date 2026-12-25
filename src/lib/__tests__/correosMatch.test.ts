import { describe, expect, it } from "vitest";
import { AREA_MATCHES, avisoInforme, avisoNuevoMatch, dibujoAfinidad, htmlCorreo, impedimento, veInformeEnArea } from "../../../supabase/functions/_shared/correosMatch";
import { nombreInformePdf } from "../../../supabase/functions/_shared/informePdf";

const persona = { email: "ana@x.es", estado_cliente: "activo", con_area: true, plan: "esencial" };

describe("impedimento", () => {
  it("deja enviar a quien está activo, con correo y área", () => expect(impedimento("aviso", persona)).toBeNull());
  it("no escribe sin correo válido ni a varias direcciones", () => {
    for (const email of [null, "", "ana", "a@x.es,b@x.es"]) expect(impedimento("informe", { ...persona, email })).toContain("correo");
  });
  it("no escribe a quien está de baja, en pausa o finalizado", () => {
    for (const estado_cliente of ["baja", "pausado", "finalizado"]) expect(impedimento("informe", { ...persona, estado_cliente })).toContain("no está activo");
  });
  it("sin área no manda el aviso, pero sí el informe (va en PDF)", () => {
    expect(impedimento("aviso", { ...persona, con_area: false })).toContain("área");
    expect(impedimento("informe", { ...persona, con_area: false })).toBeNull();
  });
});

it("el informe se ve en el área solo con Premium", () => {
  expect(veInformeEnArea(persona)).toBe(false);
  expect(veInformeEnArea({ ...persona, plan: "premium" })).toBe(true);
});

it("htmlCorreo escapa el nombre y pone el enlace como botón", () => {
  const html = htmlCorreo("Asunto", avisoNuevoMatch("<b>Ana</b> Ruiz", AREA_MATCHES, false));
  expect(html).toContain("&lt;b&gt;Ana");
  expect(html).toContain(`href="${AREA_MATCHES}"`);
  expect(htmlCorreo("Asunto", avisoInforme("Ana Ruiz"))).not.toContain("<a ");
});

it("nombreInformePdf no lleva apellidos", () => expect(nombreInformePdf("Ana Ruiz", " Luis Gil")).toBe("informe-afinidad-ana-luis.pdf"));

it("dibujoAfinidad: porcentaje, corazones y nombres de pila escapados", () => {
  const html = dibujoAfinidad({ score: 78, nivel: "Alto" }, "<i>Ana Ruiz", "Luis Gil");
  expect(html).toContain("78%");
  expect(html.match(/#FE4042;">&#9829;/g)).toHaveLength(3);
  expect(html).not.toMatch(/<i>|Ruiz|Gil/);
});
