"""Los siete simbolos de los valores, esculpidos en 3D: blanco hueso y grafito
pulido, con fondo transparente. Misma luz que el logo de WhatsApp.

blender -b --factory-startup -P scripts/valores/render.py -- carpeta [nombre,...] [lado] [muestras] [cuadros]

Con cuadros > 1 deja carpeta/nombre_00.png...: el simbolo girando de -ABANICO a +ABANICO.
"""
import json
import math
import os
import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
SALIDA = os.path.abspath(args[0])
TODOS = ["corazon", "ojo", "estrella", "bombillo", "hoja", "manos", "huella"]
NOMBRES = args[1].split(",") if len(args) > 1 and args[1] != "todos" else TODOS
LADO = int(args[2]) if len(args) > 2 else 512
MUESTRAS = int(args[3]) if len(args) > 3 else 160
CUADROS = int(args[4]) if len(args) > 4 else 1
ABANICO = 26
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "trazos.json")) as f:
    TRAZOS = json.load(f)


def u(x, y):
    """Del lienzo de 410 en que se dibujaron los simbolos a la escena."""
    return (x - 205) / 170, (205 - y) / 170


def material(nombre, color, rugosidad, metal=0.0, barniz=0.0, brillo=0.0, vidrio=0.0, tinte=(1, 1, 1)):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    for k, v in {
        "Base Color": (*(color if isinstance(color, tuple) else (color,) * 3), 1), "Roughness": rugosidad, "Metallic": metal,
        "Coat Weight": barniz, "Coat Roughness": 0.05, "Transmission Weight": vidrio,
        "Emission Color": (*tinte, 1), "Emission Strength": brillo,
    }.items():
        b.inputs[k].default_value = v
    return m


def poner(nombre, datos, mat, pos=(0, 0, 0)):
    o = bpy.data.objects.new(nombre, datos)
    o.location = pos
    o.parent = grupo
    datos.materials.append(mat)
    esc.collection.objects.link(o)
    return o


def malla(nombre, verts, caras, mat, suave=True, pos=(0, 0, 0)):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(verts, [], caras)
    me.validate()
    for p in me.polygons:
        p.use_smooth = suave
    return poner(nombre, me, mat, pos)


def tubo(puntos, radio, mat, cerrado=False, radios=None, puntas=True):
    c = bpy.data.curves.new("tubo", "CURVE")
    c.dimensions = "3D"
    s = c.splines.new("POLY")
    s.points.add(len(puntos) - 1)
    for i, (p, q) in enumerate(zip(s.points, puntos)):
        p.co = (*q, 1)
        p.radius = radios[i] if radios else 1
    s.use_cyclic_u = cerrado
    s.use_smooth = True
    c.bevel_depth = radio
    c.bevel_resolution = 8
    c.use_fill_caps = True
    o = poner("tubo", c, mat)
    if puntas and not cerrado:  # puntas redondas
        for i in (0, -1):
            bola(puntos[i], radio * (radios[i] if radios else 1), mat)
    return o


def bola(pos, r, mat, escala=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r)
    o = bpy.context.object
    o.scale = escala
    o.location = pos
    o.parent = grupo
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def torno(perfil, mat, lados=96):
    """Gira un perfil (radio, y) alrededor del eje vertical."""
    v, c = [], []
    for r, y in perfil:
        for k in range(lados):
            a = 2 * math.pi * k / lados
            v.append((r * math.cos(a), y, r * math.sin(a)))
    for i in range(len(perfil) - 1):
        for k in range(lados):
            n = (k + 1) % lados
            c.append((i * lados + k, i * lados + n, (i + 1) * lados + n, (i + 1) * lados + k))
    return malla("torno", v, c, mat)


