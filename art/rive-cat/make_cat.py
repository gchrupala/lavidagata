"""Build a rigged, animated 2D tabby as a Rive file (cat-walk.riv).

Usage: python3 make_cat.py OUT.riv [coat]

The cat is a cutout rig: each leg is a chain of Rive nodes (thigh/upper arm,
shin/forearm, foot, toes) whose rotations are keyed, so pieces rotate at their
joints. The joint angles come from the gait solver of the Blender walk cycle
(../blender-cat/walk_rig.py): a lateral-sequence walk with the paws planted
during stance (two-bone IK) and keyed swing poses. The tail is one path whose
vertices are keyed every frame. Markings are separate shapes clipped to the
piece they sit on, so the coat colours are a handful of fills.

Artboard: 200 x 200, cat facing right, ground at y = 184 (like the game's SVG cats).
Animation "walk": one stride cycle, 1 s at speed 1, looping.
"""
import math
import sys

import numpy as np

sys.path.insert(0, __file__.rsplit("/", 2)[0] + "/blender-cat")
sys.path.insert(0, __file__.rsplit("/", 1)[0])
import walk_rig as W  # noqa: E402
from riv import Riv, color  # noqa: E402

# Hind leg proportions for the 2D cat. The 3D rig's femur was long and its tibia
# short, which put the knee low, below the belly, with the shin lying almost flat;
# here the knee rides up at the flank and the shin slopes down to a clear hock.
W.L_FEM, W.L_TIB = 1.42, 1.92
# The front wrist folds less in the swing than in the 3D rig (-150), so the paw does not
# flip right over.
W.SWING_MID["F"] = (W.SWING_MID["F"][0], -130.0)
CURL = {"H": 0.15, "F": 0.10}             # toe bend (radians) while a paw is carried
KT = W.L_TIB / 1.75                       # the shin outline was drawn for a 1.75 tibia

S, OX, GY = 16.0, 90.0, 184.0       # px per rig unit, x of rig origin, ground line
FPS, DUR, KEY_EVERY = 60, 60, 2      # one cycle per second at speed 1

COATS = {
    "tabbyBrown": dict(base="#a5825f", top="#8a6a4b", belly="#e4d1b0", stripe="#4f3a29",
                       nose="#b9786d", eye="#b5c23f"),
    "tabbyGrey": dict(base="#aeaeaa", top="#8f8f8b", belly="#e6e4de", stripe="#575755",
                      nose="#c98c90", eye="#b5c23f"),
    "tabbyGinger": dict(base="#eda05a", top="#d6863f", belly="#f6dfc0", stripe="#c4692a",
                        nose="#d98a86", eye="#d9a62e"),
}
LINE = "#3a2a1e"
LINE_MIX = 0.30          # outlines are LINE mixed into the fur colour, opaque


def mix(a, b, t):
    pa = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    pb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(pa, pb))


def P(p):
    """Rig point (x, z up) -> artboard point (y down)."""
    return (OX + S * p[0], GY - S * p[1])


def sang(v):
    """Screen angle of a rig direction vector."""
    return math.atan2(-v[1], v[0])


# ---------------------------------------------------------------------------
# drawing helpers
# ---------------------------------------------------------------------------

def smooth_vertices(pts, closed=True, k=1.0, sharp=()):
    """Catmull-Rom through pts: (x, y, rotation, distance) per vertex, None for corners."""
    n = len(pts)
    out = []
    for i, (x, y) in enumerate(pts):
        if i in sharp:
            out.append((x, y, None, None))
            continue
        if closed:
            a, b = pts[(i - 1) % n], pts[(i + 1) % n]
        else:
            a, b = pts[max(i - 1, 0)], pts[min(i + 1, n - 1)]
        tx, ty = b[0] - a[0], b[1] - a[1]
        out.append((x, y, math.atan2(ty, tx), math.hypot(tx, ty) / 6 * k))
    return out


def add_path(r, shape, pts, closed=True, k=1.0, sharp=(), px=0.0, py=0.0):
    p = r.add("PointsPath", shape, isClosed=closed, x=px, y=py)
    ids = []
    for x, y, rot, d in smooth_vertices(pts, closed, k, sharp):
        if rot is None:
            ids.append(r.add("StraightVertex", p, vx=x, vy=y))
        else:
            ids.append(r.add("CubicMirroredVertex", p, vx=x, vy=y, vrotation=rot, distance=d))
    return ids


def fill(r, shape, col, alpha=1.0):
    f = r.add("Fill", shape)
    r.add("SolidColor", f, colorValue=color(col, alpha))


def grad_fill(r, shape, p0, p1, stops):
    f = r.add("Fill", shape)
    g = r.add("LinearGradient", f, startX=p0[0], startY=p0[1], endX=p1[0], endY=p1[1])
    for pos, col in stops:
        r.add("GradientStop", g, stopColor=color(*col) if isinstance(col, tuple) else color(col), position=pos)


