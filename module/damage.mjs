/** Daño: dado, protección, localización, críticos y su aplicación a soldados y vehículos. */
import { ATTRS, COVERS, FACES, ID, LOCS, VLOCS, icono, t, tx } from "./config.mjs";
import * as R from "./rules.mjs";
import { CRITS, STRUCT, VCRITS } from "./content/tables.mjs";
import { aviso, blancos, boton, campo, caras, casilla, d6s, delegar, distancia, fichaDe, fubarPool, GM, lista, nombres, numero, pintar, pregunta, publica, repinta, setFubar, tira } from "./cards.mjs";
import { cierra, test } from "./test.mjs";
import { enCola } from "./uno-a-uno.mjs";

const doc = x => fromUuidSync(x.token)?.actor ?? fromUuidSync(x.uuid);
/** Fichas dentro del radio de una explosión y hasta el doble (página 93). */
function enRadio(A) {
  const c = fromUuidSync(A.targets[0]?.token)?.object; if (!c || !A.blast) return A.targets.map(x => ({ ...x, ring: 0 }));
  return canvas.tokens.placeables.filter(x => x.actor && !x.document.hidden).map(x => ({ uuid: x.actor.uuid, token: x.document.uuid, name: x.name, d: distancia(c, x) })).filter(x => x.d !== null && x.d <= A.blast * 2).sort((a, b) => a.d - b.d).map(x => ({ ...x, ring: x.d > A.blast ? 1 : 0 }));
}
/** Pregunta cómo repartir los éxitos de más y qué protege a cada blanco. */
export async function damageDialog(A, extras = 0, m = null) {
  if (!A.targets?.length) A = { ...A, targets: blancos().map(({ uuid, token, name }) => ({ uuid, token, name })) };
  let l = A.blast ? enRadio(A) : A.targets; if (!l.length) l = [{ uuid: "", token: "", name: t("NoToken") }];
  const maxT = A.blast ? 99 : 1 + extras;
  const fila = (x, i) => { const a = doc(x), v = a?.type === "vehicle", pr = a?.has?.("prone"), cov = v ? a.system.cover : A.blast && pr && a?.system.cover === "none" ? "prone" : a?.system?.cover ?? "none";
    return `<fieldset class="ws-grupo ws-blanco"><legend>${casilla(`on${i}`, x.name, i < maxT)}</legend>${A.blast ? campo(t("Ring"), lista(`ring${i}`, { 0: `≤ ${A.blast} m`, 1: `≤ ${A.blast * 2} m (-3)` }, x.ring ?? 0)) : ""}${A.melee ? "" : campo(t(v ? "HullDownCover" : "Cover"), lista(`cov${i}`, nombres(COVERS), cov))}${v ? campo(t("Facing"), lista(`face${i}`, nombres(FACES), A.face || "front")) : `<div class="ws-fila ws-suelta" data-tooltip="${t("ExposedTip")}"><span class="ws-nota">${t("Exposed")}</span>${Object.entries(LOCS).map(([k, n]) => casilla(`ex${i}${k}`, tx(n), k === "head" && cov !== "prone")).join("")}</div>${a?.type === "character" || a?.system?.important ? campo(t("FirstCondition"), lista(`tr${i}`, Object.fromEntries(Object.entries(ATTRS).map(([k, n]) => [k, tx(n.track)])), "str")) : ""}`}</fieldset>`; };
  const v = await pregunta({ titulo: `${t("RollDamage")} · ${A.name}`, ok: t("RollDamage"), icono: "fa-solid fa-burst", ancho: 520, contenido: `${extras ? `<p>${t("ExtraSplit", { n: extras })}</p><div class="ws-fila">${campo(t("ToDamage"), numero("dmgx", A.blast ? extras : Math.max(0, extras - Math.max(0, Math.min(l.length, maxT) - 1)), { min: 0, max: extras }))}${campo(t("ToInitiative"), lista("ini", { 0: t("No"), 1: t("Yes") }, 0))}</div>` : ""}${campo(t("DamageMod"), numero("mod", 0, { min: -10, max: 10 }))}${l.map(fila).join("")}` });
  if (!v) return;
  const sel = l.map((x, i) => ({ ...x, i })).filter(x => v[`on${x.i}`]), gasto = (v.dmgx || 0) + Number(v.ini || 0) + (A.blast ? 0 : Math.max(0, sel.length - 1)); if (gasto > extras) return ui.notifications.warn(t("TooManyExtras", { n: extras }));
  if (Number(v.ini)) { const T = m?.getFlag(ID, "test"), c = game.combat?.combatants?.find(x => x.actor?.uuid === T?.actor); if (c?.isOwner) await c.setFlag(ID, "extra", (c.getFlag(ID, "extra") ?? 0) + 1); }
  if (m) await cierra(m, t("DamageRolled"), gasto);
  for (const x of sel) await roll(A, x, { mod: v.mod + (v.dmgx || 0) + (A.extra ?? 0), cover: v[`cov${x.i}`] ?? "none", ring: Number(v[`ring${x.i}`] ?? 0), face: v[`face${x.i}`], track: v[`tr${x.i}`], exposed: Object.keys(LOCS).filter(k => v[`ex${x.i}${k}`]) });
}
/** Una tirada de daño completa contra un blanco. */
export async function roll(A, x, o) {
  const a = doc(x), veh = a?.type === "vehicle", adj = A.dmg + (o.mod ?? 0) + (o.ring ? -3 : 0) + (A.closed ?? 0), r = await tira("1d10"), rolls = [r], total = r.total + adj;
  const D = { uuid: x.uuid, token: x.token, name: x.name, by: A.name, die: r.total, adj, total, pts: R.damagePoints(total), ranged: A.ranged ? 1 : 0, blazing: A.blazing ? 1 : 0, veh: veh ? 1 : 0, track: o.track || "str", A: { ...A, targets: [] }, o, notes: [] };
  await resolve(D, a, A, o, rolls); await publica(a, await pintaDamage(D), { damage: D }, { rolls });
}
async function resolve(D, a, A, o, rolls) {
  const veh = !!D.veh, s = a?.system; D.left = D.pts; D.save = null; D.loc = A.called || ""; D.crit = null;
  if (D.pts >= 3 && !D.loc) { const r = await tira("1d10"); rolls.push(r); D.locDie = r.total; const n = r.total + (veh ? 0 : 2 * (A.precise ?? 0)); D.loc = veh ? R.vehicleLocation(n) : R.hitLocation(n); }
  // Con localización, la cobertura solo cuenta si tapa esa parte; el blindaje personal, solo en la suya (páginas 94 a 96).
  const cubre = !D.loc || (veh ? ["locomotion", "engine"].includes(D.loc) : !(o.exposed ?? []).includes(D.loc)), cover = o.cover && o.cover !== "none" && cubre ? o.cover : "none", armor = veh ? s.plate[o.face || "front"] : D.loc && s?.armor ? s.armor[D.loc] ?? 0 : 0;
  D.prot = { cover: cover !== "none" ? tx(COVERS[cover].l) : "", armor, face: veh ? tx(FACES[o.face || "front"]) : "", ap: A.ap };
  if (D.pts > 0) {
    const n = R.protection({ cover, armor, armorHeavy: veh && !s.light, ap: A.ap ?? 0, partial: !(D.loc && cubre && D.pts >= 3) });
    if (n === null) { D.left = 0; D.stopped = 1; }
    else if (n > 0) { const { r, v } = await d6s(n); rolls.push(r); D.save = v; D.left = Math.max(0, D.pts - R.successes(v)); }
  }
  if (D.left >= 3 && a) await critical(D, a, A, rolls);
}
/** Crítico: uno, y otro más por cada punto por encima de 3, a elegir (página 103). */
async function critical(D, a, A, rolls) {
  const veh = !!D.veh, n = 1 + D.left - 3, r = await tira(`${Math.min(12, n)}d10`); rolls.push(r); const previos = veh ? a.system.crits.filter(c => c.loc === D.loc) : [], extra = (veh && D.loc === "locomotion" && previos.some(c => c.n === 2) ? 2 : 0) + (veh ? 0 : A.crit ?? 0);
  const forzado = veh ? Math.max(0, ...previos.map(c => VCRITS[c.loc][c.n - 1][2].next ?? 0)) : 0, l = [...new Set(caras(r).map(x => forzado || Math.max(1, Math.min(10, x + extra))))].sort((x, y) => y - x);
  D.crit = l[0]; D.crits = l;
}
export async function pintaDamage(D) {
  const a = doc(D), c = D.crit ? (D.veh ? VCRITS : CRITS)[D.loc][D.crit - 1] : null, b = [];
  if (!D.applied) {
    if (D.crits?.length > 1) for (const n of D.crits) if (n !== D.crit) b.push({ do: "chooseCrit", l: `${n}. ${tx((D.veh ? VCRITS : CRITS)[D.loc][n - 1][0])}`, n, for: "gmauthor" });
    if (D.left > 0 && a) b.push({ do: "applyDamage", icon: "wound", l: t("ApplyDamage", { n: D.left }), for: "target", cls: "ws-mal" });
    b.push({ do: "rerollDamage", icon: "cigarette", l: t("RerollDamage"), for: "reroll" }); if (D.crit && !D.veh) b.push({ do: "rerollCrit", icon: "cigarette", l: t("RerollCritical"), for: "reroll" });
  }
  return pintar("chat-damage", { D, name: D.name, img: a?.token?.texture?.src ?? a?.img, adj: D.adj ? R.signo(D.adj) : "", nivel: D.pts >= 3 ? t("Critical") : [t("Inconsequential"), t("Minor"), t("Moderate")][D.pts], loc: D.loc ? tx((D.veh ? VLOCS : LOCS)[D.loc]) : "", save: D.save?.map(v => ({ v, ok: v === 6 })), crit: c ? { n: D.crit, name: tx(c[0]), text: tx(c[1]), rec: D.veh ? "" : tx(c[3]) } : null, botones: b.map(boton) });
}
const estado = m => foundry.utils.deepClone(m.getFlag(ID, "damage"));
export async function chooseCrit(m, { n }) { const D = estado(m); D.crit = n; return repinta(m, "damage", D, pintaDamage); }
export async function rerollCrit(m) {
  const quien = pagador(), D = estado(m), a = doc(D), dm = a?.items.find(i => i.type === "talent" && i.system.key === "diehard" && i.system.used < 1) ?? null, gratis = quien === a && dm; if (gratis) await dm.update({ "system.used": 1 }); else if (!quien || !await quien.payReroll()) return;
  const rolls = []; await critical(D, a, D.A, rolls); D.notes.push(gratis ? dm.name : t("Rerolled")); return repinta(m, "damage", D, pintaDamage, [...m.rolls, ...rolls]);
}
export async function rerollDamage(m) {
  const quien = pagador(); if (!quien || !await quien.payReroll()) return; const D = estado(m), a = doc(D), rolls = [], r = await tira("1d10"); rolls.push(r); D.die = r.total; D.total = r.total + D.adj; D.pts = R.damagePoints(D.total); D.notes = [t("Rerolled")]; D.stopped = 0; D.crits = [];
  await resolve(D, a, D.A, D.o, rolls); return repinta(m, "damage", D, pintaDamage, [...m.rolls, ...rolls]);
}
/** Quién gasta el recurso: el DJ, su FUBAR; un jugador, el Golpe de Suerte de su personaje. */
function pagador() { if (game.user.isGM) return { payReroll: pagaDJ }; const a = game.user.character ?? game.actors.find(x => x.type === "character" && x.isOwner); return a ?? null; }
async function pagaDJ() { if (!fubarPool()) { ui.notifications.warn(t("NoFubar")); return false; } await setFubar(fubarPool() - 1); return true; }

