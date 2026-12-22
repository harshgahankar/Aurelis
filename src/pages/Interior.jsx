import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import OptionGroup, { useOption } from '../configurator/OptionGroup.jsx';
import HotspotPanel from '../configurator/HotspotPanel.jsx';
import { ambientFace, leatherFace } from '../configurator/InteriorSelector.jsx';
import { CABIN_HOTSPOTS } from '../data/hotspots.js';
import { useSidePanel } from '../hooks/useMedia.js';
import { useVehicle } from '../store/vehicleStore.js';
import { play } from '../utils/sound.js';

const VIEWS = [['driver', 'Driver’s seat'], ['dashboard', 'Dashboard'], ['steering', 'Steering wheel'], ['console', 'Center console'], ['seats', 'Seats']];
export default function Interior() {
  const { view, look, set, night } = useVehicle(), side = useSidePanel(), root = useRef(), [touched, setTouched] = useState(false);
  const leather = useOption('leather'), ambient = useOption('ambient');
  useEffect(() => { const f = (e) => e.target.tagName === 'CANVAS' && setTouched(true); window.addEventListener('pointerdown', f); return () => window.removeEventListener('pointerdown', f); }, []);
  useEffect(() => { // keep the view clear of the controls on phones
    const bottom = side ? 0 : root.current.querySelector('.tray').offsetHeight * 0.7; if (useVehicle.getState().inset.bottom !== bottom) set({ inset: { right: 0, bottom } });
  }, [side]);
  const go = (id) => { set({ hotspot: CABIN_HOTSPOTS.find((h) => h.view === id)?.id ?? null }); look(id); };
  return (
    <div ref={root} className="page-over app-lock text-ivory" style={{ '--scrim': 'rgb(8 8 8 / 0.8)' }}>
      <div className="scrim-top absolute inset-x-0 top-0 px-(--gutter) pt-[calc(var(--header)+1rem)]"><h1 className="type-sub">The driver’s room</h1><p className={`mt-1 text-sm text-[#c9c6bf] transition-opacity duration-500 ${touched ? 'opacity-0' : ''}`}>Drag to look around.</p></div>
      <HotspotPanel className="absolute bottom-56 left-(--gutter) max-lg:inset-x-5 max-lg:!w-auto max-lg:top-36 max-lg:bottom-auto" />
      <div className="tray scrim-bottom scrim-tall absolute inset-x-0 bottom-0 px-(--gutter) pb-5" style={{ '--tall': '150%' }}>
        <div className="flex items-end justify-between gap-x-14">
          <div className="takes-pointer flex gap-x-14 gap-y-4 max-sm:flex-col"><OptionGroup option={leather} layout="swatch" square compact face={leatherFace} /><OptionGroup option={ambient} layout="swatch" compact face={ambientFace} /></div>
          <Link to="/configurator" className="btn btn-line btn-small max-lg:hidden">Configure the whole car <ArrowRight className="go" size={15} /></Link>
        </div>
        <div className="mt-4 flex items-center justify-between gap-6 border-t border-white/20 pt-2">
          <div role="group" aria-label="Seat and camera positions" className="no-bar takes-pointer flex gap-x-7 overflow-x-auto">{VIEWS.map(([id, label]) => <button key={id} className="link link-quiet shrink-0" aria-pressed={view === id} onClick={() => go(id)}>{label}</button>)}</div>
          <button className="link link-quiet shrink-0" aria-label={night ? 'Switch to daytime' : 'Switch to night'} onClick={() => { set({ night: !night, scene: night ? 'sunset' : 'night' }); play('select'); }}>{night ? <Moon size={17} strokeWidth={1.5} /> : <Sun size={17} strokeWidth={1.5} />}<span className="max-sm:hidden">{night ? 'Night' : 'Day'}</span></button>
        </div>
      </div>
    </div>
  );
}
