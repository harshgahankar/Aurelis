// Builds public/models/aurelis-gt.glb: reproportioned source body + original AURELIS parts.
// Every added part is raycast onto the body so it follows the real surface.
import fs from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, meshopt, simplifyPrimitive, weldPrimitive } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { loadSource } from './vehicle-source.mjs';
import { source } from './sources.mjs';

THREE.Mesh.prototype.raycast = acceleratedRaycast;
const T0 = performance.now(), lap = (s) => process.env.LAP && console.log(s, ((performance.now() - T0) / 1000).toFixed(1));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { doc: src, groups } = await loadSource(await source('CarConcept.glb'));
const parts = {}; // group -> BufferGeometry[]
const add = (group, geo) => (parts[group] ??= []).push(geo);

/* ---------- surface sampling ---------- */
const collider = (names) => {
  const root = new THREE.Group();
  for (const n of names) for (const g of groups[n] ?? []) {
    const c = new THREE.BufferGeometry().setAttribute('position', g.getAttribute('position').clone()).setIndex(g.index.clone());
    c.boundsTree = new MeshBVH(c);
    root.add(new THREE.Mesh(c, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
  }
  root.updateMatrixWorld(true);
  return root;
};
const ray = new THREE.Raycaster();
const cast = (target, from, dir) => {
  ray.set(from, dir);
  const h = ray.intersectObject(target, true)[0];
  if (!h) return null;
  const n = h.face.normal.clone();
  if (n.dot(dir) > 0) n.negate();
  return { p: h.point, n };
};
const shell = collider(['paint', 'accent', 'roof', 'black']);
const cabin = collider(['cabin_leather', 'leather', 'cabin_dark', 'leather_center', 'seat_shell']);
const seats = collider(['leather', 'leather_center']);
const front = (x, y) => cast(shell, V(x, y, 4), V(0, 0, -1));
const rear = (x, y) => cast(shell, V(x, y, -4), V(0, 0, 1));
const side = (y, z, s = 1) => cast(shell, V(3 * s, y, z), V(-s, 0, 0));

lap('colliders');
/* ---------- geometry helpers ---------- */
const geo = (pos, idx, uv) => {
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos.flatMap((p) => p.toArray()), 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.flat(), 2));
  g.setIndex(idx);
  return g;
};
// rows of equal length -> quad grid
const grid = (rows, { closeU = false, uv = false, flip = false } = {}) => {
  const w = rows[0].length, pos = rows.flat(), idx = [], uvs = [];
  rows.forEach((r, j) => r.forEach((_, i) => {
    if (uv) uvs.push([i / (w - 1), 1 - j / (rows.length - 1)]);
    if (j === rows.length - 1 || (!closeU && i === w - 1)) return;
    const i2 = (i + 1) % w, a = j * w + i, b = j * w + i2, c = a + w, d = b + w;
    idx.push(...(flip ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
  }));
  return geo(pos, idx, uv ? uvs : null);
};
const crease = (g, deg = 35) => toCreasedNormals(g, THREE.MathUtils.degToRad(deg));
const smooth = (g) => { g.computeVertexNormals(); return g; };
const mirrorX = (g) => { const m = g.clone().applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1)); const i = m.index?.array; if (i) for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; else for (const a of Object.values(m.attributes)) { const s = a.itemSize; for (let t = 0; t < a.count; t += 3) for (let c = 0; c < s; c++) { const p = a.array, x = t * s + c, y = x + s; [p[x], p[y]] = [p[y], p[x]]; } } return m; };
const addBoth = (group, g) => { add(group, g); add(group, mirrorX(g)); };
const range = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)));
// ribbon of given width lying on a surface: pts [{p,n}]
const ribbon = (pts, width, lift, uv = false) => {
  const a = [], b = [];
  pts.forEach(({ p, n }, i) => {
    const t = pts[Math.min(i + 1, pts.length - 1)].p.clone().sub(pts[Math.max(i - 1, 0)].p).normalize();
    const s = t.cross(n).normalize().multiplyScalar(width / 2), o = p.clone().addScaledVector(n, lift);
    a.push(o.clone().add(s)); b.push(o.clone().sub(s));
  });
  return smooth(grid([a, b], { uv }));
};
// rounded convex polygon (CCW) sampled as [x,y][]
const roundedPoly = (pts, r) => {
  const s = new THREE.Shape(), n = pts.length, v = pts.map(([x, y]) => new THREE.Vector2(x, y));
  v.forEach((p, i) => {
    const a = v[(i + n - 1) % n].clone().sub(p).normalize().multiplyScalar(r).add(p), b = v[(i + 1) % n].clone().sub(p).normalize().multiplyScalar(r).add(p);
    i ? s.lineTo(a.x, a.y) : s.moveTo(a.x, a.y);
    s.quadraticCurveTo(p.x, p.y, b.x, b.y);
  });
  s.closePath();
  const out = s.getSpacedPoints(Math.round(s.getLength() / 0.018));
  out.pop();
  return out.map((p) => [p.x, p.y]);
};

