import * as C from "./module/config.mjs";
import * as TABLAS from "./module/content/tables.mjs";
import { ACTORS, ITEMS } from "./module/models.mjs";
import { WSActor, WSItem } from "./module/actor.mjs";
import { alPreguntar, mio, QUERY } from "./module/cards.mjs";
import { test } from "./module/test.mjs";
import { attack } from "./module/attack.mjs";
import { usar } from "./module/actions.mjs";
import { dinamica, ocultaOrden, WSCombat } from "./module/combat.mjs";
import { alPintar } from "./module/chat.mjs";
import { HojaObjeto, HojaPJ, HojaPNJ, HojaVehiculo } from "./module/sheets.mjs";
import { alistar } from "./module/create.mjs";
import { abrirPuesto, pedir, refrescaPuesto } from "./module/table.mjs";
import { buscarLaminas, importarManual, ropa } from "./module/manual.mjs";
import { lengua } from "./module/packs.mjs";
import { unaVez } from "./module/uno-a-uno.mjs";
import { registrarSoporte } from "./module/soporte.mjs";
import { D } from "./module/i18n.mjs";

const { ID, RUTA, t } = C;
registrarSoporte({ id: ID, tipo: "system", titulo: D("warstories.Datos._.WarStories", "War Stories"), repo: "https://github.com/elfonochasis/foundryvtt_warstories" });

Hooks.once("init", () => {
  game.warstories = { config: C, tables: TABLAS, test, attack, openPost: abrirPuesto, enlist: alistar, macro };
  CONFIG.Actor.documentClass = WSActor; CONFIG.Item.documentClass = WSItem; CONFIG.Combat.documentClass = WSCombat; CONFIG.Combat.initiative = { formula: "1d10", decimals: 0 };
  Object.assign(CONFIG.Actor.dataModels, ACTORS); Object.assign(CONFIG.Item.dataModels, ITEMS); CONFIG.queries[QUERY] = alPreguntar;
  CONFIG.Actor.trackableAttributes = { character: { bar: ["end"], value: ["lucky", "fubar"] }, npc: { bar: ["end"], value: [] }, vehicle: { bar: ["chassis"], value: [] } };

  // v13 guarda los estados en una lista y v14, por clave.
  const propios = Object.entries(C.EFFECTS).map(([id, e]) => ({ id, name: `WS.Effect.${id}`, img: C.icono(`fx-${id}`) }));
  if (Array.isArray(CONFIG.statusEffects)) CONFIG.statusEffects = propios; else { for (const k of Object.keys(CONFIG.statusEffects)) delete CONFIG.statusEffects[k]; for (const e of propios) CONFIG.statusEffects[e.id] = e; }
  Object.assign(CONFIG.specialStatusEffects ?? {}, { DEFEATED: "dead", BLIND: "blinded" });

  const { DocumentSheetConfig } = foundry.applications.apps, hoja = (doc, clase, types, label) => DocumentSheetConfig.registerSheet(doc, ID, clase, { types, makeDefault: true, label });
  hoja(Actor, HojaPJ, ["character"], "WS.SheetCharacter"); hoja(Actor, HojaPNJ, ["npc"], "WS.SheetNPC"); hoja(Actor, HojaVehiculo, ["vehicle"], "WS.SheetVehicle"); hoja(Item, HojaObjeto, Object.keys(ITEMS), "WS.SheetItem");

  const S = (k, d) => game.settings.register(ID, k, { scope: "world", config: true, name: `WS.Set.${k}`, hint: `WS.Set.${k}Hint`, onChange: () => refrescaPuesto(), ...d }), elige = (k, l) => Object.fromEntries(l.map(x => [x, `WS.Set.${k}_${x}`]));
  S("difficulty", { type: String, default: "gritty", choices: elige("difficulty", ["brutal", "gritty", "heroic"]), requiresReload: true }); S("initiative", { type: String, default: "dynamic", choices: elige("initiative", ["dynamic", "static"]) });
  S("hideInitiative", { type: Boolean, default: true, onChange: () => ui.combat?.render() }); S("groupNpcs", { type: Boolean, default: true }); S("automate", { type: Boolean, default: true }); S("easyTrack", { type: Boolean, default: true }); S("npcConditions", { type: Boolean, default: false }); S("trackClips", { type: Boolean, default: false }); S("advancedVehicles", { type: Boolean, default: false });
  S("units", { type: String, default: "metric", choices: elige("units", ["metric", "imperial"]) }); S("allPacks", { scope: "client", type: Boolean, default: false, onChange: () => ui.compendium?.render() });
  S("fubar", { config: false, type: Number, default: 1 }); S("battle", { config: false, type: Object, default: {} }); S("travel", { config: false, type: Object, default: { terrain: "medium", pace: "patrol", veh: false } }); S("plates", { config: false, type: Array, default: [] });
  game.settings.registerMenu(ID, "importManual", { name: "WS.ImportManual", label: "WS.ChoosePDF", hint: "WS.ImportHint", icon: "fa-solid fa-book-open", restricted: true, type: class extends foundry.applications.api.ApplicationV2 { async render() { importarManual(); return this; } } });
  game.keybindings.register(ID, "post", { name: "WS.CommandPost", editable: [{ key: "KeyP", modifiers: ["Shift"] }], onDown: () => { abrirPuesto(); return true; } });
  return foundry.applications.handlebars.loadTemplates(["part-attrs", "part-combat", "part-kit", "part-buttons"].map(x => `${RUTA}/templates/${x}.hbs`));
});

