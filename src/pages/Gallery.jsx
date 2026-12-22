import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Download, X, ZoomIn, ZoomOut } from 'lucide-react';
import Footer from '../components/layout/Footer.jsx';
import Picture from '../components/shared/Picture.jsx';
import { GALLERY } from '../data/gallery.js';

export default function Gallery() {
  const [open, setOpen] = useState(null), opener = useRef();
  return (
    <div className="bg-obsidian text-ivory">
      <header className="px-(--gutter) pb-[clamp(2.5rem,5vw,5rem)] pt-[calc(var(--header)+clamp(3rem,8vw,7rem))]"><h1 className="type-section">Every detail is yours.</h1><p className="type-body mt-5 max-w-xl text-grey">Fourteen pictures, all taken in the configurator’s own studio. Anything you see here, you can build.</p></header>
      <ul className="grid gap-x-(--gutter) gap-y-[clamp(3rem,6vw,6.5rem)] px-(--gutter) pb-[clamp(5rem,10vw,9rem)] md:grid-cols-12 md:items-center">
        {GALLERY.map((g, i) => (
          <li key={g.id} className={g.span}>
            <button className="group block w-full text-left" aria-label={`Open ${g.title}`} onClick={(e) => { opener.current = e.currentTarget; setOpen(i); }}>
              <span className="block overflow-hidden"><Picture shot={g} eager={i < 2} sizes="(min-width: 768px) 60vw, 100vw" className="w-full transition-transform duration-[900ms] ease-glide group-hover:scale-[1.025]" /></span>
              <span className="mt-3 block text-sm text-grey transition-colors duration-200 group-hover:text-ivory">{g.title}</span>
            </button>
          </li>
        ))}
      </ul>
      <Footer />
      <AnimatePresence>{open !== null && <Lightbox index={open} go={setOpen} close={() => { setOpen(null); opener.current?.focus(); }} />}</AnimatePresence>
    </div>
  );
}
function Lightbox({ index, go, close }) {
  const shot = GALLERY[index], n = GALLERY.length, [zoom, setZoom] = useState(false), way = useRef(1), root = useRef(), box = useRef();
  const step = (d) => { way.current = d; setZoom(false); go((index + d + n) % n); };
  useEffect(() => { root.current.showModal(); }, []);
  useEffect(() => { const f = (e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); if (e.key === '+' || e.key === '=') setZoom(true); if (e.key === '-') setZoom(false); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [index]);
  const icon = { size: 20, strokeWidth: 1.4 };
  return (
    <motion.dialog ref={root} data-lenis-prevent aria-label={shot.title} onCancel={(e) => { e.preventDefault(); close(); }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="app-lock m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-obsidian p-0 text-ivory">
      <div ref={box} className="absolute inset-0 overflow-hidden">
        <AnimatePresence initial={false} custom={way.current}>
          <motion.div key={shot.id} className="absolute inset-0 grid place-items-center p-4 pb-20 pt-16 md:px-20" initial={{ opacity: 0, x: 60 * way.current }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 * way.current }} transition={{ duration: 0.45, ease: [0.22, 0.8, 0.24, 1] }}>
            <motion.div drag={zoom} dragConstraints={box} dragElastic={0.05} animate={{ scale: zoom ? 2.2 : 1, ...(zoom ? {} : { x: 0, y: 0 }) }} transition={{ duration: 0.45 }} onDoubleClick={() => setZoom(!zoom)} className={`grid h-full min-h-0 w-full place-items-center ${zoom ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'}`}><Picture shot={shot} eager className="pointer-events-none max-h-full w-auto max-w-full object-contain [max-height:calc(100dvh-9rem)]" /></motion.div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="absolute inset-x-0 top-0 flex justify-end p-3"><button className="icon-btn" aria-label={zoom ? 'Zoom out' : 'Zoom in'} aria-pressed={zoom} onClick={() => setZoom(!zoom)}>{zoom ? <ZoomOut {...icon} /> : <ZoomIn {...icon} />}</button><a className="icon-btn" aria-label="Download this picture" title="Download" href={`/images/gallery/${shot.id}.webp`} download={`aurelis-gt-${shot.id}.webp`}><Download {...icon} /></a><button className="icon-btn" aria-label="Close" onClick={close}><X {...icon} /></button></div>
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 bg-obsidian px-(--gutter) py-3"><p className="text-sm" aria-live="polite">{shot.title}</p><div className="flex shrink-0 items-center whitespace-nowrap"><span className="tabular mr-3 text-sm text-grey">{index + 1} of {n}</span><button className="icon-btn" aria-label="Previous picture" onClick={() => step(-1)}><ChevronLeft {...icon} /></button><button className="icon-btn" aria-label="Next picture" onClick={() => step(1)}><ChevronRight {...icon} /></button></div></div>
    </motion.dialog>
  );
}
