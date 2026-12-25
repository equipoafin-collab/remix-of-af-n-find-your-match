import { useState } from "react";
import { Activity, Brain, CalendarHeart, CreditCard, HeartHandshake, Hourglass, Mail, Palette, PhoneCall, Star, ThumbsDown, ThumbsUp, UserCog, UserPlus, Users, type LucideIcon } from "lucide-react";
import Tarjeta from "@/components/admin/ficha/Tarjeta";
import type { Movimiento, TipoMovimiento } from "@/lib/pacientes";

const DIBUJO: Record<TipoMovimiento, [LucideIcon, string]> = {
  alta: [UserPlus, "bg-muted text-foreground"], disc: [Palette, "bg-violet-100 text-violet-800"], pago: [CreditCard, "bg-emerald-100 text-emerald-800"],
  sesion: [Brain, "bg-teal-100 text-teal-800"], match: [HeartHandshake, "bg-rose-100 text-rose-700"], cita: [CalendarHeart, "bg-rose-100 text-rose-700"],
  repite: [ThumbsUp, "bg-emerald-700 text-white"], no_repite: [ThumbsDown, "bg-rose-700 text-white"], opinion: [Star, "bg-amber-100 text-amber-800"],
  correo: [Mail, "bg-violet-100 text-violet-800"], llamada: [PhoneCall, "bg-sky-100 text-sky-800"],
  propuesta: [Users, "bg-sky-100 text-sky-800"], estado: [UserCog, "bg-amber-100 text-amber-800"],
};
const TOPE = 12;

/** Todo lo que ha hecho la persona en Afín, lo último arriba, y lo que está en el aire. */
const Movimientos = ({ movimientos, avisos, cargando, error }: { movimientos: Movimiento[]; avisos: string[]; cargando: boolean; error: boolean }) => {
  const [todos, setTodos] = useState(false);
  return (
    <Tarjeta id="movimientos" titulo="Sus movimientos" icon={Activity} color="bg-sky-100 text-sky-800">
      {error && <p role="alert" className="mb-3 font-body text-sm text-rose-700">No se han podido cargar todos: puede faltar alguno.</p>}
      {cargando ? <p className="font-body text-sm text-muted-foreground">Cargando…</p> : (
        <>
          {avisos.length > 0 && (
            <ul className="mb-4 space-y-2">
              {avisos.map((a) => <li key={a} className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 font-body text-sm text-amber-900"><Hourglass className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" /> {a}</li>)}
            </ul>
          )}
          <ol className="space-y-4">
            {(todos ? movimientos : movimientos.slice(0, TOPE)).map((m, i) => {
              const [Icon, color] = DIBUJO[m.tipo];
              return (
                <li key={`${m.fecha}-${i}`} className="flex gap-3">
                  <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${color}`}><Icon className="w-4 h-4" aria-hidden="true" /></span>
                  <div className="min-w-0">
                    <p className="font-body text-sm font-semibold text-foreground">{m.texto}</p>
                    {m.detalle && <p className="font-body text-sm text-foreground/80">{m.detalle}</p>}
                    <p className="font-body text-xs text-muted-foreground">{new Date(m.fecha).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })}</p>
                  </div>
                </li>
              );
            })}
          </ol>
          {movimientos.length > TOPE && <button onClick={() => setTodos(!todos)} className="mt-4 font-body text-sm font-semibold text-gold-texto hover:underline">{todos ? "Ver menos" : `Ver los ${movimientos.length}`}</button>}
        </>
      )}
    </Tarjeta>
  );
};

export default Movimientos;
