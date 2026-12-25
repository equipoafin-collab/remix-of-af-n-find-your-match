import { useState } from "react";
import { CalendarCheck, CalendarPlus, FileHeart, Heart, Hourglass, Mail } from "lucide-react";
import AvisarMatch from "@/components/admin/dashboard/AvisarMatch";
import EnviarInforme from "@/components/admin/dashboard/EnviarInforme";
import { EnviarInformeCita } from "@/components/admin/dashboard/InformesCita";
import ParejaFotos from "@/components/admin/dashboard/ParejaFotos";
import FormCita from "@/components/admin/ficha/FormCita";
import LlamarTrasCita from "@/components/admin/LlamarTrasCita";
import { Pasos } from "@/components/admin/Pasos";
import { useActualizarMatch } from "@/hooks/admin/useMatches";
import { toast } from "@/hooks/use-toast";
import { numeroCita } from "@/lib/citas";
import type { FilaSeguimiento } from "@/lib/seguimiento";
import type { MatchEstado } from "@/types/admin";
import { ICONO_SEGUIMIENTO } from "./iconosSeguimiento";

const boton = "inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-body text-base font-semibold disabled:opacity-50";
const principal = `${boton} bg-foreground text-background hover:opacity-90`;
const otro = `${boton} border border-border bg-background text-foreground hover:bg-muted`;

/**
 * Una pareja con su camino y el botón de lo que toca. `fijar` avisa de que hay una ventana abierta: al mandar algo cambia
 * de paso, y no debe desaparecer por el filtro mientras se está usando.
 */
const FilaPareja = ({ fila, fijar }: { fila: FilaSeguimiento; fijar: (clave: string | null) => void }) => {
  const { match, ahora, cita } = fila;
  const actualizar = useActualizarMatch();
  const [ver, setVer] = useState<"aviso" | "informe" | "cita" | null>(null);
  const abrir = (que: typeof ver) => { setVer(que); fijar(que ? fila.clave : null); };
  const pasarA = (estado: MatchEstado, titulo: string) =>
    actualizar.mutate({ id: match.id, cambios: { estado } }, {
      onSuccess: () => toast({ title: titulo }),
      onError: (e) => toast({ title: "No se pudo guardar", description: e.message, variant: "destructive" }),
    });
  const Icon = fila.espera ? Hourglass : ICONO_SEGUIMIENTO[ahora ?? "final"];
  const abierta = !!ahora && ahora !== "postcita";

  return (
    <article className="bg-card border border-border rounded-3xl p-5 space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <ParejaFotos a={match.a} b={match.b} grande />
        <div className="flex items-center gap-4 flex-wrap">
          <span className="rounded-full bg-muted px-3 py-1 font-body text-sm font-semibold text-foreground">{cita}.ª cita</span>
          {abierta && (
            <button disabled={actualizar.isPending} className="font-body text-sm text-muted-foreground underline hover:text-foreground disabled:opacity-50"
              onClick={() => { if (window.confirm(`¿Cerrar la pareja de ${match.a?.nombre_completo} y ${match.b?.nombre_completo}? Podrás volver a abrirla en Matches.`)) pasarA("cerrado", "Pareja cerrada"); }}>
              No siguen adelante
            </button>
          )}
        </div>
      </div>
      <Pasos pasos={fila.pasos} iconos={ICONO_SEGUIMIENTO} etiqueta={`Pasos de ${match.a?.nombre_completo} y ${match.b?.nombre_completo}`} />

      {ahora && (
        <div className={`rounded-2xl p-4 space-y-4 ${fila.espera ? "bg-amber-100" : "bg-[#FE4042]/15"}`}>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 flex-1 min-w-[220px]">
              <span className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 text-brand-navy ${fila.espera ? "bg-amber-400" : "bg-[#FE4042]"}`}><Icon className="w-7 h-7" aria-hidden="true" /></span>
              <p className="font-display text-lg font-bold leading-snug text-foreground"><span className="block font-body text-sm font-normal">{fila.espera ? "Esperando" : "Ahora toca"}</span>{fila.siguiente}</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              {ahora === "propuesto" && <button onClick={() => abrir("aviso")} className={principal}><Mail className="w-5 h-5" aria-hidden="true" /> Avisar a los dos</button>}
              {ahora === "informe" && <button onClick={() => abrir("informe")} className={principal}><FileHeart className="w-5 h-5" aria-hidden="true" /> Enviar informe</button>}
              {ahora === "realizada" && !fila.espera && (
                <button onClick={() => pasarA("cita_realizada", "Cita realizada: ahora toca llamarles")} disabled={actualizar.isPending} className={principal}><CalendarCheck className="w-5 h-5" aria-hidden="true" /> Sí, quedaron</button>
              )}
              {(ahora === "agendada" || ahora === "realizada") && ver !== "cita" && (
                <button onClick={() => abrir("cita")} className={ahora === "agendada" ? principal : otro}><CalendarPlus className="w-5 h-5" aria-hidden="true" /> {ahora === "agendada" ? "Poner la cita" : fila.espera ? "Cambiar fecha" : "No, cambiar fecha"}</button>
              )}
              {ahora === "postcita" && fila.informe && <EnviarInformeCita p={fila.informe} />}
              {(ahora === "final" || (ahora === "agendada" && numeroCita(match) > 1)) && (
                <button onClick={() => pasarA("continuan", "Continúan por su cuenta")} disabled={actualizar.isPending} className={otro}><Heart className="w-5 h-5" aria-hidden="true" /> Continúan por su cuenta</button>
              )}
            </div>
          </div>
          {ver === "cita" && <FormCita match={match} cerrar={() => abrir(null)} faltaInforme={false} />}
          {(ahora === "llamada" || ahora === "final") && <LlamarTrasCita match={match} />}
        </div>
      )}
      <AvisarMatch match={match} abierto={ver === "aviso"} cambiar={(x) => abrir(x ? "aviso" : null)} />
      <EnviarInforme match={match} abierto={ver === "informe"} cambiar={(x) => abrir(x ? "informe" : null)} />
    </article>
  );
};

export default FilaPareja;
