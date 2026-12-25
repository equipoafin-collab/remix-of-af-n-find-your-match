import { Link } from "react-router-dom";
import { ArrowLeft, MessageCircleHeart } from "lucide-react";
import { EstadoBadge } from "@/components/admin/Badges";
import FotoPerfil from "@/components/admin/FotoPerfil";
import NotasTab from "@/components/admin/ficha/NotasTab";
import SesionesTab from "@/components/admin/ficha/SesionesTab";
import { useTestsDisc } from "@/hooks/admin/useHistorialDisc";
import { useMatches } from "@/hooks/admin/useMatches";
import { useSesionesTodas } from "@/hooks/admin/usePacientes";
import { usePagosPerfil } from "@/hooks/admin/usePagos";
import { useRondas } from "@/hooks/admin/usePropuestas";
import { NOMBRE_COLOR, type Color } from "@/lib/coloresDisc";
import { DISC_META } from "@/lib/disc";
import { COMO_HABLARLE, enElAire, movimientosDe } from "@/lib/pacientes";
import type { Cliente } from "@/types/admin";
import { colorDe } from "./ColorDisc";
import Movimientos from "./Movimientos";

const COLORES: Color[] = ["D", "I", "S", "C"];

/** La guía de una persona: su DISC siempre arriba, sus sesiones con notas, el bloc y sus movimientos. */
const GuiaPersona = ({ perfil }: { perfil: Cliente }) => {
  const tests = useTestsDisc(perfil), pagos = usePagosPerfil(perfil.id), matches = useMatches(perfil.id), rondas = useRondas(perfil.id), todas = useSesionesTodas();
  const consultas = [tests, pagos, matches, rondas, todas];
  const datos = {
    perfil, tests: tests.data ?? [], pagos: pagos.data ?? [], matches: matches.data ?? [], rondas: rondas.data ?? [],
    sesiones: (todas.data ?? []).filter((s) => s.perfil_id === perfil.id),
  };
  const color = colorDe(perfil.disc_perfil);
  // El test que cuenta para su ficha; si no está enlazado, el último con el mismo color.
  const test = tests.data?.find((t) => t.id === perfil.disc_result_id) ?? tests.data?.find((t) => t.primary_style === color);
  const proxima = datos.sesiones.filter((s) => s.estado === "programada" && new Date(s.fecha_hora) > new Date()).map((s) => s.fecha_hora).sort()[0];
  return (
    <div className="space-y-4">
      <Link to="/admin/pacientes" className="inline-flex items-center gap-1 font-body text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="w-4 h-4" aria-hidden="true" /> Todas las sesiones</Link>
      <header className={`sticky top-0 z-20 rounded-2xl p-4 shadow-md ${color ? `${DISC_META[color].bg} ${DISC_META[color].text}` : "bg-card border border-border text-foreground"}`}>
        <div className="flex items-center gap-4 flex-wrap">
          <FotoPerfil path={perfil.foto_url} nombre={perfil.nombre_completo} className="w-14 h-14 rounded-full text-lg shrink-0" />
          <div className="flex-1 min-w-[180px]">
            <h2 className="font-display text-xl font-bold flex items-center gap-2 flex-wrap">{perfil.nombre_completo} {perfil.estado_cliente !== "activo" && <EstadoBadge estado={perfil.estado_cliente} />}</h2>
            <p className="font-body text-sm">
              Sesiones: <strong>{perfil.sesiones_realizadas}{perfil.sesiones_contratadas ? ` de ${perfil.sesiones_contratadas}` : ""}</strong>
              {" · "}{proxima ? `próxima, ${new Date(proxima).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "sin próxima sesión"}
            </p>
          </div>
          <div className="font-body text-sm">
            <strong className="block font-display text-2xl">{color ? NOMBRE_COLOR[color] : "Sin DISC"}</strong>
            {color ? DISC_META[color].title : "Falta su test"}
          </div>
          {test && (
            <ul className="hidden sm:grid grid-cols-4 gap-2" aria-label="Reparto de su DISC">
              {COLORES.map((c) => (
                <li key={c} className="w-14 rounded-lg bg-white/70 text-brand-navy text-center py-1 font-body text-xs">
                  <strong className="block text-sm tabular-nums">{test[`percent_${c.toLowerCase() as "d" | "i" | "s" | "c"}`]}%</strong>{NOMBRE_COLOR[c]}
                </li>
              ))}
            </ul>
          )}
        </div>
        {color && <p className="mt-2 flex items-start gap-2 font-body text-sm font-semibold"><MessageCircleHeart className="w-5 h-5 shrink-0" aria-hidden="true" /> {COMO_HABLARLE[color]}</p>}
      </header>
      <div className="grid xl:grid-cols-[1.4fr_1fr] gap-4 items-start">
        <div className="space-y-4 min-w-0">
          <SesionesTab perfil={perfil} />
          <NotasTab perfil={perfil} />
        </div>
        <Movimientos movimientos={movimientosDe(datos)} avisos={enElAire(datos)} cargando={consultas.some((c) => c.isPending && !c.error)} error={consultas.some((c) => c.error)} />
      </div>
      <Link to={`/admin/perfiles/${perfil.id}`} className="inline-block font-body text-sm font-semibold text-gold-texto hover:underline">Ver su ficha completa</Link>
    </div>
  );
};

export default GuiaPersona;
