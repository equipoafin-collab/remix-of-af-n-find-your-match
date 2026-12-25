import { CalendarCheck, CalendarPlus, ClipboardCheck, FileHeart, HeartHandshake, PhoneCall, Repeat, type LucideIcon } from "lucide-react";
import type { PasoSeguimiento } from "@/lib/seguimiento";

export const ICONO_SEGUIMIENTO: Record<PasoSeguimiento, LucideIcon> = {
  propuesto: HeartHandshake, informe: FileHeart, agendada: CalendarPlus, realizada: CalendarCheck, llamada: PhoneCall, postcita: ClipboardCheck, final: Repeat,
};
