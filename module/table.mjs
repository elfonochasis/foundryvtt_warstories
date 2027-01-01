/** Puesto de mando: el pelotón, el fondo de FUBAR, la misión, la marcha y la batalla. */
import { ATTRS, EFFECTS, FUBAR, ID, RUTA, SKILLS, icono, t, tx } from "./config.mjs";
import * as R from "./rules.mjs";
import * as X from "./content/tables.mjs";
import { ENCOUNTERS, FEATURES, SCAVENGE, cifras } from "./content/campaign.mjs";
import { BCFLAWS, BCVIRTUES, NATIONALITY, ROLES } from "./content/people.mjs";
import { aviso, blancos, campo, caras, casilla, confirma, d6s, esc, fichas, fubarPool, jugadores, lista, mio, nombres, numero, pregunta, setFubar, soldado, tira } from "./cards.mjs";
import { cierra, exitos, request, sobran, test } from "./test.mjs";
import { damageDialog, structural } from "./damage.mjs";
import { itemsPorClave } from "./packs.mjs";
import { unaVezCada } from "./uno-a-uno.mjs";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const lee = k => game.settings.get(ID, k), pon = (k, v) => game.settings.set(ID, k, v), nombresSk = () => nombres(SKILLS);
const secundarios = () => game.actors.filter(a => a.type === "npc" && a.system.bc);

/* Peligros (páginas 106 a 108, 112 y 115) */
const PELIGROS = {
  fire: { l: ["Fuego", "Fire"], dados: 4, tipo: "str", fx: "ablaze", d: ["Intensidad de 1 a 10. La protección no sirve.", "Intensity 1 to 10. Armor doesn't help."] },
  cold: { l: ["Frío", "Cold exposure"], dados: 4, tipo: "agi", fx: "frostbite", d: ["4 dados en una noche de invierno, +1 por cada 5 grados bajo cero.", "4 dice on a winter night, +1 per 5 degrees below freezing."] },
  poison: { l: ["Veneno", "Poison"], dados: 4, tipo: "agi", salva: "stamina", d: ["De 1 a 10 dados. Cada éxito de Aguante anula uno.", "1 to 10 dice. Each Stamina success cancels one."] },
  debris: { l: ["Escombros", "Debris"], dados: 4, golpe: 1, d: ["Cada éxito de más suma al dado de daño.", "Each extra success adds to the Damage die."] },
  fall: { l: ["Caída", "Fall"], pies: 1, d: ["Más de 3 m: daño, +1 por cada 60 cm a partir de ahí.", "Over 10 feet: damage, +1 per 2 feet beyond."] },
  drown: { l: ["Ahogo o asfixia", "Drowning or suffocation"], fijo: 1, tipo: "agi", salva: "stamina", d: ["Aguantas (Fuerza + Calistenia) x 2 asaltos. Después, 1 de daño por asalto.", "Hold your breath (Strength + Calisthenics) x 2 rounds. Then 1 damage per round."] },
  hunger: { l: ["Hambre", "Hunger"], fijo: 1, tipo: "agi", fx0: "starved", d: ["1 de Resistencia y un cansancio cada 48 horas sin comer.", "1 END and 1 Weariness every 48 hours without food."] },
  thirst: { l: ["Sed", "Thirst"], fijo: 1, tipo: "agi", fx0: "dehydrated", d: ["1 de Resistencia y un cansancio cada 12 horas sin beber.", "1 END and 1 Weariness every 12 hours without water."] },
  sleep: { l: ["Falta de sueño", "Sleep deprivation"], fijo: 1, tipo: "agi", salva: "stamina", d: ["Una prueba por hora a partir de las 24 sin dormir.", "A test every hour after 24 hours awake."] }
};
export async function hazard({ tipo, quien } = {}) {
  const l = quien?.filter(Boolean) ?? [...new Set([...(canvas.tokens?.controlled ?? []).map(x => x.actor), ...blancos().map(x => x.actor)])].filter(soldado);
  const v = await pregunta({ titulo: t("Hazard"), ancho: 540, ok: t("Apply"), icono: "fa-solid fa-triangle-exclamation", contenido: `${fichas("k", Object.fromEntries(Object.entries(PELIGROS).map(([k, p]) => [k, { html: `<b>${esc(tx(p.l))}</b><small>${esc(tx(p.d))}</small>` }])), tipo ?? "fire", { cls: "ws-dos" })}<div class="ws-fila">${campo(t("AttackDice"), numero("n", 4, { min: 1, max: 12 }))}${campo(t("FallMeters"), numero("m", 5, { min: 1, max: 60 }))}</div>${l.length ? "" : `<p class="ws-nota">${t("SelectVictims")}</p>`}` });
  if (!v) return; if (!l.length) return ui.notifications.warn(t("SelectVictims")); const p = PELIGROS[v.k], nombre = tx(p.l);
  if (p.pies) { const pies = v.m / .3048; if (pies <= 10) return ui.notifications.info(t("ShortFall")); return damageDialog({ name: nombre, dmg: Math.floor((pies - 10) / 2), ap: 0, blast: 0, melee: 1, targets: l.map(a => ({ uuid: a.uuid, token: "", name: a.name })) }, 0, null); }
  for (const a of l) {
    let s = p.fijo ?? 0, r = null; if (!p.fijo) { const x = await d6s(v.n); r = x.r; s = R.successes(x.v); }
    if (p.golpe) { await aviso(a, nombre, [t("DiceAttack", { n: v.n, s })], { rolls: [r] }); if (s) await damageDialog({ name: nombre, dmg: 0, ap: 0, blast: 0, melee: 1, targets: [{ uuid: a.uuid, token: "", name: a.name }] }, s - 1, null); continue; }
    if (p.salva && s) { await request({ skill: p.salva, hits: s, tipo: "fis", motivo: `${nombre}: ${a.name}`, quien: [a.uuid], tags: ["fatigue"] }); continue; }
    await aviso(a, nombre, [s ? t("HazardHurts", { n: s }) : t("HazardMisses")], { tono: s ? "mal" : "", ...(r ? { rolls: [r] } : {}) });
    if (s) { const x = await a.hurt(s, { track: p.tipo, tipo: "fis" }); if (p.fx) await a.efecto(p.fx, true); if (p.fx0 && x?.down) await a.efecto(p.fx0, true); }
  }
}

