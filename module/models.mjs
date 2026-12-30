import { ATTRS, CATS, COVERS, DIFFICULTY, ID, SHELLS, SKILLS } from "./config.mjs";
import * as R from "./rules.mjs";
const f = foundry.data.fields, { TypeDataModel } = foundry.abstract;
const num = (initial = 0, o = {}) => new f.NumberField({ required: true, nullable: false, integer: true, initial, ...o }), dec = (initial = 0, o = {}) => new f.NumberField({ required: true, nullable: false, initial, min: 0, ...o });
const txt = (initial = "", o = {}) => new f.StringField({ required: true, blank: true, initial, ...o }), si = (initial = false) => new f.BooleanField({ initial }), html = () => new f.HTMLField({ required: true, blank: true, initial: "" });
const por = (keys, g) => new f.SchemaField(Object.fromEntries(keys.map(k => [k, g(k)]))), lista = c => new f.ArrayField(c, { initial: [] }), sch = o => new f.SchemaField(o);
/** Modificador de un rasgo: habilidades, dados, condición y cuándo se marca solo. */
const mod = () => sch({ sk: txt("*"), dice: num(1), cond: txt(), tag: txt(), cats: lista(txt()), auto: si(), dmg: num(), crit: num(), free: si(), immune: si() });

class Soldier extends TypeDataModel {
  static defineSchema() {
    return {
      attrs: por(Object.keys(ATTRS), () => num(3, { min: 0, max: 6 })), skills: por(Object.keys(SKILLS), () => num(0, { min: 0, max: 6 })), conds: por(Object.keys(ATTRS), () => num(0, { min: 0, max: 3 })),
      end: sch({ value: num(4, { min: 0 }), max: num(4, { min: 0 }), adj: num() }), pending: sch({ n: num(0, { min: 0 }), stress: si() }), treated: si(), rallied: si(), trauma: num(0, { min: 0 }),
      lucky: num(0, { min: 0, max: 3 }), fubar: num(0, { min: 0, max: 2 }), act: sch({ slow: si(), fast: si() }), cover: txt("none", { choices: () => Object.keys(COVERS) }), stun: num(0, { min: 0 }), dying: num(0, { min: 0 }), sprint: si(),
      rank: txt(), nickname: txt(), nation: txt("us"), branch: txt(), role: txt(), archetype: txt(), age: num(0, { min: 0 }), buddy: txt(), languages: lista(sch({ name: txt(), level: num(1, { min: 1, max: 2 }) })), flaws: lista(txt()), virtues: lista(txt()), appearance: txt(), bio: html(), notes: html()
    };
  }
  prepareDerivedData() {
    const items = this.parent.items ?? [], de = t => items.filter(i => i.type === t);
    this.specs = Object.fromEntries(de("specialization").filter(i => i.system.key).map(i => [i.system.key, i.system.tier])); this.talents = new Set(de("talent").map(i => i.system.key));
    this.tough = this.talents.has("tough") ? 2 : 0;
    this.prepareEnd();
    this.end.value = Math.min(this.end.value, this.end.max);
    this.mods = [];
    for (const i of items) if (i.system.mods?.length && !(i.type === "injury" && i.system.healed)) for (const m of i.system.activeMods ?? i.system.mods) this.mods.push({ ...m, item: i.id, name: i.name, auto: m.auto || (i.type === "trauma") });
    this.dice = Object.fromEntries(Object.entries(SKILLS).map(([k, s]) => [k, Math.max(0, this.attrs[s.at] + this.skills[k] - this.conds[s.at])]));
    const llevado = items.filter(i => ["gear", "weapon"].includes(i.type) && i.system.carried !== false).map(i => ({ id: i.id, wt: i.system.wt, qty: i.system.qty ?? 1, cap: i.system.cap ?? 0, in: i.system.in }));
    const c = R.load(llevado); this.load = { total: c.total, max: this.attrs.str * 2 + (this.specs.grunt ? 2 : 0), bags: Object.fromEntries(c.bags) }; this.load.over = this.load.total > this.load.max;
    this.armor = { head: 0, torso: 0, arm: 0, leg: 0 };
    for (const i of de("gear")) if (i.system.equipped && i.system.armorLoc) this.armor[i.system.armorLoc] = Math.max(this.armor[i.system.armorLoc], i.system.armorValue);
    this.luckyMax = items.some(i => i.type === "medal" && i.system.key === "dsc") ? 3 : 2;
    this.move = { fast: 10 + (this.specs.runner ? 2 : 0), slow: 20 + (this.specs.runner ? 2 : 0), sprint: 2 + (this.specs.runner ? 4 : 0) + (this.specs.runner > 1 ? 2 : 0) };
    this.condTotal = Object.values(this.conds).reduce((a, b) => a + b, 0);
  }
}
export class CharacterData extends Soldier {
  static defineSchema() { return { ...super.defineSchema(), xp: sch({ value: num(0, { min: 0 }), total: num(0, { min: 0 }) }), created: si() }; }
  prepareEnd() { const d = DIFFICULTY[game.settings?.get(ID, "difficulty")]?.n ?? 1; this.end.max = Math.max(1, R.endurance(this.attrs.str, this.attrs.emp, d) + this.tough + this.end.adj); }
}
/** Enemigos, civiles y secundarios del pelotón. */
export class NpcData extends Soldier {
  static defineSchema() { return { ...super.defineSchema(), bc: si(), important: si(), xp: sch({ value: num(0, { min: 0 }), total: num(0, { min: 0 }) }) }; }
  prepareEnd() { this.end.max = Math.max(1, this.end.max + this.end.adj); }
}
export class VehicleData extends TypeDataModel {
  static defineSchema() {
    return {
      key: txt(), nation: txt("us"), crewSize: num(1, { min: 0 }), handling: num(), speed: sch({ on: num(30, { min: 0 }), off: num(20, { min: 0 }) }), chassis: sch({ value: num(5, { min: 0 }), max: num(5, { min: 0 }) }), deflection: num(), size: num(1), loading: num(), reliability: num(), passengers: num(0, { min: 0 }), light: si(),
      armor: por(["front", "sides", "rear", "under"], () => num(0, { min: 0 })), lost: por(["front", "sides", "rear", "under"], () => num(0, { min: 0 })), crew: lista(sch({ uuid: txt(), post: txt("driver") })), crits: lista(sch({ loc: txt("body"), n: num(2, { min: 1, max: 10 }) })), loaded: si(true), shell: txt("ap", { choices: () => Object.keys(SHELLS) }), hatch: si(true), cover: txt("none", { choices: () => Object.keys(COVERS) }), description: txt(), notes: html()
    };
  }
  prepareDerivedData() {
    const { VCRITS } = game.warstories?.tables ?? {}; const fx = VCRITS ? this.crits.map(c => ({ ...c, fx: VCRITS[c.loc][c.n - 1][2] })) : [];
    this.plate = Object.fromEntries(Object.keys(this.armor).map(k => [k, Math.max(0, this.armor[k] - this.lost[k])]));
    const s = k => fx.reduce((a, c) => a + (c.fx[k] ?? 0), 0), veces = (loc, k) => fx.filter(c => c.loc === loc && c.fx[k]).length;
    this.handlingNow = this.handling + s("handling") + s("all"); this.gunnerMod = s("gunner") + s("all"); this.loaderMod = s("loader") + s("all");
    this.wrecked = this.chassis.value <= 0 || fx.some(c => c.fx.wreck); this.immobile = this.wrecked || fx.some(c => c.fx.immobile) || veces("locomotion", "speed") > 1 || veces("engine", "speed") > 1;
    const mitad = fx.some(c => c.fx.speed) ? 0.5 : 1; this.speedNow = this.immobile ? { on: 0, off: 0 } : { on: this.speed.on * mitad, off: this.speed.off * mitad };
  }
}
class Trait extends TypeDataModel { static defineSchema() { return { key: txt(), description: html() }; } }
export class SpecializationData extends Trait {
  static defineSchema() { return { ...super.defineSchema(), skill: txt("calisthenics", { choices: () => Object.keys(SKILLS) }), tier: num(1, { min: 1, max: 2 }), detail: txt(), text2: txt(), mods: lista(mod()), mods2: lista(mod()) }; }
  get activeMods() { return this.tier > 1 ? [...this.mods, ...this.mods2] : this.mods; }
}
export class TalentData extends Trait { static defineSchema() { return { ...super.defineSchema(), mods: lista(mod()), uses: num(0, { min: 0 }), used: num(0, { min: 0 }), attr: txt() }; } }
export class MedalData extends Trait { static defineSchema() { return { ...super.defineSchema(), used: si() }; } }
export class InjuryData extends Trait { static defineSchema() { return { ...super.defineSchema(), loc: txt("torso"), recovery: txt(), until: txt(), stab: num(), needsStab: si(), stabilized: si(), healed: si(), permanent: si(), mods: lista(mod()) }; } }
export class TraumaData extends Trait { static defineSchema() { return { ...super.defineSchema(), n: num(1), window: txt(), time: txt(), mods: lista(mod()) }; } }
const cosa = () => ({ wt: dec(1), qty: num(1, { min: 0 }), av: num(1, { min: 0 }), in: txt(), carried: si(true) });
export class GearData extends Trait { static defineSchema() { return { ...super.defineSchema(), ...cosa(), cap: num(0, { min: 0 }), uses: sch({ value: num(0, { min: 0 }), max: num(0, { min: 0 }) }), med: num(), stab: num(), equipped: si(true), armorLoc: txt(), armorValue: num(0, { min: 0 }) }; } }
export class WeaponData extends Trait {
  static defineSchema() { return { ...super.defineSchema(), ...cosa(), cat: txt("rifle", { choices: () => Object.keys(CATS) }), nat: txt("com"), bonus: num(), rof: num(0, { min: 0 }), ammo: sch({ value: num(0, { min: 0 }), max: num(0, { min: 0 }), type: txt(), spare: num(0, { min: 0 }) }), range: num(50, { min: 0 }), dmg: num(), blast: num(0, { min: 0 }), qualities: new f.ObjectField({ initial: {} }), equipped: si(true), braced: si(true), scope: si(), apRounds: si(), jammed: si(), damage: num(0, { min: 0 }) }; }
  /** Datos para rules.mjs. */
  get w() { return { cat: this.cat, bonus: this.bonus, rof: this.rof, ammo: this.ammo.max, range: this.range, dmg: this.dmg, blast: this.blast, q: this.qualities, melee: this.cat === "melee" }; }
  get skill() { return this.qualities.tech && this.cat === "grenade" && !this.qualities.thrown ? "tech" : CATS[this.cat].sk; }
}
export const ACTORS = { character: CharacterData, npc: NpcData, vehicle: VehicleData }, ITEMS = { weapon: WeaponData, gear: GearData, specialization: SpecializationData, talent: TalentData, injury: InjuryData, trauma: TraumaData, medal: MedalData };
