import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import { usePacientes } from "@/hooks/admin/usePacientes";
import { coincide } from "@/lib/texto";
import ColorDisc from "./ColorDisc";

const TOPE = 8;

/** Localizar a una persona por su nombre y abrir sus sesiones. */
const BuscadorPacientes = () => {
  const { data, error } = usePacientes();
  const navigate = useNavigate();
  const [texto, setTexto] = useState("");
  const buscando = !!texto.trim();
  const encontradas = buscando ? (data ?? []).filter((p) => coincide(p.nombre_completo, texto)) : [];
  const ruta = (id: string) => `/admin/pacientes?persona=${id}`;

  return (
    <div role="search" className="relative w-full sm:w-96">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" aria-hidden="true" />
      <input type="search" aria-label="Buscar a una clienta o cliente" placeholder="Buscar clienta o cliente" value={texto} onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setTexto("");
          if (e.key === "Enter" && encontradas.length === 1) { navigate(ruta(encontradas[0].id)); setTexto(""); }
        }}
        className="w-full pl-10 pr-3 py-3 rounded-xl border border-border bg-card font-body text-base" />
      {buscando && (
        <div className="absolute z-40 mt-2 w-full max-h-[70vh] overflow-y-auto rounded-2xl border border-border bg-card shadow-lg">
          {error ? <p className="p-4 font-body text-sm text-rose-700">No se pudo buscar: {error.message}</p>
            : !data ? <p className="p-4 font-body text-sm text-muted-foreground">Buscando…</p>
              : !encontradas.length ? (
                <p className="p-4 font-body text-sm text-muted-foreground">
                  No hay nadie con ese nombre entre las personas con plan o con sesiones. <Link to="/admin/clientes" className="font-semibold text-gold-texto hover:underline">Buscar en Clientes</Link>
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {encontradas.slice(0, TOPE).map((p) => (
                    <li key={p.id}>
                      <Link to={ruta(p.id)} onClick={() => setTexto("")} className="flex items-center gap-3 p-3 hover:bg-muted">
                        <FotoPerfil path={p.foto_url} nombre={p.nombre_completo} className="w-11 h-11 rounded-full text-sm shrink-0" />
                        <span className="flex-1 min-w-0">
                          <span className="font-body text-base font-semibold text-foreground flex items-center gap-2 flex-wrap">{p.nombre_completo} <ColorDisc disc={p.disc_perfil} /></span>
                          <span className="block font-body text-sm text-muted-foreground">Sesiones hechas: {p.sesiones_realizadas}{p.sesiones_contratadas ? ` de ${p.sesiones_contratadas}` : ""}</span>
                        </span>
                        <ArrowRight className="w-5 h-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                  {encontradas.length > TOPE && <li className="p-3 font-body text-sm text-muted-foreground">Hay {encontradas.length - TOPE} más. Escribe también el apellido.</li>}
                </ul>
              )}
        </div>
      )}
    </div>
  );
};

export default BuscadorPacientes;
