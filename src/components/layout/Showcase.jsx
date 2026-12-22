import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import { ImageDown, Monitor, Palette, Pause, Play, SkipBack, Smartphone, Type, X } from 'lucide-react';
import { SHOTS } from '../../data/showcase.js';
import { VEHICLE } from '../../data/vehicles.js';
import { useVehicle } from '../../store/vehicleStore.js';
import { reel } from '../../three/rig.js';
import { save } from '../../utils/download.js';
import { play } from '../../utils/sound.js';
import { Monogram, Wordmark } from '../shared/Logo.jsx';
import { toast } from '../shared/Toasts.jsx';

const typing = (e) => e.target.closest?.('input, textarea, select, dialog') || e.ctrlKey || e.metaKey || e.altKey;
export default function Showcase({ allowed }) {
  const showcase = useVehicle((s) => s.showcase), present = useVehicle((s) => s.present), ready = useVehicle((s) => s.revealed && !s.failed);
  useEffect(() => {
    const f = (e) => { if (e.key.toLowerCase() === 's' && allowed && ready && !typing(e) && !useVehicle.getState().showcase.on) present({ on: true, playing: true, stamp: Date.now() }); };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, [allowed, ready]);
  return <AnimatePresence>{showcase.on && <Theatre key="theatre" />}</AnimatePresence>;
}

function Theatre() {
  const showcase = useVehicle((s) => s.showcase), present = useVehicle((s) => s.present), set = useVehicle((s) => s.set);
  const veil = useRef(), line = useRef(), [idle, setIdle] = useState(false), root = useRef();
  const exit = () => present({ on: false });
  const restart = () => present({ playing: true, stamp: Date.now() });

  useEffect(() => {
    const before = useVehicle.getState().mode, opener = document.activeElement;
    set({ mode: 'showcase', hotspot: null, autoRotate: false }); present({ portrait: window.innerWidth < window.innerHeight }); play('rev');
    document.documentElement.requestFullscreen?.().catch(() => {}); // allowed after a click or key press; the show also runs without it
    root.current.focus();
    return () => { useVehicle.setState((s) => ({ mode: s.mode === 'showcase' ? before : s.mode, viewStamp: s.viewStamp + 1 })); if (document.fullscreenElement) document.exitFullscreen(); opener?.focus?.(); };
  }, []);
  useEffect(() => { const f = () => { if (veil.current) veil.current.style.opacity = reel.veil; if (line.current) line.current.style.transform = `scaleX(${reel.time / reel.length})`; }; gsap.ticker.add(f); return () => gsap.ticker.remove(f); }, []);
  useEffect(() => { // controls step aside while the film plays
    let t; const f = () => { setIdle(false); clearTimeout(t); t = setTimeout(() => setIdle(true), 2400); }; f();
    for (const n of ['pointermove', 'pointerdown', 'keydown']) window.addEventListener(n, f);
    return () => { clearTimeout(t); for (const n of ['pointermove', 'pointerdown', 'keydown']) window.removeEventListener(n, f); };
  }, []);
  const snap = async () => {
    const { capture } = await import('../../three/capture.js'), tall = useVehicle.getState().showcase.portrait;
    save(capture({ view: null, width: tall ? 2160 : 3840, height: tall ? 3840 : 2160, type: 'image/png' }), `aurelis-gt-${tall ? 'portrait' : 'landscape'}.png`); toast('Picture saved to your downloads');
  };
  useEffect(() => {
    const f = (e) => { if (typing(e)) return; const k = e.key.toLowerCase(), run = { escape: exit, r: restart, p: snap, b: () => present({ branding: !useVehicle.getState().showcase.branding }), ' ': () => present({ playing: !useVehicle.getState().showcase.playing }) }[k]; if (run && !(k === ' ' && e.target.closest('button'))) { e.preventDefault(); run(); } };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, []);

  const p = { size: 18, strokeWidth: 1.5 }, hide = idle && showcase.playing;
  const Toggle = ({ on, label, Icon, run }) => <button className="icon-btn" aria-pressed={on} aria-label={label} title={label} onClick={run}><Icon {...p} /></button>;
  return (
    <motion.div ref={root} tabIndex={-1} role="dialog" aria-label="Showcase mode" className="fixed inset-0 z-40 text-ivory outline-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} style={{ cursor: hide ? 'none' : 'auto' }}>
      <div className={`pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 ${showcase.portrait ? 'w-[min(100vw,calc(100dvh*9/16))]' : 'w-full'}`}>
        <div ref={veil} className="absolute inset-0 bg-obsidian" style={{ opacity: 1 }} />
        <AnimatePresence>
          {showcase.branding && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 mix-blend-difference">
              <div className="absolute inset-x-0 top-[7%] flex flex-col items-center gap-4"><Monogram size={34} /><Wordmark height={13} /></div>
              <p className={`absolute inset-x-0 text-center font-serif text-[clamp(1.25rem,2.4vh,1.75rem)] leading-tight ${showcase.portrait ? 'bottom-[13%]' : 'bottom-[9%]'}`}>{VEHICLE.tagline}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div inert={hide} className={`absolute inset-x-0 bottom-0 bg-obsidian/85 transition-[opacity,transform] duration-300 ${hide ? 'translate-y-3 opacity-0' : ''}`}>
        <div className="h-px bg-line"><div ref={line} className="h-px origin-left bg-gold" style={{ transform: 'scaleX(0)' }} /></div>
        <div className="flex flex-wrap items-center gap-x-6 px-(--gutter) py-2">
          <div className="flex"><Toggle label={showcase.playing ? 'Pause (Space)' : 'Start (Space)'} Icon={showcase.playing ? Pause : Play} run={() => present({ playing: !showcase.playing })} /><Toggle label="Restart (R)" Icon={SkipBack} run={restart} /></div>
          <div role="group" aria-label="Camera sequence" className="no-bar flex min-w-0 flex-1 gap-x-5 overflow-x-auto max-md:order-last max-md:basis-full">
            {[{ id: 'auto', name: 'Full film' }, ...SHOTS].map((s) => <button key={s.id} className="link link-quiet shrink-0 !text-[0.8125rem]" aria-pressed={showcase.sequence === s.id} onClick={() => present({ sequence: s.id, playing: true })}>{s.name}</button>)}
          </div>
          <div className="ml-auto flex">
            <Toggle on={showcase.colors} label="Change paint automatically" Icon={Palette} run={() => present({ colors: !showcase.colors })} />
            <Toggle on={showcase.branding} label="Branding (B)" Icon={Type} run={() => present({ branding: !showcase.branding })} />
            <Toggle on={showcase.portrait} label={showcase.portrait ? 'Switch to landscape' : 'Switch to portrait 9:16'} Icon={showcase.portrait ? Monitor : Smartphone} run={() => present({ portrait: !showcase.portrait })} />
            <Toggle label="Save picture as PNG (P)" Icon={ImageDown} run={snap} />
            <Toggle label="Exit showcase (Esc)" Icon={X} run={exit} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
