/** Ataques: a distancia, cuerpo a cuerpo, explosivos, supresión, cañones y embestidas. */
import { BANDS, FACES, ID, LOCS, MODES, SHELLS, VLOCS, t, tx } from "./config.mjs";
import * as R from "./rules.mjs";
import { MISSED } from "./content/tables.mjs";
import { aviso, blancos, campo, casilla, distancia, fichaDe, fichas, lista, mio, nombres, numero, soldado, tira } from "./cards.mjs";
import { BOTONES, exitos, FALLOS, sobran, test } from "./test.mjs";
import { damageDialog } from "./damage.mjs";

const PUESTO = { gun: "gunner", mg: "machineGunner" };
/** Quién dispara un arma de un vehículo: el puesto que toca, el comandante o la ficha seleccionada. */
export function tirador(v, cat) { const l = v.system.crew.map(c => ({ ...c, a: fromUuidSync(c.uuid) })).filter(c => c.a); return (l.find(c => c.post === (PUESTO[cat] ?? "gunner")) ?? l.find(c => c.post === "gunner") ?? l[0])?.a ?? null; }

export async function attack(actor, item, { fast = false } = {}) {
  const s = item.system, w = s.w, vehiculo = actor.type === "vehicle" ? actor : null, quien = vehiculo ? tirador(vehiculo, s.cat) : actor;
  if (!quien) return ui.notifications.warn(t("NeedCrew")); if (s.jammed) return ui.notifications.warn(t("JammedWarn", { n: item.name }));
  if (vehiculo && s.cat === "gun" && !vehiculo.system.loaded) return ui.notifications.warn(t("GunNotLoaded"));
  if (vehiculo?.system.wrecked) return ui.notifications.warn(t("Wrecked"));
  if (quien.has("suppressed") && !w.melee) ui.notifications.warn(t("SuppressedWarn", { n: quien.name }));
  return w.melee ? melee(quien, item, fast) : ranged(quien, item, vehiculo, fast);
}

async function melee(actor, item, fast) {
  const s = item.system, w = s.w, puno = s.key === "fist" || s.key === "knuckles", tg = blancos(), blanco = tg[0], tags = ["attack", s.key === "fist" ? "unarmed" : "armed"];
  const cuerpo = `<fieldset class="ws-grupo"><legend>${t("Attack")}</legend><div class="ws-fila ws-suelta">${casilla("elev", `${t("Elevated")} +1`)}${casilla("prone", `${t("ProneTarget")} +1`, blanco?.actor.has("prone"))}${casilla("foc", `${t("FocusedStrike")} +1`)}${casilla("unaware", `${t("Unaware")} +3`)}${actor.system.load.over ? casilla("enc", `${t("Encumbered")} -2`, true) : ""}</div>
    <div class="ws-fila">${campo(t("CalledShot"), lista("called", { "": t("No"), ...nombres(LOCS) }, ""))}${casilla("grapple", t("GrappleTackle"))}</div></fieldset>`;
  return test(actor, "closeCombat", {
    title: item.name, sub: blanco ? `→ ${blanco.name}` : "", tags, cat: "melee", fast, fixed: [{ l: item.name, n: w.bonus }], extraForm: cuerpo,
    onForm: v => [["elev", "Elevated", 1], ["prone", "ProneTarget", 1], ["foc", "FocusedStrike", 1], ["unaware", "Unaware", 3], ["enc", "Encumbered", -2]].filter(([k]) => v[k]).map(([, l, n]) => ({ l: t(l), n })).concat(v.called && !(v.called === "head" && w.q.jab) ? [{ l: t("CalledShot"), n: -5 }] : []),
    act: { type: "attack" }, after: v => actor.acts({ slow: true, ...(v.foc ? { fast: true } : {}) }),
    attack: async (v, m) => ({ melee: 1, item: item.uuid, name: item.name, dmg: w.dmg + m.reduce((q, x) => q + x.dmg, 0), ap: 0, called: v.called || "", grapple: !!v.grapple, targets: tg.map(({ uuid, token, name }) => ({ uuid, token, name })), blast: 0, puno })
  });
}

