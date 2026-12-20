// Replace the human statues on the crossroads plinths with themed sculptures.
// Plinths (5.4 x 5.4, top at z~0.96) and their collision boxes are kept as-is.
import { getBounds } from '@gltf-transform/core';
import * as L from './lib.mjs';

const [, , SRC, OUT] = process.argv;
const io = await L.makeIO();
const doc = await io.read(SRC);
const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];
const buffer = doc.getRoot().listBuffers()[0];
const ctx = { doc, buffer, scene };

const PLINTHS = [[0, 0], [9, 9], [-9, 9], [9, -9], [-9, -9]];
const TOP = 0.96;

// 1) remove everything standing on a plinth
let removed = 0;
for (const node of doc.getRoot().listNodes()) {
  const name = node.getName();
  if (!node.getMesh() || /^(floor|easterEgg)/i.test(name)) continue;
  const b = getBounds(node);
  const cx = (b.min[0] + b.max[0]) / 2, cy = (b.min[1] + b.max[1]) / 2;
  const onPlinth = PLINTHS.some(([px, py]) => Math.abs(cx - px) < 3.5 && Math.abs(cy - py) < 3.5);
  const isPlinth = b.min[2] < 0.05 && b.max[0] - b.min[0] > 5;
  if (onPlinth && !isPlinth) { node.dispose(); removed++; }
}
console.log('removed', removed, 'meshes');

// 2) helpers to place a sculpture: local coords, front = +x, rotated to face the crossroads centre
let uid = 900;
function place([px, py], faceAngle, parts) {
  for (const [mat, tris] of parts) {
    const t = L.translate(L.rotZ(tris, faceAngle), [px, py, TOP]);
    L.addMesh(ctx, `${mat}_${uid++}`, t);
  }
}
// The game camera looks from offset (1.135, -1.45): face every sculpture towards it.
const facing = () => Math.atan2(-1.45, 1.135);
const M = 'shadeOrange'; // statue material (recoloured to blue by the theme)
const W = 'shadeWhite';

// --- A. AI agent robot (centre) ---
function robot() {
  const p = [];
  p.push([M, L.boxC([0, -0.35, 0.55], [0.45, 0.42, 1.1])], [M, L.boxC([0, 0.35, 0.55], [0.45, 0.42, 1.1])]); // legs
  p.push([M, L.boxC([0.05, -0.35, 0.06], [0.7, 0.5, 0.12])], [M, L.boxC([0.05, 0.35, 0.06], [0.7, 0.5, 0.12])]); // feet
  p.push([M, L.boxC([0, 0, 1.75], [0.95, 1.4, 1.35])]); // torso
  p.push([W, L.boxC([0.48, 0, 1.85], [0.04, 0.8, 0.55])]); // chest panel
  p.push([M, L.boxC([0.5, -0.2, 1.85], [0.06, 0.12, 0.12])], [M, L.boxC([0.5, 0.05, 1.85], [0.06, 0.12, 0.12])], [M, L.boxC([0.5, 0.3, 1.72], [0.06, 0.12, 0.12])]);
  p.push([M, L.cyl('z', [0, 0], 2.42, 2.6, 0.18)]); // neck
  p.push([M, L.boxC([0, 0, 3.05], [1.0, 1.15, 0.9])]); // head
  p.push([W, L.boxC([0.51, 0, 3.08], [0.04, 0.9, 0.45])]); // visor
  p.push([M, L.sphere([0.54, -0.22, 3.08], 0.1, 8, 5)], [M, L.sphere([0.54, 0.22, 3.08], 0.1, 8, 5)]); // eyes
  p.push([M, L.cyl('z', [0, 0], 3.5, 3.95, 0.04)], [M, L.sphere([0, 0, 4.0], 0.12, 8, 6)]); // antenna
  p.push([M, L.cyl('y', [0, 3.05], 0.575, 0.7, 0.18)], [M, L.cyl('y', [0, 3.05], -0.7, -0.575, 0.18)]); // ears
  // arms: left down, right raised waving
  p.push([M, L.boxC([0, -0.88, 1.75], [0.32, 0.32, 1.1])], [M, L.sphere([0, -0.88, 1.1], 0.2, 8, 5)]);
  p.push([M, L.rotY(L.boxC([0, 0.88, 2.55], [0.32, 0.32, 1.1]), 0, [0, 2.1])], [M, L.sphere([0, 0.88, 3.2], 0.2, 8, 5)]);
  // chat bubble
  p.push([W, L.boxC([0, 1.75, 4.15], [0.16, 1.3, 0.75])]);
  p.push([W, L.translate(L.rotY(L.extrudeXY([[-0.08, 0], [0.08, 0], [0, 0.35]], -0.08, 0.08), Math.PI / 2), [0, 1.35, 3.72])]);
  for (let i = 0; i < 3; i++) p.push([M, L.sphere([0.09, 1.4 + i * 0.35, 4.15], 0.08, 6, 4)]);
  return p;
}

