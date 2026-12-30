/** Lo que se puede hacer desde la hoja además de atacar: acciones, talentos, avances y Golpes de Suerte. */
import { ATTRS, ID, SKILLS, XP, t, tx } from "./config.mjs";
import * as R from "./rules.mjs";
import { aviso, blancos, campo, confirma, d6s, delegar, esc, fichas, GM, jugadores, pregunta, soldado, tira } from "./cards.mjs";
import { aid, BOTONES, cierra, NOTAS, test } from "./test.mjs";
import { porTipo } from "./packs.mjs";

const reaccion = async (a, msg) => { const libre = a.system.specs.quickToReact > 1; if (a.system.act.fast && !libre && !await a.payReroll()) return false; if (!libre && !a.system.act.fast) await a.acts({ fast: true }); await aviso(a, t("Reaction"), [msg]); return true; };
/** Acciones: [icono, qué hacen, lenta | rápida | gratuita]. El texto sale de WS.Act.<clave>. */
export const ACCIONES = {
  sprint: ["running", "test", a => { if (a.system.load.over) return ui.notifications.warn(t("CantSprint")); if (a.system.sprint) return ui.notifications.info(t("AlreadySprinted")); return test(a, a.system.dice.nimble > a.system.dice.calisthenics ? "nimble" : "calisthenics", { title: t("Act.sprint"), tags: ["sprint"], act: { type: "sprint", m: a.system.move.sprint }, after: () => a.update({ "system.sprint": true }) }); }],
  moveFast: ["footprint", "fast", a => a.acts({ fast: true }).then(() => aviso(a, t("Act.moveFast"), [t("MoveText", { n: a.has("slowed") ? a.system.move.fast / 2 : a.system.move.fast })]))],
  moveSlow: ["footprint", "slow", a => a.acts({ slow: true }).then(() => aviso(a, t("Act.moveSlow"), [t("MoveText", { n: a.has("slowed") ? a.system.move.slow / 2 : a.system.move.slow })]))],
  prone: ["falling", "fast", async a => { const e = !a.has("prone"); await a.acts({ fast: true }); return a.efecto("prone", e); }],
  overwatch: ["crosshair", "fast", async a => { if (a.system.act.slow) return ui.notifications.warn(t("NeedSlow")); await a.acts({ fast: true }); return a.efecto("overwatch", true); }],
  dirt: ["shield", "react", async a => { if (await reaccion(a, t("DirtText"))) await a.efecto("prone", true); }],
  cover: ["brick-wall", "react", a => reaccion(a, t("CoverText"))],
  firstaid: ["first-aid-kit", "test", a => aid(a, "firstaid")], rally: ["shouting", "test", a => aid(a, "rally")], stabilize: ["bandage-roll", "test", a => aid(a, "stabilize")],
  order: ["whistle", "test", a => (a.system.skills.command ? test(a, "command", { title: t("Act.order"), tags: ["order"], act: { type: "order" }, after: () => a.acts({ fast: true }) }) : ui.notifications.warn(t("NeedCommand")))],
  plan: ["treasure-map", "test", a => test(a, "command", { title: t("Act.plan"), tags: ["order"], act: { type: "plan" }, after: () => a.acts({ slow: true }) })],
  free: ["breaking-chain", "test", a => test(a, a.system.dice.closeCombat > a.system.dice.calisthenics ? "closeCombat" : "calisthenics", { title: t("Act.free"), act: { type: "free" } })],
  coup: ["dog-tag", "slow", rematar], scavenge: ["knapsack", "test", async a => (await import("./table.mjs")).rebuscar(a)], rest: ["night-sleep", "free", a => a.rest()]
};
NOTAS.sprint = (T, s) => t("SprintDistance", { n: s * T.act.m }); NOTAS.order = (T, s) => (s ? t("OrderText", { n: s }) : ""); NOTAS.plan = (T, s) => (s ? t("PlanText") : "");
BOTONES.free = () => [{ do: "freed", icon: "check", l: t("Act.free"), for: "owner", cls: "ws-bien" }]; BOTONES.unjam = () => [{ do: "unjammed", icon: "check", l: t("ClearJam"), for: "owner", cls: "ws-bien" }];
export const HECHO = {
  async freed(d, m) { await fromUuidSync(m.getFlag(ID, "test").actor).efecto("grappled", false); return cierra(m, t("Freed")); },
  async unjammed(d, m) { const i = fromUuidSync(m.getFlag(ID, "test").act.i); await i?.update({ "system.jammed": false }); return cierra(m, t("JamCleared", { n: i?.name })); }
};
export const desatascar = i => test(i.actor, "tech", { title: t("ClearJam"), sub: i.name, tags: ["repair"], act: { type: "unjam", i: i.uuid }, after: () => i.actor.acts({ slow: true }) });

