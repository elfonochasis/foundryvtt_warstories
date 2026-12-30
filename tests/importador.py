"""Prueba el importador con el PDF real en Chromium y deja las láminas en _manual/ (fuera del repositorio). Uso: python3 tests/importador.py <manual.pdf>"""
import base64, functools, http.server, pathlib, shutil, sys, threading
from playwright.sync_api import sync_playwright
raiz = pathlib.Path(__file__).resolve().parent.parent; sal = raiz / "_manual"; shutil.rmtree(sal, ignore_errors=True); sal.mkdir(); pdf = raiz / "_manual.pdf"; shutil.copy(sys.argv[1], pdf)
class Q(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript"}
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(raiz))); threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = """async () => { globalThis.game = { i18n: { lang: 'es', localize: k => k, format: k => k }, settings: { get: () => [] } }; globalThis.foundry = { utils: {}, applications: {} }; globalThis.Actor = class {}; globalThis.Item = class {};
 const lib = await import('/lib/pdfjs/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = '/lib/pdfjs/pdf.worker.min.mjs'; const M = await import('/module/manual.mjs'), d = await lib.getDocument({ url: '/_manual.pdf', verbosity: 0 }).promise;
 await M.sacarLaminas(lib, d, async (c, n) => { await window.guarda(n, c.toDataURL('image/webp', .86).split(',')[1]); }); return [d.numPages, Object.values(M.LAMINAS).flat().map(x => x[0])]; }"""
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); g.expose_function("guarda", lambda n, d: (sal / f"{n}.webp").write_bytes(base64.b64decode(d)) and None); g.goto(f"http://127.0.0.1:{srv.server_port}/LICENSE.txt")
    paginas, nombres = g.evaluate(JS); hechas = {f.stem for f in sal.iterdir()}; print(paginas, "páginas;", len(hechas), "láminas; faltan:", [n for n in nombres if n not in hechas]); b.close()
pdf.unlink()