/** Aplica el resultado de la tarjeta al blanco y pide lo que venga después. */
export const applyDamage = m => delegar("damage", { id: m.id });
/** Lo aplica el navegador del director activo, en fila: aunque pulsen dos personas a la vez, solo cuenta una. */
GM.damage = ({ id }, user) => enCola(`dano|${id}`, async () => {
  const m = game.messages.get(id); if (!m?.getFlag(ID, "damage")) return null; const D = estado(m), a = doc(D); if (!a || D.applied) return null;
  if (user && !user.isGM && m.author !== user && !a.testUserPermission(user, "OWNER")) return null;
  D.applied = 1; await repinta(m, "damage", D, pintaDamage); return lands(a, D);
});
async function lands(a, D) {
  if (D.veh) return hitVehicle(a, D);
  const s = a.system, simple = a.isNPC && !s.important, facil = simple && game.settings.get(ID, "easyTrack");
  if (facil && D.crit) { await a.hurt(Math.max(D.left, s.end.value), { conds: false }); return true; } // Un PNJ corriente con un crítico queda fuera de combate (página 103).
  if (D.crit && !simple) await a.hurt(D.left, { track: D.track }).then(() => injure(a, D.loc, D.crit)); else await a.hurt(D.left, { track: D.track });
  if (D.blazing && D.left) await a.efecto("ablaze", true);
  if (D.ranged && D.left && !a.has("incapacitated") && !a.has("dead")) {
    if (facil && D.left >= 2) { await a.efecto("suppressed", true); await aviso(a, t("Suppressed"), [t("EasySuppressed")]); }
    else if (a.isNPC && game.user.isGM) await suprimeSiFalla(a, 1 - D.left);
    else await aviso(a, t("Suppression"), [t("HurtGuts")], { botones: [{ do: "hurtGuts", icon: "die", l: t("GutsTest", { n: D.left > 1 ? R.signo(1 - D.left) : "" }), for: "owner", uuid: a.uuid, mod: 1 - D.left, cls: "ws-fuerte" }] });
  }
  return true;
}
const suprimeSiFalla = async (a, mod) => { const m = await test(a, "guts", { tags: ["hurt", "suppression"], mod, fast: true, title: t("Suppression"), act: { type: "suppressed" } }), T = m?.getFlag?.(ID, "test"); if (T && !R.successes(T.dice)) { await a.efecto("suppressed", true); await cierra(m, t("NowSuppressed")); } };
export const hurtGuts = (d, m, ev) => test(fromUuidSync(d.uuid), "guts", { tags: ["hurt", "suppression"], mod: d.mod, title: t("Suppression"), fast: ev?.shiftKey, act: { type: "suppressed" } });

