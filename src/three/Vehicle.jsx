import { useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { useConfiguration } from '../store/configurationStore.js';
import { useVehicle } from '../store/vehicleStore.js';
import { VEHICLE } from '../data/vehicles.js';
import { reducedMotion } from '../utils/motion.js';
import { wake } from '../utils/wake.js';
import { rig } from './rig.js';
import { useVehicleMaterials } from './VehicleMaterials.jsx';
import { MATERIAL_MAP, VISIBLE_WHEN, CASTS_SHADOW } from './materialMap.js';
import Wheels from './WheelVariants.jsx';
import VehicleLights from './VehicleLights.jsx';

useGLTF.preload(VEHICLE.modelUrl, false, true);

export default function Vehicle() {
  const built = useConfiguration((s) => s.built);
  const paintPreview = useVehicle((s) => s.paintPreview), headlights = useVehicle((s) => s.headlights), night = useVehicle((s) => s.night);
  const { scene } = useGLTF(VEHICLE.modelUrl, false, true);
  const m = useVehicleMaterials(built, { paintPreview, headlights, night });

  useLayoutEffect(() => {
    scene.traverse((o) => {
      if (!o.isMesh) return;
      const material = m[MATERIAL_MAP[o.name]];
      if (material) o.material = material;
      o.castShadow = CASTS_SHADOW.has(o.name);
      o.receiveShadow = o.name !== 'glass';
      if (o.name === 'flow') o.visible = false;
      if (o.name === 'glass') o.renderOrder = 5;
    });
  }, [scene, m]);
  useLayoutEffect(() => {
    for (const [name, rule] of Object.entries(VISIBLE_WHEN)) { const o = scene.getObjectByName(name); if (o) o.visible = rule(built); }
    if (built.packages.includes('black') || built.packages.includes('performance')) scene.getObjectByName('paint_mirror').material = built.packages.includes('black') ? m.roof : m.carbon;
    else scene.getObjectByName('paint_mirror').material = m.paint;
  }, [scene, m, built]);

  useFrame((_, dt) => { // airflow lines belong to the homepage's exterior chapter
    const show = useVehicle.getState().mode === 'story' ? Math.max(0, 1 - Math.abs(rig.t - 1) * 2) : 0, flow = scene.getObjectByName('flow');
    flow.visible = show > 0.01; if (!flow.visible) return;
    m.flow.uniforms.uShow.value = Math.min(1, show * 1.6); if (!reducedMotion()) { m.flow.uniforms.uTime.value += Math.min(dt, 0.05); wake(200); }
  });

  return (
    <group name="vehicle">
      <primitive object={scene} dispose={null} />
      <Wheels wheel={built.wheels} m={m} />
      <VehicleLights />
    </group>
  );
}
