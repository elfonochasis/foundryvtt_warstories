/**
 * Dos fallos que solo se ven jugando de verdad: el doble clic que repite una acción y dos cambios a la vez que se pisan.
 */
const colas = new Map(), enMarcha = new Set();

/** Pone en fila los cambios sobre un mismo dato. El valor se lee DENTRO de la función, nunca antes de llamarla. */
export function enCola(clave, f) {
  const p = (colas.get(clave) ?? Promise.resolve()).catch(() => {}).then(f), limpia = () => { if (colas.get(clave) === p) colas.delete(clave); };
  colas.set(clave, p); p.then(limpia, limpia); return p;
}
/** Ignora la acción si ya hay una igual a medias, también mientras su diálogo está abierto. */
export async function unaVez(clave, f) {
  if (enMarcha.has(clave)) return; enMarcha.add(clave);
  try { return await f(); } finally { enMarcha.delete(clave); }
}
/** Lo mismo para las acciones de una ventana. Cada una tiene que devolver su promesa; las que no, como sumar uno, no se frenan. */
export const unaVezCada = acciones => Object.fromEntries(Object.entries(acciones).map(([k, f]) => [k, function (ev, el) {
  const fila = el?.closest?.("[data-item-id]")?.dataset.itemId;
  return unaVez([this.id, k, JSON.stringify(el?.dataset ?? {}), fila].join("|"), () => f.call(this, ev, el));
}]));
