import { Link } from "react-router-dom";
import { Flame, Gamepad2, Loader2, LogOut, MessagesSquare, Radar, ShieldCheck, Trash2 } from "lucide-react";
import AfinLogo from "@/components/AfinLogo";
import PedirEnlace from "@/components/perfil/PedirEnlace";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useSesion } from "@/hooks/cliente/useMiArea";
import { useMiHistorialEncuestas } from "@/hooks/useEncuesta";
import { useMisPartidasQuiz } from "@/hooks/useQuiz";
import { RUTA_QUIZ, titularGanadorQuiz } from "@/lib/quiz";
import { aciertosDe, ETIQUETA_GRUPO, type MiHistorial } from "@/lib/encuesta";
import { useMiPerfilDisc, useRetirarPermisoCorreos, useSolicitarBorrado } from "@/hooks/useMiPerfilDisc";
import { useToast } from "@/hooks/use-toast";
import { DISC_META, porcentajesEnteros, type DiscType } from "@/lib/disc";
import { etiquetaGenero, type PerfilDisc, type ResultadoPerfilDisc } from "@/lib/perfilDisc";

const tarjeta = "rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]";
const boton = "inline-flex items-center justify-center gap-2 afin-postit afin-postit-3 min-h-12 rounded-full bg-primary px-7 py-3.5 font-body text-base text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60";
const botonSecundario = "inline-flex items-center justify-center gap-2 rounded-full border border-border px-6 py-3 font-body text-sm text-foreground transition-colors hover:bg-muted disabled:opacity-60";
const rotulo = "font-body text-xs uppercase tracking-[0.2em] text-gold-texto";

const fecha = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }) : "—";
// Las fechas sin hora (nacimiento) se leen como día local, no como medianoche UTC.
const fechaDia = (dia: string | null) => (dia ? fecha(`${dia}T12:00:00`) : "—");

const ETIQUETAS: Record<DiscType, string> = { D: "Dominante", I: "Influyente", S: "Estable", C: "Concienzudo" };

