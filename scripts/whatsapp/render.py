"""Logo de WhatsApp en 3D y en blanco y negro, con fondo transparente: burbuja
llena, borde y telefono en relieve, como el original.

blender -b --factory-startup -P scripts/whatsapp/render.py -- salida.png
"""
import json
import math
import os
import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
salida = os.path.abspath(args[0])

bpy.ops.wm.read_factory_settings(use_empty=True)
esc = bpy.context.scene
# Contornos ya redondeados: 24 unidades del logo = 2.4, centrados.
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "contorno.json")) as f:
    FORMAS = json.load(f)

grupo = bpy.data.objects.new("logo", None)
esc.collection.objects.link(grupo)
grupo.rotation_euler = (math.radians(-9), math.radians(15), 0)


def material(nombre, color, rugosidad, metal=0.0, barniz=0.0):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*[color] * 3, 1)
    b.inputs["Roughness"].default_value = rugosidad
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = barniz
    b.inputs["Coat Roughness"].default_value = 0.05
    return m


def pieza(nombre, z, grosor, bisel, mat):
    c = bpy.data.curves.new(nombre, "CURVE")
    c.dimensions = "2D"
    c.fill_mode = "BOTH"
    for pts in FORMAS[nombre]:
        s = c.splines.new("POLY")
        s.points.add(len(pts) - 1)
        for p, (x, y) in zip(s.points, pts):
            p.co = (x, y, 0, 1)
        s.use_cyclic_u = True
        s.use_smooth = True
    c.extrude = grosor
    c.bevel_depth = bisel
    c.bevel_resolution = 8
    c.materials.append(mat)
    o = bpy.data.objects.new(nombre, c)
    o.location.z = z
    o.parent = grupo
    esc.collection.objects.link(o)


blanco = material("blanco", 0.74, 0.3, barniz=0.4)
pieza("cuerpo", -0.12, 0.10, 0.07, material("grafito", 0.07, 0.2, metal=0.75, barniz=1.0))
pieza("anillo", 0.10, 0.06, 0.042, blanco)
pieza("telefono", 0.15, 0.07, 0.042, blanco)


def luz(pos, energia, ancho, alto):
    d = bpy.data.lights.new("luz", "AREA")
    d.shape = "RECTANGLE"
    d.energy, d.size, d.size_y = energia, ancho, alto
    o = bpy.data.objects.new("luz", d)
    o.location = pos
    o.rotation_euler = (-Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    esc.collection.objects.link(o)


luz((-3, 4, 5), 360, 2.5, 2.5)     # principal, arriba a la izquierda
luz((4.5, -1, 3), 150, 1, 4)       # franja derecha
luz((1, -5, 2), 130, 4, 1)         # borde de abajo
luz((-1.0, 5.5, 2.2), 170, 4.5, 1.6)  # brillo del borde de arriba
w = bpy.data.worlds.new("w")
esc.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.16, 0.16, 0.16, 1)

cam = bpy.data.cameras.new("cam")
cam.lens = 85
co = bpy.data.objects.new("cam", cam)
co.location = (0, 0, 8.4)
esc.collection.objects.link(co)
esc.camera = co

r = esc.render
r.engine = "CYCLES"
esc.cycles.samples = 160
esc.cycles.use_denoising = True
r.film_transparent = True
r.resolution_x = r.resolution_y = 512
esc.view_settings.view_transform = "Standard"
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGBA"
r.filepath = salida
bpy.ops.render.render(write_still=True)
