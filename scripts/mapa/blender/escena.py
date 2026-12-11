"""
Render del mapa del mundo de la portada, en Blender (Cycles).

Arma el relieve real (tierra) con la imagen satelital en escala de grises como
albedo, el mar casi negro con el fondo marino apenas insinuado, y una luz rasante.
Devuelve un PNG con fondo transparente (el borde se apaga hacia el negro) y un
JSON con la camara, para poner los pines encima en la web.

Datos: node scripts/mapa/blender/preparar.mjs  (quedan en .cache/mapa/)

Uso:
  blender -b -P scripts/mapa/blender/escena.py -- --ancho 1920 --muestras 64 --salida .cache/mapa/prueba.png
"""
import bpy
import json
import math
import os
import sys
import numpy as np
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
CACHE = os.path.join(ROOT, '.cache', 'mapa')


def args():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    o = {
        'ancho': 3840,
        'alto': None,
        'muestras': 256,
        'salida': os.path.join(CACHE, 'mundo.png'),
        'exagera': 28.0,      # exageracion vertical del relieve
        'sol_alt': 14.0,      # altura del sol en grados (rasante)
        'sol_az': 300.0,      # azimut: de donde viene la luz (0 = norte, 270 = oeste)
        'malla': 3600,        # vertices a lo ancho
        'ancho_vista': 400.0, # grados visibles a lo ancho (el mundo son 360: queda margen)
        'centro_lat': 21.7,  # latitud en el centro de la imagen
        'lon0': -169.0,      # meridiano del borde: el estrecho de Bering (no corta tierra)
        'blend': '',
        'mar': 0.45,          # cuanto se ve la plataforma continental (0-1)
        'sol_energia': 6.0,
        'luces': 0.0,         # luces de las ciudades de noche (NASA Black Marble); 0 = sin luces
        'fondo': 0.0,         # relieve del fondo marino (0 = no se ve, 1 = tenue)
    }
    for i in range(0, len(a), 2):
        k = a[i].lstrip('-').replace('-', '_')
        v = a[i + 1]
        o[k] = v if k in ('salida', 'blend') else float(v)
    o['ancho'] = int(o['ancho'])
    o['alto'] = int(o['alto']) if o['alto'] else round(o['ancho'] * 9 / 16)
    o['malla'] = int(o['malla'])
    o['muestras'] = int(o['muestras'])
    return o


O = args()
M_GRADO = 111000.0
LAT_SUR = -62.0  # sin Antartida, como en la web


def miller(lat):
    """Proyeccion Miller (en grados): el mapamundi de siempre. A diferencia de
    lon/lat directo, no achata Europa ni Alaska."""
    return np.degrees(1.25 * np.log(np.tan(np.pi / 4 + 0.4 * np.radians(lat))))


# ---------------------------------------------------------------- datos
meta = json.load(open(os.path.join(CACHE, 'elevacion.json')))
GW, GH = meta['ancho'], meta['alto']
LAT0, LAT1 = meta['lat0'], meta['lat1']
dem = np.fromfile(os.path.join(CACHE, 'elevacion.f32'), dtype=np.float32).reshape(GH, GW)

# ---------------------------------------------------------------- escena limpia
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------------------------------------------------------------- malla del relieve
NX = O['malla']
NY = round(NX * (LAT1 - LAT0) / 360)
# Altura por vertice: promedio de la celda (sin escalones ni ruido).
fy, fx = GH / NY, GW / NX
ys = (np.arange(NY) * fy).astype(int)
corre = (O['lon0'] + 180) / 360 * GW
xs = (np.arange(NX) * fx + corre).astype(int)
paso = max(1, int(fx))
acc = np.zeros((NY, NX), np.float32)
for dy in range(paso):
    for dx in range(paso):
        acc += dem[np.clip(ys + dy, 0, GH - 1)][:, (xs + dx) % GW]
h = acc / (paso * paso)
h = h[::-1]  # fila 0 = sur
lon = np.linspace(O['lon0'], O['lon0'] + 360, NX, dtype=np.float32)
lat = np.linspace(LAT0, LAT1, NY, dtype=np.float32)
LON, LAT = np.meshgrid(lon, lat)
Z = np.maximum(h, 0) * O['exagera'] / M_GRADO
Z[LAT < LAT_SUR] = 0

co = np.stack([LON, miller(LAT), Z], axis=-1).reshape(-1, 3)
ii = np.arange(NX * NY).reshape(NY, NX)
a = ii[:-1, :-1].ravel()
quads = np.stack([a, a + 1, a + 1 + NX, a + NX], axis=-1)

