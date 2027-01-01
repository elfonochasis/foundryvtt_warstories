/** Tarjetas de chat, diálogos y utilidades comunes. */
import { ID, RUTA, t, tx } from "./config.mjs";
import { aplicarModo } from "./modos.mjs";
import { enCola } from "./uno-a-uno.mjs";

export const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
export const pintar = (p, d) => foundry.applications.handlebars.renderTemplate(`${RUTA}/templates/${p}.hbs`, d);
export const tira = async f => new Roll(String(f)).evaluate();
export const caras = r => r.dice.flatMap(d => d.results.filter(x => x.active !== false).map(x => x.result));
export const d6s = async n => { const r = await tira(`${Math.max(1, n)}d6`); return { r, v: caras(r) }; };
export const boton = ({ do: accion, icon = "", l, for: para = "", once = false, cls = "", ...d }) => ({ accion, icon, l, para, once, cls, datos: JSON.stringify(d) });
const retrato = a => a?.token?.texture?.src || a?.img || "";

export async function publica(actor, content, flags = {}, extra = {}) {
  const m = { speaker: ChatMessage.getSpeaker(actor ? { actor } : {}), content, flags: { [ID]: flags }, ...extra };
  if (m.rolls?.length) m.sound = CONFIG.sounds?.dice;
  return ChatMessage.create(aplicarModo(m));
}
export const carta = async (actor, plantilla, d, flags, extra) => publica(actor, await pintar(`chat-${plantilla}`, { ...d, botones: d.botones?.map(boton), actor: actor?.name, img: retrato(actor) }), flags, extra);
export const aviso = (actor, titulo, lineas = [], { botones = [], flags, tono = "", ...extra } = {}) => carta(actor, "nota", { titulo, lineas: [].concat(lineas).filter(Boolean), botones, tono }, flags, extra);

/* Campos de formulario */
export const campo = (l, control, cls = "") => `<label class="ws-campo ${cls}"><span>${l}</span>${control}</label>`;
export const casilla = (name, l, on = false, extra = "") => `<label class="ws-check"><input type="checkbox" name="${name}" ${on ? "checked" : ""} ${extra}><span>${l}</span></label>`;
export const numero = (name, v = 0, o = {}) => `<span class="ws-paso"><button type="button" data-paso="-1" aria-label="${t("Less")}">−</button><input type="number" name="${name}" value="${v}" ${o.min !== undefined ? `min="${o.min}"` : ""} ${o.max !== undefined ? `max="${o.max}"` : ""}><button type="button" data-paso="1" aria-label="${t("More")}">+</button></span>`;
export const opciones = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${esc(k)}" ${String(k) === String(sel) ? "selected" : ""}>${esc(v)}</option>`).join("");
export const lista = (name, o, sel) => `<select name="${name}">${opciones(o, sel)}</select>`;
export const fichas = (name, o, sel, { tipo = "radio", cls = "" } = {}) => `<div class="ws-fichas ${cls}">${Object.entries(o).map(([k, v]) => { const x = typeof v === "string" ? { l: v } : v; return `<label class="ws-ficha" ${x.tip ? `data-tooltip="${esc(x.tip)}"` : ""}><input type="${tipo}" name="${name}" value="${esc(k)}" ${[].concat(sel ?? []).map(String).includes(String(k)) ? "checked" : ""} ${x.no ? "disabled" : ""}><span>${x.html ?? esc(x.l)}</span></label>`; }).join("")}</div>`;
export const nombres = (o, filtro = () => true) => Object.fromEntries(Object.entries(o).filter(([k, v]) => filtro(k, v)).map(([k, v]) => [k, tx(v.l ?? v)]));

