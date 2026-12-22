import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useConfiguration } from '../store/configurationStore.js';
import { VIEWS } from '../data/views.js';
import { useVehicle } from '../store/vehicleStore.js';
import { optionOf } from '../utils/configuration.js';
import { wake } from '../utils/wake.js';
import { cabin, light } from './lamps.js';

/** Cabin lighting: the ambient colour glides between choices, and an overhead fill rises when you step inside. */
export default function InteriorScene() {
  const ambient = useConfiguration((s) => s.built.ambient), luxury = useConfiguration((s) => s.built.packages.includes('luxury'));
  const night = useVehicle((s) => s.night), inside = useVehicle((s) => ['cabin', 'story', 'showcase'].includes(s.mode) || (s.mode === 'orbit' && VIEWS[s.view]?.kind === 'cabin'));
  const mode = useVehicle((s) => s.mode), film = mode === 'story' || mode === 'showcase'; // the interior page keeps its night mood; the configurator shows materials clearly
  const goal = useMemo(() => new THREE.Color(optionOf('ambient', ambient).hex), [ambient]);
  const power = (luxury ? 0.62 : 0.4) * (night ? 1 : 0.35), fill = inside ? (!night ? 1.5 : mode === 'cabin' ? 0.55 : film ? 1.1 : 0.8) : 0.1;
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 6), lamps = cabin.list.slice(0, 3), dome = cabin.list[3], l = lamps[0];
    if (Math.abs(l.power - power) < 0.003 && Math.abs(dome.power - fill) < 0.003 && Math.abs(l.color.r - goal.r) + Math.abs(l.color.g - goal.g) + Math.abs(l.color.b - goal.b) < 0.004) return;
    for (const q of lamps) { q.color.lerp(goal, k); q.power = THREE.MathUtils.lerp(q.power, power, k); }
    dome.power = THREE.MathUtils.lerp(dome.power, fill, k);
    light(cabin); wake(120);
  });
  return null;
}
