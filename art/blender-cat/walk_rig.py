"""Skeleton, walk cycle and signed-distance body of a standing cat (numpy only).

Units are head radii (about 4.5 cm). The cat faces +X, Z is up, and the camera
sits at -Y, so y < 0 is the near side. The body is a set of primitives, each
riding on one bone; posing the cat moves the bones and the SDF follows.
"""
import math

import numpy as np

# ---------------------------------------------------------------------------
# small helpers
# ---------------------------------------------------------------------------


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def normalize(v):
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)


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


def rotz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], np.float32)


def rotx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], np.float32)


def roty(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], np.float32)


def R2(th):
    """Rotation in the XZ plane, turning +X towards +Z."""
    c, s = math.cos(th), math.sin(th)
    return np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]], np.float32)


def v2(a, L=1.0):
    return np.array([math.cos(a), math.sin(a)]) * L


def ang(v):
    return math.atan2(v[1], v[0])


def lerp(a, b, t):
    return a + (b - a) * t


def ss(t):
    t = min(max(t, 0.0), 1.0)
    return t * t * (3 - 2 * t)


def ik2(root, target, l1, l2, bend):
    """Two-bone IK in 2D. bend=+1 puts the middle joint counter-clockwise of the line."""
    d = target - root
    dist = float(np.hypot(*d))
    dc = min(max(dist, abs(l1 - l2) + 1e-3), l1 + l2 - 1e-3)
    base = math.atan2(d[1], d[0])
    A = math.acos(min(max((l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc), -1), 1))
    j = root + v2(base + bend * A, l1)
    e = j + l2 * (target - j) / np.linalg.norm(target - j)
    return j, e


# ---------------------------------------------------------------------------
# head (the sitting cat's head, in head-local space: face towards -Y)
# ---------------------------------------------------------------------------
HEAD_S = 1.12
EYE_R = 0.20
EYES = {s: np.array([s * 0.355, -0.575, 0.03], np.float32) for s in (-1, 1)}
NOSE_C = np.array([0.0, -0.925, -0.175], np.float32)
HC0 = np.array([4.40, 0.0, 4.95], np.float32)
# face to +X, only 10 degrees towards the camera, nose a little down
HR0 = rotz(math.radians(90 - 10)) @ rotx(math.radians(8))
# The portrait head has a very short face. Seen in profile the muzzle must stand out
# in front of the eyes, so the lower front of the face is pulled forward ("design"
# coordinates are the portrait's, "actual" ones the warped head).
MUZZLE = 0.24


def _muzzle_f(y, z):
    return smoothstep(-0.72, -0.98, y) * smoothstep(0.28, -0.02, z)


def head_warp(q):
    """design -> actual head-local coordinates"""
    q = np.asarray(q, np.float32)
    out = q.copy()
    out[..., 1] = q[..., 1] - MUZZLE * _muzzle_f(q[..., 1], q[..., 2])
    return out


def head_unwarp(q):
    """actual -> design (the warp is monotonic in y, so bisect)"""
    q = np.asarray(q, np.float32)
    lo = q[..., 1].copy()
    hi = lo + MUZZLE
    for _ in range(22):
        mid = 0.5 * (lo + hi)
        big = mid - MUZZLE * _muzzle_f(mid, q[..., 2]) > q[..., 1]
        hi = np.where(big, mid, hi)
        lo = np.where(big, lo, mid)
    out = q.copy()
    out[..., 1] = 0.5 * (lo + hi)
    return out


def eye_socket(q, s):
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


def to_head0(p):
    return ((p - HC0) @ HR0) / HEAD_S


def to_world0(q):
    return (q * HEAD_S) @ HR0.T + HC0


