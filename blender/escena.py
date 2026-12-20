"""Tecla Tandem: escena fotorrealista renderizada con Cycles.
Uso: python3 escena.py <salida.png> <ancho> <alto> <muestras> <presion 0..1> <formato desktop|movil>
"""
import sys, math
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix

SAL, W, H, SPP, PRES, FMT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5]), sys.argv[6]
import os
DIR = os.path.dirname(os.path.abspath(__file__)) + '/'

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ───────── utilidades ─────────
def objeto(nombre, verts, caras, suave=True):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([tuple(v) for v in verts], [], caras)
    me.validate()
    ob = bpy.data.objects.new(nombre, me)
    sc.collection.objects.link(ob)
    if suave:
        me.shade_smooth()
    return ob

def ejes_redondeados(h, r, nf, nr):
    """coordenadas 1D: densas en los bordes redondeados"""
    a = [-h + r - r * math.cos(t) for t in np.linspace(0, math.pi / 2, nr + 1)]
    a = [-h + r - r * math.cos(math.pi / 2 - t) for t in np.linspace(0, math.pi / 2, nr + 1)]
    izq = sorted(-h + r * (1 - math.cos(t)) for t in np.linspace(0, math.pi / 2, nr + 1))
    centro = list(np.linspace(-h + r, h - r, nf + 1))[1:-1]
    der = [-x for x in reversed(izq)]
    return izq + centro + der

def caja_redondeada(nombre, hx, hy, hz, r, nf=6, nr=8):
    """caja con bordes y esquinas redondeadas (proyección tipo RoundedBox)"""
    ax = [ejes_redondeados(h, r, nf, nr) for h in (hx, hy, hz)]
    hs = np.array([hx, hy, hz]); lim = hs - r
    verts, caras = [], []
    for eje in range(3):
        for signo in (-1, 1):
            o = [i for i in range(3) if i != eje]
            A, B = ax[o[0]], ax[o[1]]
            base = len(verts)
            for a in A:
                for b in B:
                    p = np.zeros(3); p[eje] = signo * hs[eje]; p[o[0]] = a; p[o[1]] = b
                    q = np.clip(p, -lim, lim); d = p - q; n = np.linalg.norm(d)
                    verts.append(q + d / n * r if n > 1e-9 else p)
            nb = len(B)
            for i in range(len(A) - 1):
                for j in range(nb - 1):
                    v0 = base + i * nb + j
                    f = [v0, v0 + nb, v0 + nb + 1, v0 + 1]
                    # orientar hacia afuera
                    if (signo > 0) == (eje == 1):
                        f.reverse()
                    caras.append(f)
    ob = objeto(nombre, verts, caras)
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data); bm.free()
    ob.data.shade_smooth()
    return ob

def material(nombre, color=(0.8, 0.8, 0.8), rugosidad=0.5, **extra):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = rugosidad
    for k, v in extra.items():
        p.inputs[k].default_value = v
    return m, p

def hex_lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

def relieve_ruido(m, p, escala, fuerza, detalle=4):
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = escala; nz.inputs['Detail'].default_value = detalle
    bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = fuerza; bu.inputs['Distance'].default_value = 0.01
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    nt.links.new(nz.outputs['Fac'], bu.inputs['Height'])
    nt.links.new(bu.outputs['Normal'], p.inputs['Normal'])

def booleana(ob, corte, op='DIFFERENCE'):
    mod = ob.modifiers.new('bool', 'BOOLEAN'); mod.operation = op; mod.object = corte; mod.solver = 'EXACT'
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(corte, do_unlink=True)

# ───────── grupo de la tecla (rotado hacia la cámara) ─────────
grupo = bpy.data.objects.new('grupo', None); sc.collection.objects.link(grupo)
grupo.rotation_euler = (0, 0, -0.5)
def al_grupo(ob):
    ob.parent = grupo
    return ob

