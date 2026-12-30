"""Junta los cuadros del giro en una tira WebP por simbolo.

python scripts/valores/tiras.py carpeta_de_cuadros public/valores
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter


def resplandor(im):
    """Halo de luz amarilla detras del bombillo, centrado en el filamento."""
    w, h = im.size
    r = Image.radial_gradient("L").resize((round(w * 0.84),) * 2)
    r = ImageChops.invert(r).point(lambda v: round(max(0, (v - 75) / 180) ** 1.5 * 175))
    halo = Image.new("L", (w, h))
    halo.paste(r, (round(w * 0.08), round(h * 0.42 - w * 0.42)))
    capa = Image.new("RGBA", (w, h), (255, 198, 78, 0))
    capa.putalpha(halo.filter(ImageFilter.GaussianBlur(3)))
    return Image.alpha_composite(capa, im)


origen, destino = Path(sys.argv[1]), Path(sys.argv[2])
destino.mkdir(parents=True, exist_ok=True)
for nombre in sorted({p.stem[:-3] for p in origen.glob("*_[0-9][0-9].png")}):
    cuadros = [Image.open(p).convert("RGBA") for p in sorted(origen.glob(nombre + "_*.png"))]
    if nombre == "bombillo":
        cuadros = [resplandor(c) for c in cuadros]
    w, h = cuadros[0].size
    tira = Image.new("RGBA", (w * len(cuadros), h))
    for i, c in enumerate(cuadros):
        tira.paste(c, (i * w, 0))
    tira.save(destino / f"{nombre}.webp", quality=82, method=6)
    print(nombre, len(cuadros), (destino / f"{nombre}.webp").stat().st_size // 1024, "KB")
