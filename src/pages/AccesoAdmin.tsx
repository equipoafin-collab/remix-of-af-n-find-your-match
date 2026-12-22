import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import ElegirContrasena from "@/components/admin/ElegirContrasena";

/**
 * T9.2 · Destino del enlace de acceso que da Configuración → Administradoras. El enlace solo se gasta al pulsar
 * "Entrar" (verifyOtp), no al abrir la página: los filtros de correo que abren enlaces ya no lo invalidan.
 * Después, la persona elige su contraseña y entra en el CRM.
 * También es el destino del enlace que envía por correo «Crear o recuperar contraseña» (/admin/login): ese llega
 * sin token_hash y con la sesión ya abierta por el propio enlace, así que pasa directamente a elegir contraseña.
 */
const AccesoAdmin = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const tokenHash = params.get("token_hash");
  const tipo = params.get("tipo") === "invite" ? "invite" : "recovery";
  const [estado, setEstado] = useState<"comprobando" | "inicio" | "entrando" | "dentro">(tokenHash ? "inicio" : "comprobando");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (tokenHash) return;
    supabase.auth.getSession().then(({ data }) => setEstado(data.session ? "dentro" : "inicio"));
  }, [tokenHash]);

  const entrar = async () => {
    if (!tokenHash) return;
    setEstado("entrando");
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipo });
    if (error) {
      setError("Este enlace ya se ha usado o ha caducado. Pide uno nuevo a quien te dio acceso (Configuración → Administradoras).");
      return setEstado("inicio");
    }
    setEstado("dentro");
  };

  if (estado === "dentro") return <ElegirContrasena alTerminar={() => navigate("/admin", { replace: true })} />;

  if (estado === "comprobando") {
    return <main className="min-h-screen bg-background flex items-center justify-center"><p className="font-body text-muted-foreground">Abriendo…</p></main>;
  }

  if (!tokenHash) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center px-6">
        <div className="w-full max-w-sm text-center space-y-4">
          <h1 className="font-display text-3xl font-bold text-foreground">CRM de Afín</h1>
          <p className="font-body text-sm text-muted-foreground">
            Este enlace ya se ha usado o ha caducado. Pide uno nuevo con «Crear o recuperar contraseña».
          </p>
          <Link to="/admin/login" className="afin-postit afin-postit-2 block w-full py-3 rounded-full bg-gold text-accent-foreground font-medium hover:opacity-90 transition-opacity">
            Ir a la entrada del panel
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="w-full max-w-sm text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-foreground">CRM de Afín</h1>
        <p className="font-body text-sm text-muted-foreground">
          {tokenHash ? "Pulsa para entrar y elegir tu contraseña." : "Al enlace le falta el código de acceso. Cópialo entero desde el mensaje que te enviaron."}
        </p>
        {error && <p role="alert" className="font-body text-sm text-rose-700">{error}</p>}
        <button
          onClick={entrar}
          disabled={!tokenHash || estado === "entrando"}
          className="w-full py-3 rounded-full bg-gold text-accent-foreground font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {estado === "entrando" ? "Entrando…" : "Entrar"}
        </button>
      </div>
    </main>
  );
};

export default AccesoAdmin;
