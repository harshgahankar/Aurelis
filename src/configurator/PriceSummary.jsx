import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import AnimatedPrice from '../components/shared/AnimatedPrice.jsx';
import { useConfiguration } from '../store/configurationStore.js';
import { priceOf } from '../utils/configuration.js';
import { priceLabel, rupees } from '../utils/format.js';

/** Always-visible total. */
export function PriceBar({ compact = false }) {
  const total = useConfiguration((s) => priceOf(s.config).total);
  return (
    <div className={`flex items-center justify-between gap-4 border-t border-line bg-carbon text-ivory ${compact ? 'px-5 py-3' : 'px-[clamp(1rem,2vw,1.75rem)] py-5 short:gap-2 short:px-4 short:py-2.5'}`}>
      <div className="min-w-0"><p className="text-[0.8125rem] text-grey">Your AURELIS GT<span className="sr-only">, total price</span></p><AnimatedPrice value={total} className={`${compact ? 'text-lg' : 'whitespace-nowrap text-[clamp(1rem,1.3vw,1.375rem)] short:text-[0.9375rem]'} font-medium leading-tight`} /></div>
      <Link to="/summary" className={`btn btn-small shrink-0 ${compact ? '!px-4' : 'short:!px-3 short:*:hidden'}`}>View Summary <ArrowRight className="go" size={15} /></Link>
    </div>
  );
}
/** Itemised list used by the panel's last category and the summary page. */
export default function PriceSummary({ config, includeBase = true }) {
  const { base, lines, total } = priceOf(config);
  return (
    <dl className="text-sm">
      {includeBase && <Row a="Base price" b={rupees(base)} />}
      {lines.map((l) => <Row key={l.key} a={l.label} note={l.value} b={l.includedBy && !l.price ? 'In package' : priceLabel(l.price)} />)}
      <div className="flex justify-between border-t border-gold py-4 text-base font-medium"><dt>Total price</dt><dd className="tabular">{rupees(total)}</dd></div>
    </dl>
  );
}
const Row = ({ a, b, note }) => <div className="flex justify-between gap-5 border-t border-line py-2.5"><dt className="min-w-0"><span className="text-grey">{a}</span>{note && <span className="block">{note}</span>}</dt><dd className="tabular shrink-0 self-end">{b}</dd></div>;
