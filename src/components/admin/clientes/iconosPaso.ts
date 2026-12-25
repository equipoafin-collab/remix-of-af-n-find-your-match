import { Brain, CalendarHeart, CreditCard, FileHeart, HeartHandshake, MailCheck, Palette, Repeat, type LucideIcon } from "lucide-react";
import type { PasoId } from "@/lib/caminoCliente";

export const ICONO_PASO: Record<PasoId, LucideIcon> = { disc: Palette, pago: CreditCard, sesiones: Brain, match: HeartHandshake, aviso: MailCheck, informe: FileHeart, cita: CalendarHeart, repetir: Repeat };
