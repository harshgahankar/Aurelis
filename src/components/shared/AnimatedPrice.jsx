import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { rupees } from '../../utils/format.js';
import { reducedMotion } from '../../utils/motion.js';

/** Counts to the new total; screen readers hear only the final figure. */
export default function AnimatedPrice({ value, className = '' }) {
  const out = useRef(), shown = useRef({ n: value });
  useEffect(() => {
    const write = () => { out.current.textContent = rupees(Math.round(shown.current.n / 1000) * 1000); };
    if (reducedMotion()) { shown.current.n = value; write(); return; }
    const tween = gsap.to(shown.current, { n: value, duration: 0.6, ease: 'power3.out', onUpdate: write });
    return () => tween.kill();
  }, [value]);
  return <span className={`tabular ${className}`}><span ref={out} aria-hidden="true">{rupees(value)}</span><span className="sr-only" aria-live="polite">{rupees(value)}</span></span>;
}
