import { useEffect, useRef, useState, type ReactNode } from "react";
import { RESERVA_DESCUBRIMIENTO } from "@/lib/enlaces";

/** Los nueve sorbos de la historia. `lectura`: el paso entero va en letra de lectura; `fantasma`: el titular se va y vuelve. */
const PASOS: { titular: string; resto: string[]; lectura?: boolean; fantasma?: boolean }[] = [
  { titular: "Todo empezó con un café…", resto: ["y muchas conversaciones sobre citas."] },
  { titular: "Yo soy Verónica.", resto: ["Trabajo en Recursos Humanos. Me paso el día buscando a la persona que encaja en cada equipo."] },
  { titular: "Y yo, Teresa.", resto: ["Soy psicóloga, especializada en terapia de pareja. Me paso el día ayudando a dos personas a entenderse."] },
  {
    titular: "En el café siempre acabábamos hablando de lo mismo.",
    resto: ["De citas que parecían un interrogatorio. De explicar una y otra vez quién eres y qué buscas.", "¿A ti también te suena?"],
    lectura: true,
  },
  { titular: "«Creo que acabo de pasar un cuestionario.»", resto: ["Muchas citas se estaban convirtiendo en pequeñas entrevistas."] },
  {
    titular: "¿Y los que un día desaparecen?",
    resto: ["Sin un adiós. Sin un «mira, no».", "Ahora lo llaman ghosting. Nosotras, mala educación."],
    fantasma: true,
  },
  { titular: "¿Por qué ese filtro no se hace antes de la cita?", resto: ["¿Y si ese proceso lo hacemos nosotras primero?"] },
  {
    titular: "Deja ya de perder el tiempo. Y la ilusión.",
    resto: ["Déjanos tus datos, te conocemos y te buscamos a la persona que encaja contigo. Así de fácil."],
  },
  {
    titular: "¿Te tomas un café con nosotras y nos cuentas tu experiencia buscando pareja?",
    resto: ["20 minutos. Gratis. Sin compromiso."],
  },
];
const ULTIMO = PASOS.length - 1;

const boton = "afin-postit afin-postit-naranja afin-postit-3 inline-flex min-h-20 min-w-56 items-center justify-center px-8 pb-3 pt-5 text-3xl";

/**
 * La historia de Afín, sorbo a sorbo: una taza vista desde arriba que se va vaciando. Todos los pasos ocupan la misma
 * celda, así que la altura del texto no cambia y la página no salta.
 */
const TazaCafe = () => {
  const [paso, setPaso] = useState(0);
  const accion = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const enfocar = useRef(false);

  // El botón pasa a ser un enlace en el último paso (y al revés): el foco del teclado sigue en él.
  useEffect(() => {
    if (enfocar.current) accion.current?.focus();
    enfocar.current = false;
  }, [paso]);

  const sorbo = () => setPaso((p) => Math.min(p + 1, ULTIMO));
  const conFoco = (hacer: () => void) => () => { enfocar.current = true; hacer(); };
  const vacia = paso === ULTIMO;

  let texto: ReactNode = null;
  texto = PASOS.map((p, i) => {
    const activo = i === paso;
    return (
      <div
        key={p.titular}
        aria-hidden={!activo}
        className={`col-start-1 row-start-1 self-center transition-[opacity,visibility] duration-500 motion-reduce:transition-none ${activo ? "visible opacity-100" : "invisible opacity-0"}`}
      >
        <p
          className={`${p.lectura ? "font-body text-xl leading-snug md:text-3xl" : "afin-rotulo !text-[2rem] md:!text-[clamp(2.25rem,5.2vw,3.5rem)]"} ${p.fantasma && activo ? "afin-fantasma" : ""}`}
        >
          {p.titular}
        </p>
        {p.resto.map((t) => (
          <p key={t} className="mt-3 font-body text-base leading-relaxed text-muted-foreground md:mt-4 md:text-xl">{t}</p>
        ))}
      </div>
    );
  });

  return (
    <div className="grid items-center gap-4 md:grid-cols-2 md:gap-12">
      <h1 className="sr-only">Quiénes somos</h1>
      <button
        type="button"
        onClick={sorbo}
        aria-label={vacia ? "Taza vacía: Verónica & Teresa" : "Taza de café: dar un sorbo"}
        aria-disabled={vacia}
        className={`mx-auto block w-full max-w-[190px] rounded-full outline-none focus-visible:outline-dotted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[hsl(var(--brand-papel))] md:max-w-sm ${vacia ? "cursor-default" : "cursor-pointer"}`}
      >
        <svg viewBox="0 0 310 310" aria-hidden="true" focusable="false" className="block h-auto w-full">
          {/* Plato */}
          <circle cx="155" cy="155" r="150" fill="#F8FAFC" />
          <circle cx="155" cy="155" r="121" fill="none" stroke="#DDE3EC" strokeWidth="2" />
          {/* Sombra de la taza sobre el plato */}
          <circle cx="159" cy="162" r="102" fill="#0E1424" opacity="0.14" />
          {/* Asa */}
          <rect x="236" y="131" width="62" height="48" rx="24" fill="#FFFFFF" stroke="#D5DBE5" strokeWidth="2" />
          <rect x="254" y="145" width="30" height="20" rx="10" fill="#F8FAFC" stroke="#D5DBE5" strokeWidth="2" />
          {/* Taza */}
          <circle cx="155" cy="155" r="100" fill="#FFFFFF" stroke="#D5DBE5" strokeWidth="2" />
          <circle cx="155" cy="155" r="87" fill="#EDF0F5" />
          {/* El fondo: aparece cuando ya no queda café */}
          <text
            textAnchor="middle" fill="#0E1424" fontSize="36"
            style={{ fontFamily: "var(--font-mano)" }}
            className={`transition-opacity duration-700 motion-reduce:transition-none ${vacia ? "opacity-100 delay-500 motion-reduce:delay-0" : "opacity-0"}`}
          >
            <tspan x="155" y="150">Verónica</tspan>
            <tspan x="155" y="186">&amp; Teresa</tspan>
          </text>
          {/* Café con su anillo de crema: se hace más pequeño con cada sorbo */}
          <circle
            data-testid="cafe" data-paso={paso + 1}
            cx="155" cy="155" r="82" fill="#5A3218" stroke="#B9824F" strokeWidth="7"
            className="transition-transform duration-1000 ease-in-out motion-reduce:transition-none"
            style={{ transform: `scale(${1 - paso / ULTIMO})`, transformBox: "fill-box", transformOrigin: "center" }}
          />
        </svg>
      </button>

      <div className="text-center md:text-left">
        <div aria-live="polite" className="grid">{texto}</div>
        <div className="mt-4 flex flex-col items-center gap-2 md:mt-8 md:items-start">
          {vacia ? (
            <a ref={accion} href={RESERVA_DESCUBRIMIENTO} target="_blank" rel="noopener noreferrer" className={boton}>
              Sí, me apetece
            </a>
          ) : (
            <button ref={accion} type="button" onClick={conFoco(sorbo)} className={boton}>
              {paso === ULTIMO - 1 ? "Último sorbo" : "Dar un sorbo"}
            </button>
          )}
          <button
            type="button"
            onClick={conFoco(() => setPaso(0))}
            tabIndex={vacia ? 0 : -1}
            aria-hidden={!vacia}
            className={`min-h-11 px-2 font-body text-sm text-muted-foreground underline decoration-dotted underline-offset-4 ${vacia ? "visible" : "invisible"}`}
          >
            Volver a empezar
          </button>
        </div>
      </div>
    </div>
  );
};

export default TazaCafe;
