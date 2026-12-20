// Intro area: a race track around the start, start/finish gantry, tyre stacks,
// re-placed trees/rocks, matching collision and a regenerated baked floor shadow.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as L from './lib.mjs';

const [, , SRC_BASE, OUT_DIR] = process.argv;
const io = await L.makeIO();

// ---------------- layout ----------------
export const TRACK = { x0: -13, x1: 11.5, y0: -12, y1: 7, r: 5, half: 1.4 }; // centre-line rounded rect
const TREES = [[-6, 11], [-1.5, 12.5], [3.5, 11.2], [8.5, 12], [-11, 10.5], [-18, -3], [-17.5, 2.5], [16.5, 7.5], [-8.5, -5], [6.8, -7.2]];
const ROCKS = [[-6.5, -8], [4.2, -5.4], [-9.6, -1.2], [8.3, 1.6], [-3.2, 0.6]];
const GANTRY_X = -4;
const TYRES = (() => {
  const { x0, x1, y0, y1, r } = TRACK, d = (r + 3.0) * Math.SQRT1_2;
  return [[x0 + r - d, y1 - r + d], [x1 - r + d, y1 - r + d], [x1 - r + d, y0 + r - d], [x0 + r - d, y0 + r - d]];
})();

// ---------------- helpers ----------------
function centerline(step = 0.25) {
  // rounded rectangle, counter-clockwise, as {p:[x,y], n:[nx,ny]} (n = outward normal)
  const { x0, x1, y0, y1, r } = TRACK, pts = [];
  const seg = (a, b) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / step)); const dx = (b[0] - a[0]) / len, dy = (b[1] - a[1]) / len; for (let i = 0; i < n; i++) pts.push({ p: [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], n: [dy, -dx], straight: true }); };
  const arc = (cx, cy, a0) => { const n = Math.round((Math.PI / 2 * r) / step); for (let i = 0; i < n; i++) { const a = a0 + (i / n) * Math.PI / 2; pts.push({ p: [cx + Math.cos(a) * r, cy + Math.sin(a) * r], n: [Math.cos(a), Math.sin(a)], straight: false }); } };
  seg([x0 + r, y0], [x1 - r, y0]); arc(x1 - r, y0 + r, -Math.PI / 2);
  seg([x1, y0 + r], [x1, y1 - r]); arc(x1 - r, y1 - r, 0);
  seg([x1 - r, y1], [x0 + r, y1]); arc(x0 + r, y1 - r, Math.PI / 2);
  seg([x0, y1 - r], [x0, y0 + r]); arc(x0 + r, y0 + r, Math.PI);
  return pts;
}
const off = (c, d) => [c.p[0] + c.n[0] * d, c.p[1] + c.n[1] * d];
function strip(pts, dIn, dOut, z, from = 0, to = pts.length, closed = true) {
  const tris = [];
  const last = closed ? to : to - 1;
  for (let i = from; i < last; i++) {
    const a = pts[i % pts.length], b = pts[(i + 1) % pts.length];
    const [ai, ao, bi, bo] = [off(a, dIn), off(a, dOut), off(b, dIn), off(b, dOut)];
    tris.push(...L.quad([ai[0], ai[1], z], [ao[0], ao[1], z], [bo[0], bo[1], z], [bi[0], bi[1], z]));
  }
  return tris.map(t => { // make them face up
    const u = [t[1][0] - t[0][0], t[1][1] - t[0][1]], v = [t[2][0] - t[0][0], t[2][1] - t[0][1]];
    return u[0] * v[1] - u[1] * v[0] < 0 ? [t[0], t[2], t[1]] : t;
  });
}

// ---------------- base model ----------------
const doc = await io.read(SRC_BASE);
const root = doc.getRoot();
const scene = root.listScenes()[0];
const ctx = { doc, buffer: root.listBuffers()[0], scene };
const find = n => root.listNodes().find(x => x.getName() === n);
const tmplCanopy = find('shadeGreen'), tmplTrunk = find('shadeBrown.003'), tmplRock = find('shadeWhite_002');
// remove every tree, rock and pebble (keep the floor)
const templates = new Set([tmplCanopy, tmplTrunk, tmplRock]);
for (const n of root.listNodes()) if (n.getMesh() && !/^floor/.test(n.getName()) && !templates.has(n)) n.dispose();

let uid = 1;
const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const cloneAt = (tmpl, x, y, rotZ = 0) => {
  const t = tmpl.getTranslation();
  const c = doc.createNode(tmpl.getName().replace(/[._]\d+$/, '') + `_${700 + uid++}`)
    .setMesh(tmpl.getMesh()).setScale(tmpl.getScale()).setTranslation([x, y, t[2]])
    .setRotation(qmul([0, 0, Math.sin(rotZ / 2), Math.cos(rotZ / 2)], tmpl.getRotation()));
  scene.addChild(c); return c;
};
for (const [x, y] of TREES) { const r = ((x * 7 + y * 3) % 4) * Math.PI / 2; cloneAt(tmplCanopy, x, y, r); cloneAt(tmplTrunk, x, y, r); }
for (const [x, y] of ROCKS) cloneAt(tmplRock, x, y, (x + y) * 0.7);
for (const t of templates) t.dispose();

