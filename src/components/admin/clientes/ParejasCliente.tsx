import { Link } from "react-router-dom";
import { CalendarHeart, CheckCircle2, HeartHandshake, Hourglass, MapPin, Star, ThumbsDown, ThumbsUp, XCircle, type LucideIcon } from "lucide-react";
import Estrellas from "@/components/admin/ficha/Estrellas";
import FotoPerfil from "@/components/admin/FotoPerfil";
import type { ResumenParejas } from "@/lib/caminoCliente";

type Pareja = ResumenParejas["parejas"][number];
type Opinion = Pareja["citas"][number]["suya"];

const TONO: Record<Pareja["tono"], [LucideIcon, string]> = {
  bien: [CheckCircle2, "bg-emerald-100 text-emerald-900"],
  mal: [XCircle, "bg-rose-100 text-rose-900"],
  espera: [Hourglass, "bg-amber-100 text-amber-900"],
};
const largo = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
const una = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 1 });

const Cifra = ({ icon: Icon, valor, texto, color }: { icon: LucideIcon; valor: string | number; texto: string; color: string }) => (
  <li className={`rounded-2xl p-3 flex items-center gap-3 ${color}`}>
    <Icon className="w-6 h-6 shrink-0" aria-hidden="true" />
    <span className="font-body text-sm leading-tight"><strong className="block font-display text-2xl leading-tight tabular-nums">{valor}</strong>{texto}</span>
  </li>
);

const Dice = ({ nombre, o }: { nombre: string; o: Opinion }) => (
  <div className="font-body text-sm text-foreground space-y-1 min-w-0">
    <p className="font-semibold">{nombre}</p>
    {o.nota ? <Estrellas valor={o.nota} /> : <p className="text-xs text-muted-foreground">Sin nota todavía</p>}
    {o.comentario && <p className="break-words whitespace-pre-line">«{o.comentario}»</p>}
    {o.repite !== null && (
      <p className={`inline-flex items-center gap-1.5 font-semibold ${o.repite ? "text-emerald-800" : "text-rose-800"}`}>
        {o.repite ? <ThumbsUp className="w-4 h-4" aria-hidden="true" /> : <ThumbsDown className="w-4 h-4" aria-hidden="true" />} {o.repite ? "Repetiría" : "No repetiría"}
      </p>
    )}
  </div>
);

/** Con quién se le ha propuesto quedar, cómo está cada pareja y cómo fue cada cita según los dos. */
const ParejasCliente = ({ nombre, resumen: { parejas, citas, media, mediaRecibida } }: { nombre: string; resumen: ResumenParejas }) => (
  <section className="space-y-3">
    <h3 className="font-display text-lg font-semibold text-foreground">Sus matches y sus citas</h3>
    <ul className="grid grid-cols-2 lg:grid-cols-4 gap-2">
      <Cifra icon={HeartHandshake} valor={parejas.length} texto={parejas.length === 1 ? "match propuesto" : "matches propuestos"} color="bg-rose-100 text-rose-950" />
      <Cifra icon={CalendarHeart} valor={citas} texto={citas === 1 ? "cita tenida" : "citas tenidas"} color="bg-violet-100 text-violet-950" />
      <Cifra icon={Star} valor={media === null ? "—" : una(media)} texto={`nota que pone ${nombre}, de 5`} color="bg-amber-100 text-amber-950" />
      <Cifra icon={Star} valor={mediaRecibida === null ? "—" : una(mediaRecibida)} texto="nota que recibe, de 5" color="bg-amber-100 text-amber-950" />
    </ul>
    <ul className="grid lg:grid-cols-2 gap-3 items-start">
      {parejas.map((p) => {
        const [Icon, color] = TONO[p.tono], otra = p.otra?.nombre_completo ?? "Otra persona";
        return (
          <li key={p.id} className="rounded-2xl border border-border bg-background p-4 space-y-3">
            <div className="flex items-center gap-3 flex-wrap">
              <FotoPerfil path={p.otra?.foto_url} nombre={otra} className="w-12 h-12 rounded-full text-sm shrink-0" />
              <div className="flex-1 min-w-[120px]">
                {p.otra ? <Link to={`/admin/perfiles/${p.otra.id}`} className="font-body text-base font-semibold text-foreground hover:text-gold-texto">{otra}</Link> : <p className="font-body text-base font-semibold text-foreground">{otra}</p>}
                <p className="font-body text-xs text-muted-foreground">Propuesto el {largo(p.propuesto)}</p>
              </div>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-body text-sm font-semibold ${color}`}><Icon className="w-4 h-4" aria-hidden="true" /> {p.situacion}</span>
            </div>
            {p.citas.map((c) => (
              <div key={c.cita} className="border-t border-border pt-3 space-y-2">
                <p className="font-body text-sm text-muted-foreground flex items-center gap-x-3 gap-y-1 flex-wrap">
                  <strong className="text-foreground">{c.cita}.ª cita</strong> {c.fecha && largo(c.fecha)}
                  {c.lugar && <span className="inline-flex items-center gap-1"><MapPin className="w-4 h-4" aria-hidden="true" /> {c.lugar}</span>}
                </p>
                <div className="grid grid-cols-2 gap-3"><Dice nombre={nombre} o={c.suya} /><Dice nombre={otra.split(" ")[0]} o={c.otra} /></div>
              </div>
            ))}
          </li>
        );
      })}
    </ul>
  </section>
);

export default ParejasCliente;