const Resultado = ({ resultado }: { resultado: ResultadoPerfilDisc }) => {
  const principal = DISC_META[resultado.primary_style];
  const secundario = DISC_META[resultado.secondary_style];
  const porcentajes = porcentajesEnteros({ D: resultado.percent_d, I: resultado.percent_i, S: resultado.percent_s, C: resultado.percent_c });

  return (
    <section className={`${tarjeta} space-y-5`}>
      <div className="space-y-1">
        <p className={rotulo}>Tu resultado DISC · {fecha(resultado.created_at)}</p>
        <h2 className="font-display text-2xl sm:text-3xl">
          <span aria-hidden="true">{principal.emoji}</span> {principal.title}
        </h2>
        <p className="font-body text-base leading-relaxed text-muted-foreground">{principal.description}</p>
      </div>
      <div className="space-y-3">
        {(Object.keys(ETIQUETAS) as DiscType[]).map((tipo) => (
          <div key={tipo} className="space-y-1">
            <div className="flex items-center justify-between font-body text-sm">
              <span className={tipo === resultado.primary_style ? "text-foreground" : "text-muted-foreground"}>{ETIQUETAS[tipo]}</span>
              <span className="tabular-nums text-muted-foreground">{Math.round(porcentajes[tipo])}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${DISC_META[tipo].gradient} ${tipo === resultado.primary_style ? "" : "opacity-50"}`}
                style={{ width: `${porcentajes[tipo]}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="space-y-3 border-t border-border pt-5 font-body text-sm leading-relaxed text-muted-foreground">
        <p><strong className="text-foreground">Así eres en pareja.</strong> {principal.enPareja}</p>
        <p><strong className="text-foreground">Tu forma de querer.</strong> {principal.querer}</p>
        <p><strong className="text-foreground">Tu estilo secundario, {secundario.title}.</strong> {secundario.enPareja}</p>
      </div>
      <Link to="/quiz" className={botonSecundario}>Repetir el test</Link>
    </section>
  );
};

const ACIERTO = { acierto: "Acertaste", fallo: "No acertaste", pendiente: "Aún sin suficientes respuestas" };
const semanas = (n: number) => (n === 1 ? "1 semana seguida" : `${n} semanas seguidas`);

export const HistorialEncuestas = ({ datos }: { datos: MiHistorial }) => (
  <>
    <dl className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border border-border bg-background px-4 py-3">
        <dt className="flex items-center gap-2 font-body text-sm text-muted-foreground"><Flame className="h-4 w-4 text-gold-texto" aria-hidden="true" /> Racha</dt>
        <dd className="font-display text-2xl text-foreground">{semanas(datos.racha)}</dd>
        <dd className="font-body text-xs text-muted-foreground">votando sin saltarte ninguna</dd>
      </div>
      <div className="rounded-xl border border-border bg-background px-4 py-3">
        <dt className="flex items-center gap-2 font-body text-sm text-muted-foreground"><Radar className="h-4 w-4 text-gold-texto" aria-hidden="true" /> Radar</dt>
        <dd className="font-display text-2xl text-foreground">{datos.radar ? `${datos.radar.porcentaje} % de aciertos` : "Aún sin datos"}</dd>
        <dd className="font-body text-xs text-muted-foreground">
          {datos.radar ? `${datos.radar.aciertos} de ${datos.radar.evaluadas} predicciones` : "se calcula cuando cierren tus encuestas"}
        </dd>
      </div>
    </dl>
    {datos.historial.length > 0 && (
      <ul className="divide-y divide-border border-t border-border">
        {datos.historial.map((h) => (
          <li key={h.id} className="space-y-1 py-4 font-body text-sm leading-relaxed">
            <p className="text-foreground">{h.pregunta}</p>
            <p className="text-muted-foreground">Tu respuesta: «{h.opciones[h.voto.respuesta - 1]}»</p>
            {aciertosDe(h.voto).map((a) => (
              <p key={a.grupo} className="text-muted-foreground">
                Tu predicción sobre {ETIQUETA_GRUPO[a.grupo]}: «{h.opciones[a.prediccion - 1]}»
                {" · "}
                <span className={a.acierto === "acierto" ? "text-gold-texto" : "text-foreground"}>{h.cerrada ? ACIERTO[a.acierto] : "Se sabrá al cierre"}</span>
              </p>
            ))}
          </li>
        ))}
      </ul>
    )}
  </>
);

const MisEncuestas = ({ userId }: { userId: string }) => {
  const { data } = useMiHistorialEncuestas(userId);
  return (
    <section className={`${tarjeta} space-y-4`}>
      <h2 className="flex items-center gap-2 font-display text-xl"><MessagesSquare className="h-5 w-5 text-gold-texto" aria-hidden="true" /> Ellas contra ellos</h2>
      <p className="font-body text-sm leading-relaxed text-muted-foreground">
        Cada semana, una pregunta: responde tú y adivina qué dirá el otro grupo. Aquí guardamos tus respuestas; solo las ves tú.
      </p>
      {data && <HistorialEncuestas datos={data} />}
      <Link to="/encuesta" className={boton}>Ir a la encuesta semanal</Link>
    </section>
  );
};

/** Quiz en directo: el enlace aparece solo con el quiz publicado; debajo, mi puntuación en cada partida. */
const MiQuiz = ({ userId }: { userId: string }) => {
  const { data } = useMisPartidasQuiz(userId);
  if (!data || (!data.publicado && data.partidas.length === 0)) return null;
  return (
    <section className={`${tarjeta} space-y-4`}>
      <h2 className="flex items-center gap-2 font-display text-xl"><Gamepad2 className="h-5 w-5 text-gold-texto" aria-hidden="true" /> Quiz en directo</h2>
      <p className="font-body text-sm leading-relaxed text-muted-foreground">
        Diez preguntas de 15 segundos, ellas contra ellos. Aquí guardamos tu puntuación de cada partida; solo la ves tú.
      </p>
      {data.partidas.length > 0 && (
        <ul className="divide-y divide-border border-t border-border">
          {data.partidas.map((p) => (
            <li key={p.id} className="flex items-baseline justify-between gap-3 py-3 font-body text-sm">
              <span className="text-muted-foreground">{fecha(p.fecha)} · {titularGanadorQuiz(p.ganador)}</span>
              <span className="text-foreground tabular-nums">{p.intentos > 0 ? `${p.aciertos} de ${p.intentos} ${p.intentos === 1 ? "acierto" : "aciertos"}` : "Sin adivinar"}</span>
            </li>
          ))}
        </ul>
      )}
      {data.publicado && <Link to={RUTA_QUIZ} className={boton}>Ir al quiz en directo</Link>}
    </section>
  );
};

const Permisos = ({ perfil, userId }: { perfil: PerfilDisc; userId: string }) => {
  const retirar = useRetirarPermisoCorreos(userId);
  const borrar = useSolicitarBorrado(userId);
  const { toast } = useToast();
  const fallo = () => toast({ title: "No hemos podido guardar el cambio", description: "Inténtalo de nuevo en unos segundos.", variant: "destructive" });

  return (
    <>
      <section className={`${tarjeta} space-y-4`}>
        <h2 className="flex items-center gap-2 font-display text-xl"><ShieldCheck className="h-5 w-5 text-gold-texto" aria-hidden="true" /> Tus permisos</h2>
        <div className="space-y-1 font-body text-sm leading-relaxed">
          <p className="text-foreground">Guardar mis datos y mi resultado</p>
          <p className="text-muted-foreground">
            Aceptado el {fecha(perfil.consentimiento_datos_at)}{perfil.consentimiento_datos_version ? ` · versión ${perfil.consentimiento_datos_version}` : ""}.
          </p>
        </div>
        <div className="space-y-2 border-t border-border pt-4 font-body text-sm leading-relaxed">
          <p className="text-foreground">Recibir encuestas semanales, resultados y avisos de juegos por correo</p>
          {perfil.consentimiento_correos ? (
            <>
              <p className="text-muted-foreground">
                Activo desde el {fecha(perfil.consentimiento_correos_at)}{perfil.consentimiento_correos_version ? ` · versión ${perfil.consentimiento_correos_version}` : ""}.
              </p>
              <button type="button" disabled={retirar.isPending} onClick={() => retirar.mutate(undefined, { onError: fallo })} className={botonSecundario}>
                {retirar.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Retirar permiso de correos
              </button>
            </>
          ) : (
            <p className="text-muted-foreground">
              {perfil.consentimiento_correos_retirado_at
                ? `No recibes correos: retiraste el permiso el ${fecha(perfil.consentimiento_correos_retirado_at)}.`
                : "No recibes correos: no diste este permiso."}
            </p>
          )}
        </div>
      </section>

      <section className={`${tarjeta} space-y-3`}>
        <h2 className="flex items-center gap-2 font-display text-xl"><Trash2 className="h-5 w-5 text-gold-texto" aria-hidden="true" /> Borrar mis datos</h2>
        {perfil.borrado_solicitado_at ? (
          <p role="status" className="font-body text-sm leading-relaxed text-muted-foreground">
            Recibimos tu petición el {fecha(perfil.borrado_solicitado_at)}. Nuestro equipo borrará tus datos y, mientras tanto, no te enviaremos correos.
          </p>
        ) : (
          <>
            <p className="font-body text-sm leading-relaxed text-muted-foreground">
              Puedes pedirnos que borremos tu perfil y tu resultado. Nuestro equipo lo hará en cuanto reciba tu petición.
            </p>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button type="button" disabled={borrar.isPending} className={botonSecundario}>Pedir que se borren mis datos</button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Quieres que borremos tus datos?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Enviaremos tu petición al equipo de Afín para que borre tu perfil y tu resultado. Dejarás de recibir correos desde ahora.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={() => borrar.mutate(undefined, { onError: fallo })}>Sí, pedir el borrado</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
      </section>
    </>
  );
};

/** «Mi perfil» de quien hizo el test DISC: entra con un enlace enviado a su correo y solo ve lo suyo. */
const MiPerfil = () => {
  const sesion = useSesion();
  const userId = sesion?.user.id;
  const { data, isLoading, isError } = useMiPerfilDisc(userId);
  const cargando = sesion === undefined || (!!userId && isLoading);

  return (
    <main className="afin-home min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-2xl items-center justify-between px-5 py-5">
        <Link to="/" aria-label="Afín · Inicio" className="text-3xl"><AfinLogo /></Link>
        {sesion && (
          <button type="button" onClick={() => supabase.auth.signOut()} className="inline-flex items-center gap-2 font-body text-sm text-muted-foreground transition-colors hover:text-foreground">
            <LogOut className="h-4 w-4" aria-hidden="true" /> Salir
          </button>
        )}
      </header>

      <div className="mx-auto max-w-2xl space-y-6 px-5 pb-16 pt-2">
        {cargando ? (
          <p className="flex items-center justify-center gap-2 py-20 font-body text-sm text-muted-foreground" aria-busy="true">
            <Loader2 className="h-4 w-4 animate-spin" /> Cargando tu perfil…
          </p>
        ) : !sesion || data?.estado === "necesita_enlace" ? (
          <PedirEnlace conSesion={!!sesion} />
        ) : isError || !data ? (
          <p role="alert" className={`${tarjeta} font-body text-sm text-muted-foreground`}>
            No hemos podido cargar tu perfil. Recarga la página en unos segundos.
          </p>
        ) : data.estado === "sin_test" ? (
          <section className={`${tarjeta} space-y-4`}>
            <p className={rotulo}>Mi perfil</p>
            <h1 className="font-display text-3xl leading-tight">Todavía no tenemos tu test</h1>
            <p className="font-body text-base leading-relaxed text-muted-foreground">
              No hay ningún test DISC hecho con este correo. Son 9 preguntas y 2 minutos.
            </p>
            <Link to="/quiz" className={boton}>Hacer el test</Link>
          </section>
        ) : (
          <>
            <div className="space-y-2">
              <p className={rotulo}>Mi perfil</p>
              <h1 className="font-display text-4xl leading-tight">
                {data.perfil.nombre ? `Hola, ${data.perfil.nombre.trim().split(/\s+/)[0]}` : "Hola"}
              </h1>
              <p className="font-body text-base leading-relaxed text-muted-foreground">
                Qué bien verte por aquí. Este es tu espacio: tu resultado, tus datos y tus permisos, solo para ti.
              </p>
            </div>
            <MisEncuestas userId={sesion.user.id} />
            <MiQuiz userId={sesion.user.id} />
            {data.resultado && <Resultado resultado={data.resultado} />}
            <section className={`${tarjeta} space-y-3`}>
              <h2 className="font-display text-xl">Tus datos</h2>
              <dl className="grid gap-3 font-body text-sm sm:grid-cols-3">
                <div><dt className="text-muted-foreground">Correo</dt><dd className="break-all text-foreground">{data.perfil.email}</dd></div>
                <div><dt className="text-muted-foreground">Fecha de nacimiento</dt><dd className="text-foreground">{fechaDia(data.perfil.fecha_nacimiento)}</dd></div>
                <div><dt className="text-muted-foreground">Género</dt><dd className="text-foreground">{etiquetaGenero(data.perfil.genero)}</dd></div>
              </dl>
            </section>
            <Permisos perfil={data.perfil} userId={sesion.user.id} />
          </>
        )}
      </div>
    </main>
  );
};

export default MiPerfil;
