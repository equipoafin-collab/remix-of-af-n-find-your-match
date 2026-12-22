// Entregar al visitante un fichero creado en el navegador: en el móvil, la hoja de compartir; si no, descarga.

export function descargarBlob(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

const comoFichero = (blob: Blob, nombre: string) => new File([blob], nombre, { type: blob.type });

/** ¿Este dispositivo puede abrir la hoja de compartir con el fichero? */
export const puedeCompartir = (blob: Blob, nombre: string) =>
  typeof navigator.canShare === "function" && matchMedia("(pointer: coarse)").matches && navigator.canShare({ files: [comoFichero(blob, nombre)] });

/** Llamar directamente desde el clic (sin esperas antes): el navegador solo deja compartir con un gesto reciente. */
export async function entregarFichero(blob: Blob, nombre: string, titulo: string) {
  if (puedeCompartir(blob, nombre)) {
    try {
      await navigator.share({ files: [comoFichero(blob, nombre)], title: titulo });
      return;
    } catch (e) {
      if ((e as DOMException).name === "AbortError") return;
    }
  }
  descargarBlob(blob, nombre);
}