/** Herida crítica: crea el objeto y aplica sus efectos (páginas 104 y 105). */
export async function injure(a, loc, n) {
  const [name, d, fx, rec] = CRITS[loc][n - 1], dado = a.system.specs.thickSkull ?? 0, mods = [], cond = tx(name);
  if (fx.all) mods.push({ sk: "*", dice: fx.all, cond, auto: true }); if (fx.limb) mods.push({ sk: "*str", dice: fx.limb, cond, auto: true }, { sk: "*agi", dice: fx.limb, cond, auto: true }); if (fx.legs || fx.arms) mods.push({ sk: "*", dice: fx.legs ?? fx.arms, cond: t(fx.legs ? "UsesLegs" : "UsesArm"), auto: false });
  const grave = !!(fx.bleed || fx.die || fx.heal || fx.stab || fx.end0 || fx.until || fx.dead || fx.out);
  if (grave || a.type === "character") await a.createEmbeddedDocuments("Item", [{ type: "injury", name: cond, img: icono("injury"), system: { key: `${loc}-${n}`, loc, description: `<p>${tx(d)}</p>`, recovery: tx(rec), until: tx(fx.until), stab: fx.stab ?? 0, needsStab: !!((fx.bleed || fx.die) && !fx.doom), healed: !grave, mods } }]);
  if (fx.dead) return a.muere();
  if (fx.prone && dado < 2) await a.efecto("prone", true); if (fx.bleed) await a.efecto("bleeding", true); if (fx.slow) await a.efecto("slowed", true);
  if (fx.stun && !dado) { const r = await tira(String(fx.stun)); await a.update({ "system.stun": r.total }); await a.efecto("stunned", true); }
  if (fx.phys || fx.ment) { const s = a.system, u = {}; for (const [q, tipo] of [[fx.phys, "fis"], [fx.ment, "men"]]) if (q) { const k = R.trackOrder(tipo).find(x => s.conds[x] < R.maxCond(s.attrs[x])); if (k) u[`system.conds.${k}`] = s.conds[k] + 1; } await a.update(u); }
  if (fx.end0 && a.system.end.value > 0) { await a.update({ "system.end.value": 0, "system.pending.n": 0 }); await a.down("hit"); }
  if (fx.drop) ui.notifications.info(t("DropsItems", { n: a.name })); if (fx.die) await a.agoniza(fx.die);
}
GM.stabilize = async ({ uuid, inj }) => { const a = fromUuidSync(uuid); if (!a) return null; const i = a.items.get(inj); if (i?.type === "injury") await i.update({ "system.stabilized": true }); await a.efecto("bleeding", false); await a.update({ "system.dying": 0 }); return true; };

