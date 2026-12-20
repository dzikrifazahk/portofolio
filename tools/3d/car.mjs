// Low-poly hatchback modelled on the lines of a Mazda 3 (BP) hatch, in a Soul-Red-like paint.
// No logos or badges. Physics is unchanged: wheels at x=+0.635 / -0.475, y=±0.39, radius 0.25, centre z=0.24.
// Body = loft of rounded cross-sections along X, with wheel arches pushed into it;
// glasshouse = a second loft whose faces are split into glass / paint / trim.
// Usage: node car.mjs <models/car/default>
import earcut from 'earcut';
import { draco } from '@gltf-transform/functions';
import * as L from './lib.mjs';

const OUT = process.argv[2];
const io = await L.makeIO();

const FX = 0.635, RX = -0.475, WZ = 0.24, TRACK = 0.39, RA = 0.305; // RA = arch radius
const XN = 1.045, XT = -0.935;                                         // nose / tail
const PAINT = 'shadeSoulRed', GLASS = 'shadeGlass', BLACK = 'shadeBlack', CHROME = 'shadeMetal', GUN = 'shadeGunmetal';

// ---------- smooth 1D curves through key points (cubic Hermite) ----------
function curve(keys) {
  return x => {
    if (x <= keys[0][0]) return keys[0][1];
    if (x >= keys.at(-1)[0]) return keys.at(-1)[1];
    let i = 0; while (keys[i + 1][0] < x) i++;
    const p0 = keys[Math.max(0, i - 1)], p1 = keys[i], p2 = keys[i + 1], p3 = keys[Math.min(keys.length - 1, i + 2)];
    const h = p2[0] - p1[0], t = (x - p1[0]) / h;
    const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * h, m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * h;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
  };
}

// plan-view half width, underside, and the top of the lower body (bonnet / beltline / rear deck)
const W = curve([[-0.935, 0.34], [-0.915, 0.42], [-0.87, 0.47], [-0.78, 0.50], [-0.475, 0.512], [0.05, 0.50], [0.40, 0.505], [0.635, 0.512], [0.84, 0.497], [0.95, 0.465], [1.01, 0.41], [1.045, 0.31]]);
const ZB = curve([[-0.935, 0.27], [-0.91, 0.20], [-0.85, 0.17], [-0.6, 0.165], [0.8, 0.165], [0.95, 0.18], [1.02, 0.21], [1.045, 0.25]]);
const ZT = curve([[-0.935, 0.57], [-0.925, 0.63], [-0.90, 0.665], [-0.865, 0.685], [-0.6, 0.675], [-0.2, 0.66], [0.31, 0.64], [0.5, 0.62], [0.72, 0.592], [0.90, 0.55], [1.0, 0.508], [1.045, 0.465]]);
// roof line: windscreen, roof, rear glass

const N_TOP = 4.6, N_BOT = 4.5, ZC_K = 0.4;
const Z_SILL = 0.245, Z_BUMPER = 0.335;
const secParams = x => { const zb = ZB(x), zt = ZT(x), zc = zb + (zt - zb) * ZC_K; return { w: W(x), zb, zt, zc, ht: zt - zc, hb: zc - zb }; };

// the glasshouse sits on the body's shoulder: the height where the body is as wide as the glasshouse base
const WGB = x => W(x) - 0.055, WGT = x => W(x) - 0.17;
const shoulderZ = x => { const p = secParams(x), r = Math.min(0.999, WGB(x) / p.w); return p.zc + p.ht * Math.pow(1 - Math.pow(r, N_TOP), 1 / N_TOP); };
// roof line: windscreen, roof, rear glass (ends meet the shoulder; the bonnet / deck crown hides the glass base)
const ZR = curve([[-0.865, shoulderZ(-0.865)], [-0.82, 0.742], [-0.76, 0.80], [-0.69, 0.853], [-0.6, 0.892], [-0.45, 0.925], [-0.25, 0.943], [-0.08, 0.943], [0.02, 0.928], [0.12, 0.86], [0.22, 0.762], [0.31, shoulderZ(0.31)]]);
const archZ = x => {
  for (const xw of [FX, RX]) { const d = x - xw; if (Math.abs(d) < RA) return WZ + Math.sqrt(RA * RA - d * d); }
  return -1;
};

