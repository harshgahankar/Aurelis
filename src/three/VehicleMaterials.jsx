import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { optionOf } from '../utils/configuration.js';
import { reducedMotion } from '../utils/motion.js';
import { wake } from '../utils/wake.js';
import { addLamps, cabin } from './lamps.js';
import * as screens from './screens.js';

const T = (n) => `/textures/${n}.webp`;
const TEXTURES = { ao: T('cabin-ao'), tread: T('tread-normal'), leather: T('leather-normal'), walnut: T('walnut'), carbon: T('carbon'), carbonN: T('carbon-normal'), flake: T('flake-normal'), brushed: T('brushed'), channel: T('channel-normal'), perforated: T('perforated-normal') };
useTexture.preload(Object.values(TEXTURES));

const { MeshPhysicalMaterial: Physical, MeshStandardMaterial: Standard, Color, Vector2 } = THREE;
const DARK = '#0b0b0b';

/** Paint changes sweep from nose to tail instead of cutting. */
const addSweep = (material) => {
  const u = { uFrom: { value: new Color() }, uTo: { value: new Color() }, uEdge: { value: 9 } };
  material.userData.sweep = u;
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vSweep;').replace('#include <project_vertex>', '#include <project_vertex>\nvSweep = -(modelMatrix * vec4(transformed, 1.0)).z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSweep; uniform vec3 uFrom; uniform vec3 uTo; uniform float uEdge;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(uTo, uFrom, smoothstep(uEdge - 1.1, uEdge, vSweep));');
  };
};
/** Keeps reflections at full strength on see-through glass. */
const addGlassAlpha = (material) => {
  material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = clamp(max(diffuseColor.a, dot(outgoingLight, vec3(0.3, 0.5, 0.2)) * 1.4), 0.0, 1.0);'); };
};