# ---------------------------------------------------------------------------
# skeleton (2D side view; legs get their own y)
# ---------------------------------------------------------------------------
YF, YH = 0.44, 0.56                 # half track width, front and hind
# Segment lengths are set against the joint heights so that the standing knee sits
# at the bottom of the flank (interior angle ~95 deg) and the elbow at the bottom of
# the chest, with the forearm close to vertical.
L_HUM, L_FORE, L_FPAW = 1.30, 2.00, 0.60
L_FEM, L_TIB, L_MET = 1.60, 1.75, 1.30
PAD_Z = 0.15
XF0, XH0 = 2.45, -2.10              # neutral pad x
CHEST0 = np.array([2.15, 3.85])
PELV0 = np.array([-1.55, 4.00])
WAIST0 = np.array([0.30, 3.90])
SCAP_T0 = np.array([2.30, 4.75])
SCAP_J0 = np.array([2.95, 3.40])
HIP0 = np.array([-1.75, 3.78])
NECK0 = np.array([3.00, 4.45])
TAIL0 = np.array([(-2.70, 4.55), (-3.20, 4.80), (-3.62, 5.35), (-3.85, 6.05), (-3.83, 6.80),
                  (-3.60, 7.42), (-3.22, 7.80), (-2.85, 7.88)])

# gait
NFRAMES = 16
STRIDE = 5.2
DUTY = 0.62
# lateral-sequence walk: LH, LF, RH, RF. The cat's left side is +y (far side).
FEET = [("H", +1, 0.00), ("F", +1, 0.25), ("H", -1, 0.50), ("F", -1, 0.75)]
SCAP_ROT = 0.20                     # shoulder blade swing, radians each way
# mid-swing key pose: pad position (body frame) and distal segment angle.
# Front: the wrist folds, paw sole turned back. Hind: the ankle flexes, so the foot
# tips forward under the hock while it is carried.
SWING_MID = {"F": ((XF0 - 0.15, PAD_Z + 0.60), -150.0), "H": ((XH0 + 0.30, PAD_Z + 0.48), -52.0)}


def body(phase, rest=False):
    """Bone frames of the trunk and head: name -> (rest origin, origin, angle)."""
    if rest:
        dzc = dzp = dzh = nod = 0.0
    else:
        dzc = -0.05 * math.cos(4 * math.pi * (phase - 0.32))
        dzp = -0.05 * math.cos(4 * math.pi * (phase - 0.07))
        dzh = 0.6 * dzc
        nod = math.radians(1.5) * math.sin(4 * math.pi * (phase - 0.2))
    pitch = (dzc - dzp) / (CHEST0[0] - PELV0[0])
    hc0 = np.array([HC0[0], HC0[2]])
    return {"chest": (CHEST0, CHEST0 + [0, dzc], pitch), "pelvis": (PELV0, PELV0 + [0, dzp], pitch),
            "waist": (WAIST0, WAIST0 + [0, 0.5 * (dzc + dzp)], pitch), "head": (hc0, hc0 + [0, dzh], nod)}


def att(J, bone, p):
    o0, o, th = J[bone]
    c, s = math.cos(th), math.sin(th)
    d = p - o0
    return o + np.array([c * d[0] - s * d[1], s * d[0] + c * d[1]])


def scap_angle(u):
    if u < DUTY:
        return SCAP_ROT * (1 - 2 * u / DUTY)
    return -SCAP_ROT * math.cos(math.pi * (u - DUTY) / (1 - DUTY))


def leg_root(kind, phase, u, rest=False):
    """(scapula top, shoulder joint) for a front leg, (None, hip joint) for a hind leg."""
    J = body(phase, rest)
    if kind == "H":
        return None, att(J, "pelvis", HIP0)
    da = 0.0 if rest else scap_angle(u)
    T = att(J, "chest", SCAP_T0) + [0, 0.16 * max(0.0, -da / SCAP_ROT) ** 1.5]
    c, s = math.cos(da), math.sin(da)
    d = SCAP_J0 - SCAP_T0
    return T, T + np.array([c * d[0] - s * d[1], s * d[0] + c * d[1]])


def stance_target(kind, t):
    X0 = XF0 if kind == "F" else XH0
    half = STRIDE * DUTY / 2
    pad = np.array([X0 + half - 2 * half * t, PAD_Z])
    if kind == "F":
        a = lerp(-56, -50, ss(t / 0.4)) if t < 0.5 else lerp(-50, -96, ss((t - 0.55) / 0.45))
    else:
        a = lerp(-62, -80, ss(t / 0.5)) if t < 0.5 else lerp(-80, -112, ss((t - 0.5) / 0.5))
    return pad, math.radians(a)


