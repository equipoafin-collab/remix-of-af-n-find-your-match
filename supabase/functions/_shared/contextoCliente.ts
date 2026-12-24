import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { formatearContexto, type CandidatoResumido, type CuestionarioContexto } from "./contexto.ts";
import { validarResumen, type ResumenSesion } from "./resumen.ts";
import { describirEjemplo, type PerfilEjemplo } from "./ejemplos.ts";

// Las de CuestionarioContexto (sin nombre, email ni teléfono) y el vínculo al test DISC.
const COLUMNAS_CLIENTE = [
  "tipo_relacion", "hijos", "edad_min_busca", "edad_max_busca", "zona", "ciudad", "acepta_otras_zonas", "valores_importantes",
  "edad", "genero", "busca_genero", "desea_casarse", "religion", "importa_religion", "religion_pareja", "ideologia",
  "importa_politica", "politica_pareja", "tabaco", "alcohol", "deseo_familia", "ambicion_profesional", "nivel_social",
  "estilo_vida_activo", "necesidad_independencia", "conflicto", "sentirse_querido", "relacion_sana", "vida_en_10_anios",
  "aprendizaje_ultima_relacion", "fin_de_semana", "hobbies", "disc_perfil", "disc_result_id",
].join(", ");
const COLUMNAS_CANDIDATO = "edad, genero, zona, ciudad, tipo_relacion, hijos, valores_importantes, disc_perfil";
const COLUMNAS_DISC =
  "primary_style, secondary_style, strength_1, strength_2, strength_3, weakness_1, weakness_2, weakness_3";

const sinDatos = Promise.resolve({ data: null, error: null });

/**
 * T5.1 · Todo lo que la IA necesita saber del cliente, como texto acotado a ~maxTokens: preguntas clave,
 * cuestionario, DISC, preferencias aprendidas, 5 últimos resúmenes revisados, 10 últimas notas (no automáticas),
 * feedback del cliente en sus 10 últimas citas (T6.5), sus 5 últimas rondas respondidas (T19.4) y 20 últimas decisiones. Incluye datos de salud: usar solo con el cliente service role tras exigirAdmin.
 * Con `alcance: "cuestionario"` se queda en lo que el cliente rellenó (preguntas clave, cuestionario y DISC):
 * es lo que usa el informe de compatibilidad (T6.3), que leen los clientes.
 */