/* Peticiones ya preparadas */
const PRESETS = { ally: ["guts", 1, "men", ["Cae un aliado", "An ally is killed"], ["ally"]], buddy: ["guts", 3, "men", ["Cae tu compañero", "Your Buddy is killed"], ["ally"]], tank: ["guts", 1, "men", ["Se acerca un tanque", "An enemy tank closes in"], []], barrage: ["guts", 2, "men", ["Bombardeo", "Artillery barrage"], []], fatigue: ["stamina", 1, "fis", ["Fatiga", "Fatigue"], ["fatigue"]], load: ["stamina", 1, "fis", ["Sobrecarga", "Over Encumbrance"], ["fatigue", "encumbered"]] };
export async function pedir() {
  const pj = jugadores(), v = await pregunta({ titulo: t("AskTest"), ancho: 560, ok: t("Ask"), icono: "fa-solid fa-bullhorn", contenido: `${fichas("p", { "": t("AnySkill"), ...Object.fromEntries(Object.entries(PRESETS).map(([k, p]) => [k, `${tx(p[3])} (${p[1]})`])) }, "")}
    <div class="ws-fila">${campo(t("Skill"), lista("skill", nombresSk(), "perception"))}${campo(t("Modifier"), numero("mod", 0, { min: -10, max: 10 }))}${campo(t("SuccessesNeeded"), numero("need", 1, { min: 1, max: 6 }))}</div>
    <div class="ws-fila">${campo(t("AutoHitsLabel"), numero("hits", 0, { min: 0, max: 6 }))}${campo(t("Reason"), `<input type="text" name="motivo" maxlength="80">`)}</div>${casilla("passive", t("PassiveTest"))}
    ${pj.length ? `<fieldset class="ws-grupo"><legend>${t("Who")}</legend>${fichas("quien", Object.fromEntries(pj.map(a => [a.uuid, a.name])), pj.map(a => a.uuid), { tipo: "checkbox" })}</fieldset>` : ""}`,
    render: el => { const f = el.querySelector("form") ?? el; f.addEventListener("change", e => { const p = PRESETS[e.target.name === "p" && e.target.value]; if (!p) return; f.elements.skill.value = p[0]; f.elements.hits.value = p[1]; f.elements.motivo.value = tx(p[3]); }); } });
  if (!v) return; const p = PRESETS[v.p], tipo = p?.[2] ?? (v.hits ? (SKILLS[v.skill].at === "emp" || SKILLS[v.skill].at === "int" ? "men" : "fis") : "");
  return request({ skill: v.skill, hits: v.hits, tipo, mod: v.mod, need: v.need, motivo: v.motivo, passive: v.passive, tags: p?.[4] ?? [], quien: v.quien ?? [] });
}
/** Gastos del fondo de FUBAR. */
export async function gastarFubar(k) {
  const [coste, l] = FUBAR[k], b = blancos().map(x => x.actor); let n = coste;
  if (k === "badluck") { const v = await pregunta({ titulo: tx(l), contenido: campo(t("Cost"), numero("n", 1, { min: 1, max: 3 })) }); if (!v) return; n = Math.max(1, Math.min(3, v.n)); }
  if (k === "jam" || k === "calamity") {
    const armas = b.flatMap(a => a.items.filter(i => i.type === "weapon" && !(k === "jam" ? ["melee", "grenade", "mine"] : ["melee"]).includes(i.system.cat) && !i.system.jammed)); if (!armas.length) return ui.notifications.warn(t("TargetWeapon"));
    const v = await pregunta({ titulo: tx(l), contenido: fichas("i", Object.fromEntries(armas.map(i => [i.uuid, `${i.actor.name}: ${i.name}${i.system.w.q.reliable && k === "jam" ? " (2)" : ""}`])), armas[0].uuid, { cls: "ws-anchas" }) }); if (!v) return;
    const i = fromUuidSync(v.i); if (k === "jam" && i.system.w.q.reliable) n = 2; if (!await cobra(n)) return; await i.update({ "system.jammed": true }); return aviso(i.actor, tx(l), [t(k === "jam" ? "JamText" : "CalamityText", { n: i.name })], { tono: "mal" });
  }
  if (k === "condition") {
    const a = b.find(soldado); if (!a) return ui.notifications.warn(t("TargetSoldier")); const v = await pregunta({ titulo: tx(l), contenido: fichas("a", Object.fromEntries(Object.entries(ATTRS).map(([q, x]) => [q, tx(x.track)])), "int") }); if (!v || !await cobra(n)) return;
    await a.cond(v.a, a.system.conds[v.a] + 1); return aviso(a, tx(l), [t("ConditionImposed", { c: tx(ATTRS[v.a].track) })], { tono: "mal" });
  }
  if (await cobra(n)) return aviso(null, "FUBAR", [`${tx(l)} (${n})`], { tono: "mal" });
}
const cobra = async n => { if (fubarPool() < n) { ui.notifications.warn(t("NoFubar")); return false; } await setFubar(fubarPool() - n); return true; };

