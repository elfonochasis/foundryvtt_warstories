/** Contenido de los compendios, en español y en inglés, a partir de las tablas del sistema. */
import { createHash } from "node:crypto";
import * as C from "../module/config.mjs";
import { endurance } from "../module/rules.mjs";
import * as A from "../module/content/arsenal.mjs";
import * as S from "../module/content/specs.mjs";
import * as T from "../module/content/tables.mjs";
import * as Q from "../module/content/campaign.mjs";
import * as P from "../module/content/people.mjs";
import { REGLAS } from "./reglas.mjs";
const { icono } = C;
export const id = s => { const h = createHash("sha256").update(s).digest(), abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"; return Array.from({ length: 16 }, (_, i) => abc[h[i] % 62]).join(""); };

/** Todo lo que sigue se genera una vez por idioma. */
function contenido(L) {
  const x = v => (Array.isArray(v) ? v[L] : v ?? ""), p = v => (x(v) ? `<p>${x(v)}</p>` : ""), nac = k => (x(C.NATIONS[k]) || k);
  const modi = l => l.map(([sk, dice, cond, o = {}]) => ({ sk, dice, cond: x(cond), tag: o.tag ?? "", cats: o.cats ?? [], auto: !!o.auto, dmg: o.dmg ?? 0, crit: o.crit ?? 0, free: !!o.free, immune: !!o.immune }));
  const arma = (k, cambio = {}) => {
    const w = A.WEAPONS.find(q => q.key === k); if (!w) throw new Error(`arma ${k}`);
    return { name: x(w.name), type: "weapon", img: icono(`wp-${w.icon ?? C.CATS[w.cat].i}`), system: { key: k, cat: w.cat, nat: w.nat, av: w.av, wt: w.wt, bonus: w.bonus, rof: w.rof, ammo: { value: w.ammo, max: w.ammo, type: w.clip, spare: 0 }, range: w.range, dmg: w.dmg, blast: w.blast, qualities: { ...w.q }, description: p(A.WNOTES[k]) }, ...cambio };
  };
  const cosa = k => { const g = A.GEAR.find(q => q[0] === k); if (!g) throw new Error(`equipo ${k}`); const [, n, wt, av, ic, d, o = {}] = g; return { name: x(n), type: "gear", img: icono(`eq-${ic}`), system: { key: k, wt, av, description: p(d), cap: o.cap ?? 0, uses: { value: o.uses ?? 0, max: o.uses ?? 0 }, med: o.med ?? 0, stab: o.stab ?? 0, armorLoc: o.armor?.[0] ?? "", armorValue: o.armor?.[1] ?? 0 } }; };
  const spec = (k, tier = 1) => { const s = S.SPECS.find(q => q.key === k); if (!s) throw new Error(`especialización ${k}`); return { name: x(s.l), type: "specialization", img: icono("spec"), system: { key: k, skill: s.skill, tier, description: p(s.n[0][0]), text2: x(s.n[1][0]), mods: modi(s.n[0][1]), mods2: modi(s.n[1][1]) } }; };
  const talento = k => { const s = S.TALENTS.find(q => q.key === k); if (!s) throw new Error(`talento ${k}`); return { name: x(s.l), type: "talent", img: icono("talent"), system: { key: k, description: p(s.d), mods: modi(s.m), uses: s.uses ?? 0 } }; };
  const medalla = ([k, n, d]) => ({ name: x(n), type: "medal", img: icono("medal"), system: { key: k, description: p(d) } });
  const algo = s => { const [k, n] = s.split(":"), i = A.WEAPONS.some(w => w.key === k) ? arma(k) : cosa(k); if (n) i.system.qty = Number(n); return i; };
  // El manual cita la ametralladora BESA de los carros británicos, pero no da sus valores: lleva los de la M1919A4 y lo dice.
  const besa = () => arma("m1919", { name: "BESA", system: { ...arma("m1919").system, key: "besa", nat: "uk", description: p(["El manual no da los valores de la BESA. Aquí lleva los de la Browning M1919A4: cámbialos si tu mesa usa otros.", "The book gives no stats for the BESA. It uses the Browning M1919A4's here: change them if your table prefers others."]) } });

  const vehiculos = A.VEHICLES.map(v => {
    const canon = v.gun ? [arma(v.gun)] : []; if (/\+1 al AP/.test(v.d[0])) canon[0].system.qualities.ap += 1;
    return { name: x(v.name), type: "vehicle", img: icono(v.light ? "vehicle-light" : "vehicle"), system: { key: v.key, nation: v.nat, crewSize: v.crew, handling: v.handling, speed: { on: v.on, off: v.off }, chassis: { value: v.chassis, max: v.chassis }, deflection: v.defl, size: v.size, loading: v.loading, reliability: v.rel, passengers: v.pass, light: v.light, armor: { front: v.armor[0], sides: v.armor[1], rear: v.armor[2], under: v.armor[3] }, description: x(v.d) }, items: [...canon, ...v.arms.map(k => (k === "BESA" ? besa() : arma(k)))] };
  });
  const FIG = { infantry: "fig-soldier", elite: "fig-soldier", conscript: "fig-soldier", ss: "fig-soldier", gunner: "fig-soldier", mortarman: "fig-soldier", officer: "fig-officer", abwehr: "fig-abwehr" }, atr = at => Object.fromEntries(Object.keys(C.ATTRS).map((k, i) => [k, at[i]]));
  const pnj = A.NPCS.map(n => ({ name: x(n.name), type: "npc", img: icono("helmet-npc"), flags: { warstories: { plate: FIG[n.key] ?? "" } }, system: { nation: ["partisan", "civilian"].includes(n.key) ? "frh" : "ger", role: x(n.name), attrs: atr(n.at), skills: n.sk, end: { value: n.end, max: n.end }, notes: p(n.d), important: n.key === "officer" }, items: [...n.arms, ...n.gear].map(algo), disp: ["partisan", "civilian"].includes(n.key) ? 0 : -1 }));
  const RET = { "John Reeves": "reeves", "Carl Jones": "jones", "Jacob Corbin": "corbin", "James Talbot": "talbot", "Roger Kincaid": "kincaid", "Caroline Rousseau": "rousseau", "Ted Roosevelt Jr.": "roosevelt", "Lawrence Beard": "beard", "Maurice Parker": "parker" };
  const soldados = P.PREGENS.map(g => {
    const at = atr(g.at), toug = g.ta.includes("tough") ? 2 : 0, adj = g.end - endurance(at.str, at.emp, 1) - toug, k = g.arch, cara = { engineer: "cara-tanker" }[k] ?? (["rifleman", "scout", "medic", "specialist", "leader", "partisan", "correspondent"].includes(k) ? `cara-${k}` : "");
    const items = [...Object.entries(g.sp).map(([q, n]) => spec(q, n)), ...g.ta.map(talento), ...g.arms.map(algo), ...g.gear.map(algo)]; const foco = items.find(i => i.system.key === "intenseFocus"); if (foco) foco.system.attr = "emp";
    return { name: g.name, type: "character", img: cara ? C.foto(cara) : icono("helmet-character"), flags: { warstories: { plate: RET[g.name] ? `ret-${RET[g.name]}` : "" } }, system: { attrs: at, skills: g.sk, end: { value: g.end, max: g.end, adj }, lucky: 1, rank: g.rank, nickname: g.nick, nation: g.nat, branch: x(g.branch), role: x(P.ARCHETYPES.find(q => q.key === k)?.l), archetype: k, age: g.age, buddy: g.buddy, languages: g.langs.map(([n, level]) => ({ name: x(n), level })), flaws: g.fl.map(x), virtues: g.vi.map(x), bio: p(g.bio), created: true }, items };
  });

  const tabla = (g, nombre, filas, formula) => ({ g: x(g), name: x(nombre), img: icono("dice"), description: "", formula: formula ?? `1d${filas.length}`, replacement: true, displayRoll: true, results: filas.map((f, i) => { const [a, b, tx] = f.length === 3 ? f : [i + 1, i + 1, f[0]]; return { _id: id(`${L}${nombre}${i}`), type: "text", name: "", img: null, description: tx, weight: 1, range: [a, b], drawn: false }; }) });
  // Un d66 o un d666 se tira con dados de seis y se numera de corrido: cada resultado dice su cifra.
  const cifra = (g, n, l, d) => tabla(g, n, l.map((v, i) => [i + 1, i + 1, `<b>${Q.cifras(i, d)}.</b> ${x(v)}`]), d === 2 ? "(1d6 - 1) * 6 + 1d6" : "(1d6 - 1) * 36 + (1d6 - 1) * 6 + 1d6");
  const camp = ["Campaña", "Campaign"], dan = ["Daño", "Damage"], sec = ["Secundarios", "Background characters"], cr = l => l.map(([n, d]) => [`<b>${x(n)}.</b> ${x(d)}`]), rangos = l => { let a = 1; return l.map(([b, v]) => { const r = [a, b, x(v)]; a = b + 1; return r; }); };
  const tablas = [
    cifra(camp, ["Terreno del hexágono", "Random features"], Q.FEATURES, 2), cifra(camp, ["Encuentros al azar", "Random encounters"], Q.ENCOUNTERS, 2), cifra(camp, ["Rebuscar", "Scavenging finds"], Q.SCAVENGE, 3), tabla(camp, ["Bajas de batalla", "Battle casualties"], rangos(T.CASUALTIES), "1d6"), tabla(camp, ["Secundarios en combate", "Background characters in battle"], rangos(T.BCIMPACT), "1d10"),
    ...Object.entries(T.CRITS).map(([k, l]) => tabla(dan, [`Herida crítica: ${C.LOCS[k][0].toLowerCase()}`, `Critical injury: ${C.LOCS[k][1].toLowerCase()}`], cr(l))), ...Object.entries(T.VCRITS).map(([k, l]) => tabla(dan, [`Crítico de vehículo: ${C.VLOCS[k][0].toLowerCase()}`, `Vehicle critical: ${C.VLOCS[k][1].toLowerCase()}`], cr(l))), tabla(dan, ["Fatiga de combate", "Combat fatigue"], cr(T.FATIGUE)), tabla(dan, ["Daños a estructuras", "Structural damage"], T.STRUCT.map(v => [x(v)])), tabla(dan, ["Explosivo que falla", "Missed explosive"], T.MISSED.map(v => [x(v)])),
    cifra(sec, ["Defecto de un secundario", "Background character flaw"], P.BCFLAWS, 2), cifra(sec, ["Virtud de un secundario", "Background character virtue"], P.BCVIRTUES, 2), tabla(sec, ["Nacionalidad", "Nationality"], P.NATIONALITY.map(([, l]) => [x(l)]))
  ];
  const reglas = [{ name: ["Pantalla del DJ", "GM screen"][L], pages: REGLAS(x).map(([name, content], i) => ({ _id: id(`${L}pantalla${i}`), name, type: "text", title: { show: true, level: 1 }, text: { format: 1, content }, sort: (i + 1) * 100000, ownership: { default: -1 } })) }];
  return {
    weapons: { docs: A.WEAPONS.map(w => arma(w.key)), carpetas: d => x(C.CATS[d.system.cat].l) }, gear: { docs: [...A.GEAR.map(g => cosa(g[0])), ...A.MEDALS.map(medalla)], carpetas: d => (d.type === "medal" ? ["Medallas", "Medals"][L] : ["Equipo", "Gear"][L]) },
    traits: { docs: [...S.SPECS.map(s => spec(s.key)), ...S.TALENTS.map(s => talento(s.key))], carpetas: d => (d.type === "talent" ? ["Talentos", "Talents"][L] : x(C.SKILLS[d.system.skill].l)) }, vehicles: { docs: vehiculos, carpetas: d => nac(d.system.nation) }, npcs: { docs: pnj }, soldiers: { docs: soldados }, tables: { docs: tablas, carpetas: d => d.g }, rules: { docs: reglas }
  };
}
const DEF = [["weapons", ["Armas", "Weapons"], "Item", true], ["gear", ["Equipo y medallas", "Gear and medals"], "Item", true], ["traits", ["Especializaciones y talentos", "Specializations and talents"], "Item", true], ["soldiers", ["Soldados listos para jugar", "Ready-made soldiers"], "Actor", true], ["vehicles", ["Vehículos", "Vehicles"], "Actor", true], ["npcs", ["Combatientes", "Combatants"], "Actor", false], ["tables", ["Tablas", "Tables"], "RollTable", false], ["rules", ["Pantalla del DJ", "GM screen"], "JournalEntry", true]];
export const PACKS = [0, 1].flatMap(L => { const c = contenido(L); return DEF.map(([k, label, type, ver]) => ({ name: `${k}-${L ? "en" : "es"}`, label: label[L], type, ver, ...c[k] })); });
const COLECCION = { Item: "items", Actor: "actors", RollTable: "tables", JournalEntry: "journal" };
/** Documentos listos para compilar, con _id, _key y carpetas. */
export function documentos(pack) {
  const col = COLECCION[pack.type], salida = [], carpetas = new Map(), vistos = new Set();
  for (const { g, disp, ...d } of pack.docs) {
    const _id = id(`${pack.name}/${d.type ?? ""}/${d.system?.key || d.name}`); if (vistos.has(_id)) throw new Error(`Repetido: ${pack.name}/${d.name}`); vistos.add(_id);
    let folder = null; const c = pack.carpetas?.({ ...d, g }); if (c) { if (!carpetas.has(c)) { const f = id(`${pack.name}/carpeta/${c}`); carpetas.set(c, f); salida.push({ _id: f, _key: `!folders!${f}`, name: c, type: pack.type, sorting: "a", sort: carpetas.size * 1000, color: null, folder: null, flags: {} }); } folder = carpetas.get(c); }
    const doc = { ...d, _id, _key: `!${col}!${_id}`, folder, sort: vistos.size * 1000, flags: d.flags ?? {}, ownership: { default: 0 } };
    if (pack.type === "Actor") Object.assign(doc, { items: (d.items ?? []).map((i, n) => { const q = id(`${_id}${n}`); return { ...i, _id: q, _key: `!actors.items!${_id}.${q}`, effects: [], flags: {}, folder: null, sort: n * 1000, ownership: { default: 0 } }; }), effects: [], prototypeToken: { name: d.name, actorLink: d.type === "character", disposition: disp ?? (d.type === "character" ? 1 : d.type === "vehicle" ? (d.system.nation === "ger" ? -1 : 1) : 0), displayName: 20, displayBars: d.type === "character" ? 20 : 40, bar1: { attribute: d.type === "vehicle" ? "chassis" : "end" }, bar2: { attribute: null }, texture: { src: d.img }, sight: { enabled: d.type === "character" }, ...(d.type === "vehicle" ? { width: d.system.size > 1 ? 3 : 2, height: 2 } : {}) } });
    if (pack.type === "Item") doc.effects = []; if (pack.type === "RollTable") doc.results = d.results.map(r => ({ ...r, _key: `!tables.results!${_id}.${r._id}` })); if (pack.type === "JournalEntry") doc.pages = d.pages.map(q => ({ ...q, _key: `!journal.pages!${_id}.${q._id}` })); salida.push(doc);
  }
  return salida;
}
