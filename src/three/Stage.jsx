import { Component, Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import gsap from 'gsap';
import { environmentOf, useVehicle } from '../store/vehicleStore.js';
import { reducedMotion } from '../utils/motion.js';
import { awake, wake } from '../utils/wake.js';
import { bridge } from './capture.js';
import CameraController from './CameraController.jsx';
import HeroTitle from './HeroTitle.jsx';
import InteriorScene from './InteriorScene.jsx';
import ShowcaseController from './ShowcaseController.jsx';
import Showroom from './Showroom.jsx';
import StudioEnvironment, { studio } from './StudioEnvironment.jsx';
import Vehicle from './Vehicle.jsx';
import VehicleHotspots from './VehicleHotspots.jsx';

const TIERS = { high: { dpr: 1.75, samples: 4 }, medium: { dpr: 1.25, samples: 2 }, low: { dpr: 1.5, samples: 0 } };

const FILES = 13; // model and textures; the manager only learns about them one by one
THREE.DefaultLoadingManager.onProgress = (_, loaded, total) => queueMicrotask(() => useVehicle.setState((s) => ({ progress: Math.max(s.progress, 0.05 + 0.8 * (loaded / Math.max(total, FILES))) }))); // cached files report while React is still rendering

/** Keeps frames coming while something moves, and steps quality down if the device cannot keep up. */
function Pace({ dpr, setDpr }) {
  const run = useRef({ n: 0, sum: 0 }).current, { invalidate, gl } = useThree();
  useFrame((_, dt) => {
    if (awake()) invalidate();
    if (dt > 0.2) { run.n = run.sum = 0; return; } // resuming from rest, not a slow frame
    run.n++; run.sum += dt;
    if (run.n < 50) return;
    const fps = run.n / run.sum; run.n = run.sum = 0;
    if (fps >= 27 || !useVehicle.getState().revealed) return;
    if (dpr > 0.85) setDpr(Math.max(0.8, dpr * 0.82)); else if (useVehicle.getState().quality === 'high') useVehicle.setState({ quality: 'medium' });
  });
  useEffect(() => { gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true; return useVehicle.subscribe(() => { gl.shadowMap.needsUpdate = true; wake(); }); }, [gl]);
  return null;
}
/** Compiles every shader in parallel before the first frame, so the loader keeps moving and nothing stutters later. */
function Ready({ onCompiled }) {
  const get = useThree((s) => s.get), n = useRef(0);
  useEffect(() => {
    let live = true;
    (async () => {
      const { gl, scene, camera } = get(), target = useVehicle.getState().quality === 'low' ? null : new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
      gl.setRenderTarget(target); // programs depend on the kind of buffer they draw to
      const compiled = gl.compileAsync(scene, camera); gl.setRenderTarget(null);
      await Promise.race([compiled, new Promise((r) => setTimeout(r, 20000))]);
      target?.dispose();
      if (live) { bridge.state = get; onCompiled(); wake(4000); }
    })();
    return () => { live = false; bridge.state = null; };
  }, [get]);
  useFrame(() => { if (bridge.state && ++n.current === 4) useVehicle.setState({ ready: true }); });
  return null;
}
class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.warn('The 3D showroom could not start:', error); useVehicle.setState({ failed: true, ready: true, revealed: true }); }
  render() { return this.state.failed ? null : this.props.children; }
}
const supported = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

export default function Stage() {
  const quality = useVehicle((s) => s.quality), hidden = useVehicle((s) => s.mode === 'hidden'), failed = useVehicle((s) => s.failed), covered = useVehicle((s) => s.inset.right), portrait = useVehicle((s) => s.showcase.on && s.showcase.portrait);
  const bright = useVehicle((s) => environmentOf(s) === 'white');
  const [life, setLife] = useState(0), [compiled, setCompiled] = useState(false), [asleep, setAsleep] = useState(false), [ok] = useState(supported);
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, TIERS[quality].dpr));
  useEffect(() => { if (!ok) useVehicle.setState({ failed: true, ready: true, revealed: true }); }, [ok]);
  useEffect(() => { const f = () => setAsleep(document.hidden); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  useEffect(() => { if (!hidden && !asleep) wake(2000); }, [hidden, asleep]);
  const revealed = useVehicle((s) => s.revealed);
  useEffect(() => { // the studio lights come up one after another
    if (!revealed) return;
    const light = () => { studio.dirty = true; wake(); };
    if (reducedMotion()) { studio.level = 1; light(); return; }
    const tween = gsap.to(studio, { level: 1, duration: 2.6, ease: 'power2.inOut', onUpdate: light });
    return () => tween.kill();
  }, [revealed]);
  const onCreated = ({ gl }) => {
    gl.shadowMap.type = THREE.PCFShadowMap;
    gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); useVehicle.setState({ ready: false }); setCompiled(false); setTimeout(() => setLife((n) => n + 1), 400); }, { once: true }); // rebuild the whole scene on a fresh context
  };
  const tier = TIERS[quality];
  return (
    <div className="stage" data-portrait={portrait || undefined} data-hidden={hidden || undefined} aria-hidden={hidden || undefined}>
      {ok && !failed ? (
        <Guard key={life}>
          <Canvas frameloop={!compiled || hidden || asleep ? 'never' : 'demand'} dpr={dpr} shadows camera={{ fov: 30, position: [4, 1.2, 6], near: 0.05, far: 80 }} gl={{ antialias: quality === 'low', powerPreference: 'high-performance', alpha: false, stencil: false }} onCreated={onCreated} role="img" aria-label="Interactive 3D view of the AURELIS GT">
            <color attach="background" args={['#030303']} />
            <ShowcaseController />
            <StudioEnvironment />
            <CameraController />
            <Pace dpr={dpr} setDpr={setDpr} />
            <Suspense fallback={null}>
              <Vehicle />
              <InteriorScene />
              <Showroom />
              <HeroTitle />
              <VehicleHotspots />
              <Ready onCompiled={() => setCompiled(true)} />
            </Suspense>
            {quality !== 'low' && (
              <EffectComposer ref={(c) => { bridge.composer = c; }} multisampling={tier.samples} enableNormalPass={false}>
                <Bloom mipmapBlur luminanceThreshold={1.6} luminanceSmoothing={0.5} intensity={0.32} radius={0.62} />
                <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
                <Vignette offset={0.32} darkness={bright ? 0.12 : 0.42} />
              </EffectComposer>
            )}
          </Canvas>
        </Guard>
      ) : <img className="stage-still" style={{ width: `calc(100% - ${covered}px)` }} src="/images/fallback.webp" alt="AURELIS GT in the dark studio, front three-quarter view" />}
    </div>
  );
}
