import { advance } from '@react-three/fiber';
import { useVehicle } from '../store/vehicleStore.js';
import { reel, rig } from './rig.js';
import { poseOf } from './poses.js';

/** Set by Stage once the canvas exists: { state, composer }. */
export const bridge = { state: null, composer: null };

/** Renders the current car once at an exact size and returns a data URL. view: a preset id, or null for the live camera. */
export function capture({ view = 'frontQuarter', width = 1920, height = 1080, type = 'image/jpeg', quality = 0.92 } = {}) {
  const state = bridge.state?.();
  if (!state || !useVehicle.getState().ready) throw new Error('The 3D car is still loading.');
  const { gl, camera, size, viewport } = state, aspect = width / height;
  const limit = Math.min(1, gl.capabilities.maxTextureSize / Math.max(width, height)); width = Math.round(width * limit); height = Math.round(height * limit);
  const live = { pos: camera.position.clone(), at: camera.getWorldDirection(camera.position.clone()).add(camera.position), fov: camera.fov, sx: 0, sy: 0 };
  const showing = useVehicle.getState().showcase.on ? rig.shot : null;
  const resize = (w, h, dpr) => { gl.setPixelRatio(dpr); gl.setSize(w, h, false); bridge.composer?.setSize(w, h, false); };
  try {
    rig.override = { ...(view ? poseOf(view, { aspect }) : showing ?? live), aspect };
    resize(width, height, 1);
    advance(performance.now(), true, state);
    return gl.domElement.toDataURL(type, quality);
  } finally {
    rig.override = null; reel.veil = 0;
    resize(size.width, size.height, viewport.dpr);
    advance(performance.now(), true, state);
  }
}