# Carcasa: 2.7 x 2.7 x 0.55, pozo para la tecla
HX, HZ = 1.35, 0.55
carcasa = caja_redondeada('carcasa', HX, HX, HZ / 2, 0.17, nf=10, nr=8)
carcasa.location = (0, 0, HZ / 2)
bpy.context.view_layer.update()
carcasa.data.transform(Matrix.Translation((0, 0, HZ / 2))); carcasa.location = (0, 0, 0)
POZO_FONDO = 0.24
pozo = caja_redondeada('pozo', 1.04, 1.04, 0.3, 0.2, nf=6, nr=6)
pozo.location = (0, 0, POZO_FONDO + 0.3)
pozo.data.transform(Matrix.Translation(pozo.location)); pozo.location = (0, 0, 0)
booleana(carcasa, pozo)
# Puerto USB-C en la cara +x
puerto = caja_redondeada('puerto', 0.2, 0.19, 0.062, 0.06, nf=2, nr=6)
puerto.data.transform(Matrix.Translation((HX, 0, 0.24)))
booleana(carcasa, puerto)
# bisel suave en la boca del pozo
mb = carcasa.modifiers.new('bisel', 'BEVEL'); mb.width = 0.025; mb.segments = 4; mb.limit_method = 'ANGLE'; mb.angle_limit = math.radians(50)
mw = carcasa.modifiers.new('wn', 'WEIGHTED_NORMAL'); mw.keep_sharp = True
al_grupo(carcasa)

m_carcasa, p = material('carcasa', hex_lin('#E4DED3'), 0.42)
p.inputs['Subsurface Weight'].default_value = 0.08
p.inputs['Subsurface Radius'].default_value = (0.3, 0.2, 0.1)
p.inputs['Subsurface Scale'].default_value = 0.02
relieve_ruido(m_carcasa, p, 900, 0.06)
carcasa.data.materials.append(m_carcasa)

# Placa del switch (fondo del pozo) y el vástago
placa = caja_redondeada('placa', 1.0, 1.0, 0.02, 0.15, nf=4, nr=4)
placa.data.transform(Matrix.Translation((0, 0, POZO_FONDO + 0.02)))
m_placa, p = material('placa', hex_lin('#2B2724'), 0.7)
placa.data.materials.append(m_placa); al_grupo(placa)
vastago = caja_redondeada('vastago', 0.28, 0.28, 0.2, 0.05, nf=2, nr=3)
vastago.data.transform(Matrix.Translation((0, 0, POZO_FONDO + 0.2)))
vastago.data.materials.append(m_placa); al_grupo(vastago)

# Interior metálico del puerto
fondo_puerto = caja_redondeada('fondo_puerto', 0.02, 0.18, 0.055, 0.05, nf=2, nr=4)
fondo_puerto.data.transform(Matrix.Translation((HX - 0.19, 0, 0.24)))
m_metal, p = material('metal', (0.75, 0.74, 0.72), 0.28, Metallic=1.0)
fondo_puerto.data.materials.append(m_metal); al_grupo(fondo_puerto)

# LED de estado (encendido = conectado)
led = caja_redondeada('led', 0.06, 0.06, 0.012, 0.03, nf=2, nr=4)
led.data.transform(Matrix.Translation((HX - 0.2, -HX + 0.2, HZ + 0.006)))
m_led, p = material('led', hex_lin('#E8552D'), 0.3)
p.inputs['Emission Color'].default_value = (*hex_lin('#FF6A3D'), 1)
p.inputs['Emission Strength'].default_value = 14
led.data.materials.append(m_led); al_grupo(led)

# ───────── tecla ─────────
KH, KW = 1.0, 0.975
tecla = caja_redondeada('tecla', KW, KW, KH / 2, 0.2, nf=16, nr=10)
CUCH = 0.05
for v in tecla.data.vertices:
    x, y, z = v.co
    k = (z + KH / 2) / KH
    ang = 1 - 0.21 * k
    x *= ang; y *= ang
    peso = min(1, max(0, (z - (KH / 2 - 0.19)) / 0.19))
    s = peso * peso * (3 - 2 * peso)
    z -= CUCH * (1 - min(1, (x / 0.78) ** 2)) * s
    v.co = (x, y, z)
REPOSO = 0.50  # base de la tecla sobre la mesa (en reposo)
RECORRIDO = 0.2
zt = REPOSO - RECORRIDO * PRES + KH / 2
tecla.data.transform(Matrix.Translation((0, 0, zt)))
mw = tecla.modifiers.new('wn', 'WEIGHTED_NORMAL')
al_grupo(tecla)

