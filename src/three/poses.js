// Camera poses are plain { pos, at, fov, sx, sy }. sx / sy slide the picture (fractions of the frame, right / up).
import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';
import { VIEWS } from '../data/views.js';

const rad = MathUtils.degToRad, V = (a) => new Vector3(...a);
/** frame: { aspect, free: [w, h] fractions not covered by panels, sx, sy } */
export function poseOf(view, { aspect, free = [1, 1], sx = 0, sy = 0 }) {
  const v = typeof view === 'string' ? VIEWS[view] : view;
  if (v.kind === 'cabin') return { pos: V(v.eye), at: V(v.at), fov: Math.min(88, aspect < 1 ? v.fov * 1.28 : v.fov), sx, sy, cabin: true };
  const fov = aspect < 1 ? v.fov * 1.3 : v.fov, t = Math.tan(rad(fov) / 2);
  const dist = Math.max(v.dist, v.fit / 2 / (t * aspect * free[0]), Math.min(v.fit, 1.9) / 2 / (t * free[1]));
  const el = rad(v.el), az = rad(v.az), at = V(v.at);
  return { pos: new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(at), at, fov, sx, sy };
}
export const smoother = (t) => t * t * t * (t * (6 * t - 15) + 10);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const inCabin = (p) => Math.abs(p.x) < 0.8 && p.y < 1.29 && Math.abs(p.z) < 1.75;
// Keeps exterior moves clear of the bodywork: a soft ellipsoid around the car.
const clear = (p) => { const k = Math.hypot(p.x / 1.32, p.y / 1.7, p.z / 2.95); if (k < 1 && k > 0) { p.x /= k; p.z /= k; } p.y = Math.max(p.y, 0.16); return p; };

/** Returns k => pose for a move between two poses that never cuts through metal. */
export function link(a, b) {
  const rest = (k, pos) => ({ pos, at: a.at.clone().lerp(b.at, k), fov: MathUtils.lerp(a.fov, b.fov, k), sx: MathUtils.lerp(a.sx, b.sx, k), sy: MathUtils.lerp(a.sy, b.sy, k) });
  const [ia, ib] = [inCabin(a.pos), inCabin(b.pos)];
  if (ia && ib) return (k) => rest(k, a.pos.clone().lerp(b.pos, k));
  if (ia !== ib) { // through the open side window
    const out = ia ? b.pos : a.pos, s = out.x < -0.05 ? -1 : 1, way = [new Vector3(1.75 * s, 1.24, 0.12), new Vector3(0.79 * s, 1.125, 0.14)];
    const near = Math.hypot(out.x - way[0].x, out.z - way[0].z) < 0.9;
    const pts = near ? [out, way[1]] : [out, ...way];
    const curve = new CatmullRomCurve3(ia ? [a.pos, ...pts.reverse()] : [...pts, b.pos], false, 'centripetal');
    return (k) => rest(k, curve.getPointAt(MathUtils.clamp(k, 0, 1)));
  }
  const da = a.pos.clone().sub(a.at), db = b.pos.clone().sub(b.at), ra = da.length(), rb = db.length();
  const aza = Math.atan2(da.x, da.z), turn = wrap(Math.atan2(db.x, db.z) - aza), ea = Math.asin(da.y / ra), eb = Math.asin(db.y / rb);
  const swell = Math.abs(turn) * 0.32 + Math.min(0.9, a.at.distanceTo(b.at) * 0.22);
  return (k) => {
    const p = rest(k), r = MathUtils.lerp(ra, rb, k) + Math.sin(Math.PI * k) * swell, az = aza + turn * k, el = MathUtils.lerp(ea, eb, k);
    p.pos = new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(r).add(p.at);
    if (k > 0 && k < 1) clear(p.pos);
    return p;
  };
}
