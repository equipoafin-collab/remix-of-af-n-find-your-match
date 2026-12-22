import { useEffect } from "react";

/** Página de prueba: le pone título y pide a los buscadores que no la indexen mientras está abierta. */
export function useNoIndexar(titulo: string) {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    const anterior = document.title;
    document.title = titulo;
    return () => {
      meta.remove();
      document.title = anterior;
    };
  }, [titulo]);
}
