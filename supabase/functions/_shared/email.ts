// T12.1 · Entrega de correos con Resend. Apagada mientras no estén los dos secretos en Lovable:
// RESEND_API_KEY y EMAIL_REMITENTE («Afín <hola@dominio>», con el dominio verificado en Resend).
// Si algún día se usa otro proveedor, solo cambia este fichero.
export interface CorreoSaliente { para: string; asunto: string; texto: string; html: string; clave: string; adjunto?: { nombre: string; base64: string } }

export interface AjustesCorreo { clave: string; remitente: string }

/** Los secretos, leídos por quien llama (Deno.env.get); null si falta alguno: el envío está apagado. */
export function ajustesCorreo(leer: (nombre: string) => string | undefined): AjustesCorreo | null {
  const [clave, remitente] = [leer("RESEND_API_KEY"), leer("EMAIL_REMITENTE")];
  return clave && remitente ? { clave, remitente } : null;
}

/** Lanza un error con un texto que se puede enseñar en el panel (nunca con el correo de nadie). */
export async function enviarCorreo(a: AjustesCorreo, c: CorreoSaliente): Promise<void> {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    // Con la misma clave, Resend no lo manda dos veces en 24 h aunque un intento anterior se quedara a medias.
    headers: { Authorization: `Bearer ${a.clave}`, "Content-Type": "application/json", "Idempotency-Key": c.clave },
    body: JSON.stringify({
      from: a.remitente, to: [c.para], subject: c.asunto, text: c.texto, html: c.html,
      ...(c.adjunto && { attachments: [{ filename: c.adjunto.nombre, content: c.adjunto.base64 }] }),
    }),
    signal: AbortSignal.timeout(20_000),
  }).catch(() => { throw new Error("el servicio de correo no ha respondido"); });
  if (r.ok) { await r.body?.cancel(); return; }
  const cuerpo = await r.json().catch(() => null) as { name?: string } | null;
  // La clave ya se usó con otro contenido (el PDF lleva la hora): el intento anterior sí llegó a salir.
  if (r.status === 409 && cuerpo?.name === "invalid_idempotent_request") return;
  console.error("Resend:", r.status, cuerpo?.name ?? "");
  throw new Error(
    r.status === 401 || r.status === 403 ? "la clave o el dominio de envío no están bien configurados"
      : r.status === 429 ? "se ha llegado al límite de envíos; prueba más tarde"
        : `el servicio de correo lo ha rechazado (${r.status})`);
}
