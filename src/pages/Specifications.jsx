import { useRef } from 'react';
import { Link } from 'react-router';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight } from 'lucide-react';
import { reveal } from '../animations/reveal.js';
import Footer from '../components/layout/Footer.jsx';
import Picture from '../components/shared/Picture.jsx';
import { GALLERY } from '../data/gallery.js';
import { CURVES, DIMENSIONS, ENGINE, SPECIFICATIONS } from '../data/specifications.js';
import { reducedMotion } from '../utils/motion.js';

gsap.registerPlugin(ScrollTrigger);
const picture = (id) => GALLERY.find((g) => g.id === id), mm = (n) => `${n.toLocaleString('en-IN')} mm`;
export default function Specifications() {
  const root = useRef();
  useGSAP(() => {
    root.current.querySelectorAll('[data-reveal]').forEach((el) => reveal(el));
    if (reducedMotion()) return;
    root.current.querySelectorAll('[data-draw]').forEach((svg) => { // dimension lines and curves draw themselves once
      gsap.timeline({ scrollTrigger: { trigger: svg, start: 'top 72%' } }).from(svg.querySelectorAll('.pen'), { strokeDashoffset: 1, duration: 1.2, stagger: 0.12, ease: 'power2.inOut' }).from(svg.querySelectorAll('.tag'), { opacity: 0, duration: 0.5, stagger: 0.1 }, '-=0.6');
    });
    root.current.querySelectorAll('[data-wipe]').forEach((el) => gsap.from(el, { clipPath: 'inset(0 100% 0 0)', duration: 1.4, ease: 'power3.inOut', scrollTrigger: { trigger: el, start: 'top 80%' } }));
  }, { scope: root });
  return (
    <div ref={root} className="bg-obsidian text-ivory">
      <section className="relative">
        <Picture shot={picture('front-quarter')} eager className="h-[92svh] w-full object-cover object-[45%_60%]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,#080808,transparent_38%)]" />
        <div className="absolute inset-x-0 bottom-0 px-(--gutter) pb-10"><h1 data-reveal className="type-section">The art of performance.</h1><p className="type-body mt-4 max-w-lg text-[#c9c6bf]">Everything measured, weighed and recorded about the AURELIS GT.</p></div>
      </section>

      <section className="grid gap-x-16 gap-y-14 px-(--gutter) py-[clamp(5rem,12vw,10rem)] desk:grid-cols-[5fr_7fr]">
        <div><h2 data-reveal className="type-sub">Engine and performance</h2><Rows rows={ENGINE} /></div>
        <PowerChart />
      </section>

      <section className="px-(--gutter) pb-[clamp(5rem,12vw,10rem)]"><h2 data-reveal className="type-sub mb-12">Dimensions</h2><Drawings /></section>

      {SPECIFICATIONS.map((s, i) => (
        <section key={s.id} id={s.id} className="border-t border-line">
          <div className={`grid items-center gap-x-16 gap-y-10 px-(--gutter) py-[clamp(4rem,8vw,7.5rem)] ${i % 2 ? 'desk:grid-cols-[4fr_7fr]' : 'desk:grid-cols-[7fr_4fr]'}`}>
            <div data-wipe className={`overflow-hidden ${i % 2 ? 'desk:order-last' : ''}`}><Picture shot={picture(s.image)} sizes="(min-width: 1024px) 60vw, 100vw" className="aspect-[3/2] w-full object-cover" /></div>
            <div><h2 data-reveal className="type-sub">{s.title}</h2><p className="mt-5 max-w-md leading-relaxed text-grey">{s.text}</p><Rows rows={s.rows} /></div>
          </div>
        </section>
      ))}
      <section className="flex flex-wrap items-end justify-between gap-8 border-t border-line px-(--gutter) py-[clamp(4rem,9vw,8rem)]"><h2 data-reveal className="type-section">Power, personalized.</h2><Link to="/configurator" className="btn">Configure Yours <ArrowRight className="go" size={17} /></Link></section>
      <Footer />
    </div>
  );
}
const Rows = ({ rows }) => <dl className="mt-8">{rows.map(([a, b]) => <div key={a} className="flex justify-between gap-6 border-t border-line py-3.5 text-[0.9375rem]"><dt className="text-grey">{a}</dt><dd className="tabular text-right">{b}</dd></div>)}</dl>;