/* Misión */
export async function misionNueva() {
  if (!await confirma(t("StartMission"), t("StartMissionText"))) return; const l = jugadores();
  for (const a of l) await a.update({ "system.lucky": 1, "system.fubar": 0 }); await setFubar(1); await sesionNueva(true); return aviso(null, t("StartMission"), [t("MissionStarted", { n: l.length })]);
}
export async function sesionNueva(callado) {
  for (const a of jugadores()) { const u = a.items.filter(i => (i.type === "talent" && i.system.used) || (i.type === "medal" && i.system.used)).map(i => ({ _id: i.id, "system.used": i.type === "medal" ? false : 0 })); if (u.length) await a.updateEmbeddedDocuments("Item", u); }
  if (callado !== true) return aviso(null, t("NewSession"), [t("NewSessionText")]);
}
export async function otraEscena() { for (const a of jugadores()) await a.update({ "system.treated": false, "system.rallied": false }); ui.notifications.info(t("SceneReset")); }
const PREMIOS = [["ses", ["Ha participado", "Took part"], 1, 1], ["fub", ["Ha recibido un FUBAR", "Received a FUBAR"], 1], ["vir", ["Interpretó su virtud", "Roleplayed their Virtue"], 1], ["def", ["Sufrió por su defecto", "Suffered from their Flaw"], 1], ["rie", ["Se arriesgó por alguien", "Took a risk for someone"], 1], ["ami", ["Era su compañero", "It was their Buddy"], 1]];
export async function repartirPX() {
  const l = jugadores(); if (!l.length) return ui.notifications.warn(t("NoSoldiers"));
  const v = await pregunta({ titulo: t("AwardXP"), ancho: 720, ok: t("AwardXP"), icono: "fa-solid fa-star", contenido: `${campo(t("MissionXP"), numero("mision", 0, { min: 0, max: 3 }))}<div class="ws-tabla-px"><table><thead><tr><th>${t("Soldier")}</th>${PREMIOS.map(p => `<th>${tx(p[1])}</th>`).join("")}</tr></thead><tbody>${l.map((a, i) => `<tr><th>${esc(a.name)}</th>${PREMIOS.map(p => `<td><input type="checkbox" name="${p[0]}${i}" aria-label="${tx(p[1])}" ${p[3] || (p[0] === "fub" && a.system.fubar) ? "checked" : ""}></td>`).join("")}</tr>`).join("")}</tbody></table></div>` });
  if (!v) return; const linea = [], todos = [];
  for (const [i, a] of l.entries()) { const n = v.mision + PREMIOS.reduce((s, p) => s + (v[`${p[0]}${i}`] ? p[2] : 0), 0); todos.push(n); if (n) await a.update({ "system.xp.value": a.system.xp.value + n, "system.xp.total": a.system.xp.total + n }); linea.push(`${esc(a.name)}: <b>+${n}</b>`); }
  // Cada secundario recibe lo mismo que el jugador que menos (página 53).
  const m = Math.min(...todos), bc = secundarios(); if (m) for (const a of bc) await a.update({ "system.xp.value": a.system.xp.value + m, "system.xp.total": a.system.xp.total + m }); if (bc.length && m) linea.push(t("BCXP", { n: m }));
  return aviso(null, t("AwardXP"), linea);
}

