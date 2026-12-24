import { NIVELES } from "../../supabase/functions/_shared/informe";

// Los niveles del informe van en masculino ("Muy Alto"); aquí acompañan a "afinidad".
const TEXTO: Record<string, string> = { Bajo: "baja", Medio: "media", Alto: "alta", "Muy Alto": "muy alta" };

/** «Afinidad alta» y cuántos corazones de 4 le tocan; null si el nivel no es de los previstos. */
export const nivelInforme = (nivel: string) =>
  TEXTO[nivel] ? { texto: `Afinidad ${TEXTO[nivel]}`, pasos: NIVELES.indexOf(nivel) + 1 } : null;
