import { Link } from "react-router-dom";
import TazaCafe from "@/components/TazaCafe";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Etiqueta, Frase, Rotulador, Seccion, Titular, VerMas } from "@/components/Seccion";

const FUNDADORAS = [
  {
    nombre: "Verónica",
    oficio: "Recursos Humanos",
    texto: "Trabaja en Recursos Humanos, acostumbrada a analizar perfiles, escuchar historias y entender qué hay detrás de lo que una persona cuenta.",
    papel: "afin-postit-azul [rotate:-2deg]",
  },
  {
    nombre: "Teresa",
    oficio: "Psicóloga especializada en terapia de pareja",
    texto: "Es psicóloga. Ayuda a entender cómo funcionan las relaciones y qué hace que dos personas encajen de verdad.",
    papel: "afin-postit-naranja [rotate:2.5deg]",
  },
];

const NO_QUERIAMOS = [
  "La exposición pública de los programas de televisión.",
  "Citas que parecen una entrevista.",
  "Que tengas que explicar cada vez quién eres.",
];

const QUERIAMOS = [
  "Que alguien te ayude a encontrar personas compatibles.",
  "Hacerlo de una forma íntima y natural.",
  "Hablar nosotras antes con cada persona: su historia, sus valores y qué busca.",
  "Un pequeño informe antes de quedar, para que la conversación empiece sola.",
];

const nota = "afin-papel flex flex-col items-center px-6 pb-7 pt-10 [--doblez:1.4rem]";

const QuienesSomos = () => (
  <main className="afin-home min-h-screen bg-background text-foreground">
    <Navbar />

    {/* a) Portada: la taza de café que cuenta la historia, sorbo a sorbo */}
    <Seccion tono="noche" className="!pb-6 !pt-20 md:!pb-20 md:!pt-[6.5rem]">
      <TazaCafe />
    </Seccion>

    {/* d) Quién hay detrás */}
    <Seccion tono="blanco">
      <Etiqueta>Quién hay detrás</Etiqueta>
      <Titular>Quizá también influía nuestro <Rotulador forma="subrayado">trabajo</Rotulador></Titular>
      <Frase>«¿Por qué ese filtro no se hace antes de la cita?»</Frase>
      <div className="mx-auto mt-10 grid max-w-xs items-start gap-9 md:max-w-3xl md:grid-cols-2 md:gap-12">
        {FUNDADORAS.map((f) => (
          <div key={f.nombre} className={`${nota} ${f.papel} min-h-56`}>
            <h3 className="afin-mano text-6xl leading-none">{f.nombre}</h3>
            <p className="mt-2 font-body text-lg">{f.oficio}</p>
            <VerMas className="mt-1"><p>{f.texto}</p></VerMas>
          </div>
        ))}
      </div>
      <div className={`${nota} afin-postit-palido mx-auto mt-10 max-w-xs [rotate:1deg] md:max-w-md`}>
        <h3 className="afin-mano text-4xl leading-none">Un equipo de psicólogos detrás</h3>
        <VerMas className="mt-1">
          <p>No estamos solas. Detrás de Afín hay un equipo de psicólogos que nos ayuda a escuchar, entender y conectar a las personas con criterio y con cuidado.</p>
        </VerMas>
      </div>
    </Seccion>

    {/* e) La idea */}
    <Seccion tono="amarillo">
      <Etiqueta>La idea</Etiqueta>
      <Titular>¿Y si ese proceso lo hacemos <Rotulador>nosotras</Rotulador> primero?</Titular>
      <div className="mx-auto mt-10 grid max-w-xs items-start gap-9 text-left md:max-w-3xl md:grid-cols-2 md:gap-12">
        <div className={`${nota} afin-postit-blanco !items-stretch [rotate:-2deg]`}>
          <h3 className="afin-mano text-center text-4xl leading-none">Lo que no queríamos</h3>
          <ul className="mt-4 list-disc space-y-2 pl-5 font-body text-base leading-snug">
            {NO_QUERIAMOS.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
        <div className={`${nota} afin-postit-azul !items-stretch [rotate:2deg]`}>
          <h3 className="afin-mano text-center text-4xl leading-none">Lo que queríamos</h3>
          <ul className="mt-4 list-disc space-y-2 pl-5 font-body text-base leading-snug">
            {QUERIAMOS.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
      </div>
    </Seccion>

    {/* f) Frase destacada */}
    <Seccion tono="azul">
      <Titular>En Afín descubres cómo <Rotulador>piensa.</Rotulador></Titular>
      <Frase>En otras apps miras a gente.</Frase>
    </Seccion>

    {/* g) Cierre */}
    <Seccion tono="naranja">
      <Titular>Conocer a alguien no debería ser un <Rotulador>examen</Rotulador></Titular>
      <Frase>Queremos que llegues a una cita sabiendo que ya hay algo en común.</Frase>
      <Link to="/quiz" className="afin-postit afin-postit-blanco afin-postit-3 mt-9 inline-flex min-h-20 items-center justify-center px-8 pb-3 pt-5 text-3xl">
        Descubre tu estilo
      </Link>
      <div>
        <VerMas className="mt-4">
          <p>Conocer a alguien especial no debería sentirse como pasar un examen.</p>
          <p>Queremos que llegues a una cita sabiendo que ya hay algo en común. Y que solo tengas que disfrutar del momento.</p>
        </VerMas>
      </div>
      <p className="afin-mano mt-8 text-4xl">Verónica &amp; Teresa</p>
    </Seccion>

    <Footer />
  </main>
);

export default QuienesSomos;
