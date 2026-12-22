import Dibujo from "@/components/Dibujo";
import { Etiqueta, Frase, Rotulador, Seccion, Titular, VerMas } from "@/components/Seccion";

const steps = [
  {
    number: "01",
    title: "Perfil profundo",
    description:
      "Completa tu perfil y agenda una entrevista personal con uno de nuestros especialistas. Conocemos tus valores, estilo de vida y lo que realmente buscas.",
    papel: "afin-postit-palido [rotate:-2.5deg]",
  },
  {
    number: "02",
    title: "Entrevista personal",
    description:
      "Nuestro equipo de especialistas te entrevista cara a cara para entender quién eres más allá de lo superficial. Nada de algoritmos, solo personas entendiendo a personas.",
    papel: "afin-postit-naranja [rotate:1.5deg]",
  },
  {
    number: "03",
    title: "Conexiones auténticas",
    description:
      "Nuestros especialistas seleccionan personalmente perfiles compatibles contigo. Cada presentación viene acompañada de un análisis humano de afinidad.",
    papel: "afin-postit-blanco [rotate:-1deg] md:[rotate:3deg]",
  },
];

const HowItWorks = () => (
  <Seccion id="como-funciona" tono="azul">
    <Etiqueta>El proceso</Etiqueta>
    <Titular>Cómo <Rotulador forma="subrayado">funciona</Rotulador></Titular>
    <Frase>Nada de algoritmos, solo personas entendiendo a personas.</Frase>
    <Dibujo nombre="hablando" className="mx-auto mt-6 h-16 md:h-20" />
    <ol className="mx-auto mt-8 grid max-w-xs gap-9 md:max-w-none md:grid-cols-3 md:items-start md:gap-8">
      {steps.map((step) => (
        <li key={step.number} className={`afin-papel ${step.papel} flex min-h-56 flex-col items-center px-6 pb-6 pt-10 [--doblez:1.4rem]`}>
          <span className="font-display text-6xl leading-none">{step.number}</span>
          <h3 className="afin-mano mt-3 text-4xl leading-none">{step.title}</h3>
          <VerMas className="mt-2"><p>{step.description}</p></VerMas>
        </li>
      ))}
    </ol>
    <VerMas etiqueta="Ver el vídeo" className="mt-8">
      <video controls playsInline preload="none" poster="/videos/como-funciona.jpg" aria-label="Vídeo: cómo funciona Afín" className="aspect-video w-full bg-brand-navy">
        <source src="/videos/como-funciona.mp4" type="video/mp4" />
      </video>
    </VerMas>
  </Seccion>
);

export default HowItWorks;
