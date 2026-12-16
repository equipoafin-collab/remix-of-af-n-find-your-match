import { Link } from "react-router-dom";
import { enlaceReserva, RESERVA_SESIONES } from "@/lib/enlaces";

/** F7.1 · Tras el cuestionario (ya pagado): el calendario de su psicóloga y la contraseña de su área (T15.3). */
const ReservaPsicologa = ({ nombre, email, sessionId }: { nombre: string; email: string; sessionId: string }) => (
  <div className="space-y-5 text-left">
    <section className="rounded-2xl border-2 border-gold/30 bg-card p-4 space-y-4">
      <div className="text-center space-y-1">
        <h3 className="font-display text-xl font-bold text-foreground">Reserva tu primera sesión con tu psicóloga</h3>
        <p className="font-body text-sm text-muted-foreground">Tu plan ya está activo. Elige el día y la hora que mejor te vengan.</p>
      </div>
      <iframe src={enlaceReserva(RESERVA_SESIONES, nombre, email)} title="Calendario de tu psicóloga" height="650" className="w-full rounded-xl border border-border" />
    </section>

    <section className="rounded-2xl border border-border bg-card p-4 space-y-3">
      <h3 className="font-display text-base font-bold text-foreground">Tu área en Afín</h3>
      <p className="font-body text-sm text-muted-foreground leading-relaxed">
        Ahí verás tus citas, tus matches y tu perfil. Entrarás con tu email ({email}) y la contraseña que elijas.
      </p>
      <Link to={`/pago/ok?session_id=${sessionId}`} className="inline-flex px-5 py-2.5 rounded-full border border-border bg-background font-body text-sm font-semibold text-foreground hover:bg-muted transition-colors">
        Crear mi contraseña
      </Link>
    </section>
  </div>
);

export default ReservaPsicologa;