def stroke(r, shape, col, width, alpha=1.0, fade=None, cap=1):
    s = r.add("Stroke", shape, thickness=width, cap=cap, join=1)
    if fade is None:
        r.add("SolidColor", s, colorValue=color(col, alpha))
    else:   # fade = (p0, p1): transparent at p0, full at p1
        g = r.add("LinearGradient", s, startX=fade[0][0], startY=fade[0][1], endX=fade[1][0], endY=fade[1][1])
        r.add("GradientStop", g, stopColor=color(col, 0.0), position=0)
        r.add("GradientStop", g, stopColor=color(col, alpha), position=1)


def clip(r, shape, source):
    r.add("ClippingShape", shape, sourceId=source, clipFillRule=0, clipVisible=True)


def U(pts, k=S):
    return [(u * k, v * k) for u, v in pts]


# ---------------------------------------------------------------------------
# geometry of the pieces (rig units; bone-local u along the bone, v to the
# caudal side, i.e. local +y of a downward pointing Rive node)
# ---------------------------------------------------------------------------

TORSO = [(3.70, 5.05), (3.05, 5.02), (2.35, 5.08), (1.55, 4.92), (0.45, 4.84), (-0.70, 5.00),
         (-1.65, 5.14), (-2.55, 4.95), (-3.05, 4.50), (-3.12, 3.95), (-2.75, 3.25), (-1.95, 2.95),
         (-0.80, 2.66), (0.35, 2.84), (1.35, 2.74), (2.35, 2.60), (3.15, 2.80), (3.62, 3.45),
         (3.95, 4.10), (4.15, 4.45)]
SPINE = [(3.2, 5.0), (2.3, 5.06), (1.5, 4.9), (0.4, 4.82), (-0.7, 4.98), (-1.65, 5.12), (-2.5, 4.94)]

# hind thigh: one shape from the rump to the knee. Its outline points are skinned:
# each is blended between the pelvis (rump and top) and the femur (knee and lower
# thigh) by how far down the femur it lies, so the haunch keeps its place while the
# knee swings. Points given as ("w", x, z) are rest-pose world points; ("f", u, v) are
# femur-local (u along the femur from the hip, v towards the front).
# The buttock follows the torso's outline (the same points), so the two lines lie on
# each other. Below it the back of the thigh is the hamstrings: a bulging line from
# the seat bone ("w") to the calf, ("t", u, v) tibia-local (u from the knee, v towards
# the back), with ("m", t) points along it; it is rebuilt in every pose, so it runs
# straight on into the calf whether the leg is forward or back.
THIGH = [("w", -0.85, 4.25), ("w", -1.30, 4.66), ("w", -1.95, 4.80), ("w", -2.55, 4.74), ("w", -3.09, 4.54),
         ("w", -3.17, 3.95), ("w", -3.03, 3.55), ("m", 0.33), ("m", 0.67), ("t", 0.80, 0.46),
         ("f", 1.58, -0.04), ("f", 1.42, 0.28), ("f", 0.95, 0.48), ("f", 0.40, 0.60)]
HAMSTRING_BULGE = 0.12
# the outline is two open lines along the thigh's outline: the back (buttock, the back of
# the thigh, on to the calf) and the front (from the calf round the knee and up the
# flank). The top edge, inside the body, has none.
THIGH_BACK = [4, 5, 6, 7, 8, 9]
THIGH_FRONT = [9, 10, 11, 12, 13, 0]
THIGH_BARS = [0.90, 1.20]                 # bars across the lower thigh at these femur positions
HAUNCH_BARS = [-2.78, -2.36]              # and two arcs over the rump (x where they start)
SHIN = [(x * KT if x > 0 else x, y) for x, y in
        [(-0.25, -0.30), (0.35, -0.34), (1.20, -0.24), (1.78, -0.17), (1.92, 0.02), (1.80, 0.22),
         (1.25, 0.28), (0.70, 0.46), (0.15, 0.58), (-0.20, 0.40)]]
MET = [(-0.12, -0.20), (0.65, -0.19), (1.30, -0.18), (1.42, 0.0), (1.30, 0.19), (0.65, 0.18),
       (0.05, 0.26), (-0.18, 0.18)]
# front upper arm: skinned the same way, between the shoulder blade (top) and the humerus
# (elbow); ("f", u, v) is humerus-local, v towards the front and down
UPPER = [("w", 2.45, 4.35), ("w", 3.00, 4.30), ("w", 3.38, 3.78), ("f", 0.55, 0.50), ("f", 1.25, 0.42),
         ("f", 1.55, 0.05), ("f", 1.35, -0.30), ("f", 0.85, -0.55), ("w", 2.10, 3.85)]
UPPER_BARS = [0.62, 1.00]
FORE = [(-0.22, -0.32), (0.55, -0.27), (1.40, -0.20), (1.98, -0.19), (2.10, 0.0), (1.98, 0.19),
        (1.40, 0.20), (0.50, 0.30), (0.00, 0.40), (-0.30, 0.22)]
MC = [(-0.12, -0.19), (0.30, -0.19), (0.60, -0.18), (0.72, 0.0), (0.60, 0.19), (0.30, 0.19),
      (-0.12, 0.19), (-0.20, 0.0)]
# toes: drawn in the toes node, x forward along the ground when flat, y down
TOES = [(-0.24, -0.26), (0.12, -0.24), (0.40, -0.12), (0.47, 0.03), (0.36, 0.13), (0.0, 0.15),
        (-0.24, 0.10), (-0.32, -0.08)]
