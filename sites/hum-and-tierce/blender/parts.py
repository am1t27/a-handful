"""Headstock, clapper and frame truss for Hum & Tierce.
node tools/lock.mjs .venv-blender/bin/python sites/hum-and-tierce/blender/parts.py
Units: the headstock is built for a bell of lip radius 1, crown at z = 0. Occlusion is baked to vertex colour."""
import bpy, bmesh, math, os, random
from mathutils import Vector, noise, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'public', 'models')
os.makedirs(OUT, exist_ok=True)
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def mat(name, col, rough, metal):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m
OAK = mat('oak', (.36, .39, .36), .82, 0); IRON = mat('iron', (.055, .07, .066), .5, .85)

def link(name, bm, m, smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = smooth
    return o

def solid(name, outline, depth, m, bevel=.02, cuts=5, fine=.085):
    """Extrude an x,z outline along y, bevel it, and split it up enough to carry grain and occlusion."""
    bm = bmesh.new(); vs = [bm.verts.new((x, -depth / 2, z)) for x, z in outline]
    f = bm.faces.new(vs); r = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, depth, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .6], offset=bevel, segments=2, profile=.6, affect='EDGES')
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    for _ in range(cuts):
        long = [e for e in bm.edges if e.calc_length() > fine]
        if not long: break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    return link(name, bm, m)

def weather(o, amp=.012, along='x'):
    """Grain and splits along the length of the timber."""
    s = Vector((1.1, 12, 12)) if along == 'x' else Vector((12, 12, 1.1))
    for v in o.data.vertices:
        p = v.co * 1
        n = noise.noise(Vector((p.x * s.x, p.y * s.y, p.z * s.z))) * .6 + noise.noise(Vector((p.x * s.x * 2.3, p.y * s.y * 2.6, p.z * s.z * 2.6))) * .4
        split = max(0, noise.noise(Vector((p.x * s.x * .5 + 9, p.y * s.y * .55, p.z * s.z * .55))) - .42) * 3
        v.co -= v.normal * (n * amp * .5 + split * amp * 1.6)

def hammer(o, amp=.006, f=9):
    for v in o.data.vertices: v.co += v.normal * noise.noise(v.co * f) * amp

def box(name, size, at, m, bevel=.012, cuts=3, rot=None):
    x, y, z = size
    o = solid(name, [(-x/2, -z/2), (x/2, -z/2), (x/2, z/2), (-x/2, z/2)], y, m, bevel, cuts)
    if rot: o.data.transform(Matrix.Rotation(rot[1], 4, rot[0]))
    o.data.transform(Matrix.Translation(at)); return o

def cyl(name, r, h, at, m, axis='Z', seg=20, bevel=.01):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, radius1=r, radius2=r, depth=h, segments=seg)
    if bevel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > 1], offset=bevel, segments=2, affect='EDGES')
    if axis == 'X': bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
    if axis == 'Y': bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
    bmesh.ops.translate(bm, verts=bm.verts, vec=at); return link(name, bm, m)

def group(name, objs):
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); j = bpy.context.object; j.name = name; j.data.name = name
    return j

# ---- headstock --------------------------------------------------------------------------------------
top = [(-1.12 + 2.24 * i / 24, .17 + .33 * math.sin(math.pi * i / 24) ** .7) for i in range(25)]
outline = [(-1.12, 0), (-.62, 0), (-.56, .035), (.56, .035), (.62, 0), (1.12, 0)] + list(reversed(top))
stock = solid('stock', outline, .36, OAK, .025, 6); weather(stock, .014)
parts = [stock, cyl('plate', .4, .05, (0, 0, .012), IRON, seg=48)]
def arch(x): return .17 + .33 * max(0, math.sin(math.pi * (x + 1.12) / 2.24)) ** .7
for x in (-.36, .36):
    z = arch(x)
    parts += [box('strapF', (.095, .022, z + .05), (x, -.196, z / 2 - .005), IRON, .006), box('strapB', (.095, .022, z + .05), (x, .196, z / 2 - .005), IRON, .006),
              box('strapT', (.095, .42, .024), (x, 0, z + .012), IRON, .006, 3, ('Y', .13 if x < 0 else -.13))]
    for y in (-.215, .215):
        for zz in (.08, z - .07): parts.append(cyl('bolt', .024, .03, (x, y, zz), IRON, 'Y', 6, .004))
    parts += [cyl('rod', .02, .12, (x, -.11, z + .06), IRON), cyl('nut', .043, .035, (x, -.11, z + .045), IRON, seg=6, bevel=.005), cyl('rod', .02, .12, (x, .11, z + .06), IRON), cyl('nut', .043, .035, (x, .11, z + .045), IRON, seg=6, bevel=.005)]
