import { useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, UserPlus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCrearFicha } from "@/hooks/admin/useFichas";
import type { LeadDisc } from "@/hooks/admin/useLeadsDisc";
import { CLAVES_CUESTIONARIO, IMPORTANCIAS, MASCOTAS, PREGUNTAS_CONDICION, type ClaveCondicion, type Condicion, type Importancia } from "@/lib/condiciones";
import { datosDesdeTest, errorFicha, fichaDesdeTest, type DatosFicha } from "@/lib/ficha";
import { HIJOS, PROVINCIAS, TIPO_RELACION } from "@/lib/preguntasClave";

const campo = "mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background font-body text-sm";
const etiqueta = "font-body text-xs text-muted-foreground";

const Campo = ({ label, children }: { label: string; children: ReactNode }) => <label className="block"><span className={etiqueta}>{label}</span>{children}</label>;

const opcionesDe = (clave: ClaveCondicion) => PREGUNTAS_CONDICION.find((p) => p.clave === clave)!;

// Se monta al abrir: siempre empieza con lo que dijo en el test.
const Formulario = ({ test }: { test: LeadDisc }) => {
  const [d, setD] = useState(() => datosDesdeTest(test));
  const [error, setError] = useState("");
  const crear = useCrearFicha();
  const navigate = useNavigate();

  const poner = (cambios: Partial<DatosFicha>) => { setD((a) => ({ ...a, ...cambios })); setError(""); };
  const texto = (clave: Exclude<keyof DatosFicha, "condiciones">, label: string, tipo = "text") => (
    <Campo label={label}><input type={tipo} value={d[clave]} onChange={(e) => poner({ [clave]: e.target.value })} className={campo} /></Campo>
  );
  const elegir = (clave: Exclude<keyof DatosFicha, "condiciones">, label: string, opciones: string[]) => (
    <Campo label={label}>
      <select value={d[clave]} onChange={(e) => poner({ [clave]: e.target.value })} className={campo}>
        <option value="">Elegir…</option>
        {opciones.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </Campo>
  );
  const condicion = (clave: ClaveCondicion, c: Condicion) => poner({ condiciones: { ...d.condiciones, [clave]: c } });

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const problema = errorFicha(d);
    if (problema) return setError(problema);
    crear.mutate(fichaDesdeTest(test, d), {
      onSuccess: (id) => navigate(`/admin/perfiles/${id}`),
      onError: (err) => setError(`No se pudo crear la ficha: ${err.message}`),
    });
  };

  return (
    <form onSubmit={enviar} noValidate className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-3">
        {texto("nombre_completo", "Nombre")}
        {texto("edad", "Edad", "number")}
        {elegir("genero", "Género", ["Hombre", "Mujer", "Otro"])}
        {elegir("busca_genero", "Busca", ["Hombre", "Mujer", "Ambos"])}
        {texto("ciudad", "Ciudad")}
        {elegir("zona", "Provincia", PROVINCIAS)}
        {texto("edad_min_busca", "Busca desde (edad)", "number")}
        {texto("edad_max_busca", "Busca hasta (edad)", "number")}
        {elegir("tipo_relacion", "Tipo de relación", TIPO_RELACION)}
        {elegir("hijos", "Hijos", HIJOS)}
        {elegir("tabaco", "¿Fuma?", opcionesDe("tabaco").opciones)}
        {elegir("alcohol", "Alcohol", opcionesDe("alcohol").opciones)}
        {elegir("mascotas", "Mascotas", MASCOTAS)}
      </div>

      <fieldset className="space-y-3 border-t border-border pt-4">
        <legend className="font-display text-sm font-semibold text-foreground">Qué es imprescindible en su pareja</legend>
        {CLAVES_CUESTIONARIO.map((clave) => {
          const { etiqueta: nombre, opciones } = opcionesDe(clave);
          const { importancia, acepta } = d.condiciones[clave]!;
          return (
            <div key={clave} className="space-y-2">
              <Campo label={nombre}>
                <select value={importancia} onChange={(e) => condicion(clave, { importancia: e.target.value as Importancia, acepta })} className={campo}>
                  {IMPORTANCIAS.map((i) => <option key={i.valor} value={i.valor}>{i.etiqueta}</option>)}
                </select>
              </Campo>
              {importancia !== "igual" && (
                <div role="group" aria-label={`Qué acepta: ${nombre}`} className="flex flex-wrap gap-x-4 gap-y-1">
                  <span className={etiqueta}>Acepta:</span>
                  {opciones.map((o) => (
                    <label key={o} className="inline-flex items-center gap-1.5 font-body text-sm text-foreground">
                      <input type="checkbox" className="accent-gold" checked={acepta.includes(o)}
                        onChange={() => condicion(clave, { importancia, acepta: acepta.includes(o) ? acepta.filter((x) => x !== o) : [...acepta, o] })} />
                      {o}
                    </label>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </fieldset>

      {error && <p role="alert" className="font-body text-sm text-rose-700">{error}</p>}
      <button type="submit" disabled={crear.isPending} className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-foreground text-background font-body text-sm font-semibold hover:opacity-90 disabled:opacity-50">
        {crear.isPending && <Loader2 className="w-4 h-4 animate-spin" />} Crear su ficha
      </button>
    </form>
  );
};

/** Botón que convierte un test DISC sin ficha en una ficha, con las preguntas imprescindibles para buscarle pareja. */
const CrearFicha = ({ test }: { test: LeadDisc }) => {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gold text-accent-foreground text-xs font-body font-semibold whitespace-nowrap">
        <UserPlus className="w-3.5 h-3.5" /> Crear ficha
      </button>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">Ficha de {test.name}</DialogTitle>
            <DialogDescription className="font-body">
              Su test DISC se une solo. Completa lo imprescindible para ver con quién encaja. Lo que solo pregunta el cuestionario largo queda en un valor neutro.
            </DialogDescription>
          </DialogHeader>
          {abierto && <Formulario test={test} />}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CrearFicha;
