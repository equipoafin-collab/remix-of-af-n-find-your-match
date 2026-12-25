import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";

type Persona = { id: string; nombre_completo: string; foto_url: string | null } | null;

/** Las dos personas de un match, foto y nombre, unidas por un corazón. */
const ParejaFotos = ({ a, b, grande = false }: { a: Persona; b: Persona; grande?: boolean }) => (
  <div className={`flex items-center ${grande ? "gap-3 sm:gap-5" : "gap-3"}`}>
    {[a, b].map((p, i) => (
      <span key={i} className="contents">
        {i === 1 && <Heart className={`${grande ? "w-8 h-8" : "w-5 h-5"} shrink-0 fill-gold text-gold`} aria-label="y" />}
        <Link to={`/admin/perfiles/${p?.id}`} className={`flex items-center min-w-0 text-foreground hover:text-gold-texto ${grande ? "flex-col sm:flex-row gap-2 sm:gap-3 text-center sm:text-left font-display text-lg font-bold" : "gap-2 font-body text-sm font-semibold"}`}>
          <FotoPerfil path={p?.foto_url} nombre={p?.nombre_completo ?? "?"} className={`${grande ? "w-20 h-20 text-2xl" : "w-12 h-12 text-sm"} rounded-full shrink-0`} />
          <span className="break-words min-w-0">{p?.nombre_completo}</span>
        </Link>
      </span>
    ))}
  </div>
);

export default ParejaFotos;
