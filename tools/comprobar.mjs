// Comprueba que existe todo lo que se cita: manifiesto, plantillas, iconos, textos en los dos idiomas, acciones y botones.
import fs from "node:fs";
import Handlebars from "handlebars";
import { PACKS, documentos } from "./contenido.mjs";
const lee = f => fs.readFileSync(f, "utf8"), m = JSON.parse(lee("system.json")), faltan = [...m.esmodules, ...m.styles, ...m.languages.map(l => l.path), m.license].filter(f => !fs.existsSync(f));
for (const p of m.packs) if (!PACKS.some(x => x.name === p.name && x.type === p.type)) faltan.push(`compendio ${p.name}`); if (m.packs.length !== PACKS.length) faltan.push("compendios sin declarar");
const texto = d => fs.readdirSync(d, { withFileTypes: true }).map(e => (e.isDirectory() ? texto(`${d}/${e.name}`) : lee(`${d}/${e.name}`))).join("\n"), js = texto("module") + lee("warstories.mjs"), propio = js.replace(lee("module/soporte.mjs"), ""), hbs = texto("templates"), docs = PACKS.flatMap(documentos);
for (const [, t] of js.matchAll(/templates\/([\w-]+)\.hbs/g)) if (!fs.existsSync(`templates/${t}.hbs`)) faltan.push(`plantilla ${t}`); for (const [, t] of hbs.matchAll(/templates\/([\w-]+)\.hbs/g)) if (!fs.existsSync(`templates/${t}.hbs`)) faltan.push(`parcial ${t}`);
const iconos = new Set([...JSON.stringify(docs).matchAll(/assets\/iconos\/([\w-]+)\.svg/g)].map(x => x[1])); for (const r of [/\bicon: "([\w-]+)"/g, /icono\("([\w-]+)"\)/g]) for (const [, i] of js.matchAll(r)) iconos.add(i);
const { ACCIONES_ICONOS } = { ACCIONES_ICONOS: [...lee("module/actions.mjs").matchAll(/^\s+\w+: \["([\w-]+)", "(?:test|fast|slow|react|free)"/gm)].map(x => x[1]) }; for (const i of ACCIONES_ICONOS) iconos.add(i);
for (const i of iconos) if (!i.startsWith("fa-") && !fs.existsSync(`assets/iconos/${i}.svg`)) faltan.push(`icono ${i}`);
for (const [, u] of lee("styles/warstories.css").matchAll(/url\("\.\.\/([^"]+)"\)/g)) if (!fs.existsSync(u)) faltan.push(u);
for (const t of fs.readdirSync("templates")) Handlebars.precompile(lee(`templates/${t}`));
for (const [, a] of hbs.matchAll(/data-action="(\w+)"/g)) if (!new RegExp(`\\b${a}\\b\\s*[(,}]`).test(js)) faltan.push(`acción ${a}`);
const hacer = lee("module/chat.mjs") + lee("module/actions.mjs"); for (const [, a] of js.matchAll(/\bdo: "(\w+)"/g)) if (!new RegExp(`\\b${a}\\s*[:(]`).test(hacer)) faltan.push(`botón ${a}`);
// Textos: cada clave citada en el código o las plantillas existe en los dos idiomas.
const claves = new Set([...lee("tools/textos.tsv").trim().split("\n").map(f => f.split("|")[0])]), citadas = new Set([...hbs.matchAll(/WS\.([\w.]+)/g), ...propio.matchAll(/"WS\.([\w.]+)"/g), ...propio.matchAll(/(?<![\w.])t\("([\w.]+)"/g)].map(x => x[1]));
for (const [x] of propio.matchAll(/(?<![\w.])t\((?:[^()"]|"[^"]*")*\?(?:[^()"]|"[^"]*")*[,)]/g)) for (const [, k] of x.split("?").slice(1).join("?").matchAll(/"([A-Z][\w.]*)"/g)) citadas.add(k);
for (const [, k] of propio.matchAll(/f\.push\(\["?[\w`${}]+"?, "(\w+)"/g)) citadas.add(k); for (const [, a] of lee("module/actions.mjs").matchAll(/^\s+(\w+): \["[\w-]+", "(?:test|fast|slow|react|free)"/gm)) { citadas.add(`Act.${a}`); citadas.add(`ActTip.${a}`); }
for (const k of citadas) if (!claves.has(k) && !k.startsWith("Effect.") && !k.endsWith(".")) faltan.push(`texto ${k}`);
for (const l of ["es", "en"]) { const s = JSON.stringify(JSON.parse(lee(`lang/${l}.json`))); if (!s.includes('"WS"')) faltan.push(`lang/${l}`); }
if (faltan.length) { console.error("Faltan:", [...new Set(faltan)].join(", ")); process.exit(1); } console.log(`Todo en orden: ${docs.length} documentos, ${iconos.size} iconos, ${claves.size} textos en dos idiomas`);
