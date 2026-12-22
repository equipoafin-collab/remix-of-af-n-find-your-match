import { useSearchParams } from "react-router-dom";
import { Download, Zap } from "lucide-react";
import { useJugadores } from "@/hooks/admin/useJugadores";
import { descargarBlob } from "@/lib/descargas";
import { csvJugadores, ETIQUETA_SEXO } from "@/lib/juego";

const FILTROS = [["", "Todos"], ["chica", "Chicas"], ["chico", "Chicos"]] as const;
const dia = (iso: string) => new Date(iso).toLocaleDateString("es-ES");

/** Jugadores de «Lee la mente»: los datos que dejan al guardar su respuesta. Aparte de los tests DISC. */
const Jugadores = () => {
  const { data: jugadores = [], isLoading, isError } = useJugadores();
  const [params, setParams] = useSearchParams();
  const sexo = params.get("sexo") === "chica" || params.get("sexo") === "chico" ? params.get("sexo") : "";
  const filtrados = sexo ? jugadores.filter((j) => j.genero === sexo) : jugadores;
  const chicas = jugadores.filter((j) => j.genero === "chica").length;

  const elegir = (valor: string) => setParams((p) => {
    const n = new URLSearchParams(p);
    if (valor) n.set("sexo", valor); else n.delete("sexo");
    return n;
  }, { replace: true });

  const descargar = () => descargarBlob(
    new Blob([csvJugadores(filtrados)], { type: "text/csv;charset=utf-8" }),
    `jugadores-lee-la-mente${sexo ? `-${sexo}s` : ""}.csv`,
  );

  return (
    <div className="p-4 md:p-8 space-y-6">
      <header className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
            <Zap className="w-6 h-6 text-gold" /> Jugadores · Lee la mente
          </h1>
          <p className="font-body text-sm text-muted-foreground mt-1">
            {jugadores.length} jugadores · {chicas} chicas · {jugadores.length - chicas} chicos
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {FILTROS.map(([valor, etiqueta]) => (
            <button
              key={etiqueta}
              onClick={() => elegir(valor)}
              aria-pressed={sexo === valor}
              className={`px-3 py-1.5 rounded-full text-xs font-body font-medium border transition-colors ${
                sexo === valor ? "bg-foreground text-background border-foreground" : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {etiqueta}
            </button>
          ))}
          <button
            onClick={descargar}
            disabled={filtrados.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-body font-medium border border-border bg-card text-foreground transition-colors hover:bg-muted disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" /> Descargar CSV
          </button>
        </div>
      </header>

      <div className="border border-border rounded-2xl overflow-x-auto bg-card">
        {isLoading ? (
          <p className="p-8 text-center font-body text-sm text-muted-foreground">Cargando…</p>
        ) : isError ? (
          <p className="p-8 text-center font-body text-sm text-rose-600">No se han podido cargar los jugadores</p>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-muted">
                {["Fecha", "Sexo", "Email", "Teléfono", "+18", "Privacidad", "Novedades"].map((h) => (
                  <th key={h} className="text-left px-4 py-3 font-body text-xs font-semibold text-muted-foreground uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtrados.map((j) => (
                <tr key={j.id} className="border-t border-border">
                  <td className="px-4 py-3 font-body text-xs text-muted-foreground whitespace-nowrap">{dia(j.created_at)}</td>
                  <td className="px-4 py-3 font-body text-sm text-foreground">{ETIQUETA_SEXO[j.genero] ?? j.genero}</td>
                  <td className="px-4 py-3 font-body text-sm text-muted-foreground">{j.email}</td>
                  <td className="px-4 py-3 font-body text-sm text-muted-foreground whitespace-nowrap">{j.telefono}</td>
                  <td className="px-4 py-3 font-body text-sm text-muted-foreground whitespace-nowrap">Sí · {dia(j.mayor_edad_at)}</td>
                  <td className="px-4 py-3 font-body text-sm text-muted-foreground whitespace-nowrap">Aceptada · {dia(j.privacidad_at)}</td>
                  <td className="px-4 py-3 font-body text-sm text-muted-foreground">{j.novedades ? "Sí" : "No"}</td>
                </tr>
              ))}
              {filtrados.length === 0 && (
                <tr><td colSpan={7} className="p-8 text-center font-body text-sm text-muted-foreground">Todavía no hay jugadores</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Jugadores;
