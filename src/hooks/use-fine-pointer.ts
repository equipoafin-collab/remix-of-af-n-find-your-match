import { useEffect, useState } from "react";

/** Solo escritorio con puntero preciso: los efectos de ratón no se trasladan al tacto. */
export const useFinePointer = () => {
  const [finePointer, setFinePointer] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setFinePointer(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return finePointer;
};