async function hitVehicle(v, D) {
  await v.hurt(D.left); if (D.crit) await vehicleCritical(v, D.loc, D.crit, D.o?.face); if (v.system.wrecked) await aviso(v, t("Wrecked"), [t("WreckedText")], { tono: "mal" }); return true;
}
export async function vehicleCritical(v, loc, n, face = "front", nivel = 0) {
  const [name, d, fx] = VCRITS[loc][n - 1], s = v.system, u = { "system.crits": [...v.toObject().system.crits, { loc, n }] }, rolls = [], notas = [tx(d)];
  if (fx.chassis) { const r = await tira(fx.chassis); rolls.push(r); u["system.chassis.value"] = Math.max(0, s.chassis.value - r.total); notas.push(t("ChassisLoss", { n: r.total })); }
  if (fx.armor) { const r = await tira(fx.armor); rolls.push(r); u[`system.lost.${face}`] = s.lost[face] + r.total; notas.push(t("ArmorLoss", { n: r.total, f: tx(FACES[face]) })); }
  if (fx.wreck) u["system.chassis.value"] = 0; await v.update(u);
  await aviso(v, `${tx(VLOCS[loc])}: ${n}. ${tx(name)}`, notas, { rolls, tono: "mal", botones: fx.crew ? [{ do: "crewAttack", icon: "burst", l: t("CrewAttack", { n: fx.crew[0], d: R.signo(fx.crew[1]) }), for: "gm", dice: fx.crew[0], dmg: fx.crew[1], uuid: v.uuid }] : [] });
  if (fx.again && nivel < 3) for (const otra of [loc, null]) { const r = await tira(otra ? "1d10" : "2d10"), [x, y] = caras(r), l = otra ?? R.vehicleLocation(y); await vehicleCritical(v, l, x, face, nivel + 1); }
}
/** Ataque de n dados contra tripulantes, escombros o fuego: cada éxito de más suma al daño. */
export async function diceAttack({ dice, dmg = 0, name, targets }) {
  const { r, v } = await d6s(dice), s = R.successes(v); await aviso(null, name, [t("DiceAttack", { n: dice, s })], { rolls: [r] });
  if (s) await damageDialog({ name, dmg, ap: 0, blast: 0, melee: 1, targets }, s - 1);
}
export function crewAttack(d) { const v = fromUuidSync(d.uuid), l = blancos().length ? blancos() : v.system.crew.map(c => fromUuidSync(c.uuid)).filter(Boolean).map(a => ({ uuid: a.uuid, token: fichaDe(a)?.document?.uuid ?? "", name: a.name })); return diceAttack({ dice: d.dice, dmg: d.dmg, name: t("CrewHit"), targets: l.map(({ uuid, token, name }) => ({ uuid, token, name })) }); }
export const structural = async () => { const r = await tira("1d6"); return aviso(null, t("StructuralCritical"), [`<b>${r.total}.</b> ${tx(STRUCT[r.total - 1])}`], { rolls: [r] }); };