/* ---------- cutting real openings in the bodywork ---------- */
const STRIDE = 10; // pos3 nor3 uv2 uv1(2)
const clipBy = (poly, a, b, keepInside) => {
  const d = (v) => ((b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0])) * (keepInside ? 1 : -1);
  const out = [];
  poly.forEach((v, i) => {
    const w = poly[(i + 1) % poly.length], dv = d(v), dw = d(w);
    if (dv >= 0) out.push(v);
    if (dv * dw < 0) { const t = dv / (dv - dw); out.push(v.map((c, k) => c + (w[k] - c) * t)); }
  });
  return out;
};
function cut(outline, zTest) { // outline must be convex and CCW in x/y
  const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  for (const name of ['paint', 'accent', 'black', 'cabin_dark', 'mechanical', 'cabin_leather']) groups[name] = groups[name].map((g) => {
    g.computeBoundingBox(); const bb = g.boundingBox;
    if (bb.min.x > x1 || bb.max.x < x0 || bb.min.y > y1 || bb.max.y < y0 || !(zTest(bb.min.z) || zTest(bb.max.z))) return g;
    const at = ['position', 'normal', 'uv', 'uv1'].map((k) => g.getAttribute(k));
    const vert = (i) => at.flatMap((a, k) => (a ? Array.from(a.array.subarray(i * a.itemSize, (i + 1) * a.itemSize)) : k === 1 ? [0, 0, 1] : [0, 0]));
    const out = []; let touched = false;
    for (let t = 0; t < g.index.count; t += 3) {
      const tri = [0, 1, 2].map((k) => vert(g.index.getX(t + k)));
      const inBox = zTest(tri[0][2]) && Math.max(...tri.map((v) => v[0])) > x0 && Math.min(...tri.map((v) => v[0])) < x1 && Math.max(...tri.map((v) => v[1])) > y0 && Math.min(...tri.map((v) => v[1])) < y1;
      if (!inBox) { out.push(...tri); continue; }
      let rest = tri; const keep = [];
      for (let i = 0; i < outline.length && rest.length > 2; i++) {
        const a = outline[i], b = outline[(i + 1) % outline.length], o = clipBy(rest, a, b, false);
        if (o.length > 2) keep.push(o);
        rest = clipBy(rest, a, b, true);
      }
      if (rest.length < 3) { out.push(...tri); continue; }
      touched = true;
      for (const p of keep) for (let i = 1; i < p.length - 1; i++) out.push(p[0], p[i], p[i + 1]);
    }
    if (!touched) return g;
    const n = new THREE.BufferGeometry(), flat = Float32Array.from(out.flat());
    let o = 0;
    ['position', 'normal', 'uv', 'uv1'].forEach((k, j) => {
      const size = j < 2 ? 3 : 2, arr = new Float32Array(out.length * size);
      for (let i = 0; i < out.length; i++) for (let c = 0; c < size; c++) arr[i * size + c] = flat[i * STRIDE + o + c];
      o += size;
      if (at[j]) n.setAttribute(k, new THREE.BufferAttribute(arr, size));
    });
    n.setIndex([...Array(out.length).keys()]);
    n.userData = g.userData;
    return n;
  });
}

