/** Pruebas: diálogo, tirada, forzar la suerte, oposición y qué hacer con los éxitos. */
import { ATTRS, ID, SKILLS, t, tx } from "./config.mjs";
import * as R from "./rules.mjs";
import { aviso, blancos, boton, campo, casilla, d6s, delegar, esc, fichas, jugadores, leer, lista, mio, numero, pintar, pregunta, publica, repinta, soldado, tira } from "./cards.mjs";

const actorDe = T => fromUuidSync(T.actor);
export const exitos = T => Math.max(0, R.successes(T.dice) - (T.opp?.s ?? 0));
export const sobran = T => Math.max(0, exitos(T) - (T.need || 1) - (T.spent || 0));
export const vale = T => exitos(T) >= (T.need || 1);

/** Datos de la tarjeta a partir del estado guardado. */
export async function pintaTest(T) {
  const a = actorDe(T), s = exitos(T), ok = vale(T), pj = a?.type === "character", forzable = !T.passive && !T.done && T.pushes > T.pushed && R.rerollable(T.dice, true).length > 0, b = [], normal = R.rerollable(T.dice).length;
  if (forzable) {
    if (T.free) b.push({ do: "push", icon: "die", l: t("PushFree"), for: "owner", ones: 1, cls: "ws-fuerte" });
    else if (a?.isNPC || !a) { if (normal) b.push({ do: "push", icon: "die", l: t("PushFubar"), for: "gm", pay: 1 }); }
    else { if (normal) b.push({ do: "push", icon: "die", l: t("Push"), for: "owner", cls: ok ? "" : "ws-fuerte" }); if (R.duds(T.dice)) b.push({ do: "push", icon: "cigarette", l: t("PushLucky"), for: "owner", ones: 1, pay: 1 }); }
  }
  if (!T.opp && !T.done && !T.passive && !["request", "suppression"].includes(T.act?.type) && !(T.attack && T.attack.sup)) b.push({ do: "oppose", icon: "shield", l: t(T.attack?.melee ? "ParryDodge" : "Oppose"), for: "other" });
  if (ok && T.act && !T.done) b.unshift(...(BOTONES[T.act.type]?.(T, s) ?? []));
  if (!ok && T.act && !T.done) b.push(...(FALLOS[T.act.type]?.(T, s) ?? []));
  if (ok && pj && sobran(T) > 0) b.push({ do: "gainLucky", icon: "cigarette", l: t("TakeLucky", { n: sobran(T) }), for: "owner" });
  const sk = SKILLS[T.skill];
  return pintar("chat-test", { T, dice: T.dice.map((v, i) => ({ v, ok: v === 6, dud: v === 1, nuevo: T.fresh?.includes(i) })), s, ok, titulo: T.title, sub: T.sub, pool: T.dice.length, partes: T.parts.filter(p => p.n), necesita: T.need > 1 ? T.need : 0, sobran: ok ? sobran(T) : 0, extra: ok && sobran(T) > 0 && !T.attack ? tx(sk?.x) : "", duds: T.pushed ? 0 : R.duds(T.dice), fubar: T.fubar, notas: [...(T.notes ?? []), NOTAS[T.act?.type]?.(T, s)].filter(Boolean), botones: b.map(boton), actor: a?.name ?? T.name, img: a?.token?.texture?.src ?? a?.img });
}
/** Botones según para qué era la prueba: los añade cada módulo. */
export const BOTONES = {}, FALLOS = {}, NOTAS = {};

/** Modificadores de Agallas contra supresión o estrés (páginas 89 y 113). */
const MORAL = () => `<fieldset class="ws-grupo"><legend>${t("Situation")}</legend>${lista("cob", { 0: t("NoCover"), 1: `${t("LightCover")} +1`, 2: `${t("HeavyCover")} +2` }, 0)}${lista("vis", { 0: t("InSight"), 1: `${t("Obscured")} +1`, 2: `${t("Obscured")} +2`, 3: `${t("OutOfSight")} +3` }, 0)}${lista("ali", { 0: t("NoAllies"), 1: `1 ${t("Ally")} +1`, 2: `2 ${t("Allies")} +2`, 3: `3 ${t("Allies")} +3` }, 0)}${lista("ins", { 0: t("NoInspire"), 1: `${t("Inspired")} +1`, 3: `${t("Inspired")} +3` }, 0)}</fieldset>`;

/**
 * Hace una prueba. o: tags, mod, need, passive, act, attack, title, fast, opposeTo, fixed (partes ya decididas), extraForm, onForm.
 * Devuelve el mensaje, o null si se cancela.
 */