/** Lee un formulario: casillas a sí o no, números a número, selecciones múltiples a lista. */
export function leer(form) {
  const r = {};
  for (const e of form.elements) {
    if (!e.name || e.disabled) continue;
    if (e.type === "checkbox" && e.value === "on") r[e.name] = e.checked;
    else if (e.type === "checkbox") { r[e.name] ??= []; if (e.checked) r[e.name].push(e.value); }
    else if (e.type === "radio") { if (e.checked) r[e.name] = e.value; }
    else if (e.type === "number") r[e.name] = Number(e.value) || 0;
    else r[e.name] = e.value;
  }
  return r;
}
export async function pregunta({ titulo, contenido, ok = t("Accept"), icono = "fa-solid fa-check", ancho = 480, render, botones }) {
  const v = await foundry.applications.api.DialogV2.wait({
    window: { title: titulo }, classes: [ID, "ws-dialogo"], position: { width: ancho }, rejectClose: false, content: contenido,
    render: (ev, d) => { const el = d.element ?? d; pasos(el); render?.(el); },
    buttons: (botones ?? [{ action: "ok", label: ok, icon: icono, default: true }]).map(b => ({ ...b, callback: (ev, el) => ({ ...leer(el.form), boton: b.action }) }))
  });
  return v && typeof v === "object" ? v : null;
}
/** Botones de más y menos junto a los números. */
export function pasos(el) {
  el.querySelectorAll("[data-paso]").forEach(b => b.addEventListener("click", () => { const i = b.parentElement.querySelector("input"); b.dataset.paso > 0 ? i.stepUp() : i.stepDown(); i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); }));
}
export const confirma = (titulo, texto) => foundry.applications.api.DialogV2.confirm({ window: { title: titulo }, classes: [ID, "ws-dialogo"], rejectClose: false, content: `<p>${texto}</p>` });

/* Personajes y blancos */
export const soldado = a => ["character", "npc"].includes(a?.type);
export const jugadores = () => { const l = game.actors.filter(a => a.type === "character"), c = l.filter(a => a.hasPlayerOwner); return c.length ? c : l; };
export function mio(tipo = soldado) {
  const f = canvas.tokens?.controlled[0]?.actor; if (f && tipo(f) && f.isOwner) return f;
  if (game.user.character && tipo(game.user.character)) return game.user.character;
  const l = game.actors.filter(a => a.type === "character" && tipo(a) && a.isOwner); return !game.user.isGM && l.length === 1 ? l[0] : null;
}
/** Fichas marcadas como blanco. */
export const blancos = () => [...(game.user.targets ?? [])].filter(x => x.actor).map(x => ({ uuid: x.actor.uuid, token: x.document?.uuid ?? "", name: x.name || x.actor.name, actor: x.actor, obj: x }));
export const centro = x => x?.center ?? x?.object?.center;
export function distancia(a, b) { const p = centro(a), q = centro(b); return p && q && canvas.grid ? canvas.grid.measurePath([p, q]).distance : null; }
export const fichaDe = a => a?.token?.object ?? a?.getActiveTokens?.()[0] ?? null;

/* Lo que un jugador no puede tocar lo hace el cliente del DJ, solo con estas operaciones y con los datos acotados. */
export const GM = {};
export const QUERY = `${ID}.do`;
export async function delegar(que, datos) {
  // Siempre en el mismo navegador, también si hay dos directores: así nada se aplica dos veces.
  const dj = game.users.activeGM; if (!dj && !game.user.isGM) return void ui.notifications.warn(t("NeedGM"));
  if (!dj || dj === game.user) return GM[que](datos, game.user);
  return dj.query(QUERY, { que, datos }, { timeout: 30000 });
}
export const alPreguntar = async ({ que, datos }, { user } = {}) => { if (!game.user.isGM || !Object.hasOwn(GM, que)) return null; const r = await GM[que](datos ?? {}, user ?? null); return r === undefined ? true : JSON.parse(JSON.stringify(r)); };

/** Guarda el estado de una tarjeta y la vuelve a pintar. */
export async function repinta(m, clave, estado, pinta, rolls) {
  const d = { content: await pinta(estado), flags: { [ID]: { [clave]: estado } }, ...(rolls ? { rolls: rolls.map(r => r.toJSON?.() ?? r) } : {}) };
  return m.isOwner ? m.update(d) : delegar("message", { id: m.id, clave, estado, content: d.content });
}
GM.message = ({ id, clave, estado, content }) => ["test", "damage", "used"].includes(clave) ? game.messages.get(id)?.update({ content, flags: { [ID]: { [clave]: estado } } }).then(() => true) : null;

/** Fondo de FUBAR del DJ. */
export const fubarPool = () => game.settings.get(ID, "fubar");
export const setFubar = n => (game.user.isGM ? game.settings.set(ID, "fubar", Math.max(0, n)) : null);
GM.fubar = ({ n = 1 }) => enCola("fubar", () => setFubar(fubarPool() + Math.max(0, Math.min(1, n))));
