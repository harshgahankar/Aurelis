import { motion } from 'motion/react';
import { GROUPS } from '../data/options.js';
import { useConfiguration } from '../store/configurationStore.js';
import { lockedBy, priceOf } from '../utils/configuration.js';
import { priceLabel } from '../utils/format.js';
import { play } from '../utils/sound.js';

export function useOption(key) {
  const config = useConfiguration((s) => s.config), built = useConfiguration((s) => s.built), choose = useConfiguration((s) => s.choose);
  const group = GROUPS.find((g) => g.key === key), line = priceOf(config).lines.find((l) => l.key === key);
  return { ...group, line, value: built[key], selected: group.options.find((o) => o.id === built[key]), lock: (id) => lockedBy(config, key, id), pick: (id) => { choose(key, id); play('select'); } };
}
const priceText = (line) => (line.includedBy && !line.price ? `In ${line.includedBy}` : priceLabel(line.price));

/** One set of radio buttons. layout: 'swatch' (colours), 'chip' (short names) or 'row' (picture, name and note). */
export default function OptionGroup({ option, layout, face, title = option.label, square = false, compact = false }) {
  const { key, options, value, selected, line, lock, pick } = option, locks = options.map((o) => lock(o.id)), locked = locks.find(Boolean);
  const input = (o, i) => <input type="radio" name={key} value={o.id} checked={o.id === value} disabled={!!locks[i]} onChange={() => pick(o.id)} aria-label={`${o.name}, ${priceLabel(o.price)}`} />;
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{title}</legend>
      <div className="mb-3 flex items-baseline justify-between gap-4 text-sm" aria-hidden="true">
        <span className={layout === 'swatch' ? 'text-base font-medium' : 'text-grey'}>{layout === 'swatch' ? selected.name : title}</span>
        <span className="tabular shrink-0 text-grey">{priceText(line)}</span>
      </div>
      {layout === 'swatch' && (
        <div className={`grid gap-3 ${compact ? '' : 'max-w-sm'}`} style={{ gridTemplateColumns: `repeat(${options.length % 5 ? 6 : 5}, ${compact ? '2.5rem' : '1fr'})` }}>
          {options.map((o, i) => (
            <label key={o.id} className={`swatch ${square ? 'swatch-square' : ''}`} title={o.name}>
              {input(o, i)}<span className="swatch-face" style={face(o)} />
              {o.id === value && <motion.span layoutId={`ring-${key}`} className="swatch-ring" transition={{ duration: 0.35, ease: [0.22, 0.8, 0.24, 1] }} />}
            </label>
          ))}
        </div>
      )}
      {layout === 'chip' && <div className="flex flex-wrap gap-x-6 gap-y-1">{options.map((o, i) => <label key={o.id} className="chip">{input(o, i)}{o.name}</label>)}</div>}
      {layout === 'row' && options.map((o, i) => (
        <label key={o.id} className={`row-option ${face ? 'grid-cols-[4.5rem_1fr_auto]' : 'grid-cols-[1fr_auto]'}`}>
          {input(o, i)}{face && <span className="row-span-2 aspect-[4/3] overflow-hidden rounded-[2px] bg-graphite">{face(o)}</span>}
          <span className="row-name text-[0.9375rem] font-medium transition-colors duration-200">{o.name}</span>
          <span className="tabular text-sm text-grey">{priceLabel(o.price)}</span>
          <span className="col-span-2 text-[0.8125rem] leading-snug text-grey">{o.size && `${o.size}-inch. `}{o.note}</span>
        </label>
      ))}
      {locked && <p className="mt-3 text-[0.8125rem] text-gold-light">The {locked.name} decides this. Remove it to choose freely.</p>}
    </fieldset>
  );
}
