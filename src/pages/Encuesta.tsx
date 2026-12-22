import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, Check, Download, Image as ImageIcon, Loader2, LogOut, Share2, Trophy } from "lucide-react";
import AfinLogo from "@/components/AfinLogo";
import PedirEnlace from "@/components/perfil/PedirEnlace";
import { supabase } from "@/integrations/supabase/client";
import { useSesion } from "@/hooks/cliente/useMiArea";
import { useCompletarPerfil, useMiEncuesta, useVotar } from "@/hooks/useEncuesta";
import { pct, SIN_RESPUESTAS, titularGanador } from "@/lib/correosEncuesta";
import { entregarFichero, puedeCompartir } from "@/lib/descargas";
import {
  aciertosDe, ETIQUETA_GRUPO, fechaHoraMadrid, gruposAPredecir, mensajeEncuesta, votoCompleto,
  type DatoQueFalta, type EncuestaAbierta, type EncuestaCerrada, type Grupo, type MiEncuesta, type ResultadoEncuesta, type ResultadoGrupo, type Voto,
} from "@/lib/encuesta";
import { crearImagenResultado } from "@/lib/imagenResultado";
import { esMayorDeEdad, fechaLocal, GENEROS } from "@/lib/perfilDisc";

const tarjeta = "rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]";
const boton = "inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 font-body text-sm text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60";
const botonSecundario = "inline-flex items-center justify-center gap-2 rounded-full border border-border px-6 py-3 font-body text-sm text-foreground transition-colors hover:bg-muted disabled:opacity-60";
const rotulo = "font-body text-xs uppercase tracking-[0.2em] text-gold-texto";

type Eleccion = Pick<Voto, "prediccion_chicos" | "prediccion_chicas"> & { respuesta: number | null };

const Opciones = ({ nombre, titulo, opciones, valor, onChange }: { nombre: string; titulo: string; opciones: string[]; valor: number | null; onChange: (n: number) => void }) => (
  <fieldset className="space-y-3">
    <legend className="font-display text-lg text-foreground">{titulo}</legend>
    <div className="grid gap-2 sm:grid-cols-3">
      {opciones.map((opcion, i) => {
        const marcada = valor === i + 1;
        return (
          <label
            key={opcion}
            className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border px-4 py-3 font-body text-sm transition-colors focus-within:ring-2 focus-within:ring-ring ${
              marcada ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:border-primary/60"
            }`}
          >
            <input type="radio" name={nombre} className="sr-only" checked={marcada} onChange={() => onChange(i + 1)} />
            <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${marcada ? "border-primary-foreground" : "border-muted-foreground/60"}`} aria-hidden="true">
              {marcada && <Check className="h-3 w-3" />}
            </span>
            {opcion}
          </label>
        );
      })}
    </div>
  </fieldset>
);

