import Dibujo from "@/components/Dibujo";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { ArrowRight, Check, HeartHandshake, MessagesSquare, Repeat, Shuffle, X, type LucideIcon } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TiltCard from "@/components/motion/TiltCard";
import WordReveal from "@/components/motion/WordReveal";

// Aparición suave al bajar. Con movimiento reducido, MotionConfig (App.tsx) quita los desplazamientos.
const aparecer = (retraso = 0) => ({
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.6, delay: retraso, ease: [0.16, 1, 0.3, 1] as const },
});

const rotulo = "font-body text-sm uppercase tracking-[0.2em] text-gold";
const titulo = "font-display text-3xl leading-tight md:text-5xl";
const tarjeta = "rounded-3xl border border-border/60 bg-card";

const Escena = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <section className={`px-6 py-16 md:py-24 ${className}`}>
    <div className="mx-auto max-w-5xl">{children}</div>
  </section>
);

const CANSANCIOS: { icono: LucideIcon; texto: string }[] = [
  { icono: Shuffle, texto: "Personas que no buscaban lo mismo." },
  { icono: MessagesSquare, texto: "Conversaciones que parecían más un interrogatorio que una cita." },
  { icono: Repeat, texto: "Explicar una y otra vez quién eres y qué buscas." },
];

const FUNDADORAS = [
  {
    nombre: "Verónica",
    texto: "Trabaja en Recursos Humanos, acostumbrada a analizar perfiles, escuchar historias y entender qué hay detrás de lo que una persona cuenta.",
  },
  {
    nombre: "Teresa",
    texto: "Es psicóloga. Ayuda a entender cómo funcionan las relaciones y qué hace que dos personas encajen de verdad.",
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

const QuienesSomos = () => (
  <main className="afin-home min-h-screen bg-background text-foreground">
    <Navbar />

    {/* a) Portada */}
    <section className="afin-home-inverse relative overflow-hidden px-6 pb-20 pt-36 md:pb-28 md:pt-48">
      <div className="absolute inset-0 bg-primary" />
      <motion.div
        aria-hidden="true"
        className="afin-aurora pointer-events-none absolute -inset-1/4 opacity-80"
        animate={{ x: [0, 50, -25, 0], y: [0, -30, 20, 0] }}
        transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div {...aparecer()} className="relative z-10 mx-auto max-w-3xl text-center">
        <Dibujo nombre="tazas" className="mx-auto mb-6 h-20 text-brand-cream md:h-24" />
        <h1 className="font-display text-5xl leading-[1.05] md:text-7xl">
          Todo empezó con un café…
          <em className="mt-3 block text-3xl font-normal italic text-gold md:text-4xl">y muchas conversaciones sobre citas.</em>
        </h1>
        <p className="mx-auto mt-8 max-w-xl font-body text-lg leading-relaxed text-primary-foreground/80 md:text-xl">
          Somos Verónica y Teresa. Creamos Afín porque estábamos cansadas de las citas frías de las apps.
        </p>
      </motion.div>
    </section>

    {/* b) Lo que nos cansaba */}
    <Escena>
      <motion.div {...aparecer()} className="mb-10 max-w-2xl md:mb-14">
        <p className={`${rotulo} mb-3`}>Nuestra historia</p>
        <WordReveal text="Lo que nos cansaba de las citas" className={titulo} />
        <p className="mt-4 font-body text-lg leading-relaxed text-muted-foreground">
          Compañeras de trabajo, en el café siempre acabábamos hablando de lo mismo. Quizá a ti también te suene.
        </p>
      </motion.div>
      <ul className="grid gap-5 md:grid-cols-3">
        {CANSANCIOS.map(({ icono: Icono, texto }, i) => (
          <motion.li key={texto} {...aparecer(i * 0.12)} className={`${tarjeta} p-7`}>
            <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/15">
              <Icono className="h-6 w-6 text-gold" aria-hidden="true" />
            </span>
            <p className="font-display text-xl leading-snug text-foreground md:text-2xl">{texto}</p>
          </motion.li>
        ))}
      </ul>
    </Escena>

    {/* c) Cita grande */}
    <Escena className="bg-card">
      <motion.figure {...aparecer()} className="mx-auto max-w-3xl text-center">
        <p className="mb-8 font-body text-lg leading-relaxed text-muted-foreground">
          Muchas citas se estaban convirtiendo en pequeñas entrevistas.
        </p>
        <blockquote className="font-display text-4xl italic leading-tight text-foreground md:text-6xl">
          <span aria-hidden="true" className="text-gold">«</span>Creo que acabo de pasar un cuestionario.<span aria-hidden="true" className="text-gold">»</span>
        </blockquote>
      </motion.figure>
    </Escena>

    {/* d) Quién hay detrás */}
    <Escena>
      <motion.div {...aparecer()} className="mb-10 max-w-2xl md:mb-14">
        <p className={`${rotulo} mb-3`}>Quién hay detrás</p>
        <WordReveal text="Quizá también influía nuestro trabajo" className={titulo} />
      </motion.div>
      <div className="grid gap-6 md:grid-cols-2">
        {FUNDADORAS.map((f, i) => (
          <TiltCard key={f.nombre} delay={i * 0.15} className={`${tarjeta} p-8 md:p-10`}>
            <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-gold/15" aria-hidden="true">
              <span className="font-display text-4xl text-gold">{f.nombre[0]}</span>
            </div>
            <h3 className="mb-3 font-display text-3xl md:text-4xl">{f.nombre}</h3>
            <p className="font-body text-lg leading-relaxed text-muted-foreground">{f.texto}</p>
          </TiltCard>
        ))}
      </div>

      {/* Equipo */}
      <motion.div {...aparecer()} className={`${tarjeta} mt-6 flex flex-col gap-6 p-8 md:flex-row md:items-center md:gap-10 md:p-10`}>
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gold/15">
          <HeartHandshake className="h-8 w-8 text-gold" aria-hidden="true" />
        </span>
        <div>
          <h3 className="mb-3 font-display text-2xl md:text-3xl">Un equipo de psicólogos detrás</h3>
          <p className="font-body text-lg leading-relaxed text-muted-foreground">
            No estamos solas. Detrás de Afín hay un equipo de psicólogos que nos ayuda a escuchar, entender y conectar a las personas con criterio y con cuidado.
          </p>
        </div>
      </motion.div>

      <motion.p {...aparecer()} className="mx-auto mt-14 max-w-2xl text-center font-display text-2xl italic leading-snug text-foreground md:mt-20 md:text-4xl">
        «¿Por qué ese filtro no se hace antes de la cita?»
      </motion.p>
    </Escena>

    {/* e) La idea */}
    <Escena className="bg-card">
      <motion.div {...aparecer()} className="mb-10 max-w-2xl md:mb-14">
        <p className={`${rotulo} mb-3`}>La idea</p>
        <WordReveal text="¿Y si ese proceso lo hacemos nosotras primero?" className={titulo} />
      </motion.div>
      <div className="grid gap-6 md:grid-cols-2">
        <motion.div {...aparecer()} className="rounded-3xl border border-border/60 bg-background p-8">
          <h3 className="mb-6 font-display text-2xl text-muted-foreground">Lo que no queríamos</h3>
          <ul className="space-y-4">
            {NO_QUERIAMOS.map((t) => (
              <li key={t} className="flex gap-3 font-body text-lg leading-snug text-muted-foreground">
                <X className="mt-1 h-5 w-5 shrink-0 text-muted-foreground/70" aria-hidden="true" /> {t}
              </li>
            ))}
          </ul>
        </motion.div>
        <motion.div {...aparecer(0.12)} className="rounded-3xl border border-gold/50 bg-background p-8">
          <h3 className="mb-6 font-display text-2xl">Lo que queríamos</h3>
          <ul className="space-y-4">
            {QUERIAMOS.map((t) => (
              <li key={t} className="flex gap-3 font-body text-lg leading-snug text-foreground">
                <Check className="mt-1 h-5 w-5 shrink-0 text-gold" aria-hidden="true" /> {t}
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </Escena>

    {/* f) Frase destacada */}
    <Escena>
      <motion.p {...aparecer()} className="mx-auto max-w-4xl text-center font-display text-4xl leading-tight text-foreground md:text-6xl">
        En otras apps miras a gente.
        <span className="mt-2 block italic text-gold">En Afín descubres cómo piensa.</span>
      </motion.p>
    </Escena>

    {/* g) Cierre */}
    <section className="afin-home-inverse bg-primary px-6 py-16 md:py-24">
      <motion.div {...aparecer()} className="mx-auto max-w-2xl text-center">
        <h2 className="font-display text-3xl leading-tight md:text-4xl">Conocer a alguien especial no debería sentirse como pasar un examen</h2>
        <p className="mx-auto mt-5 max-w-xl font-body text-lg leading-relaxed text-primary-foreground/80">
          Queremos que llegues a una cita sabiendo que ya hay algo en común. Y que solo tengas que disfrutar del momento.
        </p>
        <Link to="/quiz" className="afin-postit afin-postit-3 mt-9 inline-flex items-center gap-2 rounded-full bg-gold px-9 py-4 font-body text-base font-medium text-accent-foreground shadow-lg">
          Descubre tu estilo <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <p className="mt-10 font-display text-xl italic text-gold">Verónica &amp; Teresa</p>
      </motion.div>
    </section>

    <Footer />
  </main>
);

export default QuienesSomos;
