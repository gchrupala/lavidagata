"""A sitting tabby cat built and rendered in Blender, entirely from code.

Geometry: signed-distance model -> marching cubes -> mesh (+ ear shells,
eyeballs, nose pad, whiskers). Fur: a geometry-nodes hair system driven by
per-vertex attributes (direction, length, density, tabby colour) computed
here in numpy. Rendered with Cycles.

Usage: python3 cat3d.py MODE OUT.png
  MODE = clay | preview | final
"""
import math
import os
import sys
import time

import numpy as np
from scipy import ndimage as ndi
from skimage import measure

MODE = sys.argv[1] if len(sys.argv) > 1 else "clay"
OUT = sys.argv[2] if len(sys.argv) > 2 else f"/tmp/cat_{MODE}.png"
T0 = time.time()


def log(m):
    print(f"[{time.time() - T0:6.1f}s] {m}", flush=True)


# ---------------------------------------------------------------------------
# SDF helpers (arrays of shape (N,3) or broadcastable)
# ---------------------------------------------------------------------------
def ell(p, c, r):
    d = p - np.asarray(c, np.float32)
    r = np.asarray(r, np.float32)
    k0 = np.sqrt(((d / r) ** 2).sum(-1))
    k1 = np.sqrt(((d / (r * r)) ** 2).sum(-1)) + 1e-9
    return k0 * (k0 - 1) / k1


def capsule(p, a, b, ra, rb):
    a = np.asarray(a, np.float32)
    b = np.asarray(b, np.float32)
    pa = p - a
    ba = b - a
    h = np.clip((pa * ba).sum(-1) / (ba * ba).sum(), 0, 1)
    return np.sqrt(((pa - ba * h[..., None]) ** 2).sum(-1)) - (ra + (rb - ra) * h)


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def rotz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], np.float32)


def rotx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], np.float32)


def roty(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], np.float32)


def normalize(v):
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)


# ---------------------------------------------------------------------------
# the cat (head-radius units, Z up, cat faces -Y)
# ---------------------------------------------------------------------------
HC = np.array([0.0, -0.95, 4.42], np.float32)                 # head centre
HEAD_S = 1.10
HR = rotz(math.radians(-16)) @ roty(math.radians(4)) @ rotx(math.radians(-4))   # yaw, roll, pitch
EYE_R = 0.20
EYES = {s: np.array([s * 0.355, -0.575, 0.03], np.float32) for s in (-1, 1)}   # head-local
NOSE_C = np.array([0.0, -0.925, -0.175], np.float32)


def to_head(p):
    return ((p - HC) @ HR) / HEAD_S          # world -> head-local (row vectors)


def to_world(q):
    return (q * HEAD_S) @ HR.T + HC


TAIL_CTRL = np.array([(0.30, 2.35, 0.40), (1.00, 2.20, 0.24), (1.55, 1.50, 0.21), (1.68, 0.50, 0.20),
                      (1.38, -0.62, 0.20), (0.78, -1.50, 0.19), (0.02, -1.95, 0.20)], np.float32)


def catmull(pts, n):
    P = np.concatenate([pts[:1], pts, pts[-1:]])
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(P[-2])
    return np.array(out, np.float32)


TAIL = catmull(TAIL_CTRL, 7)
TAIL_R = np.linspace(0.25, 0.16, len(TAIL))


def eye_socket(q, s):
    """Almond-shaped socket around each eye, outer corner tilted up."""
    e = EYES[s]
    lq = (q - e) @ roty(-s * math.radians(-11)).T
    return ell(lq, (0, 0, 0), (0.205, 0.40, 0.152))


def head_sdf(q):
    d = ell(q, (0, 0.12, 0.05), (0.92, 0.88, 0.80))
    for s in (-1, 1):
        d = smin(d, ell(q, (s * 0.42, -0.20, -0.22), (0.52, 0.55, 0.48)), 0.20)
    d = smin(d, ell(q, (0, -0.62, -0.30), (0.38, 0.30, 0.28)), 0.15)
    for s in (-1, 1):
        d = smin(d, ell(q, (s * 0.13, -0.77, -0.36), (0.15, 0.12, 0.12)), 0.06)
        d = smin(d, ell(q, (s * 0.34, -0.55, 0.24), (0.26, 0.20, 0.16)), 0.10)
    d = smin(d, ell(q, (0, -0.62, -0.56), (0.16, 0.14, 0.10)), 0.08)
    d = smin(d, ell(q, (0, -0.62, 0.00), (0.20, 0.30, 0.32)), 0.12)
    for s in (-1, 1):
        d = smax(d, -eye_socket(q, s), 0.025)
    return d * HEAD_S


def body_sdf(p):
    d = ell(p, (0, -0.55, 2.8), (1.02, 0.95, 1.15))
    d = smin(d, ell(p, (0, -0.55, 3.7), (0.82, 0.78, 0.75)), 0.30)
    d = smin(d, ell(p, (0, 0.35, 2.95), (1.04, 1.10, 1.05)), 0.40)
    d = smin(d, ell(p, (0, 1.00, 1.55), (1.25, 1.55, 1.45)), 0.50)
    for s in (-1, 1):
        d = smin(d, ell(p, (s * 0.82, 1.10, 1.15), (0.60, 1.15, 1.05)), 0.30)
        d = smin(d, ell(p, (s * 0.92, -0.05, 0.15), (0.27, 0.60, 0.16)), 0.20)
        d = smin(d, capsule(p, (s * 0.42, -0.85, 2.20), (s * 0.40, -1.05, 0.32), 0.29, 0.25), 0.20)
        d = smin(d, ell(p, (s * 0.40, -1.25, 0.19), (0.29, 0.40, 0.20)), 0.12)
    dt = np.full(p.shape[:-1], 1e3, np.float32)
    for i in range(len(TAIL) - 1):
        dt = np.minimum(dt, capsule(p, TAIL[i], TAIL[i + 1], TAIL_R[i], TAIL_R[i + 1]))
    d = smin(d, dt, 0.08)
    return d


def cat_sdf(p):
    d = smin(body_sdf(p), head_sdf(to_head(p)), 0.35)
    return np.maximum(d, -p[..., 2])          # flat where it sits on the floor


def build_body_mesh(h):
    lo = np.array([-2.1, -2.4, -0.05], np.float32)
    hi = np.array([2.3, 3.0, 6.0], np.float32)
    n = np.ceil((hi - lo) / h).astype(int) + 1
    xs = lo[0] + np.arange(n[0]) * h
    ys = lo[1] + np.arange(n[1]) * h
    zs = lo[2] + np.arange(n[2]) * h
    vol = np.empty(n, np.float32)
    Y, Z = np.meshgrid(ys, zs, indexing="ij")
    for i, x in enumerate(xs):
        p = np.stack([np.full_like(Y, x), Y, Z], -1).astype(np.float32)
        vol[i] = cat_sdf(p)
    verts, faces, _, _ = measure.marching_cubes(vol, 0.0, spacing=(h, h, h))
    verts = verts + lo
    return verts.astype(np.float32), faces.astype(np.int32)


