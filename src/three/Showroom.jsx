import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { useConfiguration } from '../store/configurationStore.js';
import ReflectiveFloor, { mirrorOnly } from './ReflectiveFloor.jsx';
import { addLamps, hall } from './lamps.js';
import { studio } from './StudioEnvironment.jsx';

/** Overhead strip lights of the dark studio. Shown only while the floor's mirror renders, so they never enter the frame. */
function Strips() {
  const group = useRef(), material = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide }), []);
  useEffect(() => { mirrorOnly.group = group.current; return () => { mirrorOnly.group = null; }; }, []);
  useFrame(() => {
    const w = studio.weights[0] * studio.level; mirrorOnly.lit = w > 0.01;
    material.opacity = w; material.color.set('#fff6ea').multiplyScalar(2.6 * w); group.current.position.z = studio.sweep ?? 0;
  });
  return <group ref={group} visible={false}>{[-1.35, 1.35].map((x) => <mesh key={x} material={material} rotation-x={Math.PI / 2} position={[x, 4.6, 0]}><planeGeometry args={[0.3, 10]} /></mesh>)}</group>;
}

/** Board-formed concrete hall for the night showroom. Walls face inward, so cameras outside still see in. */
function Hall({ concrete, normal }) {
  const group = useRef();
  const mats = useMemo(() => {
    const tile = (t, x, y) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
    const wall = new THREE.MeshStandardMaterial({ map: tile(concrete, 6, 1.1), normalMap: tile(normal, 6, 1.1), color: '#a3a3a3', roughness: 0.92, transparent: true, side: THREE.FrontSide, envMapIntensity: 1.5 });
    const pillar = new THREE.MeshStandardMaterial({ map: tile(concrete, 0.4, 1.1), normalMap: tile(normal, 0.4, 1.1), color: '#8a8a8a', roughness: 0.92, transparent: true, envMapIntensity: 1.2 });
    addLamps(wall, hall); addLamps(pillar, hall);
    return { wall, pillar, slab: new THREE.MeshStandardMaterial({ color: '#0d0e10', roughness: 1, transparent: true, envMapIntensity: 0.2 }), slot: new THREE.MeshBasicMaterial({ color: '#dce8ff', transparent: true }), wash: new THREE.MeshBasicMaterial({ color: '#ffb469', transparent: true }) };
  }, [concrete, normal]);
  useFrame(() => {
    const w = studio.weights[3]; group.current.visible = w > 0.01;
    if (!group.current.visible) return;
    for (const m of Object.values(mats)) m.opacity = w;
    const L = studio.level * w; mats.slot.color.set('#dce8ff').multiplyScalar(3.2 * L); mats.wash.color.set('#ffb469').multiplyScalar(2.4 * L);
  });
  const S = 10.5, H = 4.3;
  return (
    <group ref={group} visible={false} userData={{ notCar: true }}>
      {[0, 1, 2, 3].map((i) => <mesh key={i} material={mats.wall} rotation-y={(i * Math.PI) / 2} position={[[0, H / 2, -S], [-S, H / 2, 0], [0, H / 2, S], [S, H / 2, 0]][i]}><planeGeometry args={[S * 2, H]} /></mesh>)}
      <mesh material={mats.slab} rotation-x={Math.PI / 2} position={[0, H, 0]}><planeGeometry args={[S * 2, S * 2]} /></mesh>
      {[-4.8, -1.6, 1.6, 4.8].map((z) => <mesh key={z} material={mats.slot} rotation-x={Math.PI / 2} position={[0, H - 0.01, z]}><planeGeometry args={[13, 0.09]} /></mesh>)}
      {[-1, 1].flatMap((s) => [-6.6, -2.2, 2.2, 6.6].map((z) => <mesh key={`${s}${z}`} material={mats.pillar} position={[s * 7.4, H / 2, z]}><boxGeometry args={[0.7, H, 0.7]} /></mesh>))}
      {[-1, 1].map((s) => <mesh key={s} material={mats.wash} position={[s * (S - 0.03), 0.09, 0]} rotation-y={-s * Math.PI / 2}><planeGeometry args={[S * 2, 0.05]} /></mesh>)}
    </group>
  );
}
useTexture.preload(['/textures/concrete.webp', '/textures/concrete-normal.webp']);
export default function Showroom() {
  const [concrete, normal] = useTexture(['/textures/concrete.webp', '/textures/concrete-normal.webp']);
  const aero = useConfiguration((s) => s.built.packages.includes('aero'));
  useEffect(() => { concrete.colorSpace = THREE.SRGBColorSpace; }, [concrete]);
  return (
    <>
      <ReflectiveFloor concrete={concrete} normal={normal} rebake={aero} />
      <Strips />
      <Hall concrete={concrete} normal={normal} />
    </>
  );
}
