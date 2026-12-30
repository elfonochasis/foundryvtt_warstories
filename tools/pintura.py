"""Dibuja la estrella pintada a plantilla, con cuatro grados de desgaste, y los cigarrillos entero y apagado. Uso: python3 tools/pintura.py"""
import pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
out = pathlib.Path(__file__).resolve().parents[1] / "assets/piezas"; out.mkdir(parents=True, exist_ok=True); az = np.random.default_rng(1944)
chapa = Image.open(out.parent / "texturas/chapa.webp").convert("L")
def ruido(h, w, n):  # ruido suave de n celdas de ancho, entre 0 y 1
    r = Image.fromarray((az.random((max(2, round(n * h / w)), max(2, n))) * 255).astype("uint8")).resize((w, h), Image.BICUBIC); return np.asarray(r, float) / 255
def suave(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# --- Pintura a plantilla
N, S = 600, 3; M = N * S; c = M / 2
def poligono(R, r): return [(c + (R if k % 2 == 0 else r) * np.sin(np.pi * k / 5), c - (R if k % 2 == 0 else r) * np.cos(np.pi * k / 5)) for k in range(10)]
def plantilla(tipo):
    im = Image.new("L", (M, M)); d = ImageDraw.Draw(im); R = M * .485; g = M * .034
    d.ellipse([c - R, c - R, c + R, c + R], fill=255); d.ellipse([c - R + g, c - R + g, c + R - g, c + R - g], fill=0)
    if tipo == "estrella":  # el aro se interrumpe en cada punta, como en los vehículos de la invasión
        for k in range(5):
            a = 2 * np.pi * k / 5; x, y, n = np.sin(a), -np.cos(a), M * .036; p = [(c + x * q - y * s * n, c + y * q + x * s * n) for q, s in ((R * .8, -1), (R * 1.1, -1), (R * 1.1, 1), (R * .8, 1))]; d.polygon(p, fill=0)
        d.polygon(poligono(R * 1.0, R * .43), fill=255)
    else:
        for a in (45, 135, 225, 315): d.pieslice([c - R * 1.1, c - R * 1.1, c + R * 1.1, c + R * 1.1], a - 5, a + 5, fill=0)
        r = R * .84; d.ellipse([c - r, c - r, c + r, c + r], fill=255)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(S * .9)).resize((N, N), Image.LANCZOS), float) / 255
