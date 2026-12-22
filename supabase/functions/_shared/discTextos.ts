// Textos de cada estilo DISC y porcentajes enteros. Vive en supabase/functions/_shared para que la web, el panel y el
// PDF que genera el servidor usen exactamente las mismas palabras y los mismos números.
// Los textos se dirigen siempre a la persona (tuteo), en lenguaje de calle, y hablan de querer: nunca usamos el verbo amar.

export type DiscType = "D" | "I" | "S" | "C";
export const TIPOS_DISC: DiscType[] = ["D", "I", "S", "C"];

/** La pregunta con la que presentamos el DISC y su explicación, iguales en la portada, al empezar el test y en el PDF. */
export const PREGUNTA_COLOR = "¿De qué color eres?";
export const EXPLICACION_COLORES =
  "El DISC es una metodología basada en cuatro colores que se usa en Psicología y en Recursos Humanos. Cada color es una forma de ser: el rojo va al grano y decide rápido; el amarillo contagia alegría; el verde da calma y cuida; el azul se fija en los detalles. Todos tenemos un poco de los cuatro. Descubre cuál manda en ti y cómo quieres en pareja.";
/** La versión corta, para la web: lo demás se descubre girando cada color. */
export const INTRO_COLORES = "El DISC es una metodología basada en cuatro colores que se usa en Psicología y en Recursos Humanos. Cada color es una forma de ser:";
/** Lo que se lee al girar el post-it de cada color. */
export const DORSO_COLOR: Record<DiscType, string> = {
  D: "Vas al grano y decides rápido. En pareja, tomas la iniciativa.",
  I: "Contagias alegría. En pareja, llenas todo de planes y cariño.",
  S: "Das calma y cuidas. En pareja, estás ahí cada día.",
  C: "Te fijas en los detalles. En pareja, cumples lo que dices.",
};
/** El nombre de cada estilo, tal como se escribe en los post-its. */
export const NOMBRE_ESTILO: Record<DiscType, string> = { D: "Dominante", I: "Influyente", S: "Estable", C: "Concienzudo" };
/** El color de cada estilo, para decírselo a la persona en su resultado. */
export const NOMBRE_COLOR: Record<DiscType, string> = { D: "rojo", I: "amarillo", S: "verde", C: "azul" };

export interface TextosDisc { title: string; description: string; fortalezas: string[]; mejoras: string[]; enPareja: string; querer: string; necesidades: string[]; conflicto: string; compatibility: string; comunicacion: string; actividades: string }

