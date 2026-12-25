import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Bot, StickyNote } from "lucide-react";
import { EstadoBadge } from "@/components/admin/Badges";
import FotoPerfil from "@/components/admin/FotoPerfil";
import NotasTab from "@/components/admin/ficha/NotasTab";
import SesionesTab from "@/components/admin/ficha/SesionesTab";
import BuscadorPacientes from "@/components/admin/pacientes/BuscadorPacientes";
import ColorDisc from "@/components/admin/pacientes/ColorDisc";
import { useBuscarNotas } from "@/hooks/admin/useNotas";
import { usePerfil } from "@/hooks/admin/usePerfiles";
import { SECCIONES_RESUMEN, validarResumen } from "../../../supabase/functions/_shared/resumen";

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
const enlace = "font-semibold text-foreground hover:text-gold-texto";

/** Una persona: sus sesiones con la psicóloga, con las notas de cada una, y su bloc. */
const DePersona = ({ id }: { id: string }) => {
  const { data: p, isLoading, error } = usePerfil(id);
  if (error) return <p className="font-body text-sm text-rose-700">No se pudo cargar: {error.message}</p>;
  if (isLoading) return <p className="font-body text-sm text-muted-foreground">Cargando…</p>;
  if (!p) return <p className="font-body text-sm text-muted-foreground">No se encuentra a esa persona.</p>;
  return (
    <div className="space-y-4">
      <Link to="/admin/notas" className="inline-flex items-center gap-1 font-body text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="w-4 h-4" aria-hidden="true" /> Notas de todos</Link>
      <header className="flex items-center gap-4 flex-wrap rounded-2xl border border-border bg-card p-4">
        <FotoPerfil path={p.foto_url} nombre={p.nombre_completo} className="w-14 h-14 rounded-full text-lg shrink-0" />
        <div className="flex-1 min-w-[180px]">
          <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2 flex-wrap">{p.nombre_completo} <ColorDisc disc={p.disc_perfil} /> {p.estado_cliente !== "activo" && <EstadoBadge estado={p.estado_cliente} />}</h2>
          <p className="font-body text-sm text-muted-foreground">Sesiones hechas: {p.sesiones_realizadas}{p.sesiones_contratadas ? ` de ${p.sesiones_contratadas}` : ""}</p>
        </div>
        <Link to={`/admin/perfiles/${p.id}`} className="px-4 py-2.5 rounded-xl bg-foreground text-background font-body text-sm font-semibold hover:opacity-90">Ver perfil</Link>
      </header>
      <div className="grid xl:grid-cols-2 gap-4 items-start">
        <SesionesTab key={`s-${p.id}`} perfil={p} />
        <NotasTab key={`n-${p.id}`} perfil={p} />
      </div>
    </div>
  );
};

/** Las notas y resúmenes de todos; con `busqueda`, los que contienen ese texto. */
const DeTodos = ({ busqueda }: { busqueda: string }) => {
  const { data, isLoading, error } = useBuscarNotas(busqueda);
  return (
    <>
      {error ? (
        <p className="font-body text-sm text-rose-700">No se pudo buscar: {error.message}</p>
      ) : isLoading || !data ? (
        <p className="font-body text-sm text-muted-foreground">Buscando…</p>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4 items-start">
          <section className="bg-card border border-border rounded-2xl overflow-hidden">
            <h2 className="p-5 font-display text-sm font-semibold text-foreground">Notas privadas ({data.notas.length})</h2>
            {data.notas.length === 0 ? (
              <p className="px-5 py-4 border-t border-border font-body text-sm text-muted-foreground">Ninguna nota{busqueda && " contiene ese texto"}.</p>
            ) : (
              <ul>
                {data.notas.map((n) => (
                  <li key={n.id} className="px-5 py-4 border-t border-border">
                    <p className="font-body text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
                      <Link to={`/admin/perfiles/${n.perfil_id}?tab=notas`} className={enlace}>{n.perfil?.nombre_completo}</Link>
                      · {fecha(n.created_at)}
                      {n.automatica && <span className="inline-flex items-center gap-1">· <Bot className="w-3 h-3" /> automática</span>}
                    </p>
                    <p className="font-body text-sm text-foreground mt-1 whitespace-pre-wrap line-clamp-6">{n.contenido}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="bg-card border border-border rounded-2xl overflow-hidden">
            <h2 className="p-5 font-display text-sm font-semibold text-foreground">Resúmenes de sesión ({data.sesiones.length})</h2>
            {data.sesiones.length === 0 ? (
              <p className="px-5 py-4 border-t border-border font-body text-sm text-muted-foreground">Ningún resumen{busqueda && " contiene ese texto"}.</p>
            ) : (
              <ul>
                {data.sesiones.map((s) => {
                  const r = validarResumen(s.resumen_ia);
                  return (
                    <li key={s.id} className="px-5 py-4 border-t border-border">
                      <p className="font-body text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
                        <Link to={`/admin/perfiles/${s.perfil_id}?tab=sesiones`} className={enlace}>{s.perfil?.nombre_completo}</Link>
                        · sesión del {fecha(s.fecha_hora)}
                        {r && ` · ${s.resumen_estado === "revisado" ? "revisado" : "borrador"}`}
                      </p>
                      {r ? (
                        <div className="mt-1 space-y-0.5">
                          <p className="font-body text-sm text-foreground">{r.estado_emocional}</p>
                          {SECCIONES_RESUMEN.filter(({ clave }) => r[clave].length > 0).map(({ clave, label }) => (
                            <p key={clave} className="font-body text-xs text-muted-foreground">
                              <span className="font-medium text-foreground">{label}:</span> {r[clave].join(" · ")}
                            </p>
                          ))}
                        </div>
                      ) : (
                        <p className="font-body text-sm text-foreground mt-1 whitespace-pre-wrap line-clamp-6">{s.notas_brutas}</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </>
  );
};

// T9.1 · Buscador de personas (sus sesiones y notas) y, en el mismo campo, de texto dentro de las notas de todos.
const NotasPrivadas = () => {
  const [params, setParams] = useSearchParams();
  const persona = params.get("persona");
  const [busqueda, setBusqueda] = useState("");
  const buscarTexto = (texto: string) => {
    setBusqueda(texto);
    setParams({});
  };

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-6xl">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-2"><StickyNote className="w-7 h-7 text-gold" aria-hidden="true" /> Notas Privadas</h1>
          <p className="font-body text-sm text-muted-foreground mt-1">
            {persona ? "Sus sesiones con la psicóloga y sus notas"
              : busqueda ? <>Notas que contienen «{busqueda}» (hasta 50 de cada tipo) · <button onClick={() => setBusqueda("")} className="font-semibold text-gold-texto hover:underline">Ver todas</button></>
                : "Últimas notas y resúmenes de sesión de todos los clientes"}
          </p>
        </div>
        <BuscadorPacientes pagina="/admin/notas" placeholder="Buscar a una persona" buscarTexto={buscarTexto} />
      </div>
      {persona ? <DePersona key={persona} id={persona} /> : <DeTodos busqueda={busqueda} />}
    </div>
  );
};

export default NotasPrivadas;