grano = np.asarray(chapa.resize((N, N)), float); alto = grano - np.asarray(chapa.resize((N, N)).filter(ImageFilter.GaussianBlur(9)), float); alto = np.clip(alto / 60 + .5, 0, 1)
fino, medio, gordo = ruido(N, N, 170), ruido(N, N, 46), ruido(N, N, 11); rayas = np.asarray(Image.fromarray((az.random((N // 3, N // 40)) * 255).astype("uint8")).resize((N, N), Image.BICUBIC).rotate(24, resample=Image.BICUBIC, fillcolor=128), float) / 255
campo = .17 * fino + .36 * medio + .30 * gordo + .17 * rayas; campo = campo.argsort(axis=None).argsort(axis=None).reshape(N, N) / N ** 2  # uniforme: el umbral es el área desconchada
yy, xx = np.mgrid[0:N, 0:N]; hueco = 1 - suave(np.hypot((xx - N / 2) / 78, (yy - N / 2 - 6) / 92), .75, 1.35)  # la cifra va encima: ahí la pintura aguanta
for tipo in ("estrella", "disco"):
    forma = plantilla(tipo); im = Image.fromarray((forma * 255).astype("uint8")); borde = 1 - np.asarray(im.filter(ImageFilter.GaussianBlur(7)), float) / 255
    for i, falta in enumerate((.035, .13, .27, .43)):
        salta = suave(campo + hueco * .5 - borde * .22 * (i + 1) / 2, falta - .012, falta + .03); velo = .86 + .14 * alto
        a = forma * salta * velo; Image.merge("LA", (Image.new("L", (N, N), 255), Image.fromarray((np.clip(a, 0, 1) * 255).astype("uint8")))).convert("RGBA").save(out / f"{tipo}-{i}.webp", quality=60, alpha_quality=70, method=6)

# --- Cigarrillos
def cigarro(largo, fumado):
    W, H, K = largo * 4, 46 * 4, 4; y, x = np.mgrid[0:H, 0:W].astype(float); r = 15.5 * K; cy = H / 2 + (np.sin(x / W * 3) * K * (2.2 if fumado else .6)); t = (y - cy) / r; dentro = np.clip((1 - np.abs(t)) * r / 2, 0, 1); th = np.arcsin(np.clip(t, -1, 1)); m = 9 * K; e = 4.6 * K
    luz = .40 + .62 * np.clip(np.cos(th + .62), 0, 1) ** 1.15 + .10 * np.clip(np.sin(th), 0, 1) ** 4
    arruga = ruido(H, W, largo // 5) * .5 + ruido(H, W, largo // 16) * .5; vena = np.asarray(Image.fromarray((az.random((H // 3, W // 60 + 2)) * 255).astype("uint8")).resize((W, H), Image.BICUBIC), float) / 255
    luz = luz * (1 + (arruga - .5) * (.17 if fumado else .075) + (vena - .5) * .05) - .055 * np.exp(-((t - .44) * r / (1.1 * K)) ** 2) + .03 * np.exp(-((t - .40) * r / (1.1 * K)) ** 2)
    papel = np.array([251, 245, 229.]); col = papel * luz[..., None]
    tinta = Image.new("L", (W, H)); d = ImageDraw.Draw(tinta); ex, ey, er = (W - 88 * K if not fumado else m + 26 * K), H / 2 - 3.2 * K, 5.4 * K
    d.polygon([(ex + (er if k % 2 == 0 else er * .42) * np.cos(np.pi * k / 5 - np.pi), ey + (er if k % 2 == 0 else er * .42) * np.sin(np.pi * k / 5 - np.pi)) for k in range(10)], fill=255)
    for q in (13, 16): d.line([(ex + q * K, H / 2 - r), (ex + q * K, H / 2 + r)], fill=150, width=K)
    k = np.asarray(tinta.filter(ImageFilter.GaussianBlur(1.6)), float)[..., None] / 255 * .72; col = col * (1 - k) + np.array([74, 80, 49.]) * luz[..., None] * k
    curva = np.sqrt(np.clip(1 - t ** 2, 0, 1)); izq = suave(x - (m - e * curva), 0, 2 * K); al = dentro * izq
    hebra = np.asarray(Image.fromarray((az.random((H // 5, W // 12)) * 255).astype("uint8")).resize((W, H), Image.BICUBIC).rotate(9, fillcolor=120), float) / 255 * .6 + ruido(H, W, largo // 2) * .4
    if not fumado:
        cx = W - m; al = al * (1 - suave(x - (cx + e * curva), 0, 2 * K)); boca = ((x - cx) / e) ** 2 + (t / .97) ** 2; u = 1 - suave(boca, .74, .84); tab = np.array([70, 40, 17.]) + (np.array([196, 134, 66.]) - np.array([70, 40, 17.])) * suave(hebra, .3, .72)[..., None]; tab = tab * (.72 + .34 * np.clip(1 - t, 0, 1.4) / 1.4)[..., None]
        rim = (boca < 1) & (x > cx - e); col = np.where(rim[..., None], papel * .93, col); col = col * (1 - (u * (boca < 1))[..., None]) + tab * (u * (boca < 1))[..., None]
    else:
        q = W - 52 * K + (ruido(H, W, 26) - .5) * 26 * K + (ruido(H, W, 90) - .5) * 7 * K; z = (x - q) / K  # z crece hacia la brasa apagada
        ocre = suave(z, -22, -4)[..., None]; col = col * (1 - ocre * .62) + np.array([120, 78, 36.]) * luz[..., None] * ocre * .62; neg = suave(z, -5, 1)[..., None]; col = col * (1 - neg) + np.array([26, 22, 19.]) * (.6 + luz[..., None]) * neg
        mol = ruido(H, W, 38) * .6 + ruido(H, W, 95) * .4; gr = (suave(z, 3, 12) * (.62 + .38 * suave(mol, .3, .6)))[..., None]; ceniza = np.array([168, 163, 153.]) * (luz * (.55 + .75 * suave(mol, .15, .85)))[..., None]; col = col * (1 - gr) + ceniza * gr
        fin = W - 13 * K + (ruido(H, W, 34) - .5) * 30 * K + 4 * K * curva; al = al * (1 - suave(x, fin - 2 * K, fin)); mota = (ruido(H, W, 130) > .83) & (x > fin) & (x < fin + 15 * K) & (y > H * .52) & (y < H * .9); al = np.where(mota, .75, al); col = np.where(mota[..., None], np.array([120, 116, 108.]), col)
    im = Image.fromarray(np.dstack([np.clip(col, 0, 255), al * 255]).astype("uint8"), "RGBA").resize((largo, 46), Image.LANCZOS); return im
cigarro(400, False).save(out / "cigarro.webp", quality=88, method=6); cigarro(190, True).save(out / "colilla.webp", quality=88, method=6)
print(sum(f.stat().st_size for f in out.iterdir()) // 1024, "KB")