/* ---------- front: grille and corner intakes ---------- */
const GR = { top: 0.505, mid: 0.415, bot: 0.235, wt: 0.5, wm: 0.585, wb: 0.42 };
const halfWidth = (y) => (y > GR.mid ? GR.wm + ((GR.wt - GR.wm) * (y - GR.mid)) / (GR.top - GR.mid) : GR.wb + ((GR.wm - GR.wb) * (y - GR.bot)) / (GR.mid - GR.bot));
const opening = (outline, { depth, frame, frameGroup, sample, dir }) => {
  const pts = outline.map(([x, y]) => sample(x, y).p);
  const c = outline.map((p, i) => { const a = outline[(i + outline.length - 1) % outline.length], b = outline[(i + 1) % outline.length]; return new THREE.Vector2(b[1] - a[1], a[0] - b[0]).normalize(); });
  const off = (i, d, z) => { const [x, y] = outline[i], q = [x + c[i].x * d, y + c[i].y * d], h = d > 0 ? sample(...q) : null; return V(q[0], q[1], (h ? h.p.z : pts[i].z) + z * dir); };
  const ring = (d, z) => pts.map((_, i) => off(i, d, z));
  add('black', crease(grid([ring(0, 0.001), pts.map((p) => V(p.x, p.y, p.z - depth * dir))], { closeU: true, flip: dir < 0 })));
  add(frameGroup, crease(grid([ring(-0.002, -0.03), ring(-0.002, 0.006), ring(frame * 0.35, 0.009), ring(frame, 0.006), ring(frame + 0.003, -0.004)], { closeU: true, flip: dir < 0 }), 50));
};
const grille = roundedPoly([[-GR.wb, GR.bot], [GR.wb, GR.bot], [GR.wm, GR.mid], [GR.wt, GR.top], [-GR.wt, GR.top], [-GR.wm, GR.mid]], 0.045);
const intake = roundedPoly([[0.695, 0.235], [0.775, 0.235], [0.832, 0.44], [0.772, 0.44]], 0.018);
const intakeR = intake.map(([x, y]) => [-x, y]).reverse();
opening(grille, { depth: 0.13, frame: 0.013, frameGroup: 'brightwork', sample: front, dir: 1 });
for (const o of [intake, intakeR]) opening(o, { depth: 0.12, frame: 0.008, frameGroup: 'brightwork', sample: front, dir: 1 });
const backPanel = (outline, z) => { const g = new THREE.ShapeGeometry(new THREE.Shape(outline.map((p) => new THREE.Vector2(...p)))); g.translate(0, 0, z); return g.toNonIndexed(); };
add('black', backPanel(grille, 2.37)); add('black', backPanel(intake, 2.12)); add('black', backPanel(intakeR, 2.12));
const VANES = 31;
for (let i = 0; i < VANES; i++) { // waterfall blades that follow the outline's shoulder
  const t = -0.975 + (1.95 * i) / (VANES - 1), ys = range(GR.bot + 0.003, GR.top - 0.003, 11);
  const f = ys.map((y) => { const x = t * halfWidth(y); return V(x, y, front(x, y).p.z - 0.016); });
  const row = (dx, dz) => f.map((p) => V(p.x + dx, p.y, p.z + dz));
  add('grille', crease(grid([row(-0.0045, -0.055), row(-0.0045, -0.003), row(0, 0), row(0.0045, -0.003), row(0.0045, -0.055)], { flip: true }), 30));
}
for (const s of [1, -1]) for (let i = 1; i < 4; i++) { // intake louvres
  const y = 0.235 + i * 0.051, a = 0.695 + (y - 0.235) * 0.37, b = 0.775 + (y - 0.235) * 0.28;
  const row = (dy, dz) => range(a, b, 5).map((x) => V(x * s, y + dy, front(x * s, y).p.z - 0.02 + dz));
  add('grille', crease(grid([row(-0.003, -0.05), row(-0.003, 0), row(0.003, 0), row(0.003, -0.05)], { flip: s < 0 })));
}
// nose badge: conformal patch, textured with the monogram at runtime
{ const y0 = 0.565, h = 0.062; add('badge', smooth(grid(range(y0 + h, y0, 7).map((y) => range(-h / 2, h / 2, 7).map((x) => { const q = front(x, y); return q.p.clone().addScaledVector(q.n, 0.002); })), { uv: true }))); }

/* ---------- rear: light bar, lettering, exhausts, diffuser ---------- */
const barX = range(0.86, -0.86, 61), taper = (x) => Math.min(1, (0.87 - Math.abs(x)) / 0.09);
add('black', crease(grid([[0.862, -0.004], [0.858, 0.005], [0.79, 0.005], [0.786, -0.004]].map(([y, o]) => barX.map((x) => { const q = rear(x, 0.835 + (y - 0.835) * taper(x)); return q.p.clone().addScaledVector(q.n, o); }))), 40));
{ const path = [];
  for (const y of range(0.71, 0.825, 8)) path.push([0.872 - (y - 0.71) * 0.12, y]);
  for (const x of range(0.845, -0.845, 70)) path.push([x, 0.843]);
  for (const y of range(0.825, 0.71, 8)) path.push([-0.872 + (y - 0.71) * 0.12, y]);
  add('lightbar', ribbon(path.map(([x, y]) => rear(x, y)), 0.011, 0.0075)); }