me = bpy.data.meshes.new('relieve')
me.vertices.add(len(co))
me.vertices.foreach_set('co', co.ravel())
me.loops.add(quads.size)
me.loops.foreach_set('vertex_index', quads.ravel().astype(np.int32))
me.polygons.add(len(quads))
me.polygons.foreach_set('loop_start', np.arange(0, quads.size, 4, dtype=np.int32))
me.polygons.foreach_set('use_smooth', np.ones(len(quads), dtype=bool))
me.update(calc_edges=True)
me.validate()
terreno = bpy.data.objects.new('relieve', me)
sc.collection.objects.link(terreno)
del co, quads, acc

# ---------------------------------------------------------------- texturas
img_dem = bpy.data.images.new('dem', GW, GH, alpha=False, float_buffer=True)
img_dem.colorspace_settings.name = 'Non-Color'
px = np.zeros((GH, GW, 4), np.float32)
px[..., 0] = dem[::-1]
px[..., 3] = 1
img_dem.pixels.foreach_set(px.ravel())
img_dem.pack()
del px

img_alb = bpy.data.images.load(os.path.join(CACHE, 'albedo.jpg'))
img_luz = bpy.data.images.load(os.path.join(CACHE, 'luces-8k.jpg')) if O['luces'] > 0 else None

# ---------------------------------------------------------------- material
mat = bpy.data.materials.new('tierra')
mat.use_nodes = True
nt = mat.node_tree
N = nt.nodes
L = nt.links
N.clear()


def nodo(tipo, **kw):
    n = N.new(tipo)
    for k, v in kw.items():
        setattr(n, k, v)
    return n