export async function test(actor, skill, o = {}) {
  if (!actor) return void ui.notifications.warn(t("SelectActor"));
  const s = actor.system, sk = SKILLS[skill], tags = o.tags ?? [], cat = o.cat ?? "", mods = R.traitMods(s.mods, { skill, tags, cat });
  if (actor.has("stunned") && !o.passive) ui.notifications.warn(t("StunnedWarn", { n: actor.name }));
  if (actor.has("incapacitated") && o.attack) ui.notifications.warn(t("IncapacitatedWarn", { n: actor.name }));
  const inmune = mods.find(m => m.immune && m.on); if (inmune) { await aviso(actor, tx(sk.l), [t("Immune", { n: inmune.name })], { tono: "bien" }); return { inmune: true }; }
  const moral = skill === "guts" && tags.some(x => ["suppression", "men", "hurt"].includes(x)), ciego = actor.has("blinded");
  const base = [{ l: tx(ATTRS[sk.at].l), n: s.attrs[sk.at] }, { l: tx(sk.l), n: s.skills[skill] }, { l: tx(ATTRS[sk.at].lv[Math.max(0, s.conds[sk.at] - 1)]), n: -s.conds[sk.at] }, ...(o.fixed ?? [])];
  const suma = v => {
    const p = [...base];
    for (const i of [].concat(v.trait ?? [])) p.push({ l: mods[i].name, n: mods[i].dice, m: mods[i] });
    if (v.help) p.push({ l: v.help === "b" ? t("BuddyHelp") : t("Help"), n: v.help === "b" ? 2 : Number(v.help) }); if (v.gear) p.push({ l: t("GearDice"), n: Number(v.gear) }); if (v.mod) p.push({ l: t("Modifier"), n: v.mod });
    for (const [k, l] of [["cob", "Cover"], ["vis", "Visibility"], ["ali", "Allies"], ["ins", "Inspired"]]) if (Number(v[k])) p.push({ l: t(l), n: Number(v[k]) });
    if (v.blind) p.push({ l: t("Blinded"), n: -3 });
    if (o.onForm) p.push(...o.onForm(v)); if (v.lucky) p.push({ l: t("LuckyStrike"), n: 2 }); return p;
  };
  let v = { trait: mods.map((m, i) => (m.on ? i : -1)).filter(i => i >= 0), mod: o.mod ?? 0, ...(o.values ?? {}) };
  if (!o.fast) {
    const usables = Object.fromEntries(mods.map((m, i) => [i, { html: `<b>${m.dice ? R.signo(m.dice) : m.free ? "↻" : m.dmg ? `${R.signo(m.dmg)}<i class="fa-solid fa-burst"></i>` : "•"}</b> ${esc(m.name)}<small>${esc(m.cond)}</small>` }]));
    const f = await pregunta({
      titulo: `${o.title ?? tx(sk.l)} · ${actor.name}`, ok: t("Roll"), icono: "fa-solid fa-dice-six", ancho: 540,
      contenido: `<div class="ws-reserva" aria-live="polite"><strong data-pool>0</strong><span data-partes></span></div>${o.extraForm ?? ""}
        ${mods.length ? `<fieldset class="ws-grupo"><legend>${t("Traits")}</legend>${fichas("trait", usables, v.trait, { tipo: "checkbox", cls: "ws-rasgos" })}</fieldset>` : ""}${moral ? MORAL() : ""}
        <div class="ws-fila">${campo(t("Help"), lista("help", { "": "0", 1: "+1", 2: "+2", 3: "+3", b: t("OnlyBuddy") }, ""))}${campo(t("GearDice"), numero("gear", 0, { min: 0, max: 5 }))}${campo(t("Modifier"), numero("mod", o.mod ?? 0, { min: -10, max: 10 }))}</div>
        <div class="ws-fila">${casilla("lucky", t(actor.isNPC ? "SpendFubarDice" : "SpendLuckyDice", { n: actor.funds }), false, actor.funds ? "" : "disabled")}${ciego ? casilla("blind", t("BlindedTest"), true) : ""}${s.skills[skill] ? "" : `<p class="ws-nota">${t("Unskilled")}</p>`}</div>`,
      render: el => {
        const form = el.querySelector("form") ?? el, pon = () => { const x = leer(form), p = suma(x), n = p.reduce((q, y) => q + y.n, 0), forma = form.querySelector("[data-pool]"); forma.textContent = Math.max(0, n); forma.classList.toggle("ws-cero", n <= 0); form.querySelector("[data-partes]").textContent = p.filter(y => y.n).map(y => `${y.l} ${R.signo(y.n)}`).join(", "); };
        o.render?.(form, pon); form.addEventListener("input", pon); form.addEventListener("change", pon); pon();
      }
    });
    if (!f) return null; v = f;
  }
  const partes = suma(v); let pool = partes.reduce((q, y) => q + y.n, 0), solo = false;
  if (o.check && await o.check(v) === false) return null;
  if (v.lucky && pool - 2 <= 0) { solo = true; partes.splice(-1); pool = 0; }
  if (pool <= 0) { // Con la reserva a cero, un Golpe de Suerte y permiso del DJ dan un dado (página 60).
    if (!solo && !(actor.funds && await confirmaUno())) return void ui.notifications.warn(t("NoDice"));
    pool = 1; solo = true; partes.push({ l: t("PureLuck"), n: 1 });
  }
  if ((v.lucky || solo) && !await actor.payReroll()) return null;
  const elegidos = [].concat(v.trait ?? []).map(i => mods[i]), { r, v: dice } = await d6s(pool), foco = actor.items.find(i => i.type === "talent" && i.system.key === "intenseFocus" && i.system.attr === sk.at);
  const T = { actor: actor.uuid, name: actor.name, skill, title: o.title ?? tx(sk.l), sub: o.sub ?? "", parts: partes.map(({ l, n }) => ({ l, n })), dice, pushed: 0, pushes: s.talents.has("tinkerer") && skill === "tech" && !o.attack ? 2 : 1, passive: !!o.passive, free: elegidos.some(m => m.free), focus: !!foco, need: o.need ?? 1, spent: 0, tags, req: o.req ?? "", act: o.act ?? null, opp: null, notes: o.notes ?? [], attack: o.attack ? await o.attack(v, elegidos) : null };
  await o.after?.(v, T); const m = await publica(actor, await pintaTest(T), { test: T }, { rolls: [r] });
  if (o.opposeTo) await opone(o.opposeTo, { name: `${actor.name}: ${tx(sk.l)}`, s: R.successes(dice) });
  return m;
}
const confirmaUno = () => foundry.applications.api.DialogV2.confirm({ window: { title: t("PureLuck") }, classes: [ID, "ws-dialogo"], rejectClose: false, content: `<p>${t("PureLuckAsk")}</p>` });
const estado = m => foundry.utils.deepClone(m.getFlag(ID, "test"));