def build_ear(s, nu=14, nv=22):
    """A cupped ear shell (inner + outer surface + rim), in world coordinates."""
    W, Hh = 0.37, 0.80
    eh = normalize(np.array([s * 0.40, 0.10, 1.0], np.float32))
    eu = normalize(np.cross(eh, np.array([0, 1, 0], np.float32))) * -1
    en = -np.cross(eu, eh)          # points backwards: the cup opens to the front
    rot = math.radians(s * 14)
    eu, en = eu * math.cos(rot) + en * math.sin(rot), -eu * math.sin(rot) + en * math.cos(rot)
    base = np.array([s * 0.50, 0.05, 0.56], np.float32)
    u = np.linspace(-1, 1, nu)
    v = np.linspace(0, 1, nv)
    U, V = np.meshgrid(u, v, indexing="ij")
    w = W * (1 - V) ** 0.85 + 0.02
    cup = (1 - U ** 2)
    inner = (U * w)[..., None] * eu + (cup * w * 0.85 + 0.06 * V)[..., None] * en + (V * Hh)[..., None] * eh
    thick = (0.07 * (1 - V) + 0.025)
    outer = inner + (thick * (0.6 + 0.4 * cup))[..., None] * en - (0.015 * U * (1 - V))[..., None] * eu
    outer += (0.015 * V)[..., None] * en
    P = np.concatenate([inner.reshape(-1, 3), outer.reshape(-1, 3)])
    P = to_world(P + base)
    off = nu * nv
    idx = lambda i, j, o=0: o + i * nv + j
    F = []
    for i in range(nu - 1):
        for j in range(nv - 1):
            F.append((idx(i, j), idx(i, j + 1), idx(i + 1, j + 1), idx(i + 1, j)))          # inner
            F.append((idx(i, j, off), idx(i + 1, j, off), idx(i + 1, j + 1, off), idx(i, j + 1, off)))
    for j in range(nv - 1):
        for i, sgn in ((0, 1), (nu - 1, -1)):
            a, b = idx(i, j), idx(i, j + 1)
            c, d = idx(i, j + 1, off), idx(i, j, off)
            F.append((a, d, c, b) if sgn > 0 else (a, b, c, d))
    for i in range(nu - 1):          # tip cap
        j = nv - 1
        F.append((idx(i, j), idx(i, j, off), idx(i + 1, j, off), idx(i + 1, j)))
    is_inner = np.concatenate([np.ones(off, bool), np.zeros(off, bool)])
    ear_v = np.concatenate([V.ravel(), V.ravel()])
    ear_u = np.concatenate([U.ravel(), U.ravel()])
    return P.astype(np.float32), F, is_inner, ear_v, ear_u


# ---------------------------------------------------------------------------
# Blender scene
# ---------------------------------------------------------------------------
import bpy  # noqa: E402


def I(node, name):
    for sk in node.inputs:
        if sk.name == name and getattr(sk, "enabled", True):
            return sk
    raise KeyError(f"{node.bl_idname} input {name}")


def O(node, name):
    for sk in node.outputs:
        if sk.name == name and getattr(sk, "enabled", True):
            return sk
    raise KeyError(f"{node.bl_idname} output {name}")


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def mesh_object(name, verts, faces, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts.tolist() if isinstance(verts, np.ndarray) else verts, [], [list(f) for f in faces])
    me.update()
    if smooth:
        me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


H = {"clay": 0.035, "preview": 0.03, "final": 0.022}[MODE]
log(f"sdf + marching cubes (h={H})")
bv, bf = build_body_mesh(H)
log(f"body mesh: {len(bv)} verts")
ears = [build_ear(s) for s in (-1, 1)]
# merge ears into the fur-bearing mesh
allv = [bv]
allf = [bf]
part = [np.zeros(len(bv), np.int8)]          # 0 body, 1 ear inner, 2 ear outer
earuv = [np.zeros((len(bv), 2), np.float32)]
offset = len(bv)
for (ev, ef, inner, evv, euu) in ears:
    allv.append(ev)
    allf.append(np.array(ef) + offset)
    part.append(np.where(inner, 1, 2).astype(np.int8))
    earuv.append(np.stack([euu, evv], -1).astype(np.float32))
    offset += len(ev)
V_ALL = np.concatenate(allv)
PART = np.concatenate(part)
EARUV = np.concatenate(earuv)
faces_all = [list(f) for f in bf] + [list(f) for fs in allf[1:] for f in fs]
cat_ob = mesh_object("Cat", V_ALL, faces_all)
log("mesh built")

# eyes
cam_pos = np.array([-6.6, -16.6, 6.2], np.float32)
eye_obs = []
for s in (-1, 1):
    c = to_world(EYES[s][None])[0]
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=EYE_R * HEAD_S, location=c.tolist())
    eb = bpy.context.active_object
    eb.name = f"Eye{s}"
    eb.data.shade_smooth()
    gaze = normalize(cam_pos - c)
    # local -Y should point along the gaze
    yaw = math.atan2(gaze[0], -gaze[1])
    pitch = -math.asin(float(np.clip(gaze[2], -1, 1)))
    eb.rotation_euler = (pitch, 0, yaw)
    eye_obs.append(eb)

# nose pad
bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=1.0)
nose = bpy.context.active_object
nose.name = "Nose"
nv_ = np.array([v.co[:] for v in nose.data.vertices], np.float32)
x, y, z = nv_[:, 0] * 0.138, nv_[:, 1] * 0.065, nv_[:, 2] * 0.095
zn = z / 0.095
x = x * np.where(zn < 0, 1 + zn * 0.62, 1 - 0.08 * zn)      # narrow towards the bottom
z = np.minimum(z, 0.066 + 0.02 * (1 - (x / 0.138) ** 2))
y = np.maximum(y, -0.050 + 0.10 * (x ** 2 + z ** 2))
nq = np.stack([x, y, z], -1) @ rotx(math.radians(14)).T + NOSE_C
nw = to_world(nq)
for v, co in zip(nose.data.vertices, nw):
    v.co = co.tolist()
nose.data.shade_smooth()
NOSE_LOCAL = np.stack([x, y, z], -1)

log("scene objects ready")

# ---------------------------------------------------------------------------
# camera, lights, set
# ---------------------------------------------------------------------------
target = np.array([0.15, -0.6, 2.75], np.float32)
cam_data = bpy.data.cameras.new("Cam")
cam_data.lens = 85
cam = bpy.data.objects.new("Cam", cam_data)
scene.collection.objects.link(cam)
cam.location = cam_pos.tolist()
fwd = normalize(target - cam_pos)
cam.rotation_euler = (math.atan2(math.hypot(fwd[0], fwd[1]), -fwd[2]), 0, math.atan2(-fwd[0], fwd[1]))
scene.camera = cam


def add_area(name, loc, size, energy, color, look_at=(0, -0.5, 3.0), size_y=None):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.energy = energy
    ld.color = color
    ld.shape = 'RECTANGLE'
    ld.size = size
    ld.size_y = size_y or size
    lo = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(lo)
    lo.location = loc
    d = normalize(np.array(look_at, np.float32) - np.array(loc, np.float32))
    lo.rotation_euler = (math.atan2(math.hypot(d[0], d[1]), -d[2]), 0, math.atan2(-d[0], d[1]))
    return lo


add_area("Key", (-9.0, -7.0, 9.0), 5.0, 6000, (1.0, 0.95, 0.88), size_y=7.0)
add_area("Rim", (7.0, 9.0, 8.5), 3.0, 3800, (1.0, 0.88, 0.72))
add_area("Fill", (8.0, -10.0, 4.0), 6.0, 500, (0.85, 0.9, 1.0))

world = bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
bgn = world.node_tree.nodes["Background"]
bgn.inputs[0].default_value = (0.05, 0.048, 0.045, 1)
bgn.inputs[1].default_value = 1.0

bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, 0))
floor = bpy.context.active_object
bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 14, 0), rotation=(math.pi / 2, 0, 0))
wall = bpy.context.active_object

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.render.film_transparent = False
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'


