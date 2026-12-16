import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, json } from "../_shared/http.ts";
import { leerConfiguracion } from "../_shared/configuracion.ts";
import { conceptoPago, importeCentimos, pagoCobradoReciente, parametrosCheckout, type PlanStripe } from "../_shared/stripe.ts";

// F7.1 · Elegir plan y pagar en la web, antes del cuestionario. Pública: quien paga aún no tiene ficha ni cuenta.
//   precios → lo que se cobra por cada plan (Configuración: precio_plan × meses_plan).
//   crear   → pago pendiente sin ficha + Checkout Session de Stripe; devuelve la dirección para pagar.
//   estado  → con la llave de la vuelta (/perfil?pago=<perfil_previsto>), si está cobrado y sus datos de contacto.
// La llave solo viaja en la dirección de vuelta de Stripe: "crear" nunca la devuelve ni reutiliza el pago pendiente de
// otra persona, porque bastaría con escribir su email. No se registran datos personales en los logs.

const PLANES: PlanStripe[] = ["esencial", "premium"];
const VIGENCIA_S = 23 * 3600 + 50 * 60; // Stripe admite de 30 min a 24 h
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const NO_ENCONTRADO = "No encontramos este pago. Si ya has pagado, escríbenos a equipo.afin@gmail.com.";

async function precios(supabase: SupabaseClient) {
  const config = await leerConfiguracion<{ precio_plan?: Record<PlanStripe, number>; meses_plan?: number }>(supabase);
  const meses = Number(config.meses_plan);
  if (!Number.isInteger(meses) || meses < 1 || meses > 24 || PLANES.some((p) => !(Number(config.precio_plan?.[p]) > 0))) {
    throw new Error("Faltan precio_plan o meses_plan en configuracion");
  }
  return { meses, precioMes: config.precio_plan as Record<PlanStripe, number> };
}

const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");

async function crear(supabase: SupabaseClient, claveStripe: string, origen: string, cuerpo: Record<string, unknown>) {
  const plan = cuerpo.plan as PlanStripe;
  const nombre = texto(cuerpo.nombre);
  const email = texto(cuerpo.email).toLowerCase();
  const telefono = texto(cuerpo.telefono);
  if (!PLANES.includes(plan)) return json({ error: "Elige un plan." }, 400);
  if (!nombre || nombre.length > 100) return json({ error: "Escribe tu nombre." }, 400);
  if (!EMAIL.test(email) || email.length > 255) return json({ error: "Introduce un email válido." }, 400);
  if (telefono.length < 6 || telefono.length > 20) return json({ error: "Introduce un teléfono válido." }, 400);
  if (!/^(https:\/\/[^/]+|http:\/\/localhost(:\d+)?)$/.test(origen)) return json({ error: "Origen no válido" }, 400);

  const { meses, precioMes } = await precios(supabase);
  const previsto = crypto.randomUUID();
  const respuesta = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${claveStripe}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: parametrosCheckout({
      perfilId: previsto, email, plan, meses, precioMes: Number(precioMes[plan]), origen,
      caducaEn: Math.floor(Date.now() / 1000) + VIGENCIA_S,
      rutaOk: `/perfil?pago=${previsto}`, rutaCancelado: `/perfil?plan=${plan}`,
    }),
  });
  const sesion = await respuesta.json();
  if (!respuesta.ok) throw new Error(`Stripe: ${sesion?.error?.message ?? respuesta.status}`);

  const { error } = await supabase.from("pagos").insert({
    perfil_previsto: previsto, nombre_completo: nombre, email, telefono,
    plan, meses, importe: importeCentimos(Number(precioMes[plan]), meses) / 100, origen: "stripe", estado: "pendiente",
    stripe_checkout_id: sesion.id, enlace_pago: sesion.url, caduca_at: new Date(sesion.expires_at * 1000).toISOString(),
    notas: `${conceptoPago(plan, meses)} (web)`,
  });
  if (error) throw error;
  return json({ enlace: sesion.url });
}

async function estado(supabase: SupabaseClient, claveStripe: string, llave: unknown) {
  if (typeof llave !== "string" || !UUID.test(llave)) return json({ error: NO_ENCONTRADO }, 404);
  const { data: pago, error } = await supabase
    .from("pagos").select("estado, perfil_id, perfil_suprimido_at, nombre_completo, email, telefono, stripe_checkout_id")
    .eq("perfil_previsto", llave).maybeSingle();
  if (error) throw error;
  if (!pago || pago.perfil_suprimido_at || pago.estado === "reembolsado") return json({ error: NO_ENCONTRADO }, 404);

  // El cliente puede volver antes que el aviso de Stripe: se confirma igual que él (es idempotente).
  let pagado = pago.estado === "pagado";
  if (pago.estado === "pendiente") {
    const respuesta = await fetch(`https://api.stripe.com/v1/checkout/sessions/${pago.stripe_checkout_id}`, { headers: { Authorization: `Bearer ${claveStripe}` } });
    if (!respuesta.ok) throw new Error(`Stripe respondió ${respuesta.status}`);
    const sesion = await respuesta.json();
    if (pagoCobradoReciente(sesion)) {
      const { error: errorConfirmar } = await supabase.rpc("confirmar_pago_stripe", { _checkout_id: sesion.id, _payment_intent: sesion.payment_intent });
      if (errorConfirmar) throw errorConfirmar;
      pagado = true;
    }
  }
  if (!pagado) return json({ pagado: false });

  // Si no hay un test de /quiz con su email, el cuestionario le hará esas preguntas.
  const { data: tests, error: errorDisc } = await supabase
    .from("disc_results").select("id").ilike("email", pago.email.trim().replace(/[\\%_]/g, "\\$&")).limit(1);
  if (errorDisc) throw errorDisc;

  return json({
    pagado: true, nombre: pago.nombre_completo, email: pago.email, telefono: pago.telefono ?? "",
    enviado: !!pago.perfil_id, disc: !!tests?.length, session_id: pago.stripe_checkout_id,
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const cuerpo = await req.json();
    const claveStripe = Deno.env.get("STRIPE_SECRET_KEY");
    if (!claveStripe) throw new Error("Falta STRIPE_SECRET_KEY");
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    if (cuerpo.accion === "precios") return json(await precios(supabase));
    if (cuerpo.accion === "crear") return await crear(supabase, claveStripe, req.headers.get("origin") ?? "", cuerpo);
    if (cuerpo.accion === "estado") return await estado(supabase, claveStripe, cuerpo.pago);
    return json({ error: "Acción no válida" }, 400);
  } catch (e) {
    console.error("pago-web error:", e instanceof Error ? e.message : e);
    return json({ error: "Ahora mismo no podemos gestionar el pago. Inténtalo de nuevo en unos minutos." }, 500);
  }
});