m_tecla, p = material('tecla', hex_lin('#111113'), 0.5)
p.inputs['Sheen Weight'].default_value = 0.12
p.inputs['Specular IOR Level'].default_value = 0.45
nt = m_tecla.node_tree
tc = nt.nodes.new('ShaderNodeTexCoord')
# leyenda proyectada desde arriba (tinta sublimada)
mp = nt.nodes.new('ShaderNodeMapping')
S = 1.1
mp.inputs['Location'].default_value = (0.5, 0.5, 0)
mp.inputs['Scale'].default_value = (1 / S, 1 / S, 1)
mp.inputs['Rotation'].default_value = (0, 0, math.radians(-90))
img = nt.nodes.new('ShaderNodeTexImage'); img.image = bpy.data.images.load(DIR + 'leyenda.png'); img.extension = 'CLIP'
img.interpolation = 'Cubic'
nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], img.inputs['Vector'])
# solo en la cara superior
sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Normal'], sep.inputs['Vector'])
arriba = nt.nodes.new('ShaderNodeMath'); arriba.operation = 'GREATER_THAN'; arriba.inputs[1].default_value = 0.8
nt.links.new(sep.outputs['Z'], arriba.inputs[0])
mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'
nt.links.new(img.outputs['Alpha'], mul.inputs[0]); nt.links.new(arriba.outputs[0], mul.inputs[1])
mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
mix.inputs['A'].default_value = (*hex_lin('#111113'), 1)
nt.links.new(mul.outputs[0], mix.inputs['Factor']); nt.links.new(img.outputs['Color'], mix.inputs['B'])
nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
# textura PBT
nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 700; nz.inputs['Detail'].default_value = 3
bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.12; bu.inputs['Distance'].default_value = 0.01
nt.links.new(tc.outputs['Object'], nz.inputs['Vector']); nt.links.new(nz.outputs['Fac'], bu.inputs['Height'])
nt.links.new(bu.outputs['Normal'], p.inputs['Normal'])
tecla.data.materials.append(m_tecla)

# ───────── ficha USB-C y cable ─────────
PZ = 0.24
casquillo = caja_redondeada('casquillo', 0.16, 0.165, 0.05, 0.048, nf=2, nr=5)
casquillo.data.transform(Matrix.Translation((HX - 0.14, 0, PZ)))
casquillo.data.materials.append(m_metal); al_grupo(casquillo)
cuerpo = caja_redondeada('ficha', 0.17, 0.25, 0.11, 0.08, nf=4, nr=6)
cuerpo.data.transform(Matrix.Translation((HX + 0.185, 0, PZ)))
m_goma, p = material('goma', hex_lin('#1A1A1D'), 0.62)
relieve_ruido(m_goma, p, 500, 0.05)
cuerpo.data.materials.append(m_goma); al_grupo(cuerpo)

def catmull(puntos, n):
    P = [Vector(p) for p in puntos]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(P[-2])
    return out

