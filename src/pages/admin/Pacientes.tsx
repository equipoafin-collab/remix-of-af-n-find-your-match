import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CalendarClock, CheckCircle2, Search, Users } from "lucide-react";
import FotoPerfil from "@/components/admin/FotoPerfil";
import Tarjeta from "@/components/admin/ficha/Tarjeta";
import ColorDisc from "@/components/admin/pacientes/ColorDisc";
import GuiaPersona from "@/components/admin/pacientes/GuiaPersona";
import ListaSesiones from "@/components/admin/pacientes/ListaSesiones";
import { usePacientes, useSesionesTodas } from "@/hooks/admin/usePacientes";
import { usePerfil } from "@/hooks/admin/usePerfiles";
import { agendaSesiones } from "@/lib/pacientes";

const plano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const Guia = ({ id }: { id: string }) => {
  const { data, isLoading, error } = usePerfil(id);
  if (error) return <p className="font-body text-sm text-rose-700">No se pudo cargar: {error.message}</p>;
  if (isLoading) return <p className="font-body text-sm text-muted-foreground">Cargando…</p>;
  return data ? <GuiaPersona key={data.id} perfil={data} /> : <p className="font-body text-sm text-muted-foreground">No se encuentra a esa persona.</p>;
};

const Resumen = () => {
  const sesiones = useSesionesTodas(), pacientes = usePacientes();
  const [texto, setTexto] = useState("");
  const error = sesiones.error ?? pacientes.error;
  if (error) return <p className="font-body text-sm text-rose-700">No se pudieron cargar las sesiones: {error.message}</p>;
  if (!sesiones.data || !pacientes.data) return <p className="font-body text-sm text-muted-foreground">Cargando…</p>;
  const personas = new Map(pacientes.data.map((p) => [p.id, p]));
  const { pendientes, hechas } = agendaSesiones(sesiones.data);
  return (
    <>
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <ListaSesiones id="pendientes" titulo="Sesiones pendientes" icon={CalendarClock} color="bg-amber-100 text-amber-800" vacio="No tienes sesiones programadas." sesiones={pendientes} personas={personas} />
        <ListaSesiones id="hechas" titulo="Sesiones hechas" icon={CheckCircle2} color="bg-teal-100 text-teal-800" vacio="Aún no hay sesiones hechas." sesiones={hechas} personas={personas} />
      </div>
      <Tarjeta id="personas" titulo="Cuántas llevas con cada persona" icon={Users} color="bg-violet-100 text-violet-800">
        <label className="relative block mb-4 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
          <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar por nombre" aria-label="Buscar por nombre" className="w-full pl-9 pr-3 py-2 rounded-lg border border-border bg-background font-body text-sm" />
        </label>
        <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {pacientes.data.filter((p) => plano(p.nombre_completo).includes(plano(texto.trim()))).map((p) => (
            <li key={p.id}>
              <Link to={`/admin/pacientes?persona=${p.id}`} className="flex items-center gap-3 rounded-xl border border-border bg-background p-3 hover:border-foreground/40 transition-colors">
                <FotoPerfil path={p.foto_url} nombre={p.nombre_completo} className="w-11 h-11 rounded-full text-sm shrink-0" />
                <span className="flex-1 min-w-0 font-body text-sm font-semibold text-foreground">{p.nombre_completo}<span className="block mt-1"><ColorDisc disc={p.disc_perfil} /></span></span>
                <span className="text-right font-body text-xs text-muted-foreground"><strong className="block font-display text-2xl text-foreground tabular-nums">{p.sesiones_realizadas}</strong>{p.sesiones_contratadas ? `de ${p.sesiones_contratadas}` : "sesiones"}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Tarjeta>
    </>
  );
};

/** La guía de la psicóloga: sus sesiones pendientes y hechas, y al elegir a alguien, todo lo suyo en una pantalla. */
const Pacientes = () => {
  const persona = useSearchParams()[0].get("persona");
  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl">
      {!persona && <h1 className="font-display text-3xl font-bold text-foreground">Mis sesiones</h1>}
      {persona ? <Guia id={persona} /> : <Resumen />}
    </div>
  );
};

export default Pacientes;
