"""
El logo CONTRA/LUZ como contornos vectoriales, en pixeles del PNG oficial
(public/logo/contraluz.png, 1659x478, y hacia abajo).

LETRAS: nombre -> lista de contornos cerrados (el segundo es un hueco).
Comprobar contra el PNG:  python scripts/logo/formas.py
"""
import math

ANCHO, ALTO = 1659, 478


def arco(cx, cy, rx, ry, a0, a1, n=128):
    """Puntos de una elipse; angulos en grados, 0 = derecha, 90 = abajo."""
    return [
        (cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n)))
        for i in range(n + 1)
    ]


def bez(p0, p1, p2, p3, n=48):
    r = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        r.append(tuple(u**3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t**3 * d for a, b, c, d in zip(p0, p1, p2, p3)))
    return r


# C: dos circulos cortados por horizontales en y = 213 y 268
_e = lambda r, dy: math.degrees(math.asin(dy / r))
_C = arco(94, 240.5, 94, 94, _e(94, 27.5), 360 - _e(94, 27.5)) + arco(94, 240.5, 64, 64, 360 - _e(64, 27.5), _e(64, 27.5))

# U: palos y fondo curvo
_U = (
    [(1330, 150), (1337, 150)]
    + bez((1337, 255), (1337, 302), (1360, 326), (1400.5, 326))
    + bez((1400.5, 326), (1441, 326), (1465, 302), (1465, 255))
    + [(1465, 150), (1471, 150)]
    + bez((1471, 257), (1471, 306), (1445, 332), (1400.5, 332))
    + bez((1400.5, 332), (1356, 332), (1330, 306), (1330, 257))
)

_R = (
    [(794, 150)]
    + bez((872, 150), (920, 150), (946, 174), (946, 214))
    + bez((946, 214), (946, 243), (932, 262), (908, 272))
    + [(949, 332), (912, 332), (875, 279), (875, 250)]
    + bez((875, 250), (898, 248), (911, 235), (911, 214))
    + bez((911, 214), (911, 191), (896, 179), (866, 179))
    + [(828, 179), (828, 332), (794, 332)]
)

LETRAS = {
    'C': [_C],
    'O': [arco(306, 240.5, 98, 93.5, 0, 358, 200), arco(306, 240.5, 63, 63, 0, 358, 200)],
    'N': [[(428, 149), (456, 149), (555, 270), (555, 149), (589, 149), (589, 331), (560, 331), (462, 210), (462, 331), (428, 331)]],
    'T': [[(615, 150), (769, 150), (769, 179), (709, 179), (709, 332), (675, 332), (675, 179), (615, 179)]],
    'R': [_R],
    'barra': [[(1109, 0), (1143, 0), (940, 478), (906, 478)]],
    'A': [[(1076, 156), (1155, 333), (1148, 333), (1072.5, 165)]],
    'L': [[(1186, 150), (1192, 150), (1192, 326), (1300, 326), (1300, 332), (1186, 332)]],
    'U': [_U],
    'Z': [[(1517, 150), (1656, 150), (1656, 156), (1525, 326), (1659, 326), (1659, 332), (1516, 332), (1516, 326), (1647, 156), (1517, 156)]],
}
MASA = ('C', 'O', 'N', 'T', 'R')
LUZ = ('A', 'L', 'U', 'Z')

if __name__ == '__main__':
    import os
    import numpy as np
    from PIL import Image, ImageDraw

    raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
    real = np.asarray(Image.open(os.path.join(raiz, 'public', 'logo', 'contraluz.png')).convert('RGBA'))[..., 3] > 127
    k = 4
    im = Image.new('L', (ANCHO * k, ALTO * k), 0)
    d = ImageDraw.Draw(im)
    for cs in LETRAS.values():
        for i, c in enumerate(cs):
            d.polygon([(x * k, y * k) for x, y in c], fill=0 if i else 255)
    mio = np.asarray(im.resize((ANCHO, ALTO), Image.BOX)) > 127
    print('coincidencia (IoU):', round((real & mio).sum() / (real | mio).sum(), 4))
    for n, cs in LETRAS.items():
        x0, x1 = int(min(p[0] for p in cs[0])), int(max(p[0] for p in cs[0])) + 1
        r, m = real[:, x0:x1], mio[:, x0:x1]
        print(n, round((r & m).sum() / (r | m).sum(), 3), end='  ')
    dif = np.zeros((ALTO, ANCHO, 3), np.uint8)
    dif[real & mio] = 200
    dif[real & ~mio] = (255, 0, 0)
    dif[mio & ~real] = (0, 160, 255)
    os.makedirs(os.path.join(raiz, '.cache', 'logo'), exist_ok=True)
    Image.fromarray(dif).save(os.path.join(raiz, '.cache', 'logo', 'dif.png'))