// --- B. developer desk with laptop ---
function desk() {
  const p = [];
  p.push([M, L.boxC([0, 0, 1.35], [1.6, 2.6, 0.12])]); // top
  for (const [x, y] of [[-0.7, -1.2], [0.7, -1.2], [-0.7, 1.2], [0.7, 1.2]]) p.push([M, L.boxC([x, y, 0.65], [0.1, 0.1, 1.3])]);
  // laptop: base + open screen tilted back, facing +x
  p.push([M, L.boxC([0.15, 0, 1.44], [0.8, 1.2, 0.06])]);
  p.push([W, L.boxC([0.2, 0, 1.475], [0.5, 1.0, 0.01])]); // keyboard
  const screen = L.rotY(L.boxC([-0.27, 0, 1.85], [0.05, 1.2, 0.8]), -0.25, [-0.25, 1.45]);
  p.push([M, screen]);
  p.push([W, L.rotY(L.boxC([-0.24, 0, 1.87], [0.02, 1.05, 0.65]), -0.25, [-0.25, 1.45])]);
  for (let i = 0; i < 4; i++) {
    const w = [0.7, 0.45, 0.6, 0.3][i];
    p.push([M, L.rotY(L.boxC([-0.225, -0.3 + w / 2, 2.07 - i * 0.13], [0.02, w, 0.05]), -0.25, [-0.25, 1.45])]);
  }
  // mug
  p.push([M, L.cyl('z', [0.3, 0.95], 1.41, 1.65, 0.11, 0.11, 10)], [M, L.cyl('y', [0.3, 1.53], 1.06, 1.12, 0.08, 0.08, 8)]);
  // chair in front
  p.push([M, L.boxC([1.35, 0, 0.75], [0.8, 0.8, 0.1])], [M, L.boxC([1.72, 0, 1.25], [0.08, 0.8, 0.9])]);
  p.push([M, L.cyl('z', [1.35, 0], 0.1, 0.7, 0.06)], [M, L.boxC([1.35, 0, 0.06], [0.7, 0.1, 0.06])], [M, L.boxC([1.35, 0, 0.06], [0.1, 0.7, 0.06])]);
  return p;
}

// --- C. servers + cloud (devops / cloud) ---
function servers() {
  const p = [];
  for (const [y, h] of [[-0.7, 2.6], [0.55, 2.1]]) {
    p.push([M, L.boxC([0, y, h / 2], [1.0, 1.0, h])]);
    for (let z = 0.35; z < h - 0.1; z += 0.32) {
      p.push([W, L.boxC([0.51, y - 0.1, z], [0.02, 0.6, 0.12])]);
      p.push([W, L.boxC([0.51, y + 0.35, z], [0.03, 0.08, 0.08])]);
    }
  }
  // cloud
  const cz = 3.6;
  for (const [x, y, z, r] of [[0, -0.6, cz, 0.55], [0, 0, cz + 0.25, 0.75], [0, 0.65, cz, 0.55], [0, 0.25, cz - 0.1, 0.6], [0, -0.3, cz - 0.15, 0.55]])
    p.push([W, L.sphere([x, y, z], r, 10, 6)]);
  // up arrow (deploy)
  p.push([M, L.boxC([0.3, 0, 2.95], [0.12, 0.18, 0.5])]);
  return p;
}

