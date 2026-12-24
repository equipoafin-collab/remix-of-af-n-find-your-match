import { Link } from "react-router-dom";
import { PhoneCall } from "lucide-react";
import LlamarTrasCita from "@/components/admin/LlamarTrasCita";
import Tarjeta from "@/components/admin/ficha/Tarjeta";
import { useMatches } from "@/hooks/admin/useMatches";
import { porLlamar } from "@/lib/citas";
import ParejaFotos from "./ParejaFotos";

/** Parejas que ya han tenido su cita y a las que falta llamar para saber si repiten. */
const LlamadasPendientes = () => {
  const { data, error } = useMatches();
  const lista = porLlamar(data ?? []);
  return (
    <Tarjeta id="llamar" titulo="Llamar después de la cita" icon={PhoneCall} color="bg-sky-100 text-sky-800">
      {error ? <p className="font-body text-sm text-rose-700">No se pudieron cargar: {error.message}</p>
        : !data ? <p className="font-body text-sm text-muted-foreground">Cargando…</p>
          : !lista.length ? <p className="font-body text-sm text-muted-foreground">No hay que llamar a nadie.</p> : (
            <ul className="space-y-3">
              {lista.map((m) => (
                <li key={m.id} className="rounded-2xl border border-border bg-background p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <ParejaFotos a={m.a} b={m.b} />
                    <p className="font-body text-xs text-muted-foreground">
                      {m.fecha_cita && `Cita del ${new Date(m.fecha_cita).toLocaleDateString("es-ES", { day: "numeric", month: "long" })}`}
                      {m.estado === "cita_agendada" && <> · <Link to={`/admin/perfiles/${m.perfil_a}?tab=matches`} className="text-gold-texto hover:underline">No quedaron: cambiar fecha</Link></>}
                    </p>
                  </div>
                  <LlamarTrasCita match={m} />
                </li>
              ))}
            </ul>
          )}
    </Tarjeta>
  );
};

export default LlamadasPendientes;