def tubo(nombre, camino, radios, lados=28):
    pts = camino
    T = [(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized() for i in range(len(pts))]
    N = Vector((0, 0, 1)).cross(T[0]).normalized()
    if N.length < 0.1: N = Vector((0, 1, 0))
    verts, uvs, largo = [], [], 0
    for i, p in enumerate(pts):
        if i:
            largo += (p - pts[i - 1]).length
            # transporte paralelo
            ax = T[i - 1].cross(T[i])
            if ax.length > 1e-8:
                ang = T[i - 1].angle(T[i])
                N = Matrix.Rotation(ang, 3, ax.normalized()) @ N
        B = T[i].cross(N)
        r = radios(i / (len(pts) - 1))
        for j in range(lados + 1):
            a = 2 * math.pi * j / lados
            verts.append(p + (N * math.cos(a) + B * math.sin(a)) * r)
            uvs.append((largo, j / lados))
    caras = []
    for i in range(len(pts) - 1):
        for j in range(lados):
            a = i * (lados + 1) + j
            caras.append([a, a + 1, a + lados + 2, a + lados + 1])
    ob = objeto(nombre, verts, caras)
    uv = ob.data.uv_layers.new(name='UVMap')
    for poly in ob.data.polygons:
        for li in poly.loop_indices:
            uv.data[li].uv = uvs[ob.data.loops[li].vertex_index]
    return ob

# Alivio de tensión (cónico) y cable trenzado apoyado en la mesa
RC = 0.07
alivio_pts = catmull([(HX + 0.355, 0, PZ), (HX + 0.555, 0, PZ - 0.005)], 12)
alivio = tubo('alivio', alivio_pts, lambda t: 0.095 - 0.02 * t)
alivio.data.materials.append(m_goma); al_grupo(alivio)
camino = catmull([
    (HX + 0.515, 0, PZ - 0.004), (HX + 0.85, 0.04, PZ - 0.05), (HX + 1.18, 0.3, RC + 0.02),
    (HX + 1.32, 0.95, RC), (HX + 1.18, 1.9, RC), (HX + 0.85, 3.1, RC),
    (HX + 1.05, 4.7, RC), (HX + 1.9, 6.6, RC), (HX + 3.0, 9.5, RC)], 28)
cable = tubo('cable', camino, lambda t: RC, lados=32)
al_grupo(cable)
m_cable, p = material('cable', hex_lin('#151517'), 0.72)
p.inputs['Sheen Weight'].default_value = 0.4
p.inputs['Sheen Roughness'].default_value = 0.4
nt = m_cable.node_tree
uvn = nt.nodes.new('ShaderNodeUVMap')
sepu = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(uvn.outputs['UV'], sepu.inputs['Vector'])
def mat(op, a=None, b=None, va=None, vb=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    if a is not None: nt.links.new(a, n.inputs[0])
    else: n.inputs[0].default_value = va
    if b is not None: nt.links.new(b, n.inputs[1])
    elif vb is not None: n.inputs[1].default_value = vb
    return n.outputs[0]
x = mat('MULTIPLY', sepu.outputs['X'], vb=2 * math.pi / (RC * 2.2))
y = mat('MULTIPLY', sepu.outputs['Y'], vb=2 * math.pi * 8)
s1 = mat('SINE', mat('ADD', x, y)); s2 = mat('SINE', mat('SUBTRACT', x, y))
alto = mat('MAXIMUM', s1, s2)
bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.5; bu.inputs['Distance'].default_value = 0.004
nt.links.new(alto, bu.inputs['Height']); nt.links.new(bu.outputs['Normal'], p.inputs['Normal'])
cable.data.materials.append(m_cable)

# ───────── mesa de roble ─────────
L = 40
mesa = objeto('mesa', [(-L, -L, 0), (L, -L, 0), (L, L, 0), (-L, L, 0)], [[0, 1, 2, 3]], suave=False)
uv = mesa.data.uv_layers.new(name='UVMap')
for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
    uv.data[i].uv = c
mesa.rotation_euler = (0, 0, 0.42)
m_mesa, p = material('mesa', rugosidad=0.5)
p.inputs['Coat Weight'].default_value = 0.18
p.inputs['Coat Roughness'].default_value = 0.3
nt = m_mesa.node_tree
uvn = nt.nodes.new('ShaderNodeUVMap')
mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (L * 2 / 6.4, L * 2 / 6.4, 1)
nt.links.new(uvn.outputs['UV'], mp.inputs['Vector'])
ic = nt.nodes.new('ShaderNodeTexImage'); ic.image = bpy.data.images.load(DIR + 'madera-color.webp'); ic.extension = 'MIRROR'
ir = nt.nodes.new('ShaderNodeTexImage'); ir.image = bpy.data.images.load(DIR + 'madera-relieve.webp'); ir.extension = 'MIRROR'
ir.image.colorspace_settings.name = 'Non-Color'
for n in (ic, ir): nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
nt.links.new(ic.outputs['Color'], p.inputs['Base Color'])
bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.25; bu.inputs['Distance'].default_value = 0.02
nt.links.new(ir.outputs['Color'], bu.inputs['Height']); nt.links.new(bu.outputs['Normal'], p.inputs['Normal'])
# un poco más de rugosidad en las vetas
rr = nt.nodes.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = 0.42; rr.inputs['To Max'].default_value = 0.62
nt.links.new(ir.outputs['Color'], rr.inputs['Value']); nt.links.new(rr.outputs['Result'], p.inputs['Roughness'])
mesa.data.materials.append(m_mesa)

# ───────── luz: sol a través de una ventana con persiana ─────────
dir_sol = Vector((-7, -3, 9.96)).normalized()  # hacia la luz
sol = bpy.data.lights.new('sol', 'SUN'); sol.energy = 3.0; sol.angle = math.radians(1.0)
sol.color = (1.0, 0.93, 0.84)
so = bpy.data.objects.new('sol', sol); sc.collection.objects.link(so)
so.rotation_euler = (-dir_sol).to_track_quat('-Z', 'Y').to_euler()

# pared con ventana, perpendicular al sol, a 9 unidades
u = dir_sol.cross(Vector((0, 0, 1))).normalized()   # horizontal
v = u.cross(dir_sol).normalized()                   # "arriba" de la ventana
centro_mancha = Vector((0.6, 0.2, 0))
centro = centro_mancha + dir_sol * 6
def rect(u0, u1, v0, v1, grosor=0.04):
    c = [centro + u * a + v * b for a, b in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
    return c
pared_v, pared_c = [], []
def agregar(c):
    b = len(pared_v); pared_v.extend(c); pared_c.append([b, b + 1, b + 2, b + 3])
VU, VV = 2.6, 2.4   # medio ancho / medio alto del hueco
G = 40
agregar(rect(-G, -VU, -G, G)); agregar(rect(VU, G, -G, G))
agregar(rect(-VU, VU, VV, G)); agregar(rect(-VU, VU, -G, -VV))
# parante central
agregar(rect(-0.06, 0.06, -VV, VV))
# lamas de la persiana
paso, lama = 0.3, 0.13
b = -VV
while b < VV:
    agregar(rect(-VU, VU, b, min(b + lama, VV)))
    b += paso
pared = objeto('pared', pared_v, pared_c, suave=False)
for k in ('visible_camera', 'visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_volume_scatter'):
    setattr(pared, k, False)

# luz de relleno suave desde el lado de la cámara
rel = bpy.data.lights.new('relleno', 'AREA'); rel.energy = 60; rel.size = 6; rel.color = (1, 0.97, 0.93)
ro = bpy.data.objects.new('relleno', rel); sc.collection.objects.link(ro)
ro.location = (6, -5, 6); ro.rotation_euler = (-(Vector((6, -5, 6))).normalized()).to_track_quat('-Z', 'Y').to_euler()
ro.visible_camera = False

# mundo: HDRI interior
w = bpy.data.worlds.new('mundo'); sc.world = w; w.use_nodes = True
wn = w.node_tree
env = wn.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(DIR + 'interior.exr')
bg = wn.nodes['Background']; bg.inputs['Strength'].default_value = 0.55
wn.links.new(env.outputs['Color'], bg.inputs['Color'])

# ───────── cámara ─────────
cam = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 24
objetivo = Vector((0, 0, 0.62))
if FMT == 'movil':
    pos = Vector((4.6, -7.3, 6.76)) * 1.72 + Vector((0, 0, 0.62))
    cam.angle_y = math.radians(34)
    cam.shift_y = 0.02
else:
    pos = Vector((4.6, -7.3, 6.76))
    cam.angle_y = math.radians(25)
    cam.shift_y = 0.02
co.location = pos
co.rotation_euler = (objetivo - pos).to_track_quat('-Z', 'Y').to_euler()
cam.dof.use_dof = True
cam.dof.focus_distance = (pos - Vector((0, 0, 1.0))).length
cam.dof.aperture_fstop = 3.2
cam.clip_start = 0.5; cam.clip_end = 80

# ───────── render ─────────
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = SPP
sc.cycles.use_adaptive_sampling = True
sc.cycles.adaptive_threshold = 0.02
sc.cycles.use_denoising = True
sc.cycles.denoiser = 'OPENIMAGEDENOISE'
sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 3
sc.cycles.blur_glossy = 0.5
sc.render.resolution_x = W; sc.render.resolution_y = H; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'Khronos PBR Neutral'
sc.view_settings.exposure = 0.0
sc.render.image_settings.file_format = 'PNG'
sc.render.filepath = SAL
if len(sys.argv) > 7:
    x0, x1, y0, y1 = map(float, sys.argv[7:11])  # fracciones, y desde arriba
    sc.render.use_border = True; sc.render.use_crop_to_border = True
    sc.render.border_min_x, sc.render.border_max_x = x0, x1
    sc.render.border_min_y, sc.render.border_max_y = 1 - y1, 1 - y0
bpy.ops.render.render(write_still=True)
print('OK', SAL)
