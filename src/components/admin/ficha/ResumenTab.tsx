import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { KeyRound } from "lucide-react";
import type { Perfil } from "@/types/admin";
import { PREGUNTAS_CLAVE } from "@/lib/preguntasClave";
import { Field, Section } from "./Campos";
import CitasFicha from "./CitasFicha";
import EncajaCon from "./EncajaCon";
import EvolucionCliente from "./EvolucionCliente";
import Innegociables from "./Innegociables";
import NotasTab from "./NotasTab";
import PagosCliente from "./PagosCliente";
import PdfDiscFicha from "./PdfDiscFicha";
import SesionesTab from "./SesionesTab";
import VideoPresentacion from "./VideoPresentacion";

/** Toda la ficha en una página: lo innegociable, con quién encaja, DISC, sesiones con sus notas, grabación y bloc de notas. */
const ResumenTab = ({ perfil: p }: { perfil: Perfil }) => {
  // ?tab=sesiones, notas o grabacion (enlaces de otras pantallas) abren la ficha en ese bloque.
  const bloque = useSearchParams()[0].get("tab");
  useEffect(() => {
    const ir = () => document.getElementById(`ficha-${bloque}`)?.scrollIntoView({ block: "start" });
    ir();
    // Otra vez cuando los bloques de encima ya han cargado y han empujado este hacia abajo.
    const t = setTimeout(ir, 700);
    return () => clearTimeout(t);
  }, [bloque]);

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <Innegociables perfil={p} />
        <EncajaCon perfil={p} />
      </div>
      <div id="ficha-citas" className="scroll-mt-4"><CitasFicha perfil={p} /></div>
      <PdfDiscFicha perfil={p} />
      <Section title="Preguntas clave" icon={KeyRound}>
        {PREGUNTAS_CLAVE.map((q) => <Field key={q.clave} label={q.etiqueta} value={q.respuesta(p)} />)}
        <Field label="Tabaco" value={p.tabaco} />
        <Field label="Alcohol" value={p.alcohol} />
        <Field label="Mascotas" value={p.mascotas} />
      </Section>
      <div id="ficha-sesiones" className="scroll-mt-4"><SesionesTab perfil={p} /></div>
      <div id="ficha-grabacion" className="scroll-mt-4"><VideoPresentacion perfil={p} /></div>
      <div id="ficha-notas" className="scroll-mt-4"><NotasTab perfil={p} /></div>
      <PagosCliente perfil={p} />
      <EvolucionCliente perfil={p} />
    </div>
  );
};

export default ResumenTab;
