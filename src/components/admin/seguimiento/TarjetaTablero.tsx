import FotoPerfil from "@/components/admin/FotoPerfil";
import type { ColumnaTablero, FilaSeguimiento } from "@/lib/seguimiento";

const corto = (iso: string) => new Date(iso).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Lo que falta, en dos o tres palabras y con un color: rojo por hacer, amarillo esperando, verde continúan y gris cerrada. */
function etiqueta(f: FilaSeguimiento): [string, string] {
  if (!f.ahora) return f.match.estado === "continuan" ? ["Continúan", "bg-emerald-100 text-emerald-900"] : ["No continúan", "bg-slate-200 text-slate-800"];
  if (f.espera) return [corto(f.match.fecha_cita!), "bg-amber-100 text-amber-900"];
  const uno = f.ahora === "postcita" && f.informe?.faltan.length === 1;
  return [{ propuesto: "Avisar", informe: "Enviar informe", agendada: "Poner día", realizada: "¿Quedaron?", llamada: "Llamar", postcita: uno ? "Falta uno" : "Enviar informe", final: "Decidir" }[f.ahora], "bg-rose-100 text-rose-900"];
}

/** Tarjeta pequeña del tablero. Se abre al pulsarla o al arrastrarla a otra columna. */
const TarjetaTablero = ({ fila, columna, abrir }: { fila: FilaSeguimiento; columna: ColumnaTablero; abrir: () => void }) => {
  const { a, b } = fila.match;
  const [texto, color] = etiqueta(fila);
  return (
    <div
      role="button" tabIndex={0} draggable aria-label={`${a?.nombre_completo} y ${b?.nombre_completo}: ${texto}`}
      onClick={abrir}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(); } }}
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", JSON.stringify({ clave: fila.clave, columna })); e.dataTransfer.effectAllowed = "move"; }}
      className="bg-white rounded-md border border-slate-200 shadow-sm p-3 space-y-2.5 cursor-pointer hover:bg-slate-50 hover:border-slate-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-foreground"
    >
      <p className="font-body text-sm font-medium text-slate-900 leading-snug">{a?.nombre_completo} y {b?.nombre_completo}</p>
      <div className="flex items-end justify-between gap-2 flex-wrap">
        <span className="flex flex-wrap gap-1">
          <span className={`rounded px-1.5 py-0.5 font-body text-xs font-semibold ${color}`}>{texto}</span>
          {fila.ahora && fila.cita > 1 && <span className="rounded px-1.5 py-0.5 font-body text-xs font-semibold bg-slate-200 text-slate-800">{fila.cita}.ª cita</span>}
        </span>
        <span className="flex -space-x-2 shrink-0 ml-auto" aria-hidden="true">
          {[a, b].map((p, i) => <FotoPerfil key={i} path={p?.foto_url} nombre={p?.nombre_completo ?? "?"} className="w-7 h-7 rounded-full text-[9px] border-2 border-white" />)}
        </span>
      </div>
    </div>
  );
};

export default TarjetaTablero;
