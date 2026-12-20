"""Paint the intro floor shadow texture (white = no shadow) for the new layout."""
import json, math, sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops

spec = json.load(open(sys.argv[1]))
S = 512
def px(x, y): return ((x + 15) / 30 * S, (15 - y) / 30 * S)
U = S / 30  # pixels per unit

soft = Image.new('L', (S, S), 0)   # accumulated darkness for soft shadows
hard = Image.new('L', (S, S), 0)   # contact shadows
ds, dh = ImageDraw.Draw(soft), ImageDraw.Draw(hard)

def ellipse(d, cx, cy, rx, ry, v):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=v)

for x, y in spec['trees']:
    tx, ty = px(x, y)
    # long soft shadow towards +y (up in the image) and slightly +x, like the original bake
    for k in range(8):
        t = k / 7
        ellipse(ds, tx + t * 1.1 * U, ty - t * 3.2 * U, (0.5 + t * 0.9) * U, (0.5 + t * 0.9) * U, int(70 * (1 - t) + 25))
    ellipse(dh, tx, ty, 0.17 * U, 0.17 * U, 235)
for x, y in spec['rocks']:
    cx, cy = px(x, y)
    dh.rounded_rectangle([cx - 0.48 * U, cy - 0.48 * U, cx + 0.48 * U, cy + 0.48 * U], radius=4, fill=245)
    ellipse(ds, cx + 0.2 * U, cy - 0.6 * U, 0.9 * U, 1.1 * U, 70)
for x, y in spec['pillars']:
    cx, cy = px(x, y)
    dh.rectangle([cx - 0.22 * U, cy - 0.22 * U, cx + 0.22 * U, cy + 0.22 * U], fill=245)
    for k in range(6):
        t = k / 5
        ellipse(ds, cx + t * 0.9 * U, cy - t * 2.6 * U, (0.35 + t * 0.4) * U, (0.35 + t * 0.4) * U, int(80 * (1 - t) + 20))
for x, y in spec['tyres']:
    cx, cy = px(x, y)
    ellipse(dh, cx, cy, 0.68 * U, 0.68 * U, 240)
    ellipse(ds, cx + 0.2 * U, cy - 0.5 * U, 1.1 * U, 1.2 * U, 80)

soft = soft.filter(ImageFilter.GaussianBlur(9))
hard = hard.filter(ImageFilter.GaussianBlur(1.5))
dark = ImageChops.lighter(soft, hard)
out = ImageChops.invert(dark)
out.save(sys.argv[2])
print('wrote', sys.argv[2])
