import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Perfil } from "@/types/admin";
import { testsDisc } from "./useRgpd";

/** El PDF guardado de un test, ya descargado del almacenamiento privado, como dirección local para «Ver» y «Descargar». */
export function usePdfDisc(ruta: string | null) {
  return useQuery({
    queryKey: ["disc_results", "pdf", ruta],
    enabled: !!ruta,
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("informes-disc").download(ruta!);
      if (error) throw error;
      return URL.createObjectURL(new Blob([data], { type: "application/pdf" }));
    },
  });
}

/** Genera (o rehace) el PDF de un test con sus datos guardados y lo deja en su ficha. No envía nada a nadie. */
export function useGenerarPdfDisc() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, regenerar = false }: { id: string; regenerar?: boolean }) => {
      const { data, error } = await supabase.functions.invoke("pdf-disc", { body: { id, regenerar } });
      if (error) throw error;
      return data as { ok: boolean; pdf_path?: string };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["disc_results"] }),
  });
}

/** Los tests DISC de la persona de una ficha, del más reciente al más antiguo. */
export function useTestsDiscDeFicha(perfil: Perfil) {
  return useQuery({
    queryKey: ["disc_results", "ficha", perfil.id, perfil.email, perfil.disc_result_id],
    queryFn: () => testsDisc(perfil),
    select: (tests) => [...tests].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
  });
}
