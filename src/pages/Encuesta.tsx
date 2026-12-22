import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CalendarClock, Check, Download, Image as ImageIcon, Loader2, LogOut, Share2, Trophy } from "lucide-react";
import AfinLogo from "@/components/AfinLogo";
import { ElegirSexo, FormularioDatos } from "@/components/juego/PasosJuego";
import PedirEnlace from "@/components/perfil/PedirEnlace";
import { supabase } from "@/integrations/supabase/client";
import { useSesion } from "@/hooks/cliente/useMiArea";
import { useMiEncuesta, useVotarReto } from "@/hooks/useEncuesta";
import { useDispositivoJuego, useGuardarJuego, useResultadoPorCorreo, useVotarJuego } from "@/hooks/useJuego";
import { pct, SIN_RESPUESTAS, titularGanador } from "@/lib/correosEncuesta";
import { entregarFichero, puedeCompartir } from "@/lib/descargas";
import {
  aciertosDe, aciertosDelReto, ETIQUETA_GRUPO, fechaHoraMadrid, gruposAPredecir, mensajeEncuesta, votoCompleto, votoConAciertos,
  type EncuestaAbierta, type EncuestaCerrada, type Grupo, type MiEncuesta, type PreguntaReto, type ResultadoEncuesta, type RetoAbierto, type RetoCerrado, type ResultadoGrupo, type Voto,
} from "@/lib/encuesta";
import { crearImagenResultado } from "@/lib/imagenResultado";
import { guardarDispositivo, leerDispositivo, votoLocal, type DatosJugador, type Dispositivo, type Sexo, type VotoLocal } from "@/lib/juego";

const tarjeta = "rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]";
const boton = "inline-flex items-center justify-center gap-2 afin-postit afin-postit-1 min-h-12 rounded-full bg-primary px-7 py-3.5 font-body text-base text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60";
const botonSecundario = "inline-flex items-center justify-center gap-2 rounded-full border border-border px-6 py-3 font-body text-sm text-foreground transition-colors hover:bg-muted disabled:opacity-60";
const rotulo = "font-body text-xs uppercase tracking-[0.2em] text-gold-texto";

type Eleccion = Pick<Voto, "prediccion_chicos" | "prediccion_chicas"> & { respuesta: number | null };

const Opciones = ({ nombre, titulo, opciones, valor, onChange }: { nombre: string; titulo: string; opciones: string[]; valor: number | null; onChange: (n: number) => void }) => (
  <fieldset className="space-y-3">
    <legend className="font-display text-lg text-foreground">{titulo}</legend>
    <div className="grid gap-x-6 gap-y-3.5 sm:grid-cols-3">
      {opciones.map((opcion, i) => {
        const marcada = valor === i + 1;
        return (
          <label key={opcion} data-elegida={marcada} className="afin-respuesta sm:text-xl">
            <input type="radio" name={nombre} className="sr-only" checked={marcada} onChange={() => onChange(i + 1)} />
            <span>{opcion}</span>
          </label>
        );
      })}
    </div>
  </fieldset>
);

