import { Etiqueta, Frase, Rotulador, Seccion, Titular, VerMas } from "@/components/Seccion";

const features = [
  {
    title: "Entrevistas personales",
    description: "Nuestros especialistas te conocen en persona para entender quién eres de verdad.",
    papel: "afin-postit-blanco [rotate:-2deg]",
  },
  {
    title: "Sin superficialidad",
    description: "Priorizamos la compatibilidad profunda sobre la apariencia. Las fotos son secundarias.",
    papel: "afin-postit-azul [rotate:2.5deg]",
  },
  {
    title: "Verificación rigurosa",
    description: "Cada perfil es verificado manualmente. Cero bots, cero perfiles falsos.",
    papel: "afin-postit-palido [rotate:1.5deg]",
  },
  {
    title: "Calidad sobre cantidad",
    description: "Buscamos calidad sobre cantidad. Tu match llegará cuando consideremos que hay un perfil que encaja contigo.",
    papel: "afin-postit-blanco [rotate:-3deg]",
  },
];

const Differentiators = () => (
  <Seccion id="diferencia" tono="naranja">
    <Etiqueta>Nuestra diferencia</Etiqueta>
    <Titular>No es una <Rotulador>app de citas</Rotulador></Titular>
    <Frase>Personas entendiendo a personas.</Frase>
    <ul className="mx-auto mt-10 grid max-w-sm grid-cols-2 items-start gap-6 md:max-w-none md:grid-cols-4 md:gap-8">
      {features.map((feature) => (
        <li key={feature.title} className={`afin-papel ${feature.papel} flex min-h-40 flex-col items-center justify-center px-3 pb-4 pt-8 md:min-h-52`}>
          <h3 className="afin-mano text-[1.55rem] leading-none md:text-4xl">{feature.title}</h3>
          <VerMas className="mt-1 [&>div]:text-sm"><p>{feature.description}</p></VerMas>
        </li>
      ))}
    </ul>
  </Seccion>
);

export default Differentiators;
