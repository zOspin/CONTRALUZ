"""
Logo CONTRA/LUZ en 3D (Blender, Cycles). Todo en blanco y negro, como la web.

  --idea escultura   letras solidas sobre un piso negro pulido; la barra es un
                     rayo de luz que las ilumina y LUZ son hilos encendidos
  --idea letrero     letras despegadas de un muro, con la luz por detras:
                     CONTR queda a contraluz y LUZ se enciende

Uso:
  blender -b --factory-startup -P scripts/logo/escena.py -- --idea escultura --ancho 1920 --muestras 96 --salida C:/ruta/logo.png

Animacion del letrero (7 s a 24 cuadros): la barra se enciende de arriba abajo,
su luz pasa a CONTR (de la R a la C) y a LUZ, y la camara llega al encuadre fijo.
  ... -- --idea letrero --anima 1 --desde 1 --hasta 168 --paso 1 --salida C:/ruta/f_
"""
import bpy
import math
import os
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from formas import ALTO, ANCHO, LETRAS, LUZ, MASA

O = {'idea': 'escultura', 'ancho': 1920, 'muestras': 96, 'salida': '', 'anima': 0, 'desde': 1, 'hasta': 168, 'paso': 1}
a = sys.argv[sys.argv.index('--') + 1:]
for i in range(0, len(a), 2):
    k = a[i].lstrip('-')
    O[k] = type(O[k])(a[i + 1])
ESCULTURA = O['idea'] == 'escultura'
ANIMA = bool(O['anima']) and not ESCULTURA
VOID = 0.003  # #0a0a0a en lineal

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
U = 100.0  # pixeles por unidad


def pos(p):
    """Pixel del logo -> (x, z), con el centro del logo en el origen."""
    return (p[0] - ANCHO / 2) / U, (ALTO / 2 - p[1]) / U


def solido(nombre, y0, y1, bisel, mat, encoge=0.0):
    """Letra extruida entre y0 (frente) e y1 (atras)."""
    cu = bpy.data.curves.new(nombre, 'CURVE')
    cu.dimensions = '2D'
    cu.fill_mode = 'BOTH'
    cu.extrude = max((y1 - y0) / 2 - bisel, 0)
    cu.bevel_depth = bisel
    cu.bevel_resolution = 3
    cu.offset = -bisel - encoge
    for c in LETRAS[nombre]:
        s = cu.splines.new('POLY')
        s.points.add(len(c) - 1)
        for pt, p in zip(s.points, c):
            pt.co = (*pos(p), 0, 1)
        s.use_cyclic_u = True
    ob = bpy.data.objects.new(nombre, cu)
    ob.rotation_euler = (math.pi / 2, 0, 0)
    ob.location.y = (y0 + y1) / 2
    cu.materials.append(mat)
    sc.collection.objects.link(ob)
    return ob


def material(nombre, base, rug, metal=0.0, barniz=0.0):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (base, base, base, 1)
    b.inputs['Roughness'].default_value = rug
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = barniz
    b.inputs['Coat Roughness'].default_value = 0.08
    return m, b


def rugoso(m, b, escala, bulto, r0, r1):
    """Textura muy leve: el material no se ve de plastico."""
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = escala
    n.inputs['Detail'].default_value = 8
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeMapRange')
    r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = 0.3, 0.7
    r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = r0, r1
    nt.links.new(n.outputs[0], r.inputs['Value'])
    nt.links.new(r.outputs[0], b.inputs['Roughness'])
    bu = nt.nodes.new('ShaderNodeBump')
    bu.inputs['Strength'].default_value = bulto
    bu.inputs['Distance'].default_value = 0.02
    nt.links.new(n.outputs[0], bu.inputs['Height'])
    nt.links.new(bu.outputs[0], b.inputs['Normal'])


def emisor(nombre, fuerza):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Strength'].default_value = fuerza
    s = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], s.inputs[0])
    return m


def claves(dueno, prop, *pares):
    """Fotogramas clave: (cuadro, valor)..."""
    for f, v in pares:
        setattr(dueno, prop, v)
        dueno.keyframe_insert(prop, frame=f)


def avance(nombre, fuerza, eje, signo, *pares):
    """Luz que se enciende recorriendo un eje del mundo (como si se dibujara).
    Apagada es un difusor gris; `pares` mueven el frente de luz."""
    m, b = material(nombre, 0.18, 0.35)
    nt = m.node_tree
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geo.outputs['Position'], sep.inputs[0])
    lado = nt.nodes.new('ShaderNodeMath')
    lado.operation = 'MULTIPLY'
    lado.inputs[1].default_value = signo
    nt.links.new(sep.outputs[eje], lado.inputs[0])
    resta = nt.nodes.new('ShaderNodeMath')
    resta.operation = 'SUBTRACT'
    claves(resta.inputs[0], 'default_value', *pares)
    nt.links.new(lado.outputs[0], resta.inputs[1])
    r = nt.nodes.new('ShaderNodeMapRange')
    r.interpolation_type = 'SMOOTHSTEP'
    r.inputs['From Max'].default_value = 0.9
    r.inputs['To Max'].default_value = fuerza
    nt.links.new(resta.outputs[0], r.inputs['Value'])
    b.inputs['Emission Color'].default_value = (1, 1, 1, 1)
    nt.links.new(r.outputs[0], b.inputs['Emission Strength'])
    return m


