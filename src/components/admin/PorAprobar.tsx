import ParejaCompatible from "@/components/admin/ParejaCompatible";
import type { SugerenciaConCliente } from "@/hooks/admin/useSugerencias";

/** Las parejas que se sugieren y la psicóloga aún no ha aprobado. */
const PorAprobar = ({ sugerencias }: { sugerencias: SugerenciaConCliente[] }) => (
  <ul className="grid xl:grid-cols-2 gap-5">
    {sugerencias.map((s) => <li key={s.id}><ParejaCompatible s={s} /></li>)}
  </ul>
);

export default PorAprobar;
