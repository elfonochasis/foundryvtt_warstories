/** Documentos: soldados, vehículos y objetos. */
import { ATTRS, EFFECTS, ID, icono, foto, t, tx } from "./config.mjs";
import * as R from "./rules.mjs";
import { FATIGUE } from "./content/tables.mjs";
import { enCola } from "./uno-a-uno.mjs";
import { aviso, delegar, fichas, fubarPool, GM, pregunta, setFubar, tira } from "./cards.mjs";

const nombreActor = { character: "helmet-character", npc: "helmet-npc", vehicle: "vehicle" };
export class WSActor extends Actor {
  static getDefaultArtwork(d) { const img = icono(nombreActor[d.type] ?? "helmet-npc"); return { img, texture: { src: img } }; }
  async _preCreate(d, o, u) {
    if (await super._preCreate(d, o, u) === false) return false;
    const pj = this.type === "character", v = this.type === "vehicle";
    if (!d.prototypeToken) this.updateSource({ prototypeToken: { actorLink: pj || this.system.bc === true, disposition: pj || this.system.bc ? 1 : -1, sight: { enabled: pj }, displayName: 20, displayBars: pj ? 20 : 40, bar1: { attribute: v ? "chassis" : "end" }, texture: { src: this.img } } });
    if (pj && d.system?.end?.value === undefined) this.updateSource({ "system.end.value": 99, "system.lucky": 1 });
  }
  async _onCreate(d, o, u) { super._onCreate(d, o, u); if (game.user.id === u && this.type === "character" && this._source.system.end.value === 99) await this.update({ "system.end.value": this.system.end.max }); }
  getRollData() { const s = this.system; return { ...super.getRollData(), ...(s.attrs ?? {}), ...(s.dice ?? {}) }; }
  get isNPC() { return this.type === "npc"; }
  get gun() { return this.items.filter(i => i.type === "weapon"); }
  has(e) { return this.statuses?.has(e); }
  efecto(id, active = true) { return this.has(id) === active ? null : this.toggleStatusEffect(id, { active }); }