export async function construirContextoCliente(
  supabase: SupabaseClient,
  perfilId: string,
  { maxTokens, alcance = "completo" }: { maxTokens?: number; alcance?: "completo" | "cuestionario" } = {},
): Promise<string> {
  const completo = alcance === "completo";
  const [perfil, aprendizaje, sesiones, notas, decisiones, citas, rondas] = await Promise.all([
    supabase.from("perfiles").select(COLUMNAS_CLIENTE).eq("id", perfilId).single(),
    completo ? supabase.from("perfil_aprendizaje").select("preferencias").eq("perfil_id", perfilId).maybeSingle() : sinDatos,
    completo
      ? supabase.from("sesiones").select("fecha_hora, resumen_ia")
        .eq("perfil_id", perfilId).eq("resumen_estado", "revisado").order("fecha_hora", { ascending: false }).limit(5)
      : sinDatos,
    completo
      ? supabase.from("notas_privadas").select("created_at, contenido")
        .eq("perfil_id", perfilId).eq("automatica", false).order("created_at", { ascending: false }).limit(10)
      : sinDatos,
    completo
      ? supabase.from("match_sugerencias")
        .select(`decidido_at, estado, motivo_decision, score, candidato:perfiles!match_sugerencias_candidato_id_fkey(${COLUMNAS_CANDIDATO})`)
        .eq("perfil_id", perfilId).in("estado", ["aceptada", "rechazada"]).order("decidido_at", { ascending: false }).limit(20)
      : sinDatos,
    completo
      ? supabase.from("matches")
        .select(`feedback_at, perfil_a, feedback_a, feedback_b, valoracion_a, valoracion_b, quiere_repetir_a, quiere_repetir_b, citas_anteriores,
          a:perfiles!matches_perfil_a_fkey(${COLUMNAS_CANDIDATO}), b:perfiles!matches_perfil_b_fkey(${COLUMNAS_CANDIDATO})`)
        .or(`perfil_a.eq.${perfilId},perfil_b.eq.${perfilId}`).order("created_at", { ascending: false }).limit(20)
      : sinDatos,
    completo
      ? supabase.from("propuestas_rondas").select("respondida_at, candidatos, elegido_id, ninguno, motivo, ejemplos, elegido_ejemplo")
        .eq("perfil_id", perfilId).eq("estado", "respondida").order("respondida_at", { ascending: false }).limit(5)
      : sinDatos,
  ]);
  for (const r of [perfil, aprendizaje, sesiones, notas, decisiones, citas, rondas]) if (r.error) throw r.error;

  // De las personas de sus rondas, el mismo resumen sin nombre que de los candidatos.
  const filasRonda = (rondas.data ?? []) as unknown as {
    respondida_at: string; candidatos: string[]; elegido_id: string | null; ninguno: boolean; motivo: string | null;
    ejemplos: PerfilEjemplo[] | null; elegido_ejemplo: string | null;
  }[];
  const enRondas = [...new Set(filasRonda.flatMap((r) => r.candidatos))];
  const personas = enRondas.length
    ? await supabase.from("perfiles").select(`id, ${COLUMNAS_CANDIDATO}`).in("id", enRondas)
    : { data: [], error: null };
  if (personas.error) throw personas.error;
  const persona = new Map(((personas.data ?? []) as unknown as (CandidatoResumido & { id: string })[]).map((p) => [p.id, p]));

  const cliente = perfil.data as unknown as CuestionarioContexto & { disc_result_id: string | null };
  let disc = null;
  if (cliente.disc_result_id) {
    const { data, error } = await supabase.from("disc_results").select(COLUMNAS_DISC).eq("id", cliente.disc_result_id).maybeSingle();
    if (error) throw error;
    const d = data as unknown as Record<string, string | null> | null;
    if (d) {
      disc = {
        principal: d.primary_style ?? "",
        secundario: d.secondary_style ?? "",
        fortalezas: [d.strength_1, d.strength_2, d.strength_3].filter((x): x is string => !!x),
        a_mejorar: [d.weakness_1, d.weakness_2, d.weakness_3].filter((x): x is string => !!x),
      };
    }
  }

  const filasSesion = (sesiones.data ?? []) as unknown as { fecha_hora: string; resumen_ia: unknown }[];
  const filasNota = (notas.data ?? []) as unknown as { created_at: string; contenido: string }[];
  const filasDecision = (decisiones.data ?? []) as unknown as {
    decidido_at: string | null; estado: string; motivo_decision: string | null; score: number; candidato: CandidatoResumido | null;
  }[];

  // De cada cita, solo el feedback del propio cliente (el lado A o B que le toque).
  const filasCita = (citas.data ?? []) as unknown as {
    feedback_at: string | null; perfil_a: string; citas_anteriores: unknown; feedback_a: string | null; feedback_b: string | null; valoracion_a: number | null;
    valoracion_b: number | null; quiere_repetir_a: boolean | null; quiere_repetir_b: boolean | null;
    a: CandidatoResumido | null; b: CandidatoResumido | null;
  }[];
  const citasDelCliente = filasCita
    // Las de una pareja que repite están archivadas dentro del match.
    .flatMap((c) => [c, ...(Array.isArray(c.citas_anteriores) ? c.citas_anteriores : []).map((x) => ({ ...c, ...x }) as typeof c)])
    .map((c) => {
      const soyA = c.perfil_a === perfilId;
      return {
        fecha: c.feedback_at ?? "",
        con: soyA ? c.b : c.a,
        valoracion: soyA ? c.valoracion_a : c.valoracion_b,
        repetir: soyA ? c.quiere_repetir_a : c.quiere_repetir_b,
        feedback: (soyA ? c.feedback_a : c.feedback_b) ?? "",
      };
    })
    .filter((c) => c.feedback.trim())
    .sort((x, y) => y.fecha.localeCompare(x.fecha))
    .slice(0, 10);

  return formatearContexto({
    perfil: cliente,
    disc,
    preferencias: (aprendizaje.data as unknown as { preferencias: { valora?: string[]; evita?: string[]; notas?: string } } | null)?.preferencias ?? null,
    resumenes: filasSesion
      .map((s) => ({ fecha: s.fecha_hora, resumen: validarResumen(s.resumen_ia) }))
      .filter((s): s is { fecha: string; resumen: ResumenSesion } => s.resumen !== null),
    notas: filasNota.map((n) => ({ fecha: n.created_at, contenido: n.contenido })),
    decisiones: filasDecision.map((x) => ({
      fecha: x.decidido_at ?? "", estado: x.estado, motivo: x.motivo_decision, score: x.score, candidato: x.candidato,
    })),
    citas: citasDelCliente,
    rondas: filasRonda.filter((r) => r.ninguno || r.elegido_id || r.elegido_ejemplo).map((r) => {
      // T19.5: los perfiles de ejemplo van descritos (inventados, y qué cambia en cada uno).
      const ejemplo = r.ejemplos?.find((e) => e.id === r.elegido_ejemplo);
      return {
        fecha: r.respondida_at,
        elegido: ejemplo ? describirEjemplo(ejemplo) : r.elegido_id ? persona.get(r.elegido_id) ?? null : null,
        descartados: r.ejemplos?.length
          ? r.ejemplos.filter((e) => e !== ejemplo).map(describirEjemplo)
          : r.candidatos.filter((id) => id !== r.elegido_id).map((id) => persona.get(id) ?? null),
        ninguno: r.ninguno,
        motivo: r.motivo,
      };
    }),
  }, maxTokens);
}
