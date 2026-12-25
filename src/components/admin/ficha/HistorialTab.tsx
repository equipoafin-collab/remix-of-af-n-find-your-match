import { Link } from "react-router-dom";
import { Brain, CalendarHeart, Check, HeartHandshake, Mail, Route, ThumbsUp, type LucideIcon } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import Movimientos from "@/components/admin/pacientes/Movimientos";
import { useHistorial } from "@/hooks/admin/useHistorial";
import { citasDe } from "@/lib/citas";
import { recorridoMatch } from "@/lib/pacientes";
import type { Perfil } from "@/types/admin";
import Tarjeta from "./Tarjeta";

/** Un paso sin fecha: se saltó sin apuntarlo, sigue pendiente o ya no se hará. El informe de la cita se manda aunque se cierre. */
const sinFecha = (texto: string, hayPosterior: boolean, cerrado: boolean) =>
  hayPosterior ? "Sin apuntar" : cerrado && !texto.startsWith("Informe de la cita") ? "No se hizo" : "Pendiente";

const Cifra = ({ icon: Icon, valor, texto, color }: { icon: LucideIcon; valor: number; texto: string; color: string }) => (
  <li className={`rounded-2xl p-4 ${color}`}>
    <Icon className="w-6 h-6 mb-1" aria-hidden="true" />
    <strong className="block font-display text-3xl leading-tight tabular-nums">{valor}</strong>
    <span className="font-body text-sm">{texto}</span>
  </li>
);

/** Todo su historial: en cifras, el camino con cada match paso a paso y cada movimiento con su fecha. */
const HistorialTab = ({ perfil }: { perfil: Perfil }) => {
  const { datos, movimientos, avisos, cargando, error } = useHistorial(perfil);
  const { hechas } = citasDe(datos.matches, perfil.id);
  const informes = datos.matches.filter((m) => m.informe_enviado_at).length + datos.correos.filter((c) => c.tipo === "informe_cita").length;
  return (
    <div className="space-y-4">
      {!cargando && !error && (
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <Cifra icon={Brain} valor={datos.sesiones.filter((s) => s.estado === "realizada").length} texto="sesiones hechas" color="bg-teal-100 text-teal-950" />
          <Cifra icon={HeartHandshake} valor={datos.matches.length} texto="matches" color="bg-rose-100 text-rose-950" />
          <Cifra icon={Mail} valor={informes} texto="informes enviados" color="bg-violet-100 text-violet-950" />
          <Cifra icon={CalendarHeart} valor={hechas.length} texto="citas" color="bg-orange-100 text-orange-950" />
          <Cifra icon={ThumbsUp} valor={hechas.filter(({ match, lado }) => match[`quiere_repetir_${lado}`]).length} texto="veces que quiso repetir" color="bg-emerald-100 text-emerald-950" />
        </ul>
      )}
      {datos.matches.length > 0 && (
        <Tarjeta id="recorrido" titulo="Su camino con cada match" icon={Route} color="bg-rose-100 text-rose-700">
          <ul className="space-y-4">
            {datos.matches.map((m) => {
              const otra = m.perfil_a === perfil.id ? m.b : m.a;
              return (
                <li key={m.id} className="rounded-2xl border border-border bg-background p-4 space-y-3">
                  <div className="flex items-center gap-3 flex-wrap">
                    <FotoPerfil path={otra?.foto_url} nombre={otra?.nombre_completo ?? "?"} className="w-11 h-11 rounded-full text-sm shrink-0" />
                    <Link to={`/admin/perfiles/${otra?.id}?tab=historial`} className="font-body text-base font-semibold text-foreground hover:text-gold-texto">{otra?.nombre_completo}</Link>
                    {m.estado === "cerrado" && <span className="px-2.5 py-0.5 rounded-full bg-muted font-body text-xs font-semibold text-foreground">Cerrado</span>}
                  </div>
                  <ol className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
                    {recorridoMatch(m, perfil.id, datos.correos).map((p, i, pasos) => (
                      <li key={i} className={`rounded-xl border px-3 py-2 font-body text-sm ${p.fecha ? "border-emerald-300 bg-emerald-50 text-emerald-950" : "border-dashed border-border text-muted-foreground"}`}>
                        <span className="flex items-center gap-1.5 font-semibold">{p.fecha && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}{p.texto}</span>
                        <span className="text-xs">{p.fecha ? new Date(p.fecha).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) : sinFecha(p.texto, pasos.slice(i + 1).some((x) => x.fecha), m.estado === "cerrado")}</span>
                      </li>
                    ))}
                  </ol>
                </li>
              );
            })}
          </ul>
        </Tarjeta>
      )}
      <Movimientos movimientos={movimientos} avisos={avisos} cargando={cargando} error={error} />
    </div>
  );
};

export default HistorialTab;