const add = (mat, tris) => L.addMesh(ctx, `${mat}_${800 + uid++}`, tris);
const pts = centerline();
const { half } = TRACK;
const Z = 0.012;
add('shadeBlack', strip(pts, -half, half, Z));                     // asphalt
add('shadeWhite', strip(pts, half - 0.08, half - 0.02, Z + 0.004)); // outer edge line
add('shadeWhite', strip(pts, -half + 0.02, -half + 0.08, Z + 0.004)); // inner edge line
// dashed centre line on straights
for (let i = 0; i < pts.length; i += 8) {
  if (!pts[i].straight || !pts[(i + 4) % pts.length].straight) continue;
  add('shadeWhite', strip(pts, -0.04, 0.04, Z + 0.004, i, i + 4, false));
}
// red / white curbs on the outside and inside of every corner
{
  let k = 0;
  for (let i = 0; i < pts.length; i += 2) {
    if (pts[i].straight) continue;
    const mat = (k++ % 2) ? 'shadeRed' : 'shadeWhite';
    add(mat, strip(pts, half, half + 0.4, 0.03, i, i + 2, false));
    add(mat, strip(pts, -half - 0.4, -half, 0.03, i, i + 2, false));
  }
}
// checkered start / finish line across the south straight
{
  const n = 8, w = (2 * half) / n;
  for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) {
    const y = TRACK.y0 - half + i * w, x = GANTRY_X + 0.2 + row * w;
    add((i + row) % 2 ? 'shadeBlack' : 'shadeWhite', L.box([x, y, Z], [x + w, y + w, Z + 0.008]));
  }
}
// start gantry: two pillars + beam with checkered band and start lights
{
  const yA = TRACK.y0 - half - 0.45, yB = TRACK.y0 + half + 0.45, x = GANTRY_X;
  for (const y of [yA, yB]) add('shadeOrange', L.boxC([x, y, 1.45], [0.4, 0.4, 2.9]));
  add('shadeOrange', L.box([x - 0.25, yA - 0.2, 2.9], [x + 0.25, yB + 0.2, 3.45]));
  const n = 12, w = (yB - yA + 0.4) / n;
  for (let i = 0; i < n; i++) for (let row = 0; row < 2; row++) {
    const y = yA - 0.2 + i * w, z = 2.95 + row * 0.23;
    add((i + row) % 2 ? 'shadeBlack' : 'shadeWhite', L.box([x + 0.25, y, z], [x + 0.28, y + w, z + 0.23]));
  }
  for (let i = 0; i < 4; i++) add('shadeRed', L.sphere([x + 0.3, TRACK.y0 - 0.9 + i * 0.6, 3.75], 0.13, 8, 5));
  add('shadeOrange', L.box([x - 0.1, yA + 0.6, 3.45], [x + 0.1, yB - 0.6, 3.6]));
  for (let i = 0; i < 4; i++) add('shadeOrange', L.cyl('z', [x, TRACK.y0 - 0.9 + i * 0.6], 3.6, 3.75, 0.05));
}
// tyre stacks at the corners
for (const [tx, ty] of TYRES) {
  for (const [dx, dy] of [[0, 0], [0.62, 0.25], [0.2, 0.65]]) {
    for (let lvl = 0; lvl < 3; lvl++) {
      const z = lvl * 0.26;
      add('shadeBlack', L.cyl('z', [tx + dx, ty + dy], z, z + 0.24, 0.32, 0.32, 12));
      add(lvl === 2 ? 'shadeWhite' : 'shadeBlack', L.cyl('z', [tx + dx, ty + dy], z + 0.24, z + 0.26, 0.2, 0.2, 12));
    }
  }
}
await io.write(`${OUT_DIR}/base.glb`, doc);
console.log('wrote base');

// ---------------- collision ----------------
{
  const col = L.newDoc();
  const cube = (name, [cx, cy, cz], [sx, sy, sz], rz = 0) => {
    const n = L.addMesh(col, name, L.box([-0.5, -0.5, -0.5], [0.5, 0.5, 0.5]));
    n.setTranslation([cx, cy, cz]).setScale([sx, sy, sz]).setRotation([0, 0, Math.sin(rz / 2), Math.cos(rz / 2)]);
  };
  let i = 0;
  for (const [x, y] of TREES) cube(`Cube_${i++}`, [x, y, 1.54], [1.05, 1.05, 3.03]);
  for (const [x, y] of ROCKS) cube(`Cube_${i++}`, [x, y, 0.32], [1.04, 1.04, 0.62], (x + y) * 0.7);
  const yA = TRACK.y0 - half - 0.45, yB = TRACK.y0 + half + 0.45;
  for (const y of [yA, yB]) cube(`Cube_${i++}`, [GANTRY_X, y, 1.45], [0.4, 0.4, 2.9]);
  for (const [tx, ty] of TYRES) cube(`Cube_${i++}`, [tx + 0.27, ty + 0.3, 0.39], [1.3, 1.3, 0.78]);
  await L.write(io, col, `${OUT_DIR}/collision.glb`);
}

// ---------------- baked floor shadow (512px over the 30x30 floor) ----------------
{
  const spec = { trees: TREES, rocks: ROCKS, pillars: [[GANTRY_X, TRACK.y0 - half - 0.45], [GANTRY_X, TRACK.y0 + half + 0.45]], tyres: TYRES.map(([x, y]) => [x + 0.27, y + 0.3]) };
  fs.writeFileSync(new URL("./source/.intro-shadow.json", import.meta.url).pathname, JSON.stringify(spec));
  execFileSync('python3', ['-I', new URL('./intro_shadow.py', import.meta.url).pathname, new URL("./source/.intro-shadow.json", import.meta.url).pathname, `${OUT_DIR}/floorShadow.png`], { stdio: 'inherit' });
}
