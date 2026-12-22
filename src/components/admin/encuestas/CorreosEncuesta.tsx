import { useState } from "react";
import { Mail, Zap } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useActivarCorreosEncuesta, useCorreosEncuesta, useGuardarPista, useResultadoEncuesta } from "@/hooks/admin/useEncuestas";
import { toast } from "@/hooks/use-toast";
import { correoLunes, correoMiReto, correoPista, correoResultado, DIAS_RESULTADO_JUEGO, ENTREGA_CONFIGURADA, type Correo, type ResultadoEncuesta } from "@/lib/correosEncuesta";
import { estadoEncuesta, mensajeEncuesta, type EncuestaAdmin } from "@/lib/encuesta";

const botonClaro = "px-4 py-2 rounded-full text-sm font-body font-medium border border-border text-muted-foreground hover:text-foreground disabled:opacity-50";
const botonOscuro = "px-4 py-2 rounded-full text-sm font-body font-medium bg-foreground text-background disabled:opacity-50";

/** Interruptor general de los correos de la encuesta: apagado, y bloqueado mientras no haya un dominio de envío. */
export const InterruptorCorreos = () => {
  const { data } = useCorreosEncuesta();
  const activar = useActivarCorreosEncuesta();
  const activos = data?.activos ?? false;
  const resultados = data?.resultados_activos ?? false;
  const esperando = data?.esperando_resultado ?? 0;
  const personas = (n: number) => `${n} ${n === 1 ? "persona" : "personas"}`;

  return (
    <>
    <section className="border border-border rounded-2xl bg-card p-5 space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-foreground flex items-center gap-2"><Zap className="w-4 h-4 text-gold" /> Resultado de «Lee la mente» por correo</h2>
          <p className="font-body text-sm text-muted-foreground mt-1">
            Al cerrar cada pregunta, un solo correo a cada persona que jugó (con o sin test): su respuesta, su predicción, si acertó y los
            porcentajes de ellas y de ellos. Sin publicidad y con enlace para dejar de recibirlos.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-body text-sm text-muted-foreground" id="estado-resultados">{resultados ? "Activado" : "Apagado"}</span>
          <Switch
            aria-label="Enviar el resultado de Lee la mente por correo"
            aria-describedby="estado-resultados"
            checked={resultados}
            disabled={!ENTREGA_CONFIGURADA || activar.isPending}
            onCheckedChange={(valor) => activar.mutate({ resultadosJuego: valor }, { onError: () => toast({ title: "No se ha podido cambiar", variant: "destructive" }) })}
          />
        </div>
      </div>
      <p role="status" className="font-body text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
        {!ENTREGA_CONFIGURADA ? (
          <>
            <strong>Apagado: no se envía ningún resultado.</strong> Falta conectar un dominio de correo propio de Afín (en Lovable: Más → Correos)
            y, después, pedir que se active el envío. {data ? <strong>{personas(esperando)} {esperando === 1 ? "está esperando" : "están esperando"} su resultado.</strong> : null}{" "}
            El formulario del juego no promete ningún correo mientras esté apagado. Una pregunta que lleve más de {DIAS_RESULTADO_JUEGO} días cerrada ya no se enviará.
          </>
        ) : (
          <>{data ? `${personas(esperando)} ${esperando === 1 ? "está esperando" : "están esperando"} su resultado.` : ""} {resultados ? "Lo recibirán al cierre de su pregunta." : "Enciende el interruptor para que lo reciban."}</>
        )}
      </p>
    </section>
    <section className="border border-border rounded-2xl bg-card p-5 space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-foreground flex items-center gap-2"><Mail className="w-4 h-4 text-gold" /> Correos de la encuesta</h2>
          <p className="font-body text-sm text-muted-foreground mt-1">
            Aviso del lunes, pista del miércoles y resultado del domingo. Solo para quien aceptó el permiso de correos y verificó su correo
            {data ? ` (ahora mismo, ${data.destinatarios} ${data.destinatarios === 1 ? "persona" : "personas"})` : ""}, con baja en un clic y sin repetir ninguno.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-body text-sm text-muted-foreground" id="estado-correos">{activos ? "Activados" : "Desactivados"}</span>
          <Switch
            aria-label="Enviar los correos de la encuesta"
            aria-describedby="estado-correos"
            checked={activos}
            disabled={!ENTREGA_CONFIGURADA || activar.isPending}
            onCheckedChange={(valor) => activar.mutate(valor, { onError: () => toast({ title: "No se ha podido cambiar", variant: "destructive" }) })}
          />
        </div>
      </div>
      {!ENTREGA_CONFIGURADA && (
        <p className="font-body text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          No se envía ningún correo. Para poder encender el interruptor falta configurar un dominio de envío propio; hasta entonces puedes
          preparar las pistas y ver cómo quedará cada correo desde el sobre de cada pregunta.
        </p>
      )}
    </section>
    </>
  );
};

const EJEMPLO: ResultadoEncuesta = {
  minimo: 30,
  ganador: "chicas",
  chicas: { suficientes: true, porcentajes: [30, 60, 10], mas_votadas: [2], creen_del_otro: [20, 70, 10], aciertos_pct: 58 },
  chicos: { suficientes: true, porcentajes: [63, 25, 12], mas_votadas: [1], creen_del_otro: [15, 75, 10], aciertos_pct: 41.5 },
};

const VistaPrevia = ({ correo, aviso }: { correo: Correo; aviso?: string }) => (
  <div className="space-y-2">
    {aviso && <p className="font-body text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">{aviso}</p>}
    <p className="font-body text-sm text-muted-foreground"><span className="font-medium text-foreground">Asunto:</span> {correo.asunto}</p>
    <iframe title={`Vista previa: ${correo.asunto}`} srcDoc={correo.html} sandbox="" className="w-full h-[30rem] rounded-xl border border-border bg-[#1B2540]" />
  </div>
);

