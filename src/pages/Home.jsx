import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight } from 'lucide-react';
import Footer from '../components/layout/Footer.jsx';
import { reveal } from '../animations/reveal.js';
import { VEHICLE, PERFORMANCE } from '../data/vehicles.js';
import { useVehicle } from '../store/vehicleStore.js';
import { rig } from '../three/rig.js';
import { reducedMotion } from '../utils/motion.js';

gsap.registerPlugin(ScrollTrigger);
const STATS = [[PERFORMANCE.power, 0, 'HP', 'Power'], [PERFORMANCE.sprint, 1, 'SEC', '0–100 km/h'], [PERFORMANCE.topSpeed, 0, 'KM/H', 'Top Speed']];
const FIGURES = [[PERFORMANCE.power, 0, 'HP', 'Peak power'], [PERFORMANCE.torque, 0, 'Nm', 'Torque'], [PERFORMANCE.sprint, 1, 'seconds', '0–100 km/h'], [PERFORMANCE.topSpeed, 0, 'km/h', 'Top speed']];

export default function Home() {
  const root = useRef(), revealed = useVehicle((s) => s.revealed);

  useGSAP(() => { // scroll position drives the camera: each section holds one stop, tall sections travel between two
    let keys = [[0, 0]];
    const measure = () => {
      const vh = window.innerHeight; keys = [[0, 0]];
      root.current.querySelectorAll('[data-stop]').forEach((el) => {
        const [from, to] = el.dataset.stop.split('-').map(Number), top = el.getBoundingClientRect().top + window.scrollY, end = top + el.offsetHeight - vh;
        keys.push([top - vh * 0.12, from]); if (to !== undefined) keys.push([top + (end - top) * 0.28, from], [top + (end - top) * 0.92, to]); else keys.push([Math.max(top, end) + vh * 0.1, from]);
      });
    };
    const place = () => {
      const y = window.scrollY; let i = 0; while (i < keys.length - 2 && y > keys[i + 1][0]) i++;
      const [[y0, a], [y1, b]] = [keys[i], keys[i + 1] ?? keys[i]]; rig.t = gsap.utils.clamp(Math.min(a, b), Math.max(a, b), a + ((b - a) * (y - y0)) / (y1 - y0 || 1));
      const lit = !(rig.t > 7.08 && rig.t < 7.86); // dark on approach, so the tail lamps ignite as the rear comes round
      if (useVehicle.getState().headlights !== lit) useVehicle.setState({ headlights: lit });
      if (Math.abs(rig.t - place.last) > 1e-4) import('../utils/wake.js').then((m) => m.wake(600)); place.last = rig.t;
    };
    place.last = 0;
    ScrollTrigger.create({ trigger: root.current, start: 'top top', end: 'bottom bottom', onUpdate: place, onRefresh: () => { measure(); place(); } });
    measure(); place();
    root.current.querySelectorAll('[data-reveal]').forEach((el) => reveal(el));
    root.current.querySelectorAll('[data-count]').forEach((el) => {
      const n = Number(el.dataset.count), d = Number(el.dataset.digits), box = { n: 0 }, write = () => { el.textContent = box.n.toFixed(d); };
      if (reducedMotion()) return;
      ScrollTrigger.create({ trigger: el, start: 'top 92%', onEnter: () => gsap.to(box, { n, duration: 1.5, ease: 'power3.out', onUpdate: write }) }); write();
    });
    return () => { rig.t = 0; };
  }, { scope: root });

  useGSAP(() => { // hero copy arrives with the studio lights
    if (reducedMotion()) return;
    const items = root.current.querySelectorAll('.hero-in');
    if (!revealed) { gsap.set(items, { opacity: 0 }); return; }
    gsap.fromTo(items, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.09, delay: 1.1, ease: 'power3.out' });
    root.current.querySelectorAll('[data-hero-count]').forEach((el, i) => { const n = Number(el.dataset.heroCount), d = Number(el.dataset.digits), b = { n: 0 }; gsap.to(b, { n, duration: 1.6, delay: 1.3 + i * 0.09, ease: 'power3.out', onUpdate: () => { el.textContent = b.n.toFixed(d); } }); });
  }, { scope: root, dependencies: [revealed] });

  useEffect(() => { // drag turns the car; the pointer nudges the camera height
    const hero = root.current.querySelector('#hero'); let from = null;
    const down = (e) => { if (e.target.closest('a, button')) return; from = [e.clientX, rig.spin]; hero.setPointerCapture(e.pointerId); };
    const move = (e) => { rig.tilt = (0.5 - e.clientY / window.innerHeight) * 8; if (from) rig.spin = from[1] - (e.clientX - from[0]) * 0.24; };
    const up = () => { from = null; };
    hero.addEventListener('pointerdown', down); hero.addEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel']) hero.addEventListener(n, up);
    return () => { rig.spin = rig.tilt = 0; hero.removeEventListener('pointerdown', down); hero.removeEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel']) hero.removeEventListener(n, up); };
  }, []);

  return (
    <div ref={root} className="text-ivory">
      <section id="hero" aria-label="Introduction" className="scrim-bottom relative flex min-h-svh cursor-grab touch-pan-y flex-col justify-end px-(--gutter) pb-[clamp(1.5rem,4vh,3rem)] pt-(--header) active:cursor-grabbing">
        <h1 className="sr-only">AURELIS GT</h1>
        <div className="grid items-end gap-x-10 gap-y-8 lg:grid-cols-[1fr_auto_1fr]">
          <div>
            <p className="hero-in type-sub">Engineered by precision.<br />Defined by you.</p>
            <div className="hero-in mt-6 flex flex-wrap items-center gap-x-8 gap-y-2"><Link to="/configurator" className="btn">Configure Yours <ArrowRight className="go" size={17} /></Link><a href="#exterior" className="link">Explore Vehicle</a></div>
          </div>
          <a href="#exterior" aria-label="Scroll to explore" className="hero-in scroll-cue hidden justify-self-center lg:block" />
          <dl className="hero-in flex justify-between gap-8 lg:justify-end lg:gap-14">
            {STATS.map(([n, d, unit, label]) => <div key={label} className="flex flex-col-reverse"><dt className="mt-1 text-[0.8125rem] text-grey">{label}</dt><dd className="figure flex items-baseline gap-1.5 text-[clamp(1.9rem,3.1vw,3rem)] leading-none"><span data-hero-count={n} data-digits={d}>{n.toFixed(d)}</span><span className="type-tech tracking-normal">{unit}</span></dd></div>)}
          </dl>
        </div>
      </section>

      <Chapter id="exterior" stop="1" title="Sculpted by motion." text="Every curve serves a purpose.">
        <p className="type-body mt-6 max-w-sm text-grey">Air parts at the nose, follows the shoulder and leaves cleanly at the tail. The lines you see are the path it takes.</p>
      </Chapter>

      <section id="performance" data-stop="2-3" aria-labelledby="performance-title" className="relative h-[230svh]">
        <div className="scrim-bottom sticky top-0 flex h-svh flex-col justify-between px-(--gutter) pb-[clamp(2rem,6vh,4.5rem)] pt-[calc(var(--header)+4vh)]">
          <h2 id="performance-title" data-reveal className="type-section">Power with purpose.</h2>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-7 lg:grid-cols-4">
            {FIGURES.map(([n, d, unit, label]) => <div key={label} className="flex flex-col-reverse border-t border-white/20 pt-4"><dt className="mt-2 text-sm text-grey">{label}</dt><dd className="figure flex items-baseline gap-2 text-[clamp(2.5rem,5.6vw,5.5rem)] leading-none"><span data-count={n} data-digits={d}>{n.toFixed(d)}</span><span className="text-base font-normal tracking-normal text-grey">{unit}</span></dd></div>)}
          </dl>
        </div>
      </section>

      <Chapter id="wheels" stop="4" title="Precision in every rotation.">
        <ul className="mt-8 max-w-sm">{[['Forged alloy wheels', 'Pressed under 8,000 tonnes, then machined.'], ['Performance brakes', '410 mm front discs and six-piston calipers.'], ['Carbon ceramic detailing', 'Fitted with the Performance Package.']].map(([a, b]) => <li key={a} className="border-t border-white/20 py-3.5"><span className="block font-medium">{a}</span><span className="text-sm text-grey">{b}</span></li>)}</ul>
      </Chapter>

      <section id="cabin" data-stop="5-7" aria-labelledby="cabin-title" className="relative h-[300svh]">
        <div className="scrim-bottom scrim-tall sticky top-0 flex h-svh flex-col justify-end px-(--gutter) pb-[clamp(2rem,6vh,4.5rem)]">
          <h2 id="cabin-title" data-reveal className="type-section">Crafted around you.</h2>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-x-12 gap-y-4"><p className="type-body max-w-xl text-[#c9c6bf]">Full-grain leather, stitched by hand. A dashboard cut from one piece of trim. You sit on the centreline, and every surface turns toward you.</p><Link to="/interior" className="link">Step inside</Link></div>
        </div>
      </section>

      <Chapter id="rear" stop="8" title="An unforgettable departure."><p className="type-body mt-6 max-w-sm text-grey">One continuous light spans the tail and wakes from the centre outward.</p></Chapter>

      <section id="yours" data-stop="9" aria-labelledby="yours-title" className="relative h-[140svh] text-center">
        <div className="scrim-bottom sticky top-0 flex h-svh flex-col items-center justify-between px-(--gutter) pb-[7vh] pt-[calc(var(--header)+4vh)]">
        <h2 id="yours-title" data-reveal className="type-section">Make it yours.</h2>
        <div><p className="type-body mb-6 text-[#c9c6bf]">Ten colours, four wheels, six leathers. One car.</p><Link to="/configurator" className="btn">Start Configuring <ArrowRight className="go" size={17} /></Link></div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
function Chapter({ id, stop, title, text, children }) {
  return (
    <section id={id} data-stop={stop} aria-labelledby={`${id}-title`} className="chapter relative flex min-h-[150svh] items-center px-(--gutter) max-lg:min-h-[115svh] max-lg:items-end max-lg:pb-[14vh]">
      <div className="max-w-[min(38rem,46vw)] max-lg:max-w-none"><h2 id={`${id}-title`} data-reveal className="type-section">{title}</h2>{text && <p className="type-sub mt-5 text-gold-light">{text}</p>}{children}</div>
    </section>
  );
}
