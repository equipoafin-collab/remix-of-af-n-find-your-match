import NotasTab from "@/components/admin/ficha/NotasTab";
import ResumenGeneral from "@/components/admin/ficha/ResumenGeneral";
import Movimientos from "@/components/admin/pacientes/Movimientos";
import { useHistorial } from "@/hooks/admin/useHistorial";
import { usePerfil } from "@/hooks/admin/usePerfiles";
import { useSesiones } from "@/hooks/admin/useSesiones";
import type { Cliente } from "@/types/admin";

const Contenido = ({ perfil }: { perfil: Cliente }) => {
  const { movimientos, avisos, cargando, error } = useHistorial(perfil);
  const sesiones = useSesiones(perfil.id);
  const hechas = sesiones.data?.some((s) => s.estado === "realizada");
  return (
    <div className="grid xl:grid-cols-[1.4fr_1fr] gap-4 items-start">
      <div className="space-y-4 min-w-0">
        <NotasTab perfil={perfil} />
        {sesiones.error ? <p className="font-body text-sm text-rose-700">No se pudieron cargar las sesiones: {sesiones.error.message}</p>
          : !sesiones.data ? <p className="font-body text-sm text-muted-foreground">Cargando sesiones…</p>
            : hechas ? <ResumenGeneral perfilId={perfil.id} sesiones={sesiones.data} />
              : <p className="rounded-2xl border border-border p-5 font-body text-sm text-muted-foreground">Aún no ha tenido ninguna sesión.</p>}
      </div>
      <Movimientos movimientos={movimientos} avisos={avisos} cargando={cargando} error={error} />
    </div>
  );
};

/** Al abrir a una persona: las notas de la psicóloga, el resumen de todas sus sesiones y, con fechas, todo lo que ha hecho. */
const DetalleCliente = ({ id }: { id: string }) => {
  const { data, error } = usePerfil(id);
  if (error) return <p className="font-body text-sm text-rose-700">No se pudo cargar: {error.message}</p>;
  return data ? <Contenido perfil={data} /> : <p className="font-body text-sm text-muted-foreground">Cargando…</p>;
};

export default DetalleCliente;
