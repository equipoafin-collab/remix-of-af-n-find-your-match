import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://esm.sh/zod@3.23.8";
import { corsHeaders, json } from "../_shared/http.ts";
import { extensionFoto } from "../_shared/acceso.ts";

// Foto del cuestionario (/perfil?pago=<llave>). Pública: quien rellena el cuestionario aún no tiene cuenta, pero sí la
// llave de su pago. Con el pago cobrado y el cuestionario sin enviar, da un permiso de un solo uso para subir la foto a
// fotos-perfil/perfiles/<uuid>.<ext>. Así la subida no depende de una regla del almacén abierta a cualquiera.
// Solo lee el pago; no cambia nada de él. No se registran datos personales en los logs.

const Entrada = z.object({ pago: z.string().uuid(), tipo: z.string().max(40) });
const NO_ENCONTRADO = "No encontramos tu pago. Si ya has pagado, escríbenos a equipo.afin@gmail.com.";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  try {
    const entrada = Entrada.safeParse(await req.json().catch(() => null));
    if (!entrada.success) return json({ error: NO_ENCONTRADO }, 400);
    const extension = extensionFoto(entrada.data.tipo);
    if (!extension) return json({ error: "Sube una foto en JPG, PNG o WebP." }, 400);

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: pago, error } = await supabase
      .from("pagos").select("estado, perfil_id, perfil_suprimido_at").eq("perfil_previsto", entrada.data.pago).maybeSingle();
    if (error) throw error;
    if (!pago || pago.perfil_suprimido_at || pago.estado !== "pagado") return json({ error: NO_ENCONTRADO }, 404);
    if (pago.perfil_id) return json({ error: "Tu cuestionario ya está enviado. Puedes cambiar la foto desde tu área." }, 409);

    const ruta = `perfiles/${crypto.randomUUID()}.${extension}`;
    const { data, error: errorSubida } = await supabase.storage.from("fotos-perfil").createSignedUploadUrl(ruta);
    if (errorSubida) throw errorSubida;
    return json({ ruta, token: data.token });
  } catch (e) {
    console.error("foto-cuestionario", e instanceof Error ? e.name : "error");
    return json({ error: "No se pudo subir la foto. Inténtalo de nuevo en unos minutos." }, 500);
  }
});
