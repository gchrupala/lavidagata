"""A walking furry tabby, side view, rendered frame by frame with Blender/Cycles.

The body is the signed-distance cat from walk_rig.py. Its rest-pose mesh is
skinned to the bones (soft weights), moved rigidly part by part for each frame
and then projected back onto the posed SDF, so joints keep their volume. Hair
roots sit on the rest mesh (barycentric), so the fur stays put from frame to
frame; strands are built in numpy and handed to Cycles as a hair-curves object.

Usage: python3 walk.py MODE OUTDIR [--frames 0,4,8] [--size N] [--hairs N] [--samples N]
  MODE = clay | fur
Writes OUTDIR/frame_00.png ... with a transparent background, cat facing right.
"""
import math
import os
import sys
import time

import numpy as np
from scipy import ndimage as ndi
from skimage import measure

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import walk_rig as W  # noqa: E402
from walk_rig import (EYE_R, EYES, HC0, HEAD_S, HR0, NOSE_C, head_sdf, normalize, rotx,  # noqa: E402
                      smoothstep, to_head0, to_world0)

ARGS = sys.argv[1:]
MODE = ARGS[0] if ARGS else "clay"
OUTDIR = ARGS[1] if len(ARGS) > 1 else "/tmp/walk"


def opt(name, default):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default


FRAMES = [int(x) for x in opt("--frames", ",".join(str(i) for i in range(W.NFRAMES))).split(",")]
SIZE = int(opt("--size", 480 if MODE == "fur" else 320))
N_HAIR = int(opt("--hairs", 240_000))
SAMPLES = int(opt("--samples", 40 if MODE == "fur" else 16))
os.makedirs(OUTDIR, exist_ok=True)
T0 = time.time()


def log(m):
    print(f"[{time.time() - T0:6.1f}s] {m}", flush=True)


# ---------------------------------------------------------------------------
# rest pose, parts, rest mesh
# ---------------------------------------------------------------------------
J0, SEG0 = W.pose(0.0, rest=True)
PARTS = W.build_parts(SEG0)
PNAMES = [p.name for p in PARTS]


BOX_LO = np.array([-4.8, -1.75, -0.1], np.float32)
BOX_HI = np.array([6.3, 1.75, 8.8], np.float32)


def sdf_mesh(h, B=None):
    """Marching-cubes mesh of the cat SDF (rest pose, or posed with bone transforms B)."""
    n = np.ceil((BOX_HI - BOX_LO) / h).astype(int) + 1
    xs, ys, zs = (BOX_LO[i] + np.arange(n[i]) * h for i in range(3))
    vol = np.empty(n, np.float32)
    step = 6
    for i0 in range(0, n[0], step):
        xx = xs[i0:i0 + step]
        X3, Y3, Z3 = np.meshgrid(xx, ys, zs, indexing="ij")
        p = np.stack([X3, Y3, Z3], -1).reshape(-1, 3).astype(np.float32)
        vol[i0:i0 + len(xx)] = W.cat_sdf(PARTS, p, B).reshape(len(xx), n[1], n[2])
    v, f, _, _ = measure.marching_cubes(vol, 0.0, spacing=(h, h, h))
    v = (v + BOX_LO).astype(np.float32)
    f = f.astype(np.int32)
    # make the winding agree with the outward gradient
    sel = np.arange(0, len(f), max(1, len(f) // 2000))
    c = v[f[sel]].mean(1)
    fn = np.cross(v[f[sel, 1]] - v[f[sel, 0]], v[f[sel, 2]] - v[f[sel, 0]])
    _, g = W.grad(PARTS, c, B)
    if (np.sign((fn * g).sum(1))).mean() < 0:
        f = f[:, ::-1].copy()
    return v, f


H_MC = 0.05 if MODE == "fur" else 0.06
log("rest mesh")
V0, F0 = sdf_mesh(H_MC)
_, N0 = W.grad(PARTS, V0)
N0 = normalize(N0)
log(f"rest mesh: {len(V0)} verts, {len(F0)} tris; bbox {V0.min(0).round(2)} {V0.max(0).round(2)}")


def frame_bones(f):
    J, segs = W.pose(f / W.NFRAMES)
    return W.bone_transforms(J, segs, J0, SEG0)




def head_matrix(B):
    R, a0, a = B["head"]
    M = np.eye(4, dtype=np.float32)
    M[:3, :3] = R
    M[:3, 3] = a - R @ a0
    return M


# ---------------------------------------------------------------------------
# ears (head-local shells, same construction as the sitting cat)
# ---------------------------------------------------------------------------
EAR_W, EAR_H = 0.43, 0.92


def ear_frame(s):
    eh = normalize(np.array([s * 0.40, 0.10, 1.0], np.float32))
    eu = -normalize(np.cross(eh, np.array([0, 1, 0], np.float32)))
    en = -np.cross(eu, eh)
    rot = math.radians(s * 14)
    eu, en = eu * math.cos(rot) + en * math.sin(rot), -eu * math.sin(rot) + en * math.cos(rot)
    return eh, eu, en, np.array([s * 0.50, 0.05, 0.56], np.float32)


def ear_points(s, U, V):
    eh, eu, en, base = ear_frame(s)
    w = EAR_W * (1 - V) ** 0.85 + 0.02
    cup = 1 - U ** 2
    inner = (U * w)[..., None] * eu + (cup * w * 0.85 + 0.06 * V)[..., None] * en + (V * EAR_H)[..., None] * eh
    thick = 0.07 * (1 - V) + 0.025
    outer = inner + (thick * (0.6 + 0.4 * cup))[..., None] * en - (0.015 * U * (1 - V))[..., None] * eu
    outer = outer + (0.015 * V)[..., None] * en
    return inner + base, outer + base


def ear_mesh(s, nu=14, nv=22):
    U, V = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv), indexing="ij")
    inner, outer = ear_points(s, U, V)
    P = to_world0(np.concatenate([inner.reshape(-1, 3), outer.reshape(-1, 3)]))
    off = nu * nv

    def idx(i, j, o=0):
        return o + i * nv + j
    F = []
    for i in range(nu - 1):
        for j in range(nv - 1):
            F.append((idx(i, j), idx(i, j + 1), idx(i + 1, j + 1), idx(i + 1, j)))
            F.append((idx(i, j, off), idx(i + 1, j, off), idx(i + 1, j + 1, off), idx(i, j + 1, off)))
    for j in range(nv - 1):
        for i, sgn in ((0, 1), (nu - 1, -1)):
            a, b = idx(i, j), idx(i, j + 1)
            c, d = idx(i, j + 1, off), idx(i, j, off)
            F.append((a, d, c, b) if sgn > 0 else (a, b, c, d))
    for i in range(nu - 1):
        j = nv - 1
        F.append((idx(i, j), idx(i, j, off), idx(i + 1, j, off), idx(i + 1, j)))
    inner_flag = np.concatenate([np.ones(off, bool), np.zeros(off, bool)])
    return P.astype(np.float32), F, inner_flag, np.concatenate([U.ravel(), U.ravel()]), np.concatenate([V.ravel(), V.ravel()])