def placa(puntos, grosor, bisel, mat, z=0.0, hueco=None):
    """Figura plana con canto redondo; el bisel queda por dentro del contorno."""
    c = bpy.data.curves.new("placa", "CURVE")
    c.dimensions = "2D"
    c.fill_mode = "BOTH"
    for pts in [puntos] + ([hueco] if hueco else []):
        s = c.splines.new("POLY")
        s.points.add(len(pts) - 1)
        for p, (x, y) in zip(s.points, pts):
            p.co = (x, y, 0, 1)
        s.use_cyclic_u = True
        s.use_smooth = True
    c.extrude = grosor
    c.bevel_depth = bisel
    c.offset = -bisel
    c.bevel_resolution = 8
    return poner("placa", c, mat, (0, 0, z))


def fundir(piezas, mat, voxel=0.018, vueltas=8):
    """Une varias piezas en un solo volumen de barro y lo alisa."""
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    for o in piezas:
        o.select_set(True)
    bpy.context.view_layer.objects.active = piezas[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    o = bpy.context.object
    o.data.materials.clear()
    o.data.materials.append(mat)
    m = o.modifiers.new("r", "REMESH")
    m.mode, m.voxel_size, m.use_smooth_shade = "VOXEL", voxel, True
    s = o.modifiers.new("s", "SMOOTH")
    s.factor, s.iterations = 0.5, vueltas
    return o


# --- las siete piezas ------------------------------------------------------

def corazon():
    borde = TRAZOS["corazon"][0][:-1]
    cx, cy = 0, 0.12
    n, anillos = len(borde), 40
    v, c = [], []
    for lado in (1, -1):
        base = len(v)
        for i in range(anillos + 1):
            t = math.sin(math.pi / 2 * i / anillos)
            z = lado * 0.46 * (1 - t ** 2.3) ** 0.55
            v += [(cx + (x - cx) * t, cy + (y - cy) * t, z) for x, y in borde]
        for i in range(anillos):
            for k in range(n):
                q = (k + 1) % n
                c.append((base + i * n + k, base + i * n + q, base + (i + 1) * n + q, base + (i + 1) * n + k)[::lado])
    o = malla("corazon", v, c, BLANCO)
    fundir([o], BLANCO, 0.014, 14)


def ojo():
    """Dos ojos ovalados de porcelana. Cada uno es una esfera unidad estirada: el
    iris resbala por ella al mirar."""
    def disco(eje, r, alza, mat, cx=0.0, cy=0.0):
        m, n = 96, 16
        v, c = [], []
        for i in range(n + 1):
            q = max(0.0005, r * i / n)
            for k in range(m):
                t = 2 * math.pi * k / m
                x, y = cx + q * math.cos(t), cy + q * math.sin(t)
                v.append((x, y, math.sqrt(max(0, 1 - x * x - y * y)) + alza * (1 - (i / n) ** 6)))
        for i in range(n):
            for k in range(m):
                c.append((i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k))
        malla("disco", v, c, mat).parent = eje

    a, b, g = 0.44, 0.60, 0.34
    for lado in (-1, 1):
        ojo = bpy.data.objects.new("ojo", None)
        ojo.location, ojo.scale, ojo.parent = (lado * 0.51, 0, 0), (a, b, g), grupo
        esc.collection.objects.link(ojo)
        bola((0, 0, 0), 1, BLANCO).parent = ojo
        # borde de grafito que los recoge por detras
        tubo([((a + 0.012) * math.cos(t) + lado * 0.51, (b + 0.012) * math.sin(t), -0.02) for t in [2 * math.pi * k / 128 for k in range(128)]],
             0.042, GRAFITO, True)
        eje = bpy.data.objects.new("mirada" + str(lado), None)
        eje.parent = ojo
        eje.rotation_euler = (math.radians(-4), 0, 0)
        esc.collection.objects.link(eje)
        disco(eje, 0.64, 0.012, PUPILA)
        disco(eje, 0.60, 0.024, IRIS)
        disco(eje, 0.45, 0.036, PUPILA)
        disco(eje, 0.125, 0.060, LUZ, -0.22, 0.24)
        disco(eje, 0.050, 0.060, LUZ, 0.22, -0.22)


def estrella():
    # estrella facetada
    cy, R, r, h = -0.38, 0.74, 0.31, 0.25
    p = [((R if k % 2 == 0 else r) * math.sin(math.pi * k / 5), cy + (R if k % 2 == 0 else r) * math.cos(math.pi * k / 5)) for k in range(10)]
    v = [(x, y, 0) for x, y in p] + [(0, cy, h), (0, cy, -h)]
    c = []
    for k in range(10):
        q = (k + 1) % 10
        c += [(q, k, 10), (k, q, 11)]
    o = malla("estrella", v, c, DORADO, False)
    b = o.modifiers.new("b", "BEVEL")
    b.width, b.segments, b.limit_method = 0.018, 4, "ANGLE"
    # argolla
    tubo([(0.0, 0.44 + 0.12 * math.sin(a), 0.12 * math.cos(a)) for a in [2 * math.pi * k / 64 for k in range(64)]], 0.034, BLANCO, True)
    tubo([(0.09 * math.cos(a), 0.36 + 0.09 * math.sin(a), 0) for a in [2 * math.pi * k / 64 for k in range(64)]], 0.03, BLANCO, True)
    # cinta: tela grafito con franja blanca y broche
    placa([(-0.36, 1.18), (0.36, 1.18), (0.19, 0.60), (-0.19, 0.60)], 0.035, 0.018, GRAFITO)
    placa([(-0.115, 1.19), (0.115, 1.19), (0.062, 0.60), (-0.062, 0.60)], 0.055, 0.012, BLANCO)
    placa([(-0.25, 0.65), (0.25, 0.65), (0.25, 0.51), (-0.25, 0.51)], 0.06, 0.035, BLANCO)


def bombillo():
    cy, R = 0.18, 0.52
    perfil = []
    for k in range(49):
        a = math.pi / 2 - (math.pi / 2 + 0.72) * k / 48
        perfil.append((max(0.0005, R * math.cos(a)), cy + R * math.sin(a)))
    x0, y0 = perfil[-1]
    for k in range(1, 17):
        t = k / 16
        s = t * t * (3 - 2 * t)
        perfil.append((x0 + (0.235 - x0) * (0.55 * t + 0.45 * s), y0 + (-0.50 - y0) * t))
    v = torno(perfil, VIDRIO_CALIDO)
    s = v.modifiers.new("s", "SOLIDIFY")
    s.thickness = 0.02
    # filamento encendido
    f = [(-0.10, -0.46, 0), (-0.12, -0.1, 0), (-0.19, 0.12, 0)]
    for k in range(41):
        t = k / 40
        f.append((-0.19 + 0.38 * t, 0.16 + 0.09 * math.sin(t * math.pi * 5) ** 2 + 0.06 * math.sin(t * math.pi), 0.05 * math.sin(t * math.pi * 10)))
    f += [(0.19, 0.12, 0), (0.12, -0.1, 0), (0.10, -0.46, 0)]
    tubo(f, 0.028, AMBAR)
    # rosca
    torno([(0.0005, -0.48), (0.25, -0.48), (0.265, -0.50), (0.265, -0.56), (0.25, -0.58), (0.0005, -0.58)], BLANCO)
    rosca = [(0.0005, -0.57)]
    for k in range(61):
        t = k / 60
        rosca.append((0.225 + 0.025 * math.cos(t * math.pi * 6), -0.58 - 0.26 * t))
    rosca += [(0.17, -0.90), (0.10, -0.95), (0.0005, -0.96)]
    torno(rosca, GRAFITO)
    for a in (-52, -20, 20, 52, 90, 128, 160, 200, 232):
        if a in (-52, 232):
            continue
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        tubo([(0.72 * c, cy + 0.72 * s, 0), (0.94 * c, cy + 0.94 * s, 0)], 0.036, RAYO)


def hoja():
    # nervadura central y un ancho que crece y se cierra en punta
    A, B, C, D = [Vector((*u(*q), 0)) for q in ((150, 282), (190, 232), (268, 190), (338, 92))]
    eje = lambda t: (1 - t) ** 3 * A + 3 * (1 - t) ** 2 * t * B + 3 * (1 - t) * t * t * C + t ** 3 * D
    ancho = lambda t: 0.47 * math.sin(math.pi * t ** 0.80) ** 0.9 * (1 - 0.20 * t)

    def punto(t, s, dz=0.0):
        t0 = min(max(t, 0.001), 0.999)
        d = (eje(t0 + 0.001) - eje(t0 - 0.001)).normalized()
        n = Vector((-d.y, d.x, 0))
        w = ancho(t0)
        z = 0.30 * math.sin(math.pi * t0) - 0.34 * (abs(s) * w) ** 1.5 * 1.6 - 0.05 + 0.10 * abs(s) * w
        # surcos entre nervios
        z += 0.013 * math.cos((t0 - 0.30 * abs(s)) * 2 * math.pi * 7) * min(1, abs(s) * 4) * (1 - s * s) * math.sin(math.pi * t0) ** 0.5
        q = eje(t0) + n * s * w
        return (q.x, q.y, z + dz)
    M, N = 140, 60
    v = [punto(i / M, -1 + 2 * j / N) for i in range(M + 1) for j in range(N + 1)]
    c = [(i * (N + 1) + j, i * (N + 1) + j + 1, (i + 1) * (N + 1) + j + 1, (i + 1) * (N + 1) + j) for i in range(M) for j in range(N)]
    o = malla("hoja", v, c, BLANCO)
    s = o.modifiers.new("s", "SOLIDIFY")
    s.thickness, s.offset = 0.045, -1
    b = o.modifiers.new("b", "SUBSURF")
    b.render_levels = 1
    # tallo y nervio
    a = A
    pts = [(a.x - 0.36 + 0.36 * t, a.y - 0.12 + 0.12 * t ** 1.8, -0.05) for t in [k / 14 for k in range(14)]]
    n = 60
    pts += [punto(k / n * 0.94, 0, 0.03) for k in range(1, n + 1)]
    m = len(pts)
    tubo(pts, 0.05, GRAFITO, radios=[1.0 - 0.7 * k / m for k in range(m)])


def dedo(puntos, r, mat, punta=0.86):
    """Tubo que pasa curvo por los puntos y adelgaza hacia la punta."""
    P = [Vector(p) for p in puntos]
    P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]
    pts = []
    for i in range(1, len(P) - 2):
        for k in range(10):
            t = k / 10
            a, b, c, d = P[i - 1:i + 3]
            pts.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    pts.append(P[-2])
    n = len(pts) - 1
    return tubo([tuple(q) for q in pts], r, mat, radios=[1 + (punta - 1) * i / n for i in range(n + 1)])