// half width of the lower body at height z (0 if outside)
function ySect(x, z) {
  const s = secParams(x);
  if (z > s.zt || z < s.zb) return 0;
  const n = z >= s.zc ? N_TOP : N_BOT, zn = Math.abs(z - s.zc) / (z >= s.zc ? s.ht : s.hb);
  return s.w * Math.pow(Math.max(0, 1 - Math.pow(zn, n)), 1 / n);
}

// ---------- tiny geometry helpers ----------
const centroid = t => [0, 1, 2].map(k => (t[0][k] + t[1][k] + t[2][k]) / 3);
const normal = t => {
  const u = [t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]], v = [t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
  return n.map(k => k / l);
};
function loft(rings, closed, labels) {
  // rings[i][j] -> quads between consecutive rings; returns [tri, segmentLabel]
  const tris = [];
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], B = rings[i + 1], m = A.length, lim = closed ? m : m - 1;
    for (let j = 0; j < lim; j++) { const k = (j + 1) % m; tris.push([[A[j], B[j], B[k]], labels[j]], [[A[j], B[k], A[k]], labels[j]]); }
  }
  return tris;
}
// evenly spaced points (by arc length) along a 2D polyline, endpoints included
function resample(poly, n) {
  const d = [0];
  for (let i = 1; i < poly.length; i++) d.push(d[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]));
  const total = d.at(-1), out = [];
  for (let k = 0, i = 1; k < n; k++) {
    const target = total * k / (n - 1);
    while (i < poly.length - 1 && d[i] < target) i++;
    const f = d[i] === d[i - 1] ? 0 : (target - d[i - 1]) / (d[i] - d[i - 1]);
    out.push([poly[i - 1][0] + (poly[i][0] - poly[i - 1][0]) * f, poly[i - 1][1] + (poly[i][1] - poly[i - 1][1]) * f]);
  }
  return out;
}
// a closed ring from a right half (bottom centre -> top centre) plus its mirror; one label per segment
function mirrorRing(x, right, rightLabels, closed) {
  const n = right.length - 1, pts = right.map(([y, z]) => [x, y, z]), labels = [...rightLabels];
  for (let k = n - 1; k >= (closed ? 1 : 0); k--) { pts.push([x, -right[k][0], right[k][1]]); labels.push(rightLabels[k]); }
  if (closed) labels.push(rightLabels[0]);
  return { pts, labels };
}
const flip = t => [t[0], t[2], t[1]];

// ================= chassis =================
const parts = {}; // material -> triangles
const put = (mat, tris) => { (parts[mat] ||= []).push(...tris); };
const smoothSet = new Set([PAINT, GLASS, BLACK, CHROME]);