# ---------------------------------------------------------------------------
# Blender scene
# ---------------------------------------------------------------------------
import bpy  # noqa: E402
from mathutils import Matrix  # noqa: E402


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
    me.from_pydata(verts.tolist(), [], [list(map(int, f)) for f in faces])
    me.update()
    if smooth:
        me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


def new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    return m, nt, nt.nodes.new("ShaderNodeOutputMaterial")


def principled(name, rgb, rough=0.5):
    m, nt, out = new_mat(name)
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    I(b, "Base Color").default_value = (*rgb, 1)
    I(b, "Roughness").default_value = rough
    nt.links.new(b.outputs[0], I(out, "Surface"))
    return m


def set_mesh_colour(me, col):
    rgba = np.concatenate([col, np.ones((len(col), 1), np.float32)], 1)
    me.attributes.new("fcol", 'FLOAT_COLOR', 'POINT').data.foreach_set("color", rgba.astype(np.float32).ravel())


cat_ob = mesh_object("Cat", V0, F0)
head_rig = bpy.data.objects.new("HeadRig", None)
scene.collection.objects.link(head_rig)


def head_child(ob):
    ob.parent = head_rig
    ob.matrix_parent_inverse.identity()


ears = [ear_mesh(s) for s in (-1, 1)]
ear_obs = []
for (ev, ef, _, _, _), s in zip(ears, (-1, 1)):
    eo = mesh_object(f"Ear{s}", ev, ef)
    head_child(eo)
    ear_obs.append(eo)

# eyes
RE = EYE_R * HEAD_S
eye_obs = []
for s in (-1, 1):
    c = to_world0(EYES[s][None])[0]
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=RE, location=c.tolist())
    eb = bpy.context.active_object
    eb.name = f"Eye{s}"
    eb.data.shade_smooth()
    gaze = normalize(HR0 @ np.array([0, -1, 0.02], np.float32) + np.array([0, -0.15, 0], np.float32))
    eb.rotation_euler = (-math.asin(float(np.clip(gaze[2], -1, 1))), 0, math.atan2(gaze[0], -gaze[1]))
    head_child(eb)
    eye_obs.append(eb)

# nose leather
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=1.0)
nose = bpy.context.active_object
nose.name = "Nose"
nv_ = np.array([v.co[:] for v in nose.data.vertices], np.float32)
x, y, z = nv_[:, 0] * 0.138, nv_[:, 1] * 0.065, nv_[:, 2] * 0.095
zn = z / 0.095
x = x * np.where(zn < 0, 1 + zn * 0.62, 1 - 0.08 * zn)
z = np.minimum(z, 0.066 + 0.02 * (1 - (x / 0.138) ** 2))
y = np.maximum(y, -0.050 + 0.10 * (x ** 2 + z ** 2))
nw = to_world0(W.head_warp(np.stack([x, y, z], -1) @ rotx(math.radians(14)).T + NOSE_C))
for v, co in zip(nose.data.vertices, nw):
    v.co = co.tolist()
nose.data.shade_smooth()
NOSE_LOCAL = np.stack([x, y, z], -1)
head_child(nose)

