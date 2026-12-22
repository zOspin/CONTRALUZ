"""
Intro CONTRA/LUZ en Blender: la misma coreografia del inicio de los reels, en 3D.

  0.95-1.45 s  la barra se dibuja de arriba abajo, con una punta de luz
  1.35-2.00 s  aparecen los contornos de CONTR, de la R a la C
  1.85-2.70 s  las letras solidas llegan desde la izquierda y llenan su contorno
  3.25-4.25 s  ALUZ se dibuja en linea fina; flota polvo de luz
  5.40-6.20 s  el lente pierde el foco (el fundido a negro lo hace ffmpeg)

Uso:
  blender -b --factory-startup -P scripts/logo/intro.py -- --formato vertical --desde 28 --hasta 186 --paso 1 --escala 100 --muestras 96 --salida C:/ruta/f_
"""
import bpy
import math
import os
import random
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from formas import ALTO, ANCHO, LETRAS, LUZ

O = {'formato': 'vertical', 'desde': 28, 'hasta': 186, 'paso': 1, 'escala': 100, 'muestras': 96, 'salida': ''}
a = sys.argv[sys.argv.index('--') + 1:]
for i in range(0, len(a), 2):
    k = a[i].lstrip('-')
    O[k] = type(O[k])(a[i + 1])
VERTICAL = O['formato'] == 'vertical'
FPS = 30
U = 100.0
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def fr(t):
    return 1 + t * FPS


def pos(p):
    return (p[0] - ANCHO / 2) / U, (ALTO / 2 - p[1]) / U


def claves(dueno, prop, *pares):
    """Claves por (segundo, valor)."""
    for t, v in pares:
        setattr(dueno, prop, v)
        dueno.keyframe_insert(prop, frame=fr(t))


def curva(dueno, prop, t0, t1, f):
    """Una clave por cuadro, para controlar la curva exacta."""
    n = max(1, round((t1 - t0) * FPS))
    claves(dueno, prop, *[(t0 + (t1 - t0) * i / n, f(i / n)) for i in range(n + 1)])


def suave(x):
    return x * x * (3 - 2 * x)


def sale(x):
    return 1 - (1 - x) ** 4


def principled(nombre, base, rug):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (base, base, base, 1)
    b.inputs['Roughness'].default_value = rug
    b.inputs['Emission Color'].default_value = (1, 1, 1, 1)
    return m, b


def dibujado(nombre, fuerza, eje, signo, borde, *pares):
    """Luz que se dibuja a lo largo de un eje; lo que falta es invisible."""
    m, b = principled(nombre, 0, 1)
    nt = m.node_tree
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geo.outputs['Position'], sep.inputs[0])
    lado = nt.nodes.new('ShaderNodeMath')
    lado.operation = 'MULTIPLY_ADD'
    lado.inputs[1].default_value = -signo
    nt.links.new(sep.outputs[eje], lado.inputs[0])
    claves(lado.inputs[2], 'default_value', *pares)
    r = nt.nodes.new('ShaderNodeMapRange')
    r.interpolation_type = 'SMOOTHSTEP'
    r.inputs['From Max'].default_value = borde
    nt.links.new(lado.outputs[0], r.inputs['Value'])
    nt.links.new(r.outputs[0], b.inputs['Alpha'])
    b.inputs['Emission Strength'].default_value = fuerza
    return m


def curva2d(nombre, grosor, bisel, mat, contorno=False):
    cu = bpy.data.curves.new(nombre, 'CURVE')
    if contorno:  # solo el filo, como un hilo de luz
        cu.dimensions = '3D'
        cu.bevel_depth = grosor
    else:
        cu.dimensions = '2D'
        cu.fill_mode = 'BOTH'
        cu.extrude = grosor / 2 - bisel
        cu.bevel_depth = bisel
        cu.bevel_resolution = 4
        cu.offset = -bisel
    for c in LETRAS[nombre]:
        s = cu.splines.new('POLY')
        s.points.add(len(c) - 1)
        for pt, p in zip(s.points, c):
            pt.co = (*pos(p), 0, 1)
        s.use_cyclic_u = True
    ob = bpy.data.objects.new(nombre, cu)
    ob.rotation_euler = (math.pi / 2, 0, 0)
    cu.materials.append(mat)
    sc.collection.objects.link(ob)
    return ob


