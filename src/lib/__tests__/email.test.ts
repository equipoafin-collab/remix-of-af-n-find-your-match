import { afterEach, describe, expect, it, vi } from "vitest";
import { ajustesCorreo, enviarCorreo } from "../../../supabase/functions/_shared/email";

const ajustes = { clave: "clave", remitente: "Afín <hola@x.es>" };
const correo = { para: "ana@x.es", asunto: "A", texto: "T", html: "<p>T</p>", clave: "k" };
const responder = (cuerpo: string, status = 200) => {
  const fetch = vi.fn().mockResolvedValue(new Response(cuerpo, { status }));
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("AbortSignal", { timeout: () => undefined }); // jsdom no lo tiene
  return fetch;
};
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("envío de correos", () => {
  it("está apagado si falta algún secreto", () => {
    const con = (s: Record<string, string>) => ajustesCorreo((k) => s[k]);
    expect(con({ RESEND_API_KEY: "clave" })).toBeNull();
    expect(con({ RESEND_API_KEY: "clave", EMAIL_REMITENTE: ajustes.remitente })).toEqual(ajustes);
  });
  it("manda un solo destinatario, con su clave y el adjunto", async () => {
    const fetch = responder("{}");
    await enviarCorreo(ajustes, { ...correo, adjunto: { nombre: "i.pdf", base64: "QQ==" } });
    const [, o] = fetch.mock.calls[0];
    expect(o.headers["Idempotency-Key"]).toBe("k");
    expect(JSON.parse(o.body)).toMatchObject({ to: ["ana@x.es"], attachments: [{ filename: "i.pdf", content: "QQ==" }] });
  });
  it("explica el rechazo, y da por enviado el que ya salió antes", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    responder("{}", 403);
    await expect(enviarCorreo(ajustes, correo)).rejects.toThrow("dominio");
    responder('{"name":"invalid_idempotent_request"}', 409);
    await expect(enviarCorreo(ajustes, correo)).resolves.toBeUndefined();
  });
});