/* Marcha */
export async function tabla(k) {
  const L = { feature: [FEATURES, 2, "RandomFeature"], encounter: [ENCOUNTERS, 2, "RandomEncounter"] }[k]; const r = await tira(`${L[1]}d6`), c = caras(r), i = c.reduce((s, x) => s * 6 + x - 1, 0);
  return aviso(null, t(L[2]), [`<b>${cifras(i, L[1])}.</b> ${esc(tx(L[0][i]))}`], { rolls: [r], whisper: game.users.filter(u => u.isGM).map(u => u.id) });
}
export async function hayEncuentro() { const r = await tira("1d6"); if (r.total < 5) return aviso(null, t("RandomEncounter"), [t("NoEncounter", { n: r.total })], { rolls: [r], whisper: game.users.filter(u => u.isGM).map(u => u.id) }); return tabla("encounter"); }
export const rebuscar = async a => {
  a ??= mio(); if (!a) return ui.notifications.warn(t("SelectActor")); const v = await pregunta({ titulo: t("Scavenge"), ok: t("Next"), contenido: `<p>${t("ScavengeText")}</p>${fichas("k", Object.fromEntries(["perception", "survival", "insight"].map(k => [k, `${tx(SKILLS[k].l)} · ${a.system.dice[k]}`])), "perception")}` });
  return v && test(a, v.k, { title: t("Scavenge"), tags: ["scavenge"], act: { type: "scavenge" } });
};
export async function scavengeRoll(m) {
  const T = m.getFlag(ID, "test"), a = fromUuidSync(T.actor), rolls = [], l = []; let quedan = exitos(T), tope = 12, cien = 0;
  if (a?.system.talents.has("scavenger")) { const v = await pregunta({ titulo: t("Scavenge"), contenido: `<p>${t("ChooseHundred")}</p>${fichas("c", { 1: "100", 2: "200", 3: "300", 4: "400", 5: "500", 6: "600" }, 1)}` }); cien = Number(v?.c ?? 0); }
  while (quedan-- > 0 && tope-- > 0) { const r = await tira("3d6"), c = caras(r); if (cien) c[0] = cien; rolls.push(r); const i = c.reduce((s, x) => s * 6 + x - 1, 0); l.push(`<b>${cifras(i, 3)}.</b> ${esc(tx(SCAVENGE[i]))}`); if (i === 215) quedan += 4; }
  await aviso(a, t("Finds"), l, { rolls }); return cierra(m, t("Finds"), sobran(T));
}

