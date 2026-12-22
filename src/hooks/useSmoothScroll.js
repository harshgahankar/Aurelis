import { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reducedMotion } from '../utils/motion.js';

gsap.registerPlugin(ScrollTrigger);
/** Eased wheel scrolling on pages that scroll, kept in step with ScrollTrigger. */
export function useSmoothScroll(on, key) {
  useEffect(() => {
    if (!on || reducedMotion()) return;
    const lenis = new Lenis({ lerp: 0.11, anchors: true }), tick = (t) => lenis.raf(t * 1000);
    lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tick); lenis.destroy(); };
  }, [on, key]);
}
