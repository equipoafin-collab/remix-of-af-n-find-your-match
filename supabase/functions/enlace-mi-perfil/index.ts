import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://esm.sh/zod@3.23.8";
import { corsHeaders, json } from "../_shared/http.ts";

// «Mi perfil» del test DISC · Envía al correo un enlace de entrada, sin contraseña (pública: aún no hay sesión).
// Solo se envía si ese correo ya tiene perfil (hizo el test); la respuesta es la misma lo tenga o no, para no
// revelar quién ha hecho el test. El registro público está cerrado, así que la cuenta sin contraseña se crea aquí.
// El enlace vuelve a «Mi perfil» o a la encuesta semanal, según desde dónde se pida. No se registran correos en los logs.

const DESTINOS = ["/mi-perfil", "/encuesta", "/quiz-en-directo"];

const Entrada = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  volver: z.string().url().max(300),
});

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  try {
    const entrada = Entrada.safeParse(await req.json().catch(() => null));
    if (!entrada.success) return json({ error: "Escribe un correo válido." }, 400);
    const { email, volver } = entrada.data;
    const destino = new URL(volver);
    if (!["https:", "http:"].includes(destino.protocol) || !DESTINOS.includes(destino.pathname)) {
      return json({ error: "Dirección de vuelta no válida." }, 400);
    }

    const url = Deno.env.get("SUPABASE_URL")!;
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: perfil, error } = await admin.from("perfiles_disc").select("id").eq("email", email).maybeSingle();
    if (error) throw error;
    if (!perfil) return json({ ok: true });

    const { data: cuenta, error: errorCuenta } = await admin.rpc("usuario_por_email", { _email: email });
    if (errorCuenta) throw errorCuenta;
    if (!cuenta) {
      const { error: errorAlta } = await admin.auth.admin.createUser({ email, email_confirm: true });
      if (errorAlta && !/already|registered|exists/i.test(errorAlta.message)) throw errorAlta;
    }

    const anon = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error: errorEnvio } = await anon.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: `${destino.origin}${destino.pathname}` },
    });
    if (errorEnvio) console.error("enlace-mi-perfil: no se pudo enviar", errorEnvio.status ?? "", errorEnvio.code ?? "");
    return json({ ok: true });
  } catch (e) {
    console.error("enlace-mi-perfil", e instanceof Error ? e.name : "error");
    return json({ error: "No hemos podido enviar el enlace. Inténtalo de nuevo en unos minutos." }, 500);
  }
});
