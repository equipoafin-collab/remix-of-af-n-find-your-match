import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import Dibujo from "@/components/Dibujo";
import { CircleCheck, Loader2 } from "lucide-react";
import { ETIQUETA_GRUPO, fechaHoraMadrid, gruposAPredecir } from "@/lib/encuesta";
import { PREFIJO_POR_DEFECTO, prediccionDe, validarJugador, type DatosJugador, type ErroresJugador, type Sexo, type VotoLocal } from "@/lib/juego";

const campoBase = "h-12 rounded-xl border border-border bg-background px-4 font-body text-base text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-ring";
const campo = `${campoBase} w-full`;
const boton = "inline-flex items-center justify-center gap-2 afin-postit afin-postit-1 min-h-12 rounded-full bg-primary px-7 py-3.5 font-body text-base text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60";
const sexoBoton = "flex min-h-24 flex-col items-center justify-center gap-3 rounded-2xl p-4 text-center font-display text-2xl shadow-lg transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-28 sm:text-3xl";

/** Primer paso del juego: con qué equipo juego. */
export const ElegirSexo = ({ onElegir }: { onElegir: (sexo: Sexo) => void }) => (
  <div className="space-y-4">
    <Dibujo nombre="cabezas" className="mx-auto h-20 text-foreground sm:h-24" />
    <h2 className="font-display text-3xl leading-tight">¿Con quién juegas?</h2>
    <div className="grid grid-cols-2 gap-3 sm:gap-5">
      <button type="button" onClick={() => onElegir("chica")} className={`${sexoBoton} afin-postit afin-postit-naranja afin-postit-3`}>
        Soy chica
      </button>
      <button type="button" onClick={() => onElegir("chico")} className={`${sexoBoton} afin-postit afin-postit-azul afin-postit-2`}>
        Soy chico
      </button>
    </div>
  </div>
);

const Casilla = ({ id, marcada, onChange, error, children }: { id: string; marcada: boolean; onChange: (v: boolean) => void; error?: string; children: React.ReactNode }) => (
  <div className="space-y-1">
    <div className="flex items-start gap-3">
      <input
        id={id} type="checkbox" checked={marcada} onChange={(e) => onChange(e.target.checked)}
        aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
        className="mt-0.5 h-5 w-5 shrink-0 accent-[hsl(var(--primary))]"
      />
      <label htmlFor={id} className="font-body text-sm leading-relaxed text-foreground">{children}</label>
    </div>
    {error && <p id={`${id}-error`} role="alert" className="pl-8 font-body text-sm text-primary">{error}</p>}
  </div>
);

/** Tras responder: los datos con los que se guarda el voto. No guarda nada por sí mismo; lo decide quien lo usa. */
export const FormularioDatos = ({ onEnviar, enviando = false, error, nota }: {
  onEnviar: (datos: DatosJugador) => void; enviando?: boolean; error?: string | null; nota?: string;
}) => {
  const [f, setF] = useState({ email: "", prefijo: PREFIJO_POR_DEFECTO, telefono: "", mayorEdad: false, privacidad: false, novedades: false });
  const [errores, setErrores] = useState<ErroresJugador>({});

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const r = validarJugador(f);
    setErrores(r.errores);
    if (r.datos) onEnviar(r.datos);
  };

  return (
    <form onSubmit={enviar} className="space-y-5" noValidate>
      <div className="space-y-2">
        <h2 className="font-display text-3xl leading-tight">Guarda tus respuestas y descubre cuántas has acertado</h2>
        {nota && <p className="font-body text-sm leading-relaxed text-muted-foreground">{nota}</p>}
      </div>
      <div className="space-y-1.5">
        <label htmlFor="juego-correo" className="font-body text-sm text-foreground">Tu correo</label>
        <input
          id="juego-correo" type="email" autoComplete="email" placeholder="tu@email.com" maxLength={255}
          value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })}
          aria-invalid={!!errores.email} aria-describedby={errores.email ? "juego-correo-error" : undefined} className={campo}
        />
        {errores.email && <p id="juego-correo-error" role="alert" className="font-body text-sm text-primary">{errores.email}</p>}
      </div>
      <div className="space-y-1.5">
        <label htmlFor="juego-telefono" className="font-body text-sm text-foreground">Tu teléfono</label>
        <div className="flex gap-2">
          <input
            type="tel" aria-label="Prefijo" autoComplete="tel-country-code" maxLength={5}
            value={f.prefijo} onChange={(e) => setF({ ...f, prefijo: e.target.value })} className={`${campoBase} w-20 shrink-0 !px-2 text-center`}
          />
          <input
            id="juego-telefono" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="600 000 000" maxLength={20}
            value={f.telefono} onChange={(e) => setF({ ...f, telefono: e.target.value })}
            aria-invalid={!!errores.telefono} aria-describedby={errores.telefono ? "juego-telefono-error" : undefined} className={`${campoBase} min-w-0 flex-1`}
          />
        </div>
        {errores.telefono && <p id="juego-telefono-error" role="alert" className="font-body text-sm text-primary">{errores.telefono}</p>}
      </div>
      <div className="space-y-3">
        <Casilla id="juego-mayor" marcada={f.mayorEdad} onChange={(v) => setF({ ...f, mayorEdad: v })} error={errores.mayorEdad}>Tengo 18 años o más</Casilla>
        <Casilla id="juego-privacidad" marcada={f.privacidad} onChange={(v) => setF({ ...f, privacidad: v })} error={errores.privacidad}>
          He leído y acepto la <Link to="/privacidad" target="_blank" rel="noopener" className="text-gold-texto underline">política de privacidad</Link>
        </Casilla>
        <Casilla id="juego-novedades" marcada={f.novedades} onChange={(v) => setF({ ...f, novedades: v })}>
          Quiero recibir novedades de Afín <span className="text-muted-foreground">(opcional)</span>
        </Casilla>
      </div>
      {error && <p role="alert" className="font-body text-sm text-primary">{error}</p>}
      <button type="submit" disabled={enviando} className={`${boton} w-full sm:w-auto`}>
        {enviando && <Loader2 className="h-4 w-4 animate-spin" />} Guardar mis respuestas
      </button>
    </form>
  );
};

/** Respuesta guardada: lo que respondí y cuándo se verá el resultado. No promete avisos. */
export const RespuestaGuardada = ({ opciones, voto, cierraAt }: { opciones: string[]; voto: VotoLocal; cierraAt: string }) => {
  const grupo = gruposAPredecir(voto.genero)[0];
  const prediccion = prediccionDe(voto);
  return (
    <div role="status" className="space-y-4">
      <h3 className="flex items-center gap-2 font-display text-2xl text-gold-texto"><CircleCheck className="h-6 w-6 shrink-0" aria-hidden="true" /> Respuesta guardada</h3>
      <div className="space-y-1 rounded-xl border border-border bg-background px-4 py-3 font-body text-sm leading-relaxed">
        <p className="text-foreground">Tú respondes «{opciones[voto.respuesta - 1]}».</p>
        {grupo && prediccion && <p className="text-muted-foreground">Crees que {ETIQUETA_GRUPO[grupo]} dirán «{opciones[prediccion - 1]}».</p>}
      </div>
      <p className="font-body text-base leading-relaxed text-muted-foreground">
        El resultado se verá el <strong className="text-foreground">{fechaHoraMadrid(cierraAt)}</strong> (hora de Madrid). Vuelve entonces a esta página para descubrir si has acertado.
      </p>
    </div>
  );
};