def simple_mat(name, rgb, rough=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    I(b, "Base Color").default_value = (*rgb, 1)
    I(b, "Roughness").default_value = rough
    return m


if MODE == "clay":
    clay = simple_mat("clay", (0.6, 0.55, 0.5))
    for ob in [cat_ob, nose] + eye_obs:
        ob.data.materials.append(clay)
    floor.data.materials.append(simple_mat("floor", (0.3, 0.28, 0.25)))
    wall.data.materials.append(simple_mat("wall", (0.25, 0.25, 0.24)))
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 640
    scene.render.resolution_y = 800
    scene.render.filepath = OUT
    log("rendering clay")
    bpy.ops.render.render(write_still=True)
    log("done")
    sys.exit()

# ---------------------------------------------------------------------------
# consistent outward normals
# ---------------------------------------------------------------------------
bpy.context.view_layer.objects.active = cat_ob
for o in bpy.context.selected_objects:
    o.select_set(False)
cat_ob.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode='OBJECT')
me = cat_ob.data
NRM = np.zeros(len(me.vertices) * 3, np.float32)
me.vertex_normals.foreach_get("vector", NRM)
NRM = NRM.reshape(-1, 3)
P = V_ALL
NV = len(P)
log(f"normals ok ({NV} verts)")

# ---------------------------------------------------------------------------
# 3D noise
# ---------------------------------------------------------------------------
_nrng = np.random.default_rng(4)


def noise3(p, scale, seed=0):
    r = np.random.default_rng(seed)
    g = r.standard_normal((48, 48, 48)).astype(np.float32)
    c = (p / scale) % 44 + 2
    return ndi.map_coordinates(g, [c[:, 0], c[:, 1], c[:, 2]], order=3, mode="wrap")


def fbm3(p, scale, seed=0, oct=3):
    out = np.zeros(len(p), np.float32)
    a, tot = 1.0, 0.0
    for o in range(oct):
        out += a * noise3(p, scale / 2 ** o, seed + o)
        tot += a
        a *= 0.5
    return out / tot


def lin(hexs):
    h = hexs.lstrip("#")
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def seg_dist(p, pts):
    """distance from points p (N,3) to polyline pts (M,3); returns dist and arc param."""
    best = np.full(len(p), 1e9, np.float32)
    tpar = np.zeros(len(p), np.float32)
    seg = np.diff(pts, axis=0)
    sl = np.linalg.norm(seg, axis=1)
    cum = np.concatenate([[0], np.cumsum(sl)])
    for i in range(len(seg)):
        w = p - pts[i]
        t = np.clip((w @ seg[i]) / (seg[i] @ seg[i]), 0, 1)
        d = np.linalg.norm(w - np.outer(t, seg[i]), axis=1)
        m = d < best
        best[m] = d[m]
        tpar[m] = (cum[i] + t[m] * sl[i]) / cum[-1]
    return best, tpar


# ---------------------------------------------------------------------------
# per-vertex fur attributes
# ---------------------------------------------------------------------------
log("fur attributes")
Q = to_head(P)
body = PART == 0
dh = head_sdf(Q)
db = body_sdf(P)
wH = smoothstep(0.12, -0.12, dh - db) * body
wB = body * (1 - wH)
dtail, ttail = seg_dist(P, TAIL)
wT = smoothstep(TAIL_R.max() + 0.12, TAIL_R.max() + 0.02, dtail) * smoothstep(1.0, 0.7, P[:, 2]) * body
legd = np.minimum(np.abs(np.abs(P[:, 0]) - 0.41), 1.0)
wL = smoothstep(0.42, 0.25, legd) * smoothstep(-0.45, -0.75, P[:, 1]) * smoothstep(2.0, 1.4, P[:, 2]) * wB * (1 - wT)
wPaw = smoothstep(0.45, 0.30, P[:, 2]) * (P[:, 1] < -0.85) * (1 - wT) * body
ear_in = PART == 1
ear_out = PART == 2
ear = ear_in | ear_out

# --- growth directions (world) ---
comb = np.zeros((NV, 3), np.float32)
# head, in head-local space
N0 = np.array([0, -0.97, -0.15], np.float32)
ch = normalize(Q - N0)
fore = smoothstep(0.10, 0.35, Q[:, 2])[:, None]
ch = normalize(ch + fore * np.array([0, 0.9, 0.5], np.float32))
cheek = (smoothstep(0.40, 0.70, np.abs(Q[:, 0])) * smoothstep(0.25, -0.05, Q[:, 2]))[:, None]
ch = normalize(ch + cheek * np.stack([np.sign(Q[:, 0]) * 0.4, np.full(NV, 0.9), np.full(NV, -0.6)], -1))
jaw = smoothstep(-0.40, -0.55, Q[:, 2])[:, None]
ch = normalize(ch + jaw * np.array([0, 0.3, -1.0], np.float32) * 1.5)
for s in (-1, 1):
    we = np.exp(-(np.linalg.norm(Q - EYES[s], axis=1) / 0.24) ** 2)[:, None]
    ch = normalize(ch + 2.0 * we * normalize(Q - EYES[s] - np.array([0, 0, 0.03])))
comb_head = ch @ HR.T
# body
cb = np.tile(np.array([0, 0.45, -1.0], np.float32), (NV, 1))
back = (smoothstep(2.2, 3.0, P[:, 2]) * smoothstep(-0.3, 0.4, P[:, 1]))[:, None]
cb = normalize(cb + back * np.array([0, 1.2, -0.1], np.float32))
chest = (smoothstep(-0.8, -1.2, P[:, 1]) * smoothstep(1.2, 1.8, P[:, 2]))[:, None]
cb = normalize(cb + chest * np.array([0, -0.35, -1.0], np.float32) * 1.5)
cb = normalize(cb + wL[:, None] * np.array([0, 0.1, -1.0], np.float32) * 3)
cb = normalize(cb + wPaw[:, None] * np.array([0, -1.0, -0.2], np.float32) * 3)
# tail: along the tail towards the tip
tan = np.gradient(TAIL, axis=0)
tan = normalize(tan)
ti = np.clip((ttail * (len(TAIL) - 1)).astype(int), 0, len(TAIL) - 1)
cb = normalize(cb * (1 - wT[:, None]) + tan[ti] * wT[:, None] * 4)
comb = normalize(comb_head * wH[:, None] + cb * (1 - wH[:, None]))
# ears: towards the tip
for k, s in enumerate((-1, 1)):
    eh = normalize(np.array([s * 0.40, 0.10, 1.0], np.float32)) @ HR.T
    sel = ear & (np.sign(Q[:, 0]) == s)
    comb[sel] = eh

# --- hair length ---
flen = np.full(NV, 0.30, np.float32)
flen = np.where(P[:, 2] > 2.4, 0.26, flen)
flen += 0.10 * chest[:, 0]
flen = flen * (1 - wL) + 0.15 * wL
flen = flen * (1 - wPaw) + 0.07 * wPaw
flen = flen * (1 - wT) + 0.30 * wT
fh = np.full(NV, 0.085, np.float32)
fh = np.where(Q[:, 2] > 0.2, 0.09, fh)
fh += 0.16 * cheek[:, 0]
fh += 0.13 * jaw[:, 0]
fh += 0.06 * smoothstep(0.0, 0.5, Q[:, 1])           # back of head
muz = smoothstep(-0.55, -0.75, Q[:, 1]) * smoothstep(0.15, -0.05, Q[:, 2]) * smoothstep(0.38, 0.2, np.abs(Q[:, 0]))
fh = fh * (1 - muz) + 0.05 * muz
bridge = smoothstep(-0.6, -0.8, Q[:, 1]) * smoothstep(0.14, 0.05, np.abs(Q[:, 0])) * smoothstep(-0.2, 0.0, Q[:, 2])
fh = fh * (1 - bridge) + 0.04 * bridge
flen = flen * (1 - wH) + fh * wH
flen = np.where(ear_out, 0.08, flen)
ev, eu = EARUV[:, 1], EARUV[:, 0]
side_s = np.sign(Q[:, 0])
medial = smoothstep(0.15, 0.75, -side_s * eu)
furn = ear_in * medial * smoothstep(0.62, 0.25, ev)
erim = ear_in * smoothstep(0.78, 0.95, np.abs(eu))
flen = np.where(ear_in, 0.03 + 0.12 * furn + 0.04 * erim, flen)

