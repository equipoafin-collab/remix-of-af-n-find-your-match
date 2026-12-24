import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Search, X, ChevronRight, ChevronLeft, MapPin } from "lucide-react";
import {
  CON_DISC, EDADES, HAN_PAGADO, POR_PAGINA, SIN_DISC, SIN_ESTILO, SIN_PAGAR, SIN_REVISAR, SITUACIONES, SOLO_CLIENTES, SOLO_LEADS, TODOS,
  useClientes, useOpcionesFiltro, type FiltrosClientes,
} from "@/hooks/admin/useClientes";
import DiscAdjunto from "@/components/admin/DiscAdjunto";
import FiltroTabla from "@/components/admin/FiltroTabla";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { EstadoBadge, PagoBadge, PlanBadge, SinRevisarBadge } from "@/components/admin/Badges";
import { useHanPagado } from "@/hooks/admin/usePagos";
import { situacionPago } from "@/lib/ficha";
import { useConfiguracion } from "@/hooks/admin/useConfiguracion";
import { Constants } from "@/integrations/supabase/types";
import { PREGUNTAS_CONDICION, type ClaveCondicion } from "@/lib/condiciones";
import { DISC_META, type DiscType } from "@/lib/disc";
import { valorDeUrl } from "@/lib/dashboard";

const ESTADOS = [...Constants.public.Enums.estado_cliente, SIN_REVISAR];
const PLANES = [SOLO_CLIENTES, ...Constants.public.Enums.plan_tipo, SOLO_LEADS];

const ESTILOS = Object.keys(DISC_META);
const NOMBRE_ESTILO = { ...Object.fromEntries(ESTILOS.map((l) => [l, DISC_META[l as DiscType].title])), [SIN_ESTILO]: "Sin DISC" };
const NOMBRE_PLAN = { [SOLO_CLIENTES]: "Con plan", [SOLO_LEADS]: "Sin plan", esencial: "Esencial", premium: "Premium" };
const respuestas = (clave: ClaveCondicion) => PREGUNTAS_CONDICION.find((p) => p.clave === clave)!.opciones;

const PAGOS = [{ valor: TODOS, texto: "Todos" }, { valor: HAN_PAGADO, texto: "Han pagado" }, { valor: SIN_PAGAR, texto: "No han pagado" }, { valor: CON_DISC, texto: "No han pagado, con DISC" }, { valor: SIN_DISC, texto: "No han pagado, sin DISC" }];

const NOMBRE_PAGO = Object.fromEntries(PAGOS.map((p) => [p.valor, p.texto]));
// El grupo de pago va en la URL, para que el menú lateral marque el mismo.
const rutaPago = (valor: string) => (valor === TODOS ? "/admin/perfiles" : `/admin/perfiles?pago=${valor}`);

const FILTROS_INICIALES: FiltrosClientes = {
  busqueda: "", disc: TODOS, edad: TODOS, genero: TODOS, busca_genero: TODOS, ciudad: TODOS, estado: TODOS, plan: TODOS, pago: TODOS, situacion: TODOS, hijos: TODOS, tabaco: TODOS, religion: TODOS,
};

// Los enlaces del Dashboard llegan con ?plan=, ?estado= y ?situacion= (App vuelve a montar la página si cambia la URL).
const filtrosDeUrl = (params: URLSearchParams): FiltrosClientes => ({
  ...FILTROS_INICIALES,
  plan: valorDeUrl(params, "plan", PLANES) ?? TODOS,
  estado: valorDeUrl(params, "estado", ESTADOS) ?? TODOS,
  pago: valorDeUrl(params, "pago", [HAN_PAGADO, SIN_PAGAR, CON_DISC, SIN_DISC]) ?? TODOS,
  situacion: valorDeUrl(params, "situacion", Object.keys(SITUACIONES)) ?? TODOS,
});