const Votar = ({ encuesta, genero, userId }: { encuesta: EncuestaAbierta; genero: string | null; userId: string }) => {
  const votar = useVotar(userId);
  const guardado = encuesta.mi_voto;
  const [eleccion, setEleccion] = useState<Eleccion>({
    respuesta: guardado?.respuesta ?? null, prediccion_chicos: guardado?.prediccion_chicos ?? null, prediccion_chicas: guardado?.prediccion_chicas ?? null,
  });
  const grupos = gruposAPredecir(genero);
  const completo = votoCompleto(genero, eleccion);
  const prediccion = (g: Grupo) => (g === "chicos" ? eleccion.prediccion_chicos : eleccion.prediccion_chicas);
  const sinCambios = !!guardado && guardado.respuesta === eleccion.respuesta && grupos.every((g) => prediccion(g) === (g === "chicos" ? guardado.prediccion_chicos : guardado.prediccion_chicas));

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!completo || eleccion.respuesta === null) return;
    votar.mutate({ encuestaId: encuesta.id, voto: { ...eleccion, respuesta: eleccion.respuesta } });
  };

  return (
    <form onSubmit={enviar} className="space-y-6">
      <Opciones nombre="respuesta" titulo="¿Qué respondes tú?" opciones={encuesta.opciones} valor={eleccion.respuesta} onChange={(n) => setEleccion((v) => ({ ...v, respuesta: n }))} />
      {grupos.map((g) => (
        <Opciones
          key={g}
          nombre={`prediccion-${g}`}
          titulo={`¿Qué crees que dirán ${ETIQUETA_GRUPO[g]}?`}
          opciones={encuesta.opciones}
          valor={prediccion(g)}
          onChange={(n) => setEleccion((v) => ({ ...v, [g === "chicos" ? "prediccion_chicos" : "prediccion_chicas"]: n }))}
        />
      ))}
      {votar.isError && <p role="alert" className="font-body text-sm text-rose-300">{mensajeEncuesta(votar.error, "No hemos podido guardar tu voto. Inténtalo de nuevo en unos segundos.")}</p>}
      {guardado && sinCambios && (
        <p role="status" className="rounded-xl border border-border bg-background px-4 py-3 font-body text-sm leading-relaxed text-foreground">
          Tu voto está guardado. Puedes cambiarlo hasta el cierre; el resultado se verá el domingo a las 20:00.
        </p>
      )}
      <button type="submit" disabled={!completo || sinCambios || votar.isPending} className={`${boton} w-full sm:w-auto`}>
        {votar.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {guardado ? "Cambiar mi voto" : "Guardar mi voto"}
      </button>
    </form>
  );
};

