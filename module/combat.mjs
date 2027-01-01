/** Combate: cartas de iniciativa del 1 al 10 y lo que pasa solo en cada asalto (páginas 79, 80 y 108). */
import { ID, t } from "./config.mjs";
import { aviso, delegar, GM, soldado } from "./cards.mjs";

const lee = k => game.settings.get(ID, k);
export const dinamica = () => lee("initiative") === "dynamic";
/** Con cartas iguales actúa antes quien lleve menos decimales: el orden en que se robaron. */
export const orden = (a, b) => (a.initiative ?? 99) - (b.initiative ?? 99) || (a.id > b.id ? 1 : -1);
const baraja = () => { const l = Array.from({ length: 10 }, (_, i) => i + 1); for (let i = 9; i > 0; i--) { const j = Math.floor(CONFIG.Dice.randomUniform() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

export class WSCombat extends Combat {
  _sortCombatants(a, b) { return orden(a, b); }
  /** Los PNJ iguales comparten carta, salvo los importantes. */
  grupo(c) { const a = c.actor; return a?.type === "npc" && !a.system.important && !a.system.bc && lee("groupNpcs") ? `g${c.actorId}` : c.id; }
  async rollInitiative(ids) {
    const l = [].concat(ids).map(i => this.combatants.get(i)).filter(c => c?.isOwner); if (!l.length) return this;
    if (!game.user.isGM) { await delegar("cards", { id: this.id, ids: l.map(c => c.id) }); return this; }
    return this.reparte(l);
  }
  async rollAll() { return this.rollInitiative(this.combatants.filter(c => c.initiative === null).map(c => c.id)); }
  async rollNPC() { return this.rollInitiative(this.combatants.filter(c => c.initiative === null && c.isNPC).map(c => c.id)); }
  /** Reparte cartas sin repetir mientras quede baraja. Solo el DJ. */
  async reparte(l) {
    let mazo = [...(this.getFlag(ID, "deck") ?? [])]; const roba = () => { if (!mazo.length) mazo = baraja(); return mazo.pop(); }, carta = new Map(), ups = [], notas = [];
    for (const c of l) {
      const g = this.grupo(c); if (g !== c.id) { const ya = this.combatants.find(x => x !== c && !l.includes(x) && this.grupo(x) === g && x.initiative !== null); if (ya && !carta.has(g)) carta.set(g, ya.initiative); }
      if (!carta.has(g)) {
        const s = c.actor?.system, desarmado = !c.actor?.items?.some(i => i.type === "weapon" && i.system.equipped && !["fist", "knuckles"].includes(i.system.key)), n = 1 + (dinamica() ? c.getFlag(ID, "extra") ?? 0 : 0) + (desarmado ? s?.specs?.lightningStrike ?? 0 : 0), m = Array.from({ length: n }, roba);
        if (n > 1) notas.push(`${c.name}: ${m.join(", ")}`); carta.set(g, Math.min(...m));
      }
      ups.push({ _id: c.id, initiative: carta.get(g), [`flags.${ID}.redrawn`]: false, ...(dinamica() ? { [`flags.${ID}.extra`]: 0 } : {}) });
    }
    const actual = this.combatant?.id; await this.setFlag(ID, "deck", mazo); await this.updateEmbeddedDocuments("Combatant", ups, { turnEvents: false });
    if (this.started && actual && this.turn !== null) { const i = this.turns.findIndex(c => c.id === actual); if (i >= 0 && i !== this.turn) await this.update({ turn: i }, { turnEvents: false }); }
    if (notas.length) ui.notifications.info(t("ExtraCards", { l: notas.join("; ") })); return this;
  }
  async startCombat() { if (game.user.isGM) await this.rollAll(); return super.startCombat(); }
  /** Reflejos rápidos: otra carta, y hay que quedarse la segunda (página 75). */
  async otraCarta(c) { if (c.getFlag(ID, "redrawn")) return ui.notifications.info(t("AlreadyRedrawn")); await this.reparte([c]); return c.setFlag(ID, "redrawn", true); }
  async _onStartRound(ctx) {
    await super._onStartRound?.(ctx);
    // Las cartas se reparten ya en el asalto nuevo. Antes de él, Foundry contaría como jugados los turnos que cambian de sitio.
    if (this.round > 1 && !ctx?.skipped && (dinamica() || this.combatants.some(c => c.getFlag(ID, "extra")))) { await reordena(this); this._reparto = true; }
    if (!lee("automate")) return;
    const vistos = new Set();
    for (const c of this.combatants) { const a = c.actor; if (!a || c.defeated || !soldado(a) || vistos.has(a.uuid)) continue; vistos.add(a.uuid); await asalto(a); }
  }
  async _onStartTurn(c, ctx) {
    if (this._reparto) { if (ctx?.skipped) return; this._reparto = false; c = this.combatant; } // Empieza quien ha sacado la carta más baja, no quien iba primero.
    await super._onStartTurn?.(c, ctx); if (lee("automate") && c?.actor && soldado(c.actor)) await empieza(c.actor);
  }
  async _onEndTurn(c, ctx) { await super._onEndTurn?.(c, ctx); if (lee("automate") && c?.actor && soldado(c.actor)) await acaba(c.actor); }
}
export async function asalto(a) {
  const s = a.system; if (s.act.slow || s.act.fast || s.sprint) await a.update({ "system.act": { slow: false, fast: false }, "system.sprint": false });
  if (a.has("dead")) return;
  if (s.dying > 0) { const n = s.dying - 1; await a.update({ "system.dying": n }); if (!n) return a.muere(); }
  else if (a.has("bleeding") && s.end.value > 0) { await a.hurt(1, { conds: false }); await aviso(a, t("BleedingOut"), [t("BleedingLoss", { n: a.system.end.value })], { tono: "mal" }); }
}
export async function empieza(a) {
  const s = a.system;
  if (a.has("stunned")) await a.update({ "system.act": { slow: true, fast: true } });
  else if (a.has("suppressed") || a.has("slowed")) await a.update({ "system.act.slow": true });
  if (a.has("ablaze")) await aviso(a, t("OnFire"), [t("OnFireText")], { tono: "mal", botones: [{ do: "burn", icon: "flame", l: t("FireAttack"), for: "gm", uuid: a.uuid }, { do: "douse", icon: "running", l: t("PutOut"), for: "soldier", uuid: a.uuid, cls: "ws-fuerte" }] });
  if (s.pending.n) await aviso(a, t("PendingConditions"), [t("PendingText", { n: s.pending.n })]);
}
export async function acaba(a) {
  await a.efecto("suppressed", false);
  if (a.has("stunned")) { const n = Math.max(0, a.system.stun - 1); await a.update({ "system.stun": n }); if (!n) await a.efecto("stunned", false); }
}
const combate = id => game.combats.get(id);
GM.cards = ({ id, ids }) => { const c = combate(id); return c?.reparte([].concat(ids).map(i => c.combatants.get(i)).filter(Boolean)).then(() => true); };
async function reordena(c) {
  if (dinamica()) { await c.setFlag(ID, "deck", []); await c.reparte(c.combatants.filter(x => !x.defeated)); }
  // En iniciativa fija, un éxito de más adelanta dos puestos.
  else for (const x of c.combatants.filter(q => q.getFlag(ID, "extra"))) { const l = [...c.combatants].sort(orden), i = l.indexOf(x), j = Math.max(0, i - 2 * x.getFlag(ID, "extra")); await x.update({ initiative: j === i ? x.initiative : (l[j].initiative ?? 1) - 0.01, [`flags.${ID}.extra`]: 0 }, { turnEvents: false }); }
  const i = Math.max(0, c.turns.findIndex(x => !x.isDefeated)); if (c.turn !== i) await c.update({ turn: i }, { turnEvents: false });
}
/** Iniciativa secreta: los jugadores no ven las cartas ajenas ni el orden de quien no ha actuado. */
export function ocultaOrden(app, el) {
  const c = app.viewed ?? game.combat; el = el instanceof HTMLElement ? el : el?.[0]; if (!c || !el) return;
  const secreto = dinamica() && lee("hideInitiative") && !game.user.isGM && c.started, filas = [...el.querySelectorAll("[data-combatant-id]")];
  for (const f of filas) { const x = c.combatants.get(f.dataset.combatantId), caja = f.querySelector(".token-initiative"); let n = caja?.querySelector(".initiative, span, input"); f.classList.add("ws-carta-fila"); if (!x || !n) continue; const falta = secreto && c.turns.indexOf(x) > c.turn && !x.isOwner;
    if (n.matches("input")) { if (game.user.isGM) { if (x.initiative !== null) n.value = Math.max(1, Math.round(x.initiative)); continue; } const s = document.createElement("span"); s.className = "initiative"; n.replaceWith(s); n = s; } // Desde la 14.371 es un campo.
    n.textContent = x.initiative === null ? "" : falta ? "?" : Math.max(1, Math.round(x.initiative)); if (falta) f.classList.add("ws-tapada"); }
  if (secreto) { const p = filas[0]?.parentElement; filas.filter(f => f.classList.contains("ws-tapada")).sort((a, b) => a.dataset.combatantId.localeCompare(b.dataset.combatantId)).forEach(f => p.append(f)); }
}
