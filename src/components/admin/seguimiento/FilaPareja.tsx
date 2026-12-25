import { useState } from "react";
import { Link } from "react-router-dom";
import AvisarMatch from "@/components/admin/dashboard/AvisarMatch";
import EnviarInforme from "@/components/admin/dashboard/EnviarInforme";
import { EnviarInformeCita } from "@/components/admin/dashboard/InformesCita";
import FormCita from "@/components/admin/ficha/FormCita";
import LlamarTrasCita from "@/components/admin/LlamarTrasCita";
import { useActualizarMatch } from "@/hooks/admin/useMatches";
import { toast } from "@/hooks/use-toast";
import { numeroCita } from "@/lib/citas";
import type { FilaSeguimiento } from "@/lib/seguimiento";
import type { MatchEstado } from "@/types/admin";

const boton = "px-4 py-2.5 rounded-lg font-body text-sm font-semibold disabled:opacity-50";
const principal = `${boton} bg-foreground text-background hover:opacity-90`;
const otro = `${boton} border border-border bg-background text-foreground hover:bg-muted`;

/** Una pareja, qué le falta y el botón para hacerlo. Sus pasos se ven solo si se piden. */
const FilaPareja = ({ fila }: { fila: FilaSeguimiento }) => {
  const { match, ahora, cita } = fila;
  const actualizar = useActualizarMatch();
  const [ver, setVer] = useState<"aviso" | "informe" | "cita" | "llamada" | null>(null);
  const [pasos, setPasos] = useState(false);
  const cambiar = (que: "aviso" | "informe") => (abierto: boolean) => setVer(abierto ? que : null);
  const pasarA = (estado: MatchEstado, titulo: string) =>
    actualizar.mutate({ id: match.id, cambios: { estado } }, {
      onSuccess: () => toast({ title: titulo }),
      onError: (e) => toast({ title: "No se pudo guardar", description: e.message, variant: "destructive" }),
    });
  const hablar = ahora === "llamada" || ahora === "final";

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-x-4 gap-y-3 flex-wrap">
        <div className="flex-1 min-w-[220px]">
          <p className="font-body text-base font-semibold text-foreground">
            <Link to={`/admin/perfiles/${match.perfil_a}`} className="hover:underline">{match.a?.nombre_completo}</Link> y{" "}
            <Link to={`/admin/perfiles/${match.perfil_b}`} className="hover:underline">{match.b?.nombre_completo}</Link>
          </p>
          <p className="font-body text-sm text-muted-foreground">
            {fila.siguiente}{cita > 1 && ahora !== "agendada" && ` (${cita}.ª cita)`}{" · "}
            <button onClick={() => setPasos(!pasos)} aria-expanded={pasos} className="underline hover:text-foreground">{pasos ? "Ocultar pasos" : "Ver pasos"}</button>
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {ahora === "propuesto" && <button onClick={() => setVer("aviso")} className={principal}>Avisar</button>}
          {ahora === "informe" && <button onClick={() => setVer("informe")} className={principal}>Enviar informe</button>}
          {ahora === "realizada" && !fila.espera && <button onClick={() => pasarA("cita_realizada", "Apuntado. Ahora toca llamarles")} disabled={actualizar.isPending} className={principal}>Sí, quedaron</button>}
          {(ahora === "agendada" || ahora === "realizada") && ver !== "cita" && (
            <button onClick={() => setVer("cita")} className={ahora === "agendada" ? principal : otro}>{ahora === "agendada" ? "Poner día" : fila.espera ? "Cambiar día" : "No, cambiar día"}</button>
          )}
          {hablar && <button onClick={() => setVer(ver === "llamada" ? null : "llamada")} aria-expanded={ver === "llamada"} className={principal}>{ver === "llamada" ? "Cerrar" : ahora === "final" ? "Darles otra cita" : "Llamar"}</button>}
          {ahora === "postcita" && fila.informe && <EnviarInformeCita p={fila.informe} />}
          {(ahora === "final" || (ahora === "agendada" && numeroCita(match) > 1)) && (
            <button onClick={() => pasarA("continuan", "Continúan por su cuenta")} disabled={actualizar.isPending} className={otro}>Continúan por su cuenta</button>
          )}
        </div>
      </div>

      {ver === "cita" && <FormCita match={match} cerrar={() => setVer(null)} faltaInforme={false} />}
      {hablar && ver === "llamada" && <LlamarTrasCita match={match} />}
      {pasos && (
        <div className="border-t border-border pt-3 space-y-3">
          <ol className="space-y-1.5 font-body text-sm list-decimal pl-5">
            {fila.pasos.map((p) => (
              <li key={p.id} aria-current={p.ahora ? "step" : undefined} className={p.ahora ? "font-semibold text-foreground" : p.hecho ? "text-foreground" : "text-muted-foreground"}>
                {p.titulo}: {p.hecho ? `hecho (${p.detalle})` : p.ahora ? (fila.espera ? "esperando" : "toca ahora") : p.detalle ? "no se hizo" : "pendiente"}
              </li>
            ))}
          </ol>
          {ahora && ahora !== "postcita" && (
            <button disabled={actualizar.isPending} className="font-body text-sm text-rose-700 underline disabled:opacity-50"
              onClick={() => { if (window.confirm(`¿Cerrar la pareja de ${match.a?.nombre_completo} y ${match.b?.nombre_completo}? Podrás volver a abrirla en Matches.`)) pasarA("cerrado", "Pareja cerrada"); }}>
              No siguen adelante
            </button>
          )}
        </div>
      )}
      <AvisarMatch match={match} abierto={ver === "aviso"} cambiar={cambiar("aviso")} />
      <EnviarInforme match={match} abierto={ver === "informe"} cambiar={cambiar("informe")} />
    </div>
  );
};

export default FilaPareja;
