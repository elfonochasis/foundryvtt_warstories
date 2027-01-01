import test from "node:test";
import assert from "node:assert/strict";
import { ajustes, botones, cargar, director, ficha, jugador, pintar, pulsar, recluta, sim, ultimo } from "./simulador.mjs";
const B = await cargar(), eq = assert.equal, como = async (u, f) => { const a = game.user; game.user = u; try { return await f(); } finally { game.user = a; } }, limpia = () => { sim.dados.length = 0; sim.respuestas.length = 0; canvas.tokens.placeables.length = 0; canvas.tokens.controlled = []; for (const u of [director, jugador]) u.targets = new Set(); jugador.character = null; game.actors.clear(); game.combat = null; };
const arma = (a, k) => a.items.find(i => i.type === "weapon" && i.system.key === k), T = m => m.flags.warstories.test;

for (const l of ["es", "en"]) test(`todas las hojas se pintan (${l})`, async () => {
  game.i18n.lang = l; limpia();
  for (const [p, hoja, pl] of [["soldiers", B.HojaPJ, "character"], ["npcs", B.HojaPNJ, "npc"], ["vehicles", B.HojaVehiculo, "vehicle"]]) for (const d of sim.packs[`${p}-${l}`]) {
    const a = recluta(`${p}-${l}`, d.name), h = new hoja(a); for (const ed of [false, true]) { h._edicion = ed; const html = pintar(`templates/${pl}.hbs`, await h._prepareContext({})); assert.ok(!/undefined|NaN|\[object/.test(html), `${d.name}: ${html.match(/.{80}(undefined|NaN|\[object).{40}/s)?.[0]}`); }
    if (p === "soldiers") eq(a.system.end.max, d.system.end.max, d.name);
  }
  const x = recluta(`soldiers-${l}`, "John Reeves"); for (const p of ["weapons", "gear", "traits"]) for (const d of sim.packs[`${p}-${l}`]) { const { _id, ...o } = d, [i] = await x.createEmbeddedDocuments("Item", [o]), html = pintar("templates/item.hbs", await new B.HojaObjeto(i)._prepareContext({})); assert.ok(!/undefined|NaN|\[object/.test(html), d.name); }
  const html = pintar("templates/post.hbs", await new B.Puesto()._prepareContext()); assert.ok(html.includes("John Reeves")); game.i18n.lang = "es";
});
test("prueba, forzar, FUBAR y Golpe de Suerte", async () => {
  limpia(); const a = recluta("soldiers-es", "John Reeves", jugador); jugador.character = a;
  await como(jugador, async () => {
    sim.dados = [6, 1, 3, 4, 2, 5]; const m = await B.test(a, "rangedCombat", { fast: true }); eq(T(m).dice.length, 7); // 5 de Agilidad y 2 de Armas de fuego
    sim.dados = [1, 2, 3, 4, 5]; await pulsar(B, m, "push"); eq(a.system.fubar, 1); eq(T(m).dice[0], 6); assert.ok(!botones(B, m).includes("push"));
    sim.dados = [6, 6, 6]; const n = await B.test(a, "tech", { fast: true }); eq(T(n).dice.length, 3); await pulsar(B, n, "gainLucky"); eq(a.system.lucky, 2); await pulsar(B, n, "gainLucky"); eq(a.system.lucky, 2);
  });
});
test("disparo completo: distancia, munición, daño, crítico y aplicación en un PNJ", async () => {
  limpia(); const a = recluta("soldiers-es", "John Reeves", jugador), e = recluta("npcs-es", "Soldado de infantería alemán"), g = arma(a, "garand"); jugador.character = a; ficha(a); const f = ficha(e, 80, 0); jugador.targets = new Set([f]);
  await como(jugador, async () => {
    sim.respuestas.push((o, el) => { eq(el.querySelector("[name=band]").value, "medium"); assert.match(el.querySelector("[data-ammo]").textContent, /1 de 8/); return { mode: "rf" }; }); sim.dados = [6, 6, 6, 2, 2, 2, 2, 2];
    const m = await B.attack(a, g); eq(g.system.ammo.value, 5); eq(a.system.act.slow, true); eq(T(m).dice.length, 8); // 7 + 1 de fuego rápido - 1 de alcance medio + 1 de Tirador certero
    sim.respuestas.push((o, el) => { eq(el.querySelector("[name=dmgx]").value, "2"); return {}; }); sim.dados = [8, 7, 4]; await pulsar(B, m, "damage"); const d = ultimo(), D = d.flags.warstories.damage; eq(D.total, 12); eq(D.pts, 3); eq(D.loc, "torso"); eq(D.left, 3);
    await pulsar(B, d, "applyDamage");
  });
  eq(e.system.end.value, 0); assert.ok(e.statuses.has("incapacitated"));
});
test("un personaje herido: estados, herida crítica, supresión y curación", async () => {
  limpia(); const a = recluta("soldiers-es", "John Reeves", jugador), md = recluta("soldiers-es", "James Talbot"), e = recluta("npcs-es", "Soldado de infantería alemán"); jugador.character = a; const f = ficha(a, 30, 0); ficha(e); ficha(md, 31, 0); director.targets = new Set([f]);
  sim.respuestas.push({}); sim.dados = [6, 1, 1, 1, 1]; const m = await B.attack(e, arma(e, "kar98")); sim.respuestas.push({ ex0head: true }); sim.dados = [9, 10, 2, 2, 2, 3]; await pulsar(B, m, "damage"); const D = ultimo().flags.warstories.damage; eq(D.loc, "head"); eq(D.pts, 3); assert.ok(D.crit);
  await pulsar(B, ultimo(), "applyDamage"); eq(a.system.end.value, 2); eq(a.system.conds.str, 1); eq(a.system.pending.n, 2); assert.ok(a.items.some(i => i.type === "injury"));
  await a.cond("agi", 1); await a.cond("emp", 1); eq(a.system.pending.n, 0); await assert.doesNotReject(a.cond("str", 9));
  director.targets = new Set([f]); sim.respuestas.push({ p: a.uuid }, { q: "end" }, {}); sim.dados = [6, 6, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]; await B.aid(md, "firstaid"); const h = ultimo(); sim.respuestas.push({ end: 2 }); await pulsar(B, h, "applyHeal"); eq(a.system.end.value, 4); eq(a.system.treated, true);
});
test("supresión con ametralladora y campo de fuego", async () => {
  limpia(); const a = recluta("soldiers-es", "John Reeves", jugador), e = recluta("npcs-es", "Ametrallador alemán"); jugador.character = a; const f = ficha(a, 50, 0); ficha(e); director.targets = new Set([f]); const mg = arma(e, "mg34");
  sim.respuestas.push({ mode: "fa-s" }); sim.dados = [6, 6, 6]; const m = await B.attack(e, mg); assert.ok(mg.system.ammo.value < 250); eq(e.system.act.fast, true); assert.ok(botones(B, m).includes("crossField"));
  await como(jugador, async () => { sim.respuestas.push({}); sim.dados = Array(12).fill(2); await pulsar(B, m, "suppressTest"); const g = ultimo(); eq(T(g).skill, "guts"); await pulsar(B, g, "getSuppressed"); }); assert.ok(a.statuses.has("suppressed"));
});
test("granada: radio, daño menguante y fallo", async () => {
  limpia(); const a = recluta("soldiers-es", "John Reeves", jugador), l = [[15, 0], [18, 0], [23, 0], [60, 0]].map(([x, y]) => { const e = recluta("npcs-es", "Soldado de infantería alemán"); ficha(e, x, y); return e; }); ficha(a); const g = arma(a, "m2a1"), n = g.system.qty; director.targets = new Set([l[0].ficha]);
  sim.respuestas.push({}); sim.dados = [6, 6, 2, 2, 2, 2, 2]; const m = await B.attack(a, g); eq(g.system.qty, n - 1); sim.respuestas.push({}); const antes = game.messages.size; await pulsar(B, m, "damage"); eq(game.messages.size - antes, 3); eq(ultimo().flags.warstories.damage.o.ring, 1);
  director.targets = new Set([l[0].ficha]); sim.respuestas.push({}); sim.dados = Array(9).fill(2); const x = await B.attack(a, g); sim.dados = [1]; await pulsar(B, x, "missed"); assert.ok(botones(B, ultimo()).includes("damageFrom"));
});
test("cuerpo a cuerpo con parada", async () => {
  limpia(); const a = recluta("soldiers-es", "Roger Kincaid", jugador), e = recluta("npcs-es", "Soldado de infantería alemán"); jugador.character = a; const f = ficha(a, 1, 0); ficha(e); director.targets = new Set([f]); const [c] = await e.createEmbeddedDocuments("Item", [structuredClone(sim.packs["weapons-es"].find(w => w.system.key === "bayonet"))]);
  sim.respuestas.push({}); sim.dados = [6, 6, ...Array(9).fill(2)]; const m = await B.attack(e, c); sim.dados = []; await como(jugador, async () => { sim.respuestas.push({ k: "nimble" }, {}); sim.dados = [6, 6, 6]; await pulsar(B, m, "oppose"); }); eq(T(m).opp.s >= 3, true); eq(a.system.act.fast, true); assert.ok(!botones(B, m).includes("damage"));
});
test("carro contra carro: AP, blindaje, averías y carga del cañón", async () => {
  limpia(); const s = recluta("vehicles-es", "M4 Sherman"), p = recluta("vehicles-es", "Panzer IV"), t = recluta("soldiers-es", "Lawrence Beard"); ficha(s); const f = ficha(p, 100, 0); await s.update({ "system.crew": [{ uuid: t.uuid, post: "gunner" }] }); director.targets = new Set([f]); const g = s.items.find(i => i.system.cat === "gun");
  sim.respuestas.push({ shell: "ap", face: "sides" }); sim.dados = Array(12).fill(6); const m = await B.attack(s, g); eq(s.system.loaded, false); sim.respuestas.push({ face0: "sides", dmgx: 0 }); sim.dados = [10, 4, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]; await pulsar(B, m, "damage"); const D = ultimo().flags.warstories.damage; eq(D.total, 14); eq(D.loc, "body"); eq(D.pts, 5); assert.ok(D.save.length); 
  await pulsar(B, ultimo(), "applyDamage"); eq(p.system.chassis.value < 7, true); eq(p.system.crits.length >= 1, true); await B.loadGun(s); eq(s.system.loaded, true); await g.update({ "system.jammed": true }); eq(await B.attack(s, g), undefined);
  for (const loc of ["armament", "body", "locomotion", "engine"]) for (let n = 1; n <= 10; n++) await B.vehicleCritical(recluta("vehicles-es", "Tiger I"), loc, n);
  sim.respuestas.push({}); await B.drive(s, true);
});
test("todas las heridas críticas se aplican", async () => { limpia(); for (const loc of ["head", "torso", "leg", "arm"]) for (let n = 1; n <= 10; n++) { const a = recluta("soldiers-es", "Carl Jones"); await B.injure(a, loc, n); assert.ok(a.items.some(i => i.type === "injury") || a.statuses.has("dead"), `${loc} ${n}`); } });
test("combate por cartas: orden, grupos, cambio de asalto y hemorragia", async () => {
  limpia(); const a = recluta("soldiers-es", "John Reeves", jugador), b = recluta("soldiers-es", "Jacob Corbin", jugador), e = recluta("npcs-es", "Soldado de infantería alemán"); const c = new B.WSCombat({ combatants: [a, b, e, e].map((x, i) => ({ _id: `c${i}`, actorId: x.id })) }); game.combat = c; game.combats.set(c.id, c); await c.startCombat();
  const v = c.combatants.map(x => x.initiative); assert.ok(v.every(n => n >= 1 && n <= 10)); eq(v[2], v[3]); eq(new Set(v).size, 3); const o = c.turns.map(x => x.initiative); assert.deepEqual(o, [...o].sort((x, y) => x - y));
  await a.efecto("bleeding", true); await a.acts({ slow: true, fast: true }); await a.efecto("suppressed", true); const end = a.system.end.value; for (let i = 0; i < 4; i++) await c.nextTurn(); eq(c.round, 2); eq(a.system.end.value, end - 1); eq(a.statuses.has("suppressed"), false); eq(a.system.act.fast, false);
  await a.update({ "system.end.value": 1 }); await c.nextRound(); assert.ok(a.system.dying > 0); for (let i = 0; i < 7 && !a.statuses.has("dead"); i++) await c.nextRound(); assert.ok(a.statuses.has("dead"));
  await b.efecto("stunned", true); await b.update({ "system.stun": 1 }); while (b.statuses.has("stunned")) await c.nextTurn();
  ajustes.set("initiative", "static"); await c.combatants.get("c1").setFlag("warstories", "extra", 1); await c.nextRound(); ajustes.set("initiative", "dynamic");
});
test("estrés, fatiga de combate y peligros", async () => {
  limpia(); const a = recluta("soldiers-es", "John Reeves", jugador); jugador.character = a; await B.request({ skill: "guts", hits: 3, tipo: "men", motivo: "Bombardeo", tags: [] }); const m = ultimo();
  await como(jugador, async () => { sim.respuestas.push({}); sim.dados = [6, 2, 2, 2, 2, 2, 2]; await pulsar(B, m, "answer"); const r = ultimo(); sim.dados = []; await pulsar(B, r, "takeHits"); }); eq(a.system.end.value, 3); eq(a.system.conds.int, 1);
  sim.dados = [5]; await a.hurt(3, { tipo: "men" }); eq(a.system.trauma, 1); assert.ok(a.items.some(i => i.type === "trauma"));
  for (const k of ["fire", "cold", "poison", "debris", "fall", "drown", "hunger", "thirst", "sleep"]) { const x = recluta("soldiers-es", "Carl Jones"); sim.respuestas.push({ k, n: 4, m: 6 }, {}, {}); await B.hazard({ quien: [x] }); sim.respuestas.length = 0; }
});
test("alistamiento por arquetipo y por trayectoria", async () => {
  for (const l of ["es", "en"]) {
    limpia(); game.i18n.lang = l; const a = new CONFIG.Actor.documentClass({ name: "Nuevo", type: "character", items: [] }), c = new B.Creacion(a), s = c.s; const pinta = async () => { const h = pintar("templates/create.hbs", await c._prepareContext()); assert.ok(!/undefined|NaN|\[object/.test(h), h.match(/.{80}(undefined|NaN|\[object).{40}/s)?.[0]); };
    await pinta(); for (const [k, n] of [["agi", 2], ["str", 1]]) for (let i = 0; i < n; i++) c.suma(`attrs.${k}`, 1); eq(s.attrs.agi, 5); c.suma("attrs.str", 1); eq(s.attrs.str, 4);
    s.lv = { rangedCombat: 3, stamina: 2, guts: 2, closeCombat: 1, nimble: 1, perception: 1 }; for (const k of ["grunt", "sharpshooter", "tough"]) c.elige("traits", k); s.flaw = "X"; s.virtue = "Y"; s.name = "Harry"; assert.deepEqual(B.fallos(s), []); await pinta(); await c.terminar(); eq(a.name, "Harry"); assert.ok(arma(a, "garand")); eq(a.system.specs.paratrooper, 1); eq(a.system.end.value, 7); eq(a.system.dice.rangedCombat, 8);
    const b = new CONFIG.Actor.documentClass({ name: "Otro", type: "character", items: [] }), d = new B.Creacion(b), z = d.s; z.modo = "life";
    for (let vuelta = 0; vuelta < 30; vuelta++) { await d.azar("nat"); await d.azar("up"); await d.azar("pw.0"); await d.azar("war"); await pintaDe(d); }
    d.elige("up", 1); d.elige("upEv", 0); d.elige("pw.0.c", 0); d.elige("pw.0.j", 0); d.elige("pw.0.e", 1); d.elige("war", 0); d.elige("branch", "army"); d.elige("warRole", 1); const ctx = await d._prepareContext(), da = (k, n) => { let q = n; while (q > 0) for (const p of ctx.bloques.find(x => x.k === k).pasos) if (q > 0) { d.suma(p.c, 1); q--; } };
    da("up", 3); da("pw0", 2); da("war", 4); if (!B.habilidades(z).rangedCombat) { const k = Object.keys(z.warSk)[0]; z.warSk[k]--; z.warSk.rangedCombat = 1; } z.attrs = { str: 4, agi: 4, int: 3, emp: 4 }; z.key = B.claves(z)[0]; d.elige("traits", "tough"); z.pw[0].trait = "clever"; z.warSpec = "sharpshooter"; z.name = "Bill"; z.flaw ||= "X"; z.virtue ||= "Y"; assert.deepEqual(B.fallos(z), []); await d.terminar(); eq(b.name, "Bill"); eq(Object.values(b.system.skills).reduce((x, y) => x + y, 0), 10); game.i18n.lang = "es";
  }
  async function pintaDe(d) { const h = pintar("templates/create.hbs", await d._prepareContext()); assert.ok(!/undefined|NaN|\[object/.test(h), h.match(/.{80}(undefined|NaN|\[object).{40}/s)?.[0]); }
});
test("experiencia, talentos y Golpes de Suerte entre jugadores", async () => {
  limpia(); const a = recluta("soldiers-es", "John Reeves", jugador), b = recluta("soldiers-es", "Jacob Corbin"); jugador.character = a; await a.update({ "system.xp.value": 12, "system.lucky": 2 });
  await como(jugador, async () => { sim.respuestas.push({ k: "skill:guts" }); await B.avanzar(a); eq(a.system.skills.guts, 3); eq(a.system.xp.value, 7); sim.respuestas.push({ k: "talent:tough" }); const m = a.system.end.max; await B.avanzar(a); eq(a.system.end.max, m + 2); eq(a.system.xp.value, 0); sim.respuestas.push({ k: "give", a: b.uuid }); await b.update.call; await B.gastarSuerte(a); eq(b.system.lucky, 2); eq(a.system.lucky, 1); });
  const [t] = await a.createEmbeddedDocuments("Item", [structuredClone(sim.packs["traits-es"].find(x => x.system.key === "secondWind"))]); await a.update({ "system.conds.str": 2 }); sim.dados = [2]; await B.usar(t); eq(a.system.conds.str, 0); eq(t.system.used, 1); await B.usar(t); await B.sesionNueva(); eq(t.system.used, 0);
});
test("puesto de mando: misión, batalla, marcha, rebusca y secundarios", async () => {
  limpia(); const a = recluta("soldiers-es", "John Reeves", jugador), p = new B.Puesto(); jugador.character = a; await B.misionNueva(); eq(a.system.lucky, 1); eq(ajustes.get("fubar"), 1); await B.Puesto.DEFAULT_OPTIONS.actions.empezar.call(p); eq(ajustes.get("battle").da, 4); for (let i = 0; i < 8; i++) { await B.battleRoll(); pintar("templates/post.hbs", await p._prepareContext()); }
  for (const f of [() => B.tabla("feature"), B.hayEncuentro, () => B.impactoSecundarios(6), B.enfermedad, B.structural]) { sim.respuestas.length = 0; await f(); ultimo(); } for (let i = 0; i < 6; i++) { sim.respuestas.push({ name: "", r: String(i) }); await B.crearSecundario(); } eq(game.actors.filter(x => x.system.bc).length, 6);
  sim.respuestas.push({ k: "perception" }, {}); sim.dados = [6, 6, 2, 2]; await B.rebuscar(a); const m = ultimo(); sim.dados = []; await pulsar(B, m, "scavenge"); sim.respuestas.push({ mision: 2 }); await B.repartirPX(); eq(a.system.xp.value, 3);
  sim.respuestas.push({ skill: "perception", mod: 1 }); await B.pedir(); assert.ok(botones(B, ultimo()).includes("answer")); await B.setFubar(3); for (const k of ["push", "react", "badluck"]) { sim.respuestas.push({}); await B.gastarFubar(k); } eq(ajustes.get("fubar"), 0);
});
test("cada acción de la hoja responde", async () => {
  limpia(); const a = recluta("soldiers-es", "James Talbot"), b = recluta("soldiers-es", "John Reeves"); ficha(a); director.targets = new Set([ficha(b, 3, 0)]); await b.hurt(2); await b.efecto("bleeding", true); await a.update({ "system.skills.command": 1 });
  for (const [k, x] of Object.entries(B.ACCIONES)) { sim.respuestas.length = 0; await a.update({ "system.act": { slow: false, fast: false } }); await x[2](a); }
  await b.efecto("incapacitated", true); sim.dados = [2, 2, 2, 2, 2]; await B.ACCIONES.coup[2](a); assert.ok(b.statuses.has("dead")); for (const m of game.messages) for (const k of botones(B, m)) if (!["push", "oppose", "damage", "missed", "applyDamage"].includes(k)) { sim.respuestas.length = 0; await pulsar(B, m, k).catch(e => { if (!/sin botón/.test(e.message)) throw e; }); }
});
test("el punto de entrada arranca en v13 y en v14, con todos sus ajustes traducidos", async () => {
  limpia(); const { default: fs } = await import("node:fs"), m = JSON.parse(fs.readFileSync("system.json", "utf8")), l = JSON.parse(fs.readFileSync("lang/es.json", "utf8")).WS, dado = k => k.replace(/^WS\./, "").split(".").reduce((a, x) => a?.[x], l);
  for (const v14 of [false, true]) {
    const h = {}, reg = {}; Hooks.on = Hooks.once = (k, f) => { (h[k] ??= []).push(f); }; const hojas = []; CONFIG.statusEffects = v14 ? { dead: {}, blind: {} } : [{ id: "dead" }]; CONFIG.specialStatusEffects = {}; CONFIG.Combat = {};
    Object.assign(game.settings, { register: (i, k, d) => { reg[k] = d; }, registerMenu() {} }); game.keybindings = { register() {} }; foundry.applications.apps = { DocumentSheetConfig: { registerSheet: (d, i, c, o) => hojas.push(...o.types) } }; foundry.applications.handlebars.loadTemplates = async l => l; globalThis.Actor.implementation ??= CONFIG.Actor.documentClass;
    await import(`../warstories.mjs?${v14}`); for (const f of h.init) { try { await f(); } catch (e) { if (!/soporte/.test(e.stack)) throw e; } }
    assert.deepEqual(new Set(hojas), new Set([...Object.keys(m.documentTypes.Actor), ...Object.keys(m.documentTypes.Item)])); eq(v14 ? CONFIG.statusEffects.prone.id : CONFIG.statusEffects.find(e => e.id === "prone").id, "prone"); for (const k of ajustes.keys()) if (!reg[k]) assert.fail(`ajuste ${k} sin registrar`);
    for (const [k, d] of Object.entries(reg)) if (d.config && d.name?.startsWith("WS.")) for (const x of [d.name, d.hint, ...Object.values(d.choices ?? {})]) assert.ok(dado(x), `${k}: ${x}`);
    const c = { tokens: { tools: {} } }; for (const f of h.getSceneControlButtons) f(c); eq(Object.keys(c.tokens.tools).length, 3); for (const x of Object.values(c.tokens.tools)) assert.ok(dado(x.title), x.title);
  }
});

test("lo que falló en el Foundry real: doble clic y daño aplicado dos veces a la vez", async () => {
  const { unaVezCada, enCola } = await import("../module/uno-a-uno.mjs"); let n = 0, v = 0; const A = unaVezCada({ async tirar() { n++; await new Promise(r => setTimeout(r, 5)); } }), w = { id: "v" }, b = { dataset: { k: "guts" } };
  await Promise.all([A.tirar.call(w, null, b), A.tirar.call(w, null, b)]); assert.equal(n, 1); await A.tirar.call(w, null, b); assert.equal(n, 2);
  const suma = () => enCola("x", async () => { const q = v; await new Promise(r => setTimeout(r, 2)); v = q + 1; }); await Promise.all([suma(), suma(), suma()]); assert.equal(v, 3);
});
