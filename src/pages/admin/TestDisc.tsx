import { useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, FileText } from "lucide-react";
import { useLeadsDisc } from "@/hooks/admin/useLeadsDisc";
import { useSolicitudesBorradoDisc } from "@/hooks/admin/useSolicitudesBorradoDisc";
import { DISC_META, type DiscType } from "@/lib/disc";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import PdfResultadoDisc from "@/components/admin/PdfResultadoDisc";

const estilo = (letra: string) => DISC_META[letra as DiscType]?.title ?? letra;

/** T10.5 · Leads del test DISC (`/quiz`): quién lo ha hecho y si ya tiene ficha. */
const TestDisc = () => {
  const { data: tests = [], isLoading, isError } = useLeadsDisc();
  const { data: borrados = [] } = useSolicitudesBorradoDisc();
  const [soloSinFicha, setSoloSinFicha] = useState(false);
  const [abierto, setAbierto] = useState<string | null>(null);
  const elegido = tests.find((t) => t.id === abierto);

  const sinFicha = tests.filter((t) => !t.ficha).length;
  const filtrados = soloSinFicha ? tests.filter((t) => !t.ficha) : tests;

  return (
    <div className="p-4 md:p-8 space-y-6">
      <header className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-gold" /> Test DISC
          </h1>
          <p className="font-body text-sm text-muted-foreground mt-1">
            {tests.length} tests · {sinFicha} sin ficha
          </p>
        </div>
        <div className="flex items-center gap-2">
          {([false, true] as const).map((f) => (
            <button
              key={String(f)}
              onClick={() => setSoloSinFicha(f)}
              className={`px-3 py-1.5 rounded-full text-xs font-body font-medium border transition-colors ${
                soloSinFicha === f ? "bg-foreground text-background border-foreground" : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {f ? "Sin ficha" : "Todos"}
            </button>
          ))}
        </div>
      </header>

      {borrados.length > 0 && (
        <section className="border border-amber-200 bg-amber-50 rounded-2xl p-5 space-y-2">
          <h2 className="font-display text-base font-bold text-amber-900">Peticiones de borrado de datos ({borrados.length})</h2>
          <p className="font-body text-sm text-amber-800">Estas personas han pedido desde «Mi perfil» que se borren sus datos del test.</p>
          <ul className="font-body text-sm text-amber-900 space-y-1">
            {borrados.map((b) => (
              <li key={b.id}>
                {b.nombre || "Sin nombre"} · {b.email} · pedido el {new Date(b.borrado_solicitado_at!).toLocaleDateString("es-ES")}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="border border-border rounded-2xl overflow-x-auto bg-card">
        {isLoading ? (
          <p className="p-8 text-center font-body text-sm text-muted-foreground">Cargando…</p>
        ) : isError ? (
          <p className="p-8 text-center font-body text-sm text-rose-600">No se han podido cargar los tests</p>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-muted">
                {["Fecha", "Nombre", "Email", "Teléfono", "Estilo", "PDF", "Ficha"].map((h) => (
                  <th key={h} className="text-left px-4 py-3 font-body text-xs font-semibold text-muted-foreground uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtrados.map((t) => (
                <tr key={t.id} className="border-t border-border">
                  <td className="px-4 py-3 font-body text-xs text-muted-foreground whitespace-nowrap">{new Date(t.created_at).toLocaleDateString("es-ES")}</td>
                  <td className="px-4 py-3 font-body text-sm text-foreground">{t.name}</td>
                  <td className="px-4 py-3 font-body text-sm text-muted-foreground">{t.email}</td>
                  <td className="px-4 py-3 font-body text-sm text-muted-foreground whitespace-nowrap">{t.telefono || "—"}</td>
                  <td className="px-4 py-3 font-body text-sm text-muted-foreground whitespace-nowrap">
                    {estilo(t.primary_style)} · {estilo(t.secondary_style)}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setAbierto(t.id)}
                      aria-label={`PDF del resultado de ${t.name}${t.pdf_path ? "" : " (sin generar)"}`}
                      title={t.pdf_path ? "PDF del resultado" : "PDF sin generar"}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors hover:bg-muted ${t.pdf_path ? "border-rose-200 bg-rose-50 text-rose-600" : "border-border text-muted-foreground/60"}`}
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </td>
                  <td className="px-4 py-3 font-body text-sm whitespace-nowrap">
                    {t.ficha ? (
                      <Link to={`/admin/perfiles/${t.ficha}`} className="text-gold-texto hover:underline font-medium">Ver ficha</Link>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium border bg-amber-50 text-amber-700 border-amber-200">Sin ficha</span>
                    )}
                  </td>
                </tr>
              ))}
              {filtrados.length === 0 && (
                <tr><td colSpan={7} className="p-8 text-center font-body text-sm text-muted-foreground">No hay tests</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <Dialog open={!!elegido} onOpenChange={(o) => !o && setAbierto(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">PDF del resultado</DialogTitle>
            <DialogDescription className="font-body">{elegido?.name} · {elegido && new Date(elegido.created_at).toLocaleDateString("es-ES")}</DialogDescription>
          </DialogHeader>
          {elegido && <PdfResultadoDisc test={elegido} />}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TestDisc;