async function ranged(actor, item, vehiculo, fast) {
  const s = item.system, w = s.w, q = w.q, origen = fichaDe(vehiculo ?? actor), tg = blancos(), d = tg.length && origen ? Math.max(...tg.map(x => distancia(origen, x.obj) ?? 0)) : null, shell0 = vehiculo && s.cat === "gun" ? vehiculo.system.shell : "ap";
  const lanza = !!q.thrown, granada = s.cat === "grenade", ms = granada || ["mortar", "rocket", "gun", "flamer", "mine"].includes(s.cat) ? ["ss"] : R.modes(w), aguila = actor.system.talents.has("eagleEyes") ? 1 : 0, brazo = lanza && actor.system.specs.strongArm ? 1 : 0;
  const mira = s.scope || (actor.isNPC && actor.items.some(i => i.system.key === "scope")), b0 = d === null ? "short" : R.band(d, w, shell0), objV = tg[0]?.actor.type === "vehicle" ? tg[0].actor : null, prone = tg[0]?.actor.has?.("prone"), cat = s.cat;
  if (b0 === "out") ui.notifications.warn(t("OutOfRange", { n: item.name, d: Math.round(d) }));
  const modos = {}; for (const m of ms) { modos[m] = `${tx(MODES[m].l)}${MODES[m].d ? ` +${MODES[m].d}` : ""}`; if (R.canSuppress(m, w)) modos[`${m}-s`] = `${tx(MODES[m].l)}, ${t("suppress")} +${MODES[m].s}`; }
  if (ms[0] === "ss" && ms.length === 1 && ["pistol", "rifle"].includes(cat)) delete modos["ss-s"];
  const rs = R.ranges(w, shell0), alcances = Object.fromEntries(Object.entries(rs).map(([k, m]) => [k, `${tx(BANDS[k].l)} ≤${m} m`])), sinSoporte = q.platform && !vehiculo && !s.braced ? -(q.platform === true ? 2 : q.platform) : 0;
  const cuerpo = `<fieldset class="ws-grupo"><legend>${t("Fire")}</legend>${Object.keys(modos).length > 1 ? fichas("mode", modos, Object.keys(modos)[0], { cls: "ws-modos" }) : `<input type="hidden" name="mode" value="ss">`}
      ${w.ammo ? `<p class="ws-municion" data-ammo></p>` : ""}
      <div class="ws-fila">${campo(t("Range"), lista("band", alcances, b0 === "out" ? "extreme" : b0))}${campo(t("Aim"), lista("aim", { 0: t("No"), 1: `${t("AimFast")} +1`, 2: `${t("AimSlow")} +2`, 3: `${t("AimBoth")} +3` }, 0))}${campo(t("Visibility"), lista("vis", { 0: "0", 1: "-1", 2: "-2", 3: "-3" }, 0))}</div>
      <div class="ws-fila">${campo(t("Obstruction"), lista("obs", { 0: "0", 1: "-1", 2: "-2", 3: "-3" }, 0))}${campo(t("MovingTarget"), lista("mov", { 0: "0", 1: "-1", 2: "-2", 3: "-3" }, 0))}${campo(t("TargetSize"), numero("size", objV ? objV.system.size : 0, { min: -3, max: 3 }))}</div>
      <div class="ws-fila">${campo(t("CalledShot"), lista("called", { "": t("No"), ...nombres(objV ? VLOCS : LOCS) }, ""))}${campo(t("Vulnerable"), lista("vul", { 0: "0", 1: "+1", 2: "+2", 3: "+3" }, 0))}${campo(t("DeclaredTargets"), numero("n", Math.max(1, tg.length), { min: 1, max: 30 }))}</div>
      <div class="ws-fila ws-suelta">${casilla("prone", `${t("ProneTarget")} -1`, prone && !w.blast)}${casilla("camo", `${t("Camouflage")} -1`)}${casilla("eng", `${t("Engaged")} ${cat === "pistol" ? "-1" : "-3"}`, actor.has("engaged"))}${casilla("both", t("BothActions"))}${mira ? casilla("scope", t("UseScope"), b0 !== "short") : ""}${q.blast ? casilla("closed", t("Enclosed")) : ""}</div>
      ${objV ? campo(t("Facing"), lista("face", nombres(FACES), "front")) : ""}${vehiculo && cat === "gun" ? campo(t("Shell"), lista("shell", nombres(SHELLS), shell0)) : ""}${q.spray ? campo(t("Seconds"), numero("sec", 1, { min: 1, max: Math.max(1, Math.min(6, s.ammo.value)) })) : ""}${q.field ? campo(t("SpotterBonus"), numero("spot", 0, { min: 0, max: 12 })) : ""}${q.crew && !vehiculo ? campo(t("MissingCrew"), numero("crew", 0, { min: 0, max: q.crew === true ? 1 : q.crew })) : ""}</fieldset>`;
  const modo = v => { const [m, x] = String(v.mode ?? "ss").split("-"); return { m, sup: x === "s" }; }, tramo = v => v.band ?? (b0 === "out" ? "extreme" : b0);
  const formar = v => {
    const { m, sup } = modo(v), b = tramo(v), p = [], pon = (l, n) => n && p.push({ l, n });
    pon(tx(MODES[m].l), sup ? MODES[m].s : MODES[m].d); pon(t("Range"), R.rangeMod(b, aguila + brazo + (v.scope && b !== "short" ? 1 : 0)));
    if (q.dispersal && !["short", "engaged"].includes(b)) pon(tx(["Dispersión", "Dispersal"]), -1);
    if (m === "ss" && !sup) pon(t("Aim"), Number(v.aim) || 0);
    if (!sup) { pon(t("Visibility"), -Number(v.vis || 0)); pon(t("Obstruction"), -Number(v.obs || 0)); pon(t("MovingTarget"), -Number(v.mov || 0)); if (v.prone) pon(t("ProneTarget"), -1); if (v.camo) pon(t("Camouflage"), -1); if (!v.called) pon(t("TargetSize"), v.size); if (v.n > 1 && (m === "rf" || m === "burst")) pon(t("SeveralTargets"), -1); }
    pon(t("Vulnerable"), Number(v.vul || 0)); if (v.eng) pon(t("Engaged"), cat === "pistol" ? -1 : -3); if (v.called) pon(t("CalledShot"), -5); if (v.face === "front") pon(t("Deflection"), objV.system.deflection);
    pon(t("NoSupport"), sinSoporte); pon(t("SpotterBonus"), v.spot); pon(t("MissingCrew"), -Number(v.crew || 0)); if (cat === "assault" && s.braced && actor.items.some(i => i.system.key === "bipod")) pon(t("Bipod"), 1); if (vehiculo) { pon(t("VehicleDamage"), vehiculo.system.gunnerMod); if (vehiculo.system.key === "sherman" && cat === "gun") pon(t("GyroStabilizer"), 1); }
    const corre = tg[0]?.actor.system.sprint; if (corre) { const z = tg[0].actor.system; pon(t("TargetRunning"), z.talents?.has("sprinter") ? -2 : 0); pon(t("DuckAndWeave"), z.specs?.duckAndWeave > 1 ? -3 : z.specs?.duckAndWeave ? -1 : 0); }
    return p;
  };
  const uso = v => { const { m, sup } = modo(v); return R.ammoUse(w, m, sup, v.sec); };
  return test(actor, s.skill, {
    title: item.name, sub: tg.length ? `→ ${tg.map(x => x.name).join(", ")}${d === null ? "" : ` · ${Math.round(d)} m`}` : "", tags: ["attack", lanza ? "thrown" : ""].filter(Boolean), cat, fast, fixed: [{ l: item.name, n: w.bonus }], extraForm: cuerpo, onForm: formar, values: fast ? { mode: Object.keys(modos)[0], band: b0 === "out" ? "extreme" : b0, prone, n: 1, size: objV?.system.size, face: objV ? "front" : "" } : {},
    render: (form, pon) => {
      const el = form.querySelector("[data-ammo]"), ver = () => { const v = Object.fromEntries(new FormData(form)); v.sec = Number(v.sec) || 1; const u = uso(v), n = u.use === "all" ? s.ammo.value : Math.min(u.use, s.ammo.value); if (el) { el.textContent = t("AmmoUse", { n, v: s.ammo.value, m: s.ammo.max }); el.classList.toggle("ws-mal", s.ammo.value < u.min); } const { m, sup } = modo(v); for (const k of ["aim", "called"]) { const c = form.elements[k]; if (c) { c.disabled = m !== "ss" || sup; if (c.disabled) c.value = k === "aim" ? "0" : ""; } } };
      form.addEventListener("change", () => { ver(); pon(); }); ver();
    },
    check: async v => { if (v.called && ["long", "extreme"].includes(tramo(v)) && !(v.scope && Number(v.aim) >= 2)) { ui.notifications.warn(t("CalledTooFar")); return false; } if (!w.ammo) { if ((granada || cat === "mine") && s.qty < 1) { ui.notifications.warn(t("NoneLeft", { n: item.name })); return false; } return true; } const u = uso(v); if (s.ammo.value < u.min) { ui.notifications.warn(t("NotEnoughAmmo", { n: item.name })); return false; } return true; },
    after: async v => {
      const u = uso(v), { m } = modo(v); if (w.ammo) await item.update({ "system.ammo.value": u.use === "all" ? 0 : Math.max(0, s.ammo.value - u.use) }); else if (granada || cat === "mine") await item.update({ "system.qty": Math.max(0, s.qty - 1) });
      if (vehiculo && cat === "gun") await vehiculo.update({ "system.loaded": false, ...(v.shell ? { "system.shell": v.shell } : {}) });
      await actor.acts({ slow: true, ...(m === "fa" || v.both || Number(v.aim) % 2 === 1 || v.sec > 3 ? { fast: true } : {}) });
    },
    act: { type: "attack" },
    attack: async (v, mods) => {
      const { m, sup } = modo(v), b = tramo(v), sh = SHELLS[v.shell ?? "ap"] ?? {}, disp = q.dispersal && b !== "short" ? -1 : 0;
      return {
        item: item.uuid, name: item.name, mode: m, sup, both: m === "fa" || !!v.both, band: b, ap: R.apOf(w, { shell: v.shell ?? "ap", band: b, special: s.apRounds }), called: v.called || "", n: v.n || 1, face: v.face || "", closed: v.closed ? (q.concussive ? 2 : 1) : 0, blazing: !!(q.blazing || sh.blazing), smoke: !!q.smoke, terrifying: q.terrifying === true ? 1 : q.terrifying || 0,
        blast: sh.sinBlast ? 0 : v.shell === "he" ? sh.blast : w.blast, dmg: w.dmg + disp + (sh.dmg ?? 0) + (q.spray ? v.sec || 1 : 0) + mods.reduce((x, y) => x + y.dmg, 0), crit: mods.reduce((x, y) => x + (y.crit ?? 0), 0), precise: actor.system.talents.has("precise") ? Number(v.aim) || 0 : 0, explosive: !!q.blast, targets: tg.map(({ uuid, token, name }) => ({ uuid, token, name })), from: origen?.document?.uuid ?? ""
      };
    }
  });
}

