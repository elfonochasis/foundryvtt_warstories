/** Imágenes en uso: las fotografías del sistema o las ilustraciones importadas del manual (ver manual.mjs). */
import { ID, RUTA, foto } from "./config.mjs";
import { caraDe } from "./actor.mjs";
export const CARPETA = `${ID}-manual`;
export const hay = n => (game.settings.get(ID, "plates") ?? []).includes(n);
export const lamina = n => `${CARPETA}/${n}.webp`;
export const deFabrica = img => !img || img.startsWith(`${RUTA}/`) || img.startsWith("icons/svg/");
const FOTOS = new Set(["rifleman", "scout", "medic", "specialist", "leader", "engineer", "partisan", "correspondent", "general", "tanker"]), IGUAL = { faust30: "faust60", m1919cal30: "m1919", enfield4: "leeMk3" };
const mia = a => a.img.startsWith(`${CARPETA}/`), plate = a => a.flags?.[ID]?.plate ?? "";
/** Cabecera de una hoja: retrato propio, figura del manual o fotografía de época. */
export const cabecera = a => { const c = imagenDe(a); return { ...c, foco: FOCO[c.img.match(/fotos\/(\w+)\.webp$/)?.[1]] ?? 50, letras: ancho(a.name) }; };
/** Dónde mira cada fotografía, en % del ancho, para no perder al protagonista en ventanas estrechas. */
const FOCO = { battery: 15, correspondent: 30, leader: 0, medic: 80, partisan: 55, rifleman: 36, scout: 25, specialist: 95, tanker: 45 };
/** Ancho del nombre en la letra de estarcido, en cuadratines: con él la hoja elige el cuerpo que cabe. */
const LETRAS = [[25, "'"], [30, " ."], [35, "-"], [40, "I"], [55, "J"], [60, "FLPSVYZ0123456789"], [65, "CT"], [70, "ABEGRUX"], [75, "DHKNOQ"], [90, "MW"]];
export const ancho = n => Math.max(4, Math.round([...n.toUpperCase()].reduce((s, c) => s + (LETRAS.find(([, l]) => l.includes(c))?.[0] ?? 78), 0)) / 100);
function imagenDe(a) {
  if (!deFabrica(a.img) && !mia(a)) return { img: a.img, propia: true };
  const p = plate(a), k = a.system.archetype; if (p && hay(p)) return { img: lamina(p), corte: p !== "ret-roosevelt", propia: p === "ret-roosevelt" };
  if (a.type === "vehicle") return hay(`veh-${a.system.key}`) ? { img: lamina(`veh-${a.system.key}`), corte: true, tanque: true } : { img: foto(a.system.key === "" || a.system.light ? "vehicle" : ["pak43", "m5at", "qf6", "qf17"].includes(a.system.key) ? "battery" : "tank") };
  if (k && hay(`arq-${k}`)) return { img: lamina(`arq-${k}`), corte: true }; if (a.type === "npc" && !a.system.bc) return { img: foto("enemy") };
  return { img: foto(FOTOS.has(k) ? k : "general") };
}
/** Retrato y ficha para un actor que aún lleva los del sistema. */
export function retratoDe(a) {
  const k = a.system.archetype ?? "", p = plate(a), v = `veh-${a.system.key}`; if (p && hay(p)) { const c = p.replace("-", "-cara-"); return lamina(hay(c) ? c : p); }
  if (a.type === "vehicle") return hay(v) ? lamina(v) : ""; if (k && hay(`arq-cara-${k}`)) return lamina(`arq-cara-${k}`); return a.type === "character" ? caraDe(k) : "";
}
export const armaImg = i => { const n = `arm-${IGUAL[i.system.key] ?? i.system.key}`; return deFabrica(i.img) && hay(n) ? lamina(n) : ""; };
