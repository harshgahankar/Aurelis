import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Copy, PenLine, Trash2 } from 'lucide-react';
import Footer from '../components/layout/Footer.jsx';
import Dialog from '../components/shared/Dialog.jsx';
import { toast } from '../components/shared/Toasts.jsx';
import { GROUPS } from '../data/options.js';
import { useConfiguration } from '../store/configurationStore.js';
import { useGarage } from '../store/garageStore.js';
import { decodeConfig, optionOf, priceOf, resolve, selectedPackages } from '../utils/configuration.js';
import { dateLabel, rupees } from '../utils/format.js';

const icon = { size: 17, strokeWidth: 1.5 };
const read = (car) => { const config = decodeConfig(car.code), built = resolve(config); return { ...car, config, total: priceOf(config).total, pick: (key) => optionOf(key, built[key]) }; };
export default function Garage() {
  const cars = useGarage((s) => s.cars).map(read), { duplicate, remove } = useGarage.getState(), load = useConfiguration((s) => s.load), navigate = useNavigate();
  const [picked, setPicked] = useState([]), [doomed, setDoomed] = useState(null), [comparing, setComparing] = useState(false);
  const pair = picked.map((id) => cars.find((c) => c.id === id)).filter(Boolean);
  const open = (car) => { load(car.config); navigate('/configurator'); };
  const copy = (car) => { try { duplicate(car.id); toast('Configuration duplicated'); } catch { toast('Your browser storage is full. Delete a saved car, then try again.'); } };
  return (
    <div className="flex min-h-svh flex-col bg-obsidian text-ivory">
      <div className="flex-1 px-(--gutter) pb-28 pt-[calc(var(--header)+clamp(3rem,7vw,6rem))]">
        {cars.length === 0 ? <Empty /> : (
          <>
            <header className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5"><h1 className="type-section">My garage</h1><p className="max-w-sm text-grey">{cars.length === 1 ? 'One car, kept on this device.' : `${cars.length} cars, kept on this device. Pick two to compare them.`}</p></header>
            <ul className="mt-[clamp(2.5rem,5vw,4.5rem)] grid gap-x-(--gutter) gap-y-16 lg:grid-cols-2">
              <AnimatePresence initial={false}>
                {cars.map((car) => (
                  <motion.li key={car.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <button className="group block w-full overflow-hidden" aria-label={`Open ${car.name} in the configurator`} onClick={() => open(car)}><img src={car.thumb} alt="" width="800" height="450" className="aspect-video w-full object-cover transition-transform duration-[900ms] ease-glide group-hover:scale-[1.025]" /></button>
                    <Name car={car} />
                    <dl className="mt-4 text-sm">{[['Paint', `${car.pick('paint').name}, ${car.pick('finish').name.toLowerCase()}`], ['Wheels', `${car.pick('wheels').name}, ${car.pick('wheels').size}-inch`], ['Interior', `${car.pick('leather').name}, ${car.pick('trim').name}`], ['Total price', rupees(car.total)], ['Created', dateLabel(car.created)]].map(([a, b]) => <div key={a} className="flex justify-between gap-6 border-t border-line py-2.5"><dt className="text-grey">{a}</dt><dd className="tabular text-right">{b}</dd></div>)}</dl>
                    <div className="flex flex-wrap items-center justify-between gap-x-6 border-t border-line pt-2">
                      <button className="link" onClick={() => open(car)}>Open and edit</button>
                      <div className="flex items-center gap-x-1">
                        <label className="chip mr-4"><input type="checkbox" checked={picked.includes(car.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, car.id].slice(-2) : picked.filter((id) => id !== car.id))} />Compare<span className="sr-only"> {car.name}</span></label>
                        <button className="icon-btn" aria-label={`Duplicate ${car.name}`} title="Duplicate" onClick={() => copy(car)}><Copy {...icon} /></button>
                        <button className="icon-btn" aria-label={`Delete ${car.name}`} title="Delete" onClick={() => setDoomed(car)}><Trash2 {...icon} /></button>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </>
        )}
      </div>
      <AnimatePresence>
        {pair.length > 0 && (
          <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-5 border-t border-gold bg-carbon px-(--gutter) py-3">
            <p className="min-w-0 truncate text-sm">{pair.length === 2 ? `${pair[0].name} and ${pair[1].name}` : `${pair[0].name}. Pick one more to compare.`}</p>
            <div className="flex shrink-0 items-center gap-6"><button className="link link-quiet" onClick={() => setPicked([])}>Clear</button><button className="btn btn-small" disabled={pair.length < 2} onClick={() => setComparing(true)}>Compare</button></div>
          </motion.div>
        )}
      </AnimatePresence>
      <Footer />
      {doomed && (
        <Dialog title={`Delete ${doomed.name}?`} onClose={() => setDoomed(null)}>
          <p className="text-grey">This removes the car from this device. It cannot be brought back.</p>
          <div className="mt-8 flex flex-wrap gap-3"><button className="btn" onClick={() => { remove(doomed.id); setPicked(picked.filter((id) => id !== doomed.id)); setDoomed(null); toast('Configuration deleted'); }}>Delete configuration</button><button className="btn btn-line" autoFocus onClick={() => setDoomed(null)}>Keep it</button></div>
        </Dialog>
      )}
      {comparing && pair.length === 2 && <Compare cars={pair} onClose={() => setComparing(false)} />}
    </div>
  );
}
function Name({ car }) {
  const [editing, setEditing] = useState(false), rename = useGarage((s) => s.rename);
  if (!editing) return <div className="mt-4 flex items-center justify-between gap-4"><h2 className="type-sub min-w-0 break-words">{car.name}</h2><button className="icon-btn -mr-3 shrink-0" aria-label={`Rename ${car.name}`} title="Rename" onClick={() => setEditing(true)}><PenLine {...icon} /></button></div>;
  const done = (e) => { e.preventDefault(); rename(car.id, new FormData(e.currentTarget).get('name')); setEditing(false); };
  return <form className="mt-4 flex gap-3" onSubmit={done}><input name="name" className="field" aria-label="Configuration name" defaultValue={car.name} maxLength={48} autoFocus onFocus={(e) => e.target.select()} onKeyDown={(e) => e.key === 'Escape' && setEditing(false)} /><button className="btn">Save name</button></form>;
}
const Empty = () => (
  <div className="grid items-center gap-14 pt-6 desk:grid-cols-[5fr_7fr]">
    <div><h1 className="type-section">Room for your first GT.</h1><p className="type-body mt-6 max-w-md text-grey">Save a configuration and it is parked here, with its picture, its price and every choice you made.</p><Link to="/configurator" className="btn mt-9">Configure Yours <ArrowRight className="go" size={17} /></Link></div>
    <img src="/images/drawings/side.webp" alt="" width="2250" height="675" className="w-full" />
  </div>
);
function Compare({ cars, onClose }) {
  const rows = [...GROUPS.map((g) => [g.label, ...cars.map((c) => c.pick(g.key).name)]), ['Packages', ...cars.map((c) => selectedPackages(c.config).map((p) => p.name).join(', ') || 'None')], ['Total price', ...cars.map((c) => rupees(c.total))]];
  const same = rows.filter(([, a, b]) => a === b).length;
  return (
    <Dialog title="Side by side" onClose={onClose} wide>
      <table className="w-full table-fixed text-left text-sm">
        <caption className="mb-6 text-left text-grey">{same === rows.length ? 'These two cars are identical.' : 'Differences are shown in gold.'}</caption>
        <colgroup><col className="w-[24%] max-sm:w-0" /><col /><col /></colgroup>
        <thead><tr><td className="max-sm:hidden" />{cars.map((c) => <th key={c.id} scope="col" className="pb-4 pr-4 align-bottom font-normal"><img src={c.thumb} alt="" className="mb-3 aspect-video w-full object-cover" /><span className="type-sub !text-[clamp(1.25rem,2vw,1.75rem)]">{c.name}</span></th>)}</tr></thead>
        <tbody>{rows.map(([label, a, b]) => <tr key={label} className="border-t border-line align-top"><th scope="row" className="py-2.5 pr-4 font-normal text-grey max-sm:sr-only">{label}</th>{[a, b].map((v, i) => <td key={i} className={`tabular py-2.5 pr-4 ${a === b ? '' : 'text-gold-light'}`}><span className="block text-xs text-grey sm:hidden" aria-hidden="true">{label}</span>{v}</td>)}</tr>)}</tbody>
      </table>
    </Dialog>
  );
}