for s in (-1, 1):
    parts += [cyl('gudgeon', .052, .26, (s * 1.2, 0, .085), IRON, 'X'), box('band', (.07, .385, .20), (s * 1.0, 0, .1), IRON, .01), cyl('collar', .085, .035, (s * 1.13, 0, .085), IRON, 'X')]
headstock = group('headstock', parts)

# ---- clapper: ball of radius 1 at the origin, flight below ----------------------------------------------
prof = [(0, -3.25), (.4, -3.22), (.52, -3.05), (.5, -2.7), (.34, -1.8), (.29, -1.2)]
prof += [(max(.29, math.cos(a)) * (1 + .03 * math.sin(3 * a)), math.sin(a) * 1.06) for a in [-math.pi/2 + math.pi * i / 22 for i in range(3, 21)]]
prof += [(.27, 1.1), (.24, 1.45), (.2, 2.2)]
bm = bmesh.new(); rows = []
for r, z in prof: rows.append([bm.verts.new((r * math.cos(t), r * math.sin(t), z)) for t in [2 * math.pi * k / 40 for k in range(40)]] if r > 0 else [bm.verts.new((0, 0, z))])
for a, b in zip(rows, rows[1:]):
    for k in range(40):
        q = (k + 1) % 40
        bm.faces.new([a[0], b[q], b[k]] if len(a) == 1 else [a[k], a[q], b[q], b[k]])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
clapper = link('clapper', bm, IRON); hammer(clapper, .035, 2.6)

# ---- frame truss: one pit wall, in the y,z plane, 3.2 deep and 3.1 tall, top bearing at z = 0 ------------
def timber(name, a, b, w=.2, d=.2):
    a, b = Vector(a), Vector(b); L = (b - a).length
    o = solid(name, [(-L/2, -w/2), (L/2, -w/2), (L/2, w/2), (-L/2, w/2)], d, OAK, .016, 6, .26); weather(o, .012)
    q = (b - a).to_track_quat('X', 'Z'); o.data.transform(q.to_matrix().to_4x4()); o.data.transform(Matrix.Translation((a + b) / 2)); return o
t = [timber('head', (0, -1.62, -.12), (0, 1.62, -.12), .24, .24), timber('sill', (0, -1.75, -2.6), (0, 1.75, -2.6), .24, .24),
     timber('postF', (0, -1.42, -.22), (0, -1.42, -2.5), .22, .2), timber('postB', (0, 1.42, -.22), (0, 1.42, -2.5), .22, .2),
     timber('brace1', (0, -.1, -.24), (0, -1.36, -2.3), .17, .15), timber('brace2', (0, .1, -.24), (0, 1.36, -2.3), .17, .15),
     box('bearing', (.26, .34, .1), (0, 0, .045), IRON, .012)]
for y in (-1.42, 1.42):
    for z in (-.34, -2.4): t.append(cyl('peg', .026, .25, (0, y, z), OAK, 'X', 10, .004))
truss = group('truss', t)
beam = timber('beam', (-.5, 0, 0), (.5, 0, 0), .2, .2); beam.name = 'beam'

# ---- bake occlusion into vertex colour -------------------------------------------------------------------
sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.device = 'CPU'
sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = .7
sc.render.bake.target = 'VERTEX_COLORS'
objs = [headstock, clapper, truss, beam]
for o in objs:
    o.data.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); o.data.color_attributes.active_color = o.data.color_attributes['Col']
    for q in objs: q.hide_render = q is not o; q.select_set(q is o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO')
    # Fold grain into the same channel: the noise that cut the timber also stains it.
    ca = o.data.color_attributes['Col'].data
    for poly in o.data.polygons:
        oak = o.data.materials[poly.material_index].name == 'oak'
        for li in poly.loop_indices:
            p = o.data.vertices[o.data.loops[li].vertex_index].co; c = ca[li].color_srgb[0]
            k = 1
            if oak:
                g = noise.noise(Vector((p.x * 1.3, p.y * 17, p.z * 17))) if o is not truss else noise.noise(Vector((p.x * 15, p.y * 15, p.z * 1.1))); k = .84 + .28 * g
            v = max(0, min(1, c * k)); ca[li].color_srgb = (v, v, v, 1)
    print(o.name, len(o.data.vertices), 'verts')
for q in objs: q.hide_render = False; q.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'parts.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'parts.glb'), export_format='GLB', use_selection=True, export_vertex_color='ACTIVE', export_yup=True, export_apply=True, export_texcoords=False)
print('ok', os.path.getsize(os.path.join(OUT, 'parts.glb')) // 1024, 'KB')