def math_(op, a=None, b=None, clamp=False):
    n = nodo('ShaderNodeMath', operation=op, use_clamp=clamp)
    for i, v in enumerate((a, b)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            n.inputs[i].default_value = v
        else:
            L.new(v, n.inputs[i])
    return n.outputs[0]


def rango(v, a0, a1, b0=0.0, b1=1.0, suave=True):
    n = nodo('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP' if suave else 'LINEAR', clamp=True)
    L.new(v, n.inputs['Value'])
    n.inputs['From Min'].default_value = a0
    n.inputs['From Max'].default_value = a1
    n.inputs['To Min'].default_value = b0
    n.inputs['To Max'].default_value = b1
    return n.outputs['Result']


tc = nodo('ShaderNodeTexCoord')
sep = nodo('ShaderNodeSeparateXYZ')
L.new(tc.outputs['Object'], sep.inputs[0])
LONs = sep.outputs['X']
# La malla esta en Miller: la latitud real sale de invertir la proyeccion.
#   lat = 1.25 * atan(sinh(0.8 * y))   (en radianes)
LATs = math_('MULTIPLY', math_('ARCTANGENT', math_('SINH', math_('MULTIPLY', sep.outputs['Y'], 0.8 * math.pi / 180))), 1.25 * 180 / math.pi)

# UV del DEM y del albedo (este cubre -90..90).
u = math_('MULTIPLY_ADD', LONs, 1 / 360)
u.node.inputs[2].default_value = 0.5
v_dem = math_('MULTIPLY_ADD', LATs, 1 / (LAT1 - LAT0))
v_dem.node.inputs[2].default_value = -LAT0 / (LAT1 - LAT0)
v_alb = math_('MULTIPLY_ADD', LATs, 1 / 180)
v_alb.node.inputs[2].default_value = 0.5


def uv(vv):
    c = nodo('ShaderNodeCombineXYZ')
    L.new(u, c.inputs[0])
    L.new(vv, c.inputs[1])
    return c.outputs[0]


# REPEAT: el mapa va de lon0 a lon0 + 360, asi que pasa de 180 y da la vuelta.
t_dem = nodo('ShaderNodeTexImage', image=img_dem, interpolation='Cubic', extension='REPEAT')
L.new(uv(v_dem), t_dem.inputs['Vector'])
t_alb = nodo('ShaderNodeTexImage', image=img_alb, interpolation='Cubic', extension='REPEAT')
L.new(uv(v_alb), t_alb.inputs['Vector'])
H = t_dem.outputs['Color']
Hm = nodo('ShaderNodeSeparateColor')
L.new(H, Hm.inputs[0])
Hm = Hm.outputs[0]  # metros

# Tierra: la costa sale del DEM a resolucion completa; sin Antartida.
tierra = math_('MULTIPLY', rango(Hm, -2, 12), rango(LATs, LAT_SUR - 1, LAT_SUR + 1))

# Albedo de tierra: luminancia del satelite, con contraste.
bw = nodo('ShaderNodeRGBToBW')
L.new(t_alb.outputs['Color'], bw.inputs[0])
alb = math_('POWER', bw.outputs[0], 0.62)
alb = math_('MULTIPLY', alb, 1.4, clamp=True)
alb = math_('MAXIMUM', alb, 0.075)

# Mar: es el negro de la pagina (transparente); solo la plataforma continental
# se insinua junto a la costa.
prof = math_('MULTIPLY', Hm, -1)
mar = 0.03
plataforma = rango(prof, 0, 1800, O['mar'], 0.0)
# En el Artico la plataforma es enorme: dibujaria una franja recta arriba.
plataforma = math_('MULTIPLY', plataforma, rango(LATs, 76, 66))

color = nodo('ShaderNodeMix', data_type='FLOAT', clamp_factor=True)
L.new(tierra, color.inputs['Factor'])
# El fondo oscurece con la profundidad: las dorsales y fosas apenas se leen.
L.new(rango(prof, 0, 5500, mar, mar * 0.35), color.inputs['A'])
L.new(alb, color.inputs['B'])

# Detalle fino del relieve: bump desde el DEM completo (la malla da lo grande).
# Bajo el mar el relieve tambien da sombra (mas suave), si se ve el fondo.
alt = math_('ADD',
            math_('MULTIPLY', math_('MAXIMUM', Hm, 0), O['exagera'] / M_GRADO),
            math_('MULTIPLY', math_('MINIMUM', Hm, 0), O['exagera'] * 0.5 / M_GRADO))
bump = nodo('ShaderNodeBump')
bump.inputs['Strength'].default_value = 1.0
bump.inputs['Distance'].default_value = 1.0
L.new(alt, bump.inputs['Height'])

bsdf = nodo('ShaderNodeBsdfPrincipled')
if img_luz:
    # Luces de noche: emision blanca solo en tierra. La imagen viene en sRGB;
    # se lleva a lineal y se le sube el contraste para que solo brillen las ciudades.
    t_luz = nodo('ShaderNodeTexImage', image=img_luz, interpolation='Cubic', extension='REPEAT')
    L.new(uv(v_alb), t_luz.inputs['Vector'])
    lz = nodo('ShaderNodeRGBToBW')
    L.new(t_luz.outputs['Color'], lz.inputs[0])
    lz = math_('POWER', lz.outputs[0], 1.6)
    lz = math_('MULTIPLY', lz, tierra)
    L.new(lz, bsdf.inputs['Emission Strength'])
    bsdf.inputs['Emission Color'].default_value = (1.0, 1.0, 1.0, 1.0)
    # La fuerza se aplica con un nodo aparte para poder escalarla.
    f = math_('MULTIPLY', lz, O['luces'])
    L.new(f, bsdf.inputs['Emission Strength'])
L.new(color.outputs[0], bsdf.inputs['Base Color'])
L.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
# El mar brilla apenas; la tierra es mate.
rough = rango(tierra, 0, 1, 0.6, 0.95, suave=False)
L.new(rough, bsdf.inputs['Roughness'])
spec = rango(tierra, 0, 1, 0.12, 0.15, suave=False)
L.new(spec, bsdf.inputs['Specular IOR Level'])

# Borde: sin lineas rectas. Una vineta redondeada (superelipse) apaga el mundo
# hacia el negro de la pagina; los cortes de la malla quedan en el mar.
CX = O['lon0'] + 180
CY = float(miller(O['centro_lat']))
dx = math_('POWER', math_('ABSOLUTE', math_('MULTIPLY', math_('SUBTRACT', LONs, CX), 1 / 198)), 4)
dy = math_('POWER', math_('ABSOLUTE', math_('MULTIPLY', math_('SUBTRACT', sep.outputs['Y'], CY), 1 / 112)), 4)
vineta = rango(math_('ADD', dx, dy), 0.42, 1.0, 1.0, 0.0)
# El fondo marino se apaga desde el centro (elipse ancha), sin dibujar un marco.
ex = math_('POWER', math_('MULTIPLY', math_('SUBTRACT', LONs, CX), 1 / 175), 2)
ey = math_('POWER', math_('MULTIPLY', math_('SUBTRACT', sep.outputs['Y'], CY), 1 / 100), 2)
fondo = rango(math_('ADD', ex, ey), 0.15, 0.95, O['fondo'], 0.0)
borde = math_(
    'MULTIPLY',
    math_('MULTIPLY', vineta, math_('MULTIPLY', rango(LONs, O['lon0'], O['lon0'] + 3), rango(LONs, O['lon0'] + 360, O['lon0'] + 357))),
    math_('MULTIPLY', rango(LATs, LAT_SUR - 4, LAT_SUR + 6), rango(LATs, 84.9, 83.9)),
)
hold = nodo('ShaderNodeHoldout')
mix = nodo('ShaderNodeMixShader')
opaco = math_('ADD', tierra, math_('MULTIPLY', math_('SUBTRACT', 1.0, tierra), math_('MAXIMUM', plataforma, fondo)))
L.new(math_('MULTIPLY', borde, opaco), mix.inputs['Fac'])
L.new(hold.outputs[0], mix.inputs[1])
L.new(bsdf.outputs[0], mix.inputs[2])
out = nodo('ShaderNodeOutputMaterial')
L.new(mix.outputs[0], out.inputs['Surface'])
terreno.data.materials.append(mat)

# ---------------------------------------------------------------- luz
sol = bpy.data.lights.new('sol', 'SUN')
sol.energy = O['sol_energia']
sol.angle = math.radians(1.2)
so = bpy.data.objects.new('sol', sol)
sc.collection.objects.link(so)
alt_r, az_r = math.radians(O['sol_alt']), math.radians(O['sol_az'])
hacia_sol = Vector((math.sin(az_r) * math.cos(alt_r), math.cos(az_r) * math.cos(alt_r), math.sin(alt_r)))
so.rotation_euler = (-hacia_sol).to_track_quat('-Z', 'Y').to_euler()

w = bpy.data.worlds.new('cielo')
w.use_nodes = True
bg = w.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (1, 1, 1, 1)
bg.inputs['Strength'].default_value = 0.035
sc.world = w

# ---------------------------------------------------------------- camara
# Cenital y ortografica: el mapa se ve plano, sin la deformacion de una camara
# inclinada (el norte se achataba, como con ojo de pez). El relieve lo da la luz.
cam_d = bpy.data.cameras.new('cam')
cam_d.type = 'ORTHO'
cam_d.sensor_fit = 'HORIZONTAL'
cam_d.ortho_scale = O['ancho_vista']
cam_d.clip_start = 1
cam_d.clip_end = 200
cam = bpy.data.objects.new('cam', cam_d)
sc.collection.objects.link(cam)
cam.location = (O['lon0'] + 180, float(miller(O['centro_lat'])), 100)
cam.rotation_euler = (0, 0, 0)  # mira hacia abajo, con el norte arriba
sc.camera = cam

# ---------------------------------------------------------------- render
sc.render.engine = 'CYCLES'
cy = sc.cycles
prefs = bpy.context.preferences.addons['cycles'].preferences
for tipo in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = tipo
        prefs.get_devices()
        gpus = [d for d in prefs.devices if d.type == tipo]
        if gpus:
            for d in prefs.devices:
                d.use = d.type == tipo
            cy.device = 'GPU'
            print('Cycles en', tipo, [d.name for d in gpus])
            break
    except Exception as e:
        print('sin', tipo, e)
cy.samples = O['muestras']
cy.use_denoising = True
cy.max_bounces = 4
sc.render.film_transparent = True
sc.render.resolution_x = O['ancho']
sc.render.resolution_y = O['alto']
sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'None'
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.render.image_settings.color_depth = '16'
sc.render.filepath = O['salida']

if O['blend']:
    bpy.ops.wm.save_as_mainfile(filepath=O['blend'])

bpy.ops.render.render(write_still=True)

# ---------------------------------------------------------------- camara para la web
dg = bpy.context.evaluated_depsgraph_get()
P = cam.calc_matrix_camera(dg, x=O['ancho'], y=O['alto']) @ cam.matrix_world.inverted()
json.dump(
    {
        'ancho': O['ancho'],
        'alto': O['alto'],
        'exagera': O['exagera'],
        # (lon, lat, z, 1) -> clip; z = metros * exagera / 111000
        'matriz': [list(r) for r in P],
        'proyeccion': 'miller',  # y = miller(lat) antes de aplicar la matriz
        'lon0': O['lon0'],  # lon < lon0 -> lon + 360
    },
    open(os.path.splitext(O['salida'])[0] + '.json', 'w'),
    indent=1,
)
print('listo', O['salida'])
