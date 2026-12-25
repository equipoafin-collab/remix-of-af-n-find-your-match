import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Route as Camino, Search } from "lucide-react";
import { ICONO_PASO } from "@/components/admin/clientes/iconosPaso";
import TarjetaCamino from "@/components/admin/clientes/TarjetaCamino";
import FotoPerfil from "@/components/admin/FotoPerfil";
import ColorDisc from "@/components/admin/pacientes/ColorDisc";
import { ContadorPasos } from "@/components/admin/Pasos";
import { useCaminos } from "@/hooks/admin/useCaminos";
import { PASOS_CAMINO, type FilaCamino, type PasoId } from "@/lib/caminoCliente";

const TANDA = 10;
const plano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Lo que sale al buscar: si solo hay una persona, su perfil entero; si hay varias, cuál de ellas es. */
const Encontradas = ({ filas }: { filas: FilaCamino[] }) => {
  if (!filas.length) return <p className="font-body text-base text-muted-foreground">No hay nadie con ese nombre.</p>;
  if (filas.length === 1) return <TarjetaCamino key={filas[0].cliente.id} fila={filas[0]} desplegada />;
  return (
    <section>
      <h2 className="font-display text-lg font-semibold text-foreground mb-3">{filas.length} personas</h2>
      <ul className="bg-card border border-border rounded-2xl divide-y divide-border overflow-hidden">
        {filas.slice(0, TANDA).map(({ cliente: p, camino }) => (
          <li key={p.id}>
            <Link to={`/admin/perfiles/${p.id}`} className="flex items-center gap-4 p-4 hover:bg-muted">
              <FotoPerfil path={p.foto_url} nombre={p.nombre_completo} className="w-12 h-12 rounded-full text-sm shrink-0" />
              <span className="flex-1 min-w-0">
                <span className="font-body text-base font-semibold text-foreground flex items-center gap-2 flex-wrap">{p.nombre_completo} <ColorDisc disc={p.disc_perfil} /></span>
                <span className="block font-body text-sm text-muted-foreground">{camino.siguiente}</span>
              </span>
              <ArrowRight className="w-5 h-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      {filas.length > TANDA && <p className="mt-2 font-body text-sm text-muted-foreground">Hay {filas.length - TANDA} más. Escribe también el apellido.</p>}
    </section>
  );
};

/** Todas las personas y los pasos que ha dado cada una, con el resumen de sus sesiones. */
const Clientes = () => {
  const { data, error } = useCaminos();
  const [paso, setPaso] = useState<PasoId | null>(null);
  const [texto, setTexto] = useState("");
  const [tope, setTope] = useState(TANDA);
  const navigate = useNavigate();
  const palabras = plano(texto).split(/\s+/).filter(Boolean);
  const encontradas = (data ?? []).filter((f) => palabras.every((x) => plano(f.cliente.nombre_completo).includes(x)));
  const visibles = (data ?? []).filter((f) => !paso || f.camino.ahora === paso);

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-6xl">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-2"><Camino className="w-7 h-7 text-gold" aria-hidden="true" /> Clientes</h1>
          <p className="font-body text-sm text-muted-foreground mt-1">Los pasos que ha dado cada persona, sus matches, cómo han ido sus citas y el resumen de sus sesiones</p>
        </div>
        <label className="relative block w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
          <input type="search" aria-label="Buscar a una persona" placeholder="Buscar a una persona" value={texto} onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && palabras.length && encontradas.length === 1) navigate(`/admin/perfiles/${encontradas[0].cliente.id}`); }}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-border bg-card font-body text-sm" />
        </label>
      </div>

      {error ? <p className="font-body text-sm text-rose-700">No se pudieron cargar los clientes: {error.message}</p>
        : !data ? <p className="font-body text-sm text-muted-foreground">Cargando…</p> : palabras.length ? <Encontradas filas={encontradas} /> : (
          <>
            <section>
              <h2 className="font-display text-lg font-semibold text-foreground mb-3">En qué paso está cada uno</h2>
              <ContadorPasos pasos={PASOS_CAMINO} iconos={ICONO_PASO} contar={(id) => data.filter((f) => f.camino.ahora === id).length} elegido={paso} elegir={(id) => { setPaso(id); setTope(TANDA); }} />
            </section>
            {visibles.length ? (
              <ul className="space-y-4">{visibles.slice(0, tope).map((f) => <li key={f.cliente.id}><TarjetaCamino fila={f} /></li>)}</ul>
            ) : <p className="font-body text-sm text-muted-foreground">{data.length ? "No hay nadie aquí ahora mismo." : "Aún no hay clientes."}</p>}
            {visibles.length > tope && <button onClick={() => setTope(tope + TANDA)} className="px-4 py-2 rounded-xl border border-border bg-card font-body text-sm font-semibold text-foreground hover:bg-muted">Ver más ({visibles.length - tope})</button>}
          </>
        )}
    </div>
  );
};

export default Clientes;
