import { Paperclip } from "lucide-react";
import PdfDiscFicha from "@/components/admin/ficha/PdfDiscFicha";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DISC_META, type DiscType } from "@/lib/disc";
import type { Perfil } from "@/types/admin";

/** El DISC de una persona, adjunto a su perfil: su estilo en color y, al pulsarlo, el PDF para verlo o descargarlo. */
const DiscAdjunto = ({ perfil }: { perfil: Perfil }) => {
  const meta = perfil.disc_perfil ? DISC_META[perfil.disc_perfil as DiscType] : undefined;
  if (!meta) return <span className="font-body text-sm text-muted-foreground whitespace-nowrap">Sin DISC</span>;

  return (
    // El PDF solo se pide al abrirlo: en la lista hay muchas personas.
    <Dialog>
      <DialogTrigger
        aria-label={`Ver el DISC de ${perfil.nombre_completo}: ${meta.title}`}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1 rounded-full font-body text-xs font-semibold hover:opacity-85 transition-opacity ${meta.bg} ${meta.text}`}
      >
        <Paperclip className="w-3.5 h-3.5" aria-hidden="true" /> {meta.title}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogTitle className="font-display">DISC de {perfil.nombre_completo}</DialogTitle>
        <DialogDescription className="font-body">{meta.title}. {meta.description}</DialogDescription>
        <PdfDiscFicha perfil={perfil} />
      </DialogContent>
    </Dialog>
  );
};

export default DiscAdjunto;
