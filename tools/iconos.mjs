// Genera assets/iconos/ a partir de game-icons.net (CC BY 3.0). Uso: node tools/iconos.mjs
import { createRequire } from "node:module";
import fs from "node:fs";
import * as C from "../module/config.mjs";
import { PACKS } from "./contenido.mjs";
const { icons } = createRequire(import.meta.url)("@iconify-json/game-icons/icons.json");
const OUT = new URL("../assets/iconos/", import.meta.url).pathname, falta = [];
/** Chapas de identificación: game-icons no tiene. */
const CHAPAS = '<path fill="none" stroke="currentColor" stroke-width="18" d="M150 60c40-50 170-50 210 0"/><path fill="currentColor" fill-rule="evenodd" d="M95 190c0-55 40-85 85-85s85 30 85 85v190c0 55-40 85-85 85s-85-30-85-85zm85-45a18 18 0 1 0 0 36 18 18 0 0 0 0-36zm-50 80v22h100v-22zm0 50v22h100v-22zm0 50v22h70v-22zM285 150c10-28 38-45 70-45 45 0 80 30 80 85v190c0 55-35 85-80 85-32 0-58-15-70-42 8-18 10-30 10-50V200c0-18-2-34-10-50zm66-5a18 18 0 1 0 0 36 18 18 0 0 0 0-36zm-31 80v22h84v-22zm0 50v22h84v-22zm0 50v22h55v-22z"/>';
const OTROS = { holster: "pistol-gun", pliers: "bolt-cutter", sniper: "crosshair" };
const glifo = n => { const i = n === "dog-tag" ? { body: CHAPAS } : icons[OTROS[n] ?? n]; if (!i) falta.push(n); return i?.body.replaceAll("currentColor", "#e6e1cf").replaceAll("#fff", "#e6e1cf") ?? ""; };
/** Pieza suelta: se usa como máscara o sobre fichas de la escena. */
const suelto = n => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${glifo(n)}</svg>`;
/** Placa de acero pintado para objetos y actores. */
const placa = (n, fondo = "#3b4029") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path fill="${fondo}" d="M0 0h512v512H0z"/><path fill="none" stroke="#20230f" stroke-opacity=".55" stroke-width="10" d="M17 17h478v478H17z"/><g transform="translate(64 64) scale(.75)">${glifo(n)}</g></svg>`;
const M = {
  "helmet-character": placa("brodie-helmet"), "helmet-npc": placa("brodie-helmet", "#43443f"), vehicle: placa("tank"), "vehicle-light": placa("jeep"), gear: placa("knapsack"), spec: placa("rank-2"), talent: placa("star-medal", "#4a3d1f"), injury: placa("bleeding-wound", "#5e1f17"), trauma: placa("brain-freeze", "#2d2a55"), medal: placa("medal", "#4a3d1f"), dice: placa("perspective-dice-six-faces-random"),
  ...Object.fromEntries(Object.entries(C.CATS).map(([k, c]) => [`cat-${k}`, placa(c.i)])), ...Object.fromEntries(Object.entries(C.EFFECTS).map(([k, e]) => [`fx-${k}`, suelto(e.i)]))
};
for (const [, n] of JSON.stringify(PACKS).matchAll(/assets\/iconos\/((?:wp|eq)-[\w-]+)\.svg/g)) M[n] ??= placa(n.slice(3));
const UI = { running: "run", footprint: "footprint", falling: "falling", crosshair: "crosshair", shield: "shield", "brick-wall": "brick-wall", "first-aid-kit": "first-aid-kit", shouting: "shouting", "bandage-roll": "bandage-roll", whistle: "whistle", "treasure-map": "treasure-map", "breaking-chain": "breaking-chain", "dog-tag": "dog-tag", knapsack: "knapsack", "night-sleep": "night-sleep", suppressed: "bullet-impacts", cigarette: "cigarette", grappled: "grab", smoke: "smoke-bomb", burst: "bright-explosion", die: "perspective-dice-six-faces-random", wound: "bleeding-wound", check: "check-mark", condition: "brain-freeze", bandage: "bandage-roll", flame: "flame" };
for (const [k, n] of Object.entries(UI)) M[k] ??= suelto(n);
if (falta.length) { console.error("No existen:", [...new Set(falta)].join(", ")); process.exit(1); }
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }); for (const [k, s] of Object.entries(M)) fs.writeFileSync(`${OUT}${k}.svg`, s); console.log(`${Object.keys(M).length} iconos`);