/** Fuerza la suerte: repite lo que no sea éxito ni fiasco. Cualquier 1 final da un FUBAR, y solo uno (página 58). */
export async function push(m, { ones = false, pay = false } = {}) {
  const T = estado(m), a = actorDe(T); if (!a || T.pushed >= T.pushes) return;
  if (pay && !await a.payReroll()) return;
  const idx = R.rerollable(T.dice, !!ones), n = idx.length + (T.focus ? 1 : 0); if (!n) return;
  const { r, v } = await d6s(n); idx.forEach((i, k) => { T.dice[i] = v[k]; }); T.fresh = [...idx]; if (T.focus) { T.fresh.push(T.dice.length); T.dice.push(v.at(-1)); }
  T.pushed++; const malos = Math.max(0, R.duds(T.dice) - (T.focus ? 1 : 0));
  if (malos && !T.fubar) { T.fubar = 1; if (a.type === "character") await a.addFubar(); else T.notes.push(t("NpcDud")); }
  return repinta(m, "test", T, pintaTest, [...m.rolls, r]);
}
/** Resta los éxitos de quien se opone. */
async function opone(id, opp) { const m = game.messages.get(id), T = estado(m); T.opp = opp; return repinta(m, "test", T, pintaTest); }
export async function oppose(m) {
  const T = m.getFlag(ID, "test"), a = mio(x => soldado(x) && x.uuid !== T.actor); if (!a) return ui.notifications.warn(t("SelectActor"));
  const melee = T.attack?.melee, skills = melee ? ["nimble", "closeCombat"] : { infiltrate: ["perception"], perception: ["infiltrate"], persuasion: ["guts", "command", "perception"], command: ["guts", "command"] }[T.skill] ?? ["guts", "perception", "calisthenics", "nimble", "closeCombat", "stamina", "command"];
  const dado = melee ? a.items.filter(i => i.type === "weapon" && i.system.cat === "melee") : [];
  const v = await pregunta({ titulo: t(melee ? "ParryDodge" : "Oppose"), ok: t("Next"), contenido: `${fichas("k", Object.fromEntries(skills.map(k => [k, `${melee ? t(k === "nimble" ? "Dodge" : "Parry") : tx(SKILLS[k].l)} · ${a.system.dice[k]}`])), skills[0], { cls: "ws-anchas" })}${melee ? `${campo(t("ParryWith"), lista("w", { "": `${t("Unarmed")} (-2)`, ...Object.fromEntries(dado.map(i => [i.id, `${i.name} (${R.signo(i.system.bonus)})`])) }, dado[0]?.id ?? ""))}<p class="ws-nota">${t(a.isNPC ? "ReactFubar" : a.system.act.fast ? "ReactLucky" : "ReactFast")}</p>` : ""}` }); if (!v) return;
  if (melee) { const libre = v.k === "nimble" && a.system.specs.elusive || a.system.specs.quickToReact > 1; if (!libre && (a.isNPC || a.system.act.fast)) { if (!await a.payReroll()) return; } else if (!libre) await a.acts({ fast: true }); }
  const arma = a.items.get(v.w);
  return test(a, v.k, { opposeTo: m.id, title: melee ? t(v.k === "nimble" ? "Dodge" : "Parry") : undefined, tags: melee ? [v.k === "nimble" ? "dodge" : "parry"] : [], passive: true, fixed: melee && v.k === "closeCombat" ? [{ l: arma?.name ?? t("Unarmed"), n: arma ? arma.system.bonus : -2 }] : [] });
}
export async function gainLucky(m) { const T = estado(m), a = actorDe(T); if (sobran(T) < 1 || !await a.gainLucky()) return; T.spent++; return repinta(m, "test", T, pintaTest); }
export async function cierra(m, nota, gasto = 0) { const T = estado(m); T.done = true; T.spent += gasto; if (nota) T.notes.push(nota); return repinta(m, "test", T, pintaTest); }