add('badge_rear', smooth(grid(range(0.829, 0.797, 3).map((y) => range(0.19, -0.19, 25).map((x) => { const q = rear(x, y); return q.p.clone().addScaledVector(q.n, 0.0065); })), { uv: true })));
const circle = (cx, cy, rx, ry, n = 36) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * 2 * Math.PI) * rx, cy + Math.sin((i / n) * 2 * Math.PI) * ry]);
const pipes = [];
for (const s of [1, -1]) for (const x of [0.43, 0.565]) {
  const o = circle(x * s, 0.292, 0.056, 0.046); pipes.push(o);
  const z = rear(x * s, 0.292).p.z, ring = (k, dz) => o.map(([px, py]) => V(x * s + (px - x * s) * k, 0.292 + (py - 0.292) * k, z + dz));
  add('exhaust', crease(grid([ring(1.03, 0.05), ring(1.03, -0.03), ring(0.99, -0.037), ring(0.9, -0.03), ring(0.88, 0.12)], { closeU: true }), 40));
  add('black', grid([ring(0.88, 0.119), ring(0.001, 0.119)], { closeU: true }));
}
lap('front+rear');
cut(grille, (z) => z > 1.9); cut(intake, (z) => z > 1.8); cut(intakeR, (z) => z > 1.8);
for (const o of pipes) cut(o, (z) => z < -1.8);
const fin = (x, pts, t) => { const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 1 }); return g.applyMatrix4(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)).setPosition(x + t / 2, 0, 0)); };
for (const x of [-0.3, -0.1, 0.1, 0.3]) add('black', fin(x, [[-2.18, 0.25], [-2.2, 0.13], [-1.72, 0.115], [-1.72, 0.2]], 0.007));

lap('cuts');
/* ---------- aerodynamic package ---------- */
for (const x of [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6]) add('aero', fin(x, [[-2.21, 0.235], [-2.285, 0.215], [-2.29, 0.098], [-1.68, 0.09], [-1.68, 0.2]], 0.008));
{ const xs = range(-0.76, 0.76, 25), z = (x) => [0.24, 0.28, 0.32, 0.36, 0.42].map((y) => rear(x, y)?.p.z ?? 9).find((v) => v < -1.5), // steps over gaps, where the ray would reach the front bumper
    r = (y, dz) => xs.map((x) => V(x, y, z(x) + dz));
  add('aero', crease(grid([r(0.125, 0.55), r(0.205, -0.055), r(0.217, -0.055), r(0.222, 0.01)], { flip: true }))); }
{ const xs = range(-0.885, 0.885, 59), e = xs.map((x) => { const h = front(x, 0.19); return h.p.z; }), k = (x) => 0.05 * Math.min(1, (0.93 - Math.abs(x)) / 0.2);
  for (let r = 0; r < 6; r++) for (let i = 1; i < e.length - 1; i++) e[i] = (e[i - 1] + 2 * e[i] + e[i + 1]) / 4; // glide past the bumper blades
  
  const r = (y, f) => xs.map((x, i) => V(x, y, e[i] + f(x)));
  add('aero', crease(grid([r(0.108, () => -0.16), r(0.108, (x) => k(x) - 0.004), r(0.113, k), r(0.12, (x) => k(x) - 0.003), r(0.126, () => -0.16)], { flip: true }), 50)); }
{ const zs = range(-1.02, 1.0, 41), xs = zs.map((z) => (side(0.2, z) ?? side(0.3, z)).p.x), end = (z) => Math.min(1, (1.06 - Math.abs(z)) / 0.14), kick = (z) => 0.075 * Math.max(0, (-z - 0.62) / 0.4) ** 2;
  const r = (y, dx) => zs.map((z, i) => V(xs[i] + dx * end(z), y + (dx > 0 ? kick(z) : 0), z));
  const g = crease(grid([r(0.108, -0.09), r(0.108, 0.04), r(0.115, 0.045), r(0.122, 0.041), r(0.124, -0.09)]), 50); addBoth('aero', g); }
{ // floating rear wing
  const foil = [[0, 0], [0.025, 0.011], [0.09, 0.016], [0.17, 0.01], [0.205, 0.018], [0.206, 0.013], [0.17, 0.002], [0.09, -0.005], [0.025, -0.008]];
  const rows = range(-0.8, 0.8, 49).map((x) => { const u = Math.abs(x) / 0.8, y = 1.215 - 0.085 * u ** 5, z = -1.875 + 0.09 * u ** 2, c = 1 - 0.25 * u ** 6; return foil.map(([a, b]) => V(x, y + b * c, z - a * c)); });
  add('aero', crease(grid(rows, { closeU: true }), 60));
  for (const x of [-0.42, 0.42]) add('aero', fin(x, [[-2.03, 1.04], [-1.86, 1.06], [-1.9, 1.218], [-1.99, 1.218]], 0.01)); }

/* ---------- performance package: sill accent ---------- */
for (const s of [1, -1]) add('sport', ribbon(range(-1.0, 0.98, 60).map((z) => side(0.225 + 0.012 * z, z, s)).filter((h) => h && Math.abs(h.p.x) > 0.93), 0.009, 0.004));

