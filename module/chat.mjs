/** Los botones de las tarjetas: quién los ve y qué hacen. */
import { EFFECTS, ID, t, tx } from "./config.mjs";
import * as T from "./test.mjs";
import * as A from "./attack.mjs";
import * as D from "./damage.mjs";
import { aviso, delegar, GM, mio, soldado } from "./cards.mjs";
import { hazard, battleRoll, scavengeRoll } from "./table.mjs";

const actor = d => fromUuidSync(d.uuid);
export const HACER = {
  push: (d, m) => T.push(m, d), oppose: (d, m) => T.oppose(m), gainLucky: (d, m) => T.gainLucky(m), answer: (d, m, e) => T.answer(d, m, e), takeHits: (d, m) => T.takeHits(m, d), applyHeal: (d, m) => T.applyHeal(m), applyStab: (d, m) => T.applyStab(m),
  damage: (d, m) => A.damage(m), damageFrom: d => D.damageDialog({ ...d.A, ranged: d.A.melee ? 0 : 1 }, d.A.extra ?? 0, null), suppressTest: (d, m, e) => A.suppressTest(d, m, e), crossField: (d, m) => A.crossField(d, m), strayHit: (d, m) => A.strayHit(m), luckyHits: (d, m) => A.luckyHits(m), missed: (d, m) => A.missed(m), smoke: (d, m) => A.smoke(m),
  applyDamage: (d, m) => D.applyDamage(m), rerollDamage: (d, m) => D.rerollDamage(m), rerollCrit: (d, m) => D.rerollCrit(m), chooseCrit: (d, m) => D.chooseCrit(m, d), hurtGuts: (d, m, e) => D.hurtGuts(d, m, e), crewAttack: d => D.crewAttack(d),
  async getSuppressed(d, m) { const a = fromUuidSync(m.getFlag(ID, "test").actor); await a.efecto("suppressed", true); await a.efecto("overwatch", false); return T.cierra(m, t("NowSuppressed")); },
  async grapple(d, m) { const x = m.getFlag(ID, "test"); for (const b of x.attack.targets) { const a = fromUuidSync(b.token)?.actor ?? fromUuidSync(b.uuid); if (a) await (a.isOwner ? a.efecto("grappled", true) : delegar("effect", { uuid: a.uuid, id: "grappled", active: true })); } return T.cierra(m, tx(EFFECTS.grappled.l)); },
  async gunLoaded(d, m) { const v = fromUuidSync(m.getFlag(ID, "test").act.v); if (v?.isOwner) await v.update({ "system.loaded": true }); else await delegar("load", { uuid: v?.uuid }); return T.cierra(m, t("GunReady")); },
  burn: d => hazard({ tipo: "fire", quien: [actor(d)] }), douse: (d, m, e) => T.test(mio() ?? actor(d), "nimble", { title: t("PutOut"), sub: actor(d)?.name, fast: e.shiftKey, act: { type: "douse", p: d.uuid } }),
  async doused(d, m) { const x = m.getFlag(ID, "test"), a = fromUuidSync(x.act.p); await (a.isOwner ? a.efecto("ablaze", false) : delegar("effect", { uuid: a.uuid, id: "ablaze", active: false })); return T.cierra(m, t("FireOut")); },
  scavenge: (d, m) => scavengeRoll(m), battle: () => battleRoll(),
  async medal(d, m) { const a = actor(d), i = a?.items.get(d.i); if (!i || i.system.used) return; await i.update({ "system.used": true }); return aviso(a, i.name, [t("MedalUsed")]); }
};
T.BOTONES.douse = () => [{ do: "doused", icon: "check", l: t("PutOut"), for: "owner", cls: "ws-bien" }];
T.BOTONES.scavenge = (x, s) => [{ do: "scavenge", icon: "knapsack", l: t("RollFinds", { n: s }), for: "owner", cls: "ws-bien" }];

/** Quién ve cada botón. */
const VE = {
  owner: (d, a, m) => (d.uuid ? actor(d)?.isOwner : a ? a.isOwner : m.isOwner), gm: () => game.user.isGM, gmauthor: (d, a, m) => m.isAuthor || game.user.isGM,
  target: (d, a, m) => { const x = m.getFlag(ID, "damage"); return !!(fromUuidSync(x?.token)?.actor ?? fromUuidSync(x?.uuid))?.isOwner || m.isAuthor; },
  other: (d, a) => { const x = mio(q => soldado(q) && q !== a); return game.user.isGM || !!x; }, soldier: d => game.user.isGM || (!d.quien?.length ? !!mio() || game.actors.some(a => a.type === "character" && a.isOwner) : d.quien.some(u => fromUuidSync(u)?.isOwner)),
  reroll: () => game.user.isGM || !!(game.user.character ?? game.actors.find(a => a.type === "character" && a.isOwner))
};
import { HECHO } from "./actions.mjs";
Object.assign(HACER, HECHO);
GM.load = ({ uuid }) => { const v = fromUuidSync(uuid); return v?.type === "vehicle" ? v.update({ "system.loaded": true }).then(() => true) : null; };
export function alPintar(m, el) {
  if (!m.flags?.[ID]) return; el.classList.add("ws-chat"); const T0 = m.getFlag(ID, "test"), a = T0 ? fromUuidSync(T0.actor) : null, usados = m.getFlag(ID, "used") ?? {};
  for (const b of el.querySelectorAll("[data-do]")) {
    const d = JSON.parse(b.dataset.datos || "{}"), k = b.dataset.do, ve = VE[b.dataset.for]; if (ve && !ve(d, a, m)) { b.remove(); continue; } if (b.dataset.once && usados[k]) { b.disabled = true; continue; }
    b.addEventListener("click", async e => {
      e.preventDefault(); if (b.disabled) return; b.disabled = true;
      try { await HACER[k]?.(d, m, e); if (b.dataset.once && m.isOwner) await m.setFlag(ID, "used", { ...usados, [k]: true }); } catch (err) { console.error("War Stories |", err); ui.notifications.error(err.message); } finally { b.disabled = false; }
    });
  }
  for (const g of el.querySelectorAll(".ws-botones")) if (!g.querySelector("button")) g.remove();
  for (const x of el.querySelectorAll("[data-abre]")) x.addEventListener("click", () => fromUuidSync(x.dataset.abre)?.sheet?.render({ force: true }));
}