/** Golpe de gracia: hay que fallar una tirada de Empatía a secas (página 104). */
async function rematar(a) {
  const b = blancos().map(x => x.actor).find(x => soldado(x) && x.has("incapacitated")); if (!b) return ui.notifications.warn(t("CoupTarget"));
  if (!await confirma(t("Act.coup"), t("CoupAsk", { n: esc(b.name) }))) return; const libre = a.system.talents.has("killer"), { r, v } = await d6s(a.system.attrs.emp), pasa = !libre && R.successes(v) > 0;
  await a.acts({ slow: true }); await aviso(a, t("Act.coup"), [t(pasa ? "CoupCant" : "CoupDone", { n: b.name })], { rolls: libre ? [] : [r], tono: "mal" }); if (pasa) return;
  await (b.isOwner ? b.muere() : delegar("kill", { uuid: b.uuid })); if (a.type === "character") await a.hurt(1, { track: "emp", tipo: "men" });
}
GM.kill = async ({ uuid }) => { const a = fromUuidSync(uuid); if (!a || !await confirma(t("Act.coup"), t("CoupGM", { n: esc(a.name) }))) return false; await a.muere(); return true; };

/** Usa un talento con usos o cuenta para qué sirve en el chat. */
export async function usar(i) {
  const a = i.actor, s = i.system, k = s.key, img = i.img;
  if (i.type === "talent" && s.uses) {
    if (s.used >= s.uses) return ui.notifications.info(t("AlreadyUsed", { n: i.name })); const tipo = { ironWill: "men", secondWind: "fis" }[k]; let rolls = [], lineas = [i.resumen];
    if (tipo) { const r = await tira("1d3"), c = { ...a.system.conds }, h = {}, ks = R.trackOrder(tipo); if (!ks.some(x => c[x])) return ui.notifications.info(t("NoConditions", { n: a.name })); for (let n = r.total; n > 0; n--) { const x = ks.sort((p, q) => c[q] - c[p])[0]; if (!c[x]) break; c[x]--; h[x] = (h[x] ?? 0) + 1; } await a.heal(h); rolls = [r]; lineas = [Object.entries(h).map(([x, n]) => `${tx(ATTRS[x].track)} -${n}`).join(", ")]; }
    await i.update({ "system.used": s.used + 1 }); return aviso(a, i.name, lineas, { rolls, img });
  }
  if (i.type === "medal") { if (s.used) return ui.notifications.info(t("AlreadyUsed", { n: i.name })); if (!["honor", "dsc"].includes(k)) await i.update({ "system.used": true }); }
  if (i.type === "gear" && s.uses.max) { if (!s.uses.value) return ui.notifications.warn(t("NoneLeft", { n: i.name })); await i.update({ "system.uses.value": s.uses.value - 1 }); }
  return aviso(a, i.name, [esc(i.resumen)]);
}
/** Qué hacer con un Golpe de Suerte fuera de una tarjeta. */
export async function gastarSuerte(a) {
  const otros = jugadores().filter(x => x !== a), o = { ...(a.has("suppressed") ? { suppression: t("LuckyUse.suppression") } : {}), react: t("LuckyUse.react"), plot: t("LuckyUse.plot"), ...(otros.length ? { give: t("LuckyUse.give") } : {}) };
  if (!a.system.lucky) return ui.notifications.warn(t("NoLucky"));
  const v = await pregunta({ titulo: t("LuckyStrikes"), ok: t("Spend"), icono: "fa-solid fa-smoking", contenido: `${fichas("k", o, Object.keys(o)[0], { cls: "ws-anchas" })}${otros.length ? campo(t("GiveTo"), `<select name="a">${otros.map(x => `<option value="${x.uuid}">${esc(x.name)}</option>`).join("")}</select>`) : ""}<p class="ws-nota">${t("LuckyElsewhere")}</p>` }); if (!v) return;
  if (v.k === "give") { const r = await delegar("lucky", { de: a.uuid, a: v.a }); return r ? aviso(a, t("LuckyStrikes"), [t("LuckyGiven", { n: esc(fromUuidSync(v.a)?.name) })]) : ui.notifications.warn(t("LuckyRefused")); }
  if (!await a.spendLucky()) return; if (v.k === "suppression") await a.efecto("suppressed", false).then(() => a.acts({ slow: false })); if (v.k === "react") await a.acts({ fast: false }); return aviso(a, t("LuckyStrikes"), [o[v.k]]);
}