/* ---------- airflow lines for the homepage, u runs nose to tail ---------- */
{ const skin = collider(['paint', 'accent', 'roof', 'black', 'glass']);
  const settle = (l) => { for (let r = 0; r < 3; r++) for (let i = 1; i < l.length - 1; i++) l[i].p.lerp(l[i - 1].p.clone().add(l[i + 1].p).multiplyScalar(0.5), 0.5); return l; };
  for (const x of [0, 0.22, -0.22, 0.44, -0.44, 0.64, -0.64]) add('flow', ribbon(settle(range(2.5, -2.15, 150).map((z) => cast(skin, V(x * (1 - 0.05 * Math.abs(z)), 3, z), V(0, -1, 0))).filter(Boolean)), 0.0055, 0.014, true));
  for (const s of [1, -1]) for (const y of [0.56, 0.74]) add('flow', ribbon(settle(range(1.02, -2.0, 90).map((z) => cast(skin, V(3 * s, y + 0.03 * Math.sin(z), z), V(-s, 0, 0))).filter((h) => h && Math.abs(h.p.x) > 0.7)), 0.0055, 0.014, true)); }

/* ---------- headlamp UVs (u outward along the lamp, v bottom to top) ---------- */
for (const g of groups.headlight) {
  const p = g.getAttribute('position'), uv = new Float32Array(p.count * 2), N = 24, lo = Array(N + 1).fill(9), hi = Array(N + 1).fill(-9), u = (i) => (Math.abs(p.getX(i)) - 0.28) / 0.43;
  for (let i = 0; i < p.count; i++) { const b = Math.round(THREE.MathUtils.clamp(u(i), 0, 1) * N); lo[b] = Math.min(lo[b], p.getY(i)); hi[b] = Math.max(hi[b], p.getY(i)); }
  for (let i = 0; i < p.count; i++) { const b = Math.round(THREE.MathUtils.clamp(u(i), 0, 1) * N); uv.set([u(i), hi[b] - lo[b] > 1e-4 ? (p.getY(i) - lo[b]) / (hi[b] - lo[b]) : 0.5], i * 2); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/* ---------- cabin: dash beam, flank consoles, controls ---------- */
const seamLines = []; // [{p,n}[]] stitched later
const arc = (x) => -0.1 * (x / 0.5) ** 2; // the beam wraps toward the driver
{ const xs = range(0.5, -0.5, 33), r = (z, y) => xs.map((x) => V(x, y, z + arc(x)));
  add('dash_pad', smooth(grid([r(1.7, 0.83), r(1.6, 0.8), r(1.5, 0.768), r(1.462, 0.752), r(1.448, 0.738), r(1.446, 0.73)])));
  add('trim', crease(grid([r(1.45, 0.731), r(1.438, 0.727), r(1.424, 0.66), r(1.434, 0.652)]), 30));
  add('ambient', smooth(grid([r(1.436, 0.651), r(1.434, 0.645)])));
  add('dash_low', smooth(grid([r(1.446, 0.643), r(1.462, 0.625), r(1.52, 0.6), r(1.68, 0.57)])));
  seamLines.push(xs.slice(1, -1).map((x) => ({ p: V(x, 0.7625, 1.486 + arc(x)), n: V(0, 0.94, -0.34) })), xs.slice(1, -1).map((x) => ({ p: V(x, 0.7725, 1.515 + arc(x)), n: V(0, 0.95, -0.31) })));
  for (const x of [-0.36, -0.27, 0.27, 0.36]) for (const d of [-1, 0, 1]) add('controls', box(0.074, 0.0026, 0.006, x, 0.693 + d * 0.013, 1.426 + arc(x) + d * 0.0028, 0.2)); // air vents
}
// ambient line continues over the sculpted leather either side of the beam
for (const s of [1, -1]) { const l = range(0.5, 0.66, 9).map((x) => cast(cabin, V(x * s, 0.647, 1), V(0, 0, 1))).filter(Boolean); add('ambient', ribbon(l, 0.006, 0.004)); }
for (const s of [1, -1]) { // flank consoles, one each side of the driver
  const cx = 0.315 * s, path = [[1.44, 0.655], [1.3, 0.622], [1.12, 0.566], [0.94, 0.513], [0.76, 0.468], [0.62, 0.446], [0.545, 0.432]];
  const w = (i) => [0.07, 0.07, 0.072, 0.07, 0.064, 0.056, 0.036][i], row = (dx, dy, k = 1) => path.map(([z, y], i) => V(cx + dx * w(i) * k, y + dy, z));
  add('trim', crease(grid([row(-0.93, 0), row(-0.9, 0.003), row(0.9, 0.003), row(0.93, 0)], { flip: true }), 30));
  add('dash_low', crease(grid([row(-0.96, -0.001), row(-1, -0.006), row(-0.86, -0.05), row(0.86, -0.05), row(1, -0.006), row(0.96, -0.001)]), 40));
  add('dash_low', geo([V(cx - 0.034, 0.431, 0.545), V(cx + 0.034, 0.431, 0.545), V(cx - 0.03, 0.382, 0.545), V(cx + 0.03, 0.382, 0.545)], [0, 1, 2, 1, 3, 2]).toNonIndexed());
  for (const e of [-1, 1]) add('ambient', ribbon(path.slice(0, 6).map(([z, y], i) => ({ p: V(cx + e * w(i) * 1.0, y - 0.012, z), n: V(e, 0, 0) })), 0.004, 0.0015));
  add('leather_pad', smooth(grid(range(0, 1, 9).map((u) => range(0, 1, 9).map((v) => { const z = 0.78 - u * 0.21, y = 0.4735 - u * 0.034, b = Math.min(1, 6 * u, 6 * (1 - u)) * Math.min(1, 6 * v, 6 * (1 - v)); return V(cx + (v - 0.5) * 0.1 * (1 - 0.25 * u * u), y - 0.004 + 0.02 * Math.sqrt(b), z); })), { flip: true })));
  // rotary controller and keys
  const at = (z, x, h) => { let i = 0; while (path[i + 1][0] > z) i++; const [z0, y0] = path[i], [z1, y1] = path[i + 1], t = (z - z0) / (z1 - z0); return new THREE.Matrix4().makeRotationX(-Math.atan2(y0 - y1, z0 - z1)).setPosition(cx + x, y0 + (y1 - y0) * t + h, z); };
  const dial = [[0.0, 0.021], [0.021, 0.021], [0.0235, 0.018], [0.0235, 0.004], [0.028, 0.003], [0.028, 0]].map((p) => new THREE.Vector2(...p));
  add('controls', crease(new THREE.LatheGeometry(dial, 40).applyMatrix4(at(0.9, 0, 0.003))));
  add('ambient', new THREE.TorusGeometry(0.0305, 0.0013, 6, 48).rotateX(Math.PI / 2).applyMatrix4(at(0.9, 0, 0.0045)));
  for (let k = 0; k < 4; k++) add('controls', new THREE.BoxGeometry(0.02, 0.008, 0.026).applyMatrix4(at(1.0, -0.042 + k * 0.028, 0.006)));
  add(s > 0 ? 'screen_l' : 'screen_r', (() => { const g = new THREE.PlaneGeometry(0.122, 0.21).rotateX(-Math.PI / 2).rotateY(Math.PI); return g.applyMatrix4(at(1.19, 0, 0.009)); })());
  add('black', new THREE.BoxGeometry(0.13, 0.008, 0.218).applyMatrix4(at(1.19, 0, 0.0045)));
}
/* doors: ambient line, trim blade */
for (const s of [1, -1]) {
  const run = (y, z0, z1, n) => range(z0, z1, n).map((z) => cast(cabin, V(0.6 * s, y(z), z), V(s, 0, 0))).filter(Boolean);
  add('ambient', ribbon(run((z) => 0.893 + 0.012 * z, -0.24, 0.74, 40), 0.006, 0.004));
  add('trim', ribbon(run((z) => 0.915 + 0.012 * z, -0.24, 0.74, 40), 0.026, 0.005));
  add('ambient_plus', ribbon(run((z) => 0.52 + 0.02 * z, -0.24, 0.72, 40), 0.005, 0.004));
}
{ // starlight headliner, part of the enhanced ambient lighting
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, stars = [];
  for (let i = 0; i < 520; i++) { const h = cast(cabin, V((rnd() - 0.5) * 1.1, 0.95, -0.55 + rnd() * 1.05), V(0, 1, 0)); if (h && h.p.y > 1.12) { const g = new THREE.OctahedronGeometry(0.0009 + rnd() ** 4 * 0.0016); stars.push(g.translate(...h.p.addScaledVector(h.n, 0.002).toArray())); } }
  add('ambient_plus', mergeGeometries(stars)); }

{ // steering wheel badge, square to the hub
  const g = groups.emblem_wheel[0], n = g.getAttribute('normal'), p = g.getAttribute('position'), avg = V(0, 0, 0), c = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) { avg.add(V().fromBufferAttribute(n, i)); c.add(V().fromBufferAttribute(p, i)); }
  avg.normalize(); c.divideScalar(p.count).addScaledVector(avg, 0.006); if (avg.z > 0) avg.negate();
  const x = V(0, 1, 0).cross(avg).normalize(), y = avg.clone().cross(x);
  add('badge_wheel', new THREE.CircleGeometry(0.0225, 40).applyMatrix4(new THREE.Matrix4().makeBasis(x, y, avg).setPosition(c)));
}
/* ---------- seat styles ---------- */
const SEATS = [[0, 1], [0.5, 0.92], [-0.5, 0.92]];
for (const [cx, k] of SEATS) {
  const from = cx ? 0.2 : 0.8, top = cx ? 1.1 : 1.13;
  const hit = (x, y) => cast(seats, V(cx + x, y, from), V(0, 0, -1));
  const h = hit(0, top - 0.07); // comfort: headrest cushion
  const pillow = new THREE.SphereGeometry(1, 28, 20), p = pillow.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const q = V().fromBufferAttribute(p, i), se = (v, e) => Math.sign(v) * Math.abs(v) ** e; p.setXYZ(i, se(q.x, 0.6) * 0.092 * k, se(q.y, 0.7) * 0.06, se(q.z, 0.8) * 0.026); }
  add('pillow', smooth(pillow.rotateX(-0.16).translate(h.p.x, h.p.y, h.p.z + 0.012)));
  for (const s of [1, -1]) { // performance: harness
    const pts = range(top - 0.13, cx ? 0.42 : 0.4, 26).map((y, i) => hit(s * (0.052 + 0.05 * Math.sin((i / 25) * 1.7)) * k, y)).filter(Boolean);
    for (let r = 0; r < 24; r++) for (let i = 1; i < pts.length - 1; i++) { const m = (pts[i - 1].p.z + pts[i + 1].p.z) / 2; pts[i].p.z = Math.max(pts[i].p.z, m); } // webbing bridges the hollows
    const edge = (dx, dz) => pts.map(({ p }) => V(p.x + dx, p.y, Math.max(p.z, hit(p.x - cx + dx * 0.9, p.y)?.p.z ?? -9) + dz));
    add('harness', crease(grid([edge(-0.0235, -0.002), edge(-0.0225, 0.009), edge(0.0225, 0.009), edge(0.0235, -0.002)]), 50));
    const b = pts[15].p; add('metal_harness', box(0.054, 0.03, 0.008, b.x, b.y, b.z + 0.016, -0.2));
  }
  const m = hit(0, cx ? 0.42 : 0.4); add('metal_harness', new THREE.CylinderGeometry(0.032, 0.034, 0.018, 28).rotateX(Math.PI / 2 - 0.5).translate(m.p.x, m.p.y + 0.008, m.p.z + 0.02));
}

