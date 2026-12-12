"""Procedural cat portrait: a brown mackerel tabby, drawn entirely from code.

No source photos or generative models: every pixel comes from math.

  * shapes      signed-distance functions for head, ears, eyes, nose, body
  * lighting    a height field gives normals; key, fill, rim and bounce light,
                cavity occlusion, and a soft shadow of the head on the chest
  * fur         a hand-built growth-direction field; line integral
                convolution (LIC) of noise along it gives the hair texture,
                and the albedo (tabby pattern) is smeared along the hairs
  * strands     ~half a million hairs, plus silhouette wisps, ear furnishings
                and tapered whiskers, drawn as cairo strokes
  * eyes        procedural iris fibres, collarette, slit pupil, caustic,
                lid shadow and a window reflection on the cornea
  * camera      depth of field, bloom, filmic tone curve, vignette, grain

Usage: python3 cat.py [render_size] [output.png] [final_size]
  e.g. python3 cat.py 2400 cat.png 1600   (render big, downsample)
Needs numpy, scipy, pillow, pycairo. Takes about 3 minutes at 2400 px.
"""
import math
import sys
import time

import cairo
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 1600
OUT = sys.argv[2] if len(sys.argv) > 2 else "cat.png"
SEED = 11

W = H = SIZE
S = SIZE / 1600.0                     # pixel scale relative to 1600 px design
R = 0.255 * W                         # head radius in px
CX, CY = 0.5 * W, 0.415 * H
rng = np.random.default_rng(SEED)
T0 = time.time()


def log(msg):
    print(f"[{time.time() - T0:6.1f}s] {msg}", flush=True)


yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
U = (xx - CX) / R
V = (yy - CY) / R
AU = np.abs(U)


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------
def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def sd_ellipse(u, v, a, b):
    k0 = np.sqrt((u / a) ** 2 + (v / b) ** 2)
    k1 = np.sqrt((u / a / a) ** 2 + (v / b / b) ** 2) + 1e-9
    return k0 * (k0 - 1.0) / k1


def sd_poly(u, v, pts):
    pts = np.asarray(pts, dtype=np.float32)
    d = (u - pts[0, 0]) ** 2 + (v - pts[0, 1]) ** 2
    s = np.ones_like(u)
    n = len(pts)
    for i in range(n):
        j = i - 1
        ex, ey = pts[j] - pts[i]
        wx, wy = u - pts[i, 0], v - pts[i, 1]
        t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1)
        bx, by = wx - ex * t, wy - ey * t
        d = np.minimum(d, bx * bx + by * by)
        c1 = v >= pts[i, 1]
        c2 = v < pts[j, 1]
        c3 = ex * wy > ey * wx
        flip = (c1 & c2 & c3) | (~c1 & ~c2 & ~c3)
        s = np.where(flip, -s, s)
    return s * np.sqrt(d)


def bezier(p0, p1, p2, n=40):
    t = np.linspace(0, 1, n)[:, None]
    p0, p1, p2 = map(np.asarray, (p0, p1, p2))
    return (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t ** 2 * p2


def sd_curve(u, v, pts):
    """Distance to an open polyline and normalised arc parameter (0..1)."""
    pts = np.asarray(pts, dtype=np.float32)
    seg = np.diff(pts, axis=0)
    seglen = np.sqrt((seg ** 2).sum(1))
    cum = np.concatenate([[0], np.cumsum(seglen)])
    total = cum[-1]
    best = np.full(u.shape, 1e9, np.float32)
    tpar = np.zeros(u.shape, np.float32)
    for i in range(len(seg)):
        ex, ey = seg[i]
        wx, wy = u - pts[i, 0], v - pts[i, 1]
        t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1)
        dx, dy = wx - ex * t, wy - ey * t
        d = dx * dx + dy * dy
        m = d < best
        best = np.where(m, d, best)
        tpar = np.where(m, (cum[i] + t * seglen[i]) / total, tpar)
    return np.sqrt(best), tpar


def vnoise(scale_px, r=rng):
    """Smooth value noise with feature size ~scale_px pixels, unit std."""
    gh, gw = int(H / scale_px) + 4, int(W / scale_px) + 4
    g = r.standard_normal((gh, gw)).astype(np.float32)
    z = ndi.map_coordinates(g, [yy / scale_px + 1, xx / scale_px + 1], order=3, mode="reflect")
    z -= z.mean()
    return z / (z.std() + 1e-9)


def fbm(scale_px, octaves=4, gain=0.5):
    out = np.zeros((H, W), np.float32)
    amp, tot = 1.0, 0.0
    s = scale_px
    for _ in range(octaves):
        out += amp * vnoise(max(s, 1.5))
        tot += amp
        amp *= gain
        s /= 2.0
    return out / tot


def blur(a, sigma):
    if a.ndim == 3:
        return np.stack([ndi.gaussian_filter(a[..., c], sigma) for c in range(a.shape[2])], -1)
    return ndi.gaussian_filter(a, sigma)


def srgb2lin(c):
    c = np.asarray(c, np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lin2srgb(c):
    c = np.clip(c, 0, None)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055)


