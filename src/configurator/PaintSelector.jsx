import OptionGroup, { useOption } from './OptionGroup.jsx';

const SHINE = { gloss: 0.85, metallic: 0.95, satin: 0.4, matte: 0.08 };
export default function PaintSelector() {
  const paint = useOption('paint'), finish = useOption('finish');
  return (
    <div className="space-y-8">
      <OptionGroup option={paint} layout="swatch" face={(o) => ({ '--c': o.hex, '--shine': SHINE[finish.value] })} />
      <div><OptionGroup option={finish} layout="chip" /><p className="mt-3 text-[0.8125rem] text-grey">{finish.selected.note}</p></div>
    </div>
  );
}
