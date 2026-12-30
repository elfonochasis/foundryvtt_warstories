/** Reglas puras, sin Foundry, para poder probarlas. */
import { ATTRS, BANDS, COVERS, HIT, MODES, SHELLS, SKILLS, VHIT, XP } from "./config.mjs";

export const signo = n => (n > 0 ? `+${n}` : `${n}`);
/** Resistencia: media de Fuerza y Empatía hacia arriba, más la dificultad elegida (página 19). */
export const endurance = (str, emp, plus = 1) => Math.ceil((str + emp) / 2) + plus;
/** Los estados de un atributo no pasan de 3 ni de su valor (página 102). */
export const maxCond = v => Math.min(3, Math.max(0, v));
/** Daño del dado ya ajustado (página 101). */
export const damagePoints = n => (n <= 1 ? 0 : n <= 6 ? 1 : n <= 9 ? 2 : n <= 12 ? 3 : n - 9);
const enTabla = (tabla, n) => tabla.find(([, a, b]) => n >= a && n <= b)?.[0];
export const hitLocation = n => enTabla(HIT, Math.max(1, Math.min(10, n)));
export const vehicleLocation = n => enTabla(VHIT, Math.max(1, Math.min(10, n)));

/** Alcances de un arma: corto, medio, largo y extremo (página 83). */
export function ranges(w, shell = "ap") {
  const m = SHELLS[shell] ?? {}, s = w.range * (m.medioAlcance ? 0.5 : 1);
  if (w.melee) return { short: 1 };
  const lim = w.q?.limited || m.limited;
  return { short: s, medium: s * 2, long: s * 4, ...(lim ? {} : { extreme: s * (w.q?.extended ? 16 : 8) }) };
}
export function band(dist, w, shell) { const r = ranges(w, shell); if (dist <= r.short) return "short"; if (dist <= r.medium) return "medium"; if (dist <= r.long) return "long"; return dist <= (r.extreme ?? 0) ? "extreme" : "out"; }
/** Penalizador por alcance, reducido por mira o talentos, nunca por debajo de 0. */
export const rangeMod = (b, less = 0) => Math.min(0, (BANDS[b]?.m ?? 0) + less) || 0;

/** Modos disponibles. La supresión con fuego rápido no la usan las automáticas (página 89). */
export function modes(w) {
  const q = w.q ?? {}, r = [];
  if (!q.auto || q.semi) r.push("ss"); if (q.semi) r.push("rf"); if (q.auto) r.push("burst", "fa");
  return r;
}
export const canSuppress = (m, w) => (m === "burst" || m === "fa") || (m === "rf" && !w.q?.auto);
export const modeDice = (w, m, sup) => w.bonus + (sup ? MODES[m].s : MODES[m].d);
/** Balas que gasta un ataque y mínimo que hay que tener cargado (páginas 88 a 92). */
export function ammoUse(w, m, sup, seconds = 1) {
  if (!w.ammo) return { use: 0, min: 0 };
  if (w.q?.spray) return { use: seconds, min: seconds };
  if (m === "rf") return sup ? { use: "all", min: Math.ceil(w.ammo / 2) } : { use: 3, min: 3 };
  if (m === "burst") { const n = Math.max(1, Math.round(w.rof / 10)); return { use: n, min: n }; }
  if (m === "fa") return { use: w.rof, min: Math.min(Math.ceil(w.rof / 2), w.ammo) };
  return { use: 1, min: 1 };
}
/** AP de un disparo de cañón: baja 1 por cada tramo de alcance (página 127). */
export function apOf(w, { shell = "ap", band: b = "short", special = false } = {}) {
  const s = SHELLS[shell] ?? {}; let ap = Number(w.q?.ap) || 0;
  if (special) ap = Math.max(ap, 4);
  if (w.cat === "gun") { ap += s.ap ?? 0; if (s.medioAP) ap = Math.floor(ap / 2); }
  if (["gun", "rocket"].includes(w.cat)) ap -= { medium: 1, long: 2, extreme: 3 }[b] ?? 0;
  return Math.max(0, ap);
}
/** Dados de salvación frente a un AP. Devuelve null si el ataque no puede atravesar (página 95). */
export function saveDice(v, heavy, ap) { if (!v) return 0; if (!heavy) return Math.max(0, v - ap); return ap < v ? null : Math.max(0, v - (ap - v)); }
/**
 * Protección total de un objetivo. partial: la cobertura solo tapa una parte y el disparo entra por la expuesta, así que la pesada
 * no hace invulnerable, solo da sus dados (página 95).
 */
