import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";

type Persona = { id: string; nombre_completo: string; foto_url: string | null } | null;

/** Las dos personas de un match, foto y nombre, unidas por un corazón. */
const ParejaFotos = ({ a, b }: { a: Persona; b: Persona }) => (
  <div className="flex items-center gap-3">
    {[a, b].map((p, i) => (
      <span key={i} className="contents">
        {i === 1 && <Heart className="w-5 h-5 shrink-0 fill-gold text-gold" aria-label="y" />}
        <Link to={`/admin/perfiles/${p?.id}`} className="flex items-center gap-2 min-w-0 font-body text-sm font-semibold text-foreground hover:text-gold-texto">
          <FotoPerfil path={p?.foto_url} nombre={p?.nombre_completo ?? "?"} className="w-12 h-12 rounded-full text-sm shrink-0" />
          <span className="break-words min-w-0">{p?.nombre_completo}</span>
        </Link>
      </span>
    ))}
  </div>
);

export default ParejaFotos;
