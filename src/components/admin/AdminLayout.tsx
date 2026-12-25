import { Suspense, useEffect, useState } from "react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import CampanaAlertas from "./alertas/CampanaAlertas";
import ElegirContrasena from "./ElegirContrasena";
import {
  BadgeCheck, Brain, ChevronDown, CircleDashed, ClipboardCheck, ClipboardX, LayoutDashboard, Users, Heart, CheckCircle2, ClipboardList,
  StickyNote, CreditCard, Settings, LogOut, Sparkles, ListChecks, Menu, MessagesSquare, Gamepad2, Route, Zap,
} from "lucide-react";

const NAV = [
  { to: "/admin", end: true, icon: LayoutDashboard, label: "Dashboard" },
  { to: "/admin/clientes", icon: Route, label: "Clientes" },
  { to: "/admin/pacientes", icon: Brain, label: "Mis sesiones" },
  { to: "/admin/perfiles", icon: Users, label: "Perfiles" },
  // Dentro de Perfiles, según si han pagado; `nivel` es la sangría.
  { to: "/admin/perfiles?pago=pagado", icon: BadgeCheck, label: "Han pagado", nivel: 1 },
  { to: "/admin/perfiles?pago=sin_pagar", icon: CircleDashed, label: "No han pagado", nivel: 1 },
  { to: "/admin/perfiles?pago=con_disc", icon: ClipboardCheck, label: "Con DISC", nivel: 2 },
  { to: "/admin/perfiles?pago=sin_disc", icon: ClipboardX, label: "Sin DISC", nivel: 2 },
  { to: "/admin/compatibilidades", icon: Sparkles, label: "Compatibilidades" },
  { to: "/admin/matches", icon: Heart, label: "Matches" },
  { to: "/admin/tareas", icon: ListChecks, label: "Tareas" },
  { to: "/admin/seguimiento", icon: CheckCircle2, label: "Seguimiento" },
  { to: "/admin/notas", icon: StickyNote, label: "Notas Privadas" },
  { to: "/admin/pagos", icon: CreditCard, label: "Pagos" },
  { to: "/admin/disc", icon: ClipboardList, label: "Test DISC" },
  { to: "/admin/encuestas", icon: MessagesSquare, label: "Encuesta semanal" },
  { to: "/admin/jugadores", icon: Zap, label: "Jugadores" },
  { to: "/admin/quiz", icon: Gamepad2, label: "Quiz" },
  { to: "/admin/configuracion", icon: Settings, label: "Configuración" },
];

const SANGRIA = ["", "ml-5", "ml-10"];

const Marca = () => (
  <div>
    <p className="font-display text-lg font-bold text-foreground">Afín · CRM</p>
    <p className="font-body text-xs text-muted-foreground mt-0.5">Matchmaking profesional</p>
  </div>
);

/** Menú y "Salir": en la barra lateral (escritorio) y en el panel del botón de menú (móvil, T9.5). */
const Navegacion = ({ alNavegar, salir }: { alNavegar?: () => void; salir: () => void }) => {
  const { pathname, search } = useLocation();
  const pago = new URLSearchParams(search).get("pago");
  // Los accesos a Perfiles comparten página: solo se marca el del grupo que se está viendo.
  const grupo = pathname === "/admin/perfiles" && pago ? NAV.find((n) => n.to === `${pathname}?pago=${pago}`)?.to : undefined;
  const activo = (to: string, end?: boolean) =>
    grupo ? to === grupo : pathname === to || (!end && pathname.startsWith(`${to}/`));

  // «Perfiles» se despliega con su flecha, y solo al entrar en la sección.
  const enPerfiles = pathname.startsWith("/admin/perfiles");
  const [abierto, setAbierto] = useState(enPerfiles);
  useEffect(() => { if (enPerfiles) setAbierto(true); }, [enPerfiles, grupo]);

  return (
  <>
    <nav aria-label="Secciones del CRM" className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
      {NAV.filter((n) => !n.nivel || abierto).map((n) => (
        <div key={n.to} className="flex items-center gap-1">
        <Link
          to={n.to}
          onClick={alNavegar}
          aria-current={activo(n.to, n.end) ? "page" : undefined}
          className={`${SANGRIA[n.nivel ?? 0]} flex-1 min-w-0 flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-body transition-colors ${
            activo(n.to, n.end)
              ? "bg-gold/15 text-foreground font-semibold"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <n.icon className="w-4 h-4 shrink-0" aria-hidden="true" /> {n.label}
        </Link>
        {n.to === "/admin/perfiles" && (
          <button
            onClick={() => setAbierto(!abierto)}
            aria-expanded={abierto}
            aria-label={abierto ? "Cerrar los grupos de perfiles" : "Ver los grupos de perfiles"}
            className="p-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${abierto ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
        )}
        </div>
      ))}
    </nav>
    <button
      onClick={salir}
      className="m-3 flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-border text-sm font-body text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
    >
      <LogOut className="w-4 h-4" aria-hidden="true" /> Salir
    </button>
  </>
  );
};

const AdminLayout = () => {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [elegirContrasena, setElegirContrasena] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate("/admin/login", { replace: true }); return; }
      const { data: role } = await supabase
        .from("user_roles").select("role")
        .eq("user_id", session.user.id).eq("role", "admin").maybeSingle();
      if (!role) { await supabase.auth.signOut(); navigate("/admin/login", { replace: true }); return; }
      setElegirContrasena(session.user.user_metadata?.debe_elegir_contrasena === true); // invitada por T9.2
      setChecking(false);
    })();
  }, [navigate]);

  const logout = async () => {
    await supabase.auth.signOut();
    navigate("/admin/login", { replace: true });
  };

  if (checking) {
    return <main className="min-h-screen bg-background flex items-center justify-center"><p className="font-body text-muted-foreground">Cargando CRM…</p></main>;
  }

  if (elegirContrasena) return <ElegirContrasena alTerminar={() => setElegirContrasena(false)} />;

  return (
    <main className="min-h-screen bg-background flex flex-col md:flex-row">
      <header className="md:hidden sticky top-0 z-30 flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
        <Sheet open={menuAbierto} onOpenChange={setMenuAbierto}>
          <SheetTrigger asChild>
            <button aria-label="Abrir el menú" className="p-2 -ml-2 rounded-lg text-foreground hover:bg-muted">
              <Menu className="w-5 h-5" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0 flex flex-col">
            <SheetTitle className="sr-only">Menú del CRM</SheetTitle>
            <div className="px-5 py-5 border-b border-border"><Marca /></div>
            <Navegacion alNavegar={() => setMenuAbierto(false)} salir={logout} />
          </SheetContent>
        </Sheet>
        <div className="flex-1"><Marca /></div>
        <CampanaAlertas />
      </header>
      <aside className="hidden md:flex w-64 shrink-0 border-r border-border bg-card flex-col sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-border flex items-start justify-between gap-2">
          <Marca />
          <CampanaAlertas />
        </div>
        <Navegacion salir={logout} />
      </aside>
      <section className="flex-1 min-w-0">
        {/* T10.2: cada sección se descarga al entrar; el menú se queda mientras tanto. */}
        <Suspense fallback={<p className="p-8 font-body text-sm text-muted-foreground">Cargando…</p>}>
          <Outlet />
        </Suspense>
      </section>
    </main>
  );
};

export default AdminLayout;