lift = np.full(NV, 0.22, np.float32)
lift = lift + 0.25 * cheek[:, 0] * wH + 0.15 * chest[:, 0] * wB + 0.12 * wT
lift = np.where(ear_in, 0.25 + 0.15 * furn, lift)
lift = np.where(ear_out, 0.30, lift)

# --- density factor ---
dens = np.clip(0.30 / flen, 0.8, 7.0)
eye_d = np.full(NV, 9.0, np.float32)
for s in (-1, 1):
    c = to_world(EYES[s][None])[0]
    eye_d = np.minimum(eye_d, np.linalg.norm(P - c, axis=1) - EYE_R * HEAD_S)
dens = np.where(eye_d < 0.028, 0.0, dens)
flen = np.where(eye_d < 0.12, np.minimum(flen, 0.025 + 0.4 * np.clip(eye_d - 0.035, 0, None)), flen)
nose_d = np.linalg.norm((Q - NOSE_C) / np.array([0.15, 0.10, 0.11]), axis=1)
dens = np.where(nose_d < 1.0, 0.0, dens)
flen = np.where(nose_d < 1.5, np.minimum(flen, 0.03), flen)
# mouth: philtrum + two lip arcs (front projection in head space)
mouth_pts = [np.array([[0, -0.93, -0.27], [0, -0.92, -0.39]], np.float32)]
for s in (-1, 1):
    t = np.linspace(0, 1, 12)[:, None]
    a, b, c = np.array([0, -0.92, -0.39]), np.array([s * 0.09, -0.90, -0.47]), np.array([s * 0.21, -0.80, -0.44])
    mouth_pts.append(((1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c).astype(np.float32))
front = Q[:, 1] < -0.55
dmouth = np.full(NV, 9.0, np.float32)
for mp in mouth_pts:
    d2, _ = seg_dist(Q * np.array([1, 0, 1], np.float32), mp * np.array([1, 0, 1], np.float32))
    dmouth = np.minimum(dmouth, d2)
dmouth = np.where(front & (wH > 0.5), dmouth, 9.0)
dens = np.where(dmouth < 0.010, 0.0, dens)
flen = np.where(dmouth < 0.05, np.minimum(flen, 0.035), flen)
dens = np.where(ear_in, 0.03 + 0.5 * furn + 3.0 * erim, dens)
dens = np.where(P[:, 2] < 0.04, 0.0, dens)
dens = np.where(ear_in & (ev > 0.9), 0.0, dens)

# --- colour: brown mackerel tabby ---
C_GROUND = lin("#806a52")
C_WARM = lin("#946e48")
C_DARK = lin("#17120e")
C_CREAM = lin("#d9ccb6")
C_WHITE = lin("#efebe4")
C_SKIN = lin("#a8786e")
n1 = fbm3(P, 1.2, 1)
n2 = fbm3(P, 0.35, 7)
n3 = fbm3(P, 0.12, 13, 2)
col = np.tile(C_GROUND, (NV, 1))
col = col * (1 - np.clip(0.4 + 0.3 * n1, 0, 1))[:, None] + C_WARM * np.clip(0.4 + 0.3 * n1, 0, 1)[:, None]
col *= (1 + 0.12 * n2)[:, None]
stripes = np.zeros(NV, np.float32)


def band(phase, width=0.28, sharp=0.12):
    c = 0.5 + 0.5 * np.cos(2 * np.pi * phase)
    return smoothstep(1 - width, 1 - width + sharp, c)


nx = NRM[:, 0]
side = smoothstep(0.25, 0.65, np.abs(nx)) + smoothstep(0.2, 0.6, NRM[:, 2]) * smoothstep(-0.4, 0.2, P[:, 1])
side = np.clip(side, 0, 1) * smoothstep(-1.0, -0.6, P[:, 1] + 0.2 * (P[:, 2] - 2))
ph = P[:, 1] * 2.1 + 0.45 * P[:, 2] - 0.2 * np.abs(P[:, 0]) + 0.22 * n2 + 0.1 * n1
stripes = np.maximum(stripes, band(ph, 0.24, 0.10) * side * wB * (1 - wL) * (1 - wT) * (1 - 0.5 * smoothstep(0.6, 1.3, n3 + n2)))
spine = smoothstep(0.30, 0.08, np.abs(P[:, 0] + 0.05 * n2)) * smoothstep(0.1, 0.5, NRM[:, 2]) * smoothstep(-0.6, 0.0, P[:, 1])
stripes = np.maximum(stripes, 0.9 * spine * wB * (1 - wT))
neckl = smoothstep(-0.5, -0.8, NRM[:, 1]) * smoothstep(1.4, 2.0, P[:, 2]) * wB * (1 - wL)
phn = P[:, 2] * 1.6 + 0.5 * P[:, 0] ** 2 + 0.15 * n2
stripes = np.maximum(stripes, 0.8 * band(phn, 0.24) * neckl * smoothstep(0.08, 0.35, np.abs(P[:, 0])))
stripes = np.maximum(stripes, 0.85 * band(P[:, 2] * 2.4 + 0.1 * n2, 0.30) * wL * smoothstep(0.35, 0.6, P[:, 2]))
stripes = np.maximum(stripes, 0.95 * band(ttail * 5.5 + 0.05 * n2, 0.40) * wT)
stripes = np.maximum(stripes, wT * smoothstep(0.86, 0.95, ttail))
# head: forehead stripes forming the M, continuing over the skull
phi = np.arctan2(Q[:, 0], Q[:, 2] + 0.9)
fz = smoothstep(0.12, 0.30, Q[:, 2]) * smoothstep(0.62, 0.40, np.abs(Q[:, 0]))
stripes = np.maximum(stripes, 0.85 * band(phi * 5.2 + 0.08 * n2, 0.16, 0.08) * fz * wH * smoothstep(0.4, -0.2, Q[:, 1] - Q[:, 2] * 0.5))
skull = smoothstep(0.35, 0.6, Q[:, 2]) * smoothstep(-0.3, 0.2, Q[:, 1])
stripes = np.maximum(stripes, 0.85 * band(Q[:, 0] * 2.6 + 0.15 * n2, 0.22) * skull * wH)
# cheek lines from the outer eye corner
cl = smoothstep(0.42, 0.62, np.abs(Q[:, 0])) * smoothstep(0.15, 0.0, Q[:, 2]) * smoothstep(-0.55, -0.35, Q[:, 2])
phc = Q[:, 2] * 3.6 - Q[:, 1] * 0.9 + 0.1 * n2
stripes = np.maximum(stripes, 0.9 * band(phc, 0.22) * cl * wH)
stripes = np.maximum(stripes, 0.6 * smoothstep(0.8, 1.0, ev) * ear_out)
col = col * (1 - stripes[:, None]) + C_DARK * stripes[:, None]

light = np.zeros(NV, np.float32)
pads = smoothstep(-0.62, -0.78, Q[:, 1]) * smoothstep(-0.12, -0.25, Q[:, 2]) * smoothstep(0.34, 0.20, np.abs(Q[:, 0]))
light = np.maximum(light, 0.95 * pads)
chin = smoothstep(-0.42, -0.55, Q[:, 2]) * smoothstep(0.30, 0.12, np.abs(Q[:, 0])) * smoothstep(-0.3, -0.55, Q[:, 1])
light = np.maximum(light, chin)
light = np.maximum(light, 0.35 * smoothstep(0.12, 0.05, eye_d) * smoothstep(0.03, 0.05, eye_d) * wH)
light = np.maximum(light, 0.45 * smoothstep(-1.0, -1.35, P[:, 1]) * smoothstep(3.6, 2.8, P[:, 2]) * smoothstep(0.40, 0.10, np.abs(P[:, 0])) * wB)
light = np.maximum(light, 0.6 * wPaw)
light = np.maximum(light, 0.45 * jaw[:, 0] * wH)
light *= np.clip(1 + 0.25 * n2, 0, 1.2)
col = col * (1 - light[:, None]) + C_CREAM * light[:, None]
white = np.clip(1.2 * chin + 0.6 * pads, 0, 1)
col = col * (1 - white[:, None]) + C_WHITE * white[:, None]
# lid margins, mouth, whisker-pad spots
col = np.where((eye_d < 0.032)[:, None], lin("#0c0907"), col)
mouthc = smoothstep(0.016, 0.006, dmouth)
col = col * (1 - mouthc[:, None]) + lin("#140c0a") * mouthc[:, None]
spots = np.zeros(NV, np.float32)
WROOTS = []
srng = np.random.default_rng(21)
for s in (-1, 1):
    for row, (zz, n_) in enumerate([(-0.30, 4), (-0.34, 5), (-0.38, 5), (-0.42, 4)]):
        for k in range(n_):
            xx = s * (0.10 + 0.045 * k + srng.uniform(-0.01, 0.01))
            zr = zz - 0.03 * k * 0.3
            # project to the head surface along -y
            yy = -0.95
            for _ in range(20):
                qq = np.array([[xx, yy, zr]], np.float32)
                yy += float(head_sdf(qq)[0]) / HEAD_S
            WROOTS.append((np.array([xx, yy, zr], np.float32), row, s))
            spots = np.maximum(spots, smoothstep(0.014, 0.006, np.linalg.norm(Q - np.array([xx, yy, zr]), axis=1)))
col = col * (1 - 0.8 * spots[:, None]) + lin("#2a1e18") * 0.8 * spots[:, None]
# ear interior skin
skin = ear_in * (1 - furn * 0.6)
bowl = (0.30 + 0.70 * np.abs(eu) ** 0.8) * (0.45 + 0.55 * ev)
skin_c = C_SKIN * bowl[:, None]
skin_c = skin_c * (1 - 0.6 * furn[:, None]) + C_GROUND * 1.3 * furn[:, None]
skin_c = skin_c * (1 - erim[:, None]) + C_GROUND * 0.7 * erim[:, None]
col = np.where(ear_in[:, None], skin_c, col)
tick = np.clip((1 - stripes) * (1 - light) * (1 - white) * (1 - ear_in), 0, 1)

me.attributes.new("comb", 'FLOAT_VECTOR', 'POINT').data.foreach_set("vector", comb.astype(np.float32).ravel())
me.attributes.new("flen", 'FLOAT', 'POINT').data.foreach_set("value", flen.astype(np.float32))
me.attributes.new("lift", 'FLOAT', 'POINT').data.foreach_set("value", lift.astype(np.float32))
me.attributes.new("dens", 'FLOAT', 'POINT').data.foreach_set("value", dens.astype(np.float32))
me.attributes.new("tick", 'FLOAT', 'POINT').data.foreach_set("value", tick.astype(np.float32))
rgba = np.concatenate([np.clip(col, 0, 1), np.ones((NV, 1), np.float32)], 1)
me.attributes.new("fcol", 'FLOAT_COLOR', 'POINT').data.foreach_set("color", rgba.astype(np.float32).ravel())

# total hair budget
tri = np.array([[v for v in f] for f in faces_all if len(f) == 3] or [[0, 0, 0]])
face_area = np.zeros(len(me.polygons), np.float32)
me.polygons.foreach_get("area", face_area)
fc = np.zeros(len(me.polygons) * 3, np.float32)
me.polygons.foreach_get("center", fc)
pv = np.zeros(len(me.polygons), np.float32)
# mean density per face ~ density at the nearest vertex of each polygon
loops = np.zeros(len(me.polygons), np.int32)
me.polygons.foreach_get("loop_start", loops)
lv = np.zeros(len(me.loops), np.int32)
me.loops.foreach_get("vertex_index", lv)
pv = dens[lv[loops]]
eff_area = float((face_area * pv).sum())
N_HAIR = {"preview": 350_000, "final": 1_400_000}[MODE]
DENSITY = N_HAIR / eff_area
log(f"effective area {eff_area:.1f}, density {DENSITY:.0f} -> ~{N_HAIR} hairs")

# ---------------------------------------------------------------------------
# materials
# ---------------------------------------------------------------------------
def new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    return m, nt, out


# hair
hair_mat, nt, out = new_mat("Fur")
attr = nt.nodes.new("ShaderNodeAttribute")
attr.attribute_name = "fcol"
tick_a = nt.nodes.new("ShaderNodeAttribute")
tick_a.attribute_name = "tick"
hinfo = nt.nodes.new("ShaderNodeHairInfo")
rnd = nt.nodes.new("ShaderNodeMapRange")
I(rnd, "To Min").default_value = 0.70
I(rnd, "To Max").default_value = 1.30
nt.links.new(O(hinfo, "Random"), I(rnd, "Value"))
mulr = nt.nodes.new("ShaderNodeMix")
mulr.data_type = 'RGBA'
mulr.blend_type = 'MULTIPLY'
I(mulr, "Factor").default_value = 1.0
nt.links.new(O(attr, "Color"), mulr.inputs[6])
comb_rgb = nt.nodes.new("ShaderNodeCombineColor")
for k in range(3):
    nt.links.new(O(rnd, "Result"), comb_rgb.inputs[k])
nt.links.new(comb_rgb.outputs[0], mulr.inputs[7])
# agouti ticking: a light band below a dark tip
tipr = nt.nodes.new("ShaderNodeMapRange")
I(tipr, "From Min").default_value = 0.72
I(tipr, "From Max").default_value = 0.90
nt.links.new(O(hinfo, "Intercept"), I(tipr, "Value"))
tipm = nt.nodes.new("ShaderNodeMath")
tipm.operation = 'MULTIPLY'
nt.links.new(O(tipr, "Result"), tipm.inputs[0])
nt.links.new(O(tick_a, "Factor"), tipm.inputs[1])
tipmix = nt.nodes.new("ShaderNodeMix")
tipmix.data_type = 'RGBA'
nt.links.new(tipm.outputs[0], I(tipmix, "Factor"))
nt.links.new(mulr.outputs[2], tipmix.inputs[6])
tipmix.inputs[7].default_value = (0.02, 0.015, 0.011, 1)
gam = nt.nodes.new("ShaderNodeGamma")
I(gam, "Gamma").default_value = 1.45
nt.links.new(tipmix.outputs[2], I(gam, "Color"))
dk = nt.nodes.new("ShaderNodeMix")
dk.data_type = 'RGBA'
dk.blend_type = 'MULTIPLY'
dk.inputs[0].default_value = 1.0
nt.links.new(O(gam, "Color"), dk.inputs[6])
dk.inputs[7].default_value = (0.62, 0.62, 0.62, 1)
hb = nt.nodes.new("ShaderNodeBsdfHairPrincipled")
hb.parametrization = 'COLOR'
nt.links.new(dk.outputs[2], I(hb, "Color"))
I(hb, "Roughness").default_value = 0.34
I(hb, "Radial Roughness").default_value = 0.40
I(hb, "Coat").default_value = 0.08
nt.links.new(hb.outputs[0], I(out, "Surface"))

# skin under the fur
skin_mat, nt, out = new_mat("Skin")
a = nt.nodes.new("ShaderNodeAttribute")
a.attribute_name = "fcol"
b = nt.nodes.new("ShaderNodeBsdfPrincipled")
mul = nt.nodes.new("ShaderNodeMix")
mul.data_type = 'RGBA'
mul.blend_type = 'MULTIPLY'
I(mul, "Factor").default_value = 1.0
nt.links.new(O(a, "Color"), mul.inputs[6])
mul.inputs[7].default_value = (0.55, 0.52, 0.5, 1)
nt.links.new(mul.outputs[2], I(b, "Base Color"))
I(b, "Roughness").default_value = 0.75
nt.links.new(b.outputs[0], I(out, "Surface"))
cat_ob.data.materials.append(skin_mat)
cat_ob.data.materials.append(hair_mat)

# ---------------------------------------------------------------------------
# geometry nodes hair
# ---------------------------------------------------------------------------
log("hair node tree")
ng = bpy.data.node_groups.new("Fur", 'GeometryNodeTree')
ng.interface.new_socket("Geometry", in_out='INPUT', socket_type='NodeSocketGeometry')
ng.interface.new_socket("Geometry", in_out='OUTPUT', socket_type='NodeSocketGeometry')
N = ng.nodes
L = ng.links
gi = N.new("NodeGroupInput")
go = N.new("NodeGroupOutput")


def named(name, dtype):
    n = N.new("GeometryNodeInputNamedAttribute")
    n.data_type = dtype
    I(n, "Name").default_value = name
    return O(n, "Attribute")


def vmath(op, a, b=None, scale=None):
    n = N.new("ShaderNodeVectorMath")
    n.operation = op
    L.new(a, n.inputs[0])
    if b is not None:
        L.new(b, n.inputs[1])
    if scale is not None:
        if isinstance(scale, float):
            I(n, "Scale").default_value = scale
        else:
            L.new(scale, I(n, "Scale"))
    return O(n, "Value") if op in ('DOT_PRODUCT', 'LENGTH') else O(n, "Vector")


dp = N.new("GeometryNodeDistributePointsOnFaces")
dp.distribute_method = 'RANDOM'
oinfo = N.new("GeometryNodeObjectInfo")
oinfo.transform_space = 'RELATIVE'
I(oinfo, "Object").default_value = cat_ob
L.new(O(oinfo, "Geometry"), I(dp, "Mesh"))
dmul = N.new("ShaderNodeMath")
dmul.operation = 'MULTIPLY'
L.new(named("dens", 'FLOAT'), dmul.inputs[0])
dmul.inputs[1].default_value = DENSITY
L.new(dmul.outputs[0], I(dp, "Density"))
nrm = O(dp, "Normal")
cmb = named("comb", 'FLOAT_VECTOR')
dot = vmath('DOT_PRODUCT', cmb, nrm)
tproj = vmath('SUBTRACT', cmb, vmath('SCALE', nrm, scale=dot))
tproj = vmath('NORMALIZE', tproj)
rv = N.new("FunctionNodeRandomValue")
rv.data_type = 'FLOAT_VECTOR'
rv.inputs[0].default_value = (-1, -1, -1)
rv.inputs[1].default_value = (1, 1, 1)
jit = vmath('SCALE', rv.outputs[0], scale=0.22)
lifted = vmath('ADD', tproj, vmath('SCALE', nrm, scale=named("lift", 'FLOAT')))
pos = N.new("GeometryNodeInputPosition")
tn = N.new("ShaderNodeTexNoise")
I(tn, "Scale").default_value = 2.2
I(tn, "Detail").default_value = 3.0
L.new(pos.outputs[0], I(tn, "Vector"))
wave = vmath('SCALE', vmath('SUBTRACT', O(tn, "Color"), O(tn, "Color")), scale=0.0)
cen = N.new("ShaderNodeVectorMath")
cen.operation = 'SUBTRACT'
L.new(O(tn, "Color"), cen.inputs[0])
cen.inputs[1].default_value = (0.5, 0.5, 0.5)
wave = vmath('SCALE', cen.outputs[0], scale=0.9)
hdir = vmath('NORMALIZE', vmath('ADD', vmath('ADD', lifted, jit), wave))
al1 = N.new("FunctionNodeAlignRotationToVector")
al1.axis = 'Z'
L.new(hdir, I(al1, "Vector"))
al2 = N.new("FunctionNodeAlignRotationToVector")
al2.axis = 'X'
al2.pivot_axis = 'Z'
L.new(al1.outputs[0], I(al2, "Rotation"))
L.new(vmath('SCALE', nrm, scale=-1.0), I(al2, "Vector"))
rl = N.new("FunctionNodeRandomValue")
rl.data_type = 'FLOAT'
I(rl, "Min").default_value = 0.65
I(rl, "Max").default_value = 1.25
I(rl, "Seed").default_value = 3
lenm = N.new("ShaderNodeMath")
lenm.operation = 'MULTIPLY'
L.new(named("flen", 'FLOAT'), lenm.inputs[0])
L.new(rl.outputs[0], lenm.inputs[1])
# template hair: unit line along +Z bending towards +X, tapered
line = N.new("GeometryNodeCurvePrimitiveLine")
I(line, "End").default_value = (0, 0, 1)
rs = N.new("GeometryNodeResampleCurve")
L.new(line.outputs[0], I(rs, "Curve"))
I(rs, "Count").default_value = 5
spar = N.new("GeometryNodeSplineParameter")
sq = N.new("ShaderNodeMath")
sq.operation = 'POWER'
L.new(O(spar, "Factor"), sq.inputs[0])
sq.inputs[1].default_value = 2.0
bendv = N.new("ShaderNodeCombineXYZ")
bm = N.new("ShaderNodeMath")
bm.operation = 'MULTIPLY'
L.new(sq.outputs[0], bm.inputs[0])
bm.inputs[1].default_value = 0.22
L.new(bm.outputs[0], I(bendv, "X"))
sp = N.new("GeometryNodeSetPosition")
L.new(rs.outputs[0], I(sp, "Geometry"))
L.new(bendv.outputs[0], I(sp, "Offset"))
rad = N.new("ShaderNodeMapRange")
L.new(O(spar, "Factor"), I(rad, "Value"))
R_ROOT = 0.0050 if MODE == "preview" else 0.0036
I(rad, "To Min").default_value = R_ROOT
I(rad, "To Max").default_value = R_ROOT * 0.2
scr = N.new("GeometryNodeSetCurveRadius")
L.new(sp.outputs[0], I(scr, "Curve"))
L.new(O(rad, "Result"), I(scr, "Radius"))
iop = N.new("GeometryNodeInstanceOnPoints")
L.new(O(dp, "Points"), I(iop, "Points"))
L.new(scr.outputs[0], I(iop, "Instance"))
L.new(al2.outputs[0], I(iop, "Rotation"))
L.new(lenm.outputs[0], I(iop, "Scale"))
real = N.new("GeometryNodeRealizeInstances")
L.new(iop.outputs[0], real.inputs[0])
smat = N.new("GeometryNodeSetMaterial")
L.new(real.outputs[0], I(smat, "Geometry"))
I(smat, "Material").default_value = hair_mat
L.new(smat.outputs[0], go.inputs[0])
fur_data = bpy.data.hair_curves.new("FurCurves")
fur_ob = bpy.data.objects.new("Fur", fur_data)
scene.collection.objects.link(fur_ob)
fur_data.materials.append(hair_mat)
mod = fur_ob.modifiers.new("Fur", 'NODES')
mod.node_group = ng

# ---------------------------------------------------------------------------
# eyes: generated iris texture, flattened iris, glossy cornea
# ---------------------------------------------------------------------------
log("eyes")
from PIL import Image  # noqa: E402

IRIS_PNG = os.path.join(os.path.dirname(os.path.abspath(OUT)), "iris.png")


def make_iris(path, n=1024, seed=5):
    r_ = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    u = (xx / (n - 1)) * 2 - 1
    v = 1 - (yy / (n - 1)) * 2
    rr = np.sqrt(u * u + v * v)
    ph = np.arctan2(v, u)
    RI = 0.88
    rn = rr / RI

    def pnoise(nf):
        vals = r_.standard_normal(nf + 1).astype(np.float32)
        vals[-1] = vals[0]
        x = (ph / (2 * np.pi) % 1) * nf
        i0 = np.floor(x).astype(int)
        f = x - i0
        f = f * f * (3 - 2 * f)
        return vals[i0] * (1 - f) + vals[np.minimum(i0 + 1, nf)] * f

    g = r_.standard_normal((14, 220)).astype(np.float32)
    crypt = ndi.map_coordinates(g, [np.clip(rn, 0, 1.2) * 10 + 1, (ph / (2 * np.pi) % 1) * 220], order=3, mode="grid-wrap")
    warp = 0.04 * pnoise(40)
    fib = 0.55 * pnoise(110) + 0.35 * pnoise(260) + 0.25 * pnoise(520)
    def hx(h):
        return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
    t = smoothstep(0.30, 0.97, rn + 0.04 * pnoise(24))
    c_in, c_mid, c_out, c_lim = hx("#c48b34"), hx("#a9a044"), hx("#65863a"), hx("#26301a")
    base = c_in * (1 - smoothstep(0, 0.45, t))[..., None] + c_mid * smoothstep(0, 0.45, t)[..., None]
    base = base * (1 - smoothstep(0.45, 1, t))[..., None] + c_out * smoothstep(0.45, 1, t)[..., None]
    tex = 1 + 0.30 * fib + 0.16 * crypt
    coll = 0.40 + 0.035 * pnoise(36)
    tex *= 1 + 0.30 * smoothstep(0.06, 0.0, np.abs(rn - coll))
    img = base * tex[..., None]
    lim = smoothstep(0.86, 1.0, rn + 0.03 * fib)[..., None]
    img = img * (1 - lim) + c_lim * lim
    pq = (np.abs(u) / 0.22) ** 2 + (np.abs(v) / 0.60) ** 1.8
    pupil = smoothstep(1.10, 0.90, pq)[..., None]
    img = img * (1 - 0.4 * smoothstep(1.8, 1.0, pq)[..., None]) + hx("#3a2a12") * 0.4 * smoothstep(1.8, 1.0, pq)[..., None]
    img = img * (1 - pupil) + 0.01 * pupil
    img *= (0.45 + 0.55 * smoothstep(0.85, 0.15, v))[..., None]
    img *= (1 + 0.5 * np.exp(-((u - 0.15) ** 2 + (v + 0.45) ** 2) / 0.08))[..., None] * (1 - pupil) + pupil
    scl = smoothstep(1.0, 1.04, rn)[..., None]
    img = img * (1 - scl) + hx("#7a735a") * scl
    Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).save(path)