  /**
   * Recibe daño (página 101): baja la Resistencia, impone el primer estado y deja los demás por repartir.
   * tipo: hit, fis (fatiga) o men (estrés). track: dónde va el primero. simple: sin estados, para PNJ corrientes.
   */
  async hurt(n, { track, tipo = "hit", conds = true, end = true } = {}) {
    if (!this.isOwner) return delegar("hurt", { uuid: this.uuid, n, o: { track, tipo, conds, end } });
    n = Math.max(0, Math.min(30, Number(n) || 0)); if (!n) return null;
    const s = this.system, simple = this.isNPC && !s.important && !s.bc && !game.settings.get(ID, "npcConditions");
    if (this.type === "vehicle") return this.update({ "system.chassis.value": Math.max(0, s.chassis.value - n) });
    track ??= tipo === "men" ? "int" : tipo === "fis" ? "agi" : "str";
    const r = R.applyDamage({ end: s.end.value, conds: s.conds, attrs: s.attrs }, n, conds && !simple ? track : null), pend = conds && !simple ? r.pending : 0, cero = (end || r.over) && r.end <= 0;
    const u = { "system.conds": r.conds, "system.pending.n": cero ? 0 : s.pending.n + pend, "system.pending.stress": tipo === "men", "system.treated": false, "system.rallied": false }; if (end || r.over) u["system.end.value"] = r.end;
    await this.update(u); await this.efecto("overwatch", false);
    if (cero) await this.down(tipo);
    return { end: this.system.end.value, down: cero };
  }
  /** Se queda sin Resistencia o sin sitio para más estados. */
  async down(tipo = "hit") {
    const ya = this.has("incapacitated"); await this.efecto("incapacitated", true); if (this.isNPC && !this.system.important && !this.system.bc) await this.vencido();
    if (this.has("bleeding") && !this.system.dying) await this.agoniza("1d6");
    if (ya) return; // Ya estaba fuera: no se avisa ni se tira otra vez la fatiga de combate.
    if (tipo === "men" && !this.isNPC) await this.combatFatigue();
    await aviso(this, t("Incapacitated"), [t("IncapacitatedText")], { tono: "mal" });
  }
  vencido() { const l = game.combat?.combatants?.filter(c => c.actor === this || c.actor?.uuid === this.uuid) ?? []; return Promise.all(l.filter(c => c.isOwner).map(c => c.update({ defeated: true }))); }
  async muere() { await this.efecto("dead", true); await this.vencido(); return aviso(this, t("Killed"), [t("KilledText")], { tono: "mal" }); }
  /** Cuenta atrás hasta la muerte: solo la ve el DJ (página 108). */
  async agoniza(formula) { const r = await tira(formula); await this.update({ "system.dying": r.total }); return aviso(this, t("Dying"), [t("DyingText", { n: r.total })], { tono: "mal", whisper: game.users.filter(u => u.isGM).map(u => u.id) }); }
  /** Asigna un estado pendiente. Si no queda sitio, incapacitado. */
  async cond(k, n) {
    const s = this.system, max = R.maxCond(s.attrs[k]), sube = n > s.conds[k]; if (n > max) return ui.notifications.info(t("TrackFull"));
    const u = { [`system.conds.${k}`]: Math.max(0, n) }; if (sube && s.pending.n) u["system.pending.n"] = Math.max(0, s.pending.n - (n - s.conds[k]));
    await this.update(u);
    if (this.system.pending.n && Object.keys(ATTRS).every(a => this.system.conds[a] >= R.maxCond(this.system.attrs[a]))) { const stress = this.system.pending.stress; await this.update({ "system.pending.n": 0, "system.end.value": 0 }); await this.down(stress ? "men" : "hit"); }
  }
  /** Fatiga de combate: 1d6 más 1 por trauma previo; si ya lo sufre, el siguiente (página 113). */
  async combatFatigue() {
    const r = await tira("1d6"), ya = new Set(this.items.filter(i => i.type === "trauma").map(i => i.system.n)); let n = Math.min(10, r.total + this.system.trauma); while (ya.has(n) && n < 10) n++;
    const [name, d, mods, window, time] = FATIGUE[n - 1];
    await this.createEmbeddedDocuments("Item", [{ type: "trauma", name: tx(name), img: icono("trauma"), system: { n, description: `<p>${tx(d)}</p>`, window: tx(window), time: tx(time), mods: mods.map(([sk, dice]) => ({ sk, dice, cond: tx(name), auto: true })) } }]);
    await this.update({ "system.trauma": this.system.trauma + 1 });
    return aviso(this, t("CombatFatigue"), [`<b>${n}. ${tx(name)}</b>`, tx(d), window ? t("FatigueWindow", { w: tx(window), t: tx(time) }) : ""], { tono: "mal", rolls: [r] });
  }
  /** Cura puntos de Resistencia y estados: {end, str, agi, int, emp}. */
  async heal(h, marca) {
    if (!this.isOwner) return delegar("heal", { uuid: this.uuid, h, marca });
    const s = this.system, u = {}, q = k => Math.max(0, Math.min(10, Number(h[k]) || 0));
    if (q("end")) u["system.end.value"] = Math.min(s.end.max, s.end.value + q("end"));
    for (const k of Object.keys(ATTRS)) if (q(k)) u[`system.conds.${k}`] = Math.max(0, s.conds[k] - q(k));
    if (marca === "treated" || marca === "rallied") u[`system.${marca}`] = true;
    await this.update(u); if (this.system.end.value > 0) { await this.efecto("incapacitated", false); if (this.system.dying && !this.has("bleeding")) await this.update({ "system.dying": 0 }); }
    return true;
  }
  /** Descanso: 1 de Resistencia y 1 estado por hora (página 109). */
  async rest() {
    const s = this.system, abierto = this.items.find(i => i.type === "injury" && i.system.needsStab && !i.system.stabilized && !i.system.healed);
    if (abierto) return ui.notifications.warn(t("RestBlocked", { n: abierto.name }));
    const v = await pregunta({ titulo: t("Rest"), ok: t("Rest"), icono: "fa-solid fa-bed", contenido: `<p>${t("RestText")}</p>${fichas("h", { 1: "1 h", 2: "2 h", 4: "4 h", 6: "6 h", 8: "8 h" }, 1)}` }); if (!v) return;
    let n = Number(v.h); const c = { ...s.conds }, h = { end: Math.min(n, s.end.max - s.end.value) };
    for (; n > 0; n--) { const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; if (!c[k]) break; c[k]--; h[k] = (h[k] ?? 0) + 1; }
    await this.heal(h); return aviso(this, t("Rest"), [t("RestDone", { h: v.h, e: h.end })]);
  }
  /** Un FUBAR para el personaje; a partir de dos van al fondo del DJ (página 59). */
  async addFubar() { const s = this.system; if (this.type === "character" && s.fubar < 2) return this.isOwner ? this.update({ "system.fubar": s.fubar + 1 }) : null; return delegar("fubar", { n: 1 }); }
  async spendLucky(n = 1) { if (this.system.lucky < n) { ui.notifications.warn(t("NoLucky")); return false; } await this.update({ "system.lucky": this.system.lucky - n }); return true; }
  async gainLucky() { if (this.system.lucky >= this.system.luckyMax) return void ui.notifications.info(t("LuckyFull", { n: this.system.luckyMax })) ?? false; await this.update({ "system.lucky": this.system.lucky + 1 }); return true; }
  /** Recurso para repetir o reaccionar: Golpe de Suerte del jugador o FUBAR del DJ. */
  async payReroll() { if (!this.isNPC && this.type !== "vehicle") return this.spendLucky(); if (!game.user.isGM) return false; if (!fubarPool()) { ui.notifications.warn(t("NoFubar")); return false; } await setFubar(fubarPool() - 1); return true; }
  get funds() { return this.type === "character" ? this.system.lucky : game.user.isGM ? fubarPool() : 0; }
  /** Marca acciones gastadas. */
  acts(o) { return this.isOwner && this.system.act ? this.update(Object.fromEntries(Object.entries(o).map(([k, v]) => [`system.act.${k}`, v]))) : null; }
}
const acotado = u => { const a = fromUuidSync(u); return a instanceof Actor ? a : null; };
GM.hurt = ({ uuid, n, o = {} }) => acotado(uuid)?.hurt(n, { track: o.track in ATTRS ? o.track : undefined, tipo: ["hit", "fis", "men"].includes(o.tipo) ? o.tipo : "hit", conds: o.conds !== false, end: o.end !== false });
GM.heal = ({ uuid, h = {}, marca }) => acotado(uuid)?.heal(h, marca);
GM.effect = ({ uuid, id, active }) => (id in EFFECTS && id !== "dead" ? acotado(uuid)?.efecto(id, !!active).then?.(() => true) : null);
GM.lucky = ({ de, a }) => enCola("suerte", async () => { const x = acotado(de), y = acotado(a); if (!x || !y || x.system.lucky < 1 || y.system.lucky >= y.system.luckyMax) return false; await x.update({ "system.lucky": x.system.lucky - 1 }); await y.update({ "system.lucky": y.system.lucky + 1 }); return true; });

