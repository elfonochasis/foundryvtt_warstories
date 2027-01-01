/** Hojas de personaje, PNJ, vehículo y objeto. */
import * as C from "./config.mjs";
import * as R from "./rules.mjs";
import { VCRITS } from "./content/tables.mjs";
import { confirma, esc, nombres, pregunta, fichas, mio, soldado } from "./cards.mjs";
import { test } from "./test.mjs";
import { attack, drive, loadGun } from "./attack.mjs";
import { ACCIONES, avanzar, desatascar, gastarSuerte, usar } from "./actions.mjs";
import { armaImg, cabecera } from "./plates.mjs";
import { lengua } from "./packs.mjs";
import { alistar } from "./create.mjs";
import { unaVezCada } from "./uno-a-uno.mjs";

import { delFormulario, listaViva } from "./guardado.mjs";
const { ID, RUTA, t, tx, icono } = C;
const { HandlebarsApplicationMixin } = foundry.applications.api, { ActorSheetV2, ItemSheetV2 } = foundry.applications.sheets;
const enriquecer = (doc, v) => foundry.applications.ux.TextEditor.implementation.enrichHTML(v ?? "", { relativeTo: doc, secrets: doc.isOwner });
export function imagen() {
  if (!this.isEditable) return; const FP = foundry.applications.apps.FilePicker.implementation, d = this.document, ficha = d.documentName === "Actor" && d.prototypeToken?.texture.src === d.img;
  return new FP({ type: "image", current: d.img, callback: img => d.update({ img, ...(ficha ? { "prototypeToken.texture.src": img } : {}) }) }).browse();
}
/** Las listas de los formularios llegan como {0: …}: se devuelven a listas. */
const aListas = (d, base) => { for (const [k, v] of Object.entries(d ?? {})) { const b = base?.[k]; if (Array.isArray(b) && v && !Array.isArray(v) && typeof v === "object") d[k] = b.map((x, i) => (i in v ? (x && typeof x === "object" ? foundry.utils.mergeObject(foundry.utils.deepClone(x), aListas(v[i], x)) : v[i]) : x)); else if (v && typeof v === "object" && !Array.isArray(v)) aListas(v, b); } return d; };
const comas = v => String(v ?? "").split(",").map(x => x.trim()).filter(Boolean);
const puestoArma = i => (i.system.equipped ? 0 : 10) + (i.system.cat === "melee" ? 2 : ["grenade", "mine"].includes(i.system.cat) ? 1 : 0), ordenArmas = l => orden(l).sort((a, b) => puestoArma(a) - puestoArma(b));
const orden = l => l.sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));

/** Cartuchos: hasta 40 se dibujan uno a uno; las cintas más largas, como barra. */
export function cargador(i) {
  const { value, max } = i.system.ammo; if (!max) return null;
  return { value, max, pct: Math.round(value / max * 100), balas: max <= 40 ? Array.from({ length: Math.min(200, max) }, (_, n) => ({ n: n + 1, on: n < value })) : null, clase: max <= 1 ? "uno" : max <= 10 ? "grandes" : max <= 20 ? "medias" : "finas" };
}
export function filaArma(i, a) {
  const s = i.system, w = s.w, q = Object.entries(w.q).filter(([k, v]) => v && C.QUALITIES[k]).map(([k, v]) => ({ l: `${tx(C.QUALITIES[k].l)}${typeof v === "number" ? ` ${v}` : ""}`, d: tx(C.QUALITIES[k].d) })), tirador = a?.type === "vehicle" ? null : a, r = R.ranges(w);
  return { id: i.id, name: i.name, img: armaImg(i) || i.img, lamina: !!armaImg(i), cat: tx(C.CATS[s.cat].l), dados: tirador?.system.dice ? Math.max(0, tirador.system.dice[s.skill] + w.bonus) : R.signo(w.bonus), dmg: R.signo(w.dmg), blast: w.blast, alcance: w.melee ? t("Melee") : `${r.short} m`, alcances: w.melee ? "" : Object.entries(r).map(([k, m]) => `${tx(C.BANDS[k].l)} ${m} m`).join(", "), rof: w.rof, q, ammo: cargador(i), jammed: s.jammed, equipped: s.equipped, braced: s.braced, platform: !!w.q.platform, qty: s.qty, contable: ["grenade", "mine"].includes(s.cat), spare: s.ammo.spare, resumen: i.resumen };
}

