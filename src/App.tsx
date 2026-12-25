import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Fragment, lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import PublicExperience from "@/components/motion/PublicExperience";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
const Perfil = lazy(() => import("./pages/Perfil"));
const MiPerfil = lazy(() => import("./pages/MiPerfil"));
const Encuesta = lazy(() => import("./pages/Encuesta"));
const QuizDirecto = lazy(() => import("./pages/QuizDirecto"));
const QuizDemo = lazy(() => import("./pages/QuizDemo"));
const EncuestaDemo = lazy(() => import("./pages/EncuestaDemo"));
const Demo = lazy(() => import("./pages/Demo"));
const Baja = lazy(() => import("./pages/Baja"));
const PerfilDocumentos = lazy(() => import("./pages/PerfilDocumentos"));
const AdminLogin = lazy(() => import("./pages/AdminLogin"));
const AccesoAdmin = lazy(() => import("./pages/AccesoAdmin"));
const AdminLayout = lazy(() => import("./components/admin/AdminLayout"));
const AdminDashboardHome = lazy(() => import("./pages/admin/Dashboard"));
const Clientes = lazy(() => import("./pages/admin/Clientes"));
const Pacientes = lazy(() => import("./pages/admin/Pacientes"));
const PerfilesList = lazy(() => import("./pages/admin/PerfilesList"));
const PerfilDetalle = lazy(() => import("./pages/admin/PerfilDetalle"));
const Pagos = lazy(() => import("./pages/admin/Pagos"));
const TestDisc = lazy(() => import("./pages/admin/TestDisc"));
const Encuestas = lazy(() => import("./pages/admin/Encuestas"));
const QuizAdmin = lazy(() => import("./pages/admin/Quiz"));
const Jugadores = lazy(() => import("./pages/admin/Jugadores"));
const Tareas = lazy(() => import("./pages/admin/Tareas"));
const Alertas = lazy(() => import("./pages/admin/Alertas"));
const Configuracion = lazy(() => import("./pages/admin/Configuracion"));
const Compatibilidades = lazy(() => import("./pages/admin/Compatibilidades"));
const MatchesAprobados = lazy(() => import("./pages/admin/MatchesAprobados"));
const Seguimiento = lazy(() => import("./pages/admin/Seguimiento"));
const NotasPrivadas = lazy(() => import("./pages/admin/NotasPrivadas"));
const DiscQuiz = lazy(() => import("./pages/DiscQuiz"));
const Legal = lazy(() => import("./pages/Legal"));
const QuienesSomos = lazy(() => import("./pages/QuienesSomos"));
const PagoResultado = lazy(() => import("./pages/PagoResultado"));
const AccesoCliente = lazy(() => import("./pages/AccesoCliente"));
const LoginCliente = lazy(() => import("./pages/cliente/LoginCliente"));
const ClienteLayout = lazy(() => import("./components/cliente/ClienteLayout"));
const InicioCliente = lazy(() => import("./pages/cliente/InicioCliente"));
const PerfilCliente = lazy(() => import("./pages/cliente/PerfilCliente"));
const CalendarioCliente = lazy(() => import("./pages/cliente/CalendarioCliente"));
const MatchesCliente = lazy(() => import("./pages/cliente/MatchesCliente"));
const PropuestasCliente = lazy(() => import("./pages/cliente/PropuestasCliente"));

const queryClient = new QueryClient();

// T10.2 · La portada se carga sola; cada página (y el CRM entero) baja al entrar en ella.
const Cargando = () => <main className="min-h-screen bg-background" aria-busy="true" />;

// Estas páginas leen sus filtros de la URL al montarse (enlaces del Dashboard, T8.2): con otra URL, se vuelven a montar.
const FiltrosDeUrl = ({ children }: { children: ReactNode }) => <Fragment key={useLocation().search}>{children}</Fragment>;

const RouteViews = () => {
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const transitionKey = location.pathname.startsWith("/admin")
    ? "admin"
    : location.pathname.startsWith("/mi-area")
      ? "cliente"
      : location.pathname;

  return (
    <>
      <PublicExperience />
      <AnimatePresence mode="wait">
        <motion.div
          key={transitionKey}
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
          transition={{ duration: reduceMotion ? 0 : 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="min-h-screen"
        >
          <Routes location={location}>
            <Route path="/" element={<Index />} />
            <Route path="/perfil" element={<Perfil />} />
            <Route path="/perfil/documentos" element={<PerfilDocumentos />} />
            <Route path="/mi-area/acceso" element={<AccesoCliente />} />
            <Route path="/mi-area/login" element={<LoginCliente />} />
            <Route path="/mi-area" element={<ClienteLayout />}>
              <Route index element={<InicioCliente />} />
              <Route path="calendario" element={<CalendarioCliente />} />
              <Route path="matches" element={<MatchesCliente />} />
              <Route path="propuestas" element={<PropuestasCliente />} />
              <Route path="perfil" element={<PerfilCliente />} />
            </Route>
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/acceso" element={<AccesoAdmin />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardHome />} />
              <Route path="clientes" element={<Clientes />} />
              <Route path="pacientes" element={<Pacientes />} />
              <Route path="perfiles" element={<FiltrosDeUrl><PerfilesList /></FiltrosDeUrl>} />
              <Route path="perfiles/:id" element={<PerfilDetalle />} />
              <Route path="compatibilidades" element={<Compatibilidades />} />
              <Route path="matches" element={<MatchesAprobados />} />
              <Route path="seguimiento" element={<Seguimiento />} />
              <Route path="notas" element={<NotasPrivadas />} />
              <Route path="tareas" element={<FiltrosDeUrl><Tareas /></FiltrosDeUrl>} />
              <Route path="alertas" element={<FiltrosDeUrl><Alertas /></FiltrosDeUrl>} />
              <Route path="pagos" element={<Pagos />} />
              <Route path="disc" element={<TestDisc />} />
              <Route path="encuestas" element={<Encuestas />} />
              <Route path="jugadores" element={<Jugadores />} />
              <Route path="quiz" element={<QuizAdmin />} />
              <Route path="configuracion" element={<Configuracion />} />
            </Route>
            {/* T6.3: el informe se genera ahora dentro de cada match (ficha → Matches). */}
            <Route path="/compatibilidad" element={<Navigate to="/admin" replace />} />
            <Route path="/quiz" element={<DiscQuiz />} />
            <Route path="/mi-perfil" element={<MiPerfil />} />
            <Route path="/encuesta" element={<Encuesta />} />
            <Route path="/quiz-en-directo" element={<QuizDirecto />} />
            <Route path="/quiz-demo" element={<QuizDemo />} />
            <Route path="/encuesta-demo" element={<EncuestaDemo />} />
            <Route path="/demo" element={<Demo />} />
            <Route path="/baja" element={<Baja />} />
            <Route path="/quienes-somos" element={<QuienesSomos />} />
            <Route path="/terminos" element={<Legal />} />
            <Route path="/privacidad" element={<Legal />} />
            <Route path="/aviso-legal" element={<Legal />} />
            <Route path="/pago/ok" element={<PagoResultado />} />
            <Route path="/pago/cancelado" element={<PagoResultado />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <Suspense fallback={<Cargando />}>
            <RouteViews />
          </Suspense>
        </BrowserRouter>
      </MotionConfig>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
