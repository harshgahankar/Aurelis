import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { MathUtils, Vector3 } from 'three';
import { VIEWS } from '../data/views.js';
import { STOPS } from '../data/story.js';
import { useVehicle } from '../store/vehicleStore.js';
import { reducedMotion } from '../utils/motion.js';
import { wake } from '../utils/wake.js';
import { link, poseOf, smoother } from './poses.js';
import { rig } from './rig.js';

export default function CameraController() {
  const camera = useThree((s) => s.camera), gl = useThree((s) => s.gl), size = useThree((s) => s.size);
  const mode = useVehicle((s) => s.mode), view = useVehicle((s) => s.view), stamp = useVehicle((s) => s.viewStamp), inset = useVehicle((s) => s.inset), autoRotate = useVehicle((s) => s.autoRotate), hotspot = useVehicle((s) => s.hotspot);
  const controls = useRef();
  const s = useRef({ t: 0, k: 1, move: null, seconds: 1.4, pose: null, look: { yaw: 0, pitch: 0, vy: 0, vp: 0, zoom: 1 }, spin: 0, tilt: 0, free: false }).current;
  const aspect = size.width / size.height, cabin = mode !== 'story' && mode !== 'showcase' && VIEWS[view]?.kind === 'cabin';

  const story = useMemo(() => {
    const wide = aspect >= 1, poses = STOPS.map((p, i) => poseOf(wide || i ? p.view : { ...p.view, at: [-0.1, 0.62, 0.165] }, { aspect, free: [wide ? (i === 0 && size.height < 540 ? 0.6 : p.room) : 0.96, wide ? 1 : 0.62], sx: wide ? (i === 0 && size.height < 540 ? 0.19 : p.sx) : 0, sy: wide ? p.sy : i === 0 || i === STOPS.length - 1 ? 0.03 : 0.14 }));
    return { poses, links: poses.slice(1).map((p, i) => link(poses[i], p)) };
  }, [aspect, size.height < 540]); // on a phone held sideways the hero copy sits beside the car
  const target = useMemo(() => poseOf(VIEWS[view] ? view : 'frontQuarter', { aspect, free: [1 - inset.right / size.width, 1 - inset.bottom / size.height], sx: -inset.right / size.width / 2, sy: inset.bottom / size.height / 2 }), [view, stamp, aspect, inset, size]);

  const goal = () => {
    if (mode === 'showcase') return rig.shot ?? target;
    if (mode !== 'story') return target;
    const i = Math.min(story.links.length - 1, Math.floor(s.t)), p = story.links[i](smoother(MathUtils.clamp(s.t - i, 0, 1)));
    const hero = Math.max(0, 1 - s.t * 1.6); // drag and drift only matter at the top of the page
    if (hero > 0) { const d = p.pos.clone().sub(p.at).applyAxisAngle(new Vector3(0, 1, 0), MathUtils.degToRad((s.spin + Math.sin(performance.now() / 5200) * 2.4 * !reducedMotion()) * hero)); p.pos.copy(p.at).add(d); p.pos.y += s.tilt * 0.02 * hero; }
    return p;
  };

  useEffect(() => { // any change of page, view or layout glides from wherever the camera is now
    s.free = false; s.look = { yaw: 0, pitch: 0, vy: 0, vp: 0, zoom: 1 };
    if (!s.pose || reducedMotion() || mode === 'showcase') { s.k = 1; s.move = null; } else {
      const end = goal(); s.end = end; s.move = link(s.pose, end); s.k = 0;
      s.seconds = MathUtils.clamp(0.8 + s.pose.pos.distanceTo(end.pos) * 0.09, 0.85, 1.6);
    }
    wake(2400);
  }, [mode, target, story]);
  useEffect(() => { if (autoRotate) wake(); }, [autoRotate]);

  useEffect(() => { // first-person look: drag to turn your head, wheel or pinch to lean in
    const el = gl.domElement; if (!cabin || mode === 'hidden') return;
    const pts = new Map(); let gap = 0;
    const down = (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); };
    const move = (e) => {
      const p = pts.get(e.pointerId); if (!p) return;
      if (pts.size === 1) { s.look.vy = (e.clientX - p[0]) * 0.0032; s.look.vp = (e.clientY - p[1]) * 0.0026; s.look.yaw += s.look.vy; s.look.pitch += s.look.vp; }
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) s.look.zoom *= gap / g; gap = g; }
      wake(600);
    };
    const up = (e) => { pts.delete(e.pointerId); gap = 0; };
    const wheel = (e) => { e.preventDefault(); s.look.zoom *= 1 + e.deltaY * 0.0006; wake(600); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', wheel, { passive: false });
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel); };
  }, [cabin, mode, gl]);

  const apply = (p) => {
    camera.position.copy(p.pos); camera.up.set(0, 1, 0); camera.lookAt(p.at);
    const { width: w, height: h } = rig.override ? { width: 1000 * rig.override.aspect, height: 1000 } : size;
    camera.fov = p.fov; camera.aspect = w / h; camera.near = p.pos.length() < 3 ? 0.03 : 0.1; camera.far = 80;
    if (p.sx || p.sy) camera.setViewOffset(w, h, -p.sx * w, p.sy * h, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  };

  useFrame((_, delta) => {
    if (rig.override) return apply(rig.override);
    const dt = Math.min(delta, 0.05), damp = 1 - Math.exp(-dt * 5), c = controls.current;
    if (mode === 'story') {
      s.t = reducedMotion() ? Math.round(rig.t) : MathUtils.lerp(s.t, rig.t, damp); s.spin = MathUtils.lerp(s.spin, rig.spin, damp); s.tilt = MathUtils.lerp(s.tilt, rig.tilt, damp);
      if (Math.abs(s.t - rig.t) > 0.0005 || s.t < 0.6) wake(200);
    }
    if (s.k < 1) {
      s.k = Math.min(1, s.k + dt / s.seconds);
      const e = smoother(s.k), p = s.move(e), g = goal();
      if (s.end) { p.pos.addScaledVector(g.pos.clone().sub(s.end.pos), e); p.at.addScaledVector(g.at.clone().sub(s.end.at), e); }
      s.pose = p; wake(200); return apply(p);
    }
    if (mode === 'orbit' && !cabin && c) {
      if (!s.free) { // hand over to the visitor
        s.pose = target; apply(target); s.free = true;
        const r = target.pos.distanceTo(target.at);
        c.target.copy(target.at); c.minDistance = Math.min(r * 0.72, 3.6); c.maxDistance = Math.max(9.5, r * 1.25);
        if (c.minDistance > 3 && target.at.length() < 1.2) c.minDistance = 3.5;
      }
      c.maxPolarAngle = Math.PI / 2 + Math.asin(MathUtils.clamp((c.target.y - 0.2) / camera.position.distanceTo(c.target), 0, 0.5));
      c.update(); s.pose = { ...target, pos: camera.position.clone(), at: c.target.clone() };
      return;
    }
    const p = goal();
    if (cabin) {
      const l = s.look, still = Math.abs(l.vy) + Math.abs(l.vp) < 1e-4;
      if (!still) { l.vy *= 0.9; l.vp *= 0.9; l.yaw += l.vy * 0.4; l.pitch += l.vp * 0.4; wake(120); }
      l.yaw = MathUtils.clamp(l.yaw, -2.6, 2.6); l.pitch = MathUtils.clamp(l.pitch, -0.7, 0.75); l.zoom = MathUtils.clamp(l.zoom, 0.6, 1.2);
      const d = p.at.clone().sub(p.pos), right = new Vector3().crossVectors(d, new Vector3(0, 1, 0)).normalize();
      d.applyAxisAngle(right, l.pitch).applyAxisAngle(new Vector3(0, 1, 0), l.yaw);
      const q = { ...p, at: p.pos.clone().add(d), fov: p.fov * l.zoom }; s.pose = q; return apply(q);
    }
    s.pose = p; apply(p);
  }, -1);

  return <OrbitControls ref={controls} enabled={mode === 'orbit' && !cabin} enablePan={false} enableDamping dampingFactor={0.06} rotateSpeed={0.55} zoomSpeed={0.6} minPolarAngle={0.2} autoRotate={autoRotate && !hotspot} autoRotateSpeed={0.9} onStart={() => useVehicle.getState().autoRotate && useVehicle.setState({ autoRotate: false })} />;
}
