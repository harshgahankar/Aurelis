import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { ENVIRONMENTS } from '../data/environments.js';
import { environmentOf, useVehicle } from '../store/vehicleStore.js';
import { awake, wake } from '../utils/wake.js';

/** level fades every lamp in the studio: 0 before the reveal, 1 in normal use. */
export const studio = { level: 0, sweep: null, dirty: true, weights: ENVIRONMENTS.map((_, i) => (i === 0 ? 1 : 0)) };

// The car is lit by a hidden "light stage": soft boxes and a sky rendered to a cube map.
// Blending their brightness, rather than swapping maps, is what lets reflections glide between environments.
const SKY_UV = 'vec2 skyUv(vec3 d) { return vec2(fract(atan(d.z, d.x) * 0.1591549 + 1.049), asin(clamp(d.y, -1.0, 1.0)) * 0.3183099 + 0.5); }';
function buildStage() {
  const scene = new THREE.Scene(), plane = new THREE.PlaneGeometry(1, 1);
  const sets = ENVIRONMENTS.map((e) => ({
    dome: new THREE.Color(e.dome),
    lamps: e.lamps.map(([x, y, z, w, h, i, c]) => {
      const mesh = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
      mesh.position.set(x, y, z); mesh.scale.set(w, h, 1);
      if (y > 3.9) mesh.rotation.x = Math.PI / 2; else mesh.lookAt(0, y, 0);
      scene.add(mesh);
      return { mesh, color: new THREE.Color(c).multiplyScalar(i), base: mesh.position.clone() };
    }),
  }));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide }));
  const sun = new THREE.Mesh(new THREE.SphereGeometry(39, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, uniforms: { map: { value: null }, gain: { value: 0 } }, vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform sampler2D map; uniform float gain; varying vec3 vDir; ${SKY_UV} void main(){ gl_FragColor = vec4(min(texture2D(map, skyUv(normalize(vDir))).rgb, vec3(14.0)) * vec3(1.0, 0.86, 0.72) * gain, 1.0); }` }));
  sun.visible = false;
  scene.add(dome, sun);
  const target = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: false });
  const camera = new THREE.CubeCamera(0.1, 60, target); camera.position.set(0, 0.75, 0);
  return { scene, sets, dome, sun, target, camera };
}
const SKY = {
  vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
  fragmentShader: `${SKY_UV} uniform vec3 zenith, horizon, ground; uniform sampler2D map; uniform float hdr, gain; varying vec3 vDir;
  void main(){ vec3 d = normalize(vDir); float y = d.y;
    vec3 c = y > 0.0 ? mix(horizon, zenith, pow(smoothstep(0.0, 0.75, y), 0.6)) : mix(horizon, ground, smoothstep(0.0, 0.18, -y));
    if (hdr > 0.001) { vec3 h = textureLod(map, skyUv(d), 0.0).rgb; c = mix(c, h * vec3(0.62, 0.5, 0.42) / (1.0 + h * vec3(0.5, 0.62, 0.78)), hdr); } // rolls the sun off instead of clipping it to white
    gl_FragColor = vec4(c * gain, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
};

export default function StudioEnvironment() {
  const { gl, scene } = useThree();
  const id = useVehicle(environmentOf), quality = useVehicle((s) => s.quality);
  const stage = useMemo(buildStage, []);
  const key = useRef(), first = useRef(true);
  const sky = useMemo(() => new THREE.ShaderMaterial({ ...SKY, side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, ground: { value: new THREE.Color() }, map: { value: null }, hdr: { value: 0 }, gain: { value: 1 } } }), []);
  const looks = useMemo(() => ENVIRONMENTS.map((e) => ({ sky: e.sky.map((c) => new THREE.Color(c)), key: new THREE.Color(e.key.color) })), []);

  useEffect(() => { scene.environment = stage.target.texture; studio.dirty = true; wake(); return () => { scene.environment = null; stage.target.dispose(); }; }, [scene, stage]);
  useEffect(() => { // the sunset sky is 4 MB, so it is fetched the first time it is wanted
    if (id !== 'sunset' || sky.uniforms.map.value) { wake(2200); return; }
    let live = true;
    new HDRLoader(new THREE.LoadingManager()).loadAsync('/environments/sunset.hdr').then((t) => {
      if (!live) return t.dispose();
      t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping;
      sky.uniforms.map.value = t; stage.sun.material.uniforms.map.value = t; studio.dirty = true; wake(2200);
    }).catch(() => { /* the painted sky stays in place when the file cannot be read */ });
    wake(2200);
    return () => { live = false; };
  }, [id]);

  useFrame((_, dt) => {
    const w = studio.weights, k = first.current ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 3.6);
    let moving = studio.dirty || studio.sweep !== null;
    ENVIRONMENTS.forEach((e, i) => { const goal = e.id === id ? 1 : 0; if (Math.abs(w[i] - goal) > 0.001) { w[i] = Math.abs(w[i] - goal) < 0.004 ? goal : THREE.MathUtils.lerp(w[i], goal, k); moving = true; } });
    first.current = false;
    if (!moving) return;
    const mix = (get) => ENVIRONMENTS.reduce((a, e, i) => a + get(e) * w[i], 0), L = studio.level;
    const u = sky.uniforms, hdr = u.map.value ? w[2] : 0;
    ['zenith', 'horizon', 'ground'].forEach((n, j) => { u[n].value.setRGB(0, 0, 0); looks.forEach((l, i) => { u[n].value.r += l.sky[j].r * w[i]; u[n].value.g += l.sky[j].g * w[i]; u[n].value.b += l.sky[j].b * w[i]; }); });
    u.hdr.value = hdr; u.gain.value = L;
    stage.dome.material.color.setRGB(0, 0, 0);
    stage.sets.forEach((s, i) => {
      stage.dome.material.color.r += s.dome.r * w[i] * L; stage.dome.material.color.g += s.dome.g * w[i] * L; stage.dome.material.color.b += s.dome.b * w[i] * L;
      s.lamps.forEach((l, j) => {
        const v = w[i] * THREE.MathUtils.clamp(L * (1 + s.lamps.length * 0.45) - j * 0.45, 0, 1); // lamps come up one after another
        l.mesh.visible = w[i] > 0.002; l.mesh.material.color.copy(l.color).multiplyScalar(v);
        l.mesh.position.z = l.base.z + (studio.sweep !== null && l.base.y > 3.9 ? studio.sweep : 0);
      });
    });
    if (w[2] > 0 && !u.map.value) stage.dome.material.color.r += 0.5 * w[2] * L, stage.dome.material.color.g += 0.32 * w[2] * L, stage.dome.material.color.b += 0.26 * w[2] * L;
    stage.sun.visible = hdr > 0.002; stage.sun.material.uniforms.gain.value = hdr * L * 0.8;
    const s = key.current; s.intensity = mix((e) => e.key.intensity) * L; s.shadow.intensity = mix((e) => e.sun); s.color.setRGB(0, 0, 0); s.position.set(0, 0, 0);
    looks.forEach((l, i) => { s.color.r += l.key.r * w[i]; s.color.g += l.key.g * w[i]; s.color.b += l.key.b * w[i]; const p = ENVIRONMENTS[i].key.position; s.position.x += p[0] * w[i]; s.position.y += p[1] * w[i]; s.position.z += p[2] * w[i]; });
    gl.toneMappingExposure = mix((e) => e.exposure);
    stage.camera.update(gl, stage.scene);
    stage.target.texture.needsPMREMUpdate = true;
    gl.shadowMap.needsUpdate = true;
    studio.dirty = false;
    if (!awake()) wake(120);
  }, -2);

  return (
    <>
      <mesh material={sky} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[30, 48, 24]} /></mesh>
      <directionalLight ref={key} castShadow={quality !== 'low'} shadow-mapSize={quality === 'high' ? [2048, 2048] : [1024, 1024]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-radius={6}>
        <orthographicCamera attach="shadow-camera" args={[-3.4, 3.4, 3.4, -3.4, 0.5, 18]} />
      </directionalLight>
    </>
  );
}
