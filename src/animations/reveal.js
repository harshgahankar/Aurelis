import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reducedMotion } from '../utils/motion.js';

gsap.registerPlugin(ScrollTrigger);
/** Headlines arrive the way paint changes on the car: a sweep of light from left to right. */
export function reveal(el, start = 'top 82%') {
  if (reducedMotion()) return;
  gsap.fromTo(el, { '--sweep': '0%' }, { '--sweep': '130%', duration: 1.3, ease: 'power2.inOut', scrollTrigger: { trigger: el, start }, onStart: () => el.classList.add('sweeping') });
  el.classList.add('sweeping');
}