def area(loc, hacia, ancho, alto, energia):
    l = bpy.data.lights.new('area', 'AREA')
    l.shape = 'RECTANGLE'
    l.size, l.size_y, l.energy = ancho, alto, energia
    o = bpy.data.objects.new('area', l)
    o.location = loc
    o.rotation_euler = (Vector(hacia) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    sc.collection.objects.link(o)
    return l


# La barra: el rayo.
T0, T1 = 0.95, 1.45
curva2d('barra', 0.3, 0.004, dibujado('rayo', 7, 'Z', -1, 0.5, (T0, -2.45), (T1, 2.95)))
arriba, abajo = Vector((*pos((1126, 0)), 0)), Vector((*pos((923, 478)), 0))


def en_barra(x):
    p = arriba.lerp(abajo, x)
    return Vector((p.x, -0.2, p.y))


def esfera(nombre, r, mat, loc):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=loc)
    ob = bpy.context.object
    ob.name = nombre
    ob.data.materials.append(mat)
    ob.visible_shadow = False
    return ob


def chispa(nombre, *pares):
    """Emisor que se prende y se apaga; en cero no se ve."""
    m, b = principled(nombre, 0, 1)
    b.inputs['Alpha'].default_value = 0
    claves(b.inputs['Alpha'], 'default_value', *[(t, 1.0 if v else 0.0) for t, v in pares])
    claves(b.inputs['Emission Strength'], 'default_value', *pares)
    return m


# Chispas que suelta la punta al bajar.
for i in range(46):
    x = random.random() ** 0.8
    t = T0 + (T1 - T0) * suave(x)
    vida = random.uniform(0.35, 1.0)
    p = en_barra(x)
    v = Vector((random.gauss(0.1, 0.75), random.uniform(-1.6, 0.4), random.gauss(0.1, 0.55)))
    ob = esfera('chispa', random.uniform(0.006, 0.017), chispa('ch', (t - 0.034, 0.0), (t, 16.0), (t + vida, 0.0)), p)
    curva(ob, 'location', t, t + vida, lambda k, p=p, v=v, vida=vida: p + v * sale(k) * 0.8 + Vector((0, 0, -0.55 * (k * vida) ** 2)))

# CONTR: contorno de luz y despues el solido.
for i, n in enumerate(('R', 'T', 'N', 'O', 'C')):
    c0 = 1.35 + 0.095 * i
    f0 = 1.85 + 0.09 * i
    for y, f in ((-0.375, 1.5), (0.375, 0.35)):
        ob = curva2d(n, 0.011, 0, chispa('filo', (c0, 0.0), (c0 + 0.2, f), (f0 + 0.25, f), (f0 + 0.5, 0.0)), contorno=True)
        ob.location.y = y
    m, b = principled('hueso', 0.82, 0.42)
    b.inputs['Coat Weight'].default_value = 0.25
    b.inputs['Coat Roughness'].default_value = 0.12
    b.inputs['Emission Strength'].default_value = 0.12
    curva(b.inputs['Alpha'], 'default_value', f0, f0 + 0.3, suave)
    ob = curva2d(n, 0.75, 0.024, m)
    curva(ob, 'location', f0, f0 + 0.5, lambda k: Vector((-2.4 * (1 - sale(k)), 0, 0)))

# ALUZ: hilos.
hilo = dibujado('hilo', 2.2, 'X', 1, 0.7, (3.25, 2.3), (4.25, 9.1))
for n in LUZ:
    curva2d(n, 0.05, 0.004, hilo)

