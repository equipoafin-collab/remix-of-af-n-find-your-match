import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useAceptarCita, useProponerCita } from "@/hooks/cliente/useMiArea";
import { cuandoCita, DIAS_FRANJAS, errorPropuestaCita, MAX_FRANJAS, puedeAgendar, type MiMatch } from "@/lib/areaCliente";
import { aLocal } from "@/lib/matches";
import { botonDorado } from "./estilos";

const campo = "w-full px-4 py-3 rounded-2xl border border-border bg-background font-body text-sm focus:outline-none focus:ring-2 focus:ring-gold/50";
const enlace = "font-body text-sm text-gold-texto font-semibold hover:underline";

/** Proponer hasta 3 días y horas y un sitio. Empieza con su propuesta anterior, si la tenía. */
const Proponer = ({ match, cerrar }: { match: MiMatch; cerrar: () => void }) => {
  const proponer = useProponerCita();
  const mia = match.propuesta?.mia ? match.propuesta : null;
  const [horas, setHoras] = useState(() => Array.from({ length: MAX_FRANJAS }, (_, i) => (mia?.franjas[i] ? aLocal(mia.franjas[i]) : "")));
  const [lugar, setLugar] = useState(mia?.lugar ?? "");
  const [error, setError] = useState("");
  const ahora = Date.now();

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const franjas = horas.filter(Boolean).map((h) => new Date(h).toISOString());
    const problema = errorPropuestaCita(franjas, lugar);
    if (problema) return setError(problema);
    proponer.mutate({ matchId: match.id, franjas, lugar: lugar.trim() }, {
      onSuccess: () => { toast({ title: "Propuesta enviada", description: `Cuando ${match.otra.nombre} elija, la cita saldrá en tu calendario.` }); cerrar(); },
      onError: (e) => setError(e.message),
    });
  };

  return (
    <form onSubmit={enviar} className="space-y-3" noValidate>
      <fieldset className="space-y-2">
        <legend className="font-body text-xs text-muted-foreground mb-1">Propón hasta {MAX_FRANJAS} días y horas: cuantas más, más fácil</legend>
        {horas.map((h, i) => (
          <input
            key={i}
            type="datetime-local"
            aria-label={`Opción ${i + 1}`}
            min={aLocal(new Date(ahora).toISOString())}
            max={aLocal(new Date(ahora + DIAS_FRANJAS * 86_400_000).toISOString())}
            value={h}
            onChange={(e) => { setHoras(horas.map((x, j) => (j === i ? e.target.value : x))); setError(""); }}
            className={campo}
          />
        ))}
      </fieldset>
      <label className="block">
        <span className="block font-body text-xs text-muted-foreground mb-1">¿Dónde?</span>
        <input value={lugar} maxLength={200} placeholder="Una cafetería, un parque…" onChange={(e) => { setLugar(e.target.value); setError(""); }} className={campo} />
        <span className="block font-body text-xs text-muted-foreground mt-1">Mejor un sitio público. {match.otra.nombre} lo leerá: no pongas tu dirección ni tu teléfono.</span>
      </label>
      {error && <p role="alert" className="font-body text-sm text-rose-700">{error}</p>}
      <button type="submit" disabled={proponer.isPending} className={`${botonDorado} w-full`}>
        {proponer.isPending && <Loader2 className="w-4 h-4 animate-spin" />} Enviar propuesta
      </button>
      <button type="button" onClick={cerrar} className={`${enlace} block mx-auto`}>Cancelar</button>
    </form>
  );
};

/** Elegir una de las horas que le han propuesto. */
const Elegir = ({ match, propuesta, otras }: { match: MiMatch; propuesta: NonNullable<MiMatch["propuesta"]>; otras: () => void }) => {
  const aceptar = useAceptarCita();
  const [franja, setFranja] = useState("");
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    aceptar.mutate({ matchId: match.id, franja }, {
      onSuccess: () => toast({ title: "Cita agendada", description: "Ya está en tu calendario." }),
      onError: (e) => toast({ title: "No se pudo agendar", description: e.message, variant: "destructive" }),
    });
  };
  return (
    <form onSubmit={enviar} className="space-y-3">
      <fieldset className="space-y-2">
        <legend className="font-body text-sm text-foreground mb-2">{match.otra.nombre} propone quedar en <strong>{propuesta.lugar}</strong>. ¿Cuándo te va bien?</legend>
        {propuesta.franjas.map((f) => (
          <label key={f} className={`flex items-center gap-3 px-4 py-3 rounded-2xl border cursor-pointer ${franja === f ? "border-primary bg-muted/50" : "border-border"}`}>
            <input type="radio" name={`franja-${match.id}`} checked={franja === f} onChange={() => setFranja(f)} className="accent-primary" />
            <span className="font-body text-sm text-foreground first-letter:uppercase">{cuandoCita(f)}</span>
          </label>
        ))}
      </fieldset>
      <button type="submit" disabled={!franja || aceptar.isPending} className={`${botonDorado} w-full`}>
        {aceptar.isPending && <Loader2 className="w-4 h-4 animate-spin" />} Confirmar cita
      </button>
      <button type="button" onClick={otras} className={`${enlace} block mx-auto`}>No me va bien: proponer otra cosa</button>
    </form>
  );
};

/** F3.2 · Acordar la cita entre los dos: uno propone y el otro elige o propone otra cosa. Sirve también para cambiarla. */
const AgendarCita = ({ match }: { match: MiMatch }) => {
  const [proponiendo, setProponiendo] = useState(false);
  if (!puedeAgendar(match)) return null;
  const { propuesta, otra } = match;
  const conCita = match.estado === "cita_agendada";

  // Con la cita ya puesta y nada pendiente, solo un enlace para cambiarla.
  if (conCita && !propuesta && !proponiendo) {
    return <button onClick={() => setProponiendo(true)} className={enlace}>¿No puedes ir? Propón otro día</button>;
  }
  return (
    <section className="rounded-xl border border-border px-4 py-3 space-y-3">
      <p className="font-display text-lg font-bold text-foreground">
        {conCita ? "Cambiar vuestra cita" : <>¿Cuándo quedas con <em className="italic font-normal">{otra.nombre}</em>?</>}
      </p>
      {conCita && <p className="font-body text-xs text-muted-foreground">La cita de ahora sigue en pie hasta que acordéis otra.</p>}
      {proponiendo ? (
        <Proponer match={match} cerrar={() => setProponiendo(false)} />
      ) : !propuesta ? (
        <button onClick={() => setProponiendo(true)} className={`${botonDorado} w-full`}>Proponer una cita</button>
      ) : propuesta.mia ? (
        <div className="space-y-2">
          <p className="font-body text-sm text-foreground">Has propuesto quedar en <strong>{propuesta.lugar}</strong>:</p>
          <ul>{propuesta.franjas.map((f) => <li key={f} className="font-body text-sm text-foreground">· {cuandoCita(f)}</li>)}</ul>
          <p className="font-body text-sm text-muted-foreground">Falta que {otra.nombre} elija. Tu psicóloga también lo sabe.</p>
          <button onClick={() => setProponiendo(true)} className={enlace}>Cambiar mi propuesta</button>
        </div>
      ) : (
        <Elegir match={match} propuesta={propuesta} otras={() => setProponiendo(true)} />
      )}
    </section>
  );
};

export default AgendarCita;