/** El nombre puede ocupar varias líneas, pero Intro lo da por terminado. */
const nombreListo = el => el.querySelector(".ws-nombre")?.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); ev.target.blur(); } });

class Base extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: [ID, "ws-hoja"], window: { resizable: true }, form: { submitOnChange: true, closeOnSubmit: false },
    actions: unaVezCada({
      imagen, editar() { this._edicion = !this._edicion; return this.render(); }, abrir(ev, el) { return this.item(el)?.sheet.render({ force: true }); },
      async borrar(ev, el) { const i = this.item(el); if (i && (ev.shiftKey || await confirma(t("Delete"), t("DeleteAsk", { n: esc(i.name) })))) return i.delete(); },
      ir(ev, el) { const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches; this.element.querySelector(`[data-seccion="${el.dataset.k}"]`)?.scrollIntoView({ behavior: quieto ? "auto" : "smooth", block: "start" }); },
      probar(ev, el) { return test(this.actor, el.dataset.k, { fast: ev.shiftKey }); }, atacar(ev, el) { return attack(this.actor, this.item(el), { fast: ev.shiftKey }); }, recargar(ev, el) { return this.item(el).reload(); }, desatascar(ev, el) { return desatascar(this.item(el)); },
      bala(ev, el) { const i = this.item(el), n = Number(el.dataset.n), v = i.system.ammo.value; return i.update({ "system.ammo.value": n === v ? n - 1 : n }); },
      cuenta(ev, el) { const i = this.item(el), k = el.dataset.k, v = foundry.utils.getProperty(i.system, k); return i.update({ [`system.${k}`]: Math.max(0, v + Number(el.dataset.n)) }); }, alterna(ev, el) { const i = this.item(el), k = el.dataset.k; return i.update({ [`system.${k}`]: !foundry.utils.getProperty(i.system, k) }); },
      resistencia(ev, el) { const n = Number(el.dataset.n), v = this.actor.system.end.value, x = n === v ? n - 1 : n; return this.actor.update({ "system.end.value": x }).then(() => (x > 0 ? this.actor.efecto("incapacitated", false) : null)); },
      estado(ev, el) { const k = el.dataset.k, n = Number(el.dataset.n), v = this.actor.system.conds[k]; return this.actor.cond(k, n === v ? n - 1 : n); },
      efecto(ev, el) { return this.actor.efecto(el.dataset.k, !this.actor.has(el.dataset.k)); }, accion(ev, el) { return ACCIONES[el.dataset.k][2](this.actor); }, gasto(ev, el) { const k = el.dataset.k; return this.actor.update({ [`system.act.${k}`]: !this.actor.system.act[k] }); },
      usar(ev, el) { return usar(this.item(el)); }, suerte() { return gastarSuerte(this.actor); }, cigarro(ev, el) { const n = Number(el.dataset.n), v = this.actor.system.lucky; return n > v ? this.actor.update({ "system.lucky": n }) : gastarSuerte(this.actor); }, fubar(ev, el) { const n = Number(el.dataset.n), v = this.actor.system.fubar; return this.actor.update({ "system.fubar": n === v ? n - 1 : n }); },
      avanzar() { return avanzar(this.actor); }, crear() { return alistar(this.actor); }, compendio(ev, el) { return game.packs.get(`${ID}.${el.dataset.pack}-${lengua()}`)?.render({ force: true }); },
      async nuevo(ev, el) { const type = el.dataset.type, [i] = await this.actor.createEmbeddedDocuments("Item", [{ type, name: t("NewItem", { n: game.i18n.localize(`TYPES.Item.${type}`) }) }]); return i.sheet.render({ force: true }); },
      idioma(ev, el) { const l = listaViva(this, "system.languages"), q = el.dataset.q; if (q === "mas") l.push({ name: "", level: 1 }); else l.splice(Number(el.dataset.i), 1); return this.actor.update({ "system.languages": l }); }
    })
  };
  _edicion = false; get actor() { return this.document; }
  item(el) { return this.actor.items.get(el.closest("[data-item-id]")?.dataset.itemId); }
  _processFormData(ev, form, datos) { const d = super._processFormData(ev, form, datos), s = d.system; if (s) { for (const k of ["flaws", "virtues"]) if (typeof s[k] === "string") s[k] = comas(s[k]); aListas(s, this.document.toObject().system); } return delFormulario(this, d, { listas: false }); }
  async _onRender(ctx, o) {
    await super._onRender(ctx, o); nombreListo(this.element); this.element.querySelectorAll("[data-item-id][draggable='true']").forEach(el => el.addEventListener("dragstart", ev => { const i = this.item(el); if (i) ev.dataTransfer.setData("text/plain", JSON.stringify(i.toDragData())); }));
    // Foundry apaga todos los botones a quien solo mira la hoja o la abre desde un compendio: moverse y abrir objetos no cambia nada.
    for (const b of this.element.querySelectorAll("button[data-action='ir'], button[data-action='abrir']")) b.disabled = false;
    // La barra de secciones marca dónde está el lector.
    const p = this.element.querySelector(".ws-pagina"), n = [...this.element.querySelectorAll(".ws-indice [data-k]")]; if (!p || !n.length) return;
    const ver = () => { const y = p.getBoundingClientRect().top + 90; let k = n[0].dataset.k; for (const s of p.querySelectorAll("[data-seccion]")) if (s.getBoundingClientRect().top <= y) k = s.dataset.seccion; if (p.scrollTop + p.clientHeight >= p.scrollHeight - 4) k = n.at(-1).dataset.k; for (const b of n) b.toggleAttribute("aria-current", b.dataset.k === k); };
    p.addEventListener("scroll", ver, { passive: true }); ver();
  }
  /** Lo común a soldados. */
  async soldado(ctx) {
    const a = this.actor, s = a.system, items = tipo => orden(a.items.filter(i => i.type === tipo)), edicion = this.isEditable && this._edicion;
    const cosa = i => ({ id: i.id, name: i.name, img: i.img, resumen: i.resumen, s: i.system }), equipo = items("gear"), bolsas = new Map(equipo.filter(i => i.system.cap).map(i => [i.id, i.name]));
    return Object.assign(ctx, {
      actor: a, s, fuente: a._source.system, edicion, editable: this.isEditable, gm: game.user.isGM, cab: cabecera(a), pj: a.type === "character",
      nacion: tx(C.NATIONS[s.nation] ?? [s.nation, s.nation]), naciones: nombres(C.NATIONS), rangos: C.RANKS[s.nation] ?? C.RANKS.us, resistencia: Array.from({ length: Math.min(200, Math.max(s.end.max, 1)) }, (_, i) => ({ n: i + 1, on: i < s.end.value })), bajo: s.end.value <= 1, desgaste: Math.min(3, Math.ceil((1 - s.end.value / Math.max(1, s.end.max)) * 3.4)),
      cigarros: Array.from({ length: Math.min(200, s.luckyMax) }, (_, i) => ({ n: i + 1, on: i < s.lucky })), fubar: [1, 2].map(n => ({ n, on: s.fubar >= n })),
      atributos: Object.entries(C.ATTRS).map(([k, x]) => ({ k, l: tx(x.l), a: tx(x.a), v: s.attrs[k], track: tx(x.track), pen: s.conds[k], niveles: x.lv.map((l, i) => ({ n: i + 1, l: tx(l), on: s.conds[k] > i, no: i + 1 > R.maxCond(s.attrs[k]) })), skills: C.skillsDe(k).map(([q, sk]) => ({ k: q, l: tx(sk.l), v: s.skills[q], dados: s.dice[q], extra: tx(sk.x), cero: !s.skills[q], baja: s.conds[k] > 0 })) })),
      pendientes: s.pending.n, muriendo: game.user.isGM ? s.dying : 0,
      armas: ordenArmas(a.items.filter(i => i.type === "weapon")).map(i => filaArma(i, a)), acciones: Object.entries(ACCIONES).map(([k, [i, c]]) => ({ k, i: icono(i), c, l: t(`Act.${k}`), tip: t(`ActTip.${k}`) })), efectos: Object.entries(C.EFFECTS).filter(([k]) => k !== "dead" || game.user.isGM).map(([k, e]) => ({ k, l: tx(e.l), d: tx(e.d), i: icono(`fx-${k}`), on: a.has(k) })), activos: Object.entries(C.EFFECTS).filter(([k]) => a.has(k)).map(([k, e]) => ({ k, l: tx(e.l), d: tx(e.d), i: icono(`fx-${k}`) })),
      coberturas: nombres(C.COVERS), blindaje: Object.entries(C.LOCS).filter(([k]) => s.armor[k]).map(([k, l]) => ({ l: tx(l), n: s.armor[k] })),
      specs: items("specialization").map(i => ({ ...cosa(i), skill: tx(C.SKILLS[i.system.skill].l), nivel: i.system.tier > 1 ? "II" : "I" })), talentos: items("talent").map(i => ({ ...cosa(i), quedan: i.system.uses ? Array.from({ length: Math.min(200, i.system.uses) }, (_, n) => n >= i.system.used) : null })),
      equipo: equipo.map(i => ({ ...cosa(i), bolsa: bolsas.get(i.system.in), usos: i.system.uses.max ? i.system.uses : null, carga: i.system.cap ? { u: s.load.bags[i.id]?.used ?? 0, c: i.system.cap } : null })), carga: { v: s.load.total, m: s.load.max, over: s.load.over, pct: Math.min(100, Math.round(s.load.total / Math.max(1, s.load.max) * 100)) },
      heridas: items("injury").map(cosa), traumas: items("trauma").map(cosa), medallas: items("medal").map(cosa), arquetipo: tx(a.system.role ? [a.system.role, a.system.role] : ""), flawsTxt: s.flaws.join(", "), virtuesTxt: s.virtues.join(", "), langs: s.languages.map((l, i) => ({ ...l, i, nivel: l.level > 1 ? "II" : "I" })),
      bioHTML: await enriquecer(a, s.bio), notesHTML: await enriquecer(a, s.notes)
    });
  }
}
export class HojaPJ extends Base {
  static DEFAULT_OPTIONS = { classes: ["ws-pj"], position: { width: 980, height: 900 } };
  static PARTS = { hoja: { template: `${RUTA}/templates/character.hbs`, templates: ["part-attrs", "part-combat", "part-kit"].map(x => `${RUTA}/templates/${x}.hbs`), scrollable: [""] } };
  async _prepareContext(o) {
    const ctx = await this.soldado(await super._prepareContext(o)); return Object.assign(ctx, { nuevo: !ctx.s.created && !Object.values(ctx.s.skills).some(Boolean), secciones: [["atributos", "Attributes"], ["combate", "Combat"], ["rasgos", "TraitsAndGear"], ["historia", "Story"], ["notas", "Notes"]].map(([k, l]) => ({ k, l: t(l) })) });
  }
}
export class HojaPNJ extends Base {
  static DEFAULT_OPTIONS = { classes: ["ws-pnj"], position: { width: 720, height: 760 } };
  static PARTS = { hoja: { template: `${RUTA}/templates/npc.hbs`, templates: ["part-attrs", "part-combat", "part-kit"].map(x => `${RUTA}/templates/${x}.hbs`), scrollable: [""] } };
  async _prepareContext(o) { return this.soldado(await super._prepareContext(o)); }
}
const PUESTOS = { driver: ["Conductor", "Driver"], commander: ["Comandante", "Commander"], gunner: ["Artillero", "Gunner"], loader: ["Cargador", "Loader"], machineGunner: ["Ametrallador", "Machine gunner"], radio: ["Radio", "Radio operator"], passenger: ["Pasajero", "Passenger"] };
export class HojaVehiculo extends Base {
  static DEFAULT_OPTIONS = {
    classes: ["ws-vehiculo"], position: { width: 820, height: 820 },
    actions: unaVezCada({
      chasis(ev, el) { const n = Number(el.dataset.n), v = this.actor.system.chassis.value; return this.actor.update({ "system.chassis.value": n === v ? n - 1 : n }); }, conducir(ev, el) { return drive(this.actor, el.dataset.k === "ram"); }, cargar() { return loadGun(this.actor); },
      placa(ev, el) { const k = el.dataset.k, s = this.actor.system; return this.actor.update({ [`system.lost.${k}`]: Math.max(0, Math.min(s.armor[k], s.lost[k] + (ev.shiftKey ? -1 : 1))) }); },
      async subir() { const l = [...new Set([...(canvas.tokens?.controlled ?? []).map(x => x.actor), mio()])].filter(a => soldado(a) && !this.actor.system.crew.some(c => c.uuid === a.uuid)); if (!l.length) return ui.notifications.info(t("CrewHint")); const c = this.actor.toObject().system.crew, usados = new Set(c.map(x => x.post)), libre = () => ["driver", "gunner", "commander", "loader", "machineGunner", "radio"].find(p => !usados.has(p)) ?? "passenger"; for (const a of l) { const post = libre(); usados.add(post); c.push({ uuid: a.uuid, post }); } return this.actor.update({ "system.crew": c }); },
      bajar(ev, el) { const c = listaViva(this, "system.crew"); c.splice(Number(el.dataset.i), 1); return this.actor.update({ "system.crew": c }); }, quitarCritico(ev, el) { const c = this.actor.toObject().system.crits; c.splice(Number(el.dataset.i), 1); return this.actor.update({ "system.crits": c }); },
      async otroCritico() { const v = await pregunta({ titulo: t("Critical"), contenido: `${fichas("loc", nombres(C.VLOCS), "body")}<label class="ws-campo"><span>1-10</span><input type="number" name="n" min="1" max="10" value="2"></label>` }); if (v) return (await import("./damage.mjs")).vehicleCritical(this.actor, v.loc, Math.max(1, Math.min(10, v.n))); }
    })
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/vehicle.hbs`, scrollable: [""] } };
  async _onDropActor(ev, a) { if (!soldado(a) || !this.isEditable) return null; const c = this.actor.toObject().system.crew; if (c.some(x => x.uuid === a.uuid)) return null; c.push({ uuid: a.uuid, post: c.some(x => x.post === "driver") ? "gunner" : "driver" }); return this.actor.update({ "system.crew": c }); }
  async _prepareContext(o) {
    const ctx = await super._prepareContext(o), a = this.actor, s = a.system, u = game.settings.get(ID, "units") === "metric" ? [1, "km/h"] : [0.621371, "mph"];
    return Object.assign(ctx, {
      actor: a, s, fuente: a._source.system, edicion: this.isEditable && this._edicion, editable: this.isEditable, gm: game.user.isGM, cab: cabecera(a), nacion: tx(C.NATIONS[s.nation] ?? [s.nation, s.nation]), naciones: nombres(C.NATIONS),
      chasis: Array.from({ length: Math.min(200, s.chassis.max) }, (_, i) => ({ n: i + 1, on: i < s.chassis.value })), placas: Object.entries(C.FACES).map(([k, l]) => ({ k, l: tx(l), n: s.plate[k], total: s.armor[k], rota: s.lost[k] > 0 })), manejo: R.signo(s.handlingNow), manejoBase: R.signo(s.handling), manejoPeor: s.handlingNow < s.handling, vel: `${Math.round(s.speedNow.on * u[0])} / ${Math.round(s.speedNow.off * u[0])} ${u[1]}`, defl: R.signo(s.deflection), fiab: R.signo(s.reliability), cargaMod: R.signo(s.loading),
      tripulacion: s.crew.map((c, i) => { const x = fromUuidSync(c.uuid); return { i, post: c.post, name: x?.name ?? "?", img: x?.img, uuid: c.uuid, puesto: tx(PUESTOS[c.post] ?? ["", ""]) }; }), puestos: nombres(PUESTOS), municiones: nombres(C.SHELLS), coberturas: nombres(C.COVERS), canon: a.items.some(i => i.type === "weapon" && i.system.cat === "gun"),
      armas: ordenArmas(a.items.filter(i => i.type === "weapon")).map(i => filaArma(i, a)), criticos: s.crits.map((c, i) => ({ i, loc: tx(C.VLOCS[c.loc]), n: c.n, l: tx(VCRITS[c.loc][c.n - 1][0]), d: tx(VCRITS[c.loc][c.n - 1][1]) })), notesHTML: await enriquecer(a, s.notes)
    });
  }
}
export class HojaObjeto extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: [ID, "ws-hoja", "ws-objeto"], position: { width: 580, height: 660 }, window: { resizable: true }, form: { submitOnChange: true, closeOnSubmit: false },
    actions: unaVezCada({
      imagen, otroMod(ev, el) { const g = el.dataset.g; return this.document.update({ [`system.${g}`]: [...listaViva(this, `system.${g}`), { sk: this.document.system.skill || "*", dice: 1, cond: "" }] }); }, quitarMod(ev, el) { const g = el.dataset.g, l = listaViva(this, `system.${g}`); l.splice(Number(el.dataset.i), 1); return this.document.update({ [`system.${g}`]: l }); },
      calidad(ev, el) { const k = el.dataset.k, v = this.document.system.qualities[k]; return this.document.update({ [`system.qualities.${k}`]: v ? false : C.QUALITIES[k].n ? 1 : true }); }
    })
  };
  static PARTS = { hoja: { template: `${RUTA}/templates/item.hbs`, scrollable: [""] } };
  _processFormData(ev, form, datos) { const d = super._processFormData(ev, form, datos); if (d.system) aListas(d.system, this.document.toObject().system); return delFormulario(this, d, { listas: false }); }
  async _onRender(ctx, o) { await super._onRender(ctx, o); nombreListo(this.element); this.element.querySelectorAll("[data-calidad]").forEach(i => i.addEventListener("change", ev => { ev.stopPropagation(); this.document.update({ [`system.qualities.${i.dataset.calidad}`]: Number(i.value) || 1 }); })); }
  async _prepareContext(o) {
    const ctx = await super._prepareContext(o), i = this.document, s = i.system, bolsas = i.actor?.items.filter(x => x.type === "gear" && x.system.cap && x !== i) ?? [], sks = { "*": t("AnyTest"), ...Object.fromEntries(Object.entries(C.ATTRS).map(([k, a]) => [`*${k}`, t("TestsOf", { n: tx(a.l) })])), ...nombres(C.SKILLS) };
    const mods = g => (s[g] ?? []).map((m, n) => ({ ...m, n, g, opciones: { ...(m.sk in sks ? {} : { [m.sk]: m.sk.split(",").map(k => sks[k] ?? k).join(", ") }), ...sks } }));
    return Object.assign(ctx, {
      item: i, s, fuente: i._source.system, editable: this.isEditable, tipo: game.i18n.localize(`TYPES.Item.${i.type}`), es: { [i.type]: true, cosa: ["weapon", "gear"].includes(i.type) }, img: armaImg(i) || i.img, lamina: !!armaImg(i),
      cats: nombres(C.CATS), naciones: nombres(C.NATIONS), habilidades: nombres(C.SKILLS), locs: { "": t("None"), ...nombres(C.LOCS) }, atributos: { "": t("None"), ...nombres(C.ATTRS) }, bolsas: { "": t("OnPerson"), ...Object.fromEntries(bolsas.map(b => [b.id, b.name])) }, hayBolsas: bolsas.length > 0,
      calidades: i.type === "weapon" ? Object.entries(C.QUALITIES).map(([k, q]) => ({ k, l: tx(q.l), d: tx(q.d), on: !!s.qualities[k], n: q.n && s.qualities[k] ? Number(s.qualities[k]) || 1 : null, num: !!(q.n && s.qualities[k]) })) : [], alcances: i.type === "weapon" ? Object.entries(R.ranges(s.w)).map(([k, m]) => ({ l: tx(C.BANDS[k].l), m, p: C.BANDS[k].m })) : [], usa: i.type === "weapon" ? tx(C.SKILLS[s.skill].l) : "", sks,
      mods: mods("mods"), mods2: mods("mods2"), conMods: ["specialization", "talent", "injury", "trauma"].includes(i.type), descripcionHTML: await enriquecer(i, s.description)
    });
  }
}