# Polvo de luz, a distintas distancias del lente.
ANCHO_P, ALTO_P = (9, 15) if VERTICAL else (17, 9)
for i in range(150):
    p = Vector((random.uniform(-ANCHO_P, ANCHO_P), random.uniform(-4.5, 6), random.uniform(-ALTO_P, ALTO_P)))
    t = random.uniform(1.9, 4.2)
    d = Vector((random.uniform(-0.5, 0.5), random.uniform(-0.4, 0.4), random.uniform(0.15, 0.9)))
    f = random.uniform(0.5, 4) * (2.2 if random.random() < 0.12 else 1)
    pares = [(t, 0.0), (t + 0.7, f)] + [(t + 0.7 + 0.45 * j, f * random.uniform(0.35, 1.0)) for j in range(1, 9)]
    ob = esfera('polvo', random.uniform(0.007, 0.02), chispa('polvo', *pares), p)
    curva(ob, 'location', t, 6.4, lambda k, p=p, d=d: p + d * k)

# Luz de las letras: frente suave, y un filo arriba y atras para el volumen.
area((-9, -14, 8), (-4, 0, 0), 7, 5, 4300)
area((-5, 5, 6), (-4, 0, 0), 14, 1.2, 1800)

w = bpy.data.worlds.new('w')
w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0, 0, 0, 1)
sc.world = w

# Camara: arranca de lado y cerca de la barra, termina casi de frente.
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sc.collection.objects.link(cam)
sc.camera = cam
cam.data.sensor_fit = 'HORIZONTAL'
cam.data.lens = 50
D = 31.5 if VERTICAL else 37
ini, fin = Vector((1.9, 0, 0)), Vector((0, 0, 0))


def camara(k):
    e = sale(k)
    giro = math.radians(24 * (1 - e) + 9 - 2.5 * k)
    dist = D * (0.72 + 0.28 * e) * (1.015 - 0.015 * k)
    mira = ini.lerp(fin, e)
    return mira, mira + Vector((math.sin(giro) * dist, -math.cos(giro) * dist, -1.6 * (1 - e)))


T_CAM = (0.8, 5.6)
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 0.075
n = round((T_CAM[1] - T_CAM[0]) * FPS)
for i in range(n + 1):
    t = T_CAM[0] + i / FPS
    mira, ojo = camara(i / n)
    cam.location = ojo
    cam.rotation_euler = (mira - ojo).to_track_quat('-Z', 'Y').to_euler()
    cam.keyframe_insert('location', frame=fr(t))
    cam.keyframe_insert('rotation_euler', frame=fr(t))
    if t <= 5.36:
        claves(cam.data.dof, 'focus_distance', (t, (mira - ojo).length))
curva(cam.data.dof, 'focus_distance', 5.4, 6.2, lambda k: D * (1 - 0.5 * suave(k)))

sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == 'OPTIX'
sc.cycles.device = 'GPU'
sc.cycles.samples = O['muestras']
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6
sc.cycles.transparent_max_bounces = 24
sc.cycles.use_animated_seed = True
sc.render.use_persistent_data = True
sc.render.use_motion_blur = True
sc.render.motion_blur_shutter = 0.9
sc.render.resolution_x, sc.render.resolution_y = (1080, 1920) if VERTICAL else (1920, 1080)
sc.render.resolution_percentage = O['escala']
sc.render.fps = FPS
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGB'
sc.render.filepath = O['salida']

ng = bpy.data.node_groups.new('lente', 'CompositorNodeTree')
ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
rl = ng.nodes.new('CompositorNodeRLayers')
gl = ng.nodes.new('CompositorNodeGlare')
salida = ng.nodes.new('NodeGroupOutput')
for k, v in {'Type': 'Bloom', 'Quality': 'High', 'Threshold': 1.0, 'Strength': 0.22, 'Size': 0.5}.items():
    gl.inputs[k].default_value = v
ng.links.new(rl.outputs['Image'], gl.inputs['Image'])
ng.links.new(gl.outputs['Image'], salida.inputs[0])
sc.compositing_node_group = ng

sc.frame_start, sc.frame_end, sc.frame_step = O['desde'], O['hasta'], O['paso']
bpy.ops.render.render(animation=True)
print('listo', O['salida'])