/* Batalla (páginas 159 a 163) */
const LADO = { a: ["Aliados", "Allies"], e: ["Eje", "Axis"] };
const vacio = () => ({ on: false, n: 0, a: { ratio: 1, equipment: 1, command: 1, morale: 1, defense: 0, other: 0 }, e: { ratio: 1, equipment: 1, command: 1, morale: 1, defense: 0, other: 0 }, da: 0, de: 0 });
const suma = l => Object.values(l).reduce((s, n) => s + (Number(n) || 0), 0);
export async function battleRoll() {
  const b = foundry.utils.mergeObject(vacio(), lee("battle")); if (!b.on) return; const rolls = [], linea = []; let da = b.da, de = b.de;
  const s = {}; for (const k of ["a", "e"]) { const n = k === "a" ? da : de; if (n < 1) { s[k] = 0; continue; } const x = await d6s(n); rolls.push(x.r); s[k] = R.successes(x.v); }
  for (const k of ["a", "e"]) {
    linea.push(`<h4>${tx(LADO[k])}: ${t("BattleSuccesses", { d: k === "a" ? b.da : b.de, n: s[k] })}</h4>`);
    for (let i = 0; i < s[k]; i++) { const r = await tira("2d6"), [x, y] = caras(r), v = x * 10 + y, f = X.OUTCOMES.find(o => v >= o[0] && v <= o[1]); rolls.push(r); if (k === "a") { da += f[3]; de += f[4]; } else { de += f[3]; da += f[4]; } linea.push(`<b>${v}.</b> ${tx(f[2])}${f[3] ? ` <b>${tx(LADO[k])} ${R.signo(f[3])}</b>` : ""}${f[4] ? ` <b>${tx(LADO[k === "a" ? "e" : "a"])} ${f[4]}</b>` : ""}`); }
    const c = await tira("1d6"); rolls.push(c); linea.push(`<i>${t("CasualtiesInflicted")}: ${tx(R.rowFor(X.CASUALTIES, c.total + s[k]))}</i>`);
  }
  da = Math.max(0, da); de = Math.max(0, de); const n = b.n + 1, fin = !da || !de ? t("BattleWon", { l: !da && !de ? `${tx(LADO.a)}, ${tx(LADO.e)}` : tx(LADO[da ? "e" : "a"]) }) : n >= 5 ? t("Stalemate") : "";
  await pon("battle", { ...b, da, de, n, on: !(!da || !de) }); return aviso(null, t("BattleRoll", { n }), [...linea, `<b>${tx(LADO.a)} ${da} · ${tx(LADO.e)} ${de}</b>`, fin], { rolls });
}
export async function impactoSecundarios(amenaza) { const r = await tira(`1d10 + ${Number(amenaza)}`), bc = secundarios(), n = bc.length ? Math.floor(CONFIG.Dice.randomUniform() * bc.length) : -1; return aviso(null, t("BCImpact"), [`<b>${r.total}.</b> ${tx(R.rowFor(X.BCIMPACT, r.total))}`, n >= 0 && r.total > 7 ? t("RandomBC", { n: esc(bc[n].name) }) : ""], { rolls: [r] }); }
export async function enfermedad() {
  const v = await pregunta({ titulo: t("Diseases"), ancho: 560, ok: t("Show"), contenido: fichas("i", Object.fromEntries(X.DISEASES.map((d, i) => [i, tx(d[0])])), 0) }); if (!v) return; const d = X.DISEASES[v.i];
  return aviso(null, tx(d[0]), [tx(d[1]), d[2] ? t("Virulence", { n: R.signo(d[2]) }) : "", tx(d[3])], { botones: [{ do: "answer", icon: "die", l: tx(SKILLS.stamina.l), for: "soldier", skill: "stamina", mod: d[2], need: 1, tags: ["fatigue"], motivo: tx(d[0]), cls: "ws-fuerte" }] });
}
/** Secundario al azar o por papel, con el generador de las páginas 49 a 51. */
export async function crearSecundario() {
  const v = await pregunta({ titulo: t("NewBC"), ok: t("Create"), icono: "fa-solid fa-user-plus", contenido: `${campo(t("Name"), `<input type="text" name="name" maxlength="60">`)}${fichas("r", { "": t("Random"), ...Object.fromEntries(ROLES.map((r, i) => [i, tx(r.l)])) }, "")}<div class="ws-fila">${campo(t("Nationality"), lista("nat", Object.fromEntries(NATIONALITY.map(([k, l]) => [k, tx(l)])), "us"))}${casilla("extra", t("BCTraits"), true)}</div>` }); if (!v) return;
  const da = async () => (await tira("1d6")).total - 1, R0 = ROLES[v.r === "" ? await da() : Number(v.r)], at = R0.at[await da()], sk = await da(), sp = R0.sp[Math.floor(await da() / 2)], tk = Object.keys(ATTRS), attrs = Object.fromEntries(tk.map((k, i) => [k, at[i]])), d66 = async () => (await da()) * 6 + await da(), end = R.endurance(attrs.str, attrs.emp, { brutal: 0, gritty: 1, heroic: 2 }[lee("difficulty")] ?? 1);
  const name = v.name.trim() || tx(R0.l), img = icono("helmet-npc"), a = await Actor.implementation.create({ name, type: "npc", img, system: { bc: true, nation: v.nat, role: tx(R0.l), rank: "Private", attrs, skills: Object.fromEntries(R0.sk.map(([k, l]) => [k, l[sk]])), end: { value: end, max: end }, flaws: v.extra ? [tx(BCFLAWS[await d66()])] : [], virtues: v.extra ? [tx(BCVIRTUES[await d66()])] : [] }, prototypeToken: { actorLink: true, disposition: 1 } });
  await a.createEmbeddedDocuments("Item", await itemsPorClave([sp, ...({ rifleman: ["garand"], scout: ["carbine"], medic: ["colt", "firstAid"], specialist: ["bar"], engineer: ["garand"], leader: ["thompson"] }[R0.key] ?? ["garand"])])); return a.sheet.render({ force: true });
}