const SUGERENCIA = {
  chicas: "Ya hay suficientes votos en los dos grupos. De momento, ellas están acertando menos.",
  chicos: "Ya hay suficientes votos en los dos grupos. De momento, ellos están acertando menos.",
  igual: "Ya hay suficientes votos en los dos grupos. De momento, aciertan por igual.",
};

/** Pista del miércoles y vista previa de los tres correos de una pregunta. No envía nada. */
export const CorreosDeEncuesta = ({ encuesta, reto, onCerrar }: { encuesta: EncuestaAdmin; reto?: EncuestaAdmin[]; onCerrar: () => void }) => {
  const guardar = useGuardarPista();
  const [pista, setPista] = useState(encuesta.pista ?? "");
  const cerrada = estadoEncuesta(encuesta.abre_at, encuesta.cierra_at) === "cerrada";
  const { data: resultado } = useResultadoEncuesta(encuesta.id, cerrada);
  const datos = { nombre: "Marta", pregunta: encuesta.pregunta, opciones: encuesta.opciones, bajaToken: "00000000-0000-4000-8000-000000000000", origen: window.location.origin };
  const aprobada = !!encuesta.pista_aprobada_at && pista.trim() === encuesta.pista;
  const s = encuesta.sugerencia;

  const guardarPista = (aprobar: boolean) =>
    guardar.mutate({ encuestaId: encuesta.id, texto: pista, aprobada: aprobar }, {
      onSuccess: () => toast({ title: !pista.trim() ? "Pista borrada" : aprobar ? "Pista aprobada" : "Pista guardada como borrador" }),
      onError: (error) => toast({ title: "No se ha podido guardar la pista", description: mensajeEncuesta(error, "Inténtalo de nuevo."), variant: "destructive" }),
    });

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onCerrar()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Correos de la semana</DialogTitle>
          <DialogDescription>{encuesta.pregunta} · Vista previa con un nombre de ejemplo. Desde aquí no se envía nada.</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="lunes">
          <TabsList className="grid grid-cols-2 sm:grid-cols-4 w-full h-auto">
            <TabsTrigger value="lunes">Lunes · Aviso</TabsTrigger>
            <TabsTrigger value="pista">Miércoles · Pista</TabsTrigger>
            <TabsTrigger value="resultado">Domingo · Resultado</TabsTrigger>
            <TabsTrigger value="mio">Cierre · A quien jugó</TabsTrigger>
          </TabsList>
          <TabsContent value="lunes" className="pt-3">
            <VistaPrevia correo={correoLunes(datos)} />
          </TabsContent>
          <TabsContent value="pista" className="pt-3 space-y-4">
            <div className="space-y-2">
              <label htmlFor="texto-pista" className="font-body text-sm font-medium text-foreground">Pista del miércoles</label>
              <Textarea id="texto-pista" value={pista} maxLength={400} rows={3} onChange={(e) => setPista(e.target.value)} placeholder="Una frase que ayude a afinar la predicción, sin dar cifras." />
              <p className="font-body text-xs text-muted-foreground">
                {!s ? "La pregunta aún no ha abierto: todavía no hay votos que orienten la pista."
                  : !s.suficientes || !s.acierta_menos ? "Todavía no hay suficientes votos en los dos grupos (mínimo 30 en cada uno) para sugerir nada."
                  : SUGERENCIA[s.acierta_menos]}
                {" "}El panel no enseña porcentajes antes del cierre: no adelantes cifras en la pista.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" disabled={guardar.isPending} onClick={() => guardarPista(false)} className={botonClaro}>
                  {aprobada ? "Retirar la aprobación" : "Guardar borrador"}
                </button>
                <button type="button" disabled={guardar.isPending || !pista.trim() || aprobada} onClick={() => guardarPista(true)} className={botonOscuro}>Aprobar pista</button>
                <span className="font-body text-xs text-muted-foreground" role="status">
                  {aprobada ? `Aprobada el ${new Date(encuesta.pista_aprobada_at!).toLocaleDateString("es-ES")}` : encuesta.pista ? "Sin aprobar: no se enviaría" : "Sin pista: el miércoles no se enviaría nada"}
                </span>
              </div>
            </div>
            {pista.trim() ? <VistaPrevia correo={correoPista({ ...datos, pista: pista.trim() })} /> : <p className="font-body text-sm text-muted-foreground">Escribe la pista para ver cómo queda el correo.</p>}
          </TabsContent>
          <TabsContent value="resultado" className="pt-3">
            <VistaPrevia
              correo={correoResultado({ ...datos, resultado: cerrada ? resultado ?? null : EJEMPLO })}
              aviso={cerrada ? undefined : "Ejemplo con cifras inventadas: el resultado real no se conoce hasta el cierre del domingo a las 20:00."}
            />
          </TabsContent>
          <TabsContent value="mio" className="pt-3">
            <VistaPrevia
              correo={correoMiReto({
                ...datos, nombre: null,
                preguntas: (reto?.length ? reto : [encuesta]).map((q) => {
                  const r = q.id === encuesta.id && cerrada ? resultado ?? null : EJEMPLO;
                  return { pregunta: q.pregunta, opciones: q.opciones, resultado: r, voto: { genero: "chica", respuesta: 2, prediccion_chicos: 1, prediccion_chicas: null, acierto_chicos: r?.chicos.mas_votadas?.includes(1) ?? null } };
                }),
              })}
              aviso="Ejemplo con cifras y respuestas inventadas de una chica: cada persona recibe un solo correo por reto, con sus tres preguntas y cuántas ha acertado."
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
