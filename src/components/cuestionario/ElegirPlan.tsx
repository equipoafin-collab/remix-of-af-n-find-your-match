import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Check, CreditCard, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { crearPagoWeb, usePrecios, type PlanWeb } from "@/hooks/cliente/pagoWeb";
import { PAGOS_ACTIVOS, RESERVA_DESCUBRIMIENTO } from "@/lib/enlaces";

const PLANES: { id: PlanWeb; nombre: string; incluye: string[] }[] = [
  {
    id: "esencial",
    nombre: "Esencial",
    incluye: [
      "1 sesión mensual de 60 minutos con especialista",
      "Presentaciones a candidatos compatibles contigo en restaurantes de tu ciudad",
    ],
  },
  {
    id: "premium",
    nombre: "Premium",
    incluye: [
      "2 sesiones mensuales con especialistas",
      "Presentaciones prioritarias frente a candidatos con perfil similar",
      "Feedback detallado y recomendaciones personalizadas tras cada cita",
      "Formulario de compatibilidad con cada persona que te vamos a presentar",
    ],
  },
];

const euros = (n: number) => n.toLocaleString("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** F7.1 · Quien ya hizo el test DISC elige plan y paga en Stripe; al volver, rellena el cuestionario. */
const ElegirPlan = ({ inicial, onVolver }: { inicial: PlanWeb | null; onVolver: () => void }) => {
  const precios = usePrecios();
  const [plan, setPlan] = useState<PlanWeb | null>(inicial);
  const [datos, setDatos] = useState({ nombre: "", email: "", telefono: "" });
  const [acepta, setAcepta] = useState(false);
  const pagar = useMutation({
    mutationFn: crearPagoWeb,
    onSuccess: ({ enlace }) => window.location.assign(enlace),
    onError: (e) => toast({ title: "No se ha podido abrir el pago", description: e.message, variant: "destructive" }),
  });

  if (!PAGOS_ACTIVOS) return (<div className="space-y-5 text-center"><p className="font-body text-sm text-muted-foreground">Antes de contratar hablamos contigo: te explicamos los planes y resolvemos tus dudas, gratis y sin compromiso.</p><a href={RESERVA_DESCUBRIMIENTO} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center rounded-full bg-foreground px-6 font-body text-sm text-background">Reservar mi llamada gratis</a></div>);
  if (precios.isPending) return <Loader2 className="w-6 h-6 animate-spin text-muted-foreground mx-auto" aria-label="Cargando" />;
  if (precios.isError) {
    return (
      <div className="space-y-4">
        <p role="alert" className="font-body text-sm text-rose-700">No hemos podido cargar los planes. Inténtalo de nuevo en un momento.</p>
        <button onClick={() => precios.refetch()} className="font-body text-sm text-foreground underline">Volver a intentarlo</button>
      </div>
    );
  }

  const { meses, precioMes } = precios.data;
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (plan) pagar.mutate({ plan, ...datos });
  };

  return (
    <form onSubmit={enviar} className="space-y-5 text-left">
      <fieldset className="space-y-3">
        <legend className="font-display text-xl font-bold text-foreground text-center w-full mb-3">Elige tu plan</legend>
        {PLANES.map((p) => (
          <label
            key={p.id}
            className={`block rounded-2xl border-2 p-5 cursor-pointer bg-card transition-colors focus-within:ring-2 focus-within:ring-ring ${plan === p.id ? "border-gold-vivid" : "border-border hover:border-gold-vivid/50"}`}
          >
            <span className="flex items-baseline gap-3">
              <input type="radio" name="plan" value={p.id} required checked={plan === p.id} onChange={() => setPlan(p.id)} className="w-4 h-4 shrink-0 accent-[hsl(var(--ring))]" />
              <span className="flex-1 font-display text-lg font-bold text-foreground">{p.nombre}</span>
              <span className="font-body text-sm text-muted-foreground"><strong className="font-display text-xl text-foreground">{euros(precioMes[p.id])}</strong> al mes</span>
            </span>
            <span className="block mt-3 space-y-1.5">
              {p.incluye.map((linea) => (
                <span key={linea} className="flex items-start gap-2 font-body text-sm text-muted-foreground">
                  <Check className="w-4 h-4 mt-0.5 shrink-0 text-gold-texto" aria-hidden="true" /> {linea}
                </span>
              ))}
            </span>
          </label>
        ))}
      </fieldset>

      <div className="space-y-3">
        <Input aria-label="Nombre completo" required maxLength={100} autoComplete="name" placeholder="Tu nombre completo" value={datos.nombre} onChange={(e) => setDatos({ ...datos, nombre: e.target.value })} className="rounded-xl h-12 bg-card" />
        <div className="space-y-1">
          <Input aria-label="Email" type="email" required maxLength={255} autoComplete="email" placeholder="tu@email.com" value={datos.email} onChange={(e) => setDatos({ ...datos, email: e.target.value })} className="rounded-xl h-12 bg-card" />
          <p className="font-body text-xs text-muted-foreground">El mismo con el que hiciste el test DISC.</p>
        </div>
        <Input aria-label="Teléfono" type="tel" required minLength={6} maxLength={20} autoComplete="tel" placeholder="+34 600 000 000" value={datos.telefono} onChange={(e) => setDatos({ ...datos, telefono: e.target.value })} className="rounded-xl h-12 bg-card" />
      </div>

      <label className="flex items-start gap-3 cursor-pointer rounded-xl border border-border bg-card p-4">
        <input type="checkbox" required checked={acepta} onChange={(e) => setAcepta(e.target.checked)} className="mt-0.5 w-5 h-5 accent-[hsl(var(--ring))] rounded shrink-0" />
        <span className="font-body text-xs text-muted-foreground leading-relaxed">
          He leído y acepto la <a href="/privacidad" target="_blank" className="text-gold-texto underline">política de privacidad</a> y
          los <a href="/terminos" target="_blank" className="text-gold-texto underline">términos y condiciones</a>.
        </span>
      </label>

      <div className="space-y-2 text-center">
        <button
          type="submit"
          disabled={!plan || pagar.isPending}
          className="w-full inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-gold-vivid to-gold text-white font-body font-semibold text-base shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pagar.isPending ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : <CreditCard className="w-5 h-5" aria-hidden="true" />}
          {plan ? `Pagar ${euros(precioMes[plan] * meses)}` : "Elige un plan"}
        </button>
        <p className="font-body text-xs text-muted-foreground">
          Un solo pago por {meses === 1 ? "1 mes" : `${meses} meses`}, IVA incluido. Pago seguro con Stripe.
        </p>
      </div>

      <div className="text-center space-y-3 pt-2">
        <p className="font-body text-sm text-muted-foreground">
          ¿Aún no hemos hablado contigo?{" "}
          <a href={RESERVA_DESCUBRIMIENTO} target="_blank" rel="noopener noreferrer" className="text-gold-texto font-semibold underline">Reserva tu llamada gratuita</a>
        </p>
        <button type="button" onClick={onVolver} className="font-body text-sm text-muted-foreground underline hover:text-foreground">Volver</button>
      </div>
    </form>
  );
};

export default ElegirPlan;
