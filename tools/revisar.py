"""Busca textos cortados, solapados o tapados, desbordes y letra pequeña en cada ventana, entera y a varios anchos.
Uso: node tools/vistas.mjs && python3 tools/revisar.py [carpeta de capturas] [nombre…]"""
import functools, http.server, json, pathlib, re, sys, threading
from playwright.sync_api import sync_playwright
raiz = pathlib.Path(__file__).resolve().parent.parent; sal = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None; solo = sys.argv[2:]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(raiz))); srv.handle_error = lambda *a: None; threading.Thread(target=srv.serve_forever, daemon=True).start()
MIRA = """() => { const m = [], T = [], raiz = document.querySelector('.application, .chat')?.parentElement ?? document.body, q = e => (e.className && String(e.className).split(' ')[0]) || e.tagName;
 for (const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT); w.nextNode();) { const n = w.currentNode, t = n.textContent.trim(), e = n.parentElement; if (!t || !e.checkVisibility?.() || e.matches('option, script, style')) continue;
  const r = document.createRange(); r.selectNodeContents(n); for (const b of r.getClientRects()) { if (b.width < 2) continue; const c = getComputedStyle(e); if (parseFloat(c.fontSize) < 13) m.push('pequeña: ' + t.slice(0, 40));
   for (let p = e; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p), k = p.getBoundingClientRect(); if (s.overflowX !== 'visible' && (b.right > k.right + 1.5 || b.left < k.left - 1.5)) { m.push('cortado a lo ancho en ' + q(p) + ': ' + t.slice(0, 40)); break; } if (s.overflowY === 'hidden' && (b.bottom > k.bottom + 3 || b.top < k.top - 3)) { m.push('cortado a lo alto en ' + q(p) + ': ' + t.slice(0, 40)); break; } }
   const f = parseFloat(c.fontSize), h = Math.min(b.height, f * .72), y = b.top + (b.height - h) / 2; T.push({ e, t, x: b.left + 1, X: b.right - 1, y, Y: y + h }); } }
 for (const e of raiz.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]), select')) { if (!e.checkVisibility()) continue; const c = getComputedStyle(e), g = document.createElement('canvas').getContext('2d'); g.font = `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; let t = e.tagName === 'SELECT' ? e.selectedOptions[0]?.text ?? '' : e.value; if (c.textTransform === 'uppercase') t = t.toUpperCase(); const a = g.measureText(t).width + (parseFloat(c.letterSpacing) || 0) * t.length, d = e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - (e.tagName === 'SELECT' ? 16 : 0); if (a > d + 1) m.push(`campo corto (${Math.round(a)} en ${Math.round(d)}): ${t.slice(0, 40)}`); if (e.matches('.ws-nombre')) { const b = e.getBoundingClientRect(), f = parseFloat(c.fontSize); T.push({ e, t, x: b.left, X: b.left + a, y: b.bottom - f * .85, Y: b.bottom - f * .12 }); } }
 for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const a = T[i], b = T[j]; if (a.e === b.e || a.e.closest('.ws-indice') || b.e.closest('.ws-indice') || a.e.closest('.ws-firma') || b.e.closest('.ws-firma')) continue; const w = Math.min(a.X, b.X) - Math.max(a.x, b.x), h = Math.min(a.Y, b.Y) - Math.max(a.y, b.y); if (w > 2 && h > 2) m.push(`solapan: ${a.t.slice(0, 24)} / ${b.t.slice(0, 24)}`); }
 for (const e of raiz.querySelectorAll('.ws-pagina button, .ws-tarjeta button, .ws-dialogo button')) { const b = e.getBoundingClientRect(); if (b.width && b.height < 24 && !e.closest('.ws-balas')) m.push('botón bajo: ' + (e.textContent.trim() || q(e)).slice(0, 30)); if (e.scrollWidth > e.clientWidth + 2) m.push('botón que se sale: ' + (e.textContent.trim() || q(e)).slice(0, 30)); }
 for (const i of document.images) if (!i.naturalWidth) m.push('imagen rota: ' + i.src); const p = document.querySelector('.ws-pagina'); if (p && p.scrollWidth > p.clientWidth + 1) m.push(`desborda ${p.scrollWidth} en ${p.clientWidth}`); return [...new Set(m)] }"""
ANCHOS = {"ws-pj": [1200, 980, 861, 760, 600, 460], "ws-pnj": [900, 720, 600, 460], "ws-vehiculo": [1000, 820, 640, 460], "ws-objeto": [580, 440], "ws-puesto": [900, 760, 600, 460], "ws-alistamiento": [1000, 860, 620, 460], "ws-dialogo": [540]}
total = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for v in json.loads((raiz / "docs/_vistas.json").read_text()):
        if (solo and v["n"] not in solo) or v.get("y"): continue
        clase = next((k for k in ANCHOS if k in v["html"][:1400]), None)
        for w in ANCHOS.get(clase, [v["w"]]):
            g = b.new_page(viewport={"width": max(w, 300), "height": 900}); f = raiz / "_vista.html"; f.write_text(re.sub(r'(<div class="application[^>]*?style=")width:\d+px(;height:\d+px)?', rf'\1width:{w}px', v["html"], count=1)); g.goto(f"http://127.0.0.1:{srv.server_port}/_vista.html"); g.wait_for_timeout(250)
            m = g.evaluate(MIRA); total += len(m); print(f"{v['n']} {w}: {'ok' if not m else ''}"); [print("   ", x) for x in m[:14]]
            if sal: sal.mkdir(parents=True, exist_ok=True); g.screenshot(path=str(sal / f"{v['n']}-{w}.jpg"), type="jpeg", quality=80, full_page=True)
            g.close(); f.unlink()
print("avisos:", total)
