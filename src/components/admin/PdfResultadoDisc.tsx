import { Download, Eye, FileText, Loader2, RefreshCw } from "lucide-react";
import { useGenerarPdfDisc, usePdfDisc } from "@/hooks/admin/usePdfDisc";
import { DISC_META, nombreArchivoPdfDisc, porcentajesEnteros, type DiscType } from "@/lib/disc";

export interface TestConPdf {
  id: string;
  name: string;
  pdf_path: string | null;
  score_d: number; score_i: number; score_s: number; score_c: number;
  percent_d: number; percent_i: number; percent_s: number; percent_c: number;
}

const boton = "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 font-body text-sm font-medium transition-colors disabled:opacity-60";
const principal = `${boton} bg-foreground text-background hover:bg-foreground/85`;
const secundario = `${boton} border border-border text-foreground hover:bg-muted`;

/** Los mismos porcentajes enteros (suman 100) que ve la persona en la web y en su PDF. */
const porcentajesDeTest = (t: TestConPdf) => {
  const puntos = { D: t.score_d, I: t.score_i, S: t.score_s, C: t.score_c };
  return porcentajesEnteros(Object.values(puntos).some((p) => p > 0) ? puntos : { D: t.percent_d, I: t.percent_i, S: t.percent_s, C: t.percent_c });
};

/** «Ver» y «Descargar» el PDF del resultado guardado en la ficha del test, o generarlo si aún no existe (tests antiguos). */
const PdfResultadoDisc = ({ test }: { test: TestConPdf }) => {
  const pdf = usePdfDisc(test.pdf_path);
  const generar = useGenerarPdfDisc();
  const porcentajes = porcentajesDeTest(test);

  return (
    <div className="space-y-3">
      <p className="font-body text-sm text-muted-foreground tabular-nums">
        {(Object.keys(porcentajes) as DiscType[]).map((t) => `${DISC_META[t].title} ${porcentajes[t]} %`).join(" · ")}
      </p>
      {test.pdf_path ? (
        <div className="flex flex-wrap items-center gap-2">
          {pdf.data ? (
            <>
              <a href={pdf.data} target="_blank" rel="noopener noreferrer" className={principal}>
                <Eye className="h-4 w-4" aria-hidden="true" /> Ver
              </a>
              <a href={pdf.data} download={nombreArchivoPdfDisc(test.name)} className={secundario}>
                <Download className="h-4 w-4" aria-hidden="true" /> Descargar
              </a>
            </>
          ) : pdf.isError ? (
            <p role="alert" className="font-body text-sm text-rose-600">No se ha podido abrir el PDF guardado.</p>
          ) : (
            <span className="inline-flex items-center gap-2 font-body text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Preparando el PDF…
            </span>
          )}
          <button type="button" onClick={() => generar.mutate({ id: test.id, regenerar: true })} disabled={generar.isPending} className={`${boton} text-muted-foreground hover:text-foreground`}>
            <RefreshCw className={`h-4 w-4 ${generar.isPending ? "animate-spin" : ""}`} aria-hidden="true" /> Volver a generar
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => generar.mutate({ id: test.id })} disabled={generar.isPending} className={principal}>
          {generar.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <FileText className="h-4 w-4" aria-hidden="true" />}
          {generar.isPending ? "Generando…" : "Generar PDF"}
        </button>
      )}
      {generar.isError && <p role="alert" className="font-body text-sm text-rose-600">No se ha podido generar el PDF. Inténtalo de nuevo.</p>}
      <p className="font-body text-xs text-muted-foreground">
        {test.pdf_path
          ? "Es el mismo PDF que recibe la persona. Solo el equipo puede abrirlo."
          : "Este test todavía no tiene PDF guardado. Se genera con sus datos y no se envía nada a nadie."}
      </p>
    </div>
  );
};

export default PdfResultadoDisc;