def manos():
    def nuevos(antes):
        return [o for o in grupo.children if o not in antes]

    def puno(lado, mat):
        """Manga con su doblez, en el color de la otra mano."""
        d = Vector((lado * 0.94, 0.34, 0)).normalized()
        a = Vector((lado * 0.74, 0.17, -0.02))
        perfil = [(0.00, 0.02), (0.01, 0.84), (0.03, 0.96), (0.07, 1), (0.13, 1), (0.17, 0.96), (0.185, 0.90),
                  (0.20, 0.90), (0.29, 0.93), (0.33, 0.92), (0.35, 0.84), (0.355, 0.02)]
        tubo([tuple(a + d * t) for t, _ in perfil], 0.285, mat, radios=[q for _, q in perfil], puntas=False)

    # mano de la izquierda, vista por el dorso
    antes = list(grupo.children)
    dedo([(-0.86, 0.20, -0.02), (-0.62, 0.12, 0.0), (-0.42, 0.06, 0.02)], 0.185, GRIS, 1.1)
    dedo([(-0.55, 0.14, 0.02), (-0.25, 0.13, 0.04), (0.06, 0.13, 0.04)], 0.19, GRIS, 0.86)
    dedo([(-0.52, 0.04, 0.0), (-0.25, -0.06, 0.03), (0.0, -0.10, 0.03)], 0.20, GRIS, 0.86)
    for q, r in [
        ([(0.02, 0.18, 0.09), (0.22, 0.13, 0.15), (0.42, 0.00, 0.10), (0.55, -0.13, -0.04)], 0.098),
        ([(0.02, 0.05, 0.12), (0.18, -0.02, 0.17), (0.36, -0.15, 0.11), (0.47, -0.28, -0.03)], 0.100),
        ([(-0.02, -0.08, 0.11), (0.12, -0.16, 0.15), (0.26, -0.28, 0.09), (0.35, -0.39, -0.04)], 0.095),
        ([(-0.08, -0.19, 0.07), (0.02, -0.28, 0.10), (0.13, -0.38, 0.05), (0.21, -0.47, -0.06)], 0.084),
    ]:
        dedo(q, r, GRIS)
    fundir(nuevos(antes), GRIS, 0.011, 4)

    # mano de la derecha: pasa por detras, el pulgar abraza por arriba
    antes = list(grupo.children)
    dedo([(0.86, 0.20, -0.04), (0.62, 0.12, -0.05), (0.42, 0.06, -0.08)], 0.185, BLANCO, 1.1)
    dedo([(0.55, 0.10, -0.08), (0.25, 0.05, -0.16), (-0.05, 0.0, -0.20)], 0.23, BLANCO, 0.9)
    dedo([(0.52, 0.17, 0.0), (0.34, 0.27, 0.07), (0.12, 0.31, 0.16), (-0.10, 0.27, 0.22)], 0.115, BLANCO, 0.80)
    fundir(nuevos(antes), BLANCO, 0.013, 7)
    # y sus dedos asoman por debajo
    for x, y, r in [(-0.47, -0.02, 0.080), (-0.31, -0.07, 0.088), (-0.145, -0.12, 0.088), (0.01, -0.19, 0.078)]:
        dedo([(x + 0.13, y - 0.34, -0.06), (x + 0.09, y - 0.24, 0.13), (x + 0.03, y - 0.10, 0.215), (x - 0.03, y + 0.02, 0.215)], r, BLANCO, 0.9)
    puno(-1, BLANCO)
    puno(1, GRIS)