# camera: orthographic side view, a few degrees above the floor
CX, CZ, ORTHO, ELEV = 0.70, 4.05, 11.6, math.radians(7)
cam_data = bpy.data.cameras.new("Cam")
cam_data.type = 'ORTHO'
cam_data.ortho_scale = ORTHO
cam_data.clip_end = 200
cam = bpy.data.objects.new("Cam", cam_data)
scene.collection.objects.link(cam)
cam.location = (CX, -40 * math.cos(ELEV), CZ + 40 * math.sin(ELEV))
cam.rotation_euler = (math.pi / 2 - ELEV, 0, 0)
scene.camera = cam


def add_area(name, loc, size, energy, color, look_at=(0.8, 0, 3.8)):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.energy = energy
    ld.color = color
    ld.size = size
    lo = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(lo)
    lo.location = loc
    d = normalize(np.array(look_at, np.float32) - np.array(loc, np.float32))
    lo.rotation_euler = (math.atan2(math.hypot(d[0], d[1]), -d[2]), 0, math.atan2(-d[0], d[1]))


add_area("Key", (-7.0, -11.0, 12.0), 8.0, 5200, (1.0, 0.95, 0.88))
add_area("Rim", (6.0, 10.0, 9.0), 5.0, 3200, (1.0, 0.88, 0.74))
add_area("Fill", (3.0, -15.0, 3.0), 9.0, 900, (0.86, 0.9, 1.0))
world = bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.20, 0.19, 0.17, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.35

bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
floor = bpy.context.active_object
floor.is_shadow_catcher = True

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.render.film_transparent = True
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.resolution_x = scene.render.resolution_y = SIZE
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.denoiser = 'OPENIMAGEDENOISE'
scene.cycles.max_bounces = 6
scene.cycles.transparent_max_bounces = 16


def build_mesh(name, v, f):
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(v))
    me.vertices.foreach_set("co", v.astype(np.float32).ravel())
    me.loops.add(f.size)
    me.loops.foreach_set("vertex_index", f.astype(np.int32).ravel())
    me.polygons.add(len(f))
    me.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, dtype=np.int32))
    me.update(calc_edges=True)
    me.shade_smooth()
    return me


def set_skin(B, mats, col_fn=None):
    """Re-mesh the posed SDF and swap it into the cat object."""
    v, f = sdf_mesh(H_MC, B)
    me = build_mesh("CatSkin", v, f)
    for m in mats:
        me.materials.append(m)
    if col_fn is not None:
        set_mesh_colour(me, col_fn(v))
    old = cat_ob.data
    cat_ob.data = me
    bpy.data.meshes.remove(old)
    return v


def render_frames(per_frame):
    for f in FRAMES:
        t = time.time()
        B = frame_bones(f)
        per_frame(f, B)
        scene.render.filepath = os.path.join(OUTDIR, f"frame_{f:02d}.png")
        bpy.ops.render.render(write_still=True)
        log(f"frame {f} ({time.time() - t:.1f}s)")


if MODE == "clay":
    clay = principled("Clay", (0.55, 0.45, 0.36), 0.6)
    for ob in [cat_ob, nose] + ear_obs + eye_obs:
        ob.data.materials.append(clay)

    def clay_frame(f, B):
        set_skin(B, [clay])
        head_rig.matrix_world = Matrix(head_matrix(B).tolist())
    render_frames(clay_frame)
    log("done")
    sys.exit()

# ---------------------------------------------------------------------------
# fur attributes (rest space)
# ---------------------------------------------------------------------------


def noise3(p, scale, seed=0):
    g = np.random.default_rng(seed).standard_normal((48, 48, 48)).astype(np.float32)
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
    best = np.full(len(p), 1e9, np.float32)
    seg = np.diff(pts, axis=0)
    for i in range(len(seg)):
        w = p - pts[i]
        t = np.clip((w @ seg[i]) / (seg[i] @ seg[i]), 0, 1)
        best = np.minimum(best, np.linalg.norm(w - np.outer(t, seg[i]), axis=1))
    return best


def band(phase, width=0.28, sharp=0.12):
    c = 0.5 + 0.5 * np.cos(2 * np.pi * phase)
    return smoothstep(1 - width, 1 - width + sharp, c)


# whisker roots on the pads (head-local), projected onto the head surface
WROOTS = []
_srng = np.random.default_rng(21)
for s in (-1, 1):
    for row, (zz, n_) in enumerate([(-0.30, 4), (-0.34, 5), (-0.38, 5), (-0.42, 4)]):
        for k in range(n_):
            xx = s * (0.10 + 0.045 * k + _srng.uniform(-0.01, 0.01))
            zr = zz - 0.009 * k
            yy = -0.95
            for _ in range(20):
                yy += float(head_sdf(np.array([[xx, yy, zr]], np.float32))[0]) / HEAD_S
            WROOTS.append((np.array([xx, yy, zr], np.float32), row, s))
