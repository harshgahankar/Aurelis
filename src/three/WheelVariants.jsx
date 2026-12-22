import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { optionOf } from '../utils/configuration.js';
import { reducedMotion } from '../utils/motion.js';
import { wake } from '../utils/wake.js';

// Wheels are built around the z axis (z = outboard), then turned to face the flank.
export const TYRE_RADIUS = 0.428;
const RIM = { 20: 0.318, 21: 0.332, 22: 0.346 }, HALF = 0.132;
const TAU = Math.PI * 2;
const lathe = (pts, seg = 96) => { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg); g.rotateX(Math.PI / 2); return g; };

/** Sweeps a bevelled section along a radial path. at(t) -> { r, a, w, d, z }: radius, angle, half-width, depth, face height. */
const blade = (at, n = 18) => {
  const sect = [[-1, -1], [-1, -0.25], [-0.78, 0], [0.78, 0], [1, -0.25], [1, -1]], pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const p = at(i / n), q = at(Math.min(1, i / n + 0.01)), o = at(Math.max(0, i / n - 0.01));
    const P = (s) => [Math.cos(s.a) * s.r, Math.sin(s.a) * s.r], [x, y] = P(p), a = P(q), b = P(o), l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, nx = -(a[1] - b[1]) / l, ny = (a[0] - b[0]) / l;
    for (const [u, v] of sect) pos.push(x + nx * u * p.w, y + ny * u * p.w, p.z + v * p.d);
  }
  const m = sect.length;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); idx.push(a, a + m, b, b, a + m, b + m); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return toCreasedNormals(g, 0.6);
};
const around = (n, make) => Array.from({ length: n }, (_, i) => make((i / n) * TAU)).flat();
const planarUV = (g) => { const p = g.getAttribute('position'), uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) uv.set([p.getX(i), p.getY(i)], i * 2); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
const lerp = THREE.MathUtils.lerp, ease = (t) => t * t * (3 - 2 * t);
const face = (t, dish) => HALF * 0.8 - dish * (1 - t) ** 1.6; // concave face, deepest at the hub

const SPOKES = {
  aero: (R) => around(10, (a) => [
    blade((t) => ({ r: lerp(0.052, R - 0.012, t), a: a + 0.1 * t, w: lerp(0.013, 0.074, ease(t)), d: 0.016, z: face(t, 0.034) })),
    blade((t) => ({ r: lerp(0.075, R - 0.014, t), a: a + 0.02 + 0.1 * t, w: 0.0045, d: 0.012, z: face(t, 0.034) + 0.008 })),
  ]),
  multi: (R) => around(10, (a) => [-1, 1].map((s) => blade((t) => ({ r: lerp(0.05, R - 0.01, t), a: a + s * lerp(0.13, 0.105, t), w: lerp(0.0095, 0.0085, t), d: 0.026, z: face(t, 0.052) })))),
  'y-spoke': (R) => around(7, (a) => [-1, 1].map((s) => blade((t) => ({ r: lerp(0.045, R - 0.008, t), a: a + s * (0.02 + 0.2 * ease(Math.max(0, (t - 0.32) / 0.68))), w: lerp(0.0165, 0.0115, t), d: lerp(0.032, 0.022, t), z: face(t, 0.062) }), 24))),
  carbon: (R) => around(5, (a) => [-1, 1].map((s) => blade((t) => ({ r: lerp(0.06, R - 0.006, t), a: a + s * lerp(0.36, 0.17, t ** 0.7), w: lerp(0.018, 0.031, t), d: 0.03, z: face(t, 0.05) }), 24))),
};
const rims = {};
function rimGeometry(id, size) {
  if (rims[id]) return rims[id];
  const R = RIM[size], h = HALF;
  const barrel = lathe([[R + 0.012, h * 0.93], [R + 0.009, h * 0.97], [R - 0.004, h * 0.96], [R - 0.012, h * 0.86], [R - 0.03, h * 0.5], [R - 0.038, -h * 0.7], [R - 0.01, -h * 0.9], [R + 0.012, -h * 0.95]]);
  const hub = lathe([[0.001, face(0, 0.05) + 0.004], [0.034, face(0, 0.05) + 0.004], [0.037, face(0, 0.05) - 0.002], [0.07, face(0, 0.05) - 0.006], [0.078, face(0, 0.05) - 0.014], [0.078, -0.01]], 48);
  const spokes = SPOKES[id](R).map(planarUV);
  const strip = (g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; };
  const bolts = mergeGeometries(around(5, (a) => { const g = new THREE.CylinderGeometry(0.0078, 0.0085, 0.012, 6).rotateX(Math.PI / 2); return [g.translate(Math.cos(a + 0.3) * 0.055, Math.sin(a + 0.3) * 0.055, face(0, 0.05) - 0.001)]; }));
  const cap = new THREE.CircleGeometry(0.0305, 40).translate(0, 0, face(0, 0.05) + 0.0048);
  const carbon = id === 'carbon';
  return (rims[id] = { main: mergeGeometries([...(carbon ? [] : [strip(barrel)]), strip(hub), ...(carbon ? [] : spokes.map(strip))]), carbon: carbon ? mergeGeometries([strip(planarUV(barrel)), ...spokes.map(strip)]) : null, bolts, cap });
}
const tyres = {};
function tyreGeometry(size) {
  if (tyres[size]) return tyres[size];
  const r = RIM[size], R = TYRE_RADIUS, h = HALF, wall = [[r + 0.004, 0.84], [r + 0.014, 0.965], [r + (R - r) * 0.42, 1.045], [R - 0.03, 1.02], [R - 0.012, 0.95], [R - 0.003, 0.84], [R, 0.76]];
  const outer = lathe(wall.map(([a, b]) => [a, b * h])), inner = lathe(wall.map(([a, b]) => [a, -b * h]).reverse());
  const tread = lathe([[R, -0.77 * h], [R, 0.77 * h]]); // u around, v across
  const uv = tread.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
  const grooves = [-0.42, 0, 0.42].map((z) => lathe([[R + 0.0004, z * h - 0.004], [R + 0.0004, z * h + 0.004]]));
  const label = lathe([[r + 0.022, 1.012 * h], [r + 0.022 + (R - r) * 0.42, 1.052 * h]]);
  return (tyres[size] = { wall: mergeGeometries([outer, inner]), tread, grooves: mergeGeometries(grooves), label });
}
const brake = (() => {
  let g;
  return () => (g ??= (() => {
    const disc = lathe([[0.135, 0.014], [0.262, 0.014], [0.2625, 0.012], [0.2625, -0.012], [0.262, -0.014], [0.135, -0.014]]);
    const bell = lathe([[0.03, 0.045], [0.12, 0.043], [0.136, 0.03], [0.138, 0.0]], 48);
    const holes = []; for (let k = 0; k < 60; k++) for (let j = 0; j < 3; j++) { const a = (k / 60) * TAU + j * 0.07, r = 0.162 + j * 0.036; holes.push(new THREE.CircleGeometry(0.0033, 8).translate(Math.cos(a) * r, Math.sin(a) * r, 0.0145)); }
    const s = new THREE.Shape(), A = 0.56; s.absarc(0, 0, 0.276, -A, A, false); s.absarc(0, 0, 0.176, A * 0.94, -A * 0.94, true); s.closePath();
    const body = new THREE.ExtrudeGeometry(s, { depth: 0.062, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.008, bevelSegments: 4, curveSegments: 28 }).translate(0, 0, -0.026);
    const pistons = [-0.34, 0, 0.34].map((a) => new THREE.CylinderGeometry(0.021, 0.021, 0.008, 28).rotateX(Math.PI / 2).translate(Math.cos(a) * 0.206, Math.sin(a) * 0.206, 0.046));
    const strip = (q) => { q = q.index ? q.toNonIndexed() : q; return q; };
    const text = new THREE.PlaneGeometry(0.27, 0.03, 40, 1), p = text.getAttribute('position'); // bends around the caliper
    for (let i = 0; i < p.count; i++) { const a = -p.getX(i) / 0.252, r = 0.252 + p.getY(i); p.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r, 0.0446); }
    text.computeVertexNormals();
    return { disc: mergeGeometries([disc, bell]), holes: mergeGeometries(holes), caliper: mergeGeometries([body, ...pistons].map(strip)), text };
  })());
})();

