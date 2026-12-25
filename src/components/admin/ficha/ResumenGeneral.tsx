import { useState } from "react";
import { CheckCircle2, HeartHandshake, ListTodo, Loader2, Pencil, RefreshCw, Repeat, Sparkles, TrendingUp, TriangleAlert, type LucideIcon } from "lucide-react";
import { useGenerarResumenGeneral, useGuardarResumenGeneral, useResumenGeneral } from "@/hooks/admin/useResumenGeneral";
import { toast } from "@/hooks/use-toast";
import type { Sesion } from "@/types/admin";
import { huellaSesiones, LISTAS_GENERAL, materialSesiones, validarResumenGeneral, type ResumenGeneral as Resumen } from "../../../../supabase/functions/_shared/resumenGeneral";

const ESTILO: Record<(typeof LISTAS_GENERAL)[number]["clave"], [LucideIcon, string, string]> = {
  temas: [Repeat, "bg-violet-100", "bg-violet-700"],
  avances: [TrendingUp, "bg-emerald-100", "bg-emerald-700"],
  pendiente: [ListTodo, "bg-amber-100", "bg-amber-700"],
  busca: [HeartHandshake, "bg-rose-100", "bg-rose-700"],
};
const boton = "inline-flex items-center gap-2 px-4 py-2 rounded-xl font-body text-sm font-semibold disabled:opacity-50";
const campo = "mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background font-body text-sm text-foreground resize-y";
const etiqueta = "font-body text-sm font-semibold text-foreground";

const Vista = ({ resumen, fechas }: { resumen: Resumen; fechas: Map<number, string> }) => (
  <div className="space-y-5">
    <p className="font-body text-base text-foreground whitespace-pre-line">{resumen.general}</p>
    {resumen.evolucion.length > 0 && (
      <ol aria-label="Cómo ha ido en cada sesión">
        {resumen.evolucion.map((e, i) => (
          <li key={e.sesion} className="flex gap-3">
            <span className="flex flex-col items-center shrink-0" aria-hidden="true">
              <span className="w-10 h-10 rounded-full bg-teal-700 text-white font-display text-lg font-bold flex items-center justify-center">{e.sesion}</span>
              {i < resumen.evolucion.length - 1 && <span className="w-1 flex-1 bg-teal-200" />}
            </span>
            <p className="font-body text-sm text-foreground pb-5">
              <span className="block text-xs text-muted-foreground">Sesión {e.sesion}{fechas.has(e.sesion) && ` · ${fechas.get(e.sesion)}`}</span>
              {e.frase}
            </p>
          </li>
        ))}
      </ol>
    )}
    <div className="grid sm:grid-cols-2 gap-3">
      {LISTAS_GENERAL.filter(({ clave }) => resumen[clave].length).map(({ clave, label }) => {
        const [Icon, fondo, circulo] = ESTILO[clave];
        return (
          <section key={clave} className={`rounded-2xl p-4 text-brand-navy ${fondo}`}>
            <h4 className="font-display text-base font-semibold flex items-center gap-2.5 mb-2">
              <span className={`w-9 h-9 rounded-full text-white flex items-center justify-center shrink-0 ${circulo}`}><Icon className="w-5 h-5" aria-hidden="true" /></span> {label}
            </h4>
            <ul className="space-y-1.5 list-disc pl-5 font-body text-sm">{resumen[clave].map((x, i) => <li key={i}>{x}</li>)}</ul>
          </section>
        );
      })}
    </div>
  </div>
);

const Editor = ({ resumen, guardar, guardando, cerrar }: { resumen: Resumen; guardar: (r: Resumen) => void; guardando: boolean; cerrar: () => void }) => {
  const [general, setGeneral] = useState(resumen.general);
  const [frases, setFrases] = useState(resumen.evolucion);
  const [listas, setListas] = useState(() => Object.fromEntries(LISTAS_GENERAL.map(({ clave }) => [clave, resumen[clave].join("\n")])));
  const enviar = () => {
    const limpio = validarResumenGeneral({ general, evolucion: frases, ...Object.fromEntries(LISTAS_GENERAL.map(({ clave }) => [clave, listas[clave].split("\n")])) });
    if (limpio) guardar(limpio);
    else toast({ title: "Falta el resumen", description: "Escribe al menos el texto principal.", variant: "destructive" });
  };
  return (
    <div className="space-y-3">
      <label className={`block ${etiqueta}`}>Resumen<textarea value={general} onChange={(e) => setGeneral(e.target.value)} rows={4} className={campo} /></label>
      {frases.map((f, i) => (
        <label key={f.sesion} className={`block ${etiqueta}`}>Sesión {f.sesion}
          <input value={f.frase} onChange={(e) => setFrases(frases.map((x, j) => (j === i ? { ...x, frase: e.target.value } : x)))} className={campo} />
        </label>
      ))}
      <div className="grid md:grid-cols-2 gap-3">
        {LISTAS_GENERAL.map(({ clave, label }) => (
          <label key={clave} className={`block ${etiqueta}`}>{label}
            <textarea value={listas[clave]} onChange={(e) => setListas({ ...listas, [clave]: e.target.value })} rows={Math.max(3, listas[clave].split("\n").length)} placeholder="Una línea por punto" className={campo} />
          </label>
        ))}
      </div>
      <div className="flex gap-2 flex-wrap">
        <button onClick={enviar} disabled={guardando} className={`${boton} bg-foreground text-background`}><CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Guardar como revisado</button>
        <button onClick={cerrar} className={`${boton} border border-border text-muted-foreground hover:text-foreground`}>Cancelar</button>
      </div>
    </div>
  );
};