export const DISC_TEXTOS: Record<DiscType, TextosDisc> = {
  D: { title: "Dominante",
    description: "Vas al grano, decides rápido y te gusta llevar la iniciativa.",
    fortalezas: ["Decides con rapidez y confianza", "Tiras del carro con energía", "Afrontas los problemas de frente"],
    mejoras: ["A veces suenas impaciente o con ganas de controlarlo todo", "Te cuesta ceder el control", "Puedes quitarle importancia a lo que siente el otro"],
    enPareja: "Aportas dirección, iniciativa y energía. Te va bien alguien que valore tu empuje y te ayude a contar lo que sientes.",
    querer: "Quieres haciendo cosas: resuelves, proteges y preparas planes con ganas.",
    necesidades: ["Autonomía y espacio para decidir", "Una pareja directa", "Retos y metas compartidas", "Respeto por tu tiempo"],
    conflicto: "Vas de frente y discutes sin rodeos. Te toca escuchar antes de contestar.",
    compatibility: "Combinas mejor con perfiles S (estabilidad) e I (entusiasmo).",
    comunicacion: "Dilo claro y sin rodeos.", actividades: "Deportes de aventura, viajes espontáneos, retos en pareja." },
  I: { title: "Influyente",
    description: "Sociable y entusiasta: necesitas conexión, diversión y que te lo digan.",
    fortalezas: ["Contagias las ganas sin proponértelo", "Hablas con cualquiera con facilidad", "Arreglas los roces con empatía"],
    mejoras: ["A veces esquivas las conversaciones difíciles", "Te lanzas por impulso", "Te cuesta sostener las rutinas"],
    enPareja: "Aportas alegría, espontaneidad y ganas de estar con gente. Necesitas que te lo digan y te escuchen.",
    querer: "Quieres con palabras y sorpresas: lo dices, lo celebras y no dejas que se apague la chispa.",
    necesidades: ["Que te digan lo que sientes", "Vida social activa", "Reconocimiento", "Espacio para tu creatividad"],
    conflicto: "Buscas arreglarlo rápido, a veces sin hablar de lo de verdad.",
    compatibility: "Encajas bien con perfiles C (estructura) y S (constancia).",
    comunicacion: "Cuenta lo que sientes y deja que te escuchen.", actividades: "Eventos sociales, viajes con amigos, cenas románticas." },
  S: { title: "Estable",
    description: "Paciente y estable: valoras la tranquilidad y la lealtad.",
    fortalezas: ["Das apoyo constante y lealtad", "Escuchas de verdad, sin juzgar", "Creas un ambiente donde se está tranquilo"],
    mejoras: ["Te cuesta abrirte a los cambios", "Te guardas lo que necesitas", "Acumulas enfados sin decirlos"],
    enPareja: "Aportas calma, estabilidad y compromiso. Eres la persona que sujeta la relación en los días flojos.",
    querer: "Quieres estando ahí: tiempo sin prisa, detalles de cada día y poder contar contigo.",
    necesidades: ["Tranquilidad y seguridad", "Tiempo para adaptarte", "Una pareja que respete tu ritmo", "Rutinas compartidas"],
    conflicto: "Evitas discutir y cedes para que no haya tensión.",
    compatibility: "Combinas con perfiles D (decisión) e I (energía).",
    comunicacion: "Necesitas tiempo para pensarlo; la paciencia te ayuda.", actividades: "Tardes tranquilas, cocinar juntos, paseos por la naturaleza." },
  C: { title: "Concienzudo",
    description: "Analítico y cuidadoso: buscas coherencia y un compromiso de verdad.",
    fortalezas: ["Planificas con cuidado", "Cuidas la calidad y la coherencia", "Aportas estructura y confianza"],
    mejoras: ["Puedes ser muy exigente contigo", "Te cuesta improvisar", "Le das muchas vueltas a las cosas"],
    enPareja: "Aportas seguridad, planificación y cuidado por el detalle. Te va bien alguien que valore tu rigor.",
    querer: "Quieres con hechos constantes: detalles pensados, promesas que se cumplen y planes bien organizados.",
    necesidades: ["Que las cosas sean previsibles", "Espacio para pensar lo que sientes", "Conversaciones profundas", "Respeto por tus formas"],
    conflicto: "Te callas, lo piensas y luego hablas.",
    compatibility: "Tu precisión se complementa con perfiles I (espontaneidad) y S (paciencia).",
    comunicacion: "Te van las conversaciones con sentido y con lógica.", actividades: "Museos, lectura compartida, planificación de viajes detallados." },
};

/**
 * Porcentajes enteros que suman exactamente 100 (método del resto mayor; los empates, en el orden D, I, S, C).
 * Acepta puntuaciones o porcentajes con decimales. Es el único cálculo que usan la web, el PDF, el correo y el panel.
 * Sin respuestas, todo a 0.
 */
export function porcentajesEnteros(valores: Record<DiscType, number>): Record<DiscType, number> {
  const total = TIPOS_DISC.reduce((s, t) => s + Math.max(0, valores[t] || 0), 0);
  const res: Record<DiscType, number> = { D: 0, I: 0, S: 0, C: 0 };
  if (total <= 0) return res;
  const exactos = TIPOS_DISC.map((t) => (Math.max(0, valores[t] || 0) * 100) / total);
  TIPOS_DISC.forEach((t, i) => { res[t] = Math.floor(exactos[i] + 1e-9); });
  let faltan = 100 - TIPOS_DISC.reduce((s, t) => s + res[t], 0);
  const orden = TIPOS_DISC.map((t, i) => ({ t, resto: exactos[i] - res[t], i })).sort((a, b) => b.resto - a.resto || a.i - b.i);
  for (const { t } of orden) {
    if (faltan <= 0) break;
    res[t]++;
    faltan--;
  }
  return res;
}

/** Nombre del archivo del PDF del resultado: el mismo para la persona y para el equipo. */
export const nombreArchivoPdfDisc = (nombre: string) =>
  `informe-disc-${nombre.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "afin"}.pdf`;