const CompletarDatos = ({ faltan, userId }: { faltan: DatoQueFalta[]; userId: string }) => {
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
      <p className="font-body text-base leading-relaxed text-muted-foreground">Antes de votar nos falta un dato tuyo. Solo te lo pedimos una vez.</p>
      {pideFecha && (
        <div className="space-y-1.5">
          <label htmlFor="encuesta-nacimiento" className="font-body text-sm text-foreground">Tu fecha de nacimiento</label>
          <input
            id="encuesta-nacimiento" type="date" max={fechaLocal(new Date())} value={fechaNacimiento} onChange={(e) => setFechaNacimiento(e.target.value)}
            className="h-12 w-full rounded-xl border border-border bg-background px-4 font-body text-base text-foreground focus:outline-none focus:ring-2 focus:ring-ring sm:w-64"
          />
          {esMenor && <p role="alert" className="font-body text-sm text-rose-300">La encuesta es solo para mayores de 18 años.</p>}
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
      {completar.isError && <p role="alert" className="font-body text-sm text-rose-300">{mensajeEncuesta(completar.error, "No hemos podido guardar tus datos. Inténtalo de nuevo.")}</p>}
      <button type="submit" disabled={!listo || completar.isPending} className={boton}>
        {completar.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Guardar y seguir
      </button>
    </form>
  );
};

const Barras = ({ titulo, grupo, valores, opciones, mia }: { titulo: string; grupo: ResultadoGrupo; valores: number[] | null; opciones: string[]; mia?: number | null }) => (
  <div className="space-y-2">
    <h3 className="font-body text-sm text-foreground">{titulo}</h3>
    {grupo.suficientes && valores ? (
      <ul className="space-y-2">
        {opciones.map((opcion, i) => (
          <li key={opcion} className="space-y-1">
            <div className="flex items-baseline justify-between gap-3 font-body text-sm">
              <span className="text-muted-foreground">{opcion}{mia === i + 1 && <span className="text-gold-texto"> · tu respuesta</span>}</span>
              <span className="tabular-nums text-foreground">{pct(valores[i])}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <div className="h-full rounded-full bg-primary" style={{ width: `${valores[i]}%` }} />
            </div>
          </li>
        ))}
      </ul>
    ) : (
      <p className="font-body text-sm text-muted-foreground">{SIN_RESPUESTAS}.</p>
    )}
  </div>
);

const TEXTO_ACIERTO = { acierto: "¡Acertaste!", fallo: "Esta vez no acertaste.", pendiente: "Aún no hay suficientes respuestas para saber si acertaste." };

const MiResultado = ({ voto, opciones }: { voto: Voto; opciones: string[] }) => (
  <div className="space-y-1 rounded-xl border border-border bg-background px-4 py-3 font-body text-sm leading-relaxed">
    <p className="text-foreground">Tú respondiste «{opciones[voto.respuesta - 1]}».</p>
    {aciertosDe(voto).map((a) => (
      <p key={a.grupo} className="text-muted-foreground">
        Creías que {ETIQUETA_GRUPO[a.grupo]} dirían «{opciones[a.prediccion - 1]}». <strong className="text-foreground">{TEXTO_ACIERTO[a.acierto]}</strong>
      </p>
    ))}
  </div>
);

const Compartir = ({ encuesta, resultado }: { encuesta: EncuestaCerrada; resultado: ResultadoEncuesta }) => {
  const [imagen, setImagen] = useState<{ blob: Blob; url: string } | null>(null);
  const [creando, setCreando] = useState(false);
  const [fallo, setFallo] = useState(false);
  const nombre = "afin-ellas-contra-ellos.png";
  const urlImagen = imagen?.url;
  useEffect(() => () => { if (urlImagen) URL.revokeObjectURL(urlImagen); }, [urlImagen]);

  const crear = async () => {
    setCreando(true);
    setFallo(false);
    try {
      const blob = await crearImagenResultado({ pregunta: encuesta.pregunta, opciones: encuesta.opciones, resultado });
      setImagen({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setFallo(true);
    } finally {
      setCreando(false);
    }
  };

  if (!imagen) {
    return (
      <div className="space-y-2">
        <button type="button" onClick={crear} disabled={creando} className={`${botonSecundario} w-full sm:w-auto`}>
          {creando ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" aria-hidden="true" />} Crear imagen para compartir
        </button>
        {fallo && <p role="alert" className="font-body text-sm text-rose-300">No hemos podido crear la imagen. Inténtalo de nuevo.</p>}
      </div>
    );
  }
  const compartible = puedeCompartir(imagen.blob, nombre);
  return (
    <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end">
      <img src={imagen.url} alt="Imagen del resultado de la semana, con el logo de Afín" className="w-40 rounded-xl border border-border" />
      <div className="space-y-2">
        <p className="font-body text-sm text-muted-foreground">Solo lleva el resultado general: ningún dato tuyo.</p>
        <button type="button" onClick={() => entregarFichero(imagen.blob, nombre, "Ellas contra ellos · Afín")} className={boton}>
          {compartible ? <Share2 className="h-4 w-4" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />} {compartible ? "Compartir imagen" : "Descargar imagen"}
        </button>
      </div>
    </div>
  );
};

const Cerrada = ({ encuesta, genero }: { encuesta: EncuestaCerrada; genero: string | null }) => {
  const r = encuesta.resultado;
  const mia = encuesta.mi_voto?.respuesta ?? null;

  return (
    <article className={`${tarjeta} space-y-5`}>
      <div className="space-y-1">
        <p className={rotulo}>Cerró el {fechaHoraMadrid(encuesta.cierra_at)}</p>
        <h2 className="font-display text-2xl leading-tight">{encuesta.pregunta}</h2>
      </div>
      {r && (
        <>
          <p className="flex items-center gap-2 font-display text-xl text-gold-texto">
            {r.ganador && <Trophy className="h-5 w-5 shrink-0" aria-hidden="true" />} {titularGanador(r)}
          </p>
          <div className="grid gap-6 sm:grid-cols-2">
            <Barras titulo="Lo que dijeron ellas" grupo={r.chicas} valores={r.chicas.porcentajes} opciones={encuesta.opciones} mia={genero === "chica" ? mia : null} />
            <Barras titulo="Lo que dijeron ellos" grupo={r.chicos} valores={r.chicos.porcentajes} opciones={encuesta.opciones} mia={genero === "chico" ? mia : null} />
          </div>
          <div className="grid gap-6 border-t border-border pt-5 sm:grid-cols-2">
            <div className="space-y-3">
              <Barras titulo="Lo que ellas creían que dirían ellos" grupo={r.chicas} valores={r.chicas.creen_del_otro} opciones={encuesta.opciones} />
              {r.chicas.aciertos_pct !== null && <p className="font-body text-sm text-foreground">Acertó el {pct(r.chicas.aciertos_pct)} de ellas.</p>}
            </div>
            <div className="space-y-3">
              <Barras titulo="Lo que ellos creían que dirían ellas" grupo={r.chicos} valores={r.chicos.creen_del_otro} opciones={encuesta.opciones} />
              {r.chicos.aciertos_pct !== null && <p className="font-body text-sm text-foreground">Acertó el {pct(r.chicos.aciertos_pct)} de ellos.</p>}
            </div>
          </div>
        </>
      )}
      {encuesta.mi_voto && <MiResultado voto={encuesta.mi_voto} opciones={encuesta.opciones} />}
      {r && (r.chicas.suficientes || r.chicos.suficientes) && <Compartir encuesta={encuesta} resultado={r} />}
    </article>
  );
};

const Siguiente = ({ abreAt }: { abreAt: string | null }) => (
  <section className={`${tarjeta} space-y-3`}>
    <h2 className="flex items-center gap-2 font-display text-2xl"><CalendarClock className="h-5 w-5 text-gold-texto" aria-hidden="true" /> Ahora no hay ninguna encuesta abierta</h2>
    <p className="font-body text-base leading-relaxed text-muted-foreground">
      {abreAt
        ? <>La siguiente empieza el <strong className="text-foreground">{fechaHoraMadrid(abreAt)}</strong> (hora de Madrid).</>
        : "Estamos preparando la siguiente pregunta. Vuelve pronto."}
    </p>
  </section>
);

const Abierta = ({ datos, userId }: { datos: MiEncuesta & { abierta: EncuestaAbierta }; userId: string | undefined }) => {
  const { abierta, estado } = datos;
  return (
    <section className={`${tarjeta} space-y-6`}>
      <div className="space-y-2">
        <p className={rotulo}>Pregunta de la semana · cierra el {fechaHoraMadrid(abierta.cierra_at)}</p>
        <h2 className="font-display text-3xl leading-tight">{abierta.pregunta}</h2>
      </div>
      {estado === "ok" && userId ? (
        <Votar key={abierta.id} encuesta={abierta} genero={datos.genero} userId={userId} />
      ) : estado === "faltan_datos" && userId ? (
        <CompletarDatos faltan={datos.faltan} userId={userId} />
      ) : (
        <>
          <ul className="grid gap-2 sm:grid-cols-3">
            {abierta.opciones.map((o) => (
              <li key={o} className="rounded-xl border border-border bg-background px-4 py-3 font-body text-sm text-foreground">{o}</li>
            ))}
          </ul>
          {estado === "menor" && <p role="alert" className="font-body text-sm text-muted-foreground">La encuesta es solo para mayores de 18 años.</p>}
          {estado === "sin_test" && (
            <div className="space-y-3">
              <p className="font-body text-base leading-relaxed text-muted-foreground">Para votar necesitamos tu test: son 9 preguntas y 2 minutos, y con él guardamos tu género y tu edad.</p>
              <Link to="/quiz" className={boton}>Hacer el test</Link>
            </div>
          )}
        </>
      )}
    </section>
  );
};

/** Encuesta semanal «Ellas contra ellos»: una pregunta por semana, mi respuesta y mi predicción sobre el otro grupo. */
const Encuesta = () => {
  const sesion = useSesion();
  const userId = sesion?.user.id;
  const { data, isLoading, isError, refetch } = useMiEncuesta(userId, sesion !== undefined);
  const cargando = sesion === undefined || isLoading;
  const sinEntrar = data?.estado === "sin_sesion" || data?.estado === "necesita_enlace";
  const nombre = data?.nombre?.trim().split(/\s+/)[0];

  // La página se queda abierta: al llegar la hora de apertura o de cierre se vuelve a pedir el estado.
  const proximoCambio = data?.abierta?.cierra_at ?? data?.siguiente_abre_at ?? null;
  useEffect(() => {
    if (!proximoCambio) return;
    const espera = new Date(proximoCambio).getTime() - Date.now() + 1500;
    if (espera <= 0 || espera > 2 ** 31 - 1) return;
    const temporizador = window.setTimeout(() => refetch(), espera);
    return () => window.clearTimeout(temporizador);
  }, [proximoCambio, refetch]);

  return (
    <main className="afin-home min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-5 py-5">
        <Link to="/" aria-label="Afín · Inicio" className="text-3xl"><AfinLogo /></Link>
        <nav className="flex items-center gap-5 font-body text-sm text-muted-foreground">
          <Link to="/mi-perfil" className="transition-colors hover:text-foreground">Mi perfil</Link>
          {sesion && (
            <button type="button" onClick={() => supabase.auth.signOut()} className="inline-flex items-center gap-2 transition-colors hover:text-foreground">
              <LogOut className="h-4 w-4" aria-hidden="true" /> Salir
            </button>
          )}
        </nav>
      </header>

      <div className="mx-auto max-w-2xl space-y-6 px-5 pb-16 pt-2">
        <div className="space-y-2">
          <p className={rotulo}>Encuesta semanal</p>
          <h1 className="font-display text-4xl leading-tight sm:text-5xl">Ellas contra ellos</h1>
          <p className="font-body text-base leading-relaxed text-muted-foreground">
            {nombre ? `Hola, ${nombre}. ` : ""}Cada lunes, una pregunta sobre citas y amor: responde tú y adivina qué dirá el otro grupo. El domingo por la noche descubrimos quién conoce mejor a quién.
          </p>
        </div>

        {cargando ? (
          <p className="flex items-center justify-center gap-2 py-20 font-body text-sm text-muted-foreground" aria-busy="true">
            <Loader2 className="h-4 w-4 animate-spin" /> Cargando la encuesta…
          </p>
        ) : isError || !data ? (
          <p role="alert" className={`${tarjeta} font-body text-sm text-muted-foreground`}>
            No hemos podido cargar la encuesta. Recarga la página en unos segundos.
          </p>
        ) : (
          <>
            {data.abierta ? <Abierta datos={{ ...data, abierta: data.abierta }} userId={userId} /> : <Siguiente abreAt={data.siguiente_abre_at} />}
            {sinEntrar && <PedirEnlace conSesion={!!sesion} destino="/encuesta" rotulo="Para votar" para="votar" nivel={2} />}
            {!data.abierta && data.estado === "sin_test" && (
              <section className={`${tarjeta} space-y-3`}>
                <p className="font-body text-base leading-relaxed text-muted-foreground">Para votar cuando abra necesitamos tu test: son 9 preguntas y 2 minutos.</p>
                <Link to="/quiz" className={boton}>Hacer el test</Link>
              </section>
            )}
            {!data.abierta && data.estado === "faltan_datos" && userId && (
              <section className={tarjeta}><CompletarDatos faltan={data.faltan} userId={userId} /></section>
            )}
            {data.cerradas.length > 0 && (
              <div className="space-y-4 pt-4">
                <h2 className="font-display text-2xl">Resultados de las últimas semanas</h2>
                {data.cerradas.map((c) => <Cerrada key={c.id} encuesta={c} genero={data.genero} />)}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
};

export default Encuesta;
