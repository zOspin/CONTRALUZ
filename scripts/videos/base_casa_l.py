"""Base del video de Casa L: tres clips y cinco renders 4K con movimiento de camara.

Uso: python base_casa_l.py carpeta_con_material carpeta_de_trabajo
Material: c3.mp4 c4.mp4 c5.mp4 y luz/jardin/sala/agua/frente.png
"""
import sys
import cv2
import numpy as np
from base import W, H, linea_de_tiempo, montar, seguir, suave

ORDEN = ['llegada', 'acceso', 'modulos', 'luz', 'jardin', 'sala', 'agua', 'frente']
CLIPS = {'llegada': ('c4', 100, 360), 'acceso': ('c5', 180, 390), 'modulos': ('c3', 180, 420)}

# render: (cuadros, camara al inicio, camara al final, con curva); camara = (centro x, centro y, ancho)
CAMARA = {
    'luz': (165, (1440, 815, 2860), (1440, 2760, 2640), True),
    'jardin': (100, (1920, 2080, 3800), (1800, 2020, 3380), False),
    'sala': (105, (2010, 1330, 3400), (1850, 1290, 3680), False),
    'agua': (105, (1930, 1690, 3800), (1900, 1720, 3420), False),
    'frente': (210, (2048, 1560, 4080), (2330, 1130, 3460), False),
}

PUNTOS_CLIP = {
    'caja_a': ('acceso', 60, 850, 984), 'caja_b': ('acceso', 60, 848, 509),
    'caja_c': ('acceso', 60, 1395, 503), 'caja_d': ('acceso', 60, 1392, 984),
    'uno_a': ('modulos', 60, 543, 471), 'uno_b': ('modulos', 60, 1091, 414), 'uno_c': ('modulos', 60, 1208, 541),
    'dos_a': ('modulos', 60, 1440, 545), 'dos_b': ('modulos', 60, 1860, 468),
}
PUNTOS_RENDER = {
    'luz_a': ('luz', 1040, 0), 'luz_b': ('luz', 1262, 1030), 'luz_c': ('luz', 1748, 1030), 'luz_d': ('luz', 2060, 0),
    'luz_e': ('luz', 2250, 3300), 'luz_f': ('luz', 560, 3300),
    'aire_a': ('jardin', 300, 1500), 'aire_b': ('jardin', 3500, 1900),
    'vidrio_a': ('sala', 0, 343), 'vidrio_b': ('sala', 1645, 869), 'vidrio_c': ('sala', 1645, 1735), 'vidrio_d': ('sala', 0, 2385),
    'altura': ('sala', 2380, 470),
    'orilla_a': ('agua', 0, 2349), 'orilla_b': ('agua', 881, 2074), 'orilla_c': ('agua', 1950, 2074),
    't1_a': ('frente', 1962, 1975), 't1_b': ('frente', 2885, 1975),
    't2_a': ('frente', 1229, 2190), 't2_b': ('frente', 2824, 2190),
    't3_a': ('frente', 841, 2423), 't3_b': ('frente', 2412, 2423),
}


def clip(ruta, a, b):
    v, fs, i = cv2.VideoCapture(ruta), [], 0
    while v.grab() and i < b:
        if i >= a and (i - a) % 2 == 0:
            f = v.retrieve()[1]
            k = W / f.shape[1]
            f = cv2.resize(f, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC) if k != 1 else f
            y = (f.shape[0] - H) // 2
            fs.append(f[y:y + H])
        i += 1
    return fs


def camara(n, k):
    N, a, b, curva = CAMARA[n]
    e = k / (N - 1)
    e = .15 * e + .85 * suave(e) if curva else e
    return [p + (q - p) * e for p, q in zip(a, b)]


def recorrer(n, im):
    alto, ancho = im.shape[:2]
    N, a, b, _ = CAMARA[n]
    r = W / min(a[2], b[2])      # se reduce una vez, bien; despues solo se mueve
    chica = cv2.resize(im, None, fx=r, fy=r, interpolation=cv2.INTER_AREA)
    fs = []
    for k in range(N):
        cx, cy, w = camara(n, k)
        z = W / w
        assert cx - w / 2 >= -1 and cx + w / 2 <= ancho + 1 and cy - w * H / W / 2 >= -1 and cy + w * H / W / 2 <= alto + 1, (n, k)
        M = np.float32([[z / r, 0, W / 2 - cx * z], [0, z / r, H / 2 - cy * z]])
        fs.append(cv2.warpAffine(chica, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE))
    return fs


def main(mat, dest):
    planos = {n: clip(f'{mat}/{c}.mp4', a, b) for n, (c, a, b) in CLIPS.items()}
    planos |= {n: recorrer(n, cv2.imread(f'{mat}/{n}.png')) for n in CAMARA}
    linea, total = linea_de_tiempo(planos, ORDEN)
    inicio = {n: a for n, a, _ in linea}
    pistas, grises = {}, {}
    for p, (n, ref, x, y) in PUNTOS_CLIP.items():
        grises.setdefault(n, [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in planos[n]])
        pistas[p] = {k + inicio[n]: v for k, v in seguir(grises[n], ref, x, y).items()}
    for p, (n, x, y) in PUNTOS_RENDER.items():
        pistas[p] = {}
        for k in range(CAMARA[n][0]):
            cx, cy, w = camara(n, k)
            pistas[p][k + inicio[n]] = [round((x - cx) * W / w + W / 2, 2), round((y - cy) * W / w + H / 2, 2)]
    montar(planos, linea, total, pistas, dest)


if __name__ == '__main__':
    main(*sys.argv[1:3])
