import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { MONOGRAM, WORDMARK } from '../../assets/brand.js';
import { useVehicle } from '../../store/vehicleStore.js';
import { reducedMotion } from '../../utils/motion.js';

/** First-visit sequence. The line follows real loading; the page opens as soon as the car can be drawn. */
export default function Loader() {
  const root = useRef(), ready = useVehicle((s) => s.ready), failed = useVehicle((s) => s.failed), progress = useVehicle((s) => s.progress);
  const [gone, setGone] = useState(() => useVehicle.getState().revealed), shown = useRef({ n: 0 }).current, intro = useRef();
  const goal = ready ? 1 : progress;

  useGSAP(() => {
    if (gone || reducedMotion()) return;
    intro.current = gsap.timeline({ defaults: { ease: 'power2.inOut' } })
      .fromTo('.draw', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, stagger: 0.14 })
      .fromTo('.fill', { opacity: 0 }, { opacity: 1, duration: 0.45 }, '-=0.3')
      .fromTo('.word', { opacity: 0 }, { opacity: 1, duration: 0.45, stagger: 0.04 }, '-=0.35');
  }, { scope: root });
  useGSAP(() => {
    if (gone) return;
    gsap.to(shown, { n: goal, duration: ready ? 0.35 : 0.7, ease: 'power2.out', overwrite: true, onUpdate: () => { const r = root.current; if (!r) return; r.querySelector('.line').style.transform = `scaleX(${shown.n})`; r.querySelector('.count').textContent = Math.round(shown.n * 100); } });
  }, { dependencies: [goal] });
  useEffect(() => {
    if (!ready || gone) return;
    const open = () => {
      useVehicle.setState({ revealed: true });
      gsap.timeline({ onComplete: () => setGone(true) }).to(root.current.querySelector('.mark'), { opacity: 0, duration: 0.45, ease: 'power1.in' }).to(root.current, { opacity: 0, duration: 0.8, ease: 'power1.inOut' }, '-=0.1');
    };
    if (reducedMotion() || failed) { useVehicle.setState({ revealed: true }); setGone(true); return; }
    const t = setTimeout(open, Math.max(380, ((intro.current?.duration() ?? 0) - (intro.current?.time() ?? 0)) * 1000)); // only waits for a logo still being drawn
    return () => clearTimeout(t);
  }, [ready]);

  if (gone) return null;
  return (
    <div ref={root} className="fixed inset-0 z-50 grid place-items-center bg-obsidian text-ivory" role="progressbar" aria-label="Loading the AURELIS GT" aria-valuenow={Math.round(goal * 100)}>
      <div className="mark flex flex-col items-center">
        <svg viewBox="0 0 100 100" width="92" height="92" aria-hidden="true">
          {[MONOGRAM.chevron, MONOGRAM.blade].map((d) => <g key={d}><path className="fill" d={d} fill="#f5f2ec" /><path className="draw" d={d} pathLength="1" strokeDasharray="1" fill="none" stroke="#c6a66b" strokeWidth="0.9" /></g>)}
        </svg>
        <svg className="mt-9" viewBox={`-2 -2 ${WORDMARK.width + 4} 24`} height="15" aria-hidden="true" fill="none" stroke="#f5f2ec" strokeWidth="1.8">{WORDMARK.glyphs.map((g, i) => <path className="word" key={i} d={g.d} transform={`translate(${g.x} 0)`} />)}</svg>
        <div className="mt-12 h-px w-56 bg-line"><div className="line h-px origin-left bg-gold" style={{ transform: 'scaleX(0)' }} /></div>
        <p className="type-tech mt-4 flex w-56 justify-between text-grey"><span>{progress < 0.84 ? 'Loading the car' : 'Lighting the studio'}</span><span className="tabular"><span className="count">0</span>%</span></p>
      </div>
    </div>
  );
}