lap('cabin');
/* ---------- stitching along every leather panel edge ---------- */
const stitchGeo = [];
const stitch = (p, t, n) => { const s = t.clone().cross(n).normalize().multiplyScalar(0.0011), e = t.clone().multiplyScalar(0.0034), o = p.clone().addScaledVector(n, 0.0004), top = n.clone().multiplyScalar(0.0013);
  const a = o.clone().sub(e), b = o.clone().add(e), r0 = a.clone().addScaledVector(t, 0.0012).add(top), r1 = b.clone().addScaledVector(t, -0.0012).add(top);
  stitchGeo.push(geo([a.clone().add(s), b.clone().add(s), r0, r1, a.clone().sub(s), b.clone().sub(s)], [0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4]).toNonIndexed()); };
const walk = (pts, closed, pitch, fn) => { let carry = pitch / 2; for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) { const a = pts[i].p, b = pts[(i + 1) % pts.length].p, L = a.distanceTo(b), t = b.clone().sub(a).divideScalar(L || 1); while (carry < L) { fn(a.clone().addScaledVector(t, carry), t, pts[i].n); carry += pitch; } carry -= L; } };
for (const l of seamLines) walk(l, false, 0.0095, (p, t, n) => stitch(p, t, n.clone().normalize()));
for (const g of groups.leather.filter((q) => !/Steering/.test(q.userData.node))) {
  const pos = g.getAttribute('position'), key = new Map(), id = [], at = [];
  for (let i = 0; i < pos.count; i++) { const v = V().fromBufferAttribute(pos, i), k = v.toArray().map((c) => Math.round(c * 5000)).join(); if (!key.has(k)) { key.set(k, at.length); at.push(v); } id.push(key.get(k)); }
  const edges = new Map(); for (let t = 0; t < g.index.count; t += 3) { const v = [0, 1, 2].map((c) => id[g.index.getX(t + c)]); v.forEach((a, i) => { const b = v[(i + 1) % 3]; if (a !== b) edges.set(`${a},${b}`, [a, b, v[(i + 2) % 3]]); }); }
  const next = new Map(); for (const [a, b, c] of edges.values()) if (!edges.has(`${b},${a}`)) next.set(a, { b, c });
  const c = new THREE.BufferGeometry().setAttribute('position', pos.clone()).setIndex(g.index.clone()); c.boundsTree = new MeshBVH(c);
  while (next.size) { let a = next.keys().next().value; const loop = []; while (next.has(a)) { const { b, c: o } = next.get(a); next.delete(a); const pa = at[a], d = at[b].clone().sub(pa), n = d.clone().cross(at[o].clone().sub(pa)).normalize(); loop.push({ p: pa, n, inward: n.clone().cross(d).normalize() }); a = b; }
    if (loop.length < 6) continue;
    const inset = loop.map((q) => ({ p: q.p.clone().addScaledVector(q.inward, 0.013), n: q.n }));
    walk(inset, true, 0.0095, (p, t) => { const h = c.boundsTree.closestPointToPoint(p); if (h.distance > 0.012) return; const i = h.faceIndex * 3, [x, y, z] = [0, 1, 2].map((k) => V().fromBufferAttribute(pos, c.index.getX(i + k))), n = y.sub(x).cross(z.sub(x)).normalize(); t.addScaledVector(n, -t.dot(n)).normalize(); stitch(h.point, t, n); }); }
}
add('stitching', smooth(mergeGeometries(stitchGeo)));