/** One corner of the car. `trail` places the caliper toward the car's centre. */
function Corner({ position, side, trail, wheel, size, m }) {
  const rim = rimGeometry(wheel, size), tyre = tyreGeometry(size), b = brake();
  return (
    <group position={position} rotation={[0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
      <group rotation={[0, 0, trail * side > 0 ? 0.42 : Math.PI - 0.42]}>
        <mesh geometry={b.caliper} material={m.caliper} position={[0, 0, 0.012]} />
        <mesh geometry={b.text} material={m.caliperText} position={[0, 0, 0.012]} rotation={[0, 0, 0]} />
      </group>
      <group name="spin">
        <mesh geometry={b.disc} material={m.disc} /><mesh geometry={b.holes} material={m.black} />
        <mesh geometry={tyre.wall} material={m.tyre} castShadow /><mesh geometry={tyre.tread} material={m.tread} /><mesh geometry={tyre.grooves} material={m.black} /><mesh geometry={tyre.label} material={m.tyreLettering} />
        <mesh geometry={rim.main} material={m.rim} castShadow />
        {rim.carbon && <mesh geometry={rim.carbon} material={m.rimCarbon} castShadow />}
        <mesh geometry={rim.bolts} material={m.bolt} /><mesh geometry={rim.cap} material={m.cap} />
      </group>
    </group>
  );
}

export const CORNERS = [
  { position: [0.826, TYRE_RADIUS, 1.551], side: 1, trail: 1 }, { position: [-0.826, TYRE_RADIUS, 1.551], side: -1, trail: 1 },
  { position: [0.846, TYRE_RADIUS, -1.557], side: 1, trail: -1 }, { position: [-0.846, TYRE_RADIUS, -1.557], side: -1, trail: -1 },
];
export default function Wheels({ wheel, m }) {
  const root = useRef(), [shown, setShown] = useState(wheel);
  const size = useMemo(() => optionOf('wheels', shown).size, [shown]);
  useEffect(() => { // the new design arrives while the wheel is turning
    if (wheel === shown) return;
    if (reducedMotion()) { setShown(wheel); wake(300); return; }
    const spin = []; root.current.traverse((o) => o.name === 'spin' && spin.push(o.rotation));
    const from = { a: spin[0].z }, tl = gsap.timeline({ onUpdate: () => { spin.forEach((r) => { r.z = from.a; }); wake(200); } });
    tl.to(from, { a: from.a - TAU, duration: 0.95, ease: 'power2.inOut' }).call(() => setShown(wheel), null, 0.45);
    wake(1200);
    return () => { if (tl.progress() < 0.45) tl.kill(); };
  }, [wheel]);
  return <group ref={root} dispose={null}>{CORNERS.map((c, i) => <Corner key={i} {...c} wheel={shown} size={size} m={m} />)}</group>;
}
