import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ENVIRONMENTS } from '../data/environments.js';
import { useVehicle } from '../store/vehicleStore.js';
import { addLamps, hall } from './lamps.js';
import { studio } from './StudioEnvironment.jsx';

/** group exists only in the floor's reflection; title is left out of it. */
export const mirrorOnly = { group: null, lit: false, title: null };
const blend = (get) => ENVIRONMENTS.reduce((a, e, i) => a + get(e) * studio.weights[i], 0);

/** Looks up at the car from the floor once and blurs what it sees: red = tight contact, green = broad occlusion. */
function useOcclusion(rebake) {
  const { gl, scene } = useThree();
  const kit = useMemo(() => {
    const rt = () => new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType });
    const cam = new THREE.OrthographicCamera(-4, 4, 4, -4, 0, 1.2);
    cam.position.set(0, 0.001, 0); cam.up.set(0, 0, 1); cam.lookAt(0, 1, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const matrix = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert());
    const height = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float h; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); h = w.y; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying float h; void main(){ float a = clamp(1.0 - h / 1.1, 0.0, 1.0); gl_FragColor = vec4(pow(a, 9.0), a, 0.0, 1.0); }' });
    const blur = new THREE.ShaderMaterial({ uniforms: { map: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D map; uniform vec2 dir; varying vec2 vUv; void main(){ vec2 s = vec2(0.0); float t = 0.0; for (int i = -12; i <= 12; i++) { float k = float(i) / 12.0, w = exp(-4.0 * k * k); s += w * vec2(texture2D(map, vUv + dir * k * 0.011).r, texture2D(map, vUv + dir * k * 0.055).g); t += w; } gl_FragColor = vec4(s / t, 0.0, 1.0); }', depthTest: false });
    return { a: rt(), b: rt(), cam, matrix, height, quad: new FullScreenQuad(blur), blur };
  }, []);
  const state = useMemo(() => ({ due: 0 }), []);
  useEffect(() => { state.due = 3; }, [rebake, state]);
  useFrame(() => {
    if (!state.due || --state.due) return; // wait until the changed parts are in place
    const { a, b, cam, height, quad, blur } = kit, hidden = [], bg = scene.background;
    scene.traverse((o) => { if (o.userData.notCar && o.visible) { o.visible = false; hidden.push(o); } });
    scene.background = null; scene.overrideMaterial = height;
    gl.setRenderTarget(a); gl.setClearColor(0, 1); gl.clear(); gl.render(scene, cam);
    scene.overrideMaterial = null; scene.background = bg; hidden.forEach((o) => { o.visible = true; });
    for (let i = 0; i < 2; i++) for (const [from, to, x, y] of [[a, b, 1, 0], [b, a, 0, 1]]) { blur.uniforms.map.value = from.texture; blur.uniforms.dir.value.set(x, y); gl.setRenderTarget(to); quad.render(gl); }
    gl.setRenderTarget(null);
  }, -1.5);
  return kit;
}