make_iris(IRIS_PNG)
iris_img = bpy.data.images.load(IRIS_PNG)
RE = EYE_R * HEAD_S
eye_mat, nt, out = new_mat("Eye")
tc = nt.nodes.new("ShaderNodeTexCoord")
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
nt.links.new(O(tc, "Object"), sep.inputs[0])
mu = nt.nodes.new("ShaderNodeMath")
mu.operation = 'MULTIPLY_ADD'
mu.inputs[1].default_value = 0.5 / RE
mu.inputs[2].default_value = 0.5
nt.links.new(O(sep, "X"), mu.inputs[0])
mv = nt.nodes.new("ShaderNodeMath")
mv.operation = 'MULTIPLY_ADD'
mv.inputs[1].default_value = 0.5 / RE
mv.inputs[2].default_value = 0.5
nt.links.new(O(sep, "Z"), mv.inputs[0])
cxyz = nt.nodes.new("ShaderNodeCombineXYZ")
nt.links.new(mu.outputs[0], I(cxyz, "X"))
nt.links.new(mv.outputs[0], I(cxyz, "Y"))
im = nt.nodes.new("ShaderNodeTexImage")
im.image = iris_img
nt.links.new(cxyz.outputs[0], I(im, "Vector"))
eb = nt.nodes.new("ShaderNodeBsdfPrincipled")
nt.links.new(O(im, "Color"), I(eb, "Base Color"))
I(eb, "Roughness").default_value = 0.55
nt.links.new(eb.outputs[0], I(out, "Surface"))