BOTONES.attack = (T, s) => {
  const A = T.attack; if (A.sup) { const x = R.suppression(s, A.mode, A.both); return [{ do: "suppressTest", icon: "suppressed", l: t("GutsTest", { n: R.signo(x.guts) || "" }), for: "soldier", mod: x.guts, cls: "ws-fuerte" }, ...(x.field ? [{ do: "crossField", icon: "running", l: t("CrossField", { n: x.nimble }), for: "soldier", need: x.nimble }] : []), { do: "luckyHits", icon: "cigarette", l: t("LuckyHits"), for: "owner" }]; }
  if (A.grapple) return [{ do: "grapple", icon: "grappled", l: t("ApplyGrapple"), for: "owner", cls: "ws-fuerte" }];
  if (A.smoke) return [{ do: "smoke", icon: "smoke", l: t("RollSmoke"), for: "owner" }];
  return [{ do: "damage", icon: "burst", l: t("RollDamage"), for: "owner", cls: "ws-fuerte" }];
};
FALLOS.attack = T => (T.attack.explosive && !T.attack.sup ? [{ do: "missed", icon: "burst", l: t("WhereDoesItLand"), for: "owner" }] : []);
export const suppressTest = (d, m, ev) => conSeleccion(a => test(a, "guts", { tags: ["suppression"], mod: d.mod, title: t("Suppression"), fast: ev.shiftKey || a.isNPC, act: { type: "suppressed" } }), m);
const conSeleccion = async (f, m) => {
  const b = (m.getFlag(ID, "test")?.attack?.targets ?? []).map(x => fromUuidSync(x.token)?.actor ?? fromUuidSync(x.uuid)).filter(a => a?.isOwner && soldado(a)), sel = (canvas.tokens?.controlled ?? []).map(x => x.actor).filter(a => a?.isOwner && soldado(a)), l = sel.length ? sel : b.length ? b : [mio()].filter(Boolean);
  if (!l.length) return ui.notifications.warn(t("SelectActor")); for (const a of new Set(l)) await f(a);
};
/** Falla Agallas: suprimido al momento. */
FALLOS.suppressed = () => [{ do: "getSuppressed", icon: "suppressed", l: t("BecomeSuppressed"), for: "owner", cls: "ws-mal" }];
export const crossField = (d, m) => conSeleccion(a => test(a, "nimble", { tags: ["field"], need: d.need, title: t("FieldOfFire"), act: { type: "field" } }), m);
FALLOS.field = () => [{ do: "strayHit", icon: "burst", l: t("StrayBullet"), for: "owner", cls: "ws-mal" }];
export const strayHit = m => { const T = m.getFlag(ID, "test"), a = fromUuidSync(T.actor); return damageDialog({ name: t("StrayBullet"), dmg: 1, ap: 0, blast: 0, ranged: 1, targets: [{ uuid: a.uuid, token: fichaDe(a)?.document?.uuid ?? "", name: a.name }] }, 0, null); };
export async function missed(m) {
  const T = m.getFlag(ID, "test"), r = await tira("1d6"), n = r.total; const A = { ...T.attack, dmg: T.attack.dmg - 3, targets: [], called: "" };
  return aviso(fromUuidSync(T.actor), t("WhereDoesItLand"), [`<b>${n}.</b> ${tx(MISSED[n - 1])}`], { rolls: [r], botones: n === 1 || n === 6 ? [{ do: "damageFrom", icon: "burst", l: t("RollDamage"), for: "gm", A }] : [] });
}
/** Impactos fortuitos al suprimir, regla opcional (página 89). */
export async function luckyHits(m) {
  const T = m.getFlag(ID, "test"), a = fromUuidSync(T.actor), s = exitos(T); if (!await a.payReroll()) return; const r = await tira(`${s}d6`), n = R.successes(r.dice[0].results.map(x => x.result));
  return aviso(a, t("LuckyHits"), [t(n ? "LuckyHitsYes" : "LuckyHitsNo", { n })], { rolls: [r], botones: n ? [{ do: "damageFrom", icon: "burst", l: t("RollDamage"), for: "owner", uuid: a.uuid, A: { ...T.attack, sup: false, dmg: 1, crit: 0, extra: n - 1 } }] : [] });
}
export async function smoke(m) { const r = await tira("3d3"), v = r.dice[0].results.map(x => x.result); return aviso(fromUuidSync(m.getFlag(ID, "test").actor), t("Smoke"), [t("SmokeText", { a: v[0], b: v[1], c: v[2] })], { rolls: [r] }); }
export const damage = m => { const T = m.getFlag(ID, "test"); return damageDialog({ ...T.attack, ranged: T.attack.melee ? 0 : 1 }, sobran(T), m); };