/** Gasta experiencia (página 52). Los secundarios no pasan de su atributo ni aprenden talentos (página 53). */
export async function avanzar(a) {
  const s = a.system, px = s.xp.value, bc = a.type === "npc", op = [], pon = (g, id, l, c, no = "") => op.push({ g, id, l, c, no: no || (c > px ? t("NeedXP", { n: c }) : "") });
  for (const [k, x] of Object.entries(SKILLS)) { const n = s.skills[k], c = R.skillCost(n, s.attrs[x.at]); if (n < 5 && !(bc && c > XP.skill)) pon("skill", k, `${tx(x.l)} ${n} → ${n + 1}`, c); }
  const mias = new Map(a.items.filter(i => i.type === "specialization").map(i => [i.system.key, i])); for (const i of mias.values()) if (i.system.tier < 2) pon("tier", i.id, `${i.name} II`, XP.spec2);
  for (const d of await porTipo("specialization")) if (!mias.has(d.system.key) || ["areaOfKnowledge", "language"].includes(d.system.key)) pon("spec", d.system.key, `${d.name} (${tx(SKILLS[d.system.skill].l)})`, XP.spec1, s.skills[d.system.skill] ? "" : t("NeedSkill"));
  if (!bc && s.talents.size < 3) for (const d of await porTipo("talent")) if (!s.talents.has(d.system.key)) pon("talent", d.system.key, d.name, XP.talent);
  const T = { skill: "Skills", tier: "TierTwo", spec: "Specializations", talent: "Talents" };
  const v = await pregunta({ titulo: `${t("Advance")} · ${a.name}`, ancho: 620, ok: t("Buy"), icono: "fa-solid fa-star", contenido: `<p class="ws-px"><b>${px}</b> ${t("XPAvailable")}</p>${Object.entries(T).map(([g, l]) => { const x = op.filter(o => o.g === g); return x.length ? `<fieldset class="ws-grupo"><legend>${t(l)}</legend>${fichas("k", Object.fromEntries(x.map(o => [`${g}:${o.id}`, { html: `${esc(o.l)} <b>${o.c}</b>`, no: !!o.no, tip: o.no }])), "")}</fieldset>` : ""; }).join("")}` });
  if (!v?.k) return; const [g, id] = v.k.split(":"), o = op.find(x => x.g === g && x.id === id); if (!o || o.no) return;
  if (g === "skill") await a.update({ [`system.skills.${id}`]: s.skills[id] + 1 }); else if (g === "tier") await a.items.get(id).update({ "system.tier": 2 }); else { const { itemsPorClave } = await import("./packs.mjs"); await a.createEmbeddedDocuments("Item", await itemsPorClave([id])); }
  await a.update({ "system.xp.value": px - o.c }); return aviso(a, t("Advance"), [`${esc(o.l)} <b>-${o.c}</b>`], { tono: "bien" });
}
