"""Video con graficos, paso 1: la base.

Une los planos limpios del video original, sin sus fundidos a negro, con la
barra "/" de la marca como transicion; el primer plano pasa de blanco y negro
a color. Tambien sigue los puntos de la arquitectura que usan los graficos.

Uso: python base.py fuente.mp4 carpeta_de_trabajo   (necesita opencv y ffmpeg)
Salida: base.mp4 y pistas.json (posicion de cada punto en cada cuadro).
"""
import json, math, subprocess, sys
import cv2
import numpy as np

W, H = 1920, 1080
FPS = 24            # la fuente es de 30: mas calmado sin inventar cuadros
CRUCE = 16          # cuadros que dura cada transicion
INICIO = 40         # el video empieza a verse cuando se abre el eclipse
TAN = math.tan(math.radians(26))   # inclinacion de la "/" del logo

# (nombre, primer cuadro, ultimo cuadro) del original
PLANOS = [('llegada', 0, 107), ('patio', 232, 325), ('sala', 343, 435), ('terraza', 453, 546),
          ('techo', 564, 657), ('cuarto', 675, 768), ('agua', 786, 989), ('cuarto2', 1007, 1107),
          ('final', 1111, 1329)]

# punto: (plano, cuadro de referencia, x, y)
PUNTOS = {
    'vista_a': ('patio', 300, 640, 478), 'vista_b': ('patio', 300, 1290, 478),
    'vista_c': ('patio', 300, 1290, 700), 'vista_d': ('patio', 300, 640, 700),
    'viga': ('sala', 360, 1035, 108),
    'aire_a': ('sala', 360, 330, 480), 'aire_b': ('sala', 360, 1720, 420),
    'alero_a': ('techo', 630, 230, 402), 'alero_b': ('techo', 630, 1700, 432),
    'cumbre_a': ('techo', 630, 410, 152), 'cumbre_b': ('techo', 630, 1650, 156),
    'vano_a': ('cuarto', 750, 204, 160), 'vano_b': ('cuarto', 750, 1831, 160),
    'gablete_a': ('agua', 810, 729, 406), 'gablete_b': ('agua', 810, 1298, 42), 'gablete_c': ('agua', 810, 1868, 402),
    'orilla_a': ('agua', 930, 257, 788), 'orilla_b': ('agua', 930, 1155, 788),
    'orilla_c': ('agua', 930, 1155, 838), 'orilla_d': ('agua', 930, 1760, 838),
}


def suave(x):
    x = min(1, max(0, x))
    return x * x * x * (x * (6 * x - 15) + 10)


def seguir(grises, ref, x, y):
    """Sigue la zona alrededor del punto y devuelve su posicion en cada cuadro."""
    n = len(grises)
    pos = [None] * n
    pos[ref] = (x, y)
    for paso in (1, -1):
        M = np.eye(3)
        i = ref
        pts = None
        while 0 <= i + paso < n:
            px, py = pos[i]
            if pts is None or len(pts) < 25:
                mask = np.zeros_like(grises[0])
                cv2.circle(mask, (int(np.clip(px, 0, W - 1)), int(np.clip(py, 0, H - 1))), 170, 255, -1)
                pts = cv2.goodFeaturesToTrack(grises[i], 120, 0.01, 8, mask=mask)
                if pts is None:
                    break
            sig, ok, _ = cv2.calcOpticalFlowPyrLK(grises[i], grises[i + paso], pts, None, winSize=(25, 25), maxLevel=4)
            a, b = pts[ok[:, 0] == 1], sig[ok[:, 0] == 1]
            if len(a) < 6:
                break
            A, inl = cv2.estimateAffinePartial2D(a, b, ransacReprojThreshold=1.5)
            if A is None:
                break
            px, py = A @ np.array([px, py, 1.0])
            i += paso
            pos[i] = (float(px), float(py))
            b = b[inl[:, 0] == 1]
            dentro = np.hypot(b[:, 0, 0] - px, b[:, 0, 1] - py) < 230
            pts = b[dentro].reshape(-1, 1, 2)
    # suavizado corto: quita el temblor sin despegar la linea
    ks = [k for k in range(n) if pos[k]]
    P = np.array([pos[k] for k in ks])
    pad = np.pad(P, ((4, 4), (0, 0)), mode='reflect', reflect_type='odd')
    P = np.stack([np.convolve(pad[:, c], np.ones(9) / 9, 'valid') for c in (0, 1)], 1)
    return {k: P[j].round(2).tolist() for j, k in enumerate(ks)}


yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
diag = xx + (yy - H / 2) * TAN       # misma x en toda la "/"
lim = H / 2 * TAN



def barrido(a, b, e):
    """b entra por la izquierda detras de una linea de luz inclinada."""
    x = -lim - 60 + e * (W + 2 * lim + 120)
    m = np.clip((x - diag) / 2 + 0.5, 0, 1)[..., None]
    r = a * (1 - m) + b * m
    d = np.abs(diag - x)
    luz = np.exp(-(d / 3.2) ** 2) * 235 + np.exp(-d / 46) * 58
    return r + luz[..., None] * math.sin(math.pi * min(1, max(0, e))) ** 0.35


def bn(f):
    g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32)
    g = np.clip((g - 128) * 1.08 + 120, 0, 255)
    return np.repeat(g[..., None], 3, 2)


def correr(f, dx):
    """Deslizamiento leve durante el cruce, sin bordes vacios."""
    s = 1 + abs(dx) * 2 / W
    M = np.float32([[s, 0, (1 - s) * W / 2 + dx], [0, s, (1 - s) * H / 2]])
    return cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_LINEAR)


def linea_de_tiempo(planos, orden):
    t0, linea = INICIO, []
    for n in orden:
        linea.append((n, t0, t0 + len(planos[n])))
        t0 += len(planos[n]) - CRUCE
    return linea, linea[-1][2]


def montar(planos, linea, total, pistas, dest):
    """Une los planos con la "/" y escribe base.mp4 y pistas.json."""
    primero = linea[0][0]
    json.dump({'total': total, 'cruce': CRUCE, 'linea': linea, 'pistas': pistas}, open(f'{dest}/pistas.json', 'w'))

    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS),
                           '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', f'{dest}/base.mp4'], stdin=subprocess.PIPE)
    COLOR = (INICIO + 44, INICIO + 72)   # la luz pinta el primer plano
    for t in range(total):
        act = [(n, a, b) for n, a, b in linea if a <= t < b]
        if not act:
            r = np.zeros((H, W, 3), np.float32)
        else:
            def cuadro(n, a):
                f = planos[n][t - a]
                if n != primero or t >= COLOR[1]:
                    return f
                if t < COLOR[0]:
                    return bn(f)
                return np.clip(barrido(bn(f), f.astype(np.float32), suave((t - COLOR[0]) / (COLOR[1] - COLOR[0]))), 0, 255)
            if len(act) == 1:
                r = cuadro(*act[0][:2])
            else:
                (n1, a1, b1), (n2, a2, _) = act
                e = suave((t - a2 + 0.5) / CRUCE)
                r = barrido(correr(cuadro(n1, a1), 70 * e).astype(np.float32), correr(cuadro(n2, a2), -70 * (1 - e)).astype(np.float32), e)
        ff.stdin.write(np.clip(r, 0, 255).astype(np.uint8).tobytes())
    ff.stdin.close()
    ff.wait()
    print('cuadros', total, 'segundos', round(total / FPS, 1), linea)
    for p, s in pistas.items():
        k = sorted(s)
        print(p, len(k), s[k[0]], s[k[-1]])


def main(fuente, dest):
    cap = cv2.VideoCapture(fuente)
    planos = {}
    i = 0
    quiero = {n: (a, b) for n, a, b in PLANOS}
    while cap.grab():
        for n, (a, b) in quiero.items():
            if a <= i < b:
                planos.setdefault(n, []).append(cap.retrieve()[1])
        i += 1

    # Compensa lo que queda del fundido original en las puntas de cada plano
    for n, fs in planos.items():
        m = np.array([f[::16, ::16].mean() for f in fs])
        for k in range(12):
            for idx, ref in ((k, 12), (len(fs) - 1 - k, len(fs) - 13)):
                g = float(np.clip(m[ref] / m[idx], 1, 1.7))
                if g > 1.01:
                    fs[idx] = cv2.convertScaleAbs(fs[idx], alpha=g)

    linea, total = linea_de_tiempo(planos, [n for n, _, _ in PLANOS])
    inicio = {n: a for n, a, _ in linea}

    pistas = {}
    grises = {}
    for p, (n, ref, x, y) in PUNTOS.items():
        if n not in grises:
            grises[n] = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in planos[n]]
        s = seguir(grises[n], ref - quiero[n][0], x, y)
        pistas[p] = {k + inicio[n]: v for k, v in s.items()}
    montar(planos, linea, total, pistas, dest)


if __name__ == '__main__':
    main(*sys.argv[1:3])
