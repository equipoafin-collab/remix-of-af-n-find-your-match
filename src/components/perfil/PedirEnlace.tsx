import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Loader2, Mail } from "lucide-react";
import { usePedirEnlacePerfil } from "@/hooks/useMiPerfilDisc";

interface Props {
  /** Ya hay una sesión, pero no se abrió con el enlace del correo. */
  conSesion: boolean;
  /** Página a la que vuelve el enlace. */
  destino?: "/mi-perfil" | "/encuesta" | "/quiz-en-directo";
  rotulo?: string;
  /** Qué se consigue al entrar: «ver tu perfil», «votar»… */
  para?: string;
  /** Título de página (h1) o de sección (h2). */
  nivel?: 1 | 2;
  /** Entrada al juego «Lee la mente»: sin mencionar el test. */
  juego?: boolean;
}

/** Entrada sin contraseña: pide el enlace que se envía al correo con el que se hizo el test. */
const PedirEnlace = ({ conSesion, destino = "/mi-perfil", rotulo = "Mi perfil", para = "ver tu perfil", nivel = 1, juego = false }: Props) => {
  const [email, setEmail] = useState("");
  const pedir = usePedirEnlacePerfil(destino);
  const Titulo = nivel === 1 ? "h1" : "h2";

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (email.trim()) pedir.mutate(email.trim().toLowerCase());
  };

  return (
    <section className="space-y-5 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]">
      <div className="space-y-2">
        <p className="font-body text-xs uppercase tracking-[0.2em] text-gold-texto">{rotulo}</p>
        <Titulo className={`font-display leading-tight ${nivel === 1 ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl"}`}>Entra con un enlace en tu correo</Titulo>
        <p className="font-body text-base leading-relaxed text-muted-foreground">
          Sin contraseñas: escribe el correo con el que {juego ? "jugaste" : "hiciste el test"} y te enviamos un enlace para entrar.
          {conSesion && ` Para ${para} necesitamos confirmar tu correo con ese enlace.`}
        </p>
      </div>
      {pedir.isSuccess ? (
        <p role="status" className="rounded-xl border border-border bg-background px-4 py-3 font-body text-sm leading-relaxed text-foreground">
          {juego ? "Si ya has jugado con ese correo" : "Si has hecho el test con ese correo"}, en unos minutos te llegará un enlace. Ábrelo en este mismo dispositivo para {para}.
        </p>
      ) : (
        <form onSubmit={enviar} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="correo-perfil" className="font-body text-sm text-foreground">Tu correo</label>
            <input
              id="correo-perfil"
              type="email"
              autoComplete="email"
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12 w-full rounded-xl border border-border bg-background px-4 font-body text-base text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          {pedir.isError && <p role="alert" className="font-body text-sm text-rose-300">{pedir.error.message}</p>}
          <button
            type="submit"
            disabled={!email.trim() || pedir.isPending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 font-body text-sm text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60 sm:w-auto"
          >
            {pedir.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Enviarme el enlace
          </button>
        </form>
      )}
      {!juego && (
        <p className="font-body text-sm text-muted-foreground">
          ¿Aún no has hecho el test? <Link to="/quiz" className="text-gold-texto underline">Descubre tu estilo de querer</Link>.
        </p>
      )}
    </section>
  );
};

export default PedirEnlace;