cornea_mat, nt, out = new_mat("Cornea")
tr = nt.nodes.new("ShaderNodeBsdfTransparent")
gl = nt.nodes.new("ShaderNodeBsdfGlossy")
I(gl, "Roughness").default_value = 0.015
fr = nt.nodes.new("ShaderNodeFresnel")
I(fr, "IOR").default_value = 1.6
mx = nt.nodes.new("ShaderNodeMixShader")
nt.links.new(fr.outputs[0], mx.inputs[0])
nt.links.new(tr.outputs[0], mx.inputs[1])
nt.links.new(gl.outputs[0], mx.inputs[2])
nt.links.new(mx.outputs[0], I(out, "Surface"))

for eo in eye_obs:
    # flatten the front of the eyeball into a recessed iris plane
    for v in eo.data.vertices:
        if v.co.y < -0.64 * RE:
            v.co.y = -0.64 * RE
    eo.data.materials.append(eye_mat)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=RE * 1.005, location=eo.location)
    co = bpy.context.active_object
    co.name = eo.name + "Cornea"
    co.rotation_euler = eo.rotation_euler
    for v in co.data.vertices:
        if v.co.y < 0:
            v.co.y *= 1.0 + 0.06 * (-v.co.y / RE) ** 2
    co.data.shade_smooth()
    co.data.materials.append(cornea_mat)