lap('stitch');
/* ---------- export ---------- */
// box-project UVs (metres) for tiled finishes: carbon, brushed metal, wood
const boxUV = (g) => { const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const a = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs), q = [p.getX(i), p.getY(i), p.getZ(i)]; uv.set(a[1] >= a[0] && a[1] >= a[2] ? [q[0], q[2]] : a[2] >= a[0] ? [q[0], q[1]] : [q[2], q[1]], i * 2); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
const PROJECT = new Set(['accent', 'roof', 'aero', 'trim', 'seat_shell', 'dash_pad', 'dash_low', 'leather_pad', 'pillow', 'paint_mirror', 'black', 'metal', 'harness']);
const aoTex = src.getRoot().listMaterials().find((m) => m.getName() === 'Interior 1').getOcclusionTexture();
const ao = await sharp(aoTex.getImage()).extractChannel(0).resize(512, 512).raw().toBuffer(); // a fully lit texel, for added parts
let white = [0, 0]; search: for (let y = 6; y < 506; y += 3) for (let x = 6; x < 506; x += 3) { let ok = true; for (let j = -5; ok && j < 6; j++) for (let i = -5; i < 6; i++) if (ao[(y + j) * 512 + x + i] < 250) { ok = false; break; } if (ok) { white = [x / 512, y / 512]; break search; } }

