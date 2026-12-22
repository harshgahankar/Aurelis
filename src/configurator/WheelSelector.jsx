import OptionGroup, { useOption } from './OptionGroup.jsx';

export default function WheelSelector() {
  const wheels = useOption('wheels'), finish = useOption('wheelFinish');
  return (
    <div className="space-y-8">
      <OptionGroup option={wheels} layout="row" title="Design" face={(o) => <img src={`/images/options/wheel-${o.id}.webp`} alt="" width="288" height="216" loading="lazy" className="h-full w-full object-cover" />} />
      <OptionGroup option={finish} layout="swatch" face={(o) => ({ '--c': o.hex, '--shine': 1.05 - o.roughness })} />
    </div>
  );
}
