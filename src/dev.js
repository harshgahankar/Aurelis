// Development hooks used by scripts/render-images.mjs and scripts/check.mjs. Not part of the production bundle.
import gsap from 'gsap';
import { wake } from './utils/wake.js';
import { useConfiguration } from './store/configurationStore.js';
import { useGarage } from './store/garageStore.js';
import { useVehicle } from './store/vehicleStore.js';
import { bridge, capture } from './three/capture.js';
import { reel, rig } from './three/rig.js';
import { poseOf } from './three/poses.js';
import { studio } from './three/StudioEnvironment.jsx';
import * as configuration from './utils/configuration.js';

// Skips the reveal, so tests and renders start with the lights on.
const settle = () => { gsap.killTweensOf(studio); studio.level = 1; studio.dirty = true; };
window.aurelis = { settle, wake, useConfiguration, useGarage, useVehicle, bridge, capture, rig, reel, studio, poseOf, configuration };

/** Line drawing of the car from the real geometry: edges where surface direction or depth jumps. side: 'side' | 'front' | 'rear' | 'top' */
window.aurelis.blueprint = async (side, px = 520) => {
  const T = await import('three'), { gl, scene } = bridge.state(), W = { side: 5.0, top: 5.0, front: 2.3, rear: 2.3 }[side], H = { side: 1.5, top: 2.3, front: 1.5, rear: 1.5 }[side], w = Math.round(W * px), h = Math.round(H * px);
  const cam = new T.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0.1, 20), cz = 0.165, cy = side === 'top' ? 0 : H / 2 - 0.08;
  cam.position.set(...{ side: [8, cy, cz], top: [0, 8, cz], front: [0, cy, 9], rear: [0, cy, -9] }[side]); if (side === 'top') cam.up.set(1, 0, 0); cam.lookAt(...{ side: [0, cy, cz], top: [0, 0, cz], front: [0, cy, 0], rear: [0, cy, 0] }[side]); cam.updateMatrixWorld();
  const mat = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'varying vec3 n; varying float d; void main(){ n = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); d = -p.z; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 n; varying float d; void main(){ gl_FragColor = vec4(normalize(n) * (gl_FrontFacing ? 1.0 : -1.0), d); }' });
  const rt = new T.WebGLRenderTarget(w, h, { type: T.FloatType }), hidden = [], drop = (o) => { if (o.visible) { o.visible = false; hidden.push(o); } };
  scene.traverse((o) => { if (o.userData.notCar || ['flow', 'stitching', 'badge', 'emblem_wheel'].includes(o.name) || (o.isMesh && (o.material.isShaderMaterial || o.material.isMeshBasicMaterial))) drop(o); });
  const bg = scene.background, buf = new Float32Array(w * h * 4); scene.background = null; scene.overrideMaterial = mat;
  gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(rt, 0, 0, w, h, buf); gl.setRenderTarget(null);
  scene.overrideMaterial = null; scene.background = bg; hidden.forEach((o) => { o.visible = true; }); rt.dispose(); mat.dispose();
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'), img = x.createImageData(w, h);
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
    const at = (a, b) => (b * w + a) * 4, p = at(i, j); let e = 0;
    for (const q of [at(i + 1, j), at(i, j + 1)]) { const a = buf[p + 3], b = buf[q + 3]; if (!a !== !b) e = 1; else if (a) { e = Math.max(e, Math.min(1, Math.max(0, Math.abs(a - b) - 0.022 - (2.5 / px) * Math.min(60, Math.sqrt(Math.max(0, 1 - buf[p + 2] ** 2)) / Math.max(0.01, Math.abs(buf[p + 2])))) * 30), Math.min(0.75, Math.max(0, 1 - buf[p] * buf[q] - buf[p + 1] * buf[q + 1] - buf[p + 2] * buf[q + 2] - 0.05) * 2.2)); } }
    const o = ((h - 1 - j) * w + i) * 4; img.data.set([245, 242, 236, e * 255], o);
  }
  x.putImageData(img, 0, 0); return c.toDataURL('image/png');
};
