import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { useCompletarPerfil } from "@/hooks/useEncuesta";
import { mensajeEncuesta, type DatoQueFalta } from "@/lib/encuesta";
import { esMayorDeEdad, fechaLocal, GENEROS } from "@/lib/perfilDisc";

const boton = "inline-flex items-center justify-center gap-2 afin-postit afin-postit-4 min-h-12 rounded-full bg-primary px-7 py-3.5 font-body text-base text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60";

interface Props {
  faltan: DatoQueFalta[];
  userId: string;
  /** Para qué se piden: «votar», «jugar»… */
  para?: string;
  soloMayores?: string;
}

/** Pide, una sola vez, la fecha de nacimiento o el género que falten en el perfil antes de votar o de jugar. */
const CompletarDatos = ({ faltan, userId, para = "votar", soloMayores = "La encuesta es solo para mayores de 18 años." }: Props) => {
  const completar = useCompletarPerfil(userId);
  const [fechaNacimiento, setFechaNacimiento] = useState("");
  const [genero, setGenero] = useState("");
  const pideFecha = faltan.includes("fecha_nacimiento");
  const pideGenero = faltan.includes("genero");
  const esMenor = pideFecha && !!fechaNacimiento && !esMayorDeEdad(fechaNacimiento);
  const listo = (!pideFecha || esMayorDeEdad(fechaNacimiento)) && (!pideGenero || !!genero);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (listo) completar.mutate({ fechaNacimiento: pideFecha ? fechaNacimiento : undefined, genero: pideGenero ? genero : undefined });
  };

  return (
    <form onSubmit={enviar} className="space-y-5">
      <p className="font-body text-base leading-relaxed text-muted-foreground">Antes de {para} nos falta un dato tuyo. Solo te lo pedimos una vez.</p>
      {pideFecha && (
        <div className="space-y-1.5">
          <label htmlFor="encuesta-nacimiento" className="font-body text-sm text-foreground">Tu fecha de nacimiento</label>
          <input
            id="encuesta-nacimiento" type="date" max={fechaLocal(new Date())} value={fechaNacimiento} onChange={(e) => setFechaNacimiento(e.target.value)}
            className="h-12 w-full rounded-xl border border-border bg-background px-4 font-body text-base text-foreground focus:outline-none focus:ring-2 focus:ring-ring sm:w-64"
          />
          {esMenor && <p role="alert" className="font-body text-sm text-primary">{soloMayores}</p>}
        </div>
      )}
      {pideGenero && (
        <fieldset className="space-y-3">
          <legend className="font-body text-sm text-foreground">Tu género</legend>
          <div className="flex flex-wrap gap-2">
            {GENEROS.map((g) => (
              <label key={g.valor} className={`cursor-pointer rounded-full border px-5 py-2.5 font-body text-sm transition-colors focus-within:ring-2 focus-within:ring-ring ${genero === g.valor ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground"}`}>
                <input type="radio" name="genero" className="sr-only" checked={genero === g.valor} onChange={() => setGenero(g.valor)} />
                {g.etiqueta}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {completar.isError && <p role="alert" className="font-body text-sm text-primary">{mensajeEncuesta(completar.error, "No hemos podido guardar tus datos. Inténtalo de nuevo.")}</p>}
      <button type="submit" disabled={!listo || completar.isPending} className={boton}>
        {completar.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Guardar y seguir
      </button>
    </form>
  );
};

export default CompletarDatos;
