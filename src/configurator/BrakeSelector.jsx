import OptionGroup, { useOption } from './OptionGroup.jsx';

export default function BrakeSelector() {
  const caliper = useOption('caliper'), ceramic = caliper.line.includedBy === 'Performance Package';
  return (
    <div className="space-y-6">
      <OptionGroup option={caliper} layout="swatch" face={(o) => ({ '--c': o.hex })} />
      <dl className="text-[0.8125rem]">
        {[['Discs', ceramic ? 'Carbon ceramic' : 'Ventilated steel'], ['Front', '410 mm, six pistons'], ['Rear', '390 mm, four pistons']].map(([a, b]) => <div key={a} className="flex justify-between border-t border-line py-2.5"><dt className="text-grey">{a}</dt><dd>{b}</dd></div>)}
      </dl>
    </div>
  );
}