/** El resumen de todas las sesiones de la persona, arriba de la lista. Avisa si hay notas nuevas que aún no recoge. */
const ResumenGeneral = ({ perfilId, sesiones }: { perfilId: string; sesiones: Sesion[] }) => {
  const { data, isLoading, error } = useResumenGeneral(perfilId);
  const generar = useGenerarResumenGeneral(perfilId);
  const guardar = useGuardarResumenGeneral(perfilId);
  const [editando, setEditando] = useState(false);
  const hechas = sesiones.filter((s) => s.estado === "realizada").sort((a, b) => Date.parse(a.fecha_hora) - Date.parse(b.fecha_hora));
  const fechas = new Map(hechas.map((s, i) => [i + 1, new Date(s.fecha_hora).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })]));
  const material = materialSesiones(sesiones);
  const resumen = data ? validarResumenGeneral(data.resumen) : null;
  const viejo = !!data && data.huella !== huellaSesiones(sesiones);
  const sinNotas = hechas.length - material.length;
  if (!hechas.length && !resumen) return null;

  const hacer = () => {
    if (data?.revisado && !window.confirm("Se sustituirá el resumen que has revisado por uno nuevo. ¿Seguir?")) return;
    setEditando(false);
    generar.mutate();
  };

  return (
    <div className="mx-5 mb-5 rounded-2xl border-2 border-teal-200 bg-background p-5 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="w-11 h-11 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0"><Sparkles className="w-6 h-6" aria-hidden="true" /></span>
        <div className="flex-1 min-w-[180px]">
          <h4 className="font-display text-lg font-semibold text-foreground">Resumen de todas las sesiones</h4>
          <p className="font-body text-sm text-muted-foreground">
            {hechas.length} sesi{hechas.length === 1 ? "ón hecha" : "ones hechas"}{sinNotas > 0 && ` · ${sinNotas} sin notas`}
            {resumen && (data?.revisado ? " · revisado" : " · falta revisarlo")}
          </p>
        </div>
        {!editando && !isLoading && !error && material.length > 0 && (
          <button onClick={hacer} disabled={generar.isPending} className={`${boton} ${!resumen || viejo ? "bg-gold text-accent-foreground hover:bg-gold/90" : "border border-border text-foreground hover:bg-muted"}`}>
            {generar.isPending ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : resumen ? <RefreshCw className="w-4 h-4" aria-hidden="true" /> : <Sparkles className="w-4 h-4" aria-hidden="true" />}
            {generar.isPending ? "Haciendo el resumen…" : resumen ? "Actualizar" : "Hacer resumen con IA"}
          </button>
        )}
      </div>
      {error ? <p className="font-body text-sm text-rose-700">No se pudo cargar el resumen: {error.message}</p>
        : isLoading ? <p className="font-body text-sm text-muted-foreground">Cargando…</p>
          : !resumen ? <p className="font-body text-sm text-muted-foreground">{material.length ? "Junta en un solo resumen lo que has apuntado en cada sesión." : "Escribe las notas de alguna sesión para poder hacerlo."}</p>
            : editando ? <Editor resumen={resumen} guardando={guardar.isPending} cerrar={() => setEditando(false)} guardar={(x) => guardar.mutate(x, { onSuccess: () => setEditando(false) })} />
              : (
                <>
                  {viejo && <p className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 font-body text-sm text-amber-900"><TriangleAlert className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" /> Las sesiones han cambiado desde este resumen. Pulsa «Actualizar» para incluirlo todo.</p>}
                  <Vista resumen={resumen} fechas={fechas} />
                  <div className="flex gap-2 flex-wrap">
                    {!data?.revisado && <button onClick={() => guardar.mutate(resumen)} disabled={guardar.isPending || generar.isPending} className={`${boton} bg-foreground text-background`}><CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Está bien</button>}
                    <button onClick={() => setEditando(true)} disabled={generar.isPending} className={`${boton} border border-border text-foreground hover:bg-muted`}><Pencil className="w-4 h-4" aria-hidden="true" /> Corregir</button>
                  </div>
                </>
              )}
    </div>
  );
};

export default ResumenGeneral;
