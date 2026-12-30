"""Capturas de docs/capturas/ con Playwright. Uso: node tools/vistas.mjs && python3 tools/capturas.py [carpeta] [nombre…]"""
import http.server, json, pathlib, sys, threading, functools
from playwright.sync_api import sync_playwright
raiz = pathlib.Path(__file__).resolve().parent.parent; sal = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else raiz / "docs/capturas"; sal.mkdir(parents=True, exist_ok=True); solo = sys.argv[2:]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(raiz))); threading.Thread(target=srv.serve_forever, daemon=True).start()
MIRA = """() => { const m=[]; for (const e of document.querySelectorAll('.warstories *, .ws-chat *')) { const c=getComputedStyle(e); if (c.display==='none'||!e.clientWidth) continue;
 if (e.scrollWidth>e.clientWidth+2 && c.display!=='inline' && !e.matches('select,option,.ws-pagina,.ws-cigarro,.ws-foto,svg *') && c.overflow!=='visible') m.push('corta '+e.className+' '+(e.value||e.textContent).trim().slice(0,40));
 if ([...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()) && parseFloat(c.fontSize)<13) m.push('pequeña '+e.textContent.trim().slice(0,30)); }
 for (const i of document.images) if (!i.naturalWidth) m.push('rota '+i.src); const p=document.querySelector('.ws-pagina'); if (p&&p.scrollWidth>p.clientWidth+1) m.push('desborda '+p.scrollWidth+'>'+p.clientWidth); return [...new Set(m)].slice(0,12) }"""
with sync_playwright() as p:
    b = p.chromium.launch()
    for v in json.loads((raiz / "docs/_vistas.json").read_text()):
        if solo and v["n"] not in solo: continue
        g = b.new_page(viewport={"width": v["w"], "height": v["h"]}, device_scale_factor=1.25); f = raiz / "_vista.html"; f.write_text(v["html"]); g.goto(f"http://127.0.0.1:{srv.server_port}/_vista.html"); g.wait_for_timeout(350)
        if v.get("y"): g.evaluate("y=>document.querySelector('.ws-pagina').scrollTo(0,y)", v["y"])
        m = g.evaluate(MIRA); print(v["n"], m or "ok"); g.screenshot(path=str(sal / f"{v['n']}.jpg"), type="jpeg", quality=82); g.close(); f.unlink()