export default function ReflectiveFloor({ concrete, normal, rebake }) {
  const quality = useVehicle((s) => s.quality), mirror = quality !== 'low';
  const occlusion = useOcclusion(rebake);
  const { floor, material, u } = useMemo(() => {
    const size = quality === 'high' ? 1024 : 512;
    const floor = new Reflector(new THREE.PlaneGeometry(2, 2), { textureWidth: size, textureHeight: size, multisample: quality === 'high' ? 4 : 0, clipBias: 0.002 });
    const rt = floor.getRenderTarget(); rt.texture.generateMipmaps = true; rt.texture.minFilter = THREE.LinearMipmapLinearFilter;
    const u = { tRefl: { value: rt.texture }, mRefl: floor.material.uniforms.textureMatrix, tOcc: { value: null }, mOcc: { value: null }, uMirror: { value: 0.3 }, uBlur: { value: 1 }, uShade: { value: 0.9 }, uGrain: { value: 0 }, uFade: { value: 0.4 } };
    const tile = (t) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.anisotropy = 8; c.needsUpdate = true; return c; };
    const material = new THREE.MeshStandardMaterial({ map: tile(concrete), normalMap: tile(normal), transparent: true, envMapIntensity: 0.3 });
    material.defines = { ...material.defines, ...(mirror ? { MIRROR: 1 } : {}) };
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mRefl, mOcc; varying vec4 vRefl; varying vec2 vOcc, vPlane;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvRefl = mRefl * vec4(position, 1.0); vOcc = (mOcc * modelMatrix * vec4(position, 1.0)).xy * 0.5 + 0.5; vPlane = position.xy;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRefl, tOcc; uniform float uMirror, uBlur, uShade, uGrain, uFade; varying vec4 vRefl; varying vec2 vOcc, vPlane;')
        .replace('#include <map_fragment>', '#ifdef USE_MAP\n vec3 slab = texture2D(map, vMapUv).rgb; diffuseColor.rgb *= mix(vec3(1.0), slab * 2.2, uGrain);\n#endif')
        .replace('#include <opaque_fragment>', `
          vec2 occ = texture2D(tOcc, vOcc).rg * step(abs(vOcc.x - 0.5), 0.5) * step(abs(vOcc.y - 0.5), 0.5);
          float shade = 1.0 - uShade * clamp(occ.r * 1.5 + smoothstep(0.02, 0.85, occ.g) * 0.92, 0.0, 1.0);
          outgoingLight *= shade;
          #ifdef MIRROR
            vec2 q = vRefl.xy / vRefl.w + (normal.xy - vNormal.xy) * 0.03;
            vec3 refl = vec3(0.0); float sum = 0.0;
            for (int i = -4; i <= 4; i++) { float k = float(i) / 4.0, w = 1.0 - 0.75 * abs(k); // smeared more down the frame than across it, like a polished floor
              refl += w * (textureLod(tRefl, q + vec2(0.0025, 0.017) * k * uBlur, 2.2 * uBlur).rgb + textureLod(tRefl, q + vec2(-0.0045, 0.008) * k * uBlur, 1.8 * uBlur).rgb) * 0.5; sum += w; }
            float graze = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 4.0);
            outgoingLight += min(refl / sum, vec3(6.0)) * mix(uMirror, min(1.0, uMirror * 2.6), graze) * mix(1.0, shade, 0.55);
          #endif
          diffuseColor.a *= 1.0 - smoothstep(uFade, 1.0, length(vPlane));
          #include <opaque_fragment>`);
    };
    addLamps(material, hall);
    floor.material.dispose(); floor.material = material;
    const mirrorPass = floor.onBeforeRender;
    floor.onBeforeRender = (...args) => { const { group: g, title: t } = mirrorOnly, shown = t?.visible; if (g) g.visible = mirrorOnly.lit; if (t) t.visible = false; mirrorPass.apply(floor, args); if (g) g.visible = false; if (t) t.visible = shown; };
    if (!mirror) floor.onBeforeRender = () => {};
    floor.rotation.x = -Math.PI / 2; floor.renderOrder = -5; floor.receiveShadow = true; floor.userData.notCar = true;
    return { floor, material, u };
  }, [concrete, normal, quality]);
  useEffect(() => () => { floor.dispose(); material.dispose(); }, [floor, material]);
  const colors = useMemo(() => ENVIRONMENTS.map((e) => new THREE.Color(e.floor.color)), []);
  useFrame(() => {
    u.tOcc.value = occlusion.a.texture; u.mOcc.value = occlusion.matrix;
    const c = material.color.setRGB(0, 0, 0); colors.forEach((q, i) => { c.r += q.r * studio.weights[i]; c.g += q.g * studio.weights[i]; c.b += q.b * studio.weights[i]; });
    const grain = blend((e) => e.floor.grain); u.uGrain.value = grain; material.normalScale.setScalar(grain * 0.5);
    material.roughness = blend((e) => e.floor.roughness);
    u.uMirror.value = blend((e) => e.floor.mirror); u.uBlur.value = blend((e) => e.floor.blur); u.uShade.value = blend((e) => e.shade);
    u.uFade.value = blend((e) => e.floor.fade); const r = blend((e) => e.floor.radius); floor.scale.set(r, r, 1);
    material.map.repeat.setScalar(r * 0.4); material.normalMap.repeat.copy(material.map.repeat);
  }, -1.2);
  return <primitive object={floor} dispose={null} />;
}