export function protection({ cover = "none", armor = 0, armorHeavy = false, ap = 0, partial = true }) {
  const c = COVERS[cover] ?? COVERS.none; let dc = c.v ? saveDice(c.v, !!c.h, ap) : 0;
  if (dc === null) { if (!partial) return null; dc = c.v; }
  const da = armor ? saveDice(armor, armorHeavy, ap) : 0;
  return da === null ? null : dc + da;
}
export const successes = d => d.filter(n => n === 6).length;
export const duds = d => d.filter(n => n === 1).length;
/** Dados que se vuelven a tirar al forzar: ni éxitos ni fiascos, salvo que un Golpe de Suerte los incluya (página 58). */
export const rerollable = (d, ones = false) => d.map((n, i) => (n === 6 || (n === 1 && !ones) ? -1 : i)).filter(i => i >= 0);

/** ¿Se aplica un modificador a esta prueba? '*' es cualquiera; '*int', las de ese atributo. */
export const affects = (sk, skill) => String(sk).split(",").some(x => x === "*" || x === skill || (x[0] === "*" && SKILLS[skill]?.at === x.slice(1)));
/** Reparte los modificadores de rasgos entre los que se marcan solos y los que se preguntan. */
export function traitMods(list, { skill, tags = [], cat = "" }) {
  return list.filter(m => affects(m.sk, skill)).filter(m => !(m.cats?.length && cat && !m.cats.includes(cat))).filter(m => !(cat && m.tag && ["armed", "unarmed", "thrown"].includes(m.tag) && !tags.includes(m.tag)))
    .map(m => ({ ...m, on: !!(m.auto || (m.cats?.length && m.cats.includes(cat)) || (m.tag && tags.includes(m.tag))) }));
}
/** Coste de subir una habilidad (página 52). */
export const skillCost = (level, attr) => (level + 1 <= attr ? XP.skill : XP.skillOver);

/** Carga: lo que va dentro de una bolsa no cuenta mientras quepa (página 22). */
export function load(items) {
  const bags = new Map(items.filter(i => i.cap > 0).map(i => [i.id, { cap: i.cap, used: 0 }])); let total = 0;
  for (const i of items) { const w = i.wt * i.qty, b = i.in && i.in !== i.id ? bags.get(i.in) : null; if (b && !(i.cap > 0)) b.used += w; else total += w; }
  for (const b of bags.values()) total += Math.max(0, b.used - b.cap);
  return { total: Math.round(total * 100) / 100, bags };
}
/** Resta de Resistencia y estados pendientes de repartir. track: dónde va el primero. */
export function applyDamage({ end, conds, attrs }, n, track) {
  const c = { ...conds }, e = Math.max(0, end - n); let pending = n, over = false;
  if (n > 0 && track) { if (c[track] < maxCond(attrs[track])) c[track]++; else over = true; pending--; }
  return { end: over ? 0 : e, conds: c, pending: over ? 0 : pending, over };
}
export const trackOrder = tipo => Object.entries(ATTRS).filter(([, a]) => a.tipo === tipo).map(([k]) => k);
/** Fuego de supresión: penalizador a Agallas y éxitos de Reflejos para cruzar (páginas 89 y 90). */
export const suppression = (s, mode, both) => ({ guts: -Math.max(0, s - 1), field: s > 0 && (mode === "fa" || both), nimble: mode === "fa" ? s : 1 });
export const rowFor = (tabla, n) => tabla.find(([hasta]) => n <= hasta)?.[1];