// ---- lower body ----
{
  const R = 34, rings = [];
  let labels;
  const xs = new Set();
  for (let i = 0; i <= 96; i++) xs.add(+(XT + (XN - XT) * (0.5 - 0.5 * Math.cos(Math.PI * i / 96))).toFixed(5));
  for (const xw of [FX, RX]) for (let k = 0; k <= 24; k++) xs.add(+(xw - RA + (2 * RA) * k / 24).toFixed(5)); // dense, exact arch ends
  xs.add(-0.8);
  const stations = [...xs].sort((a, b) => a - b);
  for (const x of stations) {
    const s = secParams(x), az = archZ(x), dense = [];
    for (let k = 0; k <= 400; k++) {
      const t = -Math.PI / 2 + Math.PI * k / 400, cu = Math.cos(t), sv = Math.sin(t), n = sv >= 0 ? N_TOP : N_BOT;
      dense.push([s.w * Math.pow(Math.max(0, cu), 2 / n), s.zc + (sv >= 0 ? s.ht : s.hb) * Math.sign(sv) * Math.pow(Math.abs(sv), 2 / n)]);
    }
    let side = dense;
    if (az > 0) { // the skin starts at the arch edge
      const y0 = ySect(x, az);
      side = [[y0, az], ...dense.filter(([y, z]) => z > az + 1e-4)];
    }
    // split the skin at the sill line and the bumper line so those colour edges are clean seams
    const RS = 4, RL = 5, cutAt = (poly, z) => {
      const i = poly.findIndex(([, pz]) => pz >= z);
      if (i <= 0) return [i === 0 ? [poly[0]] : poly, i === 0 ? poly : [poly.at(-1)]];
      const [y0, z0] = poly[i - 1], [y1, z1] = poly[i], f = (z - z0) / (z1 - z0), m = [y0 + (y1 - y0) * f, z];
      return [[...poly.slice(0, i), m], [m, ...poly.slice(i)]];
    };
    const [sill, rest] = cutAt(side, Z_SILL), [low, upper] = cutAt(rest, Z_BUMPER);
    const seg = (poly, n) => poly.length > 1 ? resample(poly, n) : Array(n).fill(poly[0]);
    const pts = [...seg(sill, RS + 1), ...seg(low, RL + 1).slice(1), ...seg(upper, R - RS - RL).slice(1)];
    const right = [[0, pts[0][1]], ...pts];
    const rl = ['bottom', ...Array(RS).fill('sill'), ...Array(RL).fill('low'), ...Array(R - RS - RL - 1).fill('skin')];
    const ring = mirrorRing(x, right, rl, true);
    rings.push(ring.pts); labels = ring.labels;
  }
  let tris = loft(rings, true, labels);
  const probe = tris.filter(([t]) => Math.abs(centroid(t)[0] - 0.6) < 0.05).reduce((p, q) => centroid(q[0])[2] > centroid(p[0])[2] ? q : p)[0];
  const doFlip = normal(probe)[2] < 0;
  const cap = (ring, dir) => {
    const c = ring.reduce((a, p) => [a[0] + p[0] / ring.length, a[1] + p[1] / ring.length, a[2] + p[2] / ring.length], [0, 0, 0]);
    return ring.map((p, j) => [L.orientTo([c, p, ring[(j + 1) % ring.length]], [dir, 0, 0]), 'skin']);
  };
  tris = tris.map(([t, l]) => [doFlip ? flip(t) : t, l]);
  tris.push(...cap(rings.at(-1), 1), ...cap(rings[0], -1));
  for (const [t, label] of tris) {
    const [cx, , cz] = centroid(t);
    let mat = PAINT;
    if (label === 'bottom' || label === 'sill') mat = BLACK;                   // underside, wheel-well roofs, sills, front lip
    else if (label === 'low' && cx < -0.8) mat = BLACK;                        // rear lower bumper
    put(mat, [t]);
  }
  // inner wheel-well walls so you can't see through the car
  for (const xw of [FX, RX]) {
    const arc = [[xw + RA, 0.2]];
    for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; arc.push([xw + Math.cos(a) * RA, WZ + Math.sin(a) * RA]); }
    arc.push([xw - RA, 0.2]);
    for (const sgn of [1, -1]) put(BLACK, L.translate(L.extrudeXZ(arc, 0.004), [0, sgn * 0.262, 0]));
  }
}