export class WSItem extends Item {
  static getDefaultArtwork(d) { return { img: icono({ weapon: "cat-rifle", gear: "gear", specialization: "spec", talent: "talent", injury: "injury", trauma: "trauma", medal: "medal" }[d.type] ?? "gear") }; }
  async _preCreate(d, o, u) {
    if (await super._preCreate(d, o, u) === false) return false;
    if (this.type === "weapon" && !d.img) this.updateSource({ img: icono(`cat-${this.system.cat}`) });
  }
  /** Texto corto para listas. */
  get resumen() { const s = this.system, e = document.createElement("div"); e.innerHTML = s.tier > 1 && s.text2 ? `${s.description} ${s.text2}` : s.description ?? ""; return e.textContent.trim(); }
  async reload() {
    const s = this.system, a = this.actor; if (!s.ammo.max) return;
    if (s.jammed) return ui.notifications.warn(t("JammedWarn", { n: this.name }));
    if (s.ammo.value >= s.ammo.max) return ui.notifications.info(t("AlreadyLoaded", { n: this.name }));
    const suelta = s.ammo.max === 1, lleva = a?.type === "character" && game.settings.get(ID, "trackClips");
    if (lleva && s.ammo.spare < 1) return ui.notifications.warn(t("NoClips", { n: this.name }));
    await this.update({ "system.ammo.value": s.ammo.max, ...(lleva ? { "system.ammo.spare": s.ammo.spare - 1 } : {}) });
    const lenta = ["mg", "rocket", "mortar", "gun", "flamer"].includes(s.cat) && !(a?.system.specs?.loader > 1); if (a?.system.act && game.combat?.started) await a.acts(lenta ? { slow: true } : { fast: true });
    ui.notifications.info(t(suelta ? "LoadedOne" : "Reloaded", { n: this.name }));
  }
}
/** Retrato que toca según el arquetipo, si el actor aún lleva el del sistema. */
export const caraDe = k => (["rifleman", "scout", "medic", "specialist", "leader", "partisan", "correspondent", "tanker"].includes(k) ? foto(`cara-${k}`) : k === "engineer" ? foto("cara-tanker") : "");
