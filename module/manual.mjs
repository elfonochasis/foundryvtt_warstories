/**
 * Ilustraciones y páginas del manual. El sistema no las distribuye: el DJ elige su PDF y todo se extrae en su
 * navegador y se guarda en una carpeta de datos que comparten sus mundos.
 */
import { ID, t, tx } from "./config.mjs";
import { CARPETA, deFabrica, retratoDe } from "./plates.mjs";
import { campo, casilla, pregunta } from "./cards.mjs";
export const PAGINAS = 262;
/** Láminas por página: [nombre, centro x, centro y] en puntos. «ret» lleva fondo y se usa tal cual; el resto está recortado. */
export const LAMINAS = {
  24: [["arq-rifleman", 230, 198], ["arq-scout", 440, 198]], 25: [["arq-medic", 170, 191], ["arq-specialist", 384, 191]], 26: [["arq-leader", 232, 191], ["arq-engineer", 446, 194]], 27: [["arq-partisan", 168, 191], ["arq-correspondent", 394, 191]],
  48: [["ret-reeves", 475, 176]], 242: [["ret-roosevelt", 475, 149]], 243: [["ret-beard", 475, 150]], 244: [["ret-parker", 475, 149]], 245: [["ret-kincaid", 475, 149]], 246: [["ret-jones", 475, 149]], 247: [["ret-corbin", 475, 149]], 248: [["ret-talbot", 475, 149]], 249: [["ret-rousseau", 475, 149]],
  211: [["fig-abwehr", 385, 236]], 214: [["fig-soldier", 446, 224], ["fig-officer", 447, 556]], 123: [["veh-sherman", 384, 283]], 124: [["veh-firefly", 228, 125]], 125: [["veh-panther", 170, 374], ["veh-panzer4", 384, 147], ["veh-tiger", 384, 568]],
  140: [["arm-highPower", 238, 141], ["arm-lebelRev", 444, 143], ["arm-enfield2", 238, 400], ["arm-p38", 446, 409], ["arm-c96", 232, 272], ["arm-colt", 448, 277], ["arm-luger", 238, 541], ["arm-webley", 447, 535], ["arm-welrod", 228, 652]],
  142: [["arm-springfield", 335, 108], ["arm-kar98", 335, 455], ["arm-garand", 335, 245], ["arm-gewehr43", 335, 586], ["arm-enfield17", 335, 177], ["arm-leeMk3", 335, 521], ["arm-carbine", 335, 314], ["arm-m97", 335, 655]],
  144: [["arm-fg42", 228, 95], ["arm-thompson", 442, 103], ["arm-stenMk5", 228, 453], ["arm-lanchester", 228, 214], ["arm-stenMk2", 228, 572], ["arm-mp40", 442, 224], ["arm-greaseGun", 442, 351], ["arm-stg44", 442, 462], ["arm-bar", 228, 334]],
  146: [["arm-m1919", 228, 135], ["arm-hotchkiss", 228, 250], ["arm-vickers", 228, 403], ["arm-mg34", 442, 228], ["arm-lewis", 442, 449], ["arm-mg42", 442, 339], ["arm-maxim", 262, 577], ["arm-bren", 442, 117]],
  148: [["arm-m2a1", 183, 601], ["arm-mills", 286, 599], ["arm-sticky", 386, 600], ["arm-shg24", 489, 602]], 149: [["arm-bazooka", 277, 426], ["arm-faust60", 277, 480], ["arm-schreck", 277, 541], ["arm-piat", 277, 632]],
  153: [["arm-rations", 385, 648]], 155: [["arm-hygiene", 387, 245], ["arm-helmet", 389, 423], ["arm-compass", 389, 607]], 156: [["arm-cigarettes", 445, 596]]
};
/** Diarios: [título, primera y última página, solo para el DJ]. */
export const DIARIOS = [[["Manual: cómo se juega y personajes", "Manual: how to play and characters"], 6, 77, 0], [["Manual: combate y heridas", "Manual: combat and damage"], 78, 117, 0], [["Manual: vehículos, armas y equipo", "Manual: vehicles, weapons and gear"], 118, 157, 0], [["Manual: campaña y ambientación", "Manual: campaign and setting"], 158, 262, 1]];
const lienzo = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const webp = (c, nombre, q = .86) => new Promise((si, no) => c.toBlob(b => (b ? si(new File([b], `${nombre}.webp`, { type: "image/webp" })) : no(new Error(nombre))), "image/webp", q));