def huella():
    dom = lambda x, y: 0.44 * math.sqrt(max(0.0, 1 - (x / 1.06) ** 2 - (y / 1.10) ** 2)) - 0.05
    bola((0, 0, -0.06), 1, GRAFITO, (1.05, 1.09, 0.44))
    for t in TRAZOS["huella"]:
        tubo([(x, y, dom(x, y)) for x, y in t], 0.040, BLANCO)


# --- luz, camara y render --------------------------------------------------

ESCALA = {"corazon": (1.2, 0), "hoja": (1.2, 0.05), "huella": (0.94, 0), "ojo": (1.08, 0), "manos": (1.12, 0.05)}
GIRO = {"estrella": (-6, 20), "ojo": (-4, 12), "bombillo": (6, 12), "manos": (4, 6), "hoja": (-12, 14)}


def luz(pos, energia, ancho, alto):
    d = bpy.data.lights.new("luz", "AREA")
    d.shape = "RECTANGLE"
    d.energy, d.size, d.size_y = energia, ancho, alto
    o = bpy.data.objects.new("luz", d)
    o.location = pos
    o.rotation_euler = (-Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    esc.collection.objects.link(o)


def gpu():
    try:
        pr = bpy.context.preferences.addons["cycles"].preferences
        for tipo in ("OPTIX", "CUDA", "HIP", "ONEAPI"):
            try:
                pr.compute_device_type = tipo
            except TypeError:
                continue
            pr.get_devices()
            if any(d.type == tipo for d in pr.devices):
                for d in pr.devices:
                    d.use = d.type == tipo
                return "GPU"
    except Exception as e:
        print("sin gpu", e)
    return "CPU"


os.makedirs(SALIDA, exist_ok=True)
for nombre in NOMBRES:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    esc = bpy.context.scene
    grupo = bpy.data.objects.new("grupo", None)
    esc.collection.objects.link(grupo)
    BLANCO = material("blanco", 0.64, 0.32, barniz=0.45)
    GRAFITO = material("grafito", 0.13, 0.26, metal=0.75, barniz=0.8)
    GRIS = material("gris", 0.14, 0.34, barniz=0.5)
    IRIS = material("iris", 0.075, 0.7)
    PUPILA = material("pupila", 0.002, 0.75)
    for m in (IRIS, PUPILA):  # mates: el unico brillo es el reflejo dibujado
        m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.08
    NEGRO = material("negro", 0.006, 0.12, barniz=1.0)
    VIDRIO = material("vidrio", 1.0, 0.0, vidrio=1.0)
    # Los dos unicos con color: la luz del bombillo y la estrella.
    AMBAR = material("ambar", (1.0, 0.62, 0.10), 0.4, brillo=5.0, tinte=(1.0, 0.60, 0.13))
    RAYO = material("rayo", (1.0, 0.52, 0.04), 0.4, brillo=0.55, tinte=(1.0, 0.50, 0.05))
    VIDRIO_CALIDO = material("vidrio calido", (1.0, 0.93, 0.70), 0.06, vidrio=1.0, brillo=0.022, tinte=(1.0, 0.66, 0.16))
    DORADO = material("dorado", (0.95, 0.57, 0.04), 0.28, metal=0.35, barniz=0.6)
    LUZ = material("luz", 1.0, 0.4, brillo=9.0)
    globals()[nombre]()
    rx, ry = GIRO.get(nombre, (-9, 15))
    k, dy = ESCALA.get(nombre, (1, 0))
    grupo.scale = (k, k, k)
    grupo.location.y = dy
    grupo.rotation_euler = (math.radians(rx), math.radians(ry), 0)
    luz((-3.4, 4.2, 4.2), 300, 2.5, 2.5)
    luz((4.5, -1, 3), 170, 1, 4)
    luz((1, -5, 2), 70, 4, 1)
    luz((-1.0, 5.5, 2.2), 170, 4.5, 1.6)
    luz((-5, -1, -1.5), 150, 1, 4)  # filo que separa el grafito del fondo negro
    w = bpy.data.worlds.new("w")
    esc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.09, 0.09, 0.09, 1)
    cam = bpy.data.cameras.new("cam")
    cam.lens = 85
    co = bpy.data.objects.new("cam", cam)
    co.location = (0, 0, 6.7)
    esc.collection.objects.link(co)
    esc.camera = co
    r = esc.render
    r.engine = "CYCLES"
    esc.cycles.device = gpu()
    esc.cycles.samples = MUESTRAS
    esc.cycles.use_denoising = True
    esc.cycles.film_transparent_glass = True
    r.film_transparent = True
    r.resolution_x = r.resolution_y = LADO
    esc.view_settings.view_transform = "Standard"
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    for q in range(CUADROS):
        r.filepath = os.path.join(SALIDA, nombre + (f"_{q:02d}" if CUADROS > 1 else "") + ".png")
        if CUADROS > 1:
            giro = -1 + 2 * q / (CUADROS - 1)
            grupo.rotation_euler.y = math.radians(ABANICO * giro)
            for o in bpy.data.objects:
                if o.name.startswith("mirada"):
                    o.rotation_euler.y = math.radians(15 * giro)
        bpy.ops.render.render(write_still=True)
    print("listo", nombre, esc.cycles.device)