# front paws are a little rounder
TOES_F = [(-0.20, -0.24), (0.08, -0.25), (0.28, -0.19), (0.38, -0.06), (0.37, 0.07), (0.25, 0.15),
          (0.0, 0.16), (-0.20, 0.12), (-0.28, -0.06)]
TOE_LINES = {"F": [[(0.15, -0.22), (0.18, -0.09)], [(0.28, -0.16), (0.31, -0.05)]],
             "H": [[(0.22, -0.21), (0.26, -0.08)], [(0.34, -0.14), (0.38, -0.03)]]}

HEAD_K = 1.26
# side view: round skull, a short nose with a slight stop, a whisker pad, a small chin
HEAD = [(-0.82, 0.58), (-0.38, 0.92), (0.12, 0.98), (0.55, 0.86), (0.84, 0.62), (0.98, 0.38),
        (1.04, 0.22), (1.12, 0.10), (1.20, -0.02), (1.15, -0.13), (1.10, -0.25), (1.00, -0.34),
        (0.90, -0.41), (0.78, -0.48), (0.45, -0.55), (0.00, -0.60), (-0.38, -0.62), (-0.74, -0.42),
        (-0.92, -0.05)]
# ears: broad at the base, about half the head's height, set towards the back of the skull
EAR_NEAR = [(-0.66, 0.70), (-0.50, 1.18), (-0.30, 1.60), (-0.02, 1.26), (0.20, 0.88)]
EAR_INNER = [(-0.31, 1.47), (-0.12, 1.22), (0.06, 0.92), (-0.20, 0.92), (-0.38, 1.16)]
EAR_FAR = [(-0.08, 0.86), (0.02, 1.24), (0.14, 1.56), (0.36, 1.22), (0.54, 0.80)]


def head_pt(x, z):
    return (x * HEAD_K * S, -z * HEAD_K * S)


# ---------------------------------------------------------------------------
# rig
# ---------------------------------------------------------------------------

def leg_nodes(r, kind):
    """Root (world), mid, distal, toes nodes; positions of children are bone lengths."""
    L1, L2, L3, _ = W.chain(kind)
    root = r.add("Node", 0, name=f"{kind}root")
    mid = r.add("Node", root, name=f"{kind}mid", x=L1 * S)
    dist = r.add("Node", mid, name=f"{kind}dist", x=L2 * S)
    toes = r.add("Node", dist, name=f"{kind}toes", x=L3 * S)
    return [root, mid, dist, toes]


def draw_leg(r, nodes, kind, col, far):
    """Outlines of all pieces first, then the fills on top, so joints show no seams.
    The hind thigh takes part in this too: its outline goes under the shin's fill and
    its fill on top of everything, so where the thigh crosses the shin there is no
    line and the back of the thigh runs on into the calf. Returns the vertex ids of
    the hind thigh to key (None for a front leg)."""
    root, mid, dist, toes = nodes
    pieces = ([(mid, SHIN), (dist, MET), (toes, TOES)] if kind == "H"
              else [(mid, FORE), (dist, MC), (toes, TOES_F)])
    first = 1      # the first bone (femur, humerus) is drawn by draw_upper as a skinned shape
    base = col["base"] if not far else mix(col["base"], "#000000", 0.28)
    stripe = col["stripe"] if not far else mix(col["stripe"], "#000000", 0.25)
    paw = mix(base, col["belly"], 0.18)
    thigh = None
    if kind == "H":
        line_ids = upper_line(kind, r, col, far, 3.2)
    for i, (node, pts) in enumerate(pieces):
        i += first
        sh = r.add("Shape", node, name=f"{kind}{i}line")
        add_path(r, sh, U(pts))
        stroke(r, sh, mix(LINE, base, LINE_MIX), 3.0)
    fills = []
    for i, (node, pts) in enumerate(pieces):
        i += first
        sh = r.add("Shape", node, name=f"{kind}{i}")
        add_path(r, sh, U(pts))
        fill(r, sh, paw if i == 3 else base)
        fills.append(sh)
    fills = [None] * first + fills
    node_of = [None] * first + [n for n, _ in pieces]
    # markings: bands across the shin/forearm and foot, clipped to each piece
    bands = {1: [0.55 * KT, 1.05 * KT, 1.5 * KT] if kind == "H" else [0.7, 1.2, 1.65], 2: [0.45] if kind == "H" else []}
    for i, us in bands.items():
        if not us:
            continue
        sh = r.add("Shape", node_of[i], name=f"{kind}{i}bands")
        for u in us:
            add_path(r, sh, U([(u - 0.09, -0.8), (u + 0.07, -0.8), (u + 0.13, 0.8), (u - 0.03, 0.8)]), sharp=(0, 1, 2, 3))
        fill(r, sh, stripe, 0.85)
        clip(r, sh, fills[i])
    if kind == "H":
        # the dark stripe up the back of the hock
        sh = r.add("Shape", dist, name="Hheel")
        add_path(r, sh, U([(-0.2, 0.08), (1.0, 0.1), (1.1, 0.4), (-0.2, 0.5)]), sharp=(0, 1, 2, 3))
        fill(r, sh, stripe, 0.9)
        clip(r, sh, fills[2])
    sh = r.add("Shape", toes, name=f"{kind}toelines")
    for ln in TOE_LINES[kind]:
        add_path(r, sh, U(ln), closed=False)
    stroke(r, sh, mix(LINE, base, LINE_MIX), 1.0, 0.7)
    if kind == "H":
        ids, bar_ids = upper_fill(kind, r, col, far)
        thigh = (ids, line_ids, bar_ids)
    return thigh