MOUTH = [np.array([[0, -0.93, -0.27], [0, -0.92, -0.39]], np.float32)]
for s in (-1, 1):
    t = np.linspace(0, 1, 12)[:, None]
    a, b, c = np.array([0, -0.92, -0.39]), np.array([s * 0.09, -0.90, -0.47]), np.array([s * 0.21, -0.80, -0.44])
    MOUTH.append(((1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c).astype(np.float32))

C_GROUND, C_WARM, C_DARK = lin("#7d6650"), lin("#957049"), lin("#17120e")
C_CREAM, C_WHITE = lin("#d9ccb6"), lin("#efebe4")
TAIL_PARTS = [j for j, p in enumerate(PARTS) if p.tag == "tail"]


def fur_attributes(P, N):
    n = len(P)
    D = W.eval_parts(PARTS, P)
    M = np.maximum(np.stack([D[k] for k in PNAMES], 1), 0)
    Ws = np.exp(-(M - M.min(1, keepdims=True)) / 0.10)
    Ws /= Ws.sum(1, keepdims=True)
    tagw = {}
    for j, pt in enumerate(PARTS):
        tagw[pt.tag] = tagw.get(pt.tag, 0) + Ws[:, j]
    T = lambda t: tagw.get(t, np.zeros(n, np.float32))  # noqa: E731
    wH, wTail, wPaw, wThigh = T("head"), T("tail"), T("paw"), T("thigh")
    wLeg = T("leg") + T("upperarm")
    wTorso = T("torso") + T("belly") + T("chestfront") + T("neck") + wThigh
    # tail parameter 0..1 from the base
    tail_t = np.zeros(n, np.float32)
    for k, j in enumerate(TAIL_PARTS):
        a, b = PARTS[j].seg
        t = np.clip(((P - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
        tail_t += Ws[:, j] * (k + t) / len(TAIL_PARTS)
    tail_t = tail_t / np.maximum(wTail, 1e-6)

    # --- growth direction ---
    comb = np.zeros((n, 3), np.float32)
    for j, pt in enumerate(PARTS):
        if pt.comb is not None:
            comb += Ws[:, j:j + 1] * pt.comb
    Q = W.head_unwarp(to_head0(P))
    N0h = np.array([0, -0.97, -0.15], np.float32)
    ch = normalize(Q - N0h)
    fore = smoothstep(0.10, 0.35, Q[:, 2])[:, None]
    ch = normalize(ch + fore * np.array([0, 0.9, 0.5], np.float32))
    cheek = (smoothstep(0.40, 0.70, np.abs(Q[:, 0])) * smoothstep(0.25, -0.05, Q[:, 2]))[:, None]
    ch = normalize(ch + cheek * np.stack([np.sign(Q[:, 0]) * 0.4, np.full(n, 0.9), np.full(n, -0.6)], -1))
    jaw = smoothstep(-0.40, -0.55, Q[:, 2])[:, None]
    ch = normalize(ch + jaw * np.array([0, 0.3, -1.0], np.float32) * 1.5)
    for s in (-1, 1):
        we = np.exp(-(np.linalg.norm(Q - EYES[s], axis=1) / 0.24) ** 2)[:, None]
        ch = normalize(ch + 2.0 * we * normalize(Q - EYES[s] - np.array([0, 0, 0.03])))
    comb = normalize(comb + wH[:, None] * (ch @ HR0.T))

    # --- length ---
    top = smoothstep(0.3, 0.8, N[:, 2])
    under = smoothstep(-0.2, -0.65, N[:, 2])
    flen = (0.30 - 0.04 * top + 0.06 * under) * (T("torso") + T("neck")) + 0.36 * T("belly") + 0.36 * T("chestfront")
    flen += (0.30 + 0.08 * smoothstep(0.0, -0.6, N[:, 0])) * wThigh
    flen += 0.22 * T("upperarm") + 0.15 * T("leg") + 0.07 * wPaw + 0.32 * wTail
    fh = np.full(n, 0.085, np.float32)
    fh = np.where(Q[:, 2] > 0.2, 0.09, fh)
    fh += 0.16 * cheek[:, 0] + 0.13 * jaw[:, 0] + 0.06 * smoothstep(0.0, 0.5, Q[:, 1])
    muz = smoothstep(-0.55, -0.75, Q[:, 1]) * smoothstep(0.15, -0.05, Q[:, 2]) * smoothstep(0.38, 0.2, np.abs(Q[:, 0]))
    fh = fh * (1 - muz) + 0.05 * muz
    bridge = smoothstep(-0.6, -0.8, Q[:, 1]) * smoothstep(0.14, 0.05, np.abs(Q[:, 0])) * smoothstep(-0.2, 0.0, Q[:, 2])
    fh = fh * (1 - bridge) + 0.04 * bridge
    flen = flen + fh * wH
    lift = 0.22 + 0.25 * cheek[:, 0] * wH + 0.15 * (T("chestfront") + T("belly")) + 0.12 * wTail

    # --- density, with bare eyes / nose / mouth / soles ---
    dens = np.clip(0.30 / flen, 0.8, 7.0)
    eye_d = np.full(n, 9.0, np.float32)
    for s in (-1, 1):
        eye_d = np.minimum(eye_d, np.linalg.norm(P - to_world0(EYES[s][None])[0], axis=1) - RE)
    dens = np.where(eye_d < 0.028, 0.0, dens)
    flen = np.where(eye_d < 0.12, np.minimum(flen, 0.025 + 0.4 * np.clip(eye_d - 0.035, 0, None)), flen)
    nose_d = np.linalg.norm((Q - NOSE_C) / np.array([0.15, 0.10, 0.11]), axis=1)
    dens = np.where(nose_d < 1.0, 0.0, dens)
    flen = np.where(nose_d < 1.5, np.minimum(flen, 0.03), flen)
    dmouth = np.full(n, 9.0, np.float32)
    for mp in MOUTH:
        dmouth = np.minimum(dmouth, seg_dist(Q * np.array([1, 0, 1], np.float32), mp * np.array([1, 0, 1], np.float32)))
    dmouth = np.where((Q[:, 1] < -0.55) & (wH > 0.5), dmouth, 9.0)
    dens = np.where(dmouth < 0.010, 0.0, dens)
    flen = np.where(dmouth < 0.05, np.minimum(flen, 0.035), flen)
    dens = np.where((P[:, 2] < 0.06) | ((N[:, 2] < -0.6) & (wPaw > 0.5)), 0.0, dens)

    # --- colour: brown mackerel tabby ---
    n1, n2, n3 = fbm3(P, 1.2, 1), fbm3(P, 0.35, 7), fbm3(P, 0.12, 13, 2)
    mixw = np.clip(0.4 + 0.3 * n1, 0, 1)[:, None]
    col = C_GROUND * (1 - mixw) + C_WARM * mixw
    col *= (1 + 0.12 * n2)[:, None]
    side = smoothstep(0.12, 0.45, np.abs(N[:, 1])) * smoothstep(2.9, 3.5, P[:, 2] - 0.15 * n1)
    ph = P[:, 0] * 1.7 - 0.28 * (P[:, 2] - 4.3) + 0.30 * n2 + 0.15 * n1 + 0.06 * np.sin(P[:, 2] * 3.1)
    body_sides = (T("torso") + wThigh + T("belly")) * side
    stripes = band(ph, 0.19, 0.09) * body_sides * (1 - 0.65 * smoothstep(0.45, 1.2, n3 + n2))
    spine = smoothstep(0.34, 0.10, np.abs(P[:, 1] + 0.05 * n2)) * smoothstep(0.35, 0.75, N[:, 2])
    stripes = np.maximum(stripes, 0.9 * spine * (T("torso") + T("neck")) * smoothstep(-2.9, -2.2, P[:, 0]))
    neckl = smoothstep(0.15, 0.55, N[:, 0]) * (T("chestfront") + T("neck"))
    stripes = np.maximum(stripes, 0.8 * band(P[:, 2] * 1.7 + 0.15 * n2, 0.24) * neckl * smoothstep(3.2, 3.8, P[:, 2]))
    stripes = np.maximum(stripes, 0.75 * band(P[:, 2] * 2.3 + 0.25 * n2, 0.22) * wLeg * smoothstep(0.8, 1.3, P[:, 2])
                         * (1 - 0.55 * smoothstep(0.4, 1.1, n3 + n2)))
    # dark heel stripe up the back of each hind foot
    wMet = sum(Ws[:, j] for j, pt in enumerate(PARTS) if pt.name.startswith("metH"))
    stripes = np.maximum(stripes, 0.85 * wMet * smoothstep(-0.2, -0.55, N[:, 0]))
    stripes = np.maximum(stripes, 0.95 * band(tail_t * 6.5 + 0.05 * n2, 0.40) * wTail)
    stripes = np.maximum(stripes, wTail * smoothstep(0.86, 0.95, tail_t))
    phi = np.arctan2(Q[:, 0], Q[:, 2] + 0.9)
    fz = smoothstep(0.12, 0.30, Q[:, 2]) * smoothstep(0.62, 0.40, np.abs(Q[:, 0]))
    stripes = np.maximum(stripes, 0.85 * band(phi * 5.2 + 0.08 * n2, 0.16, 0.08) * fz * wH * smoothstep(0.4, -0.2, Q[:, 1] - Q[:, 2] * 0.5))
    skull = smoothstep(0.35, 0.6, Q[:, 2]) * smoothstep(-0.3, 0.2, Q[:, 1])
    stripes = np.maximum(stripes, 0.85 * band(Q[:, 0] * 2.6 + 0.15 * n2, 0.22) * skull * wH)
    cl = smoothstep(0.42, 0.62, np.abs(Q[:, 0])) * smoothstep(0.15, 0.0, Q[:, 2]) * smoothstep(-0.55, -0.35, Q[:, 2])
    stripes = np.maximum(stripes, 0.9 * band(Q[:, 2] * 3.6 - Q[:, 1] * 0.9 + 0.1 * n2, 0.22) * cl * wH)
    col = col * (1 - stripes[:, None]) + C_DARK * stripes[:, None]

    pads = smoothstep(-0.62, -0.78, Q[:, 1]) * smoothstep(-0.12, -0.25, Q[:, 2]) * smoothstep(0.34, 0.20, np.abs(Q[:, 0])) * wH
    chin = smoothstep(-0.42, -0.55, Q[:, 2]) * smoothstep(0.30, 0.12, np.abs(Q[:, 0])) * smoothstep(-0.3, -0.55, Q[:, 1]) * wH
    light = np.maximum(0.95 * pads, chin)
    light = np.maximum(light, 0.35 * smoothstep(0.12, 0.05, eye_d) * smoothstep(0.03, 0.05, eye_d) * wH)
    light = np.maximum(light, 0.55 * under * (T("torso") + T("belly") + T("chestfront") + wThigh))
    light = np.maximum(light, 0.45 * smoothstep(0.3, 0.8, N[:, 0]) * T("chestfront") * smoothstep(3.6, 2.8, P[:, 2]))
    light = np.maximum(light, 0.22 * wPaw)
    light = np.maximum(light, 0.45 * jaw[:, 0] * wH)
    light *= np.clip(1 + 0.25 * n2, 0, 1.2)
    col = col * (1 - light[:, None]) + C_CREAM * light[:, None]
    white = np.clip(1.2 * chin + 0.6 * pads, 0, 1)
    col = col * (1 - white[:, None]) + C_WHITE * white[:, None]
    col = np.where((eye_d < 0.032)[:, None], lin("#0c0907"), col)
    mouthc = smoothstep(0.016, 0.006, dmouth)
    col = col * (1 - mouthc[:, None]) + lin("#140c0a") * mouthc[:, None]
    spots = np.zeros(n, np.float32)
    for rq, _, _ in WROOTS:
        spots = np.maximum(spots, smoothstep(0.014, 0.006, np.linalg.norm(Q - rq, axis=1)) * wH)
    col = col * (1 - 0.8 * spots[:, None]) + lin("#2a1e18") * 0.8 * spots[:, None]
    tick = np.clip((1 - stripes) * (1 - light) * (1 - white), 0, 1)
    return dict(comb=comb, flen=flen.astype(np.float32), lift=lift.astype(np.float32), dens=dens.astype(np.float32),
                col=np.clip(col, 0, 1).astype(np.float32), tick=tick.astype(np.float32))


log("fur attributes (vertices)")
AV = fur_attributes(V0, N0)


set_mesh_colour(cat_ob.data, AV["col"])

# ---------------------------------------------------------------------------
# hair roots
# ---------------------------------------------------------------------------
rng = np.random.default_rng(7)
tri = V0[F0]
area = 0.5 * np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1)
fw = area * AV["dens"][F0].mean(1)
N_EAR = int(N_HAIR * 0.025)
N_BODY = N_HAIR - N_EAR
RF = rng.choice(len(F0), N_BODY, p=fw / fw.sum())
r1, r2 = rng.random(N_BODY), rng.random(N_BODY)
su = np.sqrt(r1)
BARY = np.stack([1 - su, su * (1 - r2), su * r2], 1).astype(np.float32)
RP0 = (V0[F0[RF]] * BARY[..., None]).sum(1)
RN0 = normalize((N0[F0[RF]] * BARY[..., None]).sum(1))
log("fur attributes (roots)")
AR = fur_attributes(RP0, RN0)
IDX_R, W_R = W.part_weights(PARTS, RP0)
JIT = rng.uniform(-1, 1, (N_BODY, 3)).astype(np.float32) * 0.22
WAVE = (np.stack([fbm3(RP0, 0.45, 31 + k, 2) for k in range(3)], 1) * 0.45).astype(np.float32)
LENF = rng.uniform(0.65, 1.25, N_BODY).astype(np.float32)
EXTRA0 = JIT + WAVE
log(f"{N_BODY} body roots")

# ear hair: built once in rest space, moved rigidly with the head
ear_pts, ear_dirs, ear_len, ear_col, ear_tick, ear_n = [], [], [], [], [], []
for s in (-1, 1):
    eh = normalize(np.array([s * 0.40, 0.10, 1.0], np.float32))
    m = N_EAR // 2
    U = rng.uniform(-1, 1, m * 3)
    V = rng.uniform(0, 1, m * 3)
    keep = rng.random(m * 3) < (1 - V) ** 0.85
    U, V = U[keep][:m], V[keep][:m]
    inner, outer = ear_points(s, U, V)
    is_in = rng.random(len(U)) < 0.35
    medial = smoothstep(0.15, 0.75, -s * U)
    furn = medial * smoothstep(0.62, 0.25, V)
    rim = smoothstep(0.78, 0.95, np.abs(U))
    ok = ~is_in | (rng.random(len(U)) < np.clip(furn + rim, 0, 1))
    root = np.where(is_in[:, None], inner, outer)[ok]
    nrm = normalize(np.where(is_in[:, None], inner - outer, outer - inner))[ok]
    dirv = normalize(eh + nrm * 0.35 + rng.uniform(-0.2, 0.2, (len(root), 3)))
    L = np.where(is_in, 0.10 + 0.05 * furn, 0.07)[ok]
    c = np.where(is_in[:, None], np.tile(C_CREAM * 0.8, (len(U), 1)),
                 np.tile(C_GROUND, (len(U), 1)) * (1 - 0.6 * smoothstep(0.75, 1.0, V))[:, None])[ok]
    ear_pts.append(to_world0(root))
    ear_dirs.append(dirv @ HR0.T)
    ear_n.append(nrm @ HR0.T)
    ear_len.append(L)
    ear_col.append(c)
    ear_tick.append(np.where(is_in, 0.0, 1.0)[ok])
for (ev, ef, inner_flag, eu_, ev_), s in zip(ears, (-1, 1)):
    medial = smoothstep(0.15, 0.75, -s * eu_)
    furn = medial * smoothstep(0.62, 0.25, ev_)
    skin = lin("#a8786e") * ((0.30 + 0.70 * np.abs(eu_) ** 0.8) * (0.45 + 0.55 * ev_))[:, None]
    skin = skin * (1 - 0.6 * furn[:, None]) + C_GROUND * 1.3 * furn[:, None]
    ecol = np.where(inner_flag[:, None], skin, np.tile(C_GROUND, (len(ev), 1)))
    set_mesh_colour(bpy.data.objects[f"Ear{s}"].data, ecol.astype(np.float32))
EAR_ROOT = np.concatenate(ear_pts)
EAR_DIR = normalize(np.concatenate(ear_dirs))
EAR_N = normalize(np.concatenate(ear_n))
EAR_LEN = np.concatenate(ear_len).astype(np.float32)
N_EAR = len(EAR_ROOT)

NSEG = 5
TS = np.linspace(0, 1, NSEG).astype(np.float32)


def strands(root, d, nrm, L):
    """Points of slightly drooping strands: (n, NSEG, 3)."""
    bend = normalize(-nrm + (nrm * d).sum(1, keepdims=True) * d)
    return (root[:, None] + L[:, None, None] * (TS[None, :, None] * d[:, None]
            + 0.22 * TS[None, :, None] ** 2 * bend[:, None]))


EAR_STRANDS0 = strands(EAR_ROOT, EAR_DIR, EAR_N, EAR_LEN)


def body_strands(B):
    root, c = W.transport(PARTS, B, RP0, IDX_R, W_R, vec=AR["comb"])
    root, nrm = W.project(PARTS, root, B, iters=2)
    _, e = W.transport(PARTS, B, RP0, IDX_R, W_R, vec=EXTRA0)
    tp = normalize(c - (c * nrm).sum(1, keepdims=True) * nrm)
    d = normalize(tp + nrm * AR["lift"][:, None] + e)
    dn = (d * nrm).sum(1, keepdims=True)
    d = normalize(d + nrm * np.clip(0.08 - dn, 0, None))
    return root, strands(root, d, nrm, AR["flen"] * LENF)


# ---------------------------------------------------------------------------
# materials
# ---------------------------------------------------------------------------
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
I(hb, "Roughness").default_value = 0.36
I(hb, "Radial Roughness").default_value = 0.45
I(hb, "Coat").default_value = 0.08
nt.links.new(hb.outputs[0], I(out, "Surface"))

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
for ob in [cat_ob] + ear_obs:
    ob.data.materials.append(skin_mat)

# eyes: generated iris + glossy cornea
from PIL import Image  # noqa: E402

IRIS_PNG = os.path.join(OUTDIR, "iris.png")


def make_iris(path, n=256, seed=5):
    r_ = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    u = (xx / (n - 1)) * 2 - 1
    v = 1 - (yy / (n - 1)) * 2
    rn = np.sqrt(u * u + v * v) / 0.88
    ph = np.arctan2(v, u)

    def pnoise(nf):
        vals = r_.standard_normal(nf + 1).astype(np.float32)
        vals[-1] = vals[0]
        x = (ph / (2 * np.pi) % 1) * nf
        i0 = np.floor(x).astype(int)
        f = x - i0
        f = f * f * (3 - 2 * f)
        return vals[i0] * (1 - f) + vals[np.minimum(i0 + 1, nf)] * f

    def hx(h):
        return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
    t = smoothstep(0.30, 0.97, rn)
    base = hx("#c48b34") * (1 - smoothstep(0, 0.45, t))[..., None] + hx("#a9a044") * smoothstep(0, 0.45, t)[..., None]
    base = base * (1 - smoothstep(0.45, 1, t))[..., None] + hx("#65863a") * smoothstep(0.45, 1, t)[..., None]
    img = base * (1 + 0.3 * pnoise(90))[..., None]
    lim = smoothstep(0.86, 1.0, rn)[..., None]
    img = img * (1 - lim) + hx("#26301a") * lim
    pq = (np.abs(u) / 0.20) ** 2 + (np.abs(v) / 0.60) ** 1.8
    pupil = smoothstep(1.10, 0.90, pq)[..., None]
    img = img * (1 - pupil) + 0.01 * pupil
    img *= (0.5 + 0.5 * smoothstep(0.85, 0.15, v))[..., None]
    scl = smoothstep(1.0, 1.04, rn)[..., None]
    img = img * (1 - scl) + hx("#7a735a") * scl
    Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).save(path)


make_iris(IRIS_PNG)
iris_img = bpy.data.images.load(IRIS_PNG)
iris_img.pack()
eye_mat, nt, out = new_mat("Eye")
tc = nt.nodes.new("ShaderNodeTexCoord")
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
nt.links.new(O(tc, "Object"), sep.inputs[0])
cxyz = nt.nodes.new("ShaderNodeCombineXYZ")
for axis, dst in (("X", "X"), ("Z", "Y")):
    mm = nt.nodes.new("ShaderNodeMath")
    mm.operation = 'MULTIPLY_ADD'
    mm.inputs[1].default_value = 0.5 / RE
    mm.inputs[2].default_value = 0.5
    nt.links.new(O(sep, axis), mm.inputs[0])
    nt.links.new(mm.outputs[0], I(cxyz, dst))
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
I(gl, "Roughness").default_value = 0.03
fr = nt.nodes.new("ShaderNodeFresnel")
I(fr, "IOR").default_value = 1.6
mx = nt.nodes.new("ShaderNodeMixShader")
nt.links.new(fr.outputs[0], mx.inputs[0])
nt.links.new(tr.outputs[0], mx.inputs[1])
nt.links.new(gl.outputs[0], mx.inputs[2])
nt.links.new(mx.outputs[0], I(out, "Surface"))
for eo in eye_obs:
    for v in eo.data.vertices:
        if v.co.y < -0.64 * RE:
            v.co.y = -0.64 * RE
    eo.data.materials.append(eye_mat)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=RE * 1.005)
    co = bpy.context.active_object
    co.name = eo.name + "Cornea"
    co.data.shade_smooth()
    co.data.materials.append(cornea_mat)
    co.parent = eo
    co.matrix_parent_inverse.identity()

# nose
nx_, ny_, nz_ = NOSE_LOCAL[:, 0], NOSE_LOCAL[:, 1], NOSE_LOCAL[:, 2]
ncol = np.tile(lin("#5e362f"), (len(NOSE_LOCAL), 1))
outline = smoothstep(-0.036, -0.012, ny_)
ncol = ncol * (1 - outline[:, None]) + lin("#2b1a16") * outline[:, None]
nm = nose.data
nm.attributes.new("ncol", 'FLOAT_COLOR', 'POINT').data.foreach_set(
    "color", np.concatenate([ncol, np.ones((len(ncol), 1))], 1).astype(np.float32).ravel())
nose_mat, nt, out = new_mat("Nose")
a = nt.nodes.new("ShaderNodeAttribute")
a.attribute_name = "ncol"
b = nt.nodes.new("ShaderNodeBsdfPrincipled")
nt.links.new(O(a, "Color"), I(b, "Base Color"))
I(b, "Roughness").default_value = 0.45
nt.links.new(b.outputs[0], I(out, "Surface"))
nm.materials.append(nose_mat)

# whiskers
wh_mat = principled("Whisker", (0.75, 0.73, 0.69), 0.35)
wrng = np.random.default_rng(31)


def whisker(root_q, dir_q, length, droop, width):
    cu = bpy.data.curves.new("w", 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = width
    cu.bevel_resolution = 1
    sp = cu.splines.new('POLY')
    n = 12
    sp.points.add(n - 1)
    dir_q = normalize(dir_q)
    for i in range(n):
        t = i / (n - 1)
        q = root_q + dir_q * length * t + np.array([0, 0, -droop * t * t], np.float32)
        sp.points[i].co = (*to_world0(W.head_warp(q[None]))[0].tolist(), 1)
        sp.points[i].radius = (1 - t) ** 1.2 * 0.92 + 0.08
    ob = bpy.data.objects.new("Whisker", cu)
    scene.collection.objects.link(ob)
    cu.materials.append(wh_mat)
    head_child(ob)


row_z = [0.18, 0.05, -0.08, -0.22]
for (rq, row, s) in WROOTS:
    if wrng.uniform() < 0.55:
        continue
    d = np.array([s * 1.0, -0.35 + wrng.normal(0, 0.12), row_z[row] + wrng.normal(0, 0.06)], np.float32)
    L_ = wrng.uniform(1.15, 1.6) * (1.08 - 0.07 * row)
    whisker(rq - np.array([0, 0.005, 0]), d, L_, L_ * wrng.uniform(0.08, 0.2), 0.006)

# ---------------------------------------------------------------------------
# hair curves object
# ---------------------------------------------------------------------------
NC = N_BODY + N_EAR
fur = bpy.data.hair_curves.new("Fur")
fur.add_curves([NSEG] * NC)
R_ROOT = float(opt("--radius", 0.0065))
rad = np.tile(R_ROOT * (1 - 0.8 * TS), NC).astype(np.float32)
(fur.attributes.get("radius") or fur.attributes.new("radius", 'FLOAT', 'POINT')).data.foreach_set("value", rad)
cols = np.concatenate([AR["col"], np.concatenate(ear_col).astype(np.float32)])
fur.attributes.new("fcol", 'FLOAT_COLOR', 'CURVE').data.foreach_set(
    "color", np.concatenate([cols, np.ones((NC, 1), np.float32)], 1).ravel())
fur.attributes.new("tick", 'FLOAT', 'CURVE').data.foreach_set(
    "value", np.concatenate([AR["tick"], np.concatenate(ear_tick)]).astype(np.float32))
fur.materials.append(hair_mat)
fur_ob = bpy.data.objects.new("Fur", fur)
scene.collection.objects.link(fur_ob)
try:
    scene.cycles_curves.shape = opt("--shape", 'THICK')
except Exception as e:  # noqa: BLE001
    log(f"curve shape: {e}")


from scipy.spatial import cKDTree  # noqa: E402


def fur_frame(f, B):
    Mh = head_matrix(B)
    head_rig.matrix_world = Matrix(Mh.tolist())
    roots, bs = body_strands(B)
    tree = cKDTree(roots)
    set_skin(B, [skin_mat], lambda v: AR["col"][tree.query(v)[1]])
    es = EAR_STRANDS0 @ Mh[:3, :3].T + Mh[:3, 3]
    fur.position_data.foreach_set("vector", np.concatenate([bs, es]).astype(np.float32).ravel())
    fur.update_tag()


log(f"rendering {len(FRAMES)} frames at {SIZE}px, {NC} hairs, {SAMPLES} samples")
render_frames(fur_frame)
log("done")
