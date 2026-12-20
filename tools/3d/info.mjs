// Information area: swap Eiffel tower / French flag for Monas / Indonesian flag,
// re-order the social icons to match GitHub · LinkedIn · Website · Mail, and turn baguettes into pens.
import * as L from './lib.mjs';

const [, , SRC, OUT, BAG_OUT] = process.argv;
const io = await L.makeIO();
const doc = await io.read(SRC);
const scene = doc.getRoot().listScenes()[0];
const ctx = { doc, buffer: doc.getRoot().listBuffers()[0], scene };
const byName = n => doc.getRoot().listNodes().find(x => x.getName() === n);

// Remove: Eiffel tower, French flag cloth, old icons that don't match (bird, 4th icon).
const drop = ['shadeGray.007', 'shadeWhite.112', 'shadeRed.005', 'shadeBlue',
  'shadeOrange.005', 'shadeOrange.006', 'shadeOrange.022', 'shadeWhite_036', 'shadeWhite_037', 'shadeWhite_038', 'shadeWhite_039'];
for (const n of drop) { const node = byName(n); if (!node) throw new Error('missing ' + n); node.dispose(); }

// Move octocat (4.27) -> pedestal 1 (1.88), LinkedIn "in" (6.68) -> pedestal 2 (4.28).
for (const [n, dx] of [['shadeOrange.024', 1.88 - 4.27], ['shadeOrange.003', 4.28 - 6.68]]) {
  const node = byName(n); const t = node.getTranslation(); node.setTranslation([t[0] + dx, t[1], t[2]]);
}

let uid = 900;
const add = (mat, tris) => L.addMesh(ctx, `${mat}_${uid++}`, tris);
const facing = Math.atan2(-1.45, 1.135);

// Pedestal 3 (6.68, 0.67): globe for "Website".
{
  const c = [6.68, 0.67, 1.25];
  add('shadeOrange', L.sphere(c, 0.42, 14, 9));
  // meridian + equator rings in white
  add('shadeWhite', L.cyl('z', [c[0], c[1]], c[2] - 0.02, c[2] + 0.02, 0.435, 0.435, 20));
  add('shadeWhite', L.translate(L.rotZ(L.cyl('y', [0, 0], -0.02, 0.02, 0.435, 0.435, 20), facing), c));
  add('shadeOrange', L.cyl('z', [c[0], c[1]], 0.47, 0.83, 0.05));
}
// Pedestal 4 (9.08, 0.67): envelope for "Mail".
{
  const c = [9.08, 0.67, 1.15];
  const body = L.boxC([0, 0, 0], [0.12, 0.95, 0.62]);
  // flap: a V on the front face (x+), built in the YZ plane
  const flap = L.extrudeXY([[-0.46, 0.29], [0, -0.06], [0.46, 0.29], [0.46, 0.2], [0, -0.15], [-0.46, 0.2]], 0.06, 0.08)
    .map(t => t.map(([y, z, x]) => [x, y, z]));
  for (const [m, tris] of [['shadeOrange', body], ['shadeWhite', flap]]) add(m, L.translate(L.rotZ(tris, facing), c));
  add('shadeOrange', L.cyl('z', [c[0], c[1]], 0.47, 0.84, 0.05));
}

// Monas (National Monument) where the Eiffel tower stood (-6.17, 6.37).
{
  const [x, y] = [-6.17, 6.37];
  add('shadeWhite', L.boxC([x, y, 0.15], [1.6, 1.6, 0.3]));
  add('shadeWhite', L.cyl('z', [x, y], 0.3, 0.75, 0.55, 0.95, 4, true, Math.PI / 4)); // "cawan" platform
  add('shadeWhite', L.cyl('z', [x, y], 0.75, 3.35, 0.22, 0.13, 4, true, Math.PI / 4)); // obelisk
  add('shadeGray', L.cyl('z', [x, y], 3.35, 3.5, 0.13, 0.24, 4, true, Math.PI / 4));  // top cup
  add('shadeYellow', L.cyl('z', [x, y], 3.5, 3.72, 0.16, 0.11, 7));                    // flame
  add('shadeYellow', L.cyl('z', [x, y], 3.72, 4.05, 0.11, 0.0, 7));
}

// Indonesian flag (red over white) on the existing pole at (-4.23, 5.06).
{
  const x0 = -4.18, x1 = -2.4, y = 5.06, segs = 8;
  const band = (z0, z1) => {
    const tris = [];
    for (let i = 0; i < segs; i++) {
      const a = x0 + (x1 - x0) * (i / segs), b = x0 + (x1 - x0) * ((i + 1) / segs);
      const wa = Math.sin(i * 0.9) * 0.08, wb = Math.sin((i + 1) * 0.9) * 0.08;
      tris.push(...L.quad([a, y + wa, z0], [b, y + wb, z0], [b, y + wb, z1], [a, y + wa, z1]));
      tris.push(...L.quad([a, y + wa, z0], [a, y + wa, z1], [b, y + wb, z1], [b, y + wb, z0]));
    }
    return tris;
  };
  add('shadeRed', band(2.85, 3.42));
  add('shadeWhite', band(2.28, 2.85));
}

await io.write(OUT, doc);
console.log('wrote', OUT);

// Pen replacing the baguette (same size: long axis Y, ~3.1 long, r ~0.23).
{
  const p = L.newDoc();
  L.addMesh(p, 'shadeOrange_001', L.cyl('y', [0, 0], -1.1, 1.15, 0.2, 0.2, 8));
  L.addMesh(p, 'shadeWhite_001', L.cyl('y', [0, 0], 1.15, 1.35, 0.2, 0.2, 8));
  L.addMesh(p, 'shadeGray_001', L.cyl('y', [0, 0], 1.35, 1.6, 0.2, 0.0, 8));
  L.addMesh(p, 'shadeWhite_002', L.cyl('y', [0, 0], -1.55, -1.1, 0.21, 0.21, 8));
  L.addMesh(p, 'shadeWhite_003', L.box([0.2, -1.45, -0.05], [0.26, -0.55, 0.05]));
  L.addEmpty(p, 'center', [0, 0, 0]);
  await L.write(io, p, BAG_OUT);
}
