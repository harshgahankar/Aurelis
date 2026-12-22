import { PACKAGES } from '../data/packages.js';
import { useConfiguration } from '../store/configurationStore.js';
import { useVehicle } from '../store/vehicleStore.js';
import { rupees } from '../utils/format.js';
import { play } from '../utils/sound.js';

export default function PackageSelector() {
  const chosen = useConfiguration((s) => s.config.packages), toggle = useConfiguration((s) => s.togglePackage), look = useVehicle((s) => s.look);
  return PACKAGES.map((p) => {
    const on = chosen.includes(p.id);
    return (
      <label key={p.id} className="row-option grid-cols-[1fr_auto] !py-5">
        <input type="checkbox" checked={on} onChange={() => { toggle(p.id); look(p.view); play('select'); }} aria-label={`${p.name}, ${rupees(p.price)}`} />
        <span className="row-name text-base font-medium transition-colors duration-200">{p.name}</span>
        <span className="tabular text-sm text-grey">{rupees(p.price)}</span>
        <span className="col-span-2 mt-1 text-[0.8125rem] leading-snug text-grey">{p.note}</span>
        <ul className="col-span-2 mt-3 space-y-1 text-[0.8125rem]">{p.features.map((f) => <li key={f} className="flex gap-2.5 before:mt-[0.6em] before:h-px before:w-3 before:shrink-0 before:bg-gold">{f}</li>)}</ul>
        <span className={`col-span-2 mt-4 text-[0.8125rem] font-semibold underline underline-offset-4 ${on ? 'text-grey' : 'text-gold-light'}`} aria-hidden="true">{on ? 'Remove package' : 'Add package'}</span>
      </label>
    );
  });
}