# ---------------------------------------------------------------------------
# nose leather
# ---------------------------------------------------------------------------
nx_, ny_, nz_ = NOSE_LOCAL[:, 0], NOSE_LOCAL[:, 1], NOSE_LOCAL[:, 2]
ncol = np.tile(lin("#5e362f"), (len(NOSE_LOCAL), 1))
ncol *= (1 + 0.25 * smoothstep(-0.02, 0.05, nz_))[:, None]
outline = smoothstep(-0.036, -0.012, ny_)
ncol = ncol * (1 - outline[:, None]) + lin("#2b1a16") * outline[:, None]
nost = np.zeros(len(NOSE_LOCAL), np.float32)
for s in (-1, 1):
    t = np.linspace(0, 1, 16)[:, None]
    a, b, c = np.array([s * 0.030, -0.040]), np.array([s * 0.070, -0.040]), np.array([s * 0.094, 0.004])
    pts = (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c
    d = np.min(np.linalg.norm(np.stack([nx_, nz_], -1)[:, None, :] - pts[None], axis=2), axis=1)
    k = np.argmin(np.linalg.norm(np.stack([nx_, nz_], -1)[:, None, :] - pts[None], axis=2), axis=1) / 15
    wdt = 0.017 * (1 - 0.7 * k) + 0.004
    nost = np.maximum(nost, smoothstep(wdt, wdt * 0.4, d) * (ny_ < -0.01))
groove = smoothstep(0.008, 0.002, np.abs(nx_)) * smoothstep(-0.03, -0.06, nz_)
ncol = ncol * (1 - np.clip(nost + 0.6 * groove, 0, 1)[:, None]) + lin("#0d0807") * np.clip(nost + 0.6 * groove, 0, 1)[:, None]
nm = nose.data
nm.attributes.new("ncol", 'FLOAT_COLOR', 'POINT').data.foreach_set(
    "color", np.concatenate([ncol, np.ones((len(ncol), 1))], 1).astype(np.float32).ravel())
nose_mat, nt, out = new_mat("Nose")
a = nt.nodes.new("ShaderNodeAttribute")
a.attribute_name = "ncol"
b = nt.nodes.new("ShaderNodeBsdfPrincipled")
nt.links.new(O(a, "Color"), I(b, "Base Color"))
I(b, "Roughness").default_value = 0.5
I(b, "Specular IOR Level").default_value = 0.35
vor = nt.nodes.new("ShaderNodeTexVoronoi")
vor.feature = 'DISTANCE_TO_EDGE'
I(vor, "Scale").default_value = 90.0
tc = nt.nodes.new("ShaderNodeTexCoord")
nt.links.new(O(tc, "Object"), I(vor, "Vector"))
bump = nt.nodes.new("ShaderNodeBump")
I(bump, "Strength").default_value = 1.0
I(bump, "Distance").default_value = 0.02
nt.links.new(O(vor, "Distance"), I(bump, "Height"))
nt.links.new(O(bump, "Normal"), I(b, "Normal"))
nt.links.new(b.outputs[0], I(out, "Surface"))
nm.materials.append(nose_mat)

# ---------------------------------------------------------------------------
# whiskers
# ---------------------------------------------------------------------------
log("whiskers")
wh_mat, nt, out = new_mat("Whisker")
b = nt.nodes.new("ShaderNodeBsdfPrincipled")
I(b, "Base Color").default_value = (0.72, 0.70, 0.66, 1)
I(b, "Roughness").default_value = 0.32
I(b, "Transmission Weight").default_value = 0.35
I(b, "Coat Weight").default_value = 0.3
nt.links.new(b.outputs[0], I(out, "Surface"))
wrng = np.random.default_rng(31)


def whisker(root_q, dir_q, length, droop, width):
    cu = bpy.data.curves.new("w", 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = width
    cu.bevel_resolution = 2
    sp = cu.splines.new('POLY')
    n = 18
    sp.points.add(n - 1)
    dir_q = normalize(dir_q)
    for i in range(n):
        t = i / (n - 1)
        q = root_q + dir_q * length * t + np.array([0, 0, -droop * t * t], np.float32)
        w = to_world(q[None])[0]
        sp.points[i].co = (*w.tolist(), 1)
        sp.points[i].radius = (1 - t) ** 1.2 * 0.92 + 0.08
    ob = bpy.data.objects.new("Whisker", cu)
    scene.collection.objects.link(ob)
    cu.materials.append(wh_mat)


row_z = [0.18, 0.05, -0.08, -0.22]
for (rq, row, s) in WROOTS:
    if wrng.uniform() < 0.45:
        continue
    d = np.array([s * 1.0, -0.35 + wrng.normal(0, 0.12), row_z[row] + wrng.normal(0, 0.06)], np.float32)
    L_ = wrng.uniform(1.15, 1.65) * (1.08 - 0.07 * row)
    whisker(rq - np.array([0, 0.005, 0]), d, L_, L_ * wrng.uniform(0.08, 0.2), 0.0030)
for s in (-1, 1):
    for k in range(4):
        root = np.array([s * (0.22 + 0.06 * k), -0.62 + 0.04 * k, 0.27 + 0.01 * k], np.float32)
        d = np.array([s * (0.5 + 0.15 * k), -0.35, 1.0 - 0.12 * k], np.float32)
        whisker(root, d, wrng.uniform(0.45, 0.7), 0.05, 0.003)
    for k in range(2):
        root = np.array([s * 0.80, -0.20 - 0.05 * k, -0.15 - 0.06 * k], np.float32)
        whisker(root, np.array([s, -0.1, 0.1 - 0.2 * k], np.float32), wrng.uniform(0.5, 0.7), 0.06, 0.003)

# ---------------------------------------------------------------------------
# set dressing and render settings
# ---------------------------------------------------------------------------
floor_mat, nt, out = new_mat("Blanket")
b = nt.nodes.new("ShaderNodeBsdfPrincipled")
noi = nt.nodes.new("ShaderNodeTexNoise")
I(noi, "Scale").default_value = 0.8
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color = (0.045, 0.036, 0.028, 1)
ramp.color_ramp.elements[1].color = (0.085, 0.066, 0.050, 1)
nt.links.new(O(noi, "Factor"), ramp.inputs[0])
nt.links.new(ramp.outputs[0], I(b, "Base Color"))
I(b, "Roughness").default_value = 0.9
I(b, "Sheen Weight").default_value = 0.6
wave = nt.nodes.new("ShaderNodeTexWave")
I(wave, "Scale").default_value = 6.0
I(wave, "Distortion").default_value = 4.0
bump = nt.nodes.new("ShaderNodeBump")
I(bump, "Strength").default_value = 0.3
nt.links.new(O(wave, "Factor"), I(bump, "Height"))
nt.links.new(O(bump, "Normal"), I(b, "Normal"))
nt.links.new(b.outputs[0], I(out, "Surface"))
floor.data.materials.append(floor_mat)
wall.data.materials.append(simple_mat("Wall", (0.06, 0.056, 0.05), 1.0))

cam_data.dof.use_dof = True
near_eye = min((to_world(EYES[s][None])[0] for s in (-1, 1)), key=lambda c: np.linalg.norm(c - cam_pos))
cam_data.dof.focus_distance = float(np.linalg.norm(near_eye - cam_pos))
cam_data.dof.aperture_fstop = 0.22

scene.cycles.use_denoising = True
scene.cycles.denoiser = 'OPENIMAGEDENOISE'
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.02
scene.cycles.max_bounces = 8
scene.cycles.diffuse_bounces = 3
scene.cycles.glossy_bounces = 3
scene.cycles.transparent_max_bounces = 16
try:
    scene.cycles_curves.shape = 'RIBBONS' if MODE == "preview" else 'THICK'
except Exception as e:
    log(f"curve shape: {e}")
if "--closeup" in sys.argv:
    hcw = to_world(np.array([[0, -0.6, -0.05]], np.float32))[0]
    cpos = hcw + normalize(cam_pos - hcw) * 6.5
    cam.location = cpos.tolist()
    f2 = normalize(hcw - cpos)
    cam.rotation_euler = (math.atan2(math.hypot(f2[0], f2[1]), -f2[2]), 0, math.atan2(-f2[0], f2[1]))
    cam_data.dof.focus_distance = float(np.linalg.norm(near_eye - cpos))
    cam_data.dof.aperture_fstop = 0.5
if MODE == "preview":
    scene.cycles.samples = 48
    scene.render.resolution_x, scene.render.resolution_y = 800, 1000
else:
    scene.cycles.samples = 160
    scene.render.resolution_x, scene.render.resolution_y = 1200, 1500
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = OUT
if "--debug" in sys.argv:
    deg = bpy.context.evaluated_depsgraph_get()
    for inst in deg.object_instances:
        o = inst.object
        if o.name.startswith("Cat") or o.name.startswith("Fur"):
            print("INSTANCE", o.name, o.type, inst.is_instance)
            if o.type == 'CURVES':
                print("  curves:", len(o.data.curves), "points:", len(o.data.points),
                      [a.name for a in o.data.attributes])
    for n in ng.nodes:
        if getattr(n, "warning_propagation", None) is not None:
            pass
    sys.exit()
log(f"rendering {MODE}")
bpy.ops.render.render(write_still=True)
log("done")
