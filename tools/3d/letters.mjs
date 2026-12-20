// 3D name letters for the intro area (knockable physics objects).
// Each letter: base.glb (white extruded glyph, standing in the XZ plane, facing -Y)
// and collision.glb (one Cube box + center node). Letters are authored around the origin;
// the game places them with an offset.
import fs from 'node:fs';
import opentype from 'opentype.js';
import earcut from 'earcut';
import * as L from './lib.mjs';

const [, , OUT_DIR, FONT = '/System/Library/Fonts/Supplemental/Arial Black.ttf', CHARS = 'DZIKRFA'] = process.argv;
const font = opentype.parse(fs.readFileSync(FONT).buffer);
const CAP = 1.3;          // letter height (world units)
const DEPTH = 0.42;       // thickness along Y
const capUnits = font.tables.os2.sCapHeight || font.charToGlyph("H").getBoundingBox().y2;
const size = CAP / (capUnits / font.unitsPerEm);
const io = await L.makeIO();

const area = c => c.reduce((s, [x, y], i) => { const [x2, y2] = c[(i + 1) % c.length]; return s + x * y2 - x2 * y; }, 0) / 2;
function inside([px, py], poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

function contours(ch) {
  const cmds = font.getPath(ch, 0, 0, size).commands;
  const out = []; let cur = [], last = [0, 0];
  const push = p => { cur.push(p); last = p; };
  for (const c of cmds) {
    if (c.type === 'M') { if (cur.length) out.push(cur); cur = []; push([c.x, -c.y]); }
    else if (c.type === 'L') push([c.x, -c.y]);
    else if (c.type === 'Q') { const [x0, y0] = last; for (let t = 1; t <= 6; t++) { const s = t / 6, u = 1 - s; push([u * u * x0 + 2 * u * s * c.x1 + s * s * c.x, u * u * y0 + 2 * u * s * -c.y1 + s * s * -c.y]); } }
    else if (c.type === 'C') { const [x0, y0] = last; for (let t = 1; t <= 8; t++) { const s = t / 8, u = 1 - s; push([u * u * u * x0 + 3 * u * u * s * c.x1 + 3 * u * s * s * c.x2 + s * s * s * c.x, u * u * u * y0 + 3 * u * u * s * -c.y1 + 3 * u * s * s * -c.y2 + s * s * s * -c.y]); } }
    else if (c.type === 'Z') { if (cur.length) out.push(cur); cur = []; }
  }
  if (cur.length) out.push(cur);
  // drop duplicate closing points
  return out.map(c => { const r = c.filter((p, i) => i === 0 || Math.hypot(p[0] - c[i - 1][0], p[1] - c[i - 1][1]) > 1e-6); if (Math.hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) < 1e-6) r.pop(); return r; });
}

const meta = {};
for (const ch of CHARS) {
  let cs = contours(ch);
  // centre horizontally, sit on z=0
  const xs = cs.flat().map(p => p[0]), zs = cs.flat().map(p => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs);
  const cx = (minX + maxX) / 2;
  cs = cs.map(c => c.map(([x, z]) => [x - cx, z - minZ]));
  const width = maxX - minX, height = Math.max(...zs) - minZ;

  // classify: the biggest-|area| contours that are not inside another are outers
  const items = cs.map(c => ({ c, a: area(c) })).sort((p, q) => Math.abs(q.a) - Math.abs(p.a));
  const outers = [];
  for (const it of items) {
    const parent = outers.find(o => inside(it.c[0], o.c));
    if (parent) parent.holes.push(it.c); else outers.push({ c: it.c, holes: [] });
  }
  const tris = [];
  const y0 = -DEPTH / 2, y1 = DEPTH / 2;
  const P = ([x, z], y) => [x, y, z];
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const nrm = t => { const u = [t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]], v = [t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
  const orient = (t, d) => dot(nrm(t), d) < 0 ? [t[0], t[2], t[1]] : t;
  for (const o of outers) {
    const outer = area(o.c) > 0 ? o.c : [...o.c].reverse();          // CCW (x right, z up)
    const holes = o.holes.map(h => (area(h) < 0 ? h : [...h].reverse())); // CW
    const flat = [...outer, ...holes.flat()];
    const holeIdx = []; let n = outer.length; for (const h of holes) { holeIdx.push(n); n += h.length; }
    const idx = earcut(flat.flat(), holeIdx);
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [flat[idx[i]], flat[idx[i + 1]], flat[idx[i + 2]]];
      tris.push(orient([P(a, y0), P(b, y0), P(c, y0)], [0, -1, 0]));
      tris.push(orient([P(a, y1), P(b, y1), P(c, y1)], [0, 1, 0]));
    }
    for (const ring of [outer, ...holes]) {
      for (let i = 0; i < ring.length; i++) {
        const p = ring[i], q = ring[(i + 1) % ring.length];
        const out = [q[1] - p[1], 0, -(q[0] - p[0])];
        for (const t of L.quad(P(p, y0), P(q, y0), P(q, y1), P(p, y1))) tris.push(orient(t, out));
      }
    }
  }

  const base = L.newDoc();
  L.addMesh(base, 'shadeWhite_001', tris);
  const dir = `${OUT_DIR}/${ch.toLowerCase()}`;
  fs.mkdirSync(dir, { recursive: true });
  await L.write(io, base, `${dir}/base.glb`);

  // collision: a single box (unit cube scaled through the node) + center node
  const col = L.newDoc();
  const cube = L.addMesh(col, 'Cube_001', L.box([-0.5, -0.5, -0.5], [0.5, 0.5, 0.5]));
  cube.setTranslation([0, 0, height / 2]).setScale([width, DEPTH, height]);
  L.addEmpty(col, 'center_001', [0, 0, height / 2]);
  await L.write(io, col, `${dir}/collision.glb`);
  meta[ch] = +width.toFixed(3);
}
console.log(JSON.stringify(meta));