/** Power and torque against engine speed. */
function PowerChart() {
  const W = 760, H = 400, x = (r) => 46 + ((r - 1000) / 6500) * (W - 92), y = (v) => H - 46 - (v / 900) * (H - 80);
  const line = (k) => CURVES.map((c, i) => `${i ? 'L' : 'M'}${x(c[0]).toFixed(1)} ${y(c[k]).toFixed(1)}`).join('');
  return (
    <figure className="self-end">
      <svg data-draw viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label="Torque holds 850 newton metres from 2,750 to 5,500 rpm. Power climbs to 720 horsepower at 7,000 rpm.">
        {[0, 300, 600, 900].map((v) => <g key={v}><line x1="46" x2={W - 46} y1={y(v)} y2={y(v)} stroke="#303030" strokeWidth="1" /><text x="36" y={y(v) + 4} textAnchor="end" className="fill-grey font-mono text-[12px]">{v}</text></g>)}
        {[1000, 3000, 5000, 7000].map((r) => <text key={r} x={x(r)} y={H - 18} textAnchor="middle" className="fill-grey font-mono text-[12px]">{r.toLocaleString('en-IN')}</text>)}
        <text x={W - 46} y={H - 18} textAnchor="end" className="fill-grey font-mono text-[12px] max-sm:hidden">rpm</text>
        <path className="pen" d={line(2)} pathLength="1" strokeDasharray="1" fill="none" stroke="#a3a3a3" strokeWidth="1.5" /><path className="pen" d={line(1)} pathLength="1" strokeDasharray="1" fill="none" stroke="#c6a66b" strokeWidth="2.5" />
        <g className="tag"><circle cx={x(7000)} cy={y(720)} r="5" fill="#c6a66b" /><text x={x(7000)} y={y(720) + 30} textAnchor="middle" className="fill-gold-light text-[15px] font-semibold">720 HP</text></g>
        <g className="tag"><circle cx={x(2750)} cy={y(850)} r="4" fill="#a3a3a3" /><text x={x(2750)} y={y(850) - 14} textAnchor="middle" className="fill-ivory text-[15px] font-semibold">850 Nm</text></g>
      </svg>
    </figure>
  );
}
/** Line drawings traced from the 3D model (900 px per metre, shown at half size), with dimensions laid over them. */
function Drawings() {
  const Dim = ({ a, b, label }) => { const [x1, y1] = a, [x2, y2] = b, v = x1 === x2; return <g><path className="pen" pathLength="1" strokeDasharray="1" d={`M${x1} ${y1}L${x2} ${y2}`} stroke="#c6a66b" strokeWidth="2.4" fill="none" />{[a, b].map(([x, y], i) => <path key={i} d={v ? `M${x - 12} ${y}h24` : `M${x} ${y - 12}v24`} stroke="#c6a66b" strokeWidth="2.4" />)}<text className="tag fill-gold-light font-mono" fontSize="var(--dim)" textAnchor={v ? 'start' : 'middle'} x={v ? x1 + 20 : (x1 + x2) / 2} y={v ? (y1 + y2) / 2 + 8 : y1} dy={v ? 0 : '1.3em'}>{label}</text></g>; };
  const c = 'w-full overflow-visible [--dim:30px] max-md:[--dim:54px]';
  return (
    <div className="grid items-end gap-x-14 gap-y-16 md:grid-cols-12">
      <svg data-draw viewBox="0 0 2250 890" className={`${c} md:col-span-12`} role="img" aria-label={`Side view. Length ${mm(DIMENSIONS.length)}, wheelbase ${mm(DIMENSIONS.wheelbase)}.`}><image href="/images/drawings/side.webp" width="2250" height="675" /><Dim a={[508, 690]} b={[1907, 690]} label={mm(DIMENSIONS.wheelbase)} /><Dim a={[34, 805]} b={[2217, 805]} label={mm(DIMENSIONS.length)} /></svg>
      <svg data-draw viewBox="0 0 1220 770" className={`${c} md:col-span-5`} role="img" aria-label={`Front view. Width ${mm(DIMENSIONS.width)}, height ${mm(DIMENSIONS.height)}.`}><image href="/images/drawings/front.webp" width="1035" height="675" /><Dim a={[74, 690]} b={[961, 690]} label={mm(DIMENSIONS.width)} /><Dim a={[1012, 56]} b={[1012, 638]} label={mm(DIMENSIONS.height)} /></svg>
      <img src="/images/drawings/top.webp" alt="Top view line drawing of the AURELIS GT" width="2250" height="1035" loading="lazy" className="w-full md:col-span-7" />
    </div>
  );
}
