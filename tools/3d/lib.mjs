// Tiny low-poly mesh toolkit writing glTF files for the folio world.
// Coordinates: X forward, Y left, Z up (same as the original models).
// Mesh names carry the material: shadeRed_xxx, shadeBlack_xxx, pureWhite_xxx, ...
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import earcut from 'earcut';

export async function makeIO() {
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'draco3d.decoder': await draco3d.createDecoderModule(),
    'draco3d.encoder': await draco3d.createEncoderModule(),
  });
}

// ---- geometry: list of triangles [[x,y,z]x3] ------------------------------
export const tri = (a, b, c) => [[a, b, c]];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
// Flip t so its normal points along `dir`.
const orient = (t, dir) => dot(cross(sub(t[1], t[0]), sub(t[2], t[0])), dir) < 0 ? [t[0], t[2], t[1]] : t;
const area2 = poly => poly.reduce((s, [x, y], i) => { const [x2, y2] = poly[(i + 1) % poly.length]; return s + x * y2 - x2 * y; }, 0);

export function quad(a, b, c, d) { return [[a, b, c], [a, c, d]]; }

export function box([x0, y0, z0], [x1, y1, z1]) {
  const p = (x, y, z) => [x, y, z];
  const v = [p(x0,y0,z0),p(x1,y0,z0),p(x1,y1,z0),p(x0,y1,z0),p(x0,y0,z1),p(x1,y0,z1),p(x1,y1,z1),p(x0,y1,z1)];
  return [
    ...quad(v[0], v[3], v[2], v[1]), ...quad(v[4], v[5], v[6], v[7]),
    ...quad(v[0], v[1], v[5], v[4]), ...quad(v[1], v[2], v[6], v[5]),
    ...quad(v[2], v[3], v[7], v[6]), ...quad(v[3], v[0], v[4], v[7]),
  ];
}

export const boxC = ([cx, cy, cz], [sx, sy, sz]) =>
  box([cx - sx / 2, cy - sy / 2, cz - sz / 2], [cx + sx / 2, cy + sy / 2, cz + sz / 2]);

// Cylinder/frustum along an axis ('x'|'y'|'z'), from a0 to a1 on that axis.
export function cyl(axis, [c1, c2], a0, a1, r0, r1 = r0, seg = 12, caps = true, phase = 0) {
  const P = (a, u, v) => axis === 'z' ? [u, v, a] : axis === 'y' ? [u, a, v] : [a, u, v];
  const ring = (a, r) => Array.from({ length: seg }, (_, i) => {
    const t = phase + (i / seg) * Math.PI * 2; return P(a, c1 + Math.cos(t) * r, c2 + Math.sin(t) * r);
  });
  const A = ring(a0, r0), B = ring(a1, r1), out = [];
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; out.push(...quad(A[i], A[j], B[j], B[i])); }
  if (caps) {
    const ca = P(a0, c1, c2), cb = P(a1, c1, c2);
    for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; out.push([ca, A[j], A[i]]); if (r1 > 0) out.push([cb, B[i], B[j]]); }
  }
  return axis === 'y' ? out.map(([a, b, c]) => [a, c, b]) : out;
}

export function sphere([cx, cy, cz], r, seg = 10, rings = 6, sz = 1) {
  const pt = (i, j) => {
    const th = (j / rings) * Math.PI, ph = (i / seg) * Math.PI * 2;
    return [cx + r * Math.sin(th) * Math.cos(ph), cy + r * Math.sin(th) * Math.sin(ph), cz + r * sz * Math.cos(th)];
  };
  const out = [];
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++)
    out.push(...quad(pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)));
  return out;
}

// Extrude an XZ side profile (counter-clockwise seen from +Y) across Y in [-w, w].
// taper(x, z) -> multiplier on w, for tumblehome / rounded noses.
export function extrudeXZ(profile, w, taper = () => 1) {
  if (area2(profile) < 0) profile = [...profile].reverse();
  const idx = earcut(profile.flat());
  const L = profile.map(([x, z]) => [x, w * taper(x, z), z]);
  const R = profile.map(([x, z]) => [x, -w * taper(x, z), z]);
  const out = [];
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]];
    out.push(orient([L[a], L[b], L[c]], [0, 1, 0]));
    out.push(orient([R[a], R[b], R[c]], [0, -1, 0]));
  }
  for (let i = 0; i < profile.length; i++) {
    const j = (i + 1) % profile.length;
    const [x0, z0] = profile[i], [x1, z1] = profile[j];
    const n = [z1 - z0, 0, -(x1 - x0)]; // outward for a CCW (x right, z up) polygon
    for (const t of quad(L[i], R[i], R[j], L[j])) out.push(orient(t, n));
  }
  return out;
}

// Extrude an XY footprint up along Z.
export function extrudeXY(poly, z0, z1) {
  if (area2(poly) < 0) poly = [...poly].reverse();
  const idx = earcut(poly.flat());
  const B = poly.map(([x, y]) => [x, y, z0]), T = poly.map(([x, y]) => [x, y, z1]), out = [];
  for (let i = 0; i < idx.length; i += 3) {
    out.push(orient([B[idx[i]], B[idx[i + 1]], B[idx[i + 2]]], [0, 0, -1]));
    out.push(orient([T[idx[i]], T[idx[i + 1]], T[idx[i + 2]]], [0, 0, 1]));
  }
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length; const [x0, y0] = poly[i], [x1, y1] = poly[j];
    for (const t of quad(B[i], B[j], T[j], T[i])) out.push(orient(t, [y1 - y0, -(x1 - x0), 0]));
  }
  return out;
}

