import { Baby, Church, Cigarette, Landmark, PawPrint, Wine, type LucideIcon } from "lucide-react";
import type { ClaveCondicion } from "@/lib/condiciones";

export const ICONO_CONDICION: Record<ClaveCondicion, LucideIcon> = { tabaco: Cigarette, alcohol: Wine, hijos: Baby, mascotas: PawPrint, religion: Church, politica: Landmark };