function createMaterials(tex) {
  const tile = (t, x, y = x, srgb = false) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.flipY = false; c.anisotropy = 8; if (srgb) c.colorSpace = THREE.SRGBColorSpace; c.needsUpdate = true; return c; };
  const ao = tile(tex.ao, 1); ao.channel = 1;
  const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
  const grain = tile(tex.leather, 9), grainFine = tile(tex.leather, 7);
  const maps = { carbon: tile(tex.carbon, 21, 21, true), carbonN: tile(tex.carbonN, 21), walnut: tile(tex.walnut, 3.2, 3.2, true), brushed: tile(tex.brushed, 3, 3, true), white, channel: tile(tex.channel, 1, 11), perforated: tile(tex.perforated, 26), tread: tile(tex.tread, 1, 46) };
  const m = {
    paint: new Physical({ metalness: 0.8, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.03, normalMap: tile(tex.flake, 22), normalScale: new Vector2(0.2, 0.2), side: THREE.DoubleSide }),
    accent: new Physical({ color: '#0d0d0e', metalness: 0.3, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3, map: white, side: THREE.DoubleSide }),
    roof: new Physical({ color: '#060607', metalness: 0, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02, side: THREE.DoubleSide }),
    carbon: new Physical({ map: maps.carbon, normalMap: maps.carbonN, normalScale: new Vector2(0.35, 0.35), metalness: 0.35, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide }),
    brightwork: new Standard({ color: '#b9ad96', metalness: 1, roughness: 0.2, side: THREE.DoubleSide }),
    grille: new Standard({ color: '#3b3a38', metalness: 1, roughness: 0.32, side: THREE.DoubleSide }),
    exhaust: new Standard({ color: '#8d8984', metalness: 1, roughness: 0.22, side: THREE.DoubleSide }),
    sport: new Standard({ roughness: 0.35, side: THREE.DoubleSide }),
    badge: new Standard({ color: '#e3d3ae', metalness: 1, roughness: 0.22, alphaMap: null, map: screens.badgeTexture(), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }),
    badgeRear: new Standard({ color: '#e3d3ae', metalness: 1, roughness: 0.25, map: screens.letteringTexture(), transparent: true, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }),
    black: new Standard({ color: '#080808', metalness: 0, roughness: 0.5, side: THREE.DoubleSide }),
    mechanical: new Standard({ color: '#070707', metalness: 0.4, roughness: 0.8 }),
    plate: new Standard({ map: screens.plateTexture(), roughness: 0.5 }),
    mirror: new Standard({ color: '#cfd4d8', metalness: 1, roughness: 0.03 }),
    glass: new Physical({ color: '#07090b', metalness: 0, roughness: 0.02, transparent: true, opacity: 0.42, clearcoat: 1, clearcoatRoughness: 0, depthWrite: false, side: THREE.DoubleSide }),
    headlight: new Physical({ color: '#050505', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, emissive: '#eaf2ff', emissiveMap: screens.headlampTexture(), emissiveIntensity: 5 }),
    signal: new Physical({ color: '#1a0d02', roughness: 0.15, clearcoat: 1, emissive: '#ff8a1c', emissiveIntensity: 0.12 }),
    taillight: new Physical({ color: '#240406', roughness: 0.18, clearcoat: 1, emissive: '#ff0309', emissiveIntensity: 4, side: THREE.DoubleSide }),
    leather: new Physical({ roughness: 0.52, normalMap: grain, normalScale: new Vector2(0.55, 0.55), aoMap: ao, side: THREE.DoubleSide, sheen: 0.25, sheenRoughness: 0.6 }),
    leatherCenter: new Physical({ roughness: 0.56, normalMap: maps.perforated, normalScale: new Vector2(0.6, 0.6), aoMap: ao, sheen: 0.25, sheenRoughness: 0.6 }),
    leatherPlain: new Physical({ roughness: 0.52, normalMap: grainFine, normalScale: new Vector2(0.5, 0.5), side: THREE.DoubleSide, sheen: 0.25, sheenRoughness: 0.6 }),
    cabinLeather: new Standard({ color: '#121212', roughness: 0.62, normalMap: grain, normalScale: new Vector2(0.4, 0.4), aoMap: ao }),
    cabinPad: new Standard({ color: '#121212', roughness: 0.6, normalMap: grainFine, normalScale: new Vector2(0.45, 0.45), side: THREE.DoubleSide }),
    cabinDark: new Standard({ color: '#0c0c0c', roughness: 0.85, aoMap: ao, side: THREE.DoubleSide }),
    carpet: new Standard({ color: '#0a0a0a', roughness: 1, aoMap: ao }),
    seatShell: new Physical({ color: '#101010', roughness: 0.55, metalness: 0.1, map: white, clearcoat: 0.002, aoMap: ao }),
    stitching: new Standard({ roughness: 0.7, side: THREE.DoubleSide }),
    harness: new Standard({ color: '#151515', roughness: 0.9, side: THREE.DoubleSide }),
    metal: new Standard({ color: '#a9a49b', metalness: 1, roughness: 0.32, side: THREE.DoubleSide }),
    controls: new Standard({ color: '#2b2a29', metalness: 1, roughness: 0.28, side: THREE.DoubleSide }),
    trim: new Physical({ metalness: 1, roughness: 0.35, map: maps.brushed, clearcoat: 0.002, clearcoatRoughness: 0.05, side: THREE.DoubleSide }),
    cluster: new Standard({ color: '#000', roughness: 0.25, emissive: '#fff', emissiveMap: screens.clusterTexture(), emissiveIntensity: 1.1 }),
    screenLeft: new Standard({ color: '#000', roughness: 0.12, emissive: '#fff', emissiveMap: screens.consoleTexture('climate'), emissiveIntensity: 0.8, side: THREE.DoubleSide }),
    screenRight: new Standard({ color: '#000', roughness: 0.12, emissive: '#fff', emissiveMap: screens.consoleTexture('map'), emissiveIntensity: 0.8, side: THREE.DoubleSide }),
    ambient: new Standard({ color: '#000', emissive: '#ffc98a', emissiveIntensity: 2.4, side: THREE.DoubleSide }),
    // wheels
    rim: new Physical({ metalness: 1, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.1, side: THREE.DoubleSide }),
    rimCarbon: new Physical({ map: tile(tex.carbon, 26, 26, true), normalMap: tile(tex.carbonN, 26), normalScale: new Vector2(0.3, 0.3), metalness: 0.4, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide }),
    bolt: new Standard({ color: '#8a8883', metalness: 1, roughness: 0.3 }),
    cap: new Standard({ map: screens.capTexture(), metalness: 0.4, roughness: 0.3 }),
    tyre: new Standard({ color: '#0b0b0b', roughness: 1, envMapIntensity: 0.6, side: THREE.DoubleSide }),
    tread: new Standard({ color: '#0a0a0a', roughness: 0.92, normalMap: maps.tread, side: THREE.DoubleSide }),
    tyreLettering: new Standard({ side: THREE.DoubleSide, map: screens.tyreTexture(), transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }),
    disc: new Standard({ color: '#8f8f90', metalness: 1, roughness: 0.38 }),
    caliper: new Physical({ metalness: 0.1, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05 }),
    caliperText: new Standard({ map: screens.caliperTexture('#f3efe6'), transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }),
  };
  m.flow = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uShow: { value: 0 } },
    vertexShader: 'varying float vU; varying float vZ; void main(){ vU = uv.x; vZ = position.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uTime, uShow; varying float vU, vZ; void main(){ float d = fract(vU * 1.15 - uTime * 0.24 + abs(vZ) * 0.35); float a = 0.16 + pow(d, 5.0) * 1.6; a *= smoothstep(0.0, 0.06, vU) * smoothstep(1.0, 0.9, vU) * smoothstep(vU - 0.12, vU, uShow * 1.12); gl_FragColor = vec4(vec3(0.95, 0.78, 0.5) * a * uShow * 1.5, 1.0); }',
  });
  addSweep(m.paint); addGlassAlpha(m.glass);
  for (const k of ['leather', 'leatherCenter', 'leatherPlain', 'cabinLeather', 'cabinPad', 'cabinDark', 'carpet', 'seatShell', 'stitching', 'harness', 'metal', 'controls', 'trim']) addLamps(m[k], cabin);
  for (const [k, v] of Object.entries(m)) v.name = k;
  m.maps = maps;
  return m;
}
let cache; // one car, one set of materials for the life of the page