// ---- glasshouse ----
const ZG = x => shoulderZ(x) - 0.003;
const GX0 = -0.865, GX1 = 0.31, GE = 5;
const gY = (x, z) => { // half width of the glasshouse at height z
  const zb = ZG(x), H = Math.max(1e-4, ZR(x) - zb), zn = Math.min(1, Math.max(0, (z - zb) / H));
  return Math.pow(1 - Math.pow(zn, GE), 1 / GE) * (WGB(x) + (WGT(x) - WGB(x)) * zn);
};
const winLow = x => ZG(x) + 0.04 + (x < -0.28 ? (-0.28 - x) * 0.55 : 0);   // side window lower edge (kicks up at the rear)
const winHigh = x => ZR(x) - 0.03;
{
  const T = 13, WIN = 6;
  const xs = new Set();
  for (let i = 0; i <= 84; i++) xs.add(+(GX0 + (GX1 - GX0) * i / 84).toFixed(5));
  for (const x of [-0.56, -0.15, -0.11, 0.03, 0.285, -0.69]) xs.add(x);
  const stations = [...xs].sort((a, b) => a - b);
  const rings = []; let labels;
  for (const x of stations) {
    const zb = ZG(x), H = Math.max(0.002, ZR(x) - zb);
    const hi = Math.max(zb, Math.min(winHigh(x), zb + H));
    const clampZ = z => Math.min(hi, Math.max(zb, z));
    const lo = clampZ(winLow(x)), cl = clampZ(winLow(x) - 0.014);
    const levels = [zb, cl, lo];
    for (let k = 1; k < WIN; k++) levels.push(lo + (hi - lo) * k / WIN);
    levels.push(hi);
    const right = levels.map(z => [gY(x, z), z]);
    // roof part: from the top of the window up and over to the centre line
    const znh = (hi - zb) / H, th = Math.asin(Math.min(1, Math.pow(znh, GE / 2)));
    const dense = [];
    for (let k = 0; k <= 200; k++) {
      const t = th + (Math.PI / 2 - th) * k / 200, zn = Math.pow(Math.sin(t), 2 / GE);
      dense.push([Math.pow(Math.cos(t), 2 / GE) * (WGB(x) + (WGT(x) - WGB(x)) * zn), zb + H * zn]);
    }
    right.push(...resample(dense, T).slice(1));
    right[right.length - 1][0] = 0;
    const rl = ['paint', 'chrome', ...Array(WIN).fill('win'), ...Array.from({ length: T - 1 }, (_, k) => k < 2 ? 'rail' : k < 4 ? 'rail2' : k < 6 ? 'rail3' : 'top')];
    const ring = mirrorRing(x, right, rl, false);
    rings.push(ring.pts); labels = ring.labels;
  }
  let tris = loft(rings, false, labels);
  const probe = tris.filter(([t]) => Math.abs(centroid(t)[0] + 0.2) < 0.05).reduce((p, q) => centroid(q[0])[2] > centroid(p[0])[2] ? q : p)[0];
  if (normal(probe)[2] < 0) tris = tris.map(([t, l]) => [flip(t), l]);
  for (const [t, label] of tris) {
    const [cx] = centroid(t);
    let mat = PAINT;
    if (label === 'chrome' && cx > -0.56 && cx < 0.285) mat = CHROME;
    else if (label === 'win' && cx > -0.56 && cx < 0.285) mat = (cx > -0.15 && cx < -0.11) ? BLACK : GLASS;  // side glass, black B-pillar
    else if ((label === 'top' || label === 'rail2' || label === 'rail3') && cx > 0.03 && cx < 0.295) mat = GLASS; // windscreen
    else if (label === 'top' && cx < -0.69 && cx > -0.855) mat = GLASS;                                      // hatch glass (thick C-pillars)
    put(mat, [t]);
  }
}

// ---- decals projected on the nose / tail ----
// surfX(y, z, dir): x of the body surface seen from the front (dir=1) or the back (dir=-1)
function surfX(y, z, dir) {
  const inside = x => ySect(x, z) >= Math.abs(y);
  let x = dir > 0 ? XN : XT;
  if (inside(x)) return x;
  const step = 0.002 * -dir;
  for (let k = 0; k < 600 && !inside(x); k++) x += step;
  return x;
}
function subdivide(tris, levels) {
  for (let l = 0; l < levels; l++) {
    const out = [];
    for (const [a, b, c] of tris) {
      const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      const ab = m(a, b), bc = m(b, c), ca = m(c, a);
      out.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
    }
    tris = out;
  }
  return tris;
}
function decal(poly, dir, { lift = 0.004, depth = 0.02, levels = 3 } = {}) {
  const idx = earcut(poly.flat()), flat = [];
  for (let i = 0; i < idx.length; i += 3) flat.push([poly[idx[i]], poly[idx[i + 1]], poly[idx[i + 2]]]);
  const P = ([y, z], d) => [surfX(y, z, dir) + dir * d, y, z];
  const out = subdivide(flat, levels).map(t => L.orientTo(t.map(p => P(p, lift)), [dir, 0, 0]));
  for (let i = 0; i < poly.length; i++) { // thin side walls
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const n = [0, b[1] - a[1], -(b[0] - a[0])];
    for (const t of L.quad(P(a, lift), P(b, lift), P(b, -depth), P(a, -depth))) out.push(L.orientTo(t, area(poly) > 0 ? n : n.map(k => -k)));
  }
  return out;
}
const area = poly => poly.reduce((s, [x, y], i) => { const [x2, y2] = poly[(i + 1) % poly.length]; return s + x * y2 - x2 * y; }, 0) / 2;
const mirrorPoly = poly => poly.map(([y, z]) => [-y, z]).reverse();
const both = (poly, dir, opts) => [...decal(poly, dir, opts), ...decal(mirrorPoly(poly), dir, opts)];

