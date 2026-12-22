import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { environmentOf, useVehicle } from '../store/vehicleStore.js';
import { wake } from '../utils/wake.js';
import { hall, light } from './lamps.js';
import { studio } from './StudioEnvironment.jsx';

const BEAM = { dark: 26, night: 42, sunset: 14, white: 0 };
/** The light headlights throw on the floor and walls. Lamp surfaces themselves live in VehicleMaterials. */
export default function VehicleLights() {
  const on = useVehicle((s) => s.headlights), environment = useVehicle(environmentOf);
  const goal = on ? BEAM[environment] : 0;
  useFrame((_, dt) => {
    const [left, right, ...wash] = hall.list;
    for (const w of wash) w.power = 60 * studio.weights[3] * studio.level;
    if (Math.abs(left.power - goal) > 0.05) { left.power = right.power = THREE.MathUtils.lerp(left.power, goal, 1 - Math.exp(-Math.min(dt, 0.05) * 6)); wake(120); }
    light(hall);
  });
  return null;
}