/* Peticiones del DJ: estrés, fatiga o cualquier habilidad */
export async function request({ skill = "guts", hits = 0, tipo = "", mod = 0, motivo = "", need = 1, tags = [], passive = false, quien = [] }) {
  return aviso(null, motivo || tx(SKILLS[skill].l), [`<b>${tx(SKILLS[skill].l)}${mod ? ` (${R.signo(mod)})` : ""}</b>${hits ? `. ${t(hits > 1 ? "AutoHits" : "AutoHit", { n: hits })}` : ""}`], { flags: { request: { quien } }, botones: [{ do: "answer", icon: "die", l: t("Roll"), for: "soldier", skill, hits, tipo, mod, need, motivo, tags: [...tags, tipo].filter(Boolean), passive, quien, cls: "ws-fuerte" }] });
}
export async function answer(d, m, ev) {
  const quienes = game.user.isGM ? (canvas.tokens?.controlled ?? []).map(x => x.actor).filter(soldado) : [mio()]; const l = quienes.filter(Boolean); if (!l.length) return ui.notifications.warn(t("SelectActor"));
  const una = !!m.getFlag(ID, "request"), ya = a => una && game.messages.some(x => { const T = x.getFlag(ID, "test"); return T?.req === m.id && T.actor === a.uuid; });
  for (const a of l) if (ya(a)) ui.notifications.info(t("AlreadyAnswered", { n: a.name })); else await test(a, d.skill, { req: m.id, tags: d.tags, mod: d.mod, need: d.need, passive: d.passive, title: d.motivo || undefined, fast: ev?.shiftKey || l.length > 1, act: d.hits ? { type: "request", hits: d.hits, tipo: d.tipo || "hit" } : d.act ?? null });
}
const falta = (T, s) => Math.max(0, T.act.hits - s);
const cobra = (T, s) => { const n = falta(T, s); return n ? [{ do: "takeHits", icon: "wound", l: t("TakeDamage", { n }), for: "owner", cls: "ws-mal" }, ...(T.act.tipo === "hit" ? [] : [{ do: "takeHits", icon: "condition", l: t("OnlyCondition"), for: "gm", solo: 1 }])] : [{ do: "takeHits", icon: "check", l: t("AllCancelled"), for: "owner", cls: "ws-bien" }]; };
BOTONES.request = cobra; FALLOS.request = cobra;
export async function takeHits(m, { solo } = {}) { const T = estado(m), a = actorDe(T), n = falta(T, exitos(T)); if (n) await a.hurt(solo ? 1 : n, { tipo: T.act.tipo, end: !solo }); return cierra(m, n ? t(solo ? "ConditionTaken" : "DamageTaken", { n }) : t("AllCancelled")); }

