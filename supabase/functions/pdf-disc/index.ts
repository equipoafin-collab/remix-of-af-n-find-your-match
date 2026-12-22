import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://esm.sh/zod@3.23.8";
import { jsPDF } from "npm:jspdf@4.2.0";
import { exigirAdmin } from "../_shared/auth.ts";
import { corsHeaders, json } from "../_shared/http.ts";
import { porcentajesEnteros, type DiscType } from "../_shared/discTextos.ts";
import { construirPdfDisc, type ConstructorPdf } from "../_shared/pdfDisc.ts";

// Genera el PDF del resultado de un test DISC y lo guarda en el bucket privado informes-disc, en la ficha de ese test.
// El contenido sale SIEMPRE de la fila guardada: quien llama solo dice de qué test, nunca envía el documento.
// - Al terminar el test (sin sesión): solo para un test recién guardado (30 min) que aún no tiene PDF. El id lo
//   conoce únicamente quien acaba de enviarlo. La respuesta es siempre la misma y no devuelve ningún dato.
// - Desde el panel (administradoras): cualquier test, también los antiguos, y permite rehacerlo.
// No se envía nada a nadie.

const BUCKET = "informes-disc";
const VENTANA_MS = 30 * 60 * 1000;
const Entrada = z.object({ id: z.string().uuid(), regenerar: z.boolean().optional() });
const esTipo = (t: unknown): t is DiscType => t === "D" || t === "I" || t === "S" || t === "C";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  try {
    const entrada = Entrada.safeParse(await req.json().catch(() => null));
    if (!entrada.success) return json({ error: "Petición no válida" }, 400);
    const { id, regenerar } = entrada.data;

    const acceso = await exigirAdmin(req);
    const esAdmin = !(acceso instanceof Response);
    const supabase = esAdmin
      ? acceso.supabase
      : createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: test, error } = await supabase
      .from("disc_results")
      .select("id, name, created_at, primary_style, secondary_style, score_d, score_i, score_s, score_c, percent_d, percent_i, percent_s, percent_c, pdf_path")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;

    if (!esAdmin) {
      const reciente = test && Date.now() - Date.parse(test.created_at) < VENTANA_MS;
      if (!test || !reciente || test.pdf_path) return json({ ok: true });
    } else if (!test) {
      return json({ error: "No existe ese test" }, 404);
    } else if (test.pdf_path && !regenerar) {
      return json({ ok: true, pdf_path: test.pdf_path });
    }
    if (!esTipo(test.primary_style) || !esTipo(test.secondary_style)) {
      return esAdmin ? json({ error: "Este test no tiene un resultado válido" }, 422) : json({ ok: true });
    }

    const puntos = { D: test.score_d, I: test.score_i, S: test.score_s, C: test.score_c };
    const hayPuntos = Object.values(puntos).some((p) => p > 0);
    const percents = porcentajesEnteros(hayPuntos ? puntos : { D: test.percent_d, I: test.percent_i, S: test.percent_s, C: test.percent_c });
    const fecha = new Date(test.created_at).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });
    const doc = construirPdfDisc(jsPDF as unknown as ConstructorPdf, {
      nombre: test.name, primary: test.primary_style, secondary: test.secondary_style, percents, fecha,
    });

    const ruta = `${test.id}.pdf`;
    const { error: errorSubida } = await supabase.storage.from(BUCKET)
      .upload(ruta, new Uint8Array(doc.output("arraybuffer")), { contentType: "application/pdf", upsert: true });
    if (errorSubida) throw errorSubida;
    const { error: errorRuta } = await supabase.from("disc_results").update({ pdf_path: ruta }).eq("id", test.id);
    if (errorRuta) throw errorRuta;

    return json(esAdmin ? { ok: true, pdf_path: ruta } : { ok: true });
  } catch (e) {
    console.error("pdf-disc:", e instanceof Error ? e.message : "error");
    return json({ error: "No se ha podido generar el PDF" }, 500);
  }
});
