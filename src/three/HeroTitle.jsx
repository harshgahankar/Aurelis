import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { drawWord } from '../assets/brand.js';
import { useVehicle } from '../store/vehicleStore.js';
import { mirrorOnly } from './ReflectiveFloor.jsx';
import { rig } from './rig.js';
import { studio } from './StudioEnvironment.jsx';

/** "AURELIS GT" standing in the studio behind the car. */
export default function HeroTitle() {
  const mesh = useRef(), v = useMemo(() => new THREE.Vector3(), []), on = useVehicle((s) => s.mode === 'story');
  useEffect(() => { mirrorOnly.title = mesh.current; return () => { mirrorOnly.title = null; }; }, []);
  const map = useMemo(() => { const c = document.createElement('canvas'); c.width = 4096; c.height = 512; drawWord(c.getContext('2d'), 'AURELIS GT', 2048, 256, 300, '#fff', 0.95, 15.5); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }, []);
  useFrame(({ camera, size }) => {
    const o = on ? Math.max(0, 1 - rig.t * 2.2) * studio.level : 0, m = mesh.current;
    m.visible = o > 0.004; if (!m.visible) return;
    m.material.opacity = o * 0.95;
    const wide = size.width > size.height; // held square to the camera, a few metres behind the car
    const d = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
    m.position.set(-0.235, 0, 0.253).add(d.multiplyScalar(wide ? 4.2 : 5)).setY(wide ? 1.78 : 2.3); m.quaternion.copy(camera.quaternion);
    const depth = m.position.clone().sub(camera.position).dot(camera.getWorldDirection(v)), across = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * depth * (size.width / size.height);
    m.scale.setScalar(Math.min((across * (!wide ? 0.84 : size.height < 540 ? 0.56 : 0.9)) / 8.95, 1.15)); // the word always fits the frame
  });
  return <mesh ref={mesh} visible={false} renderOrder={-3}><planeGeometry args={[9.6, 1.2]} /><meshBasicMaterial map={map} transparent toneMapped={false} depthWrite={false} color="#cdbf9f" /></mesh>;
}