Hooks.once("ready", async () => { document.body.classList.add("ws-mundo"); await buscarLaminas(); });
Hooks.on("renderChatMessageHTML", alPintar);
Hooks.on("renderCombatTracker", ocultaOrden);
for (const h of ["updateActor", "createActor", "deleteActor", "createActiveEffect", "deleteActiveEffect", "updateItem"]) Hooks.on(h, () => game.ready && refrescaPuesto());
// Un actor recién llegado del compendio se viste con lo importado del manual.
Hooks.on("preCreateActor", a => { const u = ropa(a); if (u) a.updateSource(u); });
// Cada cual ve los compendios en su idioma, salvo que pida los dos.
Hooks.on("renderCompendiumDirectory", (app, el) => {
  if (game.settings.get(ID, "allPacks")) return; el = el instanceof HTMLElement ? el : el[0]; const otra = lengua() === "es" ? "en" : "es";
  for (const x of el.querySelectorAll("[data-pack]")) if (new RegExp(`^${ID}\\..+-${otra}$`).test(x.dataset.pack)) x.remove();
  for (const f of el.querySelectorAll(".directory-item.folder")) if (/^War Stories \(/.test(f.querySelector(".folder-name, h3, header")?.textContent.trim() ?? "") && !f.querySelector("[data-pack]")) f.remove();
});

const conSoldado = f => { const a = mio(); return a ? f(a) : void ui.notifications.warn(t("SelectActor")); };
Hooks.on("getSceneControlButtons", c => {
  const h = c.tokens?.tools; if (!h) return; const pon = (name, title, icon, order, onChange, visible = true) => { h[name] = { name, title, icon, order, button: true, visible, onChange }; };
  pon("wsPost", "WS.CommandPost", "fa-solid fa-tower-observation", 90, () => abrirPuesto()); pon("wsSheet", "WS.OpenMySheet", "fa-solid fa-id-badge", 91, () => conSoldado(a => a.sheet.render({ force: true }))); pon("wsAsk", "WS.AskTest", "fa-solid fa-bullhorn", 92, () => unaVez("pedir", pedir), game.user.isGM);
});
// Menú del combate: otra carta con Reflejos rápidos, o robar de nuevo.
Hooks.on("getCombatantContextOptions", (app, menu) => {
  const de = li => game.combat?.combatants.get(li.dataset?.combatantId), visible = li => { const c = de(li); return dinamica() && !!c?.actor?.system.talents?.has("fastReflexes") && c.isOwner; }, usa = li => { const c = de(li); return game.user.isGM ? game.combat.otraCarta(c) : ui.notifications.info(t("AskGMRedraw")); };
  menu.push({ name: "WS.RedrawCard", label: "WS.RedrawCard", icon: '<i class="fa-solid fa-clone"></i>', condition: visible, visible, callback: usa, onClick: (ev, li) => usa(li) });
});

/** Usa un arma, un objeto o un talento desde la barra de macros. */
function macro(tipo, nombre) { return unaVez(`macro|${tipo}|${nombre}`, async () => conSoldado(a => { const i = a.items.find(x => x.type === tipo && x.name === nombre); return !i ? void ui.notifications.warn(t("NotFound", { a: a.name, n: nombre })) : tipo === "weapon" ? attack(a, i) : usar(i); })); }
Hooks.on("hotbarDrop", (barra, d, hueco) => {
  const i = d.type === "Item" ? fromUuidSync(d.uuid) : null; if (!["weapon", "gear", "talent", "medal", "specialization"].includes(i?.type)) return;
  Macro.implementation.create({ name: i.name, type: "script", img: i.img, command: `game.warstories.macro(${JSON.stringify(i.type)}, ${JSON.stringify(i.name)});` }).then(m => game.user.assignHotbarMacro(m, hueco)); return false;
});