def _bone_frame(root, joint):
    d = (joint - root) / np.linalg.norm(joint - root)
    return root, d, np.array([-d[1], d[0]])         # origin, along the bone, its normal


def _rot(a):
    c, s_ = math.cos(a), math.sin(a)
    return np.array([[c, -s_], [s_, c]])


_REST = {}
OFFSET = {k: o for k, sd, o in W.FEET if sd == -1}   # phase offset of each near leg


def _rest(kind):
    """Rest pose of a leg's skinned upper shape: bone frame, shoulder blade, and the
    outline and bar points (world) with their bone weights."""
    if kind not in _REST:
        top, root, joint, _, _ = W.leg_pose(kind, OFFSET[kind], 0.0, rest=True)
        o, d, n = _bone_frame(root, joint)
        world = lambda q: np.array(q[1:]) if q[0] == "w" else o + q[1] * d + q[2] * n
        # ("t" and "m" points are not skinned: upper_geometry builds them in each pose)
        pts = [world(q) if q[0] in "wf" else None for q in (THIGH if kind == "H" else UPPER)]
        bars = []
        if kind == "H":
            for u in THIGH_BARS:          # a band across the thigh, from behind it to in front of it
                edge = lambda du: [o + (u + du + 0.10 * t) * d + v * n for t, v in ((1, -1.4), (0.5, -0.5), (0, 0.8))]
                a_, b_ = edge(-0.055), edge(0.055)
                bars.append(a_ + b_[::-1])
            for x in HAUNCH_BARS:         # arcs over the rump, slanting forward as they run down
                c = [np.array(p) for p in ((x + 0.03, 4.62), (x + 0.10, 4.35), (x + 0.28, 3.8), (x + 0.50, 3.3))]
                bars.append([p + [-0.12, 0] for p in c] + [p + [0.12, 0] for p in c[::-1]])
            u0, span = 0.2, 1.1
        else:
            for u in UPPER_BARS:          # bands round the upper arm, a little slanted
                edge = lambda du: [o + (u + du + 0.08 * t) * d + v * n for t, v in ((1, -0.9), (0.5, 0.0), (0, 0.9))]
                a_, b_ = edge(-0.06), edge(0.06)
                bars.append(a_ + b_[::-1])
            # the torso's stripe over the shoulder blade
            c = [np.array(p) for p in ((2.58, 4.75), (2.64, 4.20), (2.76, 3.70), (2.92, 3.25))]
            w_ = (0.13, 0.12, 0.09, 0.02)    # tapering to a point lower down
            bars.append([p - [w, 0] for p, w in zip(c, w_)] + [p + [w, 0] for p, w in zip(c[::-1], w_[::-1])])
            u0, span = 0.25, 0.95
        wt = lambda p: W.ss(min(1.0, max(0.0, (float(np.dot(p - o, d)) - u0) / span)))
        _REST[kind] = (o, d, n, top, root, [(p, None if p is None else wt(p)) for p in pts],
                       [[(p, wt(p)) for p in bar] for bar in bars])
    return _REST[kind]


def upper_geometry(kind, J, leg):
    """Skinned outline and bars (artboard points) of a thigh or upper arm in one pose.
    Weight 0 rides the pelvis (hind) or the shoulder blade (front), weight 1 the bone."""
    o0, d0, n0, top0, root0, pts, bars = _rest(kind)
    top, root, joint, _, _ = leg
    o, d, n = _bone_frame(root, joint)
    if kind == "H":
        base = lambda p: W.att(J, "pelvis", p)
    else:   # the shoulder blade turns about its top, which rides on the chest
        R = _rot(math.atan2(*(root - top)[::-1]) - math.atan2(*(root0 - top0)[::-1]))
        base = lambda p: top + R @ (p - top0)

    def skin(p, w):
        u, v = float(np.dot(p - o0, d0)), float(np.dot(p - o0, n0))
        return (1 - w) * base(p) + w * (o + u * d + v * n)

    spec = THIGH if kind == "H" else UPPER
    out = []
    for q, (p, w) in zip(spec, pts):
        if q[0] == "t":                 # on the calf: tibia-local, v towards the back
            dt = (leg[3] - joint) / np.linalg.norm(leg[3] - joint)
            out.append(joint + q[1] * dt - q[2] * np.array([-dt[1], dt[0]]))
        else:
            out.append(None if q[0] == "m" else skin(p, w))
    for i, q in enumerate(spec):        # the hamstring line, bulging away from the knee
        if q[0] == "m":
            a = next(out[k] for k in range(i - 1, -1, -1) if spec[k][0] != "m")
            b = next(out[k] for k in range(i + 1, len(spec)) if spec[k][0] != "m")
            m = a + q[1] * (b - a)
            nrm = np.array([-(b - a)[1], (b - a)[0]]) / np.linalg.norm(b - a)
            if np.dot(nrm, m - joint) < 0:
                nrm = -nrm
            out[i] = m + HAMSTRING_BULGE * math.sin(math.pi * q[1]) * nrm
    return [P(p) for p in out], [[P(skin(p, w)) for p, w in bar] for bar in bars]


