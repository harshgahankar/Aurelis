import OptionGroup, { useOption } from './OptionGroup.jsx';

const LEATHER = "url('/textures/leather-swatch.webp')";
export const leatherFace = (o) => ({ backgroundImage: LEATHER, backgroundColor: o.hex, backgroundBlendMode: 'overlay', backgroundSize: '90px', '--shine': 0.16 });
export const ambientFace = (o) => ({ background: `radial-gradient(circle, #fff 0 6%, ${o.hex} 26%, color-mix(in srgb, ${o.hex} 30%, #000) 70%)`, '--shine': 0 });
export default function InteriorSelector() {
  const leather = useOption('leather'), stitching = useOption('stitching'), seats = useOption('seats'), ambient = useOption('ambient');
  const thread = (o) => ({ background: `repeating-linear-gradient(118deg, transparent 0 7px, ${leather.selected.hex} 7px 11px) , linear-gradient(118deg, ${leather.selected.hex} 44%, ${o.hex ?? `color-mix(in srgb, ${leather.selected.hex} 80%, #fff)`} 44% 56%, ${leather.selected.hex} 56%)`, '--shine': 0.1 });
  return (
    <div className="space-y-8">
      <OptionGroup option={leather} layout="swatch" square face={leatherFace} />
      <OptionGroup option={stitching} layout="swatch" square face={thread} />
      <OptionGroup option={seats} layout="row" face={(o) => <img src={`/images/options/seat-${o.id}.webp`} alt="" width="288" height="216" loading="lazy" className="h-full w-full object-cover" />} />
      <OptionGroup option={ambient} layout="swatch" face={ambientFace} />
    </div>
  );
}