/** Cargar el cañón de un vehículo con Armas pesadas (reglas avanzadas, página 131) o de oficio. */
export async function loadGun(v) {
  const s = v.system; if (s.loaded) return ui.notifications.info(t("AlreadyLoaded", { n: v.name }));
  if (!game.settings.get(ID, "advancedVehicles")) { await v.update({ "system.loaded": true }); return aviso(v, t("LoadGun"), [t("GunReady")]); }
  const a = s.crew.map(c => ({ ...c, a: fromUuidSync(c.uuid) })).find(c => c.post === "loader" && c.a)?.a ?? mio(); if (!a) return ui.notifications.warn(t("NeedCrew"));
  return test(a, "heavyWeapons", { title: t("LoadGun"), sub: v.name, tags: ["load"], fixed: [{ l: t("Loading"), n: s.loading }, { l: t("VehicleDamage"), n: s.loaderMod }], act: { type: "load", v: v.uuid } });
}
BOTONES.load = () => [{ do: "gunLoaded", icon: "check", l: t("GunReady"), for: "owner", cls: "ws-bien" }];
/** Conducir: maniobra o embestida (página 126). */
export async function drive(v, ram = false) {
  const s = v.system, a = s.crew.map(c => ({ ...c, a: fromUuidSync(c.uuid) })).find(c => c.post === "driver" && c.a)?.a ?? mio(); if (!a) return ui.notifications.warn(t("NeedCrew")); if (s.immobile) return ui.notifications.warn(t("Immobilized"));
  const h = a.system.specs.expertOperator ? Math.max(0, s.handlingNow) : s.handlingNow, tg = blancos();
  return test(a, "operate", { title: t(ram ? "Ram" : "Maneuver"), sub: v.name, tags: ["drive"], fixed: [{ l: t("Handling"), n: h }], ...(ram ? { act: { type: "attack" }, attack: async () => ({ melee: 1, name: t("Ram"), item: "", dmg: s.size, ap: 0, blast: 0, called: "", targets: tg.map(({ uuid, token, name }) => ({ uuid, token, name })) }) } : {}) });
}
