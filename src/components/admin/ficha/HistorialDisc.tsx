import { AlertTriangle, History } from "lucide-react";
import { useHistorialDisc } from "@/hooks/admin/useHistorialDisc";
import { DISC_META, type DiscType } from "@/lib/disc";
import type { Perfil } from "@/types/admin";

const AVISO = "font-body text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 flex items-start gap-2";

const estilo = (letra: string) => DISC_META[letra as DiscType]?.title ?? letra;

/** F2.1 · Resultados DISC de la persona (tests de /quiz y cuestionario), con aviso si no coinciden o si falta el que dijo tener (F2.2). */
const HistorialDisc = ({ perfil }: { perfil: Perfil }) => {
  const { data, isError } = useHistorialDisc(perfil);

  return (
    <section className="bg-card border border-border rounded-2xl p-5">
      <h3 className="font-display text-sm font-semibold text-foreground flex items-center gap-2 mb-4">
        <History className="w-4 h-4 text-gold" /> Historial DISC
      </h3>
      {perfil.disc_previo && (
        <p className="font-body text-sm text-muted-foreground mb-3">En el cuestionario dijo que ya había hecho el test DISC.</p>
      )}
      {isError ? (
        <p className="font-body text-sm text-rose-600">No se han podido cargar los tests</p>
      ) : !data ? (
        <p className="font-body text-sm text-muted-foreground">Cargando…</p>
      ) : data.resultados.length === 0 ? (
        perfil.disc_previo ? (
          <p role="alert" className={AVISO}>
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>No hay ningún test con su email: quizá usó otro. Si lo repite con este, se enlazará solo.</span>
          </p>
        ) : (
          <p className="font-body text-sm text-muted-foreground">No hay ningún test DISC con su email.</p>
        )
      ) : (
        <div className="space-y-3">
          {data.distintos && (
            <p role="alert" className={AVISO}>
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                Los resultados no coinciden en el estilo principal: decide cuál vale.
                {perfil.disc_perfil && ` El matching usa ahora ${estilo(perfil.disc_perfil)}.`}
              </span>
            </p>
          )}
          <ul className="divide-y divide-border">
            {data.resultados.map((r) => (
              <li key={r.id} className="py-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-sm">
                <span className="text-xs text-muted-foreground tabular-nums w-20">{new Date(r.fecha).toLocaleDateString("es-ES")}</span>
                <span className="text-foreground"><strong>{estilo(r.principal)}</strong> · {estilo(r.secundario)}</span>
                <span className="text-xs text-muted-foreground">{r.origen === "test" ? "Test DISC" : "Cuestionario"}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

export default HistorialDisc;
