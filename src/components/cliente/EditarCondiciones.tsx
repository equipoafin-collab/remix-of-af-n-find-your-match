import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "@/hooks/use-toast";
import { useActualizarMiPerfil } from "@/hooks/cliente/useMiArea";
import { CLAVES_CUESTIONARIO, IMPORTANCIAS, MASCOTAS, PREGUNTAS_CONDICION, normalizarCondiciones, type ClaveCondicion, type Condicion } from "@/lib/condiciones";
import { errorMisCondiciones, misCondiciones, type MiPerfil } from "@/lib/cuestionario";
import { botonDorado } from "./estilos";

/** Pregunta con pastillas para elegir, como las de Editar preferencias. */
const Pastillas = ({ pregunta, opciones, elegidas, alElegir }: {
  pregunta: string;
  opciones: string[];
  elegidas: string[];
  alElegir: (opcion: string) => void;
}) => (
  <fieldset>
    <legend className="block font-body text-xs text-muted-foreground mb-1.5">{pregunta}</legend>
    <div className="flex flex-wrap gap-2">
      {opciones.map((o) => {
        const elegida = elegidas.includes(o);
        return (
          <button
            key={o}
            type="button"
            aria-pressed={elegida}
            onClick={() => alElegir(o)}
            className={`px-3 py-1.5 rounded-full border font-body text-sm transition-colors ${elegida ? "bg-primary text-primary-foreground border-primary" : "border-border text-foreground hover:bg-muted"}`}
          >
            {o}
          </button>
        );
      })}
    </div>
  </fieldset>
);

// Se monta al abrir: siempre empieza con lo guardado.
const Formulario = ({ perfil, cerrar }: { perfil: MiPerfil; cerrar: () => void }) => {
  const guardar = useActualizarMiPerfil();
  const [m, setM] = useState(() => misCondiciones(perfil));
  const [error, setError] = useState("");

  const cambiar = (clave: ClaveCondicion, c: Condicion) => {
    setM((actual) => ({ ...actual, condiciones: { ...actual.condiciones, [clave]: c } }));
    setError("");
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const problema = errorMisCondiciones(m);
    if (problema) return setError(problema);
    guardar.mutate({ ...m, condiciones: normalizarCondiciones(m.condiciones) }, {
      onSuccess: (cambiados) => {
        toast({ title: cambiados.length ? "Condiciones guardadas" : "No había nada que cambiar", description: cambiados.length ? "Tu psicóloga lo verá en tu ficha." : undefined });
        cerrar();
      },
      onError: (e) => setError(e.message),
    });
  };

  return (
    <form onSubmit={enviar} className="space-y-5 mt-4" noValidate>
      <Pastillas
        pregunta="¿Cuál es tu relación con las mascotas?"
        opciones={MASCOTAS}
        elegidas={m.mascotas ? [m.mascotas] : []}
        alElegir={(o) => { setM((actual) => ({ ...actual, mascotas: o })); setError(""); }}
      />
      {CLAVES_CUESTIONARIO.map((clave) => {
        const { etiqueta, pregunta, opciones } = PREGUNTAS_CONDICION.find((p) => p.clave === clave)!;
        const { importancia, acepta } = m.condiciones[clave]!;
        return (
          <div key={clave} className="border-t border-border pt-4 space-y-3">
            <Pastillas
              pregunta={`${etiqueta} en tu pareja: ¿cuánto te importa?`}
              opciones={IMPORTANCIAS.map((i) => i.etiqueta)}
              elegidas={IMPORTANCIAS.filter((i) => i.valor === importancia).map((i) => i.etiqueta)}
              alElegir={(o) => cambiar(clave, { importancia: IMPORTANCIAS.find((i) => i.etiqueta === o)!.valor, acepta })}
            />
            {importancia !== "igual" && (
              <Pastillas
                pregunta={pregunta}
                opciones={opciones}
                elegidas={acepta}
                alElegir={(o) => cambiar(clave, { importancia, acepta: acepta.includes(o) ? acepta.filter((x) => x !== o) : [...acepta, o] })}
              />
            )}
          </div>
        );
      })}
      {error && <p role="alert" className="font-body text-sm text-rose-700">{error}</p>}
      <button type="submit" disabled={guardar.isPending} className={`${botonDorado} w-full`}>
        {guardar.isPending && <Loader2 className="w-4 h-4 animate-spin" />} Guardar cambios
      </button>
    </form>
  );
};

/** F1 · Editar sus condiciones de pareja (imprescindible, preferible o me da igual) y su relación con las mascotas. */
const EditarCondiciones = ({ perfil, abierto, cambiarAbierto }: { perfil: MiPerfil; abierto: boolean; cambiarAbierto: (v: boolean) => void }) => (
  <Sheet open={abierto} onOpenChange={cambiarAbierto}>
    <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-3xl">
      <SheetHeader className="text-left">
        <SheetTitle className="font-display text-2xl">Lo <em className="italic font-normal">imprescindible</em> para ti</SheetTitle>
        <SheetDescription className="font-body">
          Lo imprescindible lo cumplirá siempre la persona que te presentemos; lo preferible lo tendremos en cuenta, sin cerrar puertas. Al guardar, tu psicóloga recibe un aviso.
        </SheetDescription>
      </SheetHeader>
      {abierto && <Formulario perfil={perfil} cerrar={() => cambiarAbierto(false)} />}
    </SheetContent>
  </Sheet>
);

export default EditarCondiciones;