const ACCION = { start: misionNueva, session: sesionNueva, scene: otraEscena, xp: repartirPX, ask: pedir, hazard: () => hazard(), disease: enfermedad, structural, bc: crearSecundario, feature: () => tabla("feature"), encounter: () => tabla("encounter"), maybe: hayEncuentro, scavenge: () => rebuscar(), battle: battleRoll };
export class Puesto extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "ws-puesto", classes: [ID, "ws-hoja", "ws-puesto"], position: { width: 760, height: 820 }, window: { title: "WS.CommandPost", icon: "fa-solid fa-tower-observation", resizable: true },
    actions: unaVezCada({
      hacer(ev, el) { return ACCION[el.dataset.k]?.(); }, ficha(ev, el) { return fromUuidSync(el.dataset.uuid)?.sheet.render({ force: true }); },
      fubar(ev, el) { return setFubar(fubarPool() + Number(el.dataset.n)); }, gasto(ev, el) { return gastarFubar(el.dataset.k); },
      suerte(ev, el) { const a = fromUuidSync(el.dataset.uuid); return el.dataset.n > 0 ? a.gainLucky() : a.system.lucky > 0 ? a.update({ "system.lucky": a.system.lucky - 1 }) : null; },
      ir(ev, el) { this.element.querySelector(`#ws-p-${el.dataset.k}`)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); },
      async empezar() { const b = foundry.utils.mergeObject(vacio(), lee("battle")); await pon("battle", { ...b, on: true, n: 0, da: Math.max(0, suma(b.a)), de: Math.max(0, suma(b.e)) }); }, async acabar() { await pon("battle", { ...lee("battle"), on: false }); },
      dado(ev, el) { const b = lee("battle"), k = el.dataset.k; return pon("battle", { ...b, [k]: Math.max(0, b[k] + Number(el.dataset.n)) }); }, amenaza(ev, el) { return impactoSecundarios(el.dataset.n); },
      marcha(ev, el) { const v = this.viaje(), sk = el.dataset.k; return request({ skill: sk, mod: v[sk], motivo: `${tx(SKILLS[sk].l)}: ${tx(X.TERRAIN[v.t.terrain].l)}, ${tx(X.PACE[v.t.pace].l)}` }); }
    })
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/post.hbs`, scrollable: [""] } };
  viaje() { const v = { terrain: "medium", pace: "patrol", veh: false, ...lee("travel") }, m = X.PACE[v.pace][v.veh ? "veh" : "foot"], [p, i] = X.TERRAIN[v.terrain].pi; return { t: v, perception: p + m.pi[0], infiltrate: i + m.pi[1], v: m.v[v.terrain] }; }
  async _prepareContext() {
    const gm = game.user.isGM, b = foundry.utils.mergeObject(vacio(), lee("battle")), v = this.viaje(), fila = a => ({ uuid: a.uuid, name: a.name, rank: a.system.rank, img: a.img, mio: a.isOwner, bc: a.type === "npc", end: a.system.end, bajo: a.system.end.value <= 1, lucky: a.type === "character" ? Array.from({ length: Math.min(200, a.system.luckyMax) }, (_, i) => i < a.system.lucky) : null, fubar: a.system.fubar, buddy: a.system.buddy, conds: Object.entries(ATTRS).map(([k, x]) => ({ l: tx(x.a), track: tx(x.track), n: a.system.conds[k], niveles: [1, 2, 3].map(q => q <= a.system.conds[k]) })), fx: Object.entries(EFFECTS).filter(([k]) => a.has(k)).map(([k, e]) => ({ l: tx(e.l), i: icono(`fx-${k}`) })) });
    return {
      gm, soldados: jugadores().filter(a => gm || a.testUserPermission(game.user, "LIMITED") || a.hasPlayerOwner).map(fila), secundarios: secundarios().filter(a => gm || a.testUserPermission(game.user, "OBSERVER")).map(fila), fubar: fubarPool(), gastos: Object.entries(FUBAR).map(([k, [n, l]]) => ({ k, n, l: tx(l) })),
      viaje: v.t, mods: { p: R.signo(v.perception), i: R.signo(v.infiltrate) }, vel: v.v >= 1 ? t("KmPerHour", { n: v.v }) : t("HoursPerKm", { n: 1 / v.v }), terrenos: nombres(X.TERRAIN), pasos: nombres(X.PACE),
      b, da: b.da, de: b.de, filas: Object.entries(X.BATTLE).map(([k, [l, max]]) => ({ k, l: tx(l), max, min: k === "other" ? -max : 0, a: b.a[k], e: b.e[k] })), sa: suma(b.a), se: suma(b.e), aliados: tx(LADO.a), eje: tx(LADO.e)
    };
  }
  async _onRender() {
    this.element.querySelectorAll("[data-set]").forEach(i => i.addEventListener("change", () => { const [k, r] = i.dataset.set.split(":"), v = foundry.utils.deepClone(k === "battle" ? foundry.utils.mergeObject(vacio(), lee(k)) : lee(k)); foundry.utils.setProperty(v, r, i.type === "checkbox" ? i.checked : i.type === "number" ? Number(i.value) || 0 : i.value); return pon(k, v); }));
  }
}
let puesto; export const abrirPuesto = () => (puesto ??= new Puesto()).render({ force: true });
export const refrescaPuesto = foundry.utils.debounce(() => { if (puesto?.rendered) puesto.render(); }, 120);