def chain(kind):
    return (L_HUM, L_FORE, L_FPAW, -1) if kind == "F" else (L_FEM, L_TIB, L_MET, +1)


def leg_angles(kind, root, pad, a):
    L1, L2, L3, bend = chain(kind)
    j, e = ik2(root, pad - v2(a, L3), L1, L2, bend)
    return np.array([ang(j - root), ang(e - j), a])


def leg_fk(kind, root, A):
    L1, L2, L3, _ = chain(kind)
    j = root + v2(A[0], L1)
    e = j + v2(A[1], L2)
    return j, e, e + v2(A[2], L3)


def _hermite(p0, p1, v0, v1, h, t):
    t2, t3 = t * t, t * t * t
    return ((2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * h * v0
            + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * h * v1)


def swing_angles(A0, A1, A2, s, sm=0.5):
    """Smooth joint-angle path through lift-off, mid-swing and touch-down poses."""
    A0 = A1 + (A0 - A1 + np.pi) % (2 * np.pi) - np.pi
    A2 = A1 + (A2 - A1 + np.pi) % (2 * np.pi) - np.pi
    v0 = (A1 - A0) / sm
    v2 = (A2 - A1) / (1 - sm)
    v1 = (A2 - A0)
    if s < sm:
        return _hermite(A0, A1, v0 * 0.6, v1, sm, s / sm)
    return _hermite(A1, A2, v1, v2 * 0.6, 1 - sm, (s - sm) / (1 - sm))


def leg_pose(kind, off, phase, rest=False):
    """Joint chain of one leg: [top, root, mid joint, distal joint, pad] (top only for front)."""
    if rest:
        top, root = leg_root(kind, 0.0, 0.0, True)
        pad = np.array([XF0 if kind == "F" else XH0, PAD_Z])
        A = leg_angles(kind, root, pad, math.radians(-50 if kind == "F" else -78))
    else:
        u = (phase - off) % 1.0
        top, root = leg_root(kind, phase, u)
        if u < DUTY:
            pad, a = stance_target(kind, u / DUTY)
            A = leg_angles(kind, root, pad, a)
        else:
            s = (u - DUTY) / (1 - DUTY)
            p_lo, p_td = off + DUTY, off + 1.0
            p_mid = off + DUTY + 0.5 * (1 - DUTY)
            A0 = leg_angles(kind, leg_root(kind, p_lo, DUTY)[1], *stance_target(kind, 1.0))
            A2 = leg_angles(kind, leg_root(kind, p_td, 0.0)[1], *stance_target(kind, 0.0))
            (mx, mz), ma = SWING_MID[kind]
            A1 = leg_angles(kind, leg_root(kind, p_mid, DUTY + 0.5 * (1 - DUTY))[1], np.array([mx, mz]), math.radians(ma))
            A = swing_angles(A0, A1, A2, s)
    j, e, p = leg_fk(kind, root, A)
    return top, root, j, e, p


def pose(phase, rest=False):
    """Joint positions (2D) and the per-bone rigid transforms for one walk phase."""
    J = body(phase, rest)
    segs = {}
    for kind, side, off in FEET:
        tag = f"{kind}{'n' if side < 0 else 'f'}"
        top, root, j, e, p = leg_pose(kind, off, phase, rest)
        if kind == "F":
            segs[f"scap{tag}"] = (top, root)
            segs[f"hum{tag}"] = (root, j)
            segs[f"fore{tag}"] = (j, e)
            segs[f"paw{tag}"] = (e, p)
        else:
            segs[f"fem{tag}"] = (root, j)
            segs[f"tib{tag}"] = (j, e)
            segs[f"met{tag}"] = (e, p)
    hc0 = np.array([HC0[0], HC0[2]])
    segs["neck"] = (att(J, "chest", NECK0), att(J, "head", hc0 + [-0.55, -0.45]))
    # tail: rest chain, bent a little more at every joint, travelling wave
    pitch = J["chest"][2]
    pts = [att(J, "pelvis", TAIL0[0])]
    acc = pitch
    amp = 0.0 if rest else 1.0
    for k in range(1, len(TAIL0)):
        seg = TAIL0[k] - TAIL0[k - 1]
        acc += amp * (0.035 + 0.010 * k) * math.sin(2 * math.pi * phase - 0.7 * k)
        c, s = math.cos(acc), math.sin(acc)
        pts.append(pts[-1] + np.array([c * seg[0] - s * seg[1], s * seg[0] + c * seg[1]]))
    for k in range(len(TAIL0) - 1):
        segs[f"tail{k}"] = (pts[k], pts[k + 1])
    return J, segs


def side_y(name):
    if name.endswith("n"):
        return -(YF if name[:-2] in ("scap", "hum", "fore", "paw") else YH)
    if name.endswith("f"):
        return +(YF if name[:-2] in ("scap", "hum", "fore", "paw") else YH)
    return 0.0


def bone_transforms(J, segs, J0, segs0):
    """Rigid maps rest->pose for every bone: p' = R (p - a0) + a."""
    B = {}
    for name in J:
        o0, o, th = J[name]
        _, _, th0 = J0[name]
        B[name] = (R2(th - th0), np.array([o0[0], 0, o0[1]], np.float32), np.array([o[0], 0, o[1]], np.float32))
    for name in segs:
        a, b = segs[name]
        a0, b0 = segs0[name]
        y = side_y(name)
        B[name] = (R2(ang(b - a) - ang(b0 - a0)), np.array([a0[0], y, a0[1]], np.float32),
                   np.array([a[0], y, a[1]], np.float32))
    return B


# ---------------------------------------------------------------------------
# body primitives, defined in the rest pose
# ---------------------------------------------------------------------------
class Part:
    def __init__(self, name, bone, f, center, radius, tag, comb=None, seg=None):
        self.name, self.bone, self.f = name, bone, f
        self.center = np.asarray(center, np.float32)
        self.radius = float(radius)
        self.tag, self.comb, self.seg = tag, comb, seg


def p3(xz, y=0.0):
    return np.array([xz[0], y, xz[1]], np.float32)


def build_parts(segs0):
    P = []

    def E(name, bone, c, r, tag, comb):
        c = np.asarray(c, np.float32)
        r = np.asarray(r, np.float32)
        P.append(Part(name, bone, lambda p, c=c, r=r: ell(p, c, r), c, float(r.max()), tag, normalize(np.asarray(comb, np.float32))))

    def C(name, bone, a, b, ra, rb, tag, k_out=None):
        a = np.asarray(a, np.float32)
        b = np.asarray(b, np.float32)
        P.append(Part(name, bone, lambda p, a=a, b=b: capsule(p, a, b, ra, rb), (a + b) / 2,
                      np.linalg.norm(b - a) / 2 + max(ra, rb), tag, normalize(b - a), seg=(a, b)))

    # torso
    E("chest", "chest", (2.15, 0, 3.80), (1.45, 1.05, 1.22), "torso", (-0.6, 0, -1))
    E("brisket", "chest", (2.72, 0, 3.42), (0.62, 0.74, 0.80), "chestfront", (0.1, 0, -1))
    E("waist", "waist", (0.30, 0, 3.92), (1.70, 0.93, 0.98), "torso", (-1, 0, -0.5))
    E("pelvis", "pelvis", (-1.45, 0, 4.10), (1.30, 1.00, 1.06), "torso", (-1, 0, -0.6))
    E("rump", "pelvis", (-2.30, 0, 4.02), (0.85, 0.86, 0.92), "torso", (-1, 0, -0.8))
    E("pouch", "pelvis", (-0.55, 0, 3.12), (1.20, 0.78, 0.52), "belly", (-1, 0, -0.3))
    for s, tag in ((-1, "n"), (1, "f")):
        T, J_ = segs0[f"scapF{tag}"]
        mid = (T + J_) / 2
        P.append(Part(f"scapF{tag}", f"scapF{tag}", lambda p, c=p3(mid, s * 0.48): ell(p, c, (0.62, 0.42, 0.95)),
                      p3(mid, s * 0.48), 0.95, "torso", normalize(np.array([-0.5, 0, -1], np.float32))))
        sh, el = segs0[f"humF{tag}"]
        C(f"humF{tag}", f"humF{tag}", p3(sh, s * YF), p3(el, s * YF), 0.36, 0.30, "upperarm")
        el, wr = segs0[f"foreF{tag}"]
        C(f"foreF{tag}", f"foreF{tag}", p3(el, s * YF), p3(wr, s * YF), 0.31, 0.21, "leg")
        wr, pad = segs0[f"pawF{tag}"]
        C(f"wristF{tag}", f"pawF{tag}", p3(wr, s * YF), p3(pad, s * YF), 0.20, 0.19, "leg")
        E(f"padF{tag}", f"pawF{tag}", p3(pad + [0.08, 0.02], s * YF), (0.34, 0.25, 0.16), "paw", (1, 0, -0.2))
        hip, kn = segs0[f"femH{tag}"]
        d = (kn - hip) / np.linalg.norm(kn - hip)
        c = hip + d * 0.70 + np.array([-d[1], d[0]]) * 0.12
        th = math.atan2(d[1], d[0])
        # ellipsoid aligned with the femur: evaluate in the bone's frame
        Rt = R2(-th)

        def thigh(p, c=p3(c, s * 0.62), Rt=Rt):
            return ell((p - c) @ Rt.T, (0, 0, 0), (1.00, 0.48, 0.80))
        P.append(Part(f"thighH{tag}", f"femH{tag}", thigh, p3(c, s * 0.62), 1.0, "thigh",
                      normalize(np.array([-0.5, 0, -1], np.float32))))
        E(f"haunchH{tag}", "pelvis", (-2.05, s * 0.54, 3.25), (0.98, 0.46, 1.05), "thigh", (-0.5, 0, -1))
        kn, hk = segs0[f"tibH{tag}"]
        C(f"tibH{tag}", f"tibH{tag}", p3(kn, s * YH), p3(hk, s * YH), 0.33, 0.18, "leg")
        d = (hk - kn) / np.linalg.norm(hk - kn)
        calf = kn + d * 0.60 + np.array([-d[1], d[0]]) * -0.15
        th = math.atan2(d[1], d[0])

        def calf_f(p, c=p3(calf, s * YH), Rt=R2(-th)):
            return ell((p - c) @ Rt.T, (0, 0, 0), (0.62, 0.30, 0.36))
        P.append(Part(f"calfH{tag}", f"tibH{tag}", calf_f, p3(calf, s * YH), 0.75, "leg", normalize(p3(d))))
        hk, pad = segs0[f"metH{tag}"]
        C(f"metH{tag}", f"metH{tag}", p3(hk, s * YH), p3(pad, s * YH), 0.19, 0.18, "leg")
        E(f"padH{tag}", f"metH{tag}", p3(pad + [0.10, 0.02], s * YH), (0.38, 0.26, 0.16), "paw", (1, 0, -0.2))
    a, b = segs0["neck"]
    C("neck", "neck", p3(a), p3(b), 0.64, 0.58, "neck")
    P[-1].comb = normalize(np.array([-0.6, 0, -1], np.float32))
    nt = sum(1 for k in segs0 if k.startswith("tail"))
    for k in range(nt):
        a, b = segs0[f"tail{k}"]
        r0 = 0.27 - 0.10 * k / nt
        r1 = 0.27 - 0.10 * (k + 1) / nt
        C(f"tail{k}", f"tail{k}", p3(a), p3(b), r0, r1, "tail")
    P.append(Part("head", "head", lambda p: head_sdf(head_unwarp(to_head0(p))), HC0, 1.45 * HEAD_S, "head"))
    return P


# union recipe: (part-name prefix, blend radius), in order
def compose(D):
    """D: dict name -> distance array (rest-space evaluation of each part). Returns the cat SDF."""
    g = D.get
    d = smin(g("chest"), g("brisket"), 0.35)
    d = smin(d, g("waist"), 0.60)
    d = smin(d, g("pelvis"), 0.60)
    d = smin(d, g("rump"), 0.40)
    d = smin(d, g("pouch"), 0.40)
    for t in ("n", "f"):
        d = smin(d, g(f"scapF{t}"), 0.35)
        d = smin(d, g(f"thighH{t}"), 0.40)
        d = smin(d, g(f"haunchH{t}"), 0.40)
    d = smin(d, g("neck"), 0.45)
    d = smin(d, g("head"), 0.30)
    for t in ("n", "f"):
        fl = smin(g(f"humF{t}"), g(f"foreF{t}"), 0.12)
        fl = smin(fl, g(f"wristF{t}"), 0.08)
        fl = smin(fl, g(f"padF{t}"), 0.10)
        d = smin(d, fl, 0.28)
        hl = smin(g(f"tibH{t}"), g(f"calfH{t}"), 0.15)
        hl = smin(hl, g(f"metH{t}"), 0.10)
        hl = smin(hl, g(f"padH{t}"), 0.10)
        d = smin(d, hl, 0.28)
    tl = None
    for k in range(32):
        v = g(f"tail{k}")
        if v is None:
            break
        tl = v if tl is None else smin(tl, v, 0.04)
    d = smin(d, tl, 0.15)
    return d


MARGIN = 0.7


def eval_parts(parts, p, B=None):
    """Per-part distances at points p (posed space if B is given). Far points get a large value."""
    D = {}
    for pt in parts:
        if B is not None:
            R, a0, a = B[pt.bone]
            c = (pt.center - a0) @ R.T + a
        else:
            c = pt.center
        m = ((p - c) ** 2).sum(-1) < (pt.radius + MARGIN) ** 2
        out = np.full(p.shape[:-1], 1e3, np.float32)
        if m.any():
            q = p[m]
            if B is not None:
                q = (q - a) @ R + a0          # posed -> rest (R orthonormal)
            out[m] = pt.f(q)
        D[pt.name] = out
    return D


def cat_sdf(parts, p, B=None):
    return compose(eval_parts(parts, p, B))


def grad(parts, p, B=None, h=0.01):
    k = np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], np.float32)
    vals = [cat_sdf(parts, p + h * kk, B) for kk in k]
    g = sum(v[:, None] * kk for v, kk in zip(vals, k))
    f = sum(vals) / 4
    return f, g / (4 * h)