// front: big shield grille, chrome wing under it, slim headlights with an LED line
{
  const half = [[0, 0.447], [0.165, 0.442], [0.2, 0.424], [0.238, 0.33], [0.242, 0.29], [0.222, 0.258], [0.17, 0.247], [0, 0.243]];
  const grille = [...half, ...mirrorPoly(half).slice(1, -1)].reverse();
  put(BLACK, decal(grille.reverse(), 1, { lift: 0.006 }));
  put(CHROME, decal([[-0.2, 0.228], [0.2, 0.228], [0.226, 0.24], [0.2, 0.236], [-0.2, 0.236], [-0.226, 0.24]], 1, { lift: 0.006, levels: 2 }));
  const lamp = [[0.205, 0.425], [0.228, 0.453], [0.3, 0.474], [0.385, 0.49], [0.405, 0.478], [0.375, 0.462], [0.29, 0.446], [0.235, 0.422]];
  put(GLASS, both(lamp, 1, { lift: 0.005 }));
  put('pureWhite', both([[0.24, 0.43], [0.3, 0.449], [0.37, 0.463], [0.37, 0.457], [0.3, 0.443], [0.242, 0.425]], 1, { lift: 0.009, levels: 2 }));
}
// back: smoked tail-light housings, plate recess with a blank plate, exhaust tips
{
  const tail = [[0.16, 0.612], [0.28, 0.628], [0.38, 0.64], [0.405, 0.628], [0.39, 0.6], [0.28, 0.592], [0.17, 0.594]];
  put(BLACK, both(tail, -1, { lift: 0.005 }));
  put(BLACK, decal([[-0.135, 0.33], [0.135, 0.33], [0.135, 0.42], [-0.135, 0.42]], -1, { lift: 0.004, levels: 2 }));
  put('shadeWhite', decal([[-0.115, 0.343], [0.115, 0.343], [0.115, 0.405], [-0.115, 0.405]], -1, { lift: 0.008, levels: 2 }));
  for (const y of [0.31, -0.31]) {
    const x0 = surfX(y, 0.215, -1);
    put(CHROME, L.cyl('x', [y, 0.215], x0 - 0.035, x0 + 0.04, 0.032, 0.032, 14));
    put(BLACK, L.cyl('x', [y, 0.215], x0 - 0.036, x0 - 0.03, 0.022, 0.022, 14));
  }
}
// rear roof spoiler (gloss black) over the hatch glass
{
  const prof = [[-0.6, 0.889], [-0.6, 0.9], [-0.7, 0.871], [-0.742, 0.853], [-0.7, 0.85]];
  const hw = WGT(-0.69) + 0.004;
  put(PAINT, L.extrudeXZ(prof, hw, (x) => 1 - Math.max(0, -0.6 - x) * 0.25));
}
// mirrors (body colour, black base), chrome door handles, shark fin
{
  for (const s of [1, -1]) {
    const gy = gY(0.235, 0.7);
    const shell = L.translate(L.extrudeXZ([[0.272, 0.682], [0.272, 0.735], [0.238, 0.745], [0.188, 0.731], [0.182, 0.697], [0.212, 0.682]], 0.036, (x, z) => 1 - Math.max(0, 0.21 - x) * 1.5), [0, s * (gy + 0.062), 0]);
    put(PAINT, shell);
    put(BLACK, L.boxC([0.25, s * (gy + 0.016), 0.692], [0.045, 0.034, 0.022]));
    for (const [hx, hz] of [[0.03, 0.6], [-0.36, 0.615]]) {
      const y = ySect(hx, hz) + 0.004;
      put(CHROME, L.boxC([hx, s * y, hz], [0.075, 0.012, 0.016]));
    }
  }
  const z0 = ZR(-0.53) - 0.006;
  put(PAINT, L.translate(L.extrudeXZ([[0.055, 0], [-0.055, 0], [-0.045, 0.032], [-0.018, 0.04]], 0.014, (x, z) => 1 - z * 8), [-0.53, 0, z0]));
}

{
  const ctx = L.newDoc();
  let n = 1;
  for (const [mat, tris] of Object.entries(parts)) {
    const name = `${mat}_${String(n++).padStart(3, '0')}`;
    if (smoothSet.has(mat)) L.addMeshSmooth(ctx, name, tris, 38); else L.addMesh(ctx, name, tris);
  }
  await ctx.doc.transform(draco({ quantizePosition: 14, quantizeNormal: 10 })); // the game ships a Draco decoder
  await L.write(io, ctx, `${OUT}/chassis.glb`);
}

