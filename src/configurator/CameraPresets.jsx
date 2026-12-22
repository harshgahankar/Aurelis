import { Camera, CircleDot, Focus, Lightbulb, Rotate3d } from 'lucide-react';
import { ENVIRONMENTS } from '../data/environments.js';
import { CABIN_PRESETS, EXTERIOR_PRESETS, VIEWS } from '../data/views.js';
import { useVehicle } from '../store/vehicleStore.js';
import { play } from '../utils/sound.js';

export function ViewList({ className = '' }) {
  const view = useVehicle((s) => s.view), look = useVehicle((s) => s.look), set = useVehicle((s) => s.set);
  return <div role="group" aria-label="Camera views" className={`flex gap-x-6 ${className}`}>{[...EXTERIOR_PRESETS, ...CABIN_PRESETS].map(([id, label]) => <button key={id} className="link link-quiet shrink-0 !text-[0.8125rem]" aria-pressed={view === id} onClick={() => { set({ hotspot: null }); look(id); }}>{label}</button>)}</div>;
}
export function EnvironmentList({ className = '' }) {
  const environment = useVehicle((s) => s.environment), set = useVehicle((s) => s.set);
  return <div role="group" aria-label="Showroom" className={`flex gap-x-6 ${className}`}>{ENVIRONMENTS.map((e) => <button key={e.id} className="link link-quiet shrink-0 !text-[0.8125rem]" aria-pressed={environment === e.id} onClick={() => { set({ environment: e.id }); play('select'); }}>{e.name}</button>)}</div>;
}
export function StageTools({ className = '' }) {
  const { autoRotate, headlights, hotspots, view, set, look, present } = useVehicle();
  const cabin = VIEWS[view]?.kind === 'cabin', p = { size: 19, strokeWidth: 1.4 };
  const tools = [
    ['Rotate automatically', Rotate3d, autoRotate, () => { if (cabin) look('frontQuarter'); set({ autoRotate: !autoRotate, hotspot: null }); }],
    ['Headlights', Lightbulb, headlights, () => set({ headlights: !headlights })],
    ['Hotspots', CircleDot, hotspots, () => set({ hotspots: !hotspots, hotspot: null })],
    ['Reset camera', Focus, undefined, () => { set({ autoRotate: false, hotspot: null }); look(cabin ? 'interior' : 'frontQuarter'); }],
    ['Showcase mode (S)', Camera, undefined, () => present({ on: true, playing: true, stamp: Date.now() })],
  ];
  return <div role="group" aria-label="Showroom controls" className={`flex ${className}`}>{tools.map(([label, Icon, on, run]) => <button key={label} className="icon-btn" title={label} aria-label={label} aria-pressed={on} onClick={run}><Icon {...p} /></button>)}</div>;
}
