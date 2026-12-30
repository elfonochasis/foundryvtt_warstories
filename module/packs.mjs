/** Lectura de los compendios por clave, en el idioma de cada cual. */
import { ID, esES } from "./config.mjs";
let cache = null;
export const lengua = () => (esES() ? "es" : "en");
/** Cambia si el idioma de Foundry cambia, lo que exige recargar: no hace falta vaciarla. */
async function indice() {
  if (cache) return cache; cache = new Map(); const suf = `-${lengua()}`;
  for (const p of game.packs.filter(p => p.metadata.packageName === ID && p.metadata.type === "Item" && p.metadata.name.endsWith(suf))) for (const d of await p.getDocuments()) if (d.system.key) cache.set(d.system.key, d);
  return cache;
}
export async function porTipo(tipo) { return [...(await indice()).values()].filter(d => d.type === tipo).sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang)); }
/** Copias para crear dentro de un actor. Admite «clave:cantidad». */
export async function itemsPorClave(l) {
  const ind = await indice();
  return l.map(k => { const [key, n] = String(k).split(":"), d = ind.get(key); if (!d) return null; const o = d.toObject(); delete o._id; delete o.folder; delete o.sort; if (n && "qty" in o.system) o.system.qty = Number(n); o._stats = { compendiumSource: d.uuid }; return o; }).filter(Boolean);
}
