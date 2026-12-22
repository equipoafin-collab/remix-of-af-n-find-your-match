import { Link } from "react-router-dom";
import AfinLogo from "@/components/AfinLogo";
import { useNoIndexar } from "@/hooks/useNoIndexar";

const ENLACES = [
  { a: "/quiz", titulo: "Test DISC", texto: "El test de 9 preguntas, tal como lo ve cualquier persona." },
  { a: "/encuesta-demo", titulo: "Demo de la encuesta", texto: "La semana entera de «Ellas contra ellos» en cuatro pasos, con votos simulados." },
  { a: "/quiz-demo", titulo: "Demo del quiz", texto: "El quiz en directo jugado por una sola persona, con equipos simulados." },
  { a: "/mi-perfil", titulo: "Mi perfil", texto: "La página personal; se entra con un enlace enviado al correo." },
  { a: "/quienes-somos", titulo: "Quiénes somos", texto: "La historia de Afín y de sus fundadoras." },
  { a: "/admin", titulo: "Panel de administración", texto: "Solo para el equipo: pide correo y contraseña." },
];

/** Índice de las demos y páginas para enseñar Afín. No está enlazado desde la web ni se indexa. */
const Demo = () => {
  useNoIndexar("Demo · Afín");
  return (
    <main className="afin-home min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-5 py-5">
        <span className="text-3xl"><AfinLogo /></span>
        <span className="rounded-full border border-primary px-4 py-1.5 font-body text-sm uppercase tracking-[0.2em] text-gold-texto">Demo</span>
      </header>
      <div className="mx-auto max-w-2xl space-y-6 px-5 pb-16 pt-2">
        <h1 className="font-display text-4xl leading-tight sm:text-5xl">Para enseñar Afín</h1>
        <ul className="space-y-3">
          {ENLACES.map((e) => (
            <li key={e.a}>
              <Link to={e.a} className="block rounded-2xl border border-border bg-card px-6 py-5 transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="block font-display text-xl text-foreground">{e.titulo}</span>
                <span className="mt-1 block font-body text-sm leading-relaxed text-muted-foreground">{e.texto}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
};

export default Demo;
