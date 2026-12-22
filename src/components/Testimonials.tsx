import { Etiqueta, Rotulador, Seccion, Titular } from "@/components/Seccion";

const testimonials = [
  {
    quote: "Estaba cansada de las apps de citas y quería que alguien entendiera realmente quién soy. Necesitaba que expertos en compatibilidad de parejas me conocieran de manera personal, para poder ir a mis citas con más confianza y seguridad.",
    name: "Lucía M.",
    detail: "Madrid",
  },
  {
    quote: "La entrevista personal fue reveladora. Los especialistas de Afín me conectaron con alguien que complementa mi vida perfectamente.",
    name: "Carlos R.",
    detail: "Barcelona",
  },
  {
    quote: "Después de años en apps superficiales, Afín me devolvió la esperanza. Hablar con un especialista que te entiende cambia todo.",
    name: "Marta S.",
    detail: "Valencia",
  },
];

/** Cada testimonio, en su post-it: azul clarito, naranja suave y amarillo pálido, algo girados, como pegados en una pared. */
const PAPELES = ["afin-postit-azul [rotate:-2deg]", "afin-postit-naranja [rotate:1.5deg] md:mt-8", "afin-postit-palido [rotate:-1deg] md:[rotate:2.5deg]"];

const Testimonials = () => (
  <Seccion id="testimonios" tono="blanco">
    <Etiqueta>Historias reales</Etiqueta>
    <Titular>Conexiones que <Rotulador forma="subrayado">perduran</Rotulador></Titular>
    <div className="mx-auto mt-12 grid max-w-sm gap-10 px-2 text-left md:max-w-none md:grid-cols-3 md:gap-8">
      {testimonials.map((testimonial, index) => (
        <blockquote key={testimonial.name} className={`afin-papel ${PAPELES[index % PAPELES.length]} flex min-h-72 flex-col px-6 pb-7 pt-10 [--doblez:1.6rem] md:min-h-80`}>
          <p className="font-body text-base leading-relaxed">"{testimonial.quote}"</p>
          <footer className="mt-auto pt-5">
            <div className="afin-mano text-4xl leading-none">{testimonial.name}</div>
            <div className="font-body text-sm">{testimonial.detail}</div>
          </footer>
        </blockquote>
      ))}
    </div>
  </Seccion>
);

export default Testimonials;
