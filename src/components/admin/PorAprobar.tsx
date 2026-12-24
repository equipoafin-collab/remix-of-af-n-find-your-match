import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { TarjetaSugerencia } from "@/components/admin/ficha/SugerenciasTab";
import type { SugerenciaConCliente } from "@/hooks/admin/useSugerencias";

/** Las parejas que se sugieren y la psicóloga aún no ha aprobado. */
const PorAprobar = ({ sugerencias }: { sugerencias: SugerenciaConCliente[] }) => (
  <ul className="grid lg:grid-cols-2 gap-4">
    {sugerencias.map((s) => (
      <li key={s.id} className="rounded-2xl border border-border bg-muted/40 p-3 space-y-2">
        <Link to={`/admin/perfiles/${s.perfil_id}`} className="flex items-center gap-3 px-1 font-body text-sm font-semibold text-foreground hover:text-gold-texto">
          <FotoPerfil path={s.cliente?.foto_url} nombre={s.cliente?.nombre_completo ?? "?"} className="w-12 h-12 rounded-full text-sm shrink-0" />
          {s.cliente?.nombre_completo} <Heart className="w-4 h-4 text-gold" aria-label="con" />
        </Link>
        <TarjetaSugerencia s={s} perfilId={s.perfil_id} cliente={s.cliente} />
      </li>
    ))}
  </ul>
);

export default PorAprobar;