def upper_fill(kind, r, col, far):
    """Fill and clipped bars of a thigh or upper arm; returns their vertex ids."""
    base = col["base"] if not far else mix(col["base"], "#000000", 0.28)
    top = col["top"] if not far else mix(col["top"], "#000000", 0.28)
    stripe = col["stripe"] if not far else mix(col["stripe"], "#000000", 0.25)
    n = len(THIGH if kind == "H" else UPPER)
    sh = r.add("Shape", 0, name=f"{kind}upper")
    ids = add_path(r, sh, [(0, 0)] * n)
    # the torso's shading at the top, coat colour down to the knee or elbow. A near
    # thigh fades out at its top, so the torso's stripes run on into it.
    if kind == "H" and not far:
        grad_fill(r, sh, P((0, 5.0)), P((0, 3.0)), [(0, (top, 0.0)), (0.22, top), (0.45, base), (1, base)])
    else:
        grad_fill(r, sh, P((0, 5.0)), P((0, 3.0)), [(0, top), (0.45, base), (1, base)])
    bar_ids = []
    if _rest(kind)[6]:
        bars = r.add("Shape", 0, name=f"{kind}upperbars")
        bar_ids = [add_path(r, bars, [(0, 0)] * len(b), sharp=tuple(range(len(b)))) for b in _rest(kind)[6]]
        fill(r, bars, stripe, 0.8)
        clip(r, bars, sh)
    return ids, bar_ids


def upper_line(kind, r, col, far, width):
    """Outline of a thigh or upper arm; returns (vertex id, outline index) pairs. It
    shows below, round the knee or elbow, and fades out higher up, where the limb
    merges into the body. A far limb is behind the torso, which hides its top, so
    where it shows below the body its outline is crisp."""
    base = col["base"] if not far else mix(col["base"], "#000000", 0.28)
    lc = mix(LINE, base, LINE_MIX)
    if kind == "F":
        ln = r.add("Shape", 0, name="Fupperline")
        ids = add_path(r, ln, [(0, 0)] * len(UPPER))
        stroke(r, ln, lc, width, fade=None if far else (P((0, 3.55)), P((0, 2.95))))
        return list(zip(ids, range(len(UPPER))))
    out = []
    # the back line lies on the torso's outline at the buttock and takes over from it
    for name, idx, fade in (("Hbackline", THIGH_BACK, (P((0, 4.45)), P((0, 4.15)))),
                            ("Hfrontline", THIGH_FRONT, (P((0, 3.75)), P((0, 3.05))))):
        ln = r.add("Shape", 0, name=name)
        ids = add_path(r, ln, [(0, 0)] * len(idx), closed=False)
        stroke(r, ln, lc, width, fade=None if far else fade)
        out += list(zip(ids, idx))
    return out


def draw_upper(kind, r, col, far):
    """The upper arm drawn over the rest of the front leg; returns the vertex ids to key."""
    ids, bar_ids = upper_fill(kind, r, col, far)
    return ids, upper_line(kind, r, col, far, 1.6), bar_ids