/** El formulario del voto, sin saber dónde se guarda: lo usan la encuesta real y la demo. */
export const FormularioVoto = ({ encuesta, genero, onGuardar, guardando = false, error, textoBoton = "Guardar mi voto" }: {
  encuesta: Pick<EncuestaAbierta, "opciones" | "mi_voto">; genero: string | null; onGuardar: (voto: Voto) => void; guardando?: boolean; error?: string | null; textoBoton?: string;
}) => {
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
    onGuardar({ ...eleccion, respuesta: eleccion.respuesta });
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
      {error && <p role="alert" className="font-body text-sm text-primary">{error}</p>}
      {guardado && sinCambios && (
        <p role="status" className="rounded-xl border border-border bg-background px-4 py-3 font-body text-sm leading-relaxed text-foreground">
          Tu voto está guardado. Puedes cambiarlo hasta el cierre; el resultado se verá el domingo a las 20:00.
        </p>
      )}
      <button type="submit" disabled={!completo || sinCambios || guardando} className={`${boton} w-full sm:w-auto`}>
        {guardando && <Loader2 className="h-4 w-4 animate-spin" />} {guardado ? "Cambiar mi voto" : textoBoton}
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
        {fallo && <p role="alert" className="font-body text-sm text-primary">No hemos podido crear la imagen. Inténtalo de nuevo.</p>}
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

export const Cerrada = ({ encuesta, genero }: { encuesta: EncuestaCerrada; genero: string | null }) => {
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

type PreguntaJuego = Pick<PreguntaReto, "id" | "pregunta" | "opciones">;
type RetoJuego = { cierra_at: string; preguntas: PreguntaJuego[] };
type VotoSimple = Pick<Voto, "respuesta" | "prediccion_chicos" | "prediccion_chicas">;

const volver = (alVolver: () => void, texto: string) => (
  <button type="button" onClick={alVolver} className="inline-flex items-center gap-2 font-body text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
    <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {texto}
  </button>
);

/** Las tres preguntas del reto, una por pantalla, con su indicador 1/3, 2/3, 3/3. Al terminar entrega las tres respuestas. */
const TresPreguntas = ({ reto, genero, textoFinal, guardando, error, onTerminar, alSalir }: {
  reto: RetoJuego; genero: string | null; textoFinal: string; guardando?: boolean; error?: string | null;
  onTerminar: (votos: VotoSimple[]) => void; alSalir?: () => void;
}) => {
  const [votos, setVotos] = useState<VotoSimple[]>([]);
  const [i, setI] = useState(0);
  const total = reto.preguntas.length;
  const pregunta = reto.preguntas[i];
  const ultima = i === total - 1;
  return (
    <section className={`${tarjeta} space-y-6`}>
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <p className={rotulo}>Reto de la semana · cierra el {fechaHoraMadrid(reto.cierra_at)}</p>
          <p className="shrink-0 font-display text-xl text-gold-texto" aria-label={`Pregunta ${i + 1} de ${total}`}>{i + 1}/{total}</p>
        </div>
        <div className="flex gap-2" aria-hidden="true">
          {reto.preguntas.map((q, n) => <span key={q.id} className={`h-1 flex-1 rounded-full ${n <= i ? "bg-primary" : "bg-border"}`} />)}
        </div>
        <h2 className="font-display text-3xl leading-tight">{pregunta.pregunta}</h2>
      </div>
      <FormularioVoto
        key={pregunta.id}
        encuesta={{ opciones: pregunta.opciones, mi_voto: null }}
        genero={genero}
        guardando={guardando}
        error={ultima ? error : null}
        textoBoton={ultima ? textoFinal : "Siguiente pregunta"}
        onGuardar={(v) => {
          const nuevos = [...votos.slice(0, i), v];
          setVotos(nuevos);
          if (ultima) onTerminar(nuevos); else setI(i + 1);
        }}
      />
      {i > 0 ? volver(() => setI(i - 1), "Pregunta anterior") : alSalir ? volver(alSalir, "Volver") : null}
    </section>
  );
};

/** Reto respondido: mis tres respuestas y cuándo se verá el resultado. No promete avisos. */
const RetoGuardado = ({ reto, votos, genero }: { reto: RetoJuego; votos: VotoSimple[]; genero: string | null }) => (
  <section className={`${tarjeta} space-y-5`}>
    <h2 role="status" className="flex items-center gap-2 font-display text-2xl text-gold-texto"><Check className="h-6 w-6 shrink-0" aria-hidden="true" /> Respuestas guardadas</h2>
    <ol className="space-y-4">
      {reto.preguntas.map((q, n) => {
        const v = votos[n];
        return (
          <li key={q.id} className="space-y-1 border-l-2 border-primary pl-4 font-body text-sm leading-relaxed">
            <p className="font-display text-lg leading-snug text-foreground">{n + 1}. {q.pregunta}</p>
            {v && <p className="text-foreground">Tú respondes «{q.opciones[v.respuesta - 1]}».</p>}
            {v && gruposAPredecir(genero).map((g) => {
              const pr = g === "chicos" ? v.prediccion_chicos : v.prediccion_chicas;
              return pr ? <p key={g} className="text-muted-foreground">Crees que {ETIQUETA_GRUPO[g]} dirán «{q.opciones[pr - 1]}».</p> : null;
            })}
          </li>
        );
      })}
    </ol>
    <p className="font-body text-base leading-relaxed text-muted-foreground">
      El resultado se verá el <strong className="text-foreground">{fechaHoraMadrid(reto.cierra_at)}</strong> (hora de Madrid). Vuelve entonces a esta página para descubrir cuántas has acertado de {reto.preguntas.length}.
    </p>
  </section>
);

/**
 * El recorrido del reto sin entrar con correo: «Soy chica / Soy chico», las tres preguntas seguidas, el formulario
 * de datos (una sola vez) y las respuestas guardadas. No sabe dónde se guarda: lo usan el juego real y la demo.
 * Quien ya dejó sus datos en este dispositivo (generoConocido) ve las preguntas directamente.
 */
export const RecorridoJuego = ({ reto, generoConocido, guardado, onVotar, onRegistrar, guardando = false, error, nota, pie, despues }: {
  reto: RetoJuego;
  generoConocido: Sexo | null;
  guardado: VotoLocal[] | null;
  onVotar: (votos: VotoLocal[]) => void;
  onRegistrar: (votos: VotoLocal[], datos: DatosJugador) => void;
  guardando?: boolean;
  error?: string | null;
  /** Aviso sobre el formulario de datos (la demo dice que no guarda nada). */
  nota?: string;
  /** Bajo los botones de «Soy chica / Soy chico». */
  pie?: ReactNode;
  /** Tras la tarjeta de ese primer paso. */
  despues?: ReactNode;
}) => {
  const [sexo, setSexo] = useState<Sexo | null>(null);
  const [votos, setVotos] = useState<VotoLocal[] | null>(null);

  if (guardado) return <RetoGuardado reto={reto} votos={guardado} genero={guardado[0]?.genero ?? null} />;
  if (generoConocido) {
    return <TresPreguntas reto={reto} genero={generoConocido} guardando={guardando} error={error} textoFinal="Guardar mis respuestas" onTerminar={(vs) => onVotar(vs.map((v) => votoLocal(generoConocido, v)))} />;
  }
  if (!sexo) {
    return (
      <>
        <section className={`${tarjeta} space-y-5`}>
          <ElegirSexo onElegir={setSexo} />
          {pie}
        </section>
        {despues}
      </>
    );
  }
  if (!votos) {
    return <TresPreguntas reto={reto} genero={sexo} textoFinal="Continuar" onTerminar={(vs) => setVotos(vs.map((v) => votoLocal(sexo, v)))} alSalir={() => setSexo(null)} />;
  }
  return (
    <section className={`${tarjeta} space-y-6`}>
      <FormularioDatos nota={nota} enviando={guardando} error={error} onEnviar={(datos) => onRegistrar(votos, datos)} />
      {volver(() => setVotos(null), "Cambiar mis respuestas")}
    </section>
  );
};

/** El reto con la sesión iniciada: tres respuestas de una vez y un solo intento. */
const RetoSesion = ({ reto, genero, userId }: { reto: RetoAbierto; genero: string | null; userId: string }) => {
  const votar = useVotarReto(userId);
  const mios = reto.preguntas.map((q) => q.mi_voto);
  if (mios.some(Boolean)) return <RetoGuardado reto={reto} votos={mios as VotoSimple[]} genero={genero} />;
  return (
    <TresPreguntas
      reto={reto} genero={genero} textoFinal="Guardar mis respuestas" guardando={votar.isPending}
      error={votar.isError ? mensajeEncuesta(votar.error, "No hemos podido guardar tus respuestas. Inténtalo de nuevo en unos segundos.") : null}
      onTerminar={(vs) => votar.mutate(vs.map((voto, n) => ({ encuestaId: reto.preguntas[n].id, voto })))}
    />
  );
};

/** El juego real sin sesión: lo que este dispositivo recuerda decide si hay que pedir el sexo y los datos. */
const Juego = ({ reto, conSesion }: { reto: RetoAbierto; conSesion: boolean }) => {
  const [disp, setDisp] = useState<Dispositivo>(leerDispositivo);
  const [pedirEnlace, setPedirEnlace] = useState(false);
  const comprobacion = useDispositivoJuego(disp.llave);
  const registrar = useGuardarJuego();
  const votar = useVotarJuego();
  const resultadoPorCorreo = useResultadoPorCorreo();
  const recordar = (d: Dispositivo) => { guardarDispositivo(d); setDisp(d); };

  // La llave ya no vale (se borraron los datos): se olvida y se vuelve a empezar, conservando los votos anotados aquí.
  const llaveCaducada = !!disp.llave && (comprobacion.data === null || (votar.isError && mensajeEncuesta(votar.error, "").includes("volver a pedirte")));
  useEffect(() => {
    if (llaveCaducada) { guardarDispositivo({ ...disp, llave: null, genero: null }); setDisp({ ...disp, llave: null, genero: null }); }
  }, [llaveCaducada, disp]);

  if (disp.llave && comprobacion.isLoading) {
    return <p className="flex items-center justify-center gap-2 py-12 font-body text-sm text-muted-foreground" aria-busy="true"><Loader2 className="h-4 w-4 animate-spin" /> Cargando el reto…</p>;
  }
  const mutacion = disp.llave ? votar : registrar;
  const anotados = reto.preguntas.map((q) => disp.votos[q.id]);
  const conIds = (votos: VotoLocal[]) => votos.map((voto, n) => ({ encuestaId: reto.preguntas[n].id, voto }));
  const anotar = (votos: VotoLocal[]) => ({ ...disp.votos, ...Object.fromEntries(votos.map((v, n) => [reto.preguntas[n].id, v])) });
  return (
    <RecorridoJuego
      reto={reto}
      generoConocido={disp.llave && !llaveCaducada ? comprobacion.data ?? disp.genero : null}
      guardado={anotados.every(Boolean) ? anotados : null}
      nota={resultadoPorCorreo ? "Te enviaremos el resultado a este correo." : undefined}
      guardando={mutacion.isPending}
      error={mutacion.isError ? mensajeEncuesta(mutacion.error, "No hemos podido guardar tus respuestas. Inténtalo de nuevo en unos segundos.") : null}
      onVotar={(votos) => disp.llave && votar.mutate({ llave: disp.llave, votos: conIds(votos) }, {
        onSuccess: () => recordar({ ...disp, votos: anotar(votos) }),
      })}
      onRegistrar={(votos, datos) => registrar.mutate({ votos: conIds(votos), datos }, {
        onSuccess: (llave) => recordar({ llave, genero: votos[0].genero, votos: anotar(votos) }),
      })}
      pie={
        <button type="button" onClick={() => setPedirEnlace((v) => !v)} aria-expanded={pedirEnlace} className="font-body text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
          Ya he jugado antes
        </button>
      }
      despues={pedirEnlace && <PedirEnlace conSesion={conSesion} destino="/encuesta" rotulo="Ya he jugado antes" para="seguir jugando" nivel={2} juego />}
    />
  );
};

/** Un reto cerrado: cuántas he acertado de tres y el resultado de cada pregunta. */
export const RetoCerradoVista = ({ reto, genero }: { reto: RetoCerrado; genero: string | null }) => {
  const { aciertos, sabidas, total } = aciertosDelReto(reto.preguntas.map((q) => q.mi_voto));
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className={rotulo}>Reto cerrado el {fechaHoraMadrid(reto.cierra_at)}</p>
        {sabidas > 0 && <p className="font-display text-3xl leading-tight text-gold-texto">Has acertado {aciertos} de {total}</p>}
      </div>
      {reto.preguntas.map((q) => <Cerrada key={q.id} encuesta={q} genero={genero} />)}
    </div>
  );
};

const Siguiente = ({ abreAt }: { abreAt: string | null }) => (
  <section className={`${tarjeta} space-y-3`}>
    <h2 className="flex items-center gap-2 font-display text-2xl"><CalendarClock className="h-5 w-5 shrink-0 text-gold-texto" aria-hidden="true" /> Ahora no hay ningún reto abierto</h2>
    <p className="font-body text-base leading-relaxed text-muted-foreground">
      {abreAt
        ? <>El siguiente empieza el <strong className="text-foreground">{fechaHoraMadrid(abreAt)}</strong> (hora de Madrid). Vuelve entonces a esta página para jugar.</>
        : "Estamos preparando el siguiente reto. Vuelve pronto."}
    </p>
  </section>
);

/** «Lee la mente», la encuesta semanal «Ellas contra ellos»: una pregunta por semana, mi respuesta y mi predicción sobre el otro grupo. */
const Encuesta = () => {
  const sesion = useSesion();
  const userId = sesion?.user.id;
  const { data, isLoading, isError, refetch } = useMiEncuesta(userId, sesion !== undefined);
  const cargando = sesion === undefined || isLoading;
  const nombre = data?.nombre?.trim().split(/\s+/)[0];
  const conPerfil = data?.estado === "ok" && !!userId;
  const local = leerDispositivo();

  // La página se queda abierta: al llegar la hora de apertura o de cierre se vuelve a pedir el estado.
  const proximoCambio = data?.reto?.cierra_at ?? data?.siguiente_abre_at ?? null;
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
        {sesion && (
          <nav className="flex items-center gap-5 font-body text-sm text-muted-foreground">
            <Link to="/mi-perfil" className="transition-colors hover:text-foreground">Mi perfil</Link>
            <button type="button" onClick={() => supabase.auth.signOut()} className="inline-flex items-center gap-2 transition-colors hover:text-foreground">
              <LogOut className="h-4 w-4" aria-hidden="true" /> Salir
            </button>
          </nav>
        )}
      </header>

      <div className="mx-auto max-w-2xl space-y-6 px-5 pb-16 pt-2">
        <div className="space-y-2">
          <p className={rotulo}>Lee la mente</p>
          <h1 className="font-display text-4xl leading-tight sm:text-5xl">Ellas contra ellos</h1>
          <p className="font-body text-base leading-relaxed text-muted-foreground">
            {nombre ? `Hola, ${nombre}. ` : ""}Cada lunes, un reto de tres preguntas sobre citas y amor: responde tú y adivina qué dirá el otro grupo. El domingo por la noche descubrimos quién conoce mejor a quién.
          </p>
        </div>

        {cargando ? (
          <p className="flex items-center justify-center gap-2 py-20 font-body text-sm text-muted-foreground" aria-busy="true">
            <Loader2 className="h-4 w-4 animate-spin" /> Cargando el reto…
          </p>
        ) : isError || !data ? (
          <p role="alert" className={`${tarjeta} font-body text-sm text-muted-foreground`}>
            No hemos podido cargar el reto. Recarga la página en unos segundos.
          </p>
        ) : (
          <>
            {!data.reto ? (
              <Siguiente abreAt={data.siguiente_abre_at} />
            ) : conPerfil ? (
              <RetoSesion key={data.reto.semana} reto={data.reto} genero={data.genero} userId={userId} />
            ) : data.estado === "menor" ? (
              <section className={`${tarjeta} space-y-6`}>
                <p role="alert" className="font-body text-sm text-muted-foreground">El juego es solo para mayores de 18 años.</p>
              </section>
            ) : (
              <Juego key={data.reto.semana} reto={data.reto} conSesion={!!sesion} />
            )}
            {data.retos_cerrados.length > 0 && (
              <div className="space-y-8 pt-4">
                <h2 className="font-display text-2xl">Resultados de las últimas semanas</h2>
                {data.retos_cerrados.map((r) => {
                  const preguntas = conPerfil ? r.preguntas : r.preguntas.map((q) => {
                    const mio = local.votos[q.id];
                    return mio ? { ...q, mi_voto: q.resultado ? votoConAciertos(mio, q.resultado) : mio } : q;
                  });
                  return <RetoCerradoVista key={r.semana} reto={{ ...r, preguntas }} genero={conPerfil ? data.genero : local.genero} />;
                })}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
};

export default Encuesta;
