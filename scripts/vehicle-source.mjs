// Reads the CC-BY source model, reproportions it to AURELIS GT dimensions and
// sorts every mesh into the material groups used by src/three/materialMap.js.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import * as THREE from 'three';

// 4.36 x 2.24 x 1.15 m source -> 4.85 x 1.98 x 1.29 m, wheelbase midpoint on the origin.
export const SCALE = { x: 0.884, y: 1.12, z: 1.112, dz: -0.1 };
export const HUBS = { FL: [0.98, 1.485], FR: [-0.98, 1.485], RL: [0.98, -1.31], RR: [-0.98, -1.31] };

const BY_MATERIAL = {
  'Paint 1 Carmine': 'paint', 'Paint 2 Carmine': 'accent', Glass: 'glass', 'Interior 1': 'cabin_leather',
  'Interior 2': 'leather_center', 'Interior 3 Carmine': 'leather', 'Panel Sides': 'cabin_dark', Floormat: 'carpet',
  Hardware: 'metal', Dashboard: 'cluster', License: 'plate', Mechanical: 'mechanical', Mirror: 'mirror',
  Signallight: 'signal', Brakelight: 'taillight', Headlight: 'headlight', '': 'cabin_dark',
};
const groupFor = (node, mat) => {
  if (/MirrorColor1/.test(node)) return 'paint_mirror';
  if (/BodyRoofPanel|HoodTopgrill/.test(node)) return 'roof';
  if (/^BodyWind.*Gasket|WindowGasket|Wipers|Taillights?Panels|HoodUnder|DoorRHandle01|DoorLHandle01/.test(node)) return 'black';
  if (/SeatsFrame/.test(node)) return 'seat_shell';
  if (/SteeringEmblem/.test(node)) return 'emblem_wheel';
  return BY_MATERIAL[mat] ?? 'cabin_dark';
};

export async function loadSource(file) {
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(file);
  const groups = {};
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    let isWheel = false;
    for (let p = node; p; p = p.getParentNode()) if (/^Wheel/.test(p.getName())) isWheel = true;
    if (isWheel || /^(Engine|Axles)/.test(node.getName())) continue; // wheels, tyres and brakes are modelled at runtime
    const m = new THREE.Matrix4().fromArray(node.getWorldMatrix());
    const sx = /^InteriorSteering/.test(node.getName()) ? 1.1 : SCALE.x; // keep the wheel round
    m.premultiply(new THREE.Matrix4().makeScale(sx, SCALE.y, SCALE.z)).premultiply(new THREE.Matrix4().makeTranslation(0, 0, SCALE.dz));
    for (const prim of mesh.listPrimitives()) {
      const g = new THREE.BufferGeometry();
      const set = (name, sem, n) => { const a = prim.getAttribute(sem); if (a) g.setAttribute(name, new THREE.BufferAttribute(Float32Array.from(a.getArray()), n)); };
      set('position', 'POSITION', 3); set('normal', 'NORMAL', 3); set('uv', 'TEXCOORD_0', 2); set('uv1', 'TEXCOORD_1', 2);
      g.setIndex([...prim.getIndices().getArray()]);
      g.applyMatrix4(m);
      g.userData = { node: node.getName() };
      (groups[groupFor(node.getName(), prim.getMaterial()?.getName() ?? '')] ??= []).push(g);
    }
  }
  return { doc, groups };
}
