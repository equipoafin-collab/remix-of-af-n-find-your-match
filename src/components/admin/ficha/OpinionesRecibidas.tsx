import { MessageCircleHeart, ThumbsDown, ThumbsUp } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { useMatches } from "@/hooks/admin/useMatches";
import { citasDe, opinionesRecibidas } from "@/lib/citas";
import type { Perfil } from "@/types/admin";
import Estrellas from "./Estrellas";
import Tarjeta from "./Tarjeta";

/** Lo que han dicho de esta persona aquellos con los que ha quedado: nota, comentario y si repetirían. */
const OpinionesRecibidas = ({ perfil }: { perfil: Perfil }) => {
  const { data, error } = useMatches(perfil.id);
  const { opiniones, media } = opinionesRecibidas(citasDe(data ?? [], perfil.id).hechas);
  const nombre = perfil.nombre_completo.split(" ")[0];
  return (
    <Tarjeta id="opiniones" titulo={`Lo que dicen de ${nombre}`} icon={MessageCircleHeart} color="bg-amber-100 text-amber-800"
      extra={media !== null && (
        <span className="flex items-center gap-2"><span className="hidden sm:inline-flex"><Estrellas valor={media} grande /></span>
          <strong className="font-display text-2xl text-foreground tabular-nums">{media.toLocaleString("es-ES", { maximumFractionDigits: 1 })}</strong></span>
      )}>
      {error ? <p className="font-body text-sm text-rose-700">No se pudieron cargar: {error.message}</p>
        : !data ? <p className="font-body text-sm text-muted-foreground">Cargando…</p>
          : !opiniones.length ? <p className="font-body text-sm text-muted-foreground">Nadie ha valorado todavía una cita con {nombre}.</p> : (
            <ul className="grid md:grid-cols-2 gap-3">
              {opiniones.map(({ match, numero, lado, nota, comentario, repetiria }) => {
                const otra = match[lado === "a" ? "b" : "a"];
                return (
                  <li key={`${match.id}-${numero}`} className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-2 text-amber-950">
                    <div className="flex items-center gap-3">
                      <FotoPerfil path={otra?.foto_url} nombre={otra?.nombre_completo ?? "?"} className="w-11 h-11 rounded-full text-sm shrink-0" />
                      <div>
                        <p className="font-body text-sm font-semibold">{otra?.nombre_completo}</p>
                        {nota ? <Estrellas valor={nota} /> : <span className="font-body text-xs">Sin nota</span>}
                      </div>
                    </div>
                    {comentario && <p className="font-body text-base whitespace-pre-wrap">«{comentario}»</p>}
                    {repetiria !== null && (
                      <p className={`inline-flex items-center gap-1.5 font-body text-sm font-semibold ${repetiria ? "text-emerald-800" : "text-rose-800"}`}>
                        {repetiria ? <ThumbsUp className="w-4 h-4" aria-hidden="true" /> : <ThumbsDown className="w-4 h-4" aria-hidden="true" />} {repetiria ? "Repetiría" : "No repetiría"}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
    </Tarjeta>
  );
};

export default OpinionesRecibidas;
