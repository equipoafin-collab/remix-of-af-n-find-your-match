import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Circle, MinusCircle } from "lucide-react";
import AvisarMatch from "@/components/admin/dashboard/AvisarMatch";
import EnviarInforme from "@/components/admin/dashboard/EnviarInforme";
import { EnviarInformeCita } from "@/components/admin/dashboard/InformesCita";
import FormCita from "@/components/admin/ficha/FormCita";
import FotoPerfil from "@/components/admin/FotoPerfil";
import LlamarTrasCita from "@/components/admin/LlamarTrasCita";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useActualizarMatch } from "@/hooks/admin/useMatches";
import { toast } from "@/hooks/use-toast";
import { numeroCita } from "@/lib/citas";
import type { FilaSeguimiento } from "@/lib/seguimiento";
import type { MatchEstado } from "@/types/admin";

const boton = "px-4 py-2.5 rounded-lg font-body text-sm font-semibold disabled:opacity-50";
const principal = `${boton} bg-foreground text-background hover:opacity-90`;
const otro = `${boton} border border-border bg-background text-foreground hover:bg-muted`;

/** Al abrir una tarjeta: lo que toca con esa pareja, sus pasos y sus dos fichas. Tras hacer algo sigue abierta, con lo siguiente. */
const DetallePareja = ({ fila, cerrar }: { fila: FilaSeguimiento; cerrar: () => void }) => {
  const { match, ahora, cita } = fila;
  const actualizar = useActualizarMatch();
  const [ver, setVer] = useState<"aviso" | "informe" | "cita" | null>(null);
  const cambiar = (que: "aviso" | "informe") => (abierto: boolean) => setVer(abierto ? que : null);
  const pasarA = (estado: MatchEstado, titulo: string) =>
    actualizar.mutate({ id: match.id, cambios: { estado } }, {
      onSuccess: () => toast({ title: titulo }),
      onError: (e) => toast({ title: "No se pudo guardar", description: e.message, variant: "destructive" }),
    });
  const nombres = `${match.a?.nombre_completo} y ${match.b?.nombre_completo}`;
  // Se sigue viendo aunque ya hayan respondido los dos, por si faltan las notas. Nunca sobre una cita ya archivada.
  const conLlamada = (ahora === "llamada" || ahora === "postcita" || ahora === "final") && numeroCita(match) === cita && match.estado !== "cerrado" && match.estado !== "continuan";

  return (
    <>
      <Dialog open={ver === null || ver === "cita"} onOpenChange={(abierto) => { if (!abierto) cerrar(); }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{nombres}</DialogTitle>
            <DialogDescription className="font-body">{cita}.ª cita · Match propuesto el {new Date(match.created_at).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })}</DialogDescription>
          </DialogHeader>

          <div className="grid md:grid-cols-[1fr_220px] gap-6">
            <div className="space-y-5 min-w-0">
              <section className="rounded-lg border border-border bg-card p-4 space-y-3">
                <h3 className="font-body text-sm text-muted-foreground">{!ahora ? "Resultado" : fila.espera ? "Esperando" : "Qué toca ahora"}</h3>
                <p className="font-display text-lg font-semibold text-foreground">{fila.siguiente}</p>
                <div className="flex gap-2 flex-wrap">
                  {ahora === "propuesto" && <button onClick={() => setVer("aviso")} className={principal}>Avisar</button>}
                  {ahora === "informe" && <button onClick={() => setVer("informe")} className={principal}>Enviar informe</button>}
                  {ahora === "realizada" && !fila.espera && <button onClick={() => pasarA("cita_realizada", "Apuntado. Ahora toca llamarles")} disabled={actualizar.isPending} className={principal}>Sí, quedaron</button>}
                  {(ahora === "agendada" || ahora === "realizada") && ver !== "cita" && (
                    <button onClick={() => setVer("cita")} className={ahora === "agendada" ? principal : otro}>{ahora === "agendada" ? "Poner día" : fila.espera ? "Cambiar día" : "No, cambiar día"}</button>
                  )}
                  {ahora === "postcita" && fila.informe && <EnviarInformeCita p={fila.informe} />}
                  {(ahora === "final" || (ahora === "agendada" && numeroCita(match) > 1)) && (
                    <button onClick={() => pasarA("continuan", "Continúan por su cuenta")} disabled={actualizar.isPending} className={otro}>Continúan por su cuenta</button>
                  )}
                </div>
                {ver === "cita" && <FormCita match={match} cerrar={() => setVer(null)} faltaInforme={false} />}
              </section>
              {conLlamada && <LlamarTrasCita match={match} />}
            </div>

            <aside className="space-y-5">
              <section>
                <h3 className="font-body text-sm font-semibold text-foreground mb-2">Pasos</h3>
                <ol className="space-y-2 font-body text-sm">
                  {fila.pasos.map((p) => {
                    const Icon = p.ahora ? ArrowRight : p.hecho ? CheckCircle2 : p.detalle ? MinusCircle : Circle;
                    return (
                      <li key={p.id} aria-current={p.ahora ? "step" : undefined} className={`flex items-start gap-2 ${p.ahora ? "font-semibold text-foreground" : p.hecho ? "text-foreground" : "text-muted-foreground"}`}>
                        <Icon className={`w-5 h-5 shrink-0 ${p.hecho && !p.ahora ? "text-emerald-700" : ""}`} aria-hidden="true" />
                        <span>{p.titulo}<span className="block text-xs font-normal text-muted-foreground">{p.ahora ? (fila.espera ? "Esperando" : "Ahora") : p.detalle ?? "Pendiente"}</span></span>
                      </li>
                    );
                  })}
                </ol>
              </section>
              <section className="space-y-2">
                <h3 className="font-body text-sm font-semibold text-foreground">Sus fichas</h3>
                {[match.a, match.b].map((p) => p && (
                  <Link key={p.id} to={`/admin/perfiles/${p.id}`} className="flex items-center gap-2 font-body text-sm text-foreground hover:underline">
                    <FotoPerfil path={p.foto_url} nombre={p.nombre_completo} className="w-8 h-8 rounded-full text-xs shrink-0" /> {p.nombre_completo}
                  </Link>
                ))}
              </section>
              {ahora && ahora !== "postcita" && (
                <button disabled={actualizar.isPending} className="font-body text-sm text-rose-700 underline disabled:opacity-50"
                  onClick={() => { if (window.confirm(`¿Cerrar la pareja de ${nombres}? Podrás volver a abrirla en Matches.`)) pasarA("cerrado", "Pareja cerrada"); }}>
                  No siguen adelante
                </button>
              )}
            </aside>
          </div>
        </DialogContent>
      </Dialog>
      <AvisarMatch match={match} abierto={ver === "aviso"} cambiar={cambiar("aviso")} />
      <EnviarInforme match={match} abierto={ver === "informe"} cambiar={cambiar("informe")} />
    </>
  );
};

export default DetallePareja;
