"""Generate the car matcaps: soulRed (deep metallic red with clear coat), glass, gunmetal.
Matcap convention: a lit sphere seen from the camera, light from the top left (like the existing ones).
Usage: python3 matcaps.py <models/matcaps dir>"""
import sys
import numpy as np
from PIL import Image

S = 256
out_dir = sys.argv[1]
yy, xx = np.mgrid[0:S, 0:S]
x = (xx + 0.5) / S * 2 - 1
y = 1 - (yy + 0.5) / S * 2
r2 = x * x + y * y
inside = r2 <= 1
# clamp outside pixels to the rim so texture filtering at the edge stays clean
k = np.where(inside, 1, 1 / np.sqrt(np.maximum(r2, 1e-9)) * 0.999)
x, y = x * k, y * k
z = np.sqrt(np.clip(1 - x * x - y * y, 0, 1))
N = np.stack([x, y, z], -1)

def norm(v):
    v = np.array(v, float); return v / np.linalg.norm(v)

def lit(Ldir, power):
    L = norm(Ldir); H = norm(L + np.array([0, 0, 1]))
    diff = np.clip(N @ L, 0, 1)
    spec = np.clip(N @ H, 0, 1) ** power
    return diff, spec

def smooth(a, b, t):
    t = np.clip((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def save(name, rgb):
    img = np.clip(rgb, 0, 1) ** (1 / 1.0)
    Image.fromarray((img * 255).astype(np.uint8), 'RGB').save(f'{out_dir}/{name}.png')
    print('wrote', name)

col = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
fres = (1 - z) ** 2.2

# ---- Soul Red: deep shadow red, saturated mid, bright crimson flop, sharp clear-coat highlight
diff, spec = lit([-0.55, 0.65, 0.55], 140)
_, spec2 = lit([0.7, 0.35, 0.6], 40)
shadow, mid, bright = col('#3a0309'), col('#9c0b1d'), col('#e5263b')
base = shadow + (mid - shadow) * (diff[..., None] ** 0.9)
base += (bright - mid) * (diff[..., None] ** 4) * 0.9
sky = smooth(-0.1, 0.8, y)[..., None] * fres[..., None] * col('#9fb8ff') * 0.35    # clear-coat picks up the blue sky at grazing angles
rgb = base + sky + spec[..., None] * 0.95 + spec2[..., None] * col('#ff8a95') * 0.18
save('soulRed', rgb)

# ---- glass: near-black navy, broad sky reflection on top, a crisp highlight
diff, spec = lit([-0.5, 0.7, 0.5], 200)
dark, skyc = col('#070b16'), col('#5c78b8')
band = smooth(0.05, 0.75, y)[..., None]
rgb = dark + (skyc - dark) * band * 0.55 + fres[..., None] * skyc * 0.25 + spec[..., None] * 0.9
save('glass', rgb)

# ---- gunmetal: dark grey metal for the wheels
diff, spec = lit([-0.55, 0.65, 0.55], 60)
lo, hi = col('#16181c'), col('#6b7079')
rgb = lo + (hi - lo) * diff[..., None] ** 1.5 + spec[..., None] * 0.55 + fres[..., None] * col('#3c4660') * 0.3
save('gunmetal', rgb)
