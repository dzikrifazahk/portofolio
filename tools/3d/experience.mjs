// "Career road": the asphalt road that leaves the race track to the south and runs past the
// work-experience milestones to the crossroads. Authored around the section origin, which sits on the
// track's outer edge; the game places it with offset (x, y).
// Usage: node experience.mjs <models/experience/static>
import fs from 'node:fs';
import * as L from './lib.mjs';

const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const io = await L.makeIO();

export const ROAD = { half: 1.3, y0: 0.08, y1: -36.6 };            // y1 reaches the crossroads pad
export const MILESTONES = [-6.4, -12.9, -19.4, -25.9];              // card centres (local y), newest first
const POST_X = 1.85;
const Z = 0.011;

const base = L.newDoc();
const { half, y0, y1 } = ROAD;
L.addMesh(base, 'shadeBlack_001', L.box([-half, y1, 0], [half, y0, Z]));
for (const s of [1, -1]) L.addMesh(base, `shadeWhite_00${s > 0 ? 2 : 3}`, L.box([s * (half - 0.1), y1, Z], [s * (half - 0.04), y0, Z + 0.004]));
const dashes = [];
for (let y = y0 - 1.2; y > y1 + 0.6; y -= 2) dashes.push(...L.box([-0.045, y - 1, Z], [0.045, y, Z + 0.004]));
L.addMesh(base, 'shadeWhite_004', dashes);

// a milestone post on the card's side of the road: white column, blue cap, small floor disc
const posts = [], caps = [], discs = [];
MILESTONES.forEach((y, i) => {
  const x = (i % 2 === 0 ? 1 : -1) * POST_X;
  posts.push(...L.boxC([x, y, 0.55], [0.3, 0.3, 1.1]));
  caps.push(...L.boxC([x, y, 1.17], [0.42, 0.42, 0.14]));
  discs.push(...L.cyl('z', [x, y], 0, 0.02, 0.38, 0.38, 20));
});
L.addMesh(base, 'shadeWhite_005', [...posts, ...discs]);
L.addMesh(base, 'shadeBlue_001', caps);
await L.write(io, base, `${OUT}/base.glb`);

const col = L.newDoc();
MILESTONES.forEach((y, i) => {
  const x = (i % 2 === 0 ? 1 : -1) * POST_X;
  const n = L.addMesh(col, `Cube_${String(i + 1).padStart(3, '0')}`, L.box([-0.5, -0.5, -0.5], [0.5, 0.5, 0.5]));
  n.setTranslation([x, y, 0.6]).setScale([0.42, 0.42, 1.2]);
});
await L.write(io, col, `${OUT}/collision.glb`);