def col(hexstr):
    h = hexstr.lstrip("#")
    return srgb2lin([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def mix(a, b, t):
    if np.ndim(t) == 2 and (np.ndim(a) == 3 or np.ndim(b) == 3 or np.size(a) == 3):
        t = t[..., None]
    return a * (1 - t) + b * t


FLAT = H * W


def bilinear(img, x, y):
    x = np.clip(x, 0, W - 1.001)
    y = np.clip(y, 0, H - 1.001)
    x0 = x.astype(np.int32)
    y0 = y.astype(np.int32)
    fx = x - x0
    fy = y - y0
    i = y0 * W + x0
    if img.ndim == 2:
        f = img.ravel()
        return (f[i] * (1 - fx) + f[i + 1] * fx) * (1 - fy) + (f[i + W] * (1 - fx) + f[i + W + 1] * fx) * fy
    out = []
    for c in range(img.shape[2]):
        f = img[..., c].ravel()
        out.append((f[i] * (1 - fx) + f[i + 1] * fx) * (1 - fy) + (f[i + W] * (1 - fx) + f[i + W + 1] * fx) * fy)
    return np.stack(out, -1)


def lic(tex, fx, fy, length, maxlen):
    """Line integral convolution of tex along the (fx, fy) direction field.

    length: per-pixel half length in px. Triangular kernel.
    """
    acc = tex.copy().astype(np.float32)
    wsum = np.ones((H, W), np.float32)
    ffx, ffy = fx.ravel(), fy.ravel()
    for sgn in (1.0, -1.0):
        px, py = xx.copy(), yy.copy()
        dx, dy = fx * sgn, fy * sgn
        for i in range(1, int(maxlen) + 1):
            idx = np.clip(py + 0.5, 0, H - 1).astype(np.int32) * W + np.clip(px + 0.5, 0, W - 1).astype(np.int32)
            vx, vy = ffx[idx].reshape(H, W), ffy[idx].reshape(H, W)
            s = np.where(vx * dx + vy * dy < 0, -1.0, 1.0).astype(np.float32)
            vx, vy = vx * s, vy * s
            px += vx
            py += vy
            w = np.clip(1.0 - i / (length + 1e-3), 0, 1)
            smp = bilinear(tex, px, py)
            if tex.ndim == 3:
                acc += w[..., None] * smp
            else:
                acc += w * smp
            wsum += w
            dx, dy = vx, vy
    if tex.ndim == 3:
        return acc / wsum[..., None]
    return acc / wsum


def normalize2(x, y):
    n = np.sqrt(x * x + y * y) + 1e-9
    return x / n, y / n


def gauss2(u, v, cu, cv, su, sv=None):
    sv = su if sv is None else sv
    return np.exp(-(((u - cu) / su) ** 2 + ((v - cv) / sv) ** 2) * 0.5)



# --------------------------------------------------------------------------
# geometry (head-radius units, y down). The head is tilted slightly, so head
# features live in a rotated frame (Uh, Vh).
# --------------------------------------------------------------------------
log("geometry")
TILT = math.radians(-3.5)          # head tilt (negative = towards the left of the image)
PIV = (0.0, 0.9)                   # tilt pivot (neck)
_c, _s = math.cos(TILT), math.sin(TILT)
Uh = _c * (U - PIV[0]) + _s * (V - PIV[1]) + PIV[0]
Vh = -_s * (U - PIV[0]) + _c * (V - PIV[1]) + PIV[1]
AU = np.abs(Uh)


def h2i(u, v):
    """head-frame point -> image pixel."""
    du, dv = u - PIV[0], v - PIV[1]
    ui = _c * du - _s * dv + PIV[0]
    vi = _s * du + _c * dv + PIV[1]
    return CX + ui * R, CY + vi * R


def rot_dir(dx, dy):
    return _c * dx - _s * dy, _s * dx + _c * dy


EYE_C = 0.375          # eye centre |u|
EYE_V = -0.02          # eye centre v
EYE_A = 0.190          # eye half width
EYE_B = 0.152          # eye half height
EYE_TILT = math.radians(11)
NOSE_V = 0.335

# head: cranium + cheeks + muzzle/chin
d_cran = sd_ellipse(Uh, Vh + 0.10, 0.93, 0.80)
d_cheek = sd_ellipse(AU - 0.40, Vh - 0.20, 0.64, 0.47)
d_jowl = sd_ellipse(AU - 0.19, Vh - 0.45, 0.45, 0.32)
d_chin = sd_ellipse(Uh, Vh - 0.60, 0.28, 0.21)
d_head = smin(d_cran, d_cheek, 0.25)
d_head = smin(d_head, d_jowl, 0.15)
d_head = smin(d_head, d_chin, 0.12)


def ear_pts(sign, tip=(0.80, -1.42)):
    inner = bezier((sign * 0.20, -0.72), (sign * 0.42, -1.18), (sign * tip[0], tip[1]), 14)
    outer = bezier((sign * tip[0], tip[1]), (sign * 1.04, -0.95), (sign * 0.98, -0.28), 14)
    return np.concatenate([inner, outer[1:], [[sign * 0.55, -0.45]]])


TIPS = {-1: (0.79, -1.43), 1: (0.83, -1.39)}
d_earL = sd_poly(Uh, Vh, ear_pts(-1, TIPS[-1])) - 0.03
d_earR = sd_poly(Uh, Vh, ear_pts(1, TIPS[1])) - 0.03
d_ears = np.minimum(d_earL, d_earR)
d_headears = smin(d_head, d_ears, 0.10)


def ear_inner_pts(sign, tip):
    bi = (0.31, -0.75)
    tp = (tip[0] - 0.01, tip[1] + 0.12)
    inner = bezier((sign * bi[0], bi[1]), (sign * 0.48, -1.10), (sign * tp[0], tp[1]), 12)
    outer = bezier((sign * tp[0], tp[1]), (sign * 0.95, -0.95), (sign * 0.88, -0.50), 12)
    return np.concatenate([inner, outer[1:], [[sign * 0.62, -0.56]]])


d_pinna = np.minimum(sd_poly(Uh, Vh, ear_inner_pts(-1, TIPS[-1])),
                     sd_poly(Uh, Vh, ear_inner_pts(1, TIPS[1]))) - 0.02

# body (chest + shoulders + front legs), image frame
d_body = sd_ellipse(U, V - 3.05, 1.88, 2.35)
d_neck = sd_ellipse(U, V - 0.98, 0.98, 0.58)
d_body = smin(d_body, d_neck, 0.3)


def eye_local(sign):
    cu, cv = sign * EYE_C, EYE_V
    ang = -sign * EYE_TILT
    du, dv = Uh - cu, Vh - cv
    ca, sa = math.cos(ang), math.sin(ang)
    lu = (du * ca - dv * sa) * sign   # +lu points outward (away from nose)
    lv = du * sa + dv * ca
    return lu, lv


def eye_open(lu, lv):
    t = np.clip(lu / EYE_A, -1.2, 1.2)
    q = np.clip(1 - t * t, 0, None)
    up = -EYE_B * np.power(q, 0.50) * (1.0 + 0.16 * t)
    lo = EYE_B * 0.93 * np.power(q, 0.72) * (1.0 - 0.05 * t)
    dip = 0.035 * np.exp(-((lu + EYE_A) / 0.05) ** 2)
    up = up + dip
    lo = lo + dip
    d_v = np.maximum(up - lv, lv - lo)
    d_u = np.abs(lu) - EYE_A
    return np.maximum(d_v, d_u * 1.5), up, lo


eyeL = eye_local(-1)
eyeR = eye_local(1)
d_eyeL, upL, loL = eye_open(*eyeL)
d_eyeR, upR, loR = eye_open(*eyeR)
d_eyes = np.minimum(d_eyeL, d_eyeR)

# nose leather: shield shape
nu, nv = Uh, Vh - NOSE_V
NOSE_PTS = [(-0.128, -0.058), (0.128, -0.058), (0.112, -0.012), (0.052, 0.058), (0.0, 0.082),
            (-0.052, 0.058), (-0.112, -0.012)]
d_nose = sd_poly(nu / 1.08, nv / 1.08, NOSE_PTS) * 1.08 - 0.018
d_nose = smax(d_nose, -(nv + 0.074 - 0.22 * nu * nu), 0.02)

px = 1.0 / R

# --------------------------------------------------------------------------
# height field for lighting
# --------------------------------------------------------------------------
log("height field")


def pillow(d, r):
    x = np.clip(-d / r, 0, 1)
    return r * np.sqrt(1 - (1 - x) ** 2)


# rounder on the skull, fast roll-off under the jaw
h = pillow(d_head, 0.85)
h += 0.25 * smoothstep(0.02, -0.25, d_ears) * (1 - smoothstep(-0.05, 0.1, -d_head))
h = np.maximum(h, pillow(d_ears, 0.08) * 1.2)
h += 0.30 * gauss2(Uh, Vh, 0, 0.46, 0.34, 0.24)                 # muzzle forward
for s in (-1, 1):
    h += 0.11 * gauss2(Uh, Vh, s * 0.135, 0.495, 0.115, 0.085)  # whisker pads
    h -= 0.10 * gauss2(Uh, Vh, s * EYE_C, EYE_V, 0.22, 0.19)     # eye sockets
    h += 0.05 * gauss2(Uh, Vh, s * 0.36, -0.28, 0.20, 0.08)      # brows
    h += 0.06 * gauss2(Uh, Vh, s * 0.62, 0.22, 0.25, 0.2)        # cheekbones
h += 0.07 * gauss2(Uh, Vh, 0, 0.66, 0.13, 0.07)                 # chin
h += 0.10 * np.exp(-(Uh / 0.13) ** 2 * 0.5) * smoothstep(-0.45, -0.05, Vh) * smoothstep(0.45, 0.25, Vh)
h -= 0.12 * smoothstep(0.0, -0.18, d_pinna)
h_head = blur(h, 0.04 * R)

h_body = pillow(d_body, 1.6)
for s in (-1, 1):                                                # front legs
    h_body += 0.22 * np.exp(-((U - s * 0.55) / 0.30) ** 2 * 0.5) * smoothstep(1.45, 2.1, V)
h_body -= 0.08 * np.exp(-(U / 0.12) ** 2 * 0.5) * smoothstep(1.7, 2.3, V)
h_body = blur(h_body, 0.06 * R)


def normals(hf, scale):
    gy, gx = np.gradient(hf * scale)
    gx *= R
    gy *= R
    n = np.sqrt(gx * gx + gy * gy + 1)
    return -gx / n, -gy / n, 1 / n


nh = normals(h_head, 1.0)
nb = normals(h_body, 1.0)
LIGHT = np.array([-0.70, -0.52, 0.50])
LIGHT /= np.linalg.norm(LIGHT)

# --------------------------------------------------------------------------
# fur direction field (growth direction), built in the head frame
# --------------------------------------------------------------------------
log("flow field")


def add_dir(acc, w, dx, dy):
    dx, dy = normalize2(dx, dy)
    acc[0] += w * dx
    acc[1] += w * dy


acc = [np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)]
add_dir(acc, 1.0, Uh, Vh - 0.30)
w_fore = smoothstep(-0.20, -0.55, Vh) * (1 - smoothstep(0.55, 0.9, AU))
add_dir(acc, 1.5 * w_fore, 0.25 * Uh, -np.ones_like(Uh))
for s in (-1, 1):
    w = gauss2(Uh, Vh, s * EYE_C, EYE_V, 0.25, 0.22)
    add_dir(acc, 2.5 * w, Uh - s * EYE_C, Vh - EYE_V - 0.04)
w_ch = smoothstep(0.50, 0.95, AU) * smoothstep(-0.25, 0.15, Vh)
add_dir(acc, 1.6 * w_ch, np.sign(Uh) * 1.0, 0.75 * np.ones_like(Uh))
w_chin = smoothstep(0.55, 0.78, Vh)
add_dir(acc, 1.5 * w_chin, 0.5 * Uh, np.ones_like(Uh))
for s in (-1, 1):
    w = smoothstep(0.05, -0.1, d_earL if s < 0 else d_earR) * smoothstep(-0.45, -0.75, Vh)
    add_dir(acc, 6.0 * w, s * 0.55 + 0 * Uh, -1.0 + 0 * Uh)
fhx, fhy = normalize2(*acc)
fhx, fhy = rot_dir(fhx, fhy)

# body: downward, outward, with a lazy wave so the chest does not look combed
curl = vnoise(0.18 * R) * 0.45 + vnoise(0.07 * R) * 0.2
bx, by = normalize2(0.35 * U, V - 0.35)
bx, by = normalize2(bx, by + 0.8)
ca, sa = np.cos(curl), np.sin(curl)
fbx, fby = bx * ca - by * sa, bx * sa + by * ca

wh = smoothstep(0.03, -0.03, d_headears)
FX, FY = normalize2(fhx * wh + fbx * (1 - wh), fhy * wh + fby * (1 - wh))
FX, FY = normalize2(blur(FX, 2 * S), blur(FY, 2 * S))

furlen = np.full((H, W), 0.024, np.float32)
furlen = mix(furlen, 0.015, gauss2(Uh, Vh, 0, 0.1, 0.22, 0.45))
furlen = mix(furlen, 0.012, gauss2(Uh, Vh, 0, 0.47, 0.33, 0.17))
furlen = mix(furlen, 0.042, smoothstep(0.55, 1.0, AU) * smoothstep(-0.3, 0.2, Vh))
furlen = mix(furlen, 0.030, smoothstep(0.62, 0.85, Vh))
furlen = mix(furlen, 0.018, smoothstep(0.0, -0.12, d_ears) * smoothstep(-0.5, -0.7, Vh))
furlen = np.where(wh > 0.5, furlen, 0.050)
furlen = blur(furlen, 6 * S) * R
MAXLEN = int(np.ceil(furlen.max()))

# --------------------------------------------------------------------------
# albedo: brown mackerel tabby
# --------------------------------------------------------------------------
log("albedo")
C_GROUND = col("#76685a")
C_WARM = col("#86684c")
C_DARK = col("#16110d")
C_MID = col("#54473b")
C_CREAM = col("#d6cab6")
C_WHITE = col("#ece8e0")
C_SKIN = col("#8f6a63")

n_lo = fbm(0.25 * R, 3)
n_mid = fbm(0.06 * R, 3)

alb = np.empty((H, W, 3), np.float32)
alb[:] = C_GROUND
alb = mix(alb, C_WARM, np.clip(0.35 + 0.25 * n_lo, 0, 1))
alb *= (1 + 0.10 * n_mid)[..., None]

stripes = np.zeros((H, W), np.float32)


def stripe_curve(pts, width, taper=(0.6, 1.0, 0.3), strength=1.0, breakup=0.5):
    global stripes
    d, t = sd_curve(Uh, Vh, pts)
    w0, w1, w2 = taper
    wprof = np.where(t < 0.5, w0 + (w1 - w0) * t * 2, w1 + (w2 - w1) * (t - 0.5) * 2) * width
    s = smoothstep(wprof, wprof * 0.25, d + 0.014 * n_mid)
    s *= np.clip(1 - breakup * smoothstep(0.2, 1.4, n_mid + 0.3 * n_lo), 0, 1)
    stripes = np.maximum(stripes, s * strength)


# forehead stripes forming the "M"
for k, (u0, u1, u2, top) in enumerate([(0.0, 0.0, 0.0, -0.80), (0.055, 0.075, 0.10, -0.79),
                                        (0.12, 0.165, 0.22, -0.76), (0.20, 0.27, 0.36, -0.70),
                                        (0.29, 0.40, 0.52, -0.60)]):
    for s in ((-1, 1) if u0 > 0 else (1,)):
        p0 = (s * u0, -0.30 + 0.04 * k)
        p1 = (s * u1, (p0[1] + top) / 2)
        p2 = (s * u2, top)
        stripe_curve(bezier(p0, p1, p2, 24), 0.019 if k == 0 else 0.015, (0.4, 1.0, 0.6), 0.9, 0.38)
for s in (-1, 1):
    stripe_curve(bezier((s * 0.12, -0.30), (s * 0.30, -0.36), (s * 0.56, -0.27), 24), 0.016, (0.3, 1.0, 0.4), 0.7, 0.4)
    for uu in (0.06, 0.16, 0.27, 0.40):
        stripe_curve(bezier((s * uu * 1.2, -0.70), (s * uu * 1.3, -0.82), (s * uu * 1.4, -0.98), 12), 0.024, (1, 1, 1), 0.85, 0.35)
    stripe_curve(bezier((s * 0.57, -0.02), (s * 0.78, 0.00), (s * 1.00, 0.10), 24), 0.026, (0.5, 1.0, 0.6), 0.95, 0.25)
    stripe_curve(bezier((s * 0.42, 0.18), (s * 0.68, 0.18), (s * 1.02, 0.34), 24), 0.026, (0.3, 1.0, 0.7), 0.9, 0.35)
    stripe_curve(bezier((s * 0.62, 0.40), (s * 0.80, 0.42), (s * 1.0, 0.52), 24), 0.030, (0.3, 1.0, 0.6), 0.75, 0.5)
    stripe_curve(bezier((s * 0.80, -0.35), (s * 0.95, -0.25), (s * 1.05, -0.12), 16), 0.035, (0.6, 1, 0.6), 0.8, 0.4)

wb = 1 - wh
ang = np.arctan2(U, V + 0.05)
rad = np.sqrt(U ** 2 + (V + 0.05) ** 2)
for r0, wdt in ((1.10, 0.045), (1.40, 0.05), (1.74, 0.055), (2.12, 0.06)):
    rr = rad + 0.04 * n_mid + 0.03 * np.sin(ang * 6 + r0)
    s = smoothstep(wdt, wdt * 0.3, np.abs(rr - r0))
    s *= smoothstep(0.10, 0.45, np.abs(ang))
    s *= np.clip(1 - 0.6 * smoothstep(0.3, 1.2, n_mid), 0, 1)
    stripes = np.maximum(stripes, s * wb * 0.75)
# front legs: bars
legs = smoothstep(1.8, 2.1, V) * smoothstep(0.25, 0.4, np.abs(U)) * smoothstep(0.95, 0.8, np.abs(U))
s = smoothstep(0.5, 0.85, np.cos(V * 22 + 0.6 * n_lo) + 0.15 * n_mid)
stripes = np.maximum(stripes, s * legs * wb * 0.7)
sideband = smoothstep(1.05, 1.4, np.abs(U)) * wb
s = smoothstep(0.55, 0.85, np.cos((np.abs(U) * 7.5 + 0.35 * V + 0.25 * n_lo) * 2.0) + 0.1 * n_mid)
stripes = np.maximum(stripes, s * sideband * 0.85)
ear_tip = smoothstep(-1.05, -1.35, Vh) * smoothstep(0.02, -0.05, d_ears)
stripes = np.maximum(stripes, ear_tip * 0.55)

alb = mix(alb, C_DARK, np.clip(stripes, 0, 1))
alb = mix(alb, C_MID, 0.25 * smoothstep(-0.4, -0.9, Vh) * wh)

light = np.zeros((H, W), np.float32)
for s in (-1, 1):
    light = np.maximum(light, 0.95 * gauss2(Uh, Vh, s * 0.14, 0.50, 0.15, 0.085))    # whisker pads
light = np.maximum(light, 0.7 * gauss2(Uh, Vh, 0, 0.47, 0.12, 0.08))
light = np.maximum(light, 0.9 * gauss2(Uh, Vh, 0, 0.67, 0.17, 0.09))                # chin
for s in (-1, 1):
    de = d_eyeL if s < 0 else d_eyeR
    light = np.maximum(light, 0.55 * smoothstep(0.06, 0.015, de) * smoothstep(-0.01, 0.015, de))
    light = np.maximum(light, 0.5 * gauss2(Uh, Vh, s * 0.18, 0.12, 0.05, 0.13))
light = np.maximum(light, 0.70 * gauss2(U, V, 0, 1.05, 0.35, 0.35) * wb)
light *= np.clip(1 + 0.25 * n_mid, 0, 1.3)
alb = mix(alb, C_CREAM, np.clip(light, 0, 1))
whiteness = 0.55 * (gauss2(Uh, Vh, -0.13, 0.51, 0.10, 0.06) + gauss2(Uh, Vh, 0.13, 0.51, 0.10, 0.06))
whiteness += 0.8 * gauss2(Uh, Vh, 0, 0.69, 0.14, 0.07)
alb = mix(alb, C_WHITE, np.clip(whiteness, 0, 1))
alb = mix(alb, col("#996a46"), 0.5 * np.exp(-(Uh / 0.08) ** 2 * 0.5) * smoothstep(-0.25, 0.0, Vh) * smoothstep(0.30, 0.2, Vh))

pin = smoothstep(0.01, -0.03, d_pinna + 0.014 * vnoise(0.02 * R))
deep = np.clip(gauss2(AU, Vh, 0.56, -0.64, 0.20, 0.16) * 1.2, 0, 1)
skin_tex = 1 + 0.12 * vnoise(0.012 * R) + 0.08 * n_mid
alb = mix(alb, mix(C_SKIN, C_SKIN * 0.3, deep) * skin_tex[..., None], pin * 0.92)
alb = np.clip(alb, 0, 1)

# --------------------------------------------------------------------------
# fur texture via LIC
# --------------------------------------------------------------------------
log(f"LIC fur (maxlen {MAXLEN})")
noise = ndi.gaussian_filter(rng.standard_normal((H, W)).astype(np.float32), 0.6)
noise /= noise.std()
fur = lic(noise, FX, FY, furlen, MAXLEN)
fur -= blur(fur, 6 * S)
fur /= np.sqrt(blur(fur * fur, 12 * S)) + 1e-6
log("LIC clumps")
clump_n = vnoise(5 * S)
clump = lic(clump_n, FX, FY, furlen * 1.6, int(MAXLEN * 1.6))
clump -= blur(clump, 25 * S)
clump /= clump.std() + 1e-6

log("albedo displacement")
disp = (0.9 * fur + 0.6 * clump) * furlen * 0.55
alb_f = bilinear(alb, xx - FX * disp, yy - FY * disp)

# --------------------------------------------------------------------------
# lighting
# --------------------------------------------------------------------------
log("lighting")
N = [nh[i] * wh + nb[i] * wb for i in range(3)]
ndl = N[0] * LIGHT[0] + N[1] * LIGHT[1] + N[2] * LIGHT[2]
diff = np.clip((ndl + 0.24) / 1.24, 0, 1) ** 1.6
hh = h_head * wh + (h_body - 0.35) * wb
cav = blur(hh, 0.08 * R) - hh
ao = np.clip(1 - 3.0 * np.clip(cav, 0, None), 0.3, 1)
ao *= 1 - 0.6 * smoothstep(-0.02, -0.20, d_pinna) * gauss2(AU, Vh, 0.58, -0.64, 0.22, 0.2)
t_ax = np.clip((Vh + 0.62) / -0.68, 0, 1)
lateral = Uh - np.sign(Uh) * (0.58 + 0.22 * t_ax)
pin_side = 0.45 + 0.55 * smoothstep(-0.13, 0.10, lateral)
ao *= 1 - (1 - pin_side) * smoothstep(0.0, -0.04, d_pinna)
shift = ndi.shift(smoothstep(0.02, -0.02, d_head), (0.10 * R, 0.06 * R), order=1)
head_sh = blur(shift, 0.10 * R) * wb
ao *= 1 - 0.45 * head_sh
# window light concentrated on the face, falling off down the chest
pool = 0.50 + 0.50 * smoothstep(2.6, 0.5, np.sqrt((U + 0.45) ** 2 + ((V + 0.1) * 0.8) ** 2))

KEY = col("#fff0dc") * 2.05
FILL = col("#b9b4ab") * 0.28
RIM = col("#ffe6c4") * 2.2
amb = FILL[None, None, :] * (0.55 + 0.45 * N[2])[..., None]
bounce = np.clip(N[1], 0, 1) * wh * 0.35
light_rgb = KEY[None, None, :] * (diff * pool)[..., None] + amb + col("#c9a888")[None, None, :] * bounce[..., None]
rim = np.clip(1 - N[2], 0, 1) ** 2.0 * np.clip(N[0] * 0.9 - N[1] * 0.2, 0, 1)
light_rgb += RIM[None, None, :] * (1.3 * rim)[..., None]
light_rgb *= ao[..., None]

# fur contrast: subtle on the short facial fur, stronger on long fur
fc = np.clip(furlen / (0.04 * R), 0.55, 1.0)
fc = fc * (1 - 0.6 * smoothstep(-0.0, -0.05, d_pinna))
cg_y, cg_x = np.gradient(blur(clump, 1.5 * S))
lock = -(cg_x * LIGHT[0] + cg_y * LIGHT[1])
lock /= lock.std() + 1e-6
fur_shade = np.clip(1 + (0.30 * fur + 0.12 * clump + 0.16 * lock) * fc, 0.25, 2.0)
furcol = alb_f * light_rgb * fur_shade[..., None]
spec = np.clip(fur, 0, None) * diff ** 3 * 0.10
furcol += spec[..., None] * KEY[None, None, :] * 0.25

# --------------------------------------------------------------------------
# alpha with hairy silhouette and cheek tufts
# --------------------------------------------------------------------------
ruff = smoothstep(0.55, 0.85, AU) * smoothstep(-0.25, 0.1, Vh) + smoothstep(0.6, 0.8, Vh)
tufts = np.clip(vnoise(0.045 * R), 0, None) ** 1.3 * 0.035 * np.clip(ruff, 0, 1)
d_sil = d_headears - tufts
ear_w = smoothstep(-0.4, -0.65, Vh) * wh
edge = furlen * (1.6 - 0.9 * ear_w) * np.where(wh > 0.5, 1.0, 0.75)
a_head = smoothstep(-0.8, 0.8, -d_sil * R + (0.55 + 0.45 * np.tanh(fur)) * edge - 0.55 * edge)
a_body = smoothstep(-0.8, 0.8, -d_body * R + (0.55 + 0.45 * np.tanh(fur)) * edge - 0.55 * edge)
alpha = np.clip(np.maximum(a_head, a_body), 0, 1)

# --------------------------------------------------------------------------
# background: out-of-focus room
# --------------------------------------------------------------------------
log("background")
bg = np.empty((H, W, 3), np.float32)
gy = yy / H
gx = xx / W
bg[:] = col("#2a2c29")
# window on the left: bright panes with mullions, heavily defocused
win_m = smoothstep(0.30, 0.26, gx) * smoothstep(0.05, 0.08, gy) * smoothstep(0.78, 0.74, gy)
mull = smoothstep(0.012, 0.004, np.abs(gx - 0.14)) + smoothstep(0.012, 0.004, np.abs(gy - 0.40))
win_m *= 1 - 0.85 * np.clip(mull, 0, 1)
win_l = blur(win_m, 0.035 * W)
bg = mix(bg, col("#cfd3cc") * 1.1, win_l * 0.85)
bg = mix(bg, col("#6b6558"), smoothstep(0.75, 0.15, np.sqrt((gx - 0.2) ** 2 + (gy - 0.4) ** 2)) * 0.5 * (1 - win_l))
# a warm lamp glow far right and a dark bookcase
bg += (0.10 * gauss2(gx, gy, 0.92, 0.28, 0.10, 0.12))[..., None] * col("#ffc98a")[None, None, :]
shelf = smoothstep(0.62, 0.66, gx) * smoothstep(0.98, 0.94, gx) * smoothstep(0.1, 0.14, gy)
shelf_lines = 0.5 + 0.5 * np.cos(gy * 2 * np.pi * 5.5)
bg = mix(bg, col("#1d1a17") * (0.8 + 0.6 * shelf_lines)[..., None], blur(shelf, 0.03 * W) * 0.6)
bg = mix(bg, col("#141615"), smoothstep(0.55, 1.0, gy) * 0.5)
bg *= (0.92 + 0.08 * vnoise(0.15 * W))[..., None]

img = bg * (1 - alpha[..., None]) + furcol * alpha[..., None]

# --------------------------------------------------------------------------
# face details: lid margins, whisker pads, mouth, nose
# --------------------------------------------------------------------------
log("face details")
for de in (d_eyeL, d_eyeR):
    rimw = 0.011 + 0.004 * n_mid
    margin = smoothstep(rimw, rimw * 0.4, de) * smoothstep(-0.01, 0.002, de)
    img = mix(img, col("#0d0a08"), margin * alpha)
    img *= (1 - 0.35 * smoothstep(0.09, 0.0, de) * smoothstep(-0.01, 0.0, de))[..., None]
    lowerlid = smoothstep(0.0, 0.04, Vh - EYE_V) * smoothstep(0.004, 0.0, np.abs(de - 0.008))
    img += (0.05 * lowerlid * alpha)[..., None] * KEY[None, None, :]

pads = []
prng = np.random.default_rng(21)
for s in (-1, 1):
    for row, (v0, n_, u0, u1) in enumerate([(0.462, 4, 0.11, 0.25), (0.493, 5, 0.10, 0.28),
                                            (0.525, 5, 0.10, 0.29), (0.558, 4, 0.12, 0.27)]):
        for k in range(n_):
            uu = u0 + (u1 - u0) * k / (n_ - 1) + prng.uniform(-0.008, 0.008)
            vv = v0 + prng.uniform(-0.005, 0.005) + 0.05 * (uu - 0.17)
            pads.append((s * uu, vv, row, s))
spots = np.zeros((H, W), np.float32)
for (pu, pv, row, s) in pads:
    spots = np.maximum(spots, smoothstep(0.010, 0.003, np.sqrt((Uh - pu) ** 2 + ((Vh - pv) * 1.3) ** 2)))
img = mix(img, img * 0.3, spots * 0.7)

# philtrum and mouth (soft: mostly a shadow under the overhanging pads)
d_phil, _ = sd_curve(Uh, Vh, [(0, NOSE_V + 0.08), (0, 0.545)])
dm = np.full((H, W), 9.0, np.float32)
tm = np.zeros((H, W), np.float32)
for s in (-1, 1):
    d, t = sd_curve(Uh, Vh, bezier((0, 0.545), (s * 0.07, 0.600), (s * 0.19, 0.588), 30))
    tm = np.where(d < dm, t, tm)
    dm = np.minimum(dm, d)
mouth_w = 0.006 * (1 - 0.7 * tm)
mouth = smoothstep(mouth_w + 0.004, mouth_w * 0.2, dm) * (1 - 0.5 * tm)
phil = smoothstep(0.007, 0.0015, d_phil) * 0.6
img *= (1 - 0.40 * smoothstep(0.04, 0.0, dm) * smoothstep(-0.005, 0.02, Vh - 0.55 - 0.1 * AU))[..., None]
img = mix(img, col("#1a110e"), np.clip(mouth * 0.85 + phil, 0, 1))
lip = gauss2(Uh, Vh, 0, 0.588, 0.04, 0.012)
img = mix(img, col("#3a2620"), np.clip(lip, 0, 0.6))

log("nose")
# fur from the bridge overlaps the top edge of the leather
top_w = smoothstep(NOSE_V + 0.0, NOSE_V - 0.06, Vh)
m_nose = smoothstep(1.3 * px, -1.3 * px, d_nose)
hn = pillow(d_nose, 0.07) + 0.025 * gauss2(Uh, Vh, 0, NOSE_V - 0.035, 0.09, 0.03)
hn += 0.012 * (gauss2(Uh, Vh, -0.062, NOSE_V + 0.025, 0.025, 0.018) + gauss2(Uh, Vh, 0.062, NOSE_V + 0.025, 0.025, 0.018))
nnx, nny, nnz = normals(blur(hn, 1.2 * S), 1.0)
nd = np.clip(nnx * LIGHT[0] + nny * LIGHT[1] + nnz * LIGHT[2], 0, 1)
seeds = np.zeros((H, W), bool)
cell = max(2, int(0.010 * R))
sy = rng.integers(0, H, (H * W) // (cell * cell))
sx = rng.integers(0, W, (H * W) // (cell * cell))
seeds[sy, sx] = True
cob = ndi.distance_transform_edt(~seeds).astype(np.float32)
cob = 1 - np.clip(cob / (cell * 0.75), 0, 1)
cob = blur(cob, 0.6 * S)
nose_alb = col("#8f5a4e") * (0.75 + 0.42 * cob)[..., None]
nose_alb = mix(nose_alb, col("#3a231f"), smoothstep(-0.020, -0.001, d_nose))
nose_alb = mix(nose_alb, col("#b97a6b"), 0.35 * gauss2(Uh, Vh, 0, NOSE_V - 0.025, 0.07, 0.03))
for s in (-1, 1):
    nose_alb = mix(nose_alb, col("#b07264"), 0.3 * gauss2(Uh, Vh, s * 0.062, NOSE_V + 0.025, 0.025, 0.018))
nost = np.zeros((H, W), np.float32)
for s in (-1, 1):
    dn, tn = sd_curve(Uh, Vh, bezier((s * 0.036, NOSE_V + 0.066), (s * 0.086, NOSE_V + 0.062),
                                     (s * 0.112, NOSE_V + 0.016), 16))
    wn = 0.014 * (1 - 0.75 * tn) ** 1.5 + 0.0025
    nost = np.maximum(nost, smoothstep(wn, wn * 0.4, dn))
groove = smoothstep(0.005, 0.001, np.abs(Uh)) * smoothstep(NOSE_V + 0.03, NOSE_V + 0.07, Vh)
nose_alb = mix(nose_alb, col("#120a09"), np.clip(nost + 0.5 * groove, 0, 0.95))
nose_light = KEY[None, None, :] * (0.12 + 0.88 * nd)[..., None] + FILL[None, None, :] * 0.7
nose_light *= (1 - 0.55 * smoothstep(NOSE_V - 0.02, NOSE_V + 0.08, Vh))[..., None]
nose_col = nose_alb * nose_light
nspec = gauss2(Uh, Vh, -0.035, NOSE_V - 0.034, 0.035, 0.011) * (0.3 + 0.7 * cob)
nose_col += (nspec * 0.7)[..., None] * KEY[None, None, :] * 0.5
img = mix(img, nose_col, m_nose)
img *= (1 - (0.18 + 0.2 * smoothstep(NOSE_V - 0.03, NOSE_V + 0.05, Vh)) * smoothstep(0.03, 0.0, d_nose) * (1 - m_nose))[..., None]

# --------------------------------------------------------------------------
# eyes
# --------------------------------------------------------------------------
log("eyes")
RI = 0.168


def periodic_noise(phi, n, r):
    vals = r.standard_normal(n + 1).astype(np.float32)
    vals[-1] = vals[0]
    x = (phi / (2 * np.pi) % 1.0) * n
    i0 = np.floor(x).astype(np.int32)
    f = x - i0
    f = f * f * (3 - 2 * f)
    return vals[i0] * (1 - f) + vals[np.minimum(i0 + 1, n)] * f


def polar_noise(phi, rn, nphi, nr, r):
    g = r.standard_normal((nr + 4, nphi)).astype(np.float32)
    ci = np.clip(rn, 0, 1.2) * nr + 1
    cj = (phi / (2 * np.pi) % 1.0) * nphi
    return ndi.map_coordinates(g, [ci, cj], order=3, mode="grid-wrap")


C_IRIS_IN = col("#b9863a")
C_IRIS_MID = col("#a49a42")
C_IRIS_OUT = col("#68803a")
C_LIMBUS = col("#33401f")

for s, (lu, lv), d_e, up, lo in ((-1, eyeL, d_eyeL, upL, loL), (1, eyeR, d_eyeR, upR, loR)):
    erng = np.random.default_rng(100 + s)
    ecx, ecy = h2i(s * EYE_C, EYE_V + 0.008)
    cu, cv = (ecx - CX) / R, (ecy - CY) / R
    bb = (np.abs(U - cu) < 0.3) & (np.abs(V - cv) < 0.3)
    ys, xs = np.where(bb)
    sl = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
    u_, v_ = U[sl] - cu, V[sl] - cv
    r = np.sqrt(u_ ** 2 + v_ ** 2)
    rn = r / RI
    phi = np.arctan2(v_, u_)
    ring_wob = 0.04 * periodic_noise(phi, 24, erng)
    t = smoothstep(0.28, 0.95, rn + ring_wob)
    base = mix(np.broadcast_to(C_IRIS_IN, (*rn.shape, 3)), C_IRIS_MID, smoothstep(0.0, 0.45, t))
    base = mix(base, C_IRIS_OUT, smoothstep(0.45, 1.0, t))
    warp = 0.05 * polar_noise(phi, rn, 40, 4, erng)
    fib = (0.55 * periodic_noise(phi + warp, 90, erng) + 0.35 * periodic_noise(phi + warp * 1.5, 220, erng)
           + 0.25 * periodic_noise(phi + warp * 2, 420, erng))
    crypt = polar_noise(phi, rn, 160, 10, erng)
    tex = 1 + 0.34 * fib + 0.18 * crypt
    coll_r = 0.40 + 0.035 * periodic_noise(phi, 36, erng)
    tex *= 1 + 0.30 * smoothstep(0.06, 0.0, np.abs(rn - coll_r))
    iris = base * tex[..., None]
    iris = mix(iris, C_LIMBUS, smoothstep(0.88, 1.0, rn + 0.03 * fib) * 0.85)
    PW, PH = 0.052, 0.124
    pq = (np.abs(u_) / PW) ** 2 + (np.abs(v_ - 0.004) / PH) ** 1.8
    pupil = smoothstep(1.12, 0.88, pq)
    iris = mix(iris, col("#3a2a12"), smoothstep(1.7, 1.0, pq) * 0.4)
    iris = mix(iris, col("#020202"), pupil)
    caustic = gauss2(u_, v_, 0.08, 0.065, 0.08, 0.07) * (1 - pupil)
    shade_e = 0.48 + 0.8 * caustic + 0.2 * smoothstep(0.0, 0.14, u_ + v_)
    lid_sh = 0.22 + 0.78 * smoothstep(0.0, 0.12, lv[sl] - up[sl])
    eye_col = iris * (shade_e * lid_sh)[..., None] * KEY[None, None, :] * 0.72
    scl = smoothstep(0.99, 1.05, rn)
    scl_col = col("#6e684f") * (0.2 + 0.25 * lid_sh)[..., None]
    eye_col = mix(eye_col, scl_col, scl)
    eye_col *= (0.30 + 0.70 * smoothstep(0.0, 0.030, -d_e[sl]))[..., None]
    env = smoothstep(0.25, -0.15, u_ + v_) * smoothstep(1.05, 0.6, rn) * 0.03 * (1 - 0.7 * pupil)
    eye_col += env[..., None] * col("#cfe0ff")[None, None, :]
    # window reflection on the cornea (soft, slightly curved quad)
    hu, hv = u_ - (-0.058), v_ - (-0.062)
    hu2 = hu * (1 + 4.0 * hv * hv) + 0.25 * hv * hv / 0.02
    win = smoothstep(0.007, -0.003, np.maximum(np.abs(hu2) - 0.013, np.abs(hv) - 0.010) - 0.006)
    win *= 0.85 + 0.15 * smoothstep(-0.02, 0.02, -hu - hv)
    glow = gauss2(hu, hv, 0, 0, 0.04, 0.035)
    small = gauss2(u_, v_, 0.095, 0.098, 0.006, 0.005)
    eye_col += (win * 1.8 + glow * 0.06 * (1 - 0.8 * pupil) + small * 0.3)[..., None] * col("#f4f7ff")[None, None, :]
    tear = smoothstep(0.010, 0.0, np.abs(lv[sl] - lo[sl] + 0.012)) * smoothstep(0.0, 0.05, -d_e[sl])
    eye_col += (tear * 0.08)[..., None] * KEY[None, None, :]
    a_e = smoothstep(0.6 * px, -0.6 * px, d_e[sl])
    img[sl] = mix(img[sl], eye_col, a_e)

# --------------------------------------------------------------------------
# stroke layer (cairo): silhouette strands, guard hairs, ear furnishings,
# whiskers. Drawn in display space, composited in linear.
# --------------------------------------------------------------------------
log("strokes")
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
ctx = cairo.Context(surf)
ctx.set_line_cap(cairo.LINE_CAP_ROUND)
EXPO = 1.6
srgb_img = lin2srgb(np.clip(1 - np.exp(-EXPO * img), 0, 1))
srng = np.random.default_rng(77)
FXf, FYf = FX.ravel(), FY.ravel()


def flow_at(x, y):
    i = int(np.clip(y, 0, H - 1)) * W + int(np.clip(x, 0, W - 1))
    return FXf[i], FYf[i]


def strand(x, y, length, width, rgb, a0, a1=0.0, curl=0.0, steps=5, follow=1.0, d0=None):
    pts = [(x, y)]
    dx, dy = d0 if d0 is not None else flow_at(x, y)
    seg = length / steps
    for _ in range(steps):
        fx, fy = flow_at(x, y)
        dx, dy = normalize2(dx * (1 - follow) + fx * follow, dy * (1 - follow) + fy * follow)
        c, s_ = math.cos(curl), math.sin(curl)
        dx, dy = dx * c - dy * s_, dx * s_ + dy * c
        x, y = x + dx * seg, y + dy * seg
        pts.append((x, y))
    grad = cairo.LinearGradient(pts[0][0], pts[0][1], pts[-1][0], pts[-1][1])
    grad.add_color_stop_rgba(0, *rgb, a0)
    grad.add_color_stop_rgba(1, *rgb, a1)
    ctx.set_source(grad)
    ctx.set_line_width(width)
    ctx.move_to(*pts[0])
    for p in pts[1:]:
        ctx.line_to(*p)
    ctx.stroke()


def sample_rgb(x, y, gain=1.0):
    c = srgb_img[int(np.clip(y, 0, H - 1)), int(np.clip(x, 0, W - 1))]
    return tuple(float(np.clip(v * gain, 0, 1)) for v in c)


avoid = (d_eyes < 0.03) | (d_nose < 0.012) | (dm < 0.015) | (d_pinna < -0.02)
# dense coat of individual hairs (vectorised geometry, drawn with cairo)
log("dense strands")
coat = (alpha > 0.98) & ~avoid
coat &= (wh > 0.5) | (d_headears > 0.02)
cand = np.flatnonzero(coat.ravel())
n_dense = int(460000 * S * S)
wts = 1.0 / furlen.ravel()[cand]
roots = srng.choice(cand, n_dense, p=wts / wts.sum())
ry, rx = np.divmod(roots, W)
x = rx + srng.uniform(-0.5, 0.5, n_dense)
y = ry + srng.uniform(-0.5, 0.5, n_dense)
Ls = furlen.ravel()[roots] * srng.uniform(1.3, 2.5, n_dense)
K = 4
pts = np.zeros((n_dense, K + 1, 2), np.float32)
pts[:, 0, 0], pts[:, 0, 1] = x, y
dx, dy = FXf[roots], FYf[roots]
cang = srng.normal(0, 0.08, n_dense)
cc, cs = np.cos(cang), np.sin(cang)
for k in range(K):
    idx = np.clip(y, 0, H - 1).astype(np.int64) * W + np.clip(x, 0, W - 1).astype(np.int64)
    dx, dy = normalize2(0.35 * dx + 0.65 * FXf[idx], 0.35 * dy + 0.65 * FYf[idx])
    dx, dy = dx * cc - dy * cs, dx * cs + dy * cc
    x = x + dx * Ls / K
    y = y + dy * Ls / K
    pts[:, k + 1, 0], pts[:, k + 1, 1] = x, y
cl = img.reshape(-1, 3)[roots] * np.exp(srng.normal(0, 0.20, n_dense))[:, None]
kind = srng.uniform(0, 1, n_dense)
cl[kind < 0.07] *= 1.55          # light guard hairs
cl[kind > 0.93] *= 0.45          # dark ticking
cl = lin2srgb(np.clip(1 - np.exp(-EXPO * cl), 0, 1))
al = srng.uniform(0.5, 0.85, n_dense)
wd = srng.uniform(0.55, 0.95, n_dense) * max(S, 0.75)
for i in range(n_dense):
    p = pts[i]
    c = cl[i]
    ctx.set_line_width(wd[i])
    ctx.set_source_rgba(c[0], c[1], c[2], al[i])
    ctx.move_to(p[0, 0], p[0, 1])
    for k in range(1, K):
        ctx.line_to(p[k, 0], p[k, 1])
    ctx.stroke()
    ctx.set_source_rgba(c[0], c[1], c[2], al[i] * 0.45)
    ctx.move_to(p[K - 1, 0], p[K - 1, 1])
    ctx.line_to(p[K, 0], p[K, 1])
    ctx.stroke()
log("edge strands")

dpx_head = d_sil * R
dpx_body = d_body * R
edge_zone = ((dpx_head < 0) & (dpx_head > -furlen * 1.4)) | \
            ((dpx_body < 0) & (dpx_body > -furlen * 1.2) & (d_headears > 0.02))
cand = np.flatnonzero(edge_zone.ravel() & ~avoid.ravel())
for i in srng.choice(cand, min(int(9000 * S * S), cand.size), replace=False):
    y, x = divmod(int(i), W)
    L = furlen[y, x] * srng.uniform(1.4, 3.2) * (0.5 if ear_w[y, x] > 0.5 else 1.0)
    rgb = sample_rgb(x, y, srng.uniform(0.85, 1.25))
    strand(x, y, L, srng.uniform(0.45, 0.9) * max(S, 0.7), rgb, srng.uniform(0.45, 0.85), 0.0,
           curl=srng.normal(0, 0.06), steps=5)

# ear furnishings: pale hairs sweeping from the medial edge and the bowl
for s in (-1, 1):
    tip = np.array(h2i(s * TIPS[s][0], TIPS[s][1]))
    pin_m = (d_pinna < -0.004) & (np.sign(Uh) == s) & (Vh > -1.22)
    ys, xs = np.where(pin_m)
    lat = lateral[ys, xs]
    medial = smoothstep(0.0, 0.08, -s * lat)
    edge_w = np.exp(-((d_pinna[ys, xs] + 0.015) / 0.03) ** 2)
    low = smoothstep(-1.0, -0.66, Vh[ys, xs])
    wgt = 0.15 + 1.6 * edge_w * medial + 1.0 * low
    wgt /= wgt.sum()
    for k in srng.choice(ys.size, int(300 * S), p=wgt):
        x, y = float(xs[k]), float(ys[k])
        to_tip = tip - (x, y)
        dirv = to_tip / np.linalg.norm(to_tip)
        a = srng.normal(0, 0.30) + s * 0.10
        d0 = (dirv[0] * math.cos(a) - dirv[1] * math.sin(a), dirv[0] * math.sin(a) + dirv[1] * math.cos(a))
        L = R * srng.uniform(0.07, 0.30)
        side = 0.55 + 0.45 * float(pin_side[int(y), int(x)])
        g = srng.uniform(0.70, 1.0) * side
        rgb = (min(1, 0.93 * g), min(1, 0.89 * g), min(1, 0.84 * g))
        strand(x, y, L, srng.uniform(0.5, 1.1) * max(S, 0.7), rgb, srng.uniform(0.4, 0.85), 0.0,
               curl=srng.normal(0, 0.06), steps=7, follow=0.0, d0=d0)
    # sparse fine hairs on the skin of the upper pinna
    up_m = pin_m & (Vh < -0.85)
    ys2, xs2 = np.where(up_m)
    for k in srng.integers(0, ys2.size, int(220 * S)):
        x, y = float(xs2[k]), float(ys2[k])
        to_tip = tip - (x, y)
        dirv = to_tip / np.linalg.norm(to_tip)
        a = srng.normal(0, 0.35)
        d0 = (dirv[0] * math.cos(a) - dirv[1] * math.sin(a), dirv[0] * math.sin(a) + dirv[1] * math.cos(a))
        rgb = sample_rgb(x, y, srng.uniform(1.1, 1.35))
        strand(x, y, R * srng.uniform(0.02, 0.06), 0.5 * max(S, 0.7), rgb, srng.uniform(0.25, 0.5), 0.0,
               curl=srng.normal(0, 0.05), steps=3, follow=0.0, d0=d0)


def whisker(p0, ang, length, bend, w0, rgb=(0.94, 0.93, 0.89), a0=0.92, a1=0.3, shadow=True):
    x0, y0 = p0
    dx, dy = math.cos(ang), math.sin(ang)
    p2 = (x0 + dx * length, y0 + dy * length)
    nxp, nyp = -dy, dx
    if nyp < 0:
        nxp, nyp = -nxp, -nyp
    p1 = (x0 + dx * length * 0.5 + nxp * bend * 0.4, y0 + dy * length * 0.5 + nyp * bend * 0.4)
    pts = bezier(p0, p1, (p2[0] + nxp * bend, p2[1] + nyp * bend), 60)
    tang = np.gradient(pts, axis=0)
    tang /= np.linalg.norm(tang, axis=1, keepdims=True)
    nrm = np.stack([-tang[:, 1], tang[:, 0]], 1)
    t = np.linspace(0, 1, len(pts))
    hw = (w0 * (1 - t) ** 1.2 + 0.3) / 2
    left = pts + nrm * hw[:, None]
    right = pts - nrm * hw[:, None]

    def poly(off):
        ctx.move_to(*(left[0] + off))
        for p in left[1:]:
            ctx.line_to(*(p + off))
        for p in right[::-1]:
            ctx.line_to(*(p + off))
        ctx.close_path()

    if shadow:
        poly(np.array((2.0, 3.0)) * S)
        ctx.set_source_rgba(0, 0, 0, 0.08)
        ctx.fill()
    poly(np.zeros(2))
    grad = cairo.LinearGradient(*pts[0], *pts[-1])
    grad.add_color_stop_rgba(0, *rgb, 0.0)
    grad.add_color_stop_rgba(0.035, *rgb, a0)
    grad.add_color_stop_rgba(0.5, *rgb, (a0 + a1) / 2)
    grad.add_color_stop_rgba(1, *rgb, a1 * 0.2)
    ctx.set_source(grad)
    ctx.fill()


wrng = np.random.default_rng(31)
row_ang = [-14, -4, 8, 20]
for (pu, pv, row, s) in pads:
    if wrng.uniform() < 0.45:
        continue
    ang = math.radians(row_ang[row] + wrng.normal(0, 5)) + TILT
    a = ang if s > 0 else math.pi - ang + 2 * TILT
    foreshort = wrng.uniform() < 0.25
    L = R * (wrng.uniform(0.45, 0.8) if foreshort else wrng.uniform(1.0, 1.6) * (1.1 - 0.1 * row))
    bend = L * wrng.uniform(0.07, 0.20)
    whisker(h2i(pu, pv), a, L, bend, w0=wrng.uniform(1.7, 2.6) * S, a0=wrng.uniform(0.7, 0.92))
for s in (-1, 1):
    for k in range(4):
        root = h2i(s * (0.20 + 0.065 * k), -0.25 - 0.012 * k)
        ang = math.radians(-62 + 10 * k + wrng.normal(0, 5)) + TILT
        a = ang if s > 0 else math.pi - ang + 2 * TILT
        whisker(root, a, R * wrng.uniform(0.32, 0.52), R * 0.035, w0=1.2 * S, a0=0.6, a1=0.2, shadow=False)
    for k in range(2):
        root = h2i(s * (0.86 + 0.03 * k), 0.10 + 0.05 * k)
        ang = math.radians(-8 + 12 * k + wrng.normal(0, 3)) + TILT
        a = ang if s > 0 else math.pi - ang + 2 * TILT
        whisker(root, a, R * wrng.uniform(0.35, 0.5), R * 0.03, w0=1.3 * S, a0=0.7, a1=0.25, shadow=False)

surf.flush()
buf = np.ndarray((H, W, 4), np.uint8, surf.get_data(), strides=(surf.get_stride(), 4, 1)).astype(np.float32) / 255
sa = buf[..., 3:4]
s_rgb = np.where(sa > 0, buf[..., [2, 1, 0]] / np.maximum(sa, 1e-6), 0)
s_lin = srgb2lin(np.clip(s_rgb, 0, 1))
s_lin = -np.log(np.clip(1 - s_lin, 1e-4, 1)) / EXPO
img = img * (1 - sa) + s_lin * sa

# --------------------------------------------------------------------------
# camera: depth of field, bloom, tone map, vignette, grain
# --------------------------------------------------------------------------
log("post")
# depth: eyes/nose plane sharp; ears slightly soft; chest and edges softer
depth = smoothstep(1.0, 2.2, V) * 1.0 + smoothstep(-0.95, -1.3, V) * 0.35
coc = np.clip(depth, 0, 1)
b1 = blur(img, 1.2 * S)
b2 = blur(img, 2.8 * S)
c3 = coc[..., None]
img = np.where(c3 < 0.5, img * (1 - 2 * c3) + b1 * 2 * c3, b1 * (2 - 2 * c3) + b2 * (2 * c3 - 1))
bright = np.clip(img - 0.9, 0, None)
img += 0.25 * blur(bright, 6 * S) + 0.15 * blur(bright, 25 * S)
img = 1 - np.exp(-EXPO * img)
out = lin2srgb(img)
sharp = (1 - coc)[..., None]
out = out + 0.45 * (out - blur(out, 1.1 * S)) * sharp
vig = 1 - 0.30 * smoothstep(0.35, 0.95, np.sqrt(((xx / W - 0.5) * 1.1) ** 2 + (yy / H - 0.45) ** 2))
out *= vig[..., None]
grain = ndi.gaussian_filter(np.random.default_rng(9).standard_normal((H, W)).astype(np.float32), 0.5)
out += (grain * 0.016)[..., None]
out = np.clip(out, 0, 1)
final = Image.fromarray((out * 255 + 0.5).astype(np.uint8))
if len(sys.argv) > 3:
    final = final.resize((int(sys.argv[3]), int(sys.argv[3])), Image.LANCZOS)
final.save(OUT)
log(f"saved {OUT}")
