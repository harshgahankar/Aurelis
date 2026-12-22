import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { CABIN_HOTSPOTS, HOTSPOTS } from '../data/hotspots.js';
import { useVehicle } from '../store/vehicleStore.js';

/** Details for the marker the visitor picked on the car. */
export default function HotspotPanel({ onCategory, className = '' }) {
  const id = useVehicle((s) => s.hotspot), set = useVehicle((s) => s.set), headlights = useVehicle((s) => s.headlights);
  const spot = [...HOTSPOTS, ...CABIN_HOTSPOTS].find((h) => h.id === id);
  return (
    <AnimatePresence mode="wait">
      {spot && (
        <motion.section key={id} aria-label={spot.name} initial={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }} animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }} exit={{ opacity: 0 }} transition={{ duration: 0.4, delay: 0.1 }} className={`takes-pointer w-80 max-w-[calc(100vw-2.5rem)] bg-obsidian p-6 text-ivory ${className}`}>
          <div className="flex items-start justify-between gap-4"><h2 className="type-sub !text-[1.625rem]">{spot.name}</h2><button className="icon-btn -mr-3 -mt-2.5 shrink-0" aria-label="Close details" onClick={() => set({ hotspot: null })}><X size={18} strokeWidth={1.4} /></button></div>
          <p className="mt-2 text-sm leading-relaxed text-grey">{spot.text}</p>
          <dl className="mt-5 text-[0.8125rem]">{spot.facts.map(([a, b]) => <div key={a} className="flex justify-between gap-4 border-t border-line py-2"><dt className="text-grey">{a}</dt><dd className="tabular">{b}</dd></div>)}</dl>
          {spot.action && <button className="link mt-2 text-gold-light" onClick={() => (spot.action.type === 'lights' ? set({ headlights: !headlights }) : onCategory(spot.action.category))}>{spot.action.label}</button>}
        </motion.section>
      )}
    </AnimatePresence>
  );
}