export const translate = (tris, [dx, dy, dz]) => tris.map(t => t.map(([x, y, z]) => [x + dx, y + dy, z + dz]));
export function rotZ(tris, ang, [ox, oy] = [0, 0]) {
  const c = Math.cos(ang), s = Math.sin(ang);
  return tris.map(t => t.map(([x, y, z]) => [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c, z]));
}
export function rotY(tris, ang, [ox, oz] = [0, 0]) {
  const c = Math.cos(ang), s = Math.sin(ang);
  return tris.map(t => t.map(([x, y, z]) => [ox + (x - ox) * c + (z - oz) * s, y, oz - (x - ox) * s + (z - oz) * c]));
}
export const mirrorY = tris => tris.map(([a, b, c]) => [[a[0], -a[1], a[2]], [c[0], -c[1], c[2]], [b[0], -b[1], b[2]]]);

// ---- document helpers ------------------------------------------------------
export function newDoc() {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  doc.getRoot().setDefaultScene(scene);
  return { doc, buffer, scene };
}

export function addMesh({ doc, buffer, scene }, name, tris, parent = scene) {
  const pos = new Float32Array(tris.length * 9), nor = new Float32Array(tris.length * 9);
  tris.forEach(([a, b, c], i) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1; n = n.map(k => k / l);
    [a, b, c].forEach((p, k) => { pos.set(p, i * 9 + k * 3); nor.set(n, i * 9 + k * 3); });
  });
  const prim = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buffer))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(nor).setBuffer(buffer));
  const mesh = doc.createMesh(name).addPrimitive(prim);
  const node = doc.createNode(name).setMesh(mesh);
  parent.addChild(node);
  return node;
}

export function addEmpty({ doc, scene }, name, t) {
  const node = doc.createNode(name).setTranslation(t);
  scene.addChild(node);
  return node;
}

export async function write(io, ctx, path) {
  await io.write(path, ctx.doc);
  console.log('wrote', path);
}

// Same as addMesh, but with smooth normals: faces sharing a vertex position are averaged
// when they are within `creaseDeg` of each other (sharper edges stay crisp).
export function addMeshSmooth({ doc, buffer, scene }, name, tris, creaseDeg = 40, parent = scene) {
  tris = tris.filter(([a, b, c]) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) > 1e-9;
  });
  const fn = tris.map(([a, b, c]) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; // area-weighted
  });
  const key = p => p.map(k => Math.round(k * 1e5)).join(',');
  const shared = new Map();
  tris.forEach((t, i) => t.forEach(p => { const k = key(p); if (!shared.has(k)) shared.set(k, []); shared.get(k).push(i); }));
  const cosC = Math.cos(creaseDeg * Math.PI / 180);
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(k => k / l); };
  // weld vertices that share position and (rounded) normal into an indexed mesh
  const P = [], Nn = [], index = [], seen = new Map();
  tris.forEach((t, i) => {
    const own = unit(fn[i]);
    t.forEach(p => {
      let n = [0, 0, 0];
      for (const j of shared.get(key(p))) {
        const o = unit(fn[j]);
        if (o[0] * own[0] + o[1] * own[1] + o[2] * own[2] >= cosC) { n[0] += fn[j][0]; n[1] += fn[j][1]; n[2] += fn[j][2]; }
      }
      n = unit(n);
      const k = key(p) + '|' + n.map(v => Math.round(v * 1e3)).join(',');
      let id = seen.get(k);
      if (id === undefined) { id = P.length / 3; seen.set(k, id); P.push(...p); Nn.push(...n); }
      index.push(id);
    });
  });
  const prim = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(P)).setBuffer(buffer))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(Nn)).setBuffer(buffer))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(P.length / 3 > 65535 ? new Uint32Array(index) : new Uint16Array(index)).setBuffer(buffer));
  const node = doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim));
  parent.addChild(node);
  return node;
}

// Revolve an (r, y) profile around an axis parallel to Y through c = [x, y, z].
export function latheY(profile, [cx, cy, cz], seg = 24) {
  const out = [];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
    for (let j = 0; j < profile.length - 1; j++) {
      const [r0, y0] = profile[j], [r1, y1] = profile[j + 1];
      const P = (r, y, a) => [cx + Math.cos(a) * r, cy + y, cz + Math.sin(a) * r];
      const q = quad(P(r0, y0, a0), P(r1, y1, a0), P(r1, y1, a1), P(r0, y0, a1));
      // outward: away from the axis, or towards +y for flat faces
      const mid = (r0 + r1) / 2, dy = y1 - y0, dr = r1 - r0, am = (a0 + a1) / 2;
      const nOut = [Math.cos(am) * dy, -dr, Math.sin(am) * dy];
      for (const t of q) out.push(orientTo(t, nOut));
    }
  }
  return out;
}
export const orientTo = (t, dir) => {
  const u = [t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]], v = [t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  return n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] < 0 ? [t[0], t[2], t[1]] : t;
};
