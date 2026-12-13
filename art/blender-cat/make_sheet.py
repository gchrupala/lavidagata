"""Crop the rendered walk frames to the game's sprite box and pack them into one strip.

Usage: python3 make_sheet.py FRAMEDIR OUT.webp [frame_px]

The crop is a square whose bottom sits a little below the paws (the cartoon cat in
js/cats.js stands at 93% of its 200x200 box), wide enough for every frame.
Prints the stride as a fraction of the frame width, which js/cats.js needs.
"""
import glob
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, __file__.rsplit("/", 1)[0])
import walk_rig as W  # noqa: E402

frames = sorted(glob.glob(f"{sys.argv[1]}/frame_*.png"))
out = sys.argv[2]
px = int(sys.argv[3]) if len(sys.argv) > 3 else 300
ims = [Image.open(f).convert("RGBA") for f in frames]
S = ims[0].size[0]
ORTHO = 11.6                      # must match walk.py

# the cat itself: pixels that are clearly opaque (the shadow is faint)
union = np.zeros(ims[0].size[::-1], bool)
for im in ims:
    union |= np.asarray(im)[..., 3] > 200
ys, xs = np.nonzero(union)
x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
feet = y1
side = max(x1 - x0 + 24, int((feet - y0 + 10) / 0.93))
side = min(side, S)
top = max(0, min(feet - int(0.93 * side), S - side))
left = int(np.clip((x0 + x1) / 2 - side / 2, 0, S - side))
box = (left, top, left + side, top + side)
print(f"cat bbox x {x0}-{x1}, y {y0}-{y1}; crop {box}")

def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


# The shadow catcher leaves a wide, faint floor shadow (pure black, low alpha) that
# would end in a hard rectangle at the crop edges: fade it out towards the edges.
u = np.linspace(0, 1, side)
fade = (smooth(0, 0.2, u) * smooth(1, 0.8, u))[None, :] * smooth(1, 0.95, u)[:, None]


def deshadow(im):
    a = np.asarray(im).copy()
    shadow = a[..., :3].max(-1) <= 2
    a[..., 3] = np.where(shadow, a[..., 3] * fade, a[..., 3]).astype(np.uint8)
    return Image.fromarray(a)


sheet = Image.new("RGBA", (px * len(ims), px), (0, 0, 0, 0))
for i, im in enumerate(ims):
    sheet.paste(deshadow(im.crop(box)).resize((px, px), Image.LANCZOS), (i * px, 0))
sheet.save(out, "WEBP", quality=82, alpha_quality=90, method=6)
units = ORTHO * side / S
print(f"{len(ims)} frames of {px}px -> {out}; frame = {units:.2f} units, "
      f"stride per cycle = {W.STRIDE / units:.4f} of the frame width")