// ================= wheel (axis along Y, rim face on +Y like the original) =================
{
  const ctx = L.newDoc();
  const c = [FX, TRACK, WZ];  // y offsets below are relative to the wheel centre
  const tyre = L.latheY([[0.17, -0.11], [0.226, -0.11], [0.248, -0.085], [0.252, 0], [0.248, 0.085], [0.226, 0.11], [0.193, 0.11]], c, 32);
  L.addMesh(ctx, 'shadeBlack_001', tyre);
  // dark dish behind the spokes, polished lip
  L.addMesh(ctx, 'shadeBlack_002', L.latheY([[0.19, 0.07], [0.0, 0.07]], c, 32));
  L.addMesh(ctx, 'shadeMetal_001', L.latheY([[0.193, 0.109], [0.176, 0.104], [0.176, 0.07]], c, 32));
  // five double spokes, slightly concave
  const spokes = [];
  const P = (r, a, y) => [c[0] + Math.cos(a) * r, c[1] + y, c[2] + Math.sin(a) * r];
  for (let i = 0; i < 5; i++) for (const off of [-0.13, 0.13]) {
    const a = (i / 5) * Math.PI * 2 + off, r0 = 0.052, r1 = 0.18, w0 = 0.22, w1 = 0.1;
    const f = [P(r0, a - w0 / 2, 0.104), P(r1, a - w1 / 2, 0.09), P(r1, a + w1 / 2, 0.09), P(r0, a + w0 / 2, 0.104)];
    const b = f.map(p => [p[0], c[1] + 0.07, p[2]]);
    spokes.push(...L.quad(...f).map(t => L.orientTo(t, [0, 1, 0])));
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4, mid = [(f[k][0] + f[k2][0]) / 2 - c[0], 0, (f[k][2] + f[k2][2]) / 2 - c[2]];
      const dir = k === 0 ? [-Math.sin(a), 0, Math.cos(a)].map(v => -v) : k === 2 ? [-Math.sin(a), 0, Math.cos(a)] : k === 1 ? mid : mid.map(v => -v);
      spokes.push(...L.quad(f[k], f[k2], b[k2], b[k]).map(t => L.orientTo(t, dir)));
    }
  }
  L.addMesh(ctx, 'shadeGunmetal_001', [...spokes, ...L.latheY([[0.06, 0.098], [0.06, 0.104], [0.035, 0.112], [0, 0.114]], c, 20)]);
  L.addMesh(ctx, 'shadeBlack_003', L.latheY([[0.028, 0.1145], [0, 0.116]], c, 16));
  L.addEmpty(ctx, 'center_001', c);
  await L.write(io, ctx, `${OUT}/wheel.glb`);
}

// ================= antenna: the shark fin is part of the body, nothing swings =================
{
  const ctx = L.newDoc();
  L.addEmpty(ctx, 'center_001', [-0.53, 0, ZR(-0.53)]);
  await L.write(io, ctx, `${OUT}/antena.glb`);
}

// ================= lights (the game tints these and brightens them when braking / reversing) =================
{
  const ring = (cy, cz, r0, r1) => { const out = []; for (let i = 0; i < 16; i++) { const a0 = i / 16 * Math.PI * 2, a1 = (i + 1) / 16 * Math.PI * 2; out.push([[cy + Math.cos(a0) * r0, cz + Math.sin(a0) * r0], [cy + Math.cos(a0) * r1, cz + Math.sin(a0) * r1], [cy + Math.cos(a1) * r1, cz + Math.sin(a1) * r1], [cy + Math.cos(a1) * r0, cz + Math.sin(a1) * r0]]); } return out; };
  const ctx = L.newDoc();
  const tris = [];
  for (const s of [1, -1]) for (const cy of [0.245, 0.33]) for (const seg of ring(s * cy, 0.613, 0.012, 0.022)) tris.push(...decal(seg, -1, { lift: 0.009, depth: 0.004, levels: 0 }));
  // thin light bar along the housing
  tris.push(...both([[0.17, 0.6], [0.39, 0.606], [0.39, 0.6], [0.17, 0.596]], -1, { lift: 0.009, depth: 0.004, levels: 1 }));
  L.addMesh(ctx, 'pureRed_001', tris);
  await L.write(io, ctx, `${OUT}/backLightsBrake.glb`);
}
{
  const ctx = L.newDoc();
  L.addMesh(ctx, 'pureYellow_001', both([[0.3, 0.262], [0.37, 0.265], [0.37, 0.282], [0.3, 0.28]], -1, { lift: 0.006, levels: 1 }));
  await L.write(io, ctx, `${OUT}/backLightsReverse.glb`);
}