def area(loc, hacia, ancho, alto, energia):
    l = bpy.data.lights.new('area', 'AREA')
    l.shape = 'RECTANGLE'
    l.size, l.size_y, l.energy = ancho, alto, energia
    o = bpy.data.objects.new('area', l)
    o.location = loc
    o.rotation_euler = (Vector(hacia) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    sc.collection.objects.link(o)
    return o


def plano(loc, rot, tam, mat):
    bpy.ops.mesh.primitive_plane_add(size=tam, location=loc, rotation=rot)
    ob = bpy.context.object
    ob.data.materials.append(mat)
    return ob


def concreto():
    """Concreto a la vista: manchas suaves, poros y juntas de formaleta."""
    m, b = material('concreto', 0.2, 0.8)
    nt = m.node_tree
    nuevo, une = nt.nodes.new, nt.links.new
    geo = nuevo('ShaderNodeNewGeometry')
    giro = nuevo('ShaderNodeMapping')  # el muro esta en XZ: se pasa a XY
    giro.inputs['Rotation'].default_value = (-math.pi / 2, 0, 0)
    une(geo.outputs['Position'], giro.inputs['Vector'])

    def ruido(escala, detalle):
        n = nuevo('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value = escala, detalle
        une(giro.outputs[0], n.inputs['Vector'])
        return n.outputs[0]

    def rango(v, a0, a1, b0, b1):
        r = nuevo('ShaderNodeMapRange')
        for k, x in zip(('From Min', 'From Max', 'To Min', 'To Max'), (a0, a1, b0, b1)):
            r.inputs[k].default_value = x
        une(v, r.inputs['Value'])
        return r.outputs[0]

    def mult(x, y):
        n = nuevo('ShaderNodeMath')
        n.operation = 'MULTIPLY'
        une(x, n.inputs[0])
        une(y, n.inputs[1])
        return n.outputs[0]

    jt = nuevo('ShaderNodeTexBrick')
    jt.offset = 0
    for k, x in {'Scale': 1.0, 'Mortar Size': 0.012, 'Mortar Smooth': 0.3, 'Brick Width': PANEL[0], 'Row Height': PANEL[1]}.items():
        jt.inputs[k].default_value = x
    une(giro.outputs[0], jt.inputs['Vector'])
    junta = rango(jt.outputs['Fac'], 0, 1, 1, 0)
    tono = mult(rango(ruido(0.7, 9), 0.3, 0.7, 0.09, 0.19), rango(ruido(14, 6), 0.3, 0.7, 0.86, 1.1))
    une(mult(tono, rango(junta, 0, 1, 0.35, 1)), b.inputs['Base Color'])
    poros = rango(ruido(26, 3), 0.28, 0.4, 0, 1)
    b1 = nuevo('ShaderNodeBump')
    b1.inputs['Strength'].default_value, b1.inputs['Distance'].default_value = 0.35, 0.03
    une(poros, b1.inputs['Height'])
    b2 = nuevo('ShaderNodeBump')
    b2.inputs['Strength'].default_value, b2.inputs['Distance'].default_value = 0.8, 0.05
    une(junta, b2.inputs['Height'])
    une(b1.outputs[0], b2.inputs['Normal'])
    une(b2.outputs[0], b.inputs['Normal'])
    return m


PANEL = (6.0, 3.6)

if ESCULTURA:
    PISO = -ALTO / 2 / U
    hueso, b = material('hueso', 0.8, 0.36, barniz=0.2)
    rugoso(hueso, b, 9, 0.03, 0.3, 0.42)
    for n in MASA:
        solido(n, -0.32, 0.32, 0.016, hueso)
    solido('barra', -0.14, 0.14, 0.002, emisor('rayo', 11))
    for n in LUZ:
        solido(n, -0.03, 0.03, 0.006, emisor('hilo', 3))
    piso, b = material('piso', 0.004, 0.085)
    plano((0, 0, PISO), (0, 0, 0), 160, piso)
    # Contraluz arriba y atras; de frente, una luz suave que baja hacia la C.
    area((-3, 4.5, 6.5), (-3, 0, 0.5), 14, 1.2, 1500)
    area((-7, -12, 5), (-4.5, 0, 0), 8, 5, 1150)
    ojo, mira, lente = Vector((5.6, -23.5, 0.9)), Vector((0.25, 0, -0.55)), 41
else:
    MURO = 0.75
    plano((0, MURO, 0), (math.pi / 2, 0, 0), 120, concreto())
    # Los huecos de los tensores, como en el concreto de verdad.
    hueco, _ = material('hueco', 0.004, 0.9)
    for i in range(-4, 4):
        for k in range(-3, 3):
            for dx in (0.25, 0.75):
                x, z = (i + dx) * PANEL[0], (k + 0.5) * PANEL[1]
                bpy.ops.mesh.primitive_circle_add(vertices=48, radius=0.055, fill_type='NGON', location=(x, MURO - 0.004, z), rotation=(math.pi / 2, 0, 0))
                bpy.context.object.data.materials.append(hueco)
    negro, b = material('negro', 0.014, 0.3, barniz=0.4)
    for n in MASA:
        solido(n, -0.3, 0.3, 0.016, negro)
        halo = emisor('halo', 10)
        if ANIMA:  # de la R (junto a la barra) a la C
            f = 44 + 9 * (len(MASA) - 1 - MASA.index(n))
            claves(halo.node_tree.nodes['Emission'].inputs['Strength'], 'default_value', (f, 0.0), (f + 30, 10.0))
        solido(n, 0.32, 0.35, 0.0, halo, encoge=0.06)
    rayo = avance('rayo', 7, 'Z', -1, (12, -2.5), (50, 3.4)) if ANIMA else emisor('rayo', 7)
    hilo = avance('hilo', 4, 'X', 1, (44, 2.3), (104, 9.3)) if ANIMA else emisor('hilo', 4)
    solido('barra', -0.1, 0.3, 0.003, rayo)
    for n in LUZ:
        solido(n, 0.1, 0.16, 0.006, hilo)
    # Luz rasante de arriba: saca la textura del muro y el filo de las letras.
    rasante = area((-3, -1.5, 9), (-2, 0.75, -1), 16, 0.6, 700)
    suave = area((-4, -16, 9), (-4, 0, 0), 12, 3, 420)
    if ANIMA:
        claves(rasante.data, 'energy', (1, 6.0), (60, 25.0), (124, 700.0))
        claves(suave.data, 'energy', (50, 0.0), (124, 420.0))
    ojo, mira, lente = Vector((4.6, -22.5, -1.5)), Vector((0.1, 0, 0)), 41

w = bpy.data.worlds.new('w')
w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (VOID, VOID, VOID, 1)
sc.world = w

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
cam.data.lens = lente
cam.location = ojo
cam.rotation_euler = (mira - ojo).to_track_quat('-Z', 'Y').to_euler()
sc.collection.objects.link(cam)
sc.camera = cam
if ANIMA:
    # Empieza cerca de la barra y se abre hasta el encuadre del logo fijo.
    for f, o, m in ((1, Vector((8.5, -13.5, -2.6)), Vector((1.7, 0, 0.1))), (140, ojo, mira)):
        cam.location, cam.rotation_euler = o, (m - o).to_track_quat('-Z', 'Y').to_euler()
        cam.keyframe_insert('location', frame=f)
        cam.keyframe_insert('rotation_euler', frame=f)

sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == 'OPTIX'
sc.cycles.device = 'GPU'
sc.cycles.samples = O['muestras']
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 8
sc.render.resolution_x = O['ancho']
sc.render.resolution_y = round(O['ancho'] * 9 / 16)
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.image_settings.file_format = 'PNG'
sc.render.filepath = O['salida']

# Resplandor de la luz en el lente.
ng = bpy.data.node_groups.new('lente', 'CompositorNodeTree')
ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
rl = ng.nodes.new('CompositorNodeRLayers')
gl = ng.nodes.new('CompositorNodeGlare')
fin = ng.nodes.new('NodeGroupOutput')
for k, v in {'Type': 'Bloom', 'Quality': 'High', 'Threshold': 1.0, 'Strength': 0.14, 'Size': 0.5}.items():
    try:
        gl.inputs[k].default_value = v
    except Exception as e:
        print('glare', k, e)
ng.links.new(rl.outputs['Image'], gl.inputs['Image'])
ng.links.new(gl.outputs['Image'], fin.inputs[0])
sc.compositing_node_group = ng

if ANIMA:
    sc.render.fps = 24
    sc.render.use_persistent_data = True
    sc.cycles.use_animated_seed = True
    sc.render.image_settings.color_mode = 'RGB'
    sc.frame_start, sc.frame_end, sc.frame_step = O['desde'], O['hasta'], O['paso']
    bpy.ops.render.render(animation=True)
else:
    bpy.ops.render.render(write_still=True)
print('listo', O['salida'])
