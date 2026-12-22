import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils } from 'three';
import { PAINTS } from '../data/colors.js';
import { SHOTS } from '../data/showcase.js';
import { useVehicle } from '../store/vehicleStore.js';
import { wake } from '../utils/wake.js';
import { poseOf } from './poses.js';
import { reel, rig } from './rig.js';
import { studio } from './StudioEnvironment.jsx';

const FADE = 0.32;
export default function ShowcaseController() {
  const showcase = useVehicle((s) => s.showcase), size = useThree((s) => s.size), color = useRef(0);
  const shots = showcase.sequence === 'auto' ? SHOTS : SHOTS.filter((x) => x.id === showcase.sequence);

  useEffect(() => { reel.time = 0; reel.length = shots.reduce((a, x) => a + x.seconds, 0); reel.last = -1; wake(); }, [showcase.on, showcase.sequence, showcase.stamp]);
  useEffect(() => {
    if (showcase.on) return () => { rig.shot = null; studio.level = 1; studio.sweep = null; studio.dirty = true; useVehicle.setState({ paintPreview: null, headlights: true }); wake(2000); };
  }, [showcase.on]);
  useEffect(() => { if (!showcase.colors) useVehicle.setState({ paintPreview: null }); }, [showcase.colors]);

  useFrame((_, delta) => {
    if (!showcase.on) return;
    if (showcase.playing) { reel.time = (reel.time + Math.min(delta, 0.05)) % reel.length; wake(200); }
    let t = reel.time, i = 0; while (i < shots.length - 1 && t > shots[i].seconds) t -= shots[i++].seconds;
    const shot = shots[i], k = MathUtils.clamp(t / shot.seconds, 0, 1), e = k - Math.sin(2 * Math.PI * k) / (2 * Math.PI) * 0.35;
    const aspect = size.width / size.height, a = poseOf(shot.from, { aspect }), b = poseOf(shot.to, { aspect });
    if (shot.from.kind === 'orbit') { // interpolate angles, so the move is an arc and never cuts a corner
      const mix = (n) => MathUtils.lerp(shot.from[n], shot.to[n], e);
      rig.shot = poseOf({ kind: 'orbit', az: mix('az'), el: mix('el'), dist: mix('dist'), fit: mix('fit'), fov: mix('fov'), at: shot.from.at.map((v, j) => MathUtils.lerp(v, shot.to.at[j], e)) }, { aspect });
    } else rig.shot = { ...a, pos: a.pos.lerp(b.pos, e), at: a.at.lerp(b.at, e), fov: MathUtils.lerp(a.fov, b.fov, e) };

    reel.shot = SHOTS.indexOf(shot);
    reel.veil = Math.max(0, 1 - t / FADE, 1 - (shot.seconds - t) / FADE);
    if (reel.last !== i) {
      reel.last = i;
      if (shot.lights === 'wake') useVehicle.setState({ headlights: false });
      if (showcase.colors && shot.from.kind === 'orbit') useVehicle.setState({ paintPreview: PAINTS[(color.current += 3) % PAINTS.length].id });
    }
    if (shot.lights === 'wake' && t > 0.9 && !useVehicle.getState().headlights) useVehicle.setState({ headlights: true });
    const level = shot.lights === 'reveal' ? MathUtils.clamp(0.02 + t / 2.2, 0, 1) : 1;
    if (level !== studio.level) { studio.level = level; studio.dirty = true; }
    studio.sweep = MathUtils.lerp(-1.6, 1.6, k); // overhead strips glide, drawing highlights along the body
    if (showcase.colors && shot.id === 'orbit' && t > shot.seconds / 2 && reel.mid !== reel.time - t) { reel.mid = reel.time - t; useVehicle.setState({ paintPreview: PAINTS[(color.current += 3) % PAINTS.length].id }); }
  }, -3);
  return null;
}