/* Primeros auxilios, reanimar y estabilizar (páginas 109 a 111) */
const TRACKS = a => Object.fromEntries(Object.entries(ATTRS).filter(([k]) => a.system.conds[k] > 0).map(([k, x]) => [k, `${tx(x.track)}: ${tx(x.lv[a.system.conds[k] - 1])} (-${a.system.conds[k]})`]));
export async function aid(actor, modo) {
  const b = blancos().map(x => x.actor).filter(soldado), otros = [...new Set([...b, ...jugadores()])], quien = Object.fromEntries([...(modo === "stabilize" ? [] : [[actor.uuid, `${actor.name} (${t("Self")})`]]), ...otros.filter(a => a !== actor).map(a => [a.uuid, a.name])]);
  if (!Object.keys(quien).length) return ui.notifications.warn(t("SelectPatient"));
  const sel = b[0]?.uuid ?? Object.keys(quien)[0], v = await pregunta({ titulo: t({ firstaid: "FirstAid", rally: "Rally", stabilize: "Stabilize" }[modo]), ok: t("Next"), contenido: fichas("p", quien, sel, { cls: "ws-anchas" }) }); if (!v) return;
  const p = fromUuidSync(v.p), propio = p === actor, amigo = [p.name, p.system.nickname].filter(Boolean).some(n => actor.system.buddy && actor.system.buddy.includes(n));
  const kit = actor.items.filter(i => i.type === "gear" && (i.system.med || (modo === "stabilize" && i.system.stab)) && (!i.system.uses.max || i.system.uses.value > 0)), kits = Object.fromEntries([["", t("NoKit")], ...kit.map(i => [i.id, `${i.name} +${modo === "stabilize" ? i.system.stab || i.system.med : i.system.med}${i.system.uses.max ? ` (${i.system.uses.value})` : ""}`])]);
  const formKit = campo(t("MedicalGear"), lista("kit", kits, kit[0]?.id ?? "")), conKit = x => { const i = actor.items.get(x.kit); return i ? [{ l: i.name, n: modo === "stabilize" ? i.system.stab || i.system.med : i.system.med }] : []; }, gasta = x => { const i = actor.items.get(x.kit); return i?.system.uses.max ? i.update({ "system.uses.value": i.system.uses.value - 1 }) : null; }, robusto = p.system.talents.has("hardy") ? [{ l: t("Hardy"), n: 1 }] : [];
  if (modo === "stabilize") {
    if (!actor.system.skills.medicalAid) return ui.notifications.warn(t("UnskilledStab"));
    const inj = p.items.find(i => i.type === "injury" && i.system.needsStab && !i.system.stabilized && !i.system.healed); if (!inj && !p.has("bleeding") && !p.system.dying) return ui.notifications.info(t("NothingToStabilize", { n: p.name }));
    return test(actor, "medicalAid", { title: t("Stabilize"), sub: `${p.name}${inj ? `: ${inj.name}` : ""}`, tags: ["stabilize"], fixed: [...(inj?.system.stab ? [{ l: inj.name, n: inj.system.stab }] : []), ...robusto], extraForm: formKit, onForm: conKit, after: gasta, act: { type: "stabilize", p: p.uuid, inj: inj?.id ?? "" } });
  }
  if (modo === "firstaid") {
    if (p.system.treated) return ui.notifications.warn(t("AlreadyTreated", { n: p.name }));
    const que = { end: t("EnduranceLost", { n: p.system.end.max - p.system.end.value }), ...TRACKS(p) }; if (p.system.end.value >= p.system.end.max && Object.keys(que).length === 1) return ui.notifications.info(t("Healthy", { n: p.name }));
    const q = await pregunta({ titulo: t("FirstAid"), ok: t("Next"), contenido: `<p>${t("FirstTarget")}</p>${fichas("q", que, "end", { cls: "ws-anchas" })}` }); if (!q) return;
    const crit = p.items.some(i => i.type === "injury" && !i.system.healed);
    return test(actor, "medicalAid", { title: t("FirstAid"), sub: p.name, tags: ["firstaid", ...(crit ? ["stabilize"] : [])], fixed: robusto, extraForm: formKit, onForm: conKit, after: async x => { await gasta(x); await delegarMarca(p, "treated"); }, act: { type: "heal", p: p.uuid, q: q.q, max: actor.system.skills.medicalAid ? 0 : 1, end: 1 } });
  }
  if (p.system.rallied) return ui.notifications.warn(t("AlreadyRallied", { n: p.name })); if (propio && p.has("incapacitated")) return ui.notifications.warn(t("CantSelfRally"));
  const tr = TRACKS(p); if (!Object.keys(tr).length) return ui.notifications.info(t("NoConditions", { n: p.name })); const peor = Object.keys(tr).sort((x, y) => p.system.conds[y] - p.system.conds[x]), alto = p.system.conds[peor[0]];
  const sk = propio ? ["guts"] : ["command", "persuasion", "medicalAid"].sort((x, y) => actor.system.dice[y] - actor.system.dice[x]);
  const q = await pregunta({ titulo: t("Rally"), ok: t("Next"), contenido: `<p>${t("WorstFirst")}</p>${fichas("q", Object.fromEntries(peor.map(k => [k, { l: tr[k], no: p.system.conds[k] < alto }])), peor[0], { cls: "ws-anchas" })}${fichas("k", Object.fromEntries(sk.map(k => [k, `${tx(SKILLS[k].l)} · ${actor.system.dice[k]}`])), sk[0])}` }); if (!q) return;
  return test(actor, q.k, { title: t("Rally"), sub: propio ? t("Self") : p.name, tags: ["rally", ...(propio ? ["selfrally"] : []), ATTRS[q.q].tipo === "men" ? "rallymental" : "", q.q === "agi" ? "rallyweary" : ""].filter(Boolean), fixed: [{ l: t("Severity"), n: 1 - alto }, ...(amigo ? [{ l: t("Buddy"), n: 1 }] : [])].filter(x => x.n), after: () => delegarMarca(p, "rallied"), act: { type: "heal", p: p.uuid, q: q.q, alto, doble: q.k === "command" && actor.system.specs.frontlineLeader > 1 ? 1 : 0 } });
}
const delegarMarca = (p, k) => (p.isOwner ? p.update({ [`system.${k}`]: true }) : delegar("heal", { uuid: p.uuid, h: {}, marca: k }));
BOTONES.heal = (T, s) => [{ do: "applyHeal", icon: "bandage", l: t("ApplyHealing", { n: T.act.max || s + T.act.doble || s }), for: "owner", cls: "ws-bien" }];
export async function applyHeal(m) {
  const T = estado(m), p = fromUuidSync(T.act.p), s = p.system, total = T.act.max ? 1 : exitos(T) + (T.act.doble ?? 0), h = {}, max = { ...(T.act.end ? { end: s.end.max - s.end.value } : {}), ...Object.fromEntries(Object.keys(ATTRS).map(k => [k, s.conds[k]])) };
  if (total === 1) h[T.act.q] = 1;
  else {
    const filas = Object.entries(max).filter(([k, n]) => n > 0 || k === T.act.q), v = await pregunta({ titulo: t("ApplyHealing", { n: total }), contenido: `<p>${t("SplitHealing", { n: total, q: T.act.q === "end" ? t("Endurance") : tx(ATTRS[T.act.q].track) })}</p>${filas.map(([k, n]) => campo(`${k === "end" ? t("Endurance") : tx(ATTRS[k].track)} (${n})`, numero(k, k === T.act.q ? Math.min(n, total) : 0, { min: 0, max: n }))).join("")}` }); if (!v) return;
    let q = total; for (const [k] of [[T.act.q], ...filas]) if (!(k in h)) { h[k] = Math.min(q, v[k] ?? 0, max[k]); q -= h[k]; }
  }
  const gasto = Math.max(0, Object.values(h).reduce((x, n) => x + n, 0) - 1); await p.heal(h);
  return cierra(m, t("HealedNote", { n: p.name, h: Object.entries(h).filter(([, n]) => n).map(([k, n]) => `${k === "end" ? t("Endurance") : tx(ATTRS[k].track)} ${n}`).join(", ") }), Math.min(gasto, sobran(T)));
}
BOTONES.stabilize = () => [{ do: "applyStab", icon: "bandage", l: t("Stabilize"), for: "owner", cls: "ws-bien" }];
export async function applyStab(m) {
  const T = estado(m), r = await tira("1d3"), usa = Math.min(sobran(T), r.total - 1), n = r.total - usa; await delegar("stabilize", { uuid: T.act.p, inj: T.act.inj }); return cierra(m, t("StabilizedNote", { n: fromUuidSync(T.act.p).name, r: n }), usa);
}