export function useVehicleMaterials(built, { paintPreview, headlights, night }) {
  const tex = useTexture(TEXTURES);
  const m = useMemo(() => (cache ??= createMaterials(tex)), [tex]);
  const anim = useMemo(() => ({ goals: new Map(), sweep: 1, first: true }), []);

  useEffect(() => {
    const o = (k) => optionOf(k, built[k]);
    const has = (p) => built.packages.includes(p);
    const [black, sport] = [has('black'), has('performance')];
    // clearcoat never reaches 0: crossing it would recompile the shader mid-transition
    const goal = (mat, props) => { const g = {}; for (const [k, v] of Object.entries(props)) g[k] = typeof v === 'string' ? new Color(v) : k === 'clearcoat' ? Math.max(0.002, v) : v; anim.goals.set(mat, g); };

    const paint = new Color((paintPreview ? optionOf('paint', paintPreview) : o('paint')).hex);
    const u = m.paint.userData.sweep, f = o('finish');
    if (!u.uTo.value.equals(paint)) {
      u.uFrom.value.lerpColors(u.uFrom.value, u.uTo.value, anim.first ? 1 : THREE.MathUtils.clamp(anim.sweep, 0, 1));
      u.uTo.value.copy(paint); anim.sweep = anim.first || reducedMotion() ? 1 : 0;
    }
    goal(m.paint, { metalness: f.metalness, roughness: f.roughness, clearcoat: f.clearcoat, clearcoatRoughness: f.clearcoatRoughness, normalScale: f.flake });

    const w = o('wheelFinish'), t = o('trim'), leather = o('leather'), stitch = o('stitching'), light = o('ambient'), caliper = o('caliper');
    goal(m.rim, { color: w.hex, metalness: w.metalness, roughness: w.roughness });
    goal(m.caliper, { color: caliper.hex });
    goal(m.sport, { color: caliper.hex });
    goal(m.disc, sport ? { color: '#4b4a4a', roughness: 0.62, metalness: 0.55 } : { color: '#8f8f90', roughness: 0.38, metalness: 1 });
    goal(m.brightwork, black ? { color: '#0a0a0a', roughness: 0.12, metalness: 0.2 } : { color: '#b9ad96', roughness: 0.2, metalness: 1 });
    for (const k of ['badge', 'badgeRear']) goal(m[k], black ? { color: '#26241f', roughness: 0.3 } : { color: '#e3d3ae', roughness: 0.22 });
    goal(m.grille, { color: black ? '#0b0b0b' : '#3b3a38' });
    goal(m.exhaust, { color: black ? '#141414' : sport ? '#5b5f6e' : '#8d8984' });
    goal(m.glass, { opacity: black ? 0.62 : 0.42 });

    const matching = leather.hex, thread = stitch.hex ?? `#${new Color(matching).lerp(new Color('#ffffff'), 0.16).getHexString()}`;
    for (const k of ['leather', 'leatherCenter', 'leatherPlain']) goal(m[k], { color: matching });
    m.leather.sheenColor = m.leatherCenter.sheenColor = m.leatherPlain.sheenColor = new Color(matching).multiplyScalar(0.6);
    goal(m.stitching, { color: thread });
    // the luxury package carries a darker shade of the seat leather across the dash and doors
    const cabin = has('luxury') ? `#${new Color(matching).multiplyScalar(0.42).getHexString()}` : '#121212';
    for (const k of ['cabinLeather', 'cabinPad']) goal(m[k], { color: cabin });
    goal(m.ambient, { emissive: light.hex, emissiveIntensity: (has('luxury') ? 4.2 : 2.4) * (night ? 1 : 0.55) });

    const map = t.map === 'carbon' ? m.maps.carbon : m.maps[t.map] ?? m.maps.white, normal = t.map === 'carbon' ? m.maps.carbonN : null;
    if (m.trim.map !== map) { m.trim.map = map; if (m.trim.normalMap !== normal) { m.trim.normalMap = normal; m.trim.needsUpdate = true; } }
    goal(m.trim, { color: t.hex, metalness: t.metalness, roughness: t.roughness, clearcoat: t.clearcoat });

    const seatCarbon = built.seats === 'performance', bodyCarbon = has('aero') || sport;
    m.leatherCenter.normalMap = built.seats === 'comfort' ? m.maps.perforated : m.maps.channel;
    m.leatherCenter.normalScale.setScalar(built.seats === 'comfort' ? 0.6 : 1);
    m.seatShell.map = seatCarbon ? m.maps.carbon : m.maps.white;
    goal(m.seatShell, seatCarbon ? { color: '#ffffff', clearcoat: 1, roughness: 0.4 } : { color: '#101010', clearcoat: 0, roughness: 0.6 });
    m.accent.map = bodyCarbon ? m.maps.carbon : m.maps.white;
    goal(m.accent, bodyCarbon ? { color: '#dddddd', clearcoat: 1, roughness: 0.4 } : { color: black ? '#050505' : DARK, clearcoat: black ? 1 : 0.4, roughness: 0.42 });

    goal(m.headlight, { emissiveIntensity: headlights ? 11 : 0.12 });
    goal(m.taillight, { emissiveIntensity: headlights ? 2.3 : 0.25 });
    if (anim.first) { step(1e3); anim.first = false; }
    wake();
  }, [m, built, paintPreview, headlights, night]);

  const step = (dt) => {
    const k = 1 - Math.exp(-dt * 7.5);
    for (const [mat, props] of anim.goals) {
      let done = true;
      for (const [key, v] of Object.entries(props)) {
        const cur = mat[key];
        if (v.isColor) { cur.lerp(v, k); done &&= Math.abs(cur.r - v.r) + Math.abs(cur.g - v.g) + Math.abs(cur.b - v.b) < 0.002; }
        else if (cur.isVector2) { cur.setScalar(THREE.MathUtils.lerp(cur.x, v, k)); done &&= Math.abs(cur.x - v) < 0.002; }
        else { mat[key] = THREE.MathUtils.lerp(cur, v, k); done &&= Math.abs(mat[key] - v) < 0.002; }
      }
      if (!done) continue;
      for (const [key, v] of Object.entries(props)) { if (v.isColor) mat[key].copy(v); else if (mat[key].isVector2) mat[key].setScalar(v); else mat[key] = v; } // land exactly on the chosen values
      anim.goals.delete(mat);
    }
    const u = m.paint.userData.sweep;
    anim.sweep = Math.min(1, anim.sweep + dt / 0.7);
    const e = anim.sweep < 0.5 ? 2 * anim.sweep ** 2 : 1 - (2 - 2 * anim.sweep) ** 2 / 2;
    u.uEdge.value = -2.6 + e * 6.1;
  };
  useFrame((_, dt) => { if (anim.goals.size || anim.sweep < 1) { step(Math.min(dt, 0.05)); wake(120); } });
  return m;
}
