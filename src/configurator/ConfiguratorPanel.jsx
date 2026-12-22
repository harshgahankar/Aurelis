import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { VEHICLE } from '../data/vehicles.js';
import { useConfiguration } from '../store/configurationStore.js';
import { useVehicle } from '../store/vehicleStore.js';
import { optionOf } from '../utils/configuration.js';
import BrakeSelector from './BrakeSelector.jsx';
import InteriorSelector from './InteriorSelector.jsx';
import PackageSelector from './PackageSelector.jsx';
import PaintSelector from './PaintSelector.jsx';
import PriceSummary, { PriceBar } from './PriceSummary.jsx';
import TrimSelector from './TrimSelector.jsx';
import WheelSelector from './WheelSelector.jsx';

const Lines = () => <PriceSummary config={useConfiguration((s) => s.config)} />;
export const CATEGORIES = [
  { id: 'exterior', label: 'Exterior', view: 'frontQuarter', Body: PaintSelector, now: (b) => optionOf('paint', b.paint).name },
  { id: 'wheels', label: 'Wheels', view: 'wheels', Body: WheelSelector, now: (b) => optionOf('wheels', b.wheels).name },
  { id: 'brakes', label: 'Brakes', view: 'brakes', Body: BrakeSelector, now: (b) => optionOf('caliper', b.caliper).name },
  { id: 'interior', label: 'Interior', view: 'interior', Body: InteriorSelector, now: (b) => optionOf('leather', b.leather).name },
  { id: 'trim', label: 'Trim', view: 'dashboard', Body: TrimSelector, now: (b) => optionOf('trim', b.trim).name },
  { id: 'packages', label: 'Packages', view: 'frontQuarter', Body: PackageSelector, now: (b) => (b.packages.length ? `${b.packages.length} added` : 'None') },
  { id: 'summary', label: 'Summary', view: 'hero', Body: Lines, now: () => '' },
];
const number = (i) => String(i + 1).padStart(2, '0');
export const openCategory = (id, set) => { set(id); useVehicle.setState({ hotspot: null, autoRotate: false }); useVehicle.getState().look(CATEGORIES.find((c) => c.id === id).view); };

/** Side panel for desktops: each category opens in place, so the rest of the car's specification stays in view. */
export default function ConfiguratorPanel({ category, setCategory }) {
  const built = useConfiguration((s) => s.built), list = useRef();
  useEffect(() => { // bring the opened category to the top; every row above it is closed, so its place is known
    const row = list.current.querySelector('h2').offsetHeight + 1;
    list.current.scrollTo({ top: CATEGORIES.findIndex((c) => c.id === category) * row, behavior: 'smooth' });
  }, [category]);
  return (
    <aside aria-label="Customize" className="takes-pointer absolute inset-y-0 right-0 flex w-(--panel) flex-col bg-carbon text-ivory">
      <header className="px-7 pb-5 pt-7"><h1 className="type-sub !text-[2.125rem]">Configure your GT</h1><p className="mt-1.5 text-[0.8125rem] text-grey">{VEHICLE.variant}</p></header>
      <div ref={list} data-lenis-prevent className="scroll-thin min-h-0 flex-1 overflow-y-auto overscroll-contain px-7">
        {CATEGORIES.map(({ id, label, Body, now }, i) => {
          const open = id === category;
          return (
            <section key={id} className="border-t border-line">
              <h2><button aria-expanded={open} aria-controls={`panel-${id}`} className={`group flex min-h-12 w-full items-center gap-4 text-left text-sm transition-colors duration-200 ${open ? 'text-ivory' : 'text-grey hover:text-ivory'}`} onClick={() => openCategory(id, setCategory)}>
                <span className={`type-tech w-7 ${open ? 'text-gold' : ''}`}>{number(i)}.</span><span className="font-medium">{label}</span><span className={`ml-auto truncate text-[0.8125rem] text-grey transition-opacity duration-300 ${open ? 'opacity-0' : ''}`}>{now(built)}</span>
              </button></h2>
              <AnimatePresence initial={false}>
                {open && <motion.div id={`panel-${id}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: [0.22, 0.8, 0.24, 1] }} className="-mx-2 overflow-hidden px-2"><div className="pb-8 pt-2"><Body /></div></motion.div>}
              </AnimatePresence>
            </section>
          );
        })}
      </div>
      <PriceBar />
    </aside>
  );
}