// --- D. trophy (hackathon wins) ---
function trophy() {
  const p = [];
  p.push([M, L.boxC([0, 0, 0.2], [1.3, 1.3, 0.4])], [M, L.boxC([0, 0, 0.5], [1.0, 1.0, 0.2])]);
  p.push([W, L.boxC([0.66, 0, 0.22], [0.02, 0.9, 0.22])]); // plaque
  p.push([M, L.cyl('z', [0, 0], 0.6, 1.6, 0.16, 0.1, 12)], [M, L.cyl('z', [0, 0], 1.6, 1.8, 0.1, 0.35, 12)]);
  p.push([M, L.cyl('z', [0, 0], 1.8, 3.2, 0.35, 0.95, 16)]); // cup
  p.push([M, L.cyl('z', [0, 0], 3.2, 3.32, 0.95, 1.0, 16)]);
  for (const s of [1, -1]) {
    const handle = [];
    for (let i = 0; i < 6; i++) {
      const a0 = -Math.PI / 2 + (i / 6) * Math.PI, a1 = -Math.PI / 2 + ((i + 1) / 6) * Math.PI;
      const P = a => [0, s * (0.75 + Math.cos(a) * 0.55), 2.55 + Math.sin(a) * 0.5];
      const [y0, z0] = [P(a0)[1], P(a0)[2]], [y1, z1] = [P(a1)[1], P(a1)[2]];
      handle.push(...L.box([-0.07, Math.min(y0, y1) - 0.06, Math.min(z0, z1) - 0.06], [0.07, Math.max(y0, y1) + 0.06, Math.max(z0, z1) + 0.06]));
    }
    p.push([M, handle]);
  }
  // star on the cup
  const star = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? 0.14 : 0.32; return [Math.cos(a) * r, Math.sin(a) * r]; });
  p.push([W, L.translate(L.rotY(L.extrudeXY(star.map(([u, v]) => [u, v]), 0, 0.05), Math.PI / 2), [0.72, 0, 2.6])]);
  return p;
}

// --- E. healthcare: medical cross + microscope ---
function health() {
  const p = [];
  const plus = [[-0.25, -0.75], [0.25, -0.75], [0.25, -0.25], [0.75, -0.25], [0.75, 0.25], [0.25, 0.25], [0.25, 0.75], [-0.25, 0.75], [-0.25, 0.25], [-0.75, 0.25], [-0.75, -0.25], [-0.25, -0.25]];
  // standing cross (in the YZ plane, facing +x), on a post
  const cross = L.rotY(L.extrudeXY(plus.map(([a, b]) => [b, a]), -0.15, 0.15), Math.PI / 2);
  p.push([M, L.translate(cross.map(t => t.map(([x, y, z]) => [x, y * 1.3, z * 1.3])), [-0.5, -0.8, 2.85])]);
  p.push([M, L.cyl('z', [-0.5, -0.8], 0, 1.9, 0.08)], [M, L.cyl('z', [-0.5, -0.8], 0, 0.1, 0.45)]);
  // microscope
  const mx = 0.4, my = 0.8;
  p.push([M, L.boxC([mx, my, 0.08], [1.0, 0.8, 0.16])]);
  p.push([M, L.boxC([mx - 0.35, my, 0.8], [0.18, 0.3, 1.4])]);              // arm
  p.push([M, L.boxC([mx + 0.1, my, 0.75], [0.6, 0.55, 0.06])]);             // stage
  p.push([M, L.rotY(L.cyl('z', [mx, my], 1.0, 1.95, 0.13, 0.13, 10), 0.35, [mx, 1.5])]); // tube
  p.push([M, L.rotY(L.cyl('z', [mx, my], 1.95, 2.15, 0.1, 0.1, 10), 0.35, [mx, 1.5])]);
  p.push([W, L.cyl('z', [mx + 0.05, my], 0.78, 0.8, 0.18, 0.18, 10)]);      // slide
  return p;
}

place(PLINTHS[0], facing(PLINTHS[0]), robot());
place(PLINTHS[1], facing(PLINTHS[1]), desk());
place(PLINTHS[2], facing(PLINTHS[2]), servers());
place(PLINTHS[3], facing(PLINTHS[3]), trophy());
place(PLINTHS[4], facing(PLINTHS[4]), health());

await io.write(OUT, doc);
console.log('wrote', OUT);