def build(coat="tabbyBrown"):
    col = COATS[coat]
    r = Riv("Cat", 200, 200)

    # nodes: body, head, legs
    body = r.add("Node", 0, name="body")
    head = r.add("Node", 0, name="head")
    legs = {}
    for kind, side, off in W.FEET:
        legs[(kind, side)] = leg_nodes(r, kind)

    def body_local(p):
        return ((p[0] - W.WAIST0[0]) * S, -(p[1] - W.WAIST0[1]) * S)

    # --- shadow (bottom) ---
    sh = r.add("Shape", 0, name="shadow", x=OX + 0.3 * S, y=GY + 1)
    f = r.add("Fill", sh)
    g = r.add("RadialGradient", f, startX=0, startY=0, endX=68, endY=0)
    r.add("GradientStop", g, stopColor=color("#2b1d12", 0.28), position=0)
    r.add("GradientStop", g, stopColor=color("#2b1d12", 0.0), position=1)
    r.add("Ellipse", sh, ewidth=136, eheight=13)

    # --- far legs (behind the body) ---
    uppers = {}
    uppers[("H", +1)] = draw_leg(r, legs[("H", +1)], "H", col, far=True)
    draw_leg(r, legs[("F", +1)], "F", col, far=True)
    uppers[("F", +1)] = draw_upper("F", r, col, far=True)

    # --- tail (vertex-animated) ---
    tail_fill = r.add("Shape", 0, name="tail")
    tail_ids = add_path(r, tail_fill, [(0, 0)] * TAIL_N)
    fill(r, tail_fill, col["base"])
    rings = r.add("Shape", 0, name="tailrings")
    ring_ids = [add_path(r, rings, [(0, 0)] * 4, sharp=(0, 1, 2, 3)) for _ in range(len(RING_T) + 1)]
    fill(r, rings, col["stripe"], 0.92)
    clip(r, rings, tail_fill)
    tail_line = r.add("Shape", 0, name="tailline")
    line_ids = add_path(r, tail_line, [(0, 0)] * TAIL_N)
    stroke(r, tail_line, mix(LINE, col["base"], LINE_MIX), 1.6)

    # --- torso ---
    pts = [body_local(p) for p in TORSO]
    torso = r.add("Shape", body, name="torso")
    add_path(r, torso, pts)
    top, bot = body_local((0, 5.0)), body_local((0, 2.7))
    grad_fill(r, torso, top, bot, [(0, col["top"]), (0.45, col["base"]), (0.78, mix(col["base"], col["belly"], 0.55)),
                                   (1, col["belly"])])
    marks = r.add("Shape", body, name="torsostripes")
    for k in range(8):   # mackerel stripes, slanting back as they run down the flank
        x = 2.55 - 0.72 * k
        top_z = 5.2
        bend = 0.18 * math.sin(k * 1.7)
        w = (0.13, 0.15, 0.12, 0.15, 0.13, 0.14, 0.12, 0.10)[k]
        low = (3.3, 3.55, 3.2, 3.45, 3.25, 3.5, 3.4, 3.6)[k]
        line = [(x, top_z), (x - 0.12 + bend, 4.4), (x - 0.30, 3.75), (x - 0.42 + bend * 0.5, low)]
        left = [(px - w, pz) for px, pz in line]
        right = [(px + w * (1 - 0.6 * i / 3), pz) for i, (px, pz) in enumerate(line)]
        add_path(r, marks, [body_local(p) for p in left + right[::-1]], k=0.8)
    add_path(r, marks, [body_local(p) for p in
                        [(q[0], q[1] + 0.1) for q in SPINE] + [(q[0], q[1] - 0.32) for q in SPINE[::-1]]])
    fill(r, marks, col["stripe"], 0.8)
    clip(r, marks, torso)
    line = r.add("Shape", body, name="torsoline")
    add_path(r, line, pts)
    stroke(r, line, mix(LINE, col["base"], LINE_MIX), 1.6)

    # --- near legs (in front of the body), the haunch over the top of the hind leg ---
    uppers[("H", -1)] = draw_leg(r, legs[("H", -1)], "H", col, far=False)
    draw_leg(r, legs[("F", -1)], "F", col, far=False)
    uppers[("F", -1)] = draw_upper("F", r, col, far=False)

    # --- head ---
    far_ear = r.add("Shape", head, name="earfar")
    add_path(r, far_ear, [head_pt(*p) for p in EAR_FAR], sharp=(2,))
    fill(r, far_ear, mix(col["base"], "#000000", 0.3))
    stroke(r, far_ear, mix(LINE, col["base"], LINE_MIX), 1.4)
    hd = r.add("Shape", head, name="headfill")
    add_path(r, hd, [head_pt(*p) for p in HEAD])
    grad_fill(r, hd, head_pt(0, 0.95), head_pt(0, -0.7),
              [(0, col["top"]), (0.5, col["base"]), (0.8, mix(col["base"], col["belly"], 0.55)), (1, col["belly"])])
    muzzle = r.add("Shape", head, name="muzzle")    # whisker pad, lips and chin
    add_path(r, muzzle, [head_pt(*p) for p in [(0.74, -0.02), (1.06, 0.06), (1.22, -0.08), (1.12, -0.32),
                                                 (0.90, -0.46), (0.58, -0.46), (0.55, -0.22)]])
    fill(r, muzzle, col["belly"], 0.8)
    clip(r, muzzle, hd)
    hm = r.add("Shape", head, name="headstripes")
    # the forehead "M" runs back over the crown as lines along the top of the head
    for k, (z0, z1) in enumerate(((0.80, 0.86), (0.60, 0.68))):
        x0 = 0.62 - 0.12 * k
        add_path(r, hm, [head_pt(*p) for p in [(x0, z0), (0.15, z1 + 0.05), (-0.45, z1 - 0.03), (-0.80, z1 - 0.22),
                                                (-0.80, z1 - 0.36), (-0.45, z1 - 0.17), (0.15, z1 - 0.09), (x0, z0 - 0.08)]])
    # a line back from the outer corner of the eye, and one across the cheek
    add_path(r, hm, [head_pt(*p) for p in [(0.40, 0.24), (0.10, 0.20), (-0.40, 0.06), (-0.52, -0.04), (-0.18, 0.04), (0.40, 0.16)]])
    add_path(r, hm, [head_pt(*p) for p in [(0.36, -0.14), (-0.05, -0.18), (-0.48, -0.32), (-0.42, -0.40), (-0.02, -0.28), (0.36, -0.22)]])
    fill(r, hm, col["stripe"], 0.85)
    clip(r, hm, hd)
    hl = r.add("Shape", head, name="headline")
    add_path(r, hl, [head_pt(*p) for p in HEAD])
    stroke(r, hl, mix(LINE, col["base"], LINE_MIX), 1.6)
    ear = r.add("Shape", head, name="earnear")
    add_path(r, ear, [head_pt(*p) for p in EAR_NEAR], sharp=(2,))
    fill(r, ear, col["base"])
    stroke(r, ear, mix(LINE, col["base"], LINE_MIX), 1.4)
    inner = r.add("Shape", head, name="earinner")
    add_path(r, inner, [head_pt(*p) for p in EAR_INNER], sharp=(0,))
    fill(r, inner, mix(col["nose"], col["belly"], 0.45), 0.9)
    clip(r, inner, ear)
    # eye: almond seen side on, with a slit pupil and a highlight
    # (big, near the front of the face; the cornea bulges forward)
    ex, ez = 0.64, 0.26
    eye = r.add("Shape", head, name="eye")
    add_path(r, eye, [head_pt(ex + dx, ez + dz) for dx, dz in [(-0.22, 0.01), (-0.04, 0.16), (0.14, 0.12), (0.21, -0.01),
                                                               (0.13, -0.13), (-0.06, -0.12)]], sharp=(0,))
    fill(r, eye, col["eye"])
    stroke(r, eye, "#1d140d", 1.8, 0.9)
    pupil = r.add("Shape", head, name="pupil")
    add_path(r, pupil, [head_pt(ex + dx, ez + dz) for dx, dz in [(0.08, 0.16), (0.13, 0.0), (0.08, -0.15), (0.03, 0.0)]], sharp=(0, 2))
    fill(r, pupil, "#120c08")
    clip(r, pupil, eye)
    glint = r.add("Shape", head, name="glint", x=head_pt(ex + 0.08, ez + 0.07)[0], y=head_pt(ex + 0.08, ez + 0.07)[1])
    r.add("Ellipse", glint, ewidth=2.2, eheight=2.2)
    fill(r, glint, "#ffffff", 0.9)
    nose = r.add("Shape", head, name="nose")
    add_path(r, nose, [head_pt(*p) for p in [(1.08, 0.06), (1.20, -0.01), (1.18, -0.10), (1.10, -0.08)]], sharp=(1,))
    fill(r, nose, col["nose"])
    mouth = r.add("Shape", head, name="mouth")
    add_path(r, mouth, [head_pt(*p) for p in [(1.15, -0.13), (1.10, -0.28), (0.98, -0.36), (0.82, -0.38)]], closed=False)
    stroke(r, mouth, LINE, 1.2, 0.6)
    wh = r.add("Shape", head, name="whiskers")
    for a, l, bend in ((-0.05, 1.25, 0.10), (-0.22, 1.2, 0.12), (0.12, 1.15, 0.06)):
        x0, z0 = 0.98, -0.20
        pts2 = [(x0, z0), (x0 + 0.5 * l, z0 + a * l * 0.5 + bend), (x0 + l, z0 + a * l)]
        add_path(r, wh, [head_pt(*p) for p in pts2], closed=False)
    stroke(r, wh, "#f4efe6", 0.7, 0.85)

    # --- animation ---
    anim = r.animation("walk", FPS, DUR)
    series = {}

    def put(obj, prop, frame, v):
        series.setdefault((obj, prop), []).append((frame, v))

    # foot angles at lift-off and touch-down, where the toes lie flat
    toe_ends = {}
    for kind, side, off in W.FEET:
        ends = []
        for ph in (off + W.DUTY - 1e-6, off + 1.0):
            _, _, _, e, pad = W.leg_pose(kind, off, ph % 1.0)
            ends.append(sang(pad - e))
        toe_ends[(kind, side)] = ends
    for frame in range(0, DUR + 1, KEY_EVERY):
        phase = (frame / DUR) % 1.0
        J, segs = W.pose(phase)
        bx, by = P(J["waist"][1])
        put(body, "x", frame, bx); put(body, "y", frame, by); put(body, "rotation", frame, -J["waist"][2])
        hx, hy = P(J["head"][1])
        put(head, "x", frame, hx); put(head, "y", frame, hy); put(head, "rotation", frame, -J["head"][2])
        for kind, side, off in W.FEET:
            top, root, j, e, pad = W.leg_pose(kind, off, phase)
            nodes = legs[(kind, side)]
            a1, a2, a3 = sang(j - root), sang(e - j), sang(pad - e)
            u = (phase - off) % 1.0
            # toes: flat on the ground in stance. In the swing the toe joint eases from its
            # lift-off bend to nearly straight (a slight curl), then to its touch-down bend,
            # so the paw turns with the foot instead of spinning on its own.
            t_world = 0.0
            if u >= W.DUTY:
                s = (u - W.DUTY) / (1 - W.DUTY)
                rel_lo, rel_td = -toe_ends[(kind, side)][0], -toe_ends[(kind, side)][1]
                rel_mid = CURL[kind]
                if s < 0.5:
                    rel = rel_lo + (rel_mid - rel_lo) * W.ss(min(1.0, s / 0.45))
                else:
                    rel = rel_mid + (rel_td - rel_mid) * W.ss(max(0.0, (s - 0.55) / 0.45))
                t_world = a3 + rel
            rx, ry = P(root)
            put(nodes[0], "x", frame, rx); put(nodes[0], "y", frame, ry)
            put(nodes[0], "rotation", frame, a1)
            put(nodes[1], "rotation", frame, a2 - a1)
            put(nodes[2], "rotation", frame, a3 - a2)
            put(nodes[3], "rotation", frame, t_world - a3)
        for (kind, side), (outline_ids, line_ids2, bar_ids) in uppers.items():
            off = next(o for k, sd, o in W.FEET if k == kind and sd == side)
            outline, bars = upper_geometry(kind, J, W.leg_pose(kind, off, phase))
            sv = smooth_vertices(outline, True)
            # the outline's vertices follow the fill's, so its lines lie on the fill's edge
            for vid, i in list(zip(outline_ids, range(len(sv)))) + line_ids2:
                x, y, rot, d = sv[i]
                put(vid, "vx", frame, x); put(vid, "vy", frame, y)
                put(vid, "vrotation", frame, rot); put(vid, "distance", frame, d)
            for ids, poly in zip(bar_ids, bars):
                for vid, (x, y) in zip(ids, poly):
                    put(vid, "vx", frame, x); put(vid, "vy", frame, y)
        # tail centre line from the rig, outline and rings from it
        cl = [segs[f"tail{k}"][0] for k in range(len(W.TAIL0) - 1)] + [segs[f"tail{len(W.TAIL0) - 2}"][1]]
        outline, ringq = tail_geometry(cl)
        for ids, pts in ((tail_ids, outline), (line_ids, outline)):
            for vid, (x, y, rot, d) in zip(ids, smooth_vertices(pts, True)):
                put(vid, "vx", frame, x); put(vid, "vy", frame, y)
                put(vid, "vrotation", frame, rot); put(vid, "distance", frame, d)
        for ids, quad in zip(ring_ids, ringq):
            for vid, (x, y) in zip(ids, quad):
                put(vid, "vx", frame, x); put(vid, "vy", frame, y)

    for (obj, prop), keys in series.items():
        if prop in ("rotation", "vrotation"):      # unwrap so the runtime never spins the long way
            vals = np.unwrap([v for _, v in keys])
            keys = [(f, float(v)) for (f, _), v in zip(keys, vals)]
        if all(abs(v - keys[0][1]) < 1e-4 for _, v in keys):
            # constant: set it on the object instead of keying it
            continue
        for f, v in keys:
            Riv.key(anim, obj, prop, f, v)
    # initial pose = frame 0 for unkeyed-but-constant values
    for (obj, prop), keys in series.items():
        typ, props = r.comps[obj]
        props[prop] = keys[0][1]
    return r