const out = new Document(); out.createBuffer(); const scene = out.createScene('AURELIS GT'), root = out.createNode('aurelis-gt'); scene.addChild(root);
const all = {}; for (const m of [groups, parts]) for (const [k, v] of Object.entries(m)) (all[k] ??= []).push(...v);
let tris = 0;
for (const [name, list] of Object.entries(all)) {
  const hasAO = list.some((g) => g.getAttribute('uv1')) && !['paint', 'paint_mirror', 'glass', 'black', 'mirror'].includes(name);
  const ready = list.map((g) => { let q = g.index ? g.toNonIndexed() : g.clone(); if (!q.getAttribute('normal')) q.computeVertexNormals(); if (PROJECT.has(name) && !(name === 'seat_shell')) boxUV(q); else if (name === 'seat_shell') boxUV(q); const n = q.getAttribute('position').count; if (!q.getAttribute('uv')) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); if (hasAO && !q.getAttribute('uv1')) q.setAttribute('uv1', new THREE.BufferAttribute(Float32Array.from({ length: n * 2 }, (_, i) => white[i % 2]), 2)); if (!hasAO) q.deleteAttribute('uv1'); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'uv1'].includes(k)) q.deleteAttribute(k); q.morphAttributes = {}; return q; });
  const g = mergeGeometries(ready), acc = (k, type) => out.createAccessor().setType(type).setArray(g.getAttribute(k).array).setBuffer(out.getRoot().listBuffers()[0]);
  const prim = out.createPrimitive().setAttribute('POSITION', acc('position', 'VEC3')).setAttribute('NORMAL', acc('normal', 'VEC3')).setAttribute('TEXCOORD_0', acc('uv', 'VEC2')).setMaterial(out.createMaterial(name));
  if (hasAO) prim.setAttribute('TEXCOORD_1', acc('uv1', 'VEC2'));
  weldPrimitive(prim);
  if (name === 'black') simplifyPrimitive(prim, { simplifier: (await MeshoptSimplifier.ready, MeshoptSimplifier), ratio: 0.45, error: 0.0004 });
  tris += prim.getIndices().getCount() / 3;
  root.addChild(out.createNode(name).setMesh(out.createMesh(name).addPrimitive(prim)));
}
lap('merge');
await MeshoptEncoder.ready;
await out.transform(weld(), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 14 }));
fs.mkdirSync('public/models', { recursive: true });
await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).write('public/models/aurelis-gt.glb', out);
console.log(`aurelis-gt.glb ${(fs.statSync('public/models/aurelis-gt.glb').size / 1e6).toFixed(2)} MB, ${tris | 0} triangles, ${stitchGeo.length} stitches, ${Object.keys(all).length} groups:`, Object.keys(all).join(' '));
