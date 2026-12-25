/** Sin tildes ni mayúsculas, para comparar nombres. */
export const plano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Si el nombre tiene todas las palabras buscadas, en cualquier orden y aunque estén a medias. */
export const coincide = (nombre: string, busqueda: string) => plano(busqueda).split(/\s+/).every((x) => plano(nombre).includes(x));