def project(parts, p, B, iters=3, clamp=0.35):
    for _ in range(iters):
        f, g = grad(parts, p, B)
        gn2 = (g * g).sum(-1) + 1e-6
        step = (f / gn2)[:, None] * g
        ln = np.linalg.norm(step, axis=1, keepdims=True)
        step = step * np.minimum(1, clamp / (ln + 1e-9))
        p = p - step
    f, g = grad(parts, p, B)
    return p, normalize(g)


BIAS = {"thigh": 0.07, "upperarm": 0.10, "leg": 0.10}


def part_weights(parts, p, tau=0.05, top=4):
    """Soft ownership of each point by the parts (rest space), top-k sparse.
    Leg parts get a handicap so skin near a leg junction stays with the body."""
    D = eval_parts(parts, p)
    M = np.stack([np.maximum(D[pt.name], 0) + BIAS.get(pt.tag, 0.0) for pt in parts], 1)
    idx = np.argsort(M, axis=1)[:, :top]
    dd = np.take_along_axis(M, idx, 1)
    w = np.exp(-(dd - dd[:, :1]) / tau)
    w /= w.sum(1, keepdims=True)
    return idx.astype(np.int32), w.astype(np.float32)


def transport(parts, B, p, idx, w, vec=None):
    """Blend the rigid motions of the owning parts. Returns moved points (and rotated vectors)."""
    out = np.zeros_like(p)
    vout = None if vec is None else np.zeros_like(vec)
    for j, pt in enumerate(parts):
        R, a0, a = B[pt.bone]
        for k in range(idx.shape[1]):
            m = idx[:, k] == j
            if not m.any():
                continue
            ww = w[m, k][:, None]
            out[m] += ww * ((p[m] - a0) @ R.T + a)
            if vec is not None:
                vout[m] += ww * (vec[m] @ R.T)
    return out, vout
