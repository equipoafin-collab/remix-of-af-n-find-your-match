import { useState, type FormEvent } from "react";
import { Mail, MessagesSquare, Pencil, Plus, Trash2 } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { CorreosDeEncuesta, InterruptorCorreos } from "@/components/admin/encuestas/CorreosEncuesta";
import { useBorrarEncuesta, useEncuestasAdmin, useGuardarEncuesta, useGuardarReto, type DatosEncuesta } from "@/hooks/admin/useEncuestas";
import { toast } from "@/hooks/use-toast";
import { esLunes, estadoEncuesta, fechaHoraMadrid, mensajeEncuesta, siguienteLunesLibre, sumarDias, type EncuestaAdmin, type EstadoEncuesta } from "@/lib/encuesta";
import { fechaLocal } from "@/lib/perfilDisc";

const ESTADOS: Record<EstadoEncuesta, { etiqueta: string; clase: string }> = {
  programada: { etiqueta: "Programada", clase: "bg-sky-50 text-sky-700 border-sky-200" },
  abierta: { etiqueta: "Abierta", clase: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cerrada: { etiqueta: "Cerrada", clase: "bg-muted text-muted-foreground border-border" },
};

const diaCorto = (dia: string) => new Date(`${dia}T12:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
// Mediodía de ese día en UTC: cae en el mismo día de Madrid, y basta para escribir «lunes 22 de febrero de 2027».
const diaLargo = (dia: string) => fechaHoraMadrid(`${dia}T12:00:00Z`).replace(/ a las .*/, "");

const Formulario = ({ inicial, conVotos, onCerrar }: { inicial: DatosEncuesta; conVotos: boolean; onCerrar: () => void }) => {
  const guardar = useGuardarEncuesta();
  const [datos, setDatos] = useState(inicial);
  const lunes = esLunes(datos.semana);
  const listo = lunes && datos.pregunta.trim().length >= 5 && datos.opciones.every((o) => o.trim());

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!listo) return;
    guardar.mutate(datos, {
      onSuccess: () => {
        toast({ title: datos.id ? "Pregunta guardada" : "Pregunta programada" });
        onCerrar();
      },
      onError: (error) => toast({ title: "No se ha podido guardar", description: mensajeEncuesta(error, "Inténtalo de nuevo."), variant: "destructive" }),
    });
  };

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="encuesta-semana" className="font-body text-sm font-medium text-foreground">Semana (lunes)</label>
        <Input id="encuesta-semana" type="date" step={7} min="2026-01-05" value={datos.semana} disabled={conVotos} onChange={(e) => setDatos({ ...datos, semana: e.target.value })} />
        <p className={`font-body text-xs ${datos.semana && !lunes ? "text-rose-600" : "text-muted-foreground"}`}>
          {!datos.semana
            ? "Elige el lunes de la semana."
            : !lunes
              ? "Ese día no es lunes: elige el lunes de la semana."
              : `Abre el ${diaLargo(datos.semana)} a las 09:00 y cierra el ${diaLargo(sumarDias(datos.semana, 6))} a las 20:00 (hora de Madrid).`}
        </p>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="encuesta-pregunta" className="font-body text-sm font-medium text-foreground">Pregunta</label>
        <Input id="encuesta-pregunta" value={datos.pregunta} maxLength={200} onChange={(e) => setDatos({ ...datos, pregunta: e.target.value })} placeholder="¿Quién debería escribir después de la primera cita?" />
      </div>
      {datos.opciones.map((opcion, i) => (
        <div key={i} className="space-y-1.5">
          <label htmlFor={`encuesta-opcion-${i}`} className="font-body text-sm font-medium text-foreground">Opción {i + 1}</label>
          <Input
            id={`encuesta-opcion-${i}`} value={opcion} maxLength={60} disabled={conVotos}
            onChange={(e) => setDatos({ ...datos, opciones: datos.opciones.map((o, j) => (j === i ? e.target.value : o)) })}
          />
        </div>
      ))}
      {conVotos && <p className="font-body text-xs text-muted-foreground">Esta pregunta ya tiene votos: solo se puede corregir el texto de la pregunta.</p>}
      <DialogFooter>
        <button type="button" onClick={onCerrar} className="px-4 py-2 rounded-full text-sm font-body font-medium border border-border text-muted-foreground hover:text-foreground">Cancelar</button>
        <button type="submit" disabled={!listo || guardar.isPending} className="px-4 py-2 rounded-full text-sm font-body font-medium bg-foreground text-background disabled:opacity-50">
          {guardar.isPending ? "Guardando…" : datos.id ? "Guardar cambios" : "Programar pregunta"}
        </button>
      </DialogFooter>
    </form>
  );
};

const PREGUNTA_VACIA = () => ({ pregunta: "", opciones: ["", "", ""] });

/** Reto nuevo: un lunes y tres preguntas con tres opciones cada una. */
const FormularioReto = ({ semanaInicial, onCerrar }: { semanaInicial: string; onCerrar: () => void }) => {
  const guardar = useGuardarReto();
  const [semana, setSemana] = useState(semanaInicial);
  const [preguntas, setPreguntas] = useState([PREGUNTA_VACIA(), PREGUNTA_VACIA(), PREGUNTA_VACIA()]);
  const lunes = esLunes(semana);
  const listo = lunes && preguntas.every((q) => q.pregunta.trim().length >= 5 && q.opciones.every((o) => o.trim()));
  const cambiar = (i: number, q: { pregunta: string; opciones: string[] }) => setPreguntas(preguntas.map((x, j) => (j === i ? q : x)));

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!listo) return;
    guardar.mutate({ semana, preguntas }, {
      onSuccess: () => { toast({ title: "Reto programado" }); onCerrar(); },
      onError: (error) => toast({ title: "No se ha podido guardar", description: mensajeEncuesta(error, "Inténtalo de nuevo."), variant: "destructive" }),
    });
  };

  return (
    <form onSubmit={enviar} className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="reto-semana" className="font-body text-sm font-medium text-foreground">Semana (lunes)</label>
        <Input id="reto-semana" type="date" step={7} min="2026-01-05" value={semana} onChange={(e) => setSemana(e.target.value)} />
        <p className={`font-body text-xs ${semana && !lunes ? "text-rose-600" : "text-muted-foreground"}`}>
          {!semana ? "Elige el lunes de la semana." : !lunes ? "Ese día no es lunes: elige el lunes de la semana."
            : `Abre el ${diaLargo(semana)} a las 09:00 y cierra el ${diaLargo(sumarDias(semana, 6))} a las 20:00 (hora de Madrid).`}
        </p>
      </div>
      {preguntas.map((q, i) => (
        <fieldset key={i} className="space-y-2 rounded-xl border border-border p-3">
          <legend className="px-1 font-body text-sm font-medium text-foreground">Pregunta {i + 1} de 3</legend>
          <Input aria-label={`Texto de la pregunta ${i + 1}`} value={q.pregunta} maxLength={200} placeholder="Escribe la pregunta" onChange={(e) => cambiar(i, { ...q, pregunta: e.target.value })} />
          <div className="grid gap-2 sm:grid-cols-3">
            {q.opciones.map((o, j) => (
              <Input key={j} aria-label={`Pregunta ${i + 1}, opción ${j + 1}`} value={o} maxLength={60} placeholder={`Opción ${j + 1}`} onChange={(e) => cambiar(i, { ...q, opciones: q.opciones.map((x, k) => (k === j ? e.target.value : x)) })} />
            ))}
          </div>
        </fieldset>
      ))}
      <DialogFooter>
        <button type="button" onClick={onCerrar} className="px-4 py-2 rounded-full text-sm font-body font-medium border border-border text-muted-foreground hover:text-foreground">Cancelar</button>
        <button type="submit" disabled={!listo || guardar.isPending} className="px-4 py-2 rounded-full text-sm font-body font-medium bg-foreground text-background disabled:opacity-50">
          {guardar.isPending ? "Guardando…" : "Programar reto"}
        </button>
      </DialogFooter>
    </form>
  );
};

/** Encuesta semanal «Ellas contra ellos»: preguntas programadas y participación por grupo (sin respuestas ni porcentajes). */
const Encuestas = () => {
  const { data: encuestas = [], isLoading, isError } = useEncuestasAdmin();
  const borrar = useBorrarEncuesta();
  const [editando, setEditando] = useState<{ datos: DatosEncuesta; conVotos: boolean } | null>(null);
  const [correosDe, setCorreosDe] = useState<string | null>(null);
  const encuestaCorreos = encuestas.find((e) => e.id === correosDe);

  const [retoNuevo, setRetoNuevo] = useState<string | null>(null);
  const programadas = encuestas.filter((e) => !e.borrador);
  const retos = new Set(programadas.map((e) => e.semana)).size;
  const nueva = () => setRetoNuevo(siguienteLunesLibre(fechaLocal(new Date()), programadas.map((e) => e.semana)));
  const editar = (e: EncuestaAdmin) =>
    setEditando({ datos: { id: e.id, semana: e.semana, pregunta: e.pregunta, opciones: [...e.opciones] }, conVotos: e.chicas + e.chicos + e.otros > 0 });

  return (
    <div className="p-4 md:p-8 space-y-6">
      <header className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
            <MessagesSquare className="w-6 h-6 text-gold" /> Encuesta semanal
          </h1>
          <p className="font-body text-sm text-muted-foreground mt-1">
            «Lee la mente» · {retos} retos de tres preguntas ({encuestas.length - programadas.length} preguntas en borrador) · cada reto abre el lunes a las 09:00 y cierra el domingo a las 20:00 (hora de Madrid)
          </p>
        </div>
        <button onClick={nueva} className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-body font-medium bg-foreground text-background">
          <Plus className="w-4 h-4" /> Nuevo reto
        </button>
      </header>

      <InterruptorCorreos />

      <p className="font-body text-sm text-muted-foreground">
        Aquí solo se ve cuánta gente ha participado en cada grupo. Las respuestas de cada persona no se muestran a nadie, y los porcentajes aparecen en la página de la encuesta cuando cierra, solo de los grupos con 30 respuestas o más.
      </p>

      <div className="border border-border rounded-2xl overflow-x-auto bg-card">
        {isLoading ? (
          <p className="p-8 text-center font-body text-sm text-muted-foreground">Cargando…</p>
        ) : isError ? (
          <p className="p-8 text-center font-body text-sm text-rose-600">No se han podido cargar las preguntas</p>
        ) : encuestas.length === 0 ? (
          <p className="p-8 text-center font-body text-sm text-muted-foreground">Todavía no hay preguntas programadas.</p>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-muted">
                {["Semana", "Pregunta", "Estado", "Chicas", "Chicos", "No binario / otro", "Total", ""].map((h, i) => (
                  <th key={i} className="text-left px-4 py-3 font-body text-xs font-semibold text-muted-foreground uppercase whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {encuestas.map((e) => {
                const estado = e.borrador ? { etiqueta: "Borrador", clase: "bg-amber-50 text-amber-700 border-amber-200" } : ESTADOS[estadoEncuesta(e.abre_at, e.cierra_at)];
                const total = e.chicas + e.chicos + e.otros;
                return (
                  <tr key={e.id} className="border-t border-border align-top">
                    <td className="px-4 py-3 font-body text-sm text-foreground whitespace-nowrap">
                      {e.borrador ? "Sin programar" : diaCorto(e.semana)}
                      {!e.borrador && <span className="block text-xs text-muted-foreground mt-0.5">Pregunta {e.orden} de 3</span>}
                    </td>
                    <td className="px-4 py-3 font-body text-sm text-foreground min-w-[16rem]">
                      {e.pregunta}
                      <span className="block text-xs text-muted-foreground mt-0.5">{e.opciones.join(" · ")}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-body font-medium border ${estado.clase}`}>{estado.etiqueta}</span>
                      {e.pista && <span className="block font-body text-xs text-muted-foreground mt-1">{e.pista_aprobada_at ? "Pista aprobada" : "Pista en borrador"}</span>}
                    </td>
                    <td className="px-4 py-3 font-body text-sm text-muted-foreground tabular-nums">{e.chicas}</td>
                    <td className="px-4 py-3 font-body text-sm text-muted-foreground tabular-nums">{e.chicos}</td>
                    <td className="px-4 py-3 font-body text-sm text-muted-foreground tabular-nums">{e.otros}</td>
                    <td className="px-4 py-3 font-body text-sm font-semibold text-foreground tabular-nums">{total}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <button onClick={() => setCorreosDe(e.id)} aria-label={`Correos y pista de la pregunta del ${diaCorto(e.semana)}`} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted">
                        <Mail className="w-4 h-4" />
                      </button>
                      <button onClick={() => editar(e)} aria-label={`Editar la pregunta del ${diaCorto(e.semana)}`} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted">
                        <Pencil className="w-4 h-4" />
                      </button>
                      {total === 0 && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <button aria-label={`Borrar la pregunta del ${diaCorto(e.semana)}`} className="p-2 rounded-lg text-muted-foreground hover:text-rose-600 hover:bg-muted">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>¿Borrar esta pregunta?</AlertDialogTitle>
                              <AlertDialogDescription>«{e.pregunta}» dejará de estar programada para la semana del {diaCorto(e.semana)}.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => borrar.mutate(e.id, { onError: (error) => toast({ title: "No se ha podido borrar", description: mensajeEncuesta(error, "Inténtalo de nuevo."), variant: "destructive" }) })}
                              >
                                Sí, borrar
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <Dialog open={!!editando} onOpenChange={(abierto) => !abierto && setEditando(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editando?.datos.id ? "Editar pregunta" : "Nueva pregunta"}</DialogTitle>
            <DialogDescription>Cada pregunta tiene tres opciones. Para programar un borrador, cámbiale la semana a un lunes con hueco.</DialogDescription>
          </DialogHeader>
          {editando && <Formulario key={editando.datos.id ?? "nueva"} inicial={editando.datos} conVotos={editando.conVotos} onCerrar={() => setEditando(null)} />}
        </DialogContent>
      </Dialog>
      <Dialog open={!!retoNuevo} onOpenChange={(abierto) => !abierto && setRetoNuevo(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nuevo reto</DialogTitle>
            <DialogDescription>Un reto son tres preguntas que se responden seguidas, cada una con tres opciones.</DialogDescription>
          </DialogHeader>
          {retoNuevo && <FormularioReto key={retoNuevo} semanaInicial={retoNuevo} onCerrar={() => setRetoNuevo(null)} />}
        </DialogContent>
      </Dialog>
      {encuestaCorreos && <CorreosDeEncuesta key={encuestaCorreos.id} encuesta={encuestaCorreos} reto={programadas.filter((x) => x.semana === encuestaCorreos.semana)} onCerrar={() => setCorreosDe(null)} />}
    </div>
  );
};

export default Encuestas;
