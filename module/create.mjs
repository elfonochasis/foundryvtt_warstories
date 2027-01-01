/** Alistamiento: crea un personaje por arquetipo (página 23) o por trayectoria (páginas 28 a 47). */
import { ATTRS, DIFFICULTY, ID, NATIONS, RUTA, SKILLS, foto, t, tx } from "./config.mjs";
import { endurance } from "./rules.mjs";
import * as P from "./content/people.mjs";
import { aviso, confirma, jugadores, tira } from "./cards.mjs";
import { caraDe } from "./actor.mjs";
import { itemsPorClave, porTipo } from "./packs.mjs";
import { deFabrica } from "./plates.mjs";
import { unaVezCada } from "./uno-a-uno.mjs";
import { t as tr } from "./i18n.mjs";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const K = Object.keys(ATTRS), SK = Object.keys(SKILLS), dado = async n => (await tira(`1d${n}`)).total, uno = l => (l ? tx(l[0] ?? l) : "");
const nuevo = () => ({ modo: "arch", arch: "rifleman", nat: "us", branch: "airborne", key: "", attrs: { str: 3, agi: 3, int: 3, emp: 3 }, lv: {}, traits: [], up: -1, upEv: -1, upSk: {}, pw: [{ c: -1, j: -1, e: -1, sk: {}, trait: "" }], war: -1, warRole: -1, warTank: false, warSk: {}, warSpec: "", detail: {}, focus: "", langs: "", flaw: "", virtue: "", buddy: "", look: "", name: "", nick: "", rank: "", age: 0, gear: null });
/** Comprobaciones puras, para poder probarlas. */
export const claves = s => (s.modo === "arch" ? P.ARCHETYPES.find(a => a.key === s.arch).keyAttrs : s.up >= 0 && s.upEv >= 0 ? P.UPBRINGING[s.up].ev[s.upEv].at : []);
export const aerotransportado = s => s.branch === "airborne" && (s.modo === "life" ? s.war === 0 : P.ARCHETYPES.find(a => a.key === s.arch).branches.includes("airborne"));
export const puntosAttr = s => 15 - (s.modo === "life" ? s.pw.length - 1 : 0);
export function habilidades(s) {
  const r = Object.fromEntries(SK.map(k => [k, 0])), suma = o => { for (const [k, n] of Object.entries(o)) r[k] += n; };
  if (s.modo === "arch") for (const [k, n] of Object.entries(s.lv)) r[k] = Number(n) || 0; else { suma(s.upSk); suma(s.warSk); for (const x of s.pw) { suma(x.sk); if (x.c >= 0 && x.j >= 0) r[P.PREWAR[x.c].jobs[x.j].sk]++; } }
  return r;
}
const total = o => Object.values(o).reduce((a, b) => a + b, 0);
const LV = [0, 3, 2, 1]; // De nivel 1 hay tres; de nivel 2, dos; de nivel 3, una.
export function fallos(s) {
  const f = [], a = s.attrs, key = claves(s), sk = habilidades(s), min = aerotransportado(s) ? 3 : 2;
  if (total(a) !== puntosAttr(s)) f.push(["attrs", "FixAttrs", { n: puntosAttr(s) - total(a) }]); if (K.some(k => a[k] < min)) f.push(["attrs", "FixMin", { n: min }]); if (K.filter(k => a[k] >= 5).some(k => k !== s.key || !key.includes(k))) f.push(["attrs", "FixKey"]); if (!s.key) f.push(["attrs", "ChooseKey"]);
  if (SK.some(k => sk[k] > 5)) f.push(["skills", "FixSkillMax"]);
  if (s.modo === "arch") {
    const ar = P.ARCHETYPES.find(x => x.key === s.arch); for (const n of [3, 2, 1]) { const c = SK.filter(k => sk[k] === n).length; if (c !== LV[n]) f.push(["skills", "FixLevels", { n, q: LV[n] }]); } const alta = SK.find(k => sk[k] === 3); if (alta && !ar.skills.includes(alta)) f.push(["skills", "FixTop"]);
    if (s.traits.length !== 3) f.push(["traits", "FixTraits", { n: 3 - s.traits.length }]);
  } else {
    if (s.up < 0 || s.upEv < 0) f.push(["up", "ChooseHere"]); else { if (total(s.upSk) !== 3) f.push(["up", "PointsLeft", { n: 3 - total(s.upSk) }]); if (!s.traits[0]) f.push(["up", "ChooseTalent"]); }
    s.pw.forEach((x, i) => { const n = i ? 1 : 2; if (x.c < 0 || x.j < 0 || x.e < 0) f.push([`pw${i}`, "ChooseHere"]); else { if (total(x.sk) !== n) f.push([`pw${i}`, "PointsLeft", { n: n - total(x.sk) }]); if (!x.trait) f.push([`pw${i}`, "ChooseTrait"]); } });
    if (s.war < 0 || s.warRole < 0) f.push(["war", "ChooseHere"]); else { if (total(s.warSk) !== 4) f.push(["war", "PointsLeft", { n: 4 - total(s.warSk) }]); if (!s.warSpec) f.push(["war", "ChooseSpec"]); if (s.war === 0 && !sk[s.warTank ? "tech" : "rangedCombat"]) f.push(["war", s.warTank ? "NeedTech" : "NeedRanged"]); }
  }
  if (!s.flaw.trim()) f.push(["who", "NeedFlaw"]); if (!s.virtue.trim()) f.push(["who", "NeedVirtue"]); if (!s.name.trim()) f.push(["who", "NeedName"]); return f;
}
/** Rasgos elegidos en la trayectoria: talentos y especializaciones. */
export const rasgosDe = s => [...(s.modo === "arch" ? s.traits : [s.traits[0], ...s.pw.map(x => x.trait), s.warSpec]), ...(aerotransportado(s) ? ["paratrooper"] : [])].filter(Boolean);

