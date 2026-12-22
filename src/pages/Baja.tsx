import { Link, useSearchParams } from "react-router-dom";
import { Loader2, MailX } from "lucide-react";
import AfinLogo from "@/components/AfinLogo";
import { useBajaCorreos } from "@/hooks/useEncuesta";

/** Baja de los correos de la encuesta en un clic: el enlace de cada correo lleva la llave de esa persona. */
const Baja = () => {
  const [parametros] = useSearchParams();
  const token = parametros.get("t") ?? "";
  // «de=resultados»: el enlace viene de un correo de resultado de «Lee la mente» y solo da de baja esos correos.
  const soloResultados = parametros.get("de") === "resultados";
  const { data, isLoading, isError, isFetched } = useBajaCorreos(token, soloResultados);
  const hecho = data === true;

  return (
    <main className="afin-home min-h-screen bg-background text-foreground">
      <header className="mx-auto max-w-2xl px-5 py-5">
        <Link to="/" aria-label="Afín · Inicio" className="inline-block text-3xl"><AfinLogo /></Link>
      </header>
      <div className="mx-auto max-w-2xl px-5 pb-16 pt-2">
        <section className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]">
          {isLoading ? (
            <p className="flex items-center gap-2 font-body text-sm text-muted-foreground" aria-busy="true"><Loader2 className="h-4 w-4 animate-spin" /> Un momento…</p>
          ) : hecho ? (
            <>
              <h1 className="flex items-center gap-3 font-display text-3xl leading-tight"><MailX className="h-7 w-7 shrink-0 text-gold-texto" aria-hidden="true" /> {soloResultados ? "Ya no recibirás los resultados por correo" : "Ya no recibirás nuestros correos"}</h1>
              <p role="status" className="font-body text-base leading-relaxed text-muted-foreground">
                {soloResultados
                  ? "No te enviaremos más resultados de «Lee la mente». Puedes seguir jugando cuando quieras y ver el resultado en la página del juego."
                  : "Hemos retirado tu permiso de correos. Puedes seguir votando en la encuesta cuando quieras, y volver a activarlos repitiendo el test."}
              </p>
              <Link to="/encuesta" className="inline-flex afin-postit afin-postit-2 min-h-12 rounded-full bg-primary px-7 py-3.5 font-body text-base text-primary-foreground transition-opacity hover:opacity-90">{soloResultados ? "Ir al juego" : "Ir a la encuesta"}</Link>
            </>
          ) : (
            <>
              <h1 className="font-display text-3xl leading-tight">No hemos podido darte de baja</h1>
              <p role="alert" className="font-body text-base leading-relaxed text-muted-foreground">
                {isError || !isFetched
                  ? "El enlace no es válido o ha habido un problema. Ábrelo de nuevo desde el correo o retira el permiso desde «Mi perfil»."
                  : "Este enlace ya no corresponde a ningún perfil. Si sigues recibiendo correos, retira el permiso desde «Mi perfil»."}
              </p>
              <Link to="/mi-perfil" className="inline-flex afin-postit afin-postit-2 min-h-12 rounded-full bg-primary px-7 py-3.5 font-body text-base text-primary-foreground transition-opacity hover:opacity-90">Ir a Mi perfil</Link>
            </>
          )}
        </section>
      </div>
    </main>
  );
};

export default Baja;
