"""Recorta y tiñe las fotografías de dominio público y las texturas CC0 (ver assets/CREDITOS.md).
Uso: python3 tools/arte.py <carpeta con los originales> ; los nombres son los de la lista FOTOS."""
import sys, pathlib
from PIL import Image, ImageEnhance, ImageOps
src = pathlib.Path(sys.argv[1]); out = pathlib.Path(__file__).resolve().parents[1] / "assets"
# nombre: (original, caja en tanto por uno, retrato en tanto por uno)
FOTOS = {
  "rifleman": ("0_11", (.05, .05, .95, .8), (.24, .13, .56, .53)),
  "scout": ("0_0", (.05, .1, .95, .9), (.2, .3, .56, .75)),
  "medic": ("3_41", (.05, .05, .95, .9), (.42, .13, .7, .48)),
  "specialist": ("9_88", (.11, .33, .86, .84), (.42, .34, .82, .72)),
  "leader": ("3_46", (.03, .12, .97, .92), (.72, .2, .97, .52)),
  "engineer": ("3_38", (.05, .06, .95, .9), None),
  "partisan": ("8_70", (.05, .08, .95, .92), (.76, .32, .94, .56)),
  "correspondent": ("f3_2", (.08, .1, .9, .94), (.26, .12, .66, .5)),
  "general": ("3_42", (.02, .03, .98, .97), None),
  "tanker": ("1_13", (.06, .06, .92, .92), (.36, .13, .66, .5)),
  "tank": ("1_12", (.05, .06, .92, .92), None),
  "enemy": ("9_86", (.05, .08, .92, .95), None),
  "vehicle": ("1_16", (.05, .06, .93, .9), None),
  "battery": ("f5_10", (.11, .12, .84, .84), None),
}
def corta(im, c): w, h = im.size; return im.crop((int(c[0]*w), int(c[1]*h), int(c[2]*w), int(c[3]*h)))
def tono(im):
  g = ImageOps.autocontrast(im.convert("L"), cutoff=.5)
  return ImageOps.colorize(g, "#12130d", "#f1ead6", "#80795f")
(out/"fotos").mkdir(parents=True, exist_ok=True)
for n, (f, c, r) in FOTOS.items():
  im = Image.open(src/f"{f}.jpg").convert("RGB"); bn = f not in ("0_11", "0_0", "1_12", "1_13", "9_86", "1_16")
  a = tono(corta(im, c)) if bn else ImageEnhance.Color(corta(im, c)).enhance(1.12)
  a.thumbnail((1200, 900), Image.LANCZOS); a.save(out/"fotos"/f"{n}.webp", quality=80, method=6)
  if r:
    p = tono(corta(im, r)) if bn else corta(im, r)
    ImageOps.fit(p, (360, 440), Image.LANCZOS).save(out/"fotos"/f"cara-{n}.webp", quality=82, method=6)
t = src.parent/"tex"
m = Image.open(t/"green_metal_rust.jpg").convert("RGB")
g = ImageOps.autocontrast(m.convert("L"), cutoff=(.5, 2)); base = ImageOps.colorize(g, "#1b1c0f", "#7d7a4e", "#434327")
Image.blend(base, ImageEnhance.Color(m).enhance(.8), .12).save(out/"texturas"/"chapa.webp", quality=76, method=6)
h = ImageOps.colorize(ImageOps.autocontrast(Image.open(t/"rough_linen.jpg").convert("L")), "#b9ad8c", "#e6ddc4").resize((512, 512)); h.save(out/"texturas"/"papel.webp", quality=70, method=6)