/** Imágenes de una página con el centro de cada una, en puntos desde la esquina superior izquierda. */
export async function imagenesDe(lib, p) {
  const ops = await p.getOperatorList(), alto = p.view[3], l = [], pila = []; let m = [1, 0, 0, 1, 0, 0];
  const por = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  for (let i = 0; i < ops.fnArray.length; i++) {
    const f = ops.fnArray[i], a = ops.argsArray[i];
    if (f === lib.OPS.save) pila.push(m); else if (f === lib.OPS.restore) m = pila.pop() ?? m; else if (f === lib.OPS.transform) m = por(m, a);
    else if (f === lib.OPS.paintFormXObjectBegin) { pila.push(m); if (a[0]) m = por(m, a[0]); } else if (f === lib.OPS.paintFormXObjectEnd) m = pila.pop() ?? m;
    else if (f === lib.OPS.paintImageXObject) l.push({ id: a[0], x: m[4] + (m[0] + m[2]) / 2, y: alto - (m[5] + (m[1] + m[3]) / 2), w: Math.hypot(m[0], m[1]) });
  }
  return l;
}
async function lienzoDe(p, id) {
  const x = await new Promise(r => (id.startsWith("g_") ? p.commonObjs : p.objs).get(id, r)); if (!x) return null; const c = lienzo(x.width, x.height), g = c.getContext("2d");
  if (x.bitmap) { g.drawImage(x.bitmap, 0, 0); return c; }
  const d = g.createImageData(x.width, x.height), n = x.width * x.height; if (x.data.length === n * 4) d.data.set(x.data); else if (x.data.length === n * 3) for (let j = 0, k = 0; j < n * 4; j += 4, k += 3) { d.data[j] = x.data[k]; d.data[j + 1] = x.data[k + 1]; d.data[j + 2] = x.data[k + 2]; d.data[j + 3] = 255; } else return null; g.putImageData(d, 0, 0); return c;
}
/** Quita los márgenes transparentes. */
export function recortar(c) {
  const g = c.getContext("2d", { willReadFrequently: true }), { data } = g.getImageData(0, 0, c.width, c.height); let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (data[(y * c.width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 <= x0) return c; const r = lienzo(x1 - x0 + 1, y1 - y0 + 1); r.getContext("2d").drawImage(c, -x0, -y0); return r;
}
/** Caras que no están centradas en lo alto de la figura: [x, y, lado] en tanto por uno del ancho, el alto y el alto. */
const CARAS = { "arq-rifleman": [.5, .1, .24], "arq-scout": [.5, .13, .3], "arq-medic": [.32, .15, .3], "arq-specialist": [.5, .1, .24], "arq-leader": [.5, .1, .24], "arq-engineer": [.42, .09, .24], "arq-partisan": [.5, .09, .22], "arq-correspondent": [.5, .1, .22], "fig-abwehr": [.45, .09, .2], "fig-soldier": [.42, .09, .2], "fig-officer": [.42, .09, .2] };
export function cara(c, [fx, fy, fl]) { const l = c.height * fl, r = lienzo(400, 400), g = r.getContext("2d"); g.fillStyle = "#d9d3bd"; g.fillRect(0, 0, 400, 400); g.drawImage(c, c.width * fx - l / 2, c.height * fy - l / 2, l, l, 0, 0, 400, 400); return r; }
/** Saca las ilustraciones: `guarda(canvas, nombre)` recibe cada una. */
export async function sacarLaminas(lib, pdf, guarda, paso = () => {}) {
  for (const [n, l] of Object.entries(LAMINAS)) {
    const p = await pdf.getPage(Number(n)), im = await imagenesDe(lib, p);
    for (const [nombre, x, y] of l) {
      const i = im.filter(q => q.w > 40 && q.w < 500).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (!i || Math.hypot(i.x - x, i.y - y) > 14) continue; let c = await lienzoDe(p, i.id); if (!c) continue;
      if (!nombre.startsWith("ret-")) c = recortar(c); await guarda(c, nombre); if (CARAS[nombre]) await guarda(cara(c, CARAS[nombre]), nombre.replace("-", "-cara-"));
    }
    p.cleanup(); paso(t("ImportPlates"));
  }
}
export async function importarManual() {
  const v = await pregunta({ titulo: t("ImportManual"), ok: t("Import"), icono: "fa-solid fa-book-open", contenido: `<p>${t("ImportText")}</p>${campo("PDF", `<input type="file" name="pdf" accept="application/pdf">`)}${casilla("plates", t("ImportArt"), true)}${casilla("players", t("ImportPlayers"))}${casilla("gm", t("ImportGM"))}` });
  if (!(v?.pdf instanceof File) || !v.pdf.size) return;
  const lib = await import("../lib/pdfjs/pdf.min.mjs"); lib.GlobalWorkerOptions.workerSrc = new URL("../lib/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  const url = URL.createObjectURL(v.pdf), tarea = lib.getDocument({ url, verbosity: 0 }), FP = foundry.applications.apps.FilePicker.implementation, barra = ui.notifications.info(t("ImportOpening"), { progress: true }), diarios = DIARIOS.filter(d => (d[3] ? v.gm : v.players)), total = (v.plates ? Object.keys(LAMINAS).length : 0) + diarios.reduce((s, [, a, b]) => s + b - a + 1, 0); let n = 0;
  const paso = message => barra.update?.({ pct: Math.min(1, ++n / Math.max(1, total)), message });
  try {
    const pdf = await tarea.promise; if (pdf.numPages !== PAGINAS) return void ui.notifications.warn(t("ImportWrong", { f: v.pdf.name, a: PAGINAS, b: pdf.numPages }));
    await FP.createDirectory("data", CARPETA).catch(() => { /* ya existe */ }); const sube = async f => { const r = await FP.upload("data", CARPETA, f, {}, { notify: false }); if (!r?.path) throw new Error(t("ImportNoUpload", { f: f.name })); return r.path; };
    if (v.plates) { const hechas = []; await sacarLaminas(lib, pdf, async (c, nombre) => { await sube(await webp(c, nombre)); hechas.push(nombre); }, paso); await game.settings.set(ID, "plates", hechas); await vestir(); }
    for (const [titulo, a, b, gm] of diarios) {
      const pages = []; for (let i = a; i <= b; i++) { const p = await pdf.getPage(i), vista = p.getViewport({ scale: 2 }), c = lienzo(vista.width, vista.height); await p.render({ canvasContext: c.getContext("2d"), canvas: c, viewport: vista }).promise; p.cleanup(); pages.push({ name: t("Page", { n: i }), type: "image", src: await sube(await webp(c, `pag-${String(i).padStart(3, "0")}`, .8)), title: { show: false }, sort: i * 1000 }); paso(tx(titulo)); }
      await JournalEntry.implementation.create({ name: tx(titulo), pages, ownership: { default: gm ? 0 : 2 } });
    }
    ui.notifications.info(t("Imported"));
  } catch (err) { console.error("War Stories |", err); ui.notifications.error(err.message); } finally { ui.notifications.remove?.(barra); await tarea.destroy(); URL.revokeObjectURL(url); }
}
/** Viste a un actor que aún lleva las imágenes del sistema. */
export const ropa = a => { const r = deFabrica(a._source.img) ? retratoDe(a) : ""; return r && r !== a._source.img ? { img: r, "prototypeToken.texture.src": r } : null; };
async function vestir() { for (const a of game.actors) { const u = ropa(a); if (u) await a.update(u); } }
/** En un mundo nuevo se aprovecha lo que ya se importó en otro. */
export async function buscarLaminas() {
  if (game.user !== game.users.activeGM || game.settings.get(ID, "plates").length) return;
  const b = await foundry.applications.apps.FilePicker.implementation.browse("data", CARPETA).catch(() => null), ya = (b?.files ?? []).map(f => decodeURIComponent(f.split("/").pop()).replace(/\.webp$/, "")).filter(n => /^(arq|ret|fig|veh|arm)-/.test(n)); if (ya.length) { await game.settings.set(ID, "plates", ya); await vestir(); }
}
