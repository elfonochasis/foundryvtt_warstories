// Genera lang/es.json y lang/en.json a partir de tools/textos.tsv (clave|español|inglés). Uso: node tools/textos.mjs
import fs from "node:fs";
import { EFFECTS } from "../module/config.mjs";
const poner = (o, r, v) => { const p = r.split("."), u = p.pop(); let a = o; for (const k of p) a = a[k] ??= {}; a[u] = v; };
const TIPOS = { Actor: { character: ["Personaje", "Character"], npc: ["PNJ", "NPC"], vehicle: ["Vehículo", "Vehicle"] }, Item: { weapon: ["Arma", "Weapon"], gear: ["Equipo", "Gear"], specialization: ["Especialización", "Specialization"], talent: ["Talento", "Talent"], injury: ["Herida", "Injury"], trauma: ["Trauma", "Trauma"], medal: ["Medalla", "Medal"] } };
["es", "en"].forEach((l, i) => {
  const ws = {}; for (const f of fs.readFileSync("tools/textos.tsv", "utf8").trim().split("\n")) { const p = f.split("|"); if (p.length !== 3) throw new Error(`Línea mal formada: ${f}`); poner(ws, p[0], p[i + 1]); }
  ws.Effect = Object.fromEntries(Object.entries(EFFECTS).map(([k, e]) => [k, e.l[i]]));
  fs.writeFileSync(`lang/${l}.json`, `${JSON.stringify({ TYPES: Object.fromEntries(Object.entries(TIPOS).map(([d, o]) => [d, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v[i]]))])), WS: ws }, null, 1)}\n`);
});