const fechaCita = (iso: string) =>
  new Date(iso).toLocaleString("es-ES", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

const PerfilesList = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  // Al cambiar de grupo de pago la página se vuelve a montar: el resto de filtros viaja en el estado de la navegación.
  const previos = (useLocation().state as { filtros?: FiltrosClientes } | null)?.filtros;
  const [filtros, setFiltros] = useState<FiltrosClientes>(() => {
    const deUrl = filtrosDeUrl(params);
    return previos ? { ...deUrl, ...previos, pago: deUrl.pago } : deUrl;
  });
  const [texto, setTexto] = useState(filtros.busqueda);
  const [pagina, setPagina] = useState(0);
  const { data: config } = useConfiguracion();
  const { data, isLoading: loading, isFetching, error } = useClientes(filtros, pagina, config?.umbral_pocas_sesiones);
  const { data: opciones } = useOpcionesFiltro();
  const clientes = data?.clientes ?? [];
  const total = data?.total ?? 0;
  const pagos = useHanPagado(clientes.map((p) => p.id));
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  const filtrar = (campo: keyof FiltrosClientes) => (valor: string) => {
    setFiltros((f) => ({ ...f, [campo]: valor }));
    setPagina(0);
  };

  const filtro = (campo: keyof FiltrosClientes, label: string, options: readonly string[], etiquetas?: Record<string, string>) => (
    <FiltroTabla label={label} value={filtros[campo]} onChange={filtrar(campo)} options={options} etiquetas={etiquetas} />
  );
  const estadoFiltros = { filtros: { ...filtros, busqueda: texto } };
  const hayFiltros = !!texto || Object.entries(filtros).some(([campo, v]) => campo !== "busqueda" && v !== TODOS);
  const quitarFiltros = () => {
    setTexto("");
    setFiltros(FILTROS_INICIALES);
    setPagina(0);
    navigate("/admin/perfiles");
  };
  const columnas = [
    <label key="persona" className="relative block w-56">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
      <input
        aria-label="Buscar por nombre, email o ciudad"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Buscar persona…"
        className="w-full pl-8 pr-3 py-1.5 rounded-full border border-border bg-background font-body text-xs font-normal text-foreground focus:outline-none focus:ring-2 focus:ring-gold/50"
      />
    </label>,
    filtro("disc", "DISC", [...ESTILOS, SIN_ESTILO], NOMBRE_ESTILO),
    filtro("edad", "Edad", Object.keys(EDADES)),
    filtro("ciudad", "Ciudad", opciones?.ciudades ?? []),
    filtro("genero", "Género", ["Hombre", "Mujer", "Otro"]),
    filtro("busca_genero", "Busca", ["Hombre", "Mujer", "Ambos"]),
    <FiltroTabla
      key="pago"
      label="Pago"
      value={filtros.pago}
      onChange={(v) => navigate(rutaPago(v), { state: estadoFiltros })}
      options={PAGOS.map((p) => p.valor).filter((v) => v !== TODOS)}
      etiquetas={NOMBRE_PAGO}
    />,
    filtro("plan", "Plan", PLANES, NOMBRE_PLAN),
    "Sesiones", "Próxima cita",
    filtro("estado", "Estado", ESTADOS),
    "Alta", "",
  ];
  const aviso = error ? `No se pudieron cargar los perfiles: ${error.message}` : loading ? "Cargando perfiles…" : clientes.length === 0 ? "No hay perfiles que coincidan" : null;

  // La búsqueda se lanza 300 ms después de dejar de escribir.
  useEffect(() => {
    if (texto === filtros.busqueda) return;
    const t = setTimeout(() => {
      setFiltros((f) => ({ ...f, busqueda: texto }));
      setPagina(0);
    }, 300);
    return () => clearTimeout(t);
  }, [texto, filtros.busqueda]);

  return (
    <div className="p-4 md:p-8 space-y-6">
      <header className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Perfiles</h1>
          <p className="font-body text-sm text-muted-foreground mt-1">{total} perfiles</p>
        </div>
      </header>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Quién ha pagado">
        {PAGOS.map(({ valor, texto: t }) => (
          // Enlaces, para que el menú lateral marque el mismo grupo que se está viendo.
          <Link
            key={valor}
            to={rutaPago(valor)}
            state={estadoFiltros}
            aria-current={filtros.pago === valor ? "page" : undefined}
            className={`px-5 py-2.5 rounded-full border font-body text-sm font-semibold transition-colors ${filtros.pago === valor ? "bg-foreground text-background border-foreground" : "bg-card border-border text-foreground hover:bg-muted"}`}
          >
            {t}
          </Link>
        ))}
      </div>
      {(filtros.pago === SIN_PAGAR || filtros.pago === CON_DISC) && (
        <p className="font-body text-sm text-muted-foreground">
          Aquí están quienes ya tienen ficha. Quien hizo el test y aún no la tiene está en <Link to="/admin/disc" className="text-gold-texto font-semibold hover:underline">Test DISC</Link>.
        </p>
      )}
      {pagos.error && <p className="font-body text-sm text-rose-700">No se pudo comprobar quién ha pagado: {pagos.error.message}</p>}

      {/* Lo que no tiene columna en la tabla; el resto se filtra en su cabecera. */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-body text-sm text-muted-foreground">Más filtros:</span>
        {filtro("hijos", "Hijos", respuestas("hijos"))}
        {filtro("tabaco", "Tabaco", respuestas("tabaco"), { No: "No fuma", Ocasional: "Fuma a veces", Sí: "Fuma" })}
        {filtro("religion", "Religión", opciones?.religiones ?? [])}
        {filtro("situacion", "Situación", Object.keys(SITUACIONES), SITUACIONES)}
        {hayFiltros && (
          <button onClick={quitarFiltros} className="inline-flex items-center gap-1 px-2 py-1.5 font-body text-xs font-semibold text-gold-texto hover:underline">
            <X className="w-3.5 h-3.5" aria-hidden="true" /> Quitar filtros
          </button>
        )}
      </div>

      {/* Tabla */}
      <div className={`border border-border rounded-2xl overflow-x-auto bg-card transition-opacity ${isFetching && !loading ? "opacity-60" : ""}`}>
          <table className="w-full">
            <thead>
              <tr className="bg-muted">
                {columnas.map((c, i) => (
                  <th key={i} className="text-left px-3 py-3 font-body text-xs font-semibold text-foreground whitespace-nowrap">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {aviso && (
                <tr className="border-t border-border"><td colSpan={columnas.length} className={`p-8 font-body text-sm ${error ? "text-rose-700" : "text-muted-foreground"}`}>{aviso}</td></tr>
              )}
              {clientes.map((p) => (
                <tr key={p.id} className="border-t border-border hover:bg-muted/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <FotoPerfil path={p.foto_url} nombre={p.nombre_completo} className="w-10 h-10 rounded-full text-sm" />
                      <div>
                        <p className="font-body text-sm font-medium text-foreground">{p.nombre_completo}</p>
                        <p className="font-body text-xs text-muted-foreground">{p.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3"><DiscAdjunto perfil={p} /></td>
                  <td className="px-4 py-3 font-body text-sm text-muted-foreground">{p.edad}</td>
                  <td className="px-4 py-3 font-body text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{p.ciudad}</span>
                  </td>
                  <td className="px-4 py-3 font-body text-sm text-muted-foreground">{p.genero || "—"}</td>
                  <td className="px-4 py-3 font-body text-sm text-muted-foreground">{p.busca_genero || "—"}</td>
                  <td className="px-4 py-3">{pagos.data && <PagoBadge situacion={situacionPago(p, pagos.data.includes(p.id))} />}</td>
                  <td className="px-4 py-3">{p.plan ? <PlanBadge plan={p.plan} /> : <span className="font-body text-sm text-muted-foreground">—</span>}</td>
                  <td className="px-4 py-3 font-body text-sm text-muted-foreground tabular-nums">
                    {p.plan || p.sesiones_contratadas > 0 ? `${p.sesiones_realizadas}/${p.sesiones_contratadas}` : "—"}
                  </td>
                  <td className="px-4 py-3 font-body text-xs text-muted-foreground whitespace-nowrap">
                    {p.proxima_cita ? fechaCita(p.proxima_cita) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <EstadoBadge estado={p.estado_cliente} />
                      {!p.revisado && <SinRevisarBadge />}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-body text-xs text-muted-foreground">
                    {new Date(p.created_at).toLocaleDateString("es-ES")}
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/admin/perfiles/${p.id}`} className="inline-flex items-center gap-1 text-gold-texto hover:underline text-sm font-body font-medium">
                      Abrir <ChevronRight className="w-4 h-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
      </div>

      {/* Paginación */}
      {total > POR_PAGINA && (
        <div className="flex items-center justify-end gap-3 font-body text-sm text-muted-foreground">
          <span>Página {pagina + 1} de {paginas}</span>
          <button
            onClick={() => setPagina((n) => n - 1)}
            disabled={pagina === 0}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-card hover:text-foreground disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" /> Anterior
          </button>
          <button
            onClick={() => setPagina((n) => n + 1)}
            disabled={pagina + 1 >= paginas}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-card hover:text-foreground disabled:opacity-40"
          >
            Siguiente <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default PerfilesList;
