import OptionGroup, { useOption } from './OptionGroup.jsx';

export const TRIM_FACE = {
  aluminium: { backgroundImage: "linear-gradient(120deg, rgb(255 255 255 / .35), transparent 45%), url('/textures/brushed.webp')", backgroundColor: '#b9bbbe', backgroundBlendMode: 'normal, multiply' },
  titanium: { backgroundImage: "linear-gradient(120deg, rgb(255 255 255 / .28), transparent 45%), url('/textures/brushed.webp')", backgroundColor: '#55524f', backgroundBlendMode: 'normal, multiply' },
  'carbon-gloss': { backgroundImage: "linear-gradient(115deg, transparent 18%, rgb(255 255 255 / .5) 30%, transparent 44%), url('/textures/carbon.webp')", backgroundSize: 'cover, 44px' },
  'carbon-matte': { backgroundImage: "url('/textures/carbon.webp')", backgroundSize: '44px' },
  walnut: { backgroundImage: "linear-gradient(115deg, rgb(255 255 255 / .22), transparent 40%), url('/textures/walnut.webp')", backgroundSize: 'cover, 180px' },
  piano: { background: 'linear-gradient(115deg, #050505 24%, #6d6d6d 32%, #111 45%, #050505)' },
};
const NOTE = { aluminium: 'Satin metal with a fine lengthwise grain.', titanium: 'A darker metal with a warm cast.', 'carbon-gloss': 'Twill weave under polished lacquer.', 'carbon-matte': 'The same weave, left dry to the touch.', walnut: 'Smoked veneer cut from a single flitch.', piano: 'Seven coats of black, polished flat.' };
export default function TrimSelector() {
  const trim = useOption('trim');
  return <OptionGroup option={{ ...trim, options: trim.options.map((o) => ({ ...o, note: NOTE[o.id] })) }} layout="row" title="Material" face={(o) => <span className="block h-full w-full" style={TRIM_FACE[o.id]} />} />;
}