# tail outline: centre line resampled, offset by a tapering radius, round tip
TAIL_SAMPLES = 9
TAIL_N = 2 * TAIL_SAMPLES + 1
RING_T = [0.30, 0.45, 0.60, 0.74, 0.87]


def _resample(cl, n):
    cl = np.asarray(cl, float)
    seg = np.linalg.norm(np.diff(cl, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(seg)])
    t = np.linspace(0, s[-1], n)
    return np.stack([np.interp(t, s, cl[:, 0]), np.interp(t, s, cl[:, 1])], 1)


def _frame(cl, t):
    """Point, unit tangent and radius at arc fraction t of the tail centre line."""
    pts = _resample(cl, 200)
    i = min(int(t * 199), 198)
    p = pts[i] + (pts[i + 1] - pts[i]) * (t * 199 - i)
    d = pts[i + 1] - pts[i]
    d /= np.linalg.norm(d)
    return p, d, 0.30 - 0.13 * t


def tail_geometry(cl):
    left, right = [], []
    for k in range(TAIL_SAMPLES):
        t = 0.02 + 0.96 * k / (TAIL_SAMPLES - 1)
        p, d, rad = _frame(cl, t)
        nrm = np.array([-d[1], d[0]])
        left.append(p + nrm * rad)
        right.append(p - nrm * rad)
    p, d, rad = _frame(cl, 1.0)
    tip = p + d * rad * 0.9
    ring = []
    for t in RING_T:
        quad = []
        for dt, side in ((-0.035, 1), (0.035, 1), (0.05, -1), (-0.02, -1)):
            q, dq, rq = _frame(cl, min(t + dt, 1.0))
            quad.append(P(q + np.array([-dq[1], dq[0]]) * side * rq * 1.6))
        ring.append(quad)
    # the last ring: the dark tip
    quad = []
    for dt, side in ((-0.03, 1), (0.2, 1), (0.2, -1), (-0.03, -1)):
        q, dq, rq = _frame(cl, min(0.93 + dt, 1.0))
        quad.append(P(q + np.array([-dq[1], dq[0]]) * side * rq * 1.6 + (dq * 0.5 if dt > 0 else 0)))
    ring.append(quad)
    outline = [P(q) for q in left] + [P(tip)] + [P(q) for q in right[::-1]]
    return outline, ring


if __name__ == "__main__":
    out = sys.argv[1]
    coat = sys.argv[2] if len(sys.argv) > 2 else "tabbyBrown"
    rv = build(coat)
    rv.save(out)
    print(f"{out}: {len(rv.tobytes())} bytes, {len(rv.comps)} components")
