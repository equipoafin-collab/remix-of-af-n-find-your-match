import { FileText } from "lucide-react";
import PdfResultadoDisc from "@/components/admin/PdfResultadoDisc";
import { useTestsDiscDeFicha } from "@/hooks/admin/usePdfDisc";
import { DISC_META, type DiscType } from "@/lib/disc";
import type { Perfil } from "@/types/admin";

const estilo = (letra: string) => DISC_META[letra as DiscType]?.title ?? letra;

/** «PDF del resultado» del test DISC, a la vista en la ficha: el del test más reciente y, debajo, los anteriores. */
const PdfDiscFicha = ({ perfil }: { perfil: Perfil }) => {
  const { data: tests, isError } = useTestsDiscDeFicha(perfil);

  return (
    <section aria-labelledby="pdf-disc-titulo" className="bg-card border border-border rounded-2xl p-5">
      <h2 id="pdf-disc-titulo" className="font-display text-sm font-semibold text-foreground flex items-center gap-2 mb-3">
        <FileText className="w-4 h-4 text-rose-600" aria-hidden="true" /> PDF del resultado
      </h2>
      {isError ? (
        <p className="font-body text-sm text-rose-600">No se han podido cargar los tests</p>
      ) : !tests ? (
        <p className="font-body text-sm text-muted-foreground">Cargando…</p>
      ) : tests.length === 0 ? (
        <p className="font-body text-sm text-muted-foreground">No hay ningún test DISC con su email, así que todavía no hay PDF.</p>
      ) : (
        <ul className="space-y-4 divide-y divide-border">
          {tests.map((t, i) => (
            <li key={t.id} className={i ? "pt-4" : ""}>
              <p className="font-body text-sm text-foreground mb-2">
                Test del {new Date(t.created_at).toLocaleDateString("es-ES")} · <strong>{estilo(t.primary_style)}</strong> · {estilo(t.secondary_style)}
              </p>
              <PdfResultadoDisc test={t} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default PdfDiscFicha;
