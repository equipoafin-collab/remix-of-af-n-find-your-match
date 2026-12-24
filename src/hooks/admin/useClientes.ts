import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { filtroBusqueda } from "@/lib/busqueda";
import { inicioNuevos } from "@/lib/dashboard";
import type { Cliente, EstadoCliente, PlanTipo } from "@/types/admin";

export const POR_PAGINA = 25;
export const TODOS = "all";
export const SIN_REVISAR = "sin revisar";
export const SOLO_CLIENTES = "clientes";
export const SOLO_LEADS = "leads";
export const HAN_PAGADO = "pagado";
export const SIN_PAGAR = "sin_pagar"; // sin ningún pago cobrado: CON_DISC y SIN_DISC juntos
export const CON_DISC = "con_disc"; // sin pagar y con el test hecho
export const SIN_DISC = "sin_disc"; // sin pagar y sin test

/** Filtros que enlaza el Dashboard (T8.2), con las mismas condiciones que dashboard_resumen (T8.1). */
export const SITUACIONES: Record<string, string> = {
  nuevos: "Nuevos clientes (30 días)",
  sin_match: "Pendientes de matching",
  pocas_sesiones: "Pocas sesiones",
};

/** Filtro por estilo DISC: una letra o SIN_ESTILO. */
export const SIN_ESTILO = "ninguno";

/** Tramos de edad del filtro, con los dos extremos incluidos. */
export const EDADES: Record<string, [number, number]> = { "18-29": [18, 29], "30-39": [30, 39], "40-49": [40, 49], "50-59": [50, 59], "60+": [60, 120] };

export interface FiltrosClientes {
  busqueda: string;
  disc: string;     // D, I, S, C, SIN_ESTILO o TODOS
  edad: string;     // clave de EDADES o TODOS
  genero: string;
  busca_genero: string;
  ciudad: string;
  estado: string;   // estado_cliente, SIN_REVISAR o TODOS
  plan: string;     // plan_tipo, SOLO_CLIENTES, SOLO_LEADS o TODOS
  pago: string;     // HAN_PAGADO, SIN_PAGAR, CON_DISC, SIN_DISC o TODOS
  situacion: string; // clave de SITUACIONES o TODOS
  hijos: string;
  tabaco: string;
  religion: string;
}

const COLUMNAS_IGUAL = ["genero", "busca_genero", "ciudad", "hijos", "tabaco", "religion"] as const;

// Cuelga de ["perfiles"]: guardar una ficha o un pago refresca también el listado.
export function useClientes(filtros: FiltrosClientes, pagina: number, umbralPocasSesiones = 1) {
  return useQuery({
    queryKey: ["perfiles", "clientes", filtros, pagina, umbralPocasSesiones],
    queryFn: async () => {
      // Con filtro de pago se enlaza la tabla de pagos: !inner deja a quien tiene alguno cobrado; is null, a quien no tiene ninguno.
      const columnas = filtros.pago === HAN_PAGADO ? "*, pagos!inner(estado)" : filtros.pago === TODOS ? "*" : "*, pagos(estado)";
      let q = supabase.from("v_clientes").select(columnas as "*", { count: "exact" });
      if (filtros.pago !== TODOS) q = q.filter("pagos.estado", "eq", "pagado");
      if (filtros.pago !== TODOS && filtros.pago !== HAN_PAGADO) q = q.filter("pagos", "is", null);
      if (filtros.pago === CON_DISC) q = q.not("disc_perfil", "is", null);
      else if (filtros.pago === SIN_DISC) q = q.is("disc_perfil", null);
      for (const col of COLUMNAS_IGUAL) if (filtros[col] !== TODOS) q = q.eq(col, filtros[col]);

      if (filtros.disc === SIN_ESTILO) q = q.is("disc_perfil", null);
      else if (filtros.disc !== TODOS) q = q.eq("disc_perfil", filtros.disc);

      const tramo = EDADES[filtros.edad];
      if (tramo) q = q.gte("edad", tramo[0]).lte("edad", tramo[1]);

      if (filtros.estado === SIN_REVISAR) q = q.eq("revisado", false);
      else if (filtros.estado !== TODOS) q = q.eq("estado_cliente", filtros.estado as EstadoCliente);

      if (filtros.plan === SOLO_CLIENTES) q = q.not("plan", "is", null);
      else if (filtros.plan === SOLO_LEADS) q = q.is("plan", null);
      else if (filtros.plan !== TODOS) q = q.eq("plan", filtros.plan as PlanTipo);

      if (filtros.situacion !== TODOS) q = q.not("plan", "is", null);
      if (filtros.situacion === "nuevos") {
        const { fecha, instante } = inicioNuevos();
        q = q.or(`plan_inicio.gte.${fecha},and(plan_inicio.is.null,created_at.gte."${instante}")`);
      } else if (filtros.situacion === "sin_match") {
        q = q.eq("estado_cliente", "activo").eq("matches_abiertos", 0);
      } else if (filtros.situacion === "pocas_sesiones") {
        q = q.eq("estado_cliente", "activo").gt("sesiones_contratadas", 0).lte("sesiones_pendientes", umbralPocasSesiones);
      }

      const busqueda = filtroBusqueda(filtros.busqueda, ["nombre_completo", "email", "ciudad"]);
      if (busqueda) q = q.or(busqueda);

      const desde = pagina * POR_PAGINA;
      const { data, error, count } = await q.order("created_at", { ascending: false }).range(desde, desde + POR_PAGINA - 1);
      if (error) throw error;
      return { clientes: data as Cliente[], total: count ?? 0 };
    },
    placeholderData: keepPreviousData,
  });
}

// ponytail: PostgREST devuelve como máximo 1.000 filas; con más perfiles faltarían opciones.
// Si se llega ahí, sustituir por una función SQL con SELECT DISTINCT.
export function useOpcionesFiltro() {
  return useQuery({
    queryKey: ["perfiles", "opciones-filtro"],
    queryFn: async () => {
      const { data, error } = await supabase.from("perfiles").select("ciudad, religion");
      if (error) throw error;
      const distintos = (valores: (string | null)[]) =>
        [...new Set(valores.filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b, "es"));
      return { ciudades: distintos(data.map((p) => p.ciudad)), religiones: distintos(data.map((p) => p.religion)) };
    },
  });
}