export class Creacion extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor(actor, o = {}) { super(o); this.actor = actor; this.s = nuevo(); this.s.name = actor.name.startsWith("Actor") || actor.name === game.i18n.localize("TYPES.Actor.character") ? "" : actor.name; this.s.key = "agi"; }
  static DEFAULT_OPTIONS = {
    id: "ws-alistamiento-{id}", classes: [ID, "ws-hoja", "ws-alistamiento"], position: { width: 860, height: 860 }, window: { title: "WS.Enlist", icon: "fa-solid fa-file-signature", resizable: true },
    actions: unaVezCada({
      modo(ev, el) { this.s.modo = el.dataset.v; this.s.traits = []; this.s.key = claves(this.s)[0] ?? ""; return this.render(); },
      elige(ev, el) { return this.elige(el.dataset.c, el.dataset.v); }, suma(ev, el) { return this.suma(el.dataset.c, Number(el.dataset.n)); }, async azar(ev, el) { return this.azar(el.dataset.c); },
      otra() { if (this.s.pw.length < 4) this.s.pw.push({ c: -1, j: -1, e: -1, sk: {}, trait: "" }); return this.render(); }, menos() { if (this.s.pw.length > 1) this.s.pw.pop(); return this.render(); },
      ir(ev, el) { this.element.querySelector(`[data-bloque="${el.dataset.k}"]`)?.scrollIntoView({ behavior: "auto", block: "start" }); }, terminar() { return this.terminar(); }
    })
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/create.hbs`, scrollable: [""] } };
  get(c) { return foundry.utils.getProperty(this.s, c); } pon(c, v) { foundry.utils.setProperty(this.s, c, v); }
  elige(c, v) {
    const s = this.s, antes = this.get(c);
    if (c === "traits") { const l = s.traits, i = l.indexOf(v); if (s.modo === "life") s.traits = antes[0] === v ? [] : [v]; else if (i >= 0) l.splice(i, 1); else if (l.length < 3) l.push(v); return this.render(); }
    if (c === "gear") { s.gear = s.gear.includes(v) ? s.gear.filter(x => x !== v) : [...s.gear, v]; return this.render(); }
    this.pon(c, typeof antes === "number" ? Number(v) : typeof antes === "boolean" ? v === "true" : v);
    if (c === "arch") { const a = P.ARCHETYPES.find(x => x.key === v); s.key = a.keyAttrs[0]; s.traits = []; s.gear = null; if (!a.nat.includes(s.nat)) s.nat = a.nat.includes("us") ? "us" : a.nat[0]; if (a.branches.length && !a.branches.includes(s.branch)) s.branch = a.branches[0]; }
    if (c === "up") { s.upEv = -1; s.upSk = {}; } if (c === "upEv") { s.upSk = {}; s.key = claves(s)[0] ?? ""; const x = P.UPBRINGING[s.up].ev[s.upEv].x; this.hereda(x); }
    const m = c.match(/^pw\.(\d+)\.(c|e)$/); if (m) { const x = s.pw[m[1]]; if (m[2] === "c") Object.assign(x, { j: -1, e: -1 }); x.sk = {}; if (m[2] === "e") this.hereda(P.PREWAR[x.c].ev[x.e].x); }
    if (["war", "warTank"].includes(c)) { s.warRole = -1; s.gear = null; if (c === "war" && v === "0" && !s.branch) s.branch = "army"; if (c === "warTank") s.branch = s.warTank ? "armored" : "airborne"; } if (["branch", "warRole", "nat"].includes(c)) s.gear = null; if (c === "nat") s.rank = "";
    return this.render();
  }
  /** Defectos y virtudes que da un suceso. */
  hereda(x) { if (x.flaw) this.s.flaw ||= uno([x.flaw[0]]); if (x.virtues) this.s.virtue ||= uno([x.virtues[0]]); }
  suma(c, n) {
    const s = this.s, [g, k] = [c.slice(0, c.lastIndexOf(".")), c.slice(c.lastIndexOf(".") + 1)], v = (this.get(c) ?? 0) + n;
    if (g === "attrs") { if (v < (aerotransportado(s) ? 3 : 2) || v > (k === s.key ? 5 : 4) || (n > 0 && total(s.attrs) >= puntosAttr(s))) return; }
    else if (g === "lv") { if (v < 0 || v > 3) return; } else { const tope = g === "upSk" ? 3 : g === "warSk" ? 4 : g === "pw.0.sk" ? 2 : 1; if (v < 0 || (n > 0 && total(this.get(g)) >= tope) || (g === "upSk" && v > 2)) return; }
    this.pon(c, v); return this.render();
  }
  async azar(c) {
    const s = this.s, m = c.match(/^pw\.(\d+)$/);
    if (c === "nat") { this.elige("nat", P.NATIONALITY[await dado(10) - 1][0]); } else if (c === "up") { this.elige("up", await dado(6) - 1); return this.elige("upEv", await dado(6) - 1); }
    else if (m) { const i = m[1]; let v = await dado(6) - 1; if (P.PREWAR[v].req && ![4, 5].includes(s.up)) v = 2; this.elige(`pw.${i}.c`, v); const n = P.PREWAR[v].jobs.length; this.elige(`pw.${i}.j`, n > 6 ? (await dado(6) - 1) * 6 + await dado(6) - 1 : await dado(6) - 1); return this.elige(`pw.${i}.e`, await dado(6) - 1); }
    else if (c === "war") { let v = await dado(6) - 1; if (P.WARYEARS[v].req && !this.culto()) v = 5; this.elige("war", v); return this.elige("warRole", await dado(6) - 1); }
    else if (c === "flaw" || c === "virtue") { const l = c === "flaw" ? P.FLAWS : P.VIRTUES; s[c] = tx(l[await dado(l.length) - 1]); return this.render(); }
  }
  /** Requisito de las clases profesionales (página 46). */
  culto() { const s = this.s; return [4, 5].includes(s.up) || s.pw.some(x => [3, 4].includes(x.c)); }
  equipo() {
    const s = this.s, ar = s.modo === "arch" ? s.arch : ["scout", "rifleman", "specialist", "medic", "engineer", "specialist"][s.warRole] ?? "rifleman", mil = s.modo === "arch" ? !["partisan", "correspondent"].includes(s.arch) : s.war === 0; if (!mil) return [];
    return [...new Set([...P.KIT.soldier, ...(aerotransportado(s) ? P.KIT.airborne : []), ...(P.KIT[ar] ?? []), ...(s.warTank ? ["colt"] : P.LOADOUT[ar] ?? [])])];
  }
  async _prepareContext() {
    const s = this.s, f = fallos(s), sk = habilidades(s), ar = P.ARCHETYPES.find(a => a.key === s.arch), [specs, talents, gear, weapons] = await Promise.all(["specialization", "talent", "gear", "weapon"].map(porTipo)), porK = new Map([...specs, ...talents, ...gear, ...weapons].map(d => [d.system.key, d]));
    s.gear ??= this.equipo(); const op = (c, l, extra = {}) => ({ c, op: l.map(([v, label, x]) => ({ v: String(v), l: label, on: Array.isArray(this.get(c)) ? this.get(c).includes(v) : String(this.get(c)) === String(v), ...x })), ...extra }), ix = l => l.map((x, i) => [i, tx(x.l ?? x)]), pasos = (g, ks) => ks.map(k => ({ c: `${g}.${k}`, l: tx(SKILLS[k].l), v: this.get(`${g}.${k}`) ?? 0 })), exp = (l, comun = []) => (l.includes("*") ? SK : [...new Set([...comun, ...l])]), tip = k => ({ tip: porK.get(k)?.resumen });
    const rasgo = (c, ks, filtro = () => true) => op(c, ks.filter(k => porK.has(k)).filter(filtro).map(k => [k, porK.get(k).name, { ...tip(k), no: porK.get(k).type === "specialization" && !sk[porK.get(k).system.skill] }])), todosT = talents.map(d => d.system.key), todosS = specs.map(d => d.system.key).filter(k => k !== "paratrooper" || aerotransportado(s));
    const falta = k => f.filter(x => x[0] === k).map(x => t(x[1], x[2] ?? {})), b = [];
    if (s.modo === "arch") {
      b.push({ k: "arch", l: t("Archetype"), retratos: P.ARCHETYPES.map(a => ({ c: "arch", v: a.key, l: tx(a.l), img: foto(a.foto), on: a.key === s.arch })), nota: tx(ar.d) });
      b.push({ k: "nat", l: t("NationalityAndBranch"), listas: [op("nat", ar.nat.map(n => [n, tx(NATIONS[n])])), ...(ar.branches.length ? [op("branch", ar.branches.map(x => [x, tx(P.BRANCHES[x])]))] : [])], nota: aerotransportado(s) ? t("AirborneNote") : "" });
    } else {
      b.push({ k: "nat", l: t("Nationality"), azar: "nat", listas: [op("nat", P.NATIONALITY.map(([k, l]) => [k, tx(l)]))] });
      const u = P.UPBRINGING[s.up], e = u?.ev[s.upEv]; b.push({ k: "up", l: t("Upbringing"), azar: "up", listas: [op("up", ix(P.UPBRINGING)), ...(u ? [op("upEv", u.ev.map((x, i) => [i, tx(x.t)]), { ancha: true })] : [])], ventaja: e ? tx(e.b) : "", ...(e ? { pasos: pasos("upSk", exp(e.sk)), quedan: 3 - total(s.upSk), otras: [{ l: t("Talent"), ...rasgo("traits", todosT) }] } : {}) });
      s.pw.forEach((x, i) => { const c = P.PREWAR[x.c], ev = c?.ev[x.e]; b.push({ k: `pw${i}`, l: i ? t("MoreExperience", { n: i + 1 }) : t("PreWar"), azar: `pw.${i}`, listas: [op(`pw.${i}.c`, P.PREWAR.map((y, n) => [n, tx(y.l), y.req && ![4, 5].includes(s.up) ? { no: true, tip: t("ReqStudies") } : {}])), ...(c ? [op(`pw.${i}.j`, c.jobs.map((y, n) => [n, `${tx(y.l)} (${tx(SKILLS[y.sk]?.l)})`])), op(`pw.${i}.e`, c.ev.map((y, n) => [n, tx(y.t)]), { ancha: true })] : [])], ventaja: ev ? tx(ev.b) : "", ...(ev ? { pasos: pasos(`pw.${i}.sk`, i ? SK : exp(ev.sk, c.common)), quedan: (i ? 1 : 2) - total(x.sk), otras: [{ l: t("TalentOrSpec"), ...rasgo(`pw.${i}.trait`, [...todosT, ...todosS]) }] } : {}), mas: i === s.pw.length - 1 && i < 3, menos: i > 0 && i === s.pw.length - 1 }); });
      const w = P.WARYEARS[s.war]; b.push({ k: "war", l: t("WarYears"), azar: "war", listas: [op("war", P.WARYEARS.map((y, n) => [n, tx(y.l), y.req && !this.culto() ? { no: true, tip: t("ReqStudies") } : {}])), ...(w?.mil ? [op("branch", Object.entries(P.BRANCHES).filter(([k]) => k !== "armored").map(([k, l]) => [k, tx(l)])), op("warTank", [[false, t("OnFoot")], [true, t("InTank")]])] : []), ...(w ? [op("warRole", ix(s.warTank && w.tank ? w.tank : w.sub))] : [])], ...(w && s.warRole >= 0 ? { nota: t("SuggestedSkills", { l: String((s.warTank && w.tank ? w.tank : w.sub)[s.warRole].sk).split(" ").map(k => (k === "*" ? t("AnySkill") : tx(SKILLS[k].l))).join(", ") }), pasos: pasos("warSk", SK), quedan: 4 - total(s.warSk), otras: [{ l: t("Specialization"), ...rasgo("warSpec", todosS) }] } : {}) });
    }
    const cl = claves(s), quedanA = puntosAttr(s) - total(s.attrs), d = DIFFICULTY[game.settings.get(ID, "difficulty")]?.n ?? 1;
    const at = { k: "attrs", l: t("Attributes"), attrs: K.map(k => ({ c: `attrs.${k}`, l: tx(ATTRS[k].l), v: s.attrs[k], clave: k === s.key })), quedan: quedanA, listas: cl.length > 1 ? [op("key", cl.map(k => [k, `${t("KeyAttribute")}: ${tx(ATTRS[k].l)}`]))] : [], nota: `${cl.length === 1 ? `${t("KeyAttribute")}: ${tx(ATTRS[cl[0]].l)}. ` : ""}${t("Endurance")}: ${endurance(s.attrs.str, s.attrs.emp, d) + (rasgosDe(s).includes("tough") ? 2 : 0)}` };
    if (s.modo === "arch") b.push(at, { k: "skills", l: t("Skills"), nota: t("SkillsArch", { l: ar.skills.map(k => tx(SKILLS[k].l)).join(", ") }), porAttr: K.map(a => ({ l: tx(ATTRS[a].l), p: pasos("lv", SK.filter(k => SKILLS[k].at === a)) })), cupos: [3, 2, 1].map(n => ({ n, u: SK.filter(k => sk[k] === n).length, q: LV[n] })) }, { k: "traits", l: t("ThreeTraits"), quedan: 3 - s.traits.length, listas: [rasgo("traits", [...ar.specs, ...ar.talents])] });
    else b.splice(2, 0, at);
    const elegidos = rasgosDe(s), detalles = elegidos.filter(k => ["areaOfKnowledge", "language", "geography"].includes(k)).map(k => ({ k, l: porK.get(k)?.name, v: s.detail[k] ?? "" })), rangos = s.modo === "arch" ? (s.arch === "leader" ? ["Corporal", "Second Lieutenant"] : ["partisan", "correspondent"].includes(s.arch) ? [tx(["Civil", "Civilian"])] : ["Private"]) : s.war === 0 ? ["Private", ...(s.nat === "uk" ? [tr("warstories.UI.LanceCorporal")] : []), "Corporal", "Sergeant", ...(this.culto() || s.pw.some(x => x.c === 0) ? [tr("warstories.UI.SecondLieutenant")] : [])] : [tx(["Civil", "Civilian"])]; if (!rangos.includes(s.rank)) s.rank = rangos[0];
    return {
      s, bloques: b.map(x => ({ ...x, falta: falta(x.k), listo: !falta(x.k).length })), arch: s.modo === "arch", quien: { falta: falta("who") }, rangos: Object.fromEntries(rangos.map(r => [r, r])), companeros: jugadores().filter(a => a !== this.actor).map(a => a.name), defectos: [...new Set([...(s.modo === "arch" ? ar.flaws : []), ...P.FLAWS].map(tx))], virtudes: [...new Set([...(s.modo === "arch" ? ar.virtues : []), ...P.VIRTUES].map(tx))], sugeridos: s.modo === "arch" ? { flaw: ar.flaws.map(tx), virtue: ar.virtues.map(tx), look: tx(ar.look) } : null, detalles, foco: elegidos.includes("intenseFocus") ? Object.fromEntries(K.map(k => [k, tx(ATTRS[k].l)])) : null,
      gear: [...new Set([...s.gear, ...this.equipo(), ...(this.equipo().length ? [] : gear.map(g => g.system.key))])].map(k => { const [key, n] = k.split(":"); return { v: k, l: `${porK.get(key)?.name ?? key}${n ? ` x${n}` : ""}`, on: s.gear.includes(k) }; }), libre: !this.equipo().length,
      resumen: SK.filter(k => sk[k]).sort((x, y) => sk[y] - sk[x]).map(k => `${tx(SKILLS[k].l)} ${sk[k]}`).join(", "), falta: f.length, indice: [...b.map(x => ({ k: x.k, l: x.l, ok: !falta(x.k).length })), { k: "who", l: t("WhoAreYou"), ok: !falta("who").length }]
    };
  }
  async _onRender() { this.element.querySelectorAll("[data-pon]").forEach(i => i.addEventListener("change", () => { this.pon(i.dataset.pon, i.type === "number" ? Number(i.value) || 0 : i.value); return this.render(); })); }
  async terminar() {
    const s = this.s, a = this.actor, f = fallos(s); if (f.length && !await confirma(t("Enlist"), t("EnlistAnyway", { n: f.length }))) return;
    if (a.items.size && !await confirma(t("Enlist"), t("EnlistReplace", { n: a.name }))) return; if (a.items.size) await a.deleteEmbeddedDocuments("Item", a.items.map(i => i.id));
    const ar = s.modo === "arch" ? P.ARCHETYPES.find(x => x.key === s.arch) : null, w = P.WARYEARS[s.war], papel = ar ? ar.l : (s.warTank && w?.tank ? w.tank : w?.sub)?.[s.warRole]?.l, archetype = ar?.key ?? (w?.mil ? (s.warTank ? "tanker" : ["scout", "rifleman", "specialist", "medic", "engineer", "specialist"][s.warRole]) : s.war === 1 ? "partisan" : s.war === 4 && s.warRole === 5 ? "correspondent" : "partisan");
    const historia = ar ? [] : [P.UPBRINGING[s.up]?.ev[s.upEv], ...s.pw.map(x => P.PREWAR[x.c]?.ev[x.e])].filter(Boolean).map(e => `<p>${tx(e.t)} <em>${tx(e.b)}</em></p>`), idiomas = [{ name: tx(P.LANGS[P.NATIVE[s.nat] ?? 0]), level: 2 }, ...s.langs.split(",").map(x => x.trim()).filter(Boolean).map(name => ({ name, level: 1 }))]; if (s.detail.language) idiomas.push({ name: s.detail.language, level: 1 });
    const regalo = ar ? [] : [P.UPBRINGING[s.up]?.ev[s.upEv]?.x?.item].filter(Boolean), cara = caraDe(archetype), rasgos = [...new Set(rasgosDe(s))], items = await itemsPorClave([...rasgos, ...s.gear, ...regalo]);
    for (const i of items) { const k = i.system.key; if (s.detail[k]) i.name = `${i.name} (${s.detail[k]})`; if (k === "intenseFocus") i.system.attr = s.focus || s.key; if (i.type === "weapon") i.system.ammo.value = i.system.ammo.max; }
    await a.update({ name: s.name.trim() || tx(papel ?? ["Soldado", "Soldier"]), ...(cara && deFabrica(a.img) ? { img: cara, "prototypeToken.texture.src": cara } : {}), "prototypeToken.name": s.name.trim() || a.name, system: { attrs: { ...s.attrs }, skills: habilidades(s), nation: s.nat, branch: s.modo === "arch" && !ar.branches.length ? "" : w && !w.mil ? tx(w.l) : tx(P.BRANCHES[s.warTank ? "armored" : s.branch] ?? ""), role: tx(papel ?? ""), archetype, rank: s.rank, nickname: s.nick, buddy: s.buddy, flaws: [s.flaw].filter(Boolean), virtues: [s.virtue].filter(Boolean), appearance: s.look, age: s.age, languages: idiomas, bio: historia.join(""), created: true, lucky: 1, fubar: 0, conds: { str: 0, agi: 0, int: 0, emp: 0 } } });
    await a.createEmbeddedDocuments("Item", items); await a.update({ "system.end.value": a.system.end.max }); await this.close(); a.sheet.render({ force: true }); return aviso(a, t("Enlisted"), [t("EnlistedText", { n: a.name, r: a.system.role })], { tono: "bien" });
  }
}
/** Una sola ventana de alistamiento por personaje. */
const abiertas = new Map();
export function alistar(a) { let v = abiertas.get(a.id); if (!v || v.state < 0) abiertas.set(a.id, v = new Creacion(a)); return v.render({ force: true }); }
