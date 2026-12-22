import { useEffect, useRef, useState } from 'react';
import { animate, motion, useDragControls, useMotionValue } from 'motion/react';
import { CATEGORIES, openCategory } from './ConfiguratorPanel.jsx';
import { PriceBar } from './PriceSummary.jsx';

const PEEK = 108; // handle and categories stay reachable when the sheet is down
/** Phone layout: drag the handle to trade options for a larger view of the car. */
export default function BottomSheet({ category, setCategory, onCover }) {
  const [open, setOpen] = useState(true), sheet = useRef(), bar = useRef(), tabs = useRef(), y = useMotionValue(0), controls = useDragControls();
  const { Body } = CATEGORIES.find((c) => c.id === category);
  const settle = (up) => {
    const hidden = sheet.current.offsetHeight - PEEK;
    setOpen(up); animate(y, up ? 0 : hidden, { type: 'spring', stiffness: 320, damping: 36 });
    onCover((up ? sheet.current.offsetHeight : PEEK) + bar.current.offsetHeight);
  };
  useEffect(() => { settle(open); const f = () => settle(open); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, [open]);
  useEffect(() => { tabs.current.querySelector('[aria-selected=true]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }, [category]);
  return (
    <>
      <motion.section ref={sheet} aria-label="Customize" drag="y" dragListener={false} dragControls={controls} dragMomentum={false} dragElastic={0.06} dragConstraints={{ top: 0, bottom: (sheet.current?.offsetHeight ?? 400) - PEEK }} style={{ y }}
        onDragEnd={(_, i) => settle(Math.abs(i.velocity.y) > 250 ? i.velocity.y < 0 : y.get() < (sheet.current.offsetHeight - PEEK) / 2)}
        className="takes-pointer absolute inset-x-0 bottom-[4.25rem] flex h-[calc(46svh+0.5rem)] flex-col rounded-t-[10px] bg-carbon text-ivory">
        <button className="grid h-8 w-full shrink-0 touch-none place-items-center" aria-expanded={open} aria-label={open ? 'Lower the options' : 'Raise the options'} onPointerDown={(e) => controls.start(e)} onClick={(e) => e.detail === 0 && settle(!open)}><span className="h-1 w-10 rounded-full bg-[#4a4a4a]" /></button>
        <div ref={tabs} role="tablist" aria-label="Categories" className="no-bar flex shrink-0 gap-7 overflow-x-auto border-b border-line px-5">
          {CATEGORIES.map((c, i) => <button key={c.id} role="tab" id={`tab-${c.id}`} aria-selected={c.id === category} aria-controls="sheet-body" className="link link-quiet min-h-14 shrink-0 text-grey aria-selected:text-ivory" onClick={() => { openCategory(c.id, setCategory); if (!open) settle(true); }}><span className="type-tech text-gold">{String(i + 1).padStart(2, '0')}.</span>{c.label}</button>)}
        </div>
        <motion.div key={category} id="sheet-body" role="tabpanel" aria-labelledby={`tab-${category}`} inert={!open} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35 }} className="no-bar min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5"><Body /></motion.div>
      </motion.section>
      <div ref={bar} className="takes-pointer absolute inset-x-0 bottom-0 bg-carbon pb-[env(safe-area-inset-bottom)]"><PriceBar compact /></div>
    </>
  );
}
